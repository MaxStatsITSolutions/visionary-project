// In-memory Supabase mock for Playwright (page.route). NOT a real Supabase test:
// it reproduces the HTTP contract supabase-js uses (Auth, PostgREST, Storage)
// so the app's flows can be exercised end to end without any real project.
import fs from 'node:fs';

const BASE = 'https://vzmock.supabase.co';
const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

export function makeJwt(user, expSeconds = 3600) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp: now + expSeconds, iat: now })}.mock-signature`;
}

export function createMock({ imageFile, users }) {
  const state = {
    users, // { [token]: user }
    projects: [], // rows
    objects: new Map(), // path -> { owner, bytes, type }
    log: [],
    fail: { rest: false, storage: false, insertOnce: false, deleteRowOnce: false },
    otpRequests: [],
  };
  const imageBytes = fs.readFileSync(imageFile);

  function userFor(req) {
    const auth = req.headers()['authorization'] ?? '';
    const token = auth.replace(/^Bearer\s+/i, '');
    return state.users[token] ?? null;
  }

  const json = (route, status, body, headers = {}) =>
    route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...headers }, body: body === undefined ? '' : JSON.stringify(body) });

  function filterRows(url, user) {
    let rows = state.projects.filter((r) => user && r.user_id === user.id); // RLS: own rows only
    for (const [key, value] of url.searchParams) {
      if (['select', 'order', 'limit', 'offset', 'columns'].includes(key)) continue;
      const m = value.match(/^eq\.(.*)$/);
      if (m) rows = rows.filter((r) => String(r[key]) === m[1]);
    }
    const order = url.searchParams.get('order');
    if (order) {
      const [col, dir] = order.split('.');
      rows = [...rows].sort((a, b) => (a[col] < b[col] ? -1 : 1) * (dir === 'desc' ? -1 : 1));
    }
    return rows;
  }

  function pick(rows, url) {
    const select = url.searchParams.get('select');
    if (!select || select === '*') return rows;
    const cols = select.split(',');
    return rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]])));
  }

  async function handle(route) {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    const path = url.pathname;
    state.log.push(`${method} ${path}${url.search}`);

    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });

    // ---- Auth ----
    if (path === '/auth/v1/otp') {
      state.otpRequests.push(JSON.parse(req.postData() ?? '{}'));
      return json(route, 200, {});
    }
    if (path === '/auth/v1/user') {
      const user = userFor(req);
      return user ? json(route, 200, user) : json(route, 401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' });
    }
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    if (path === '/auth/v1/token') return json(route, 400, { error: 'invalid_grant', error_description: 'Refresh not supported in mock' });

    // ---- PostgREST ----
    if (path === '/rest/v1/projects') {
      if (state.fail.rest) return route.abort('failed');
      const user = userFor(req);
      const accept = req.headers()['accept'] ?? '';
      const prefer = req.headers()['prefer'] ?? '';
      if (method === 'GET' || method === 'HEAD') {
        const rows = filterRows(url, user);
        if (method === 'HEAD' || prefer.includes('count=exact')) {
          return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': rows.length ? `0-${rows.length - 1}/${rows.length}` : `*/0` }, contentType: 'application/json', body: method === 'HEAD' ? '' : JSON.stringify(pick(rows, url)) });
        }
        if (accept.includes('vnd.pgrst.object')) {
          if (rows.length !== 1) return json(route, 406, { code: 'PGRST116', details: `The result contains ${rows.length} rows`, message: 'JSON object requested, multiple (or no) rows returned' });
          return json(route, 200, pick(rows, url)[0]);
        }
        return json(route, 200, pick(rows, url));
      }
      if (method === 'POST') {
        if (!user) return json(route, 401, { code: '42501', message: 'new row violates row-level security policy' });
        if (state.fail.insertOnce) {
          state.fail.insertOnce = false;
          return route.abort('failed');
        }
        const body = JSON.parse(req.postData() ?? '{}');
        const rows = Array.isArray(body) ? body : [body];
        for (const row of rows) {
          if (state.projects.some((p) => p.id === row.id)) return json(route, 409, { code: '23505', message: 'duplicate key value violates unique constraint "projects_pkey"' });
          if (row.user_id && row.user_id !== user.id) return json(route, 403, { code: '42501', message: 'new row violates row-level security policy' });
          const now = new Date().toISOString();
          state.projects.push({ user_id: user.id, created_at: now, updated_at: now, budget_range: null, notes: null, photo_path: null, ...row });
        }
        return route.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' }, body: '' });
      }
      if (method === 'PATCH') {
        const rows = filterRows(url, user);
        const changes = JSON.parse(req.postData() ?? '{}');
        for (const row of rows) Object.assign(row, changes, { updated_at: new Date().toISOString() });
        if (accept.includes('vnd.pgrst.object')) {
          if (rows.length !== 1) return json(route, 406, { code: 'PGRST116', details: `The result contains ${rows.length} rows`, message: 'JSON object requested, multiple (or no) rows returned' });
          return json(route, 200, pick(rows, url)[0]);
        }
        return prefer.includes('return=representation') ? json(route, 200, pick(rows, url)) : route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
      }
      if (method === 'DELETE') {
        if (state.fail.deleteRowOnce) {
          state.fail.deleteRowOnce = false;
          return json(route, 500, { code: 'XX000', message: 'simulated failure' });
        }
        const rows = filterRows(url, user);
        state.projects = state.projects.filter((p) => !rows.includes(p));
        return prefer.includes('return=representation') ? json(route, 200, pick(rows, url)) : route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
      }
    }

    // ---- Storage ----
    if (path.startsWith('/storage/v1/')) {
      if (state.fail.storage) return route.abort('failed');
      const user = userFor(req);
      const signMatch = path.match(/^\/storage\/v1\/object\/sign\/room-uploads\/(.+)$/);
      if (signMatch && method === 'POST') {
        const key = decodeURIComponent(signMatch[1]);
        const obj = state.objects.get(key);
        if (!obj || !user || obj.owner !== user.id) return json(route, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        return json(route, 200, { signedURL: `/object/sign/room-uploads/${encodeURI(key)}?token=mocktoken` });
      }
      if (signMatch && method === 'GET') {
        const key = decodeURIComponent(signMatch[1]);
        const obj = state.objects.get(key);
        if (!obj) return route.fulfill({ status: 400, body: 'not found' });
        // The upload arrives as multipart form data; serve a real image instead.
        return route.fulfill({ status: 200, contentType: 'image/webp', body: imageBytes, headers: { 'access-control-allow-origin': '*' } });
      }
      const uploadMatch = path.match(/^\/storage\/v1\/object\/room-uploads\/(.+)$/);
      if (uploadMatch && (method === 'POST' || method === 'PUT')) {
        const key = decodeURIComponent(uploadMatch[1]);
        if (!user || key.split('/')[0] !== user.id) return json(route, 400, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
        if (state.objects.has(key)) return json(route, 400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
        state.objects.set(key, { owner: user.id, bytes: req.postDataBuffer() ?? Buffer.alloc(0), type: req.headers()['content-type'] ?? 'image/webp' });
        return json(route, 200, { Key: `room-uploads/${key}`, Id: 'mock-id' });
      }
      if (path === '/storage/v1/object/room-uploads' && method === 'DELETE') {
        const { prefixes = [] } = JSON.parse(req.postData() ?? '{}');
        const removed = [];
        for (const key of prefixes) {
          const obj = state.objects.get(key);
          if (obj && user && obj.owner === user.id) {
            state.objects.delete(key);
            removed.push({ name: key });
          }
        }
        return json(route, 200, removed);
      }
      if (path === '/storage/v1/object/list/room-uploads') return json(route, 200, []);
    }

    return json(route, 404, { message: `mock: unhandled ${method} ${path}` });
  }

  return { state, handle, BASE, imageBytes };
}
