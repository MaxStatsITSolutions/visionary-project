// Responsive + structural a11y sweep (mock-configured build, signed in via the mocked magic link).
import { createRequire } from 'node:module';
import { createMock, makeJwt } from './mock-supabase.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const APP = process.env.VZ_MOCK_URL ?? 'http://localhost:4173/';
const IMG = new URL('../../public/media/interiors/before-1600.webp', import.meta.url).pathname;
const USER = { id: '11111111-2222-4333-8444-555555555555', aud: 'authenticated', role: 'authenticated', email: 'a.very.long.address.for.testing@example-architecture-studio.com', created_at: '2026-11-20T10:00:00Z', last_sign_in_at: '2026-12-10T09:00:00Z', app_metadata: {}, user_metadata: {}, identities: [] };
const TOKEN = makeJwt(USER);
const PID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const WIDTHS = [360, 375, 768, 1024, 1440, 1920];
const SCREENS = [
  ['home', ''],
  ['explore', '#/explore'],
  ['how-it-works', '#/how-it-works'],
  ['studio', '#/studio'],
  ['sign-in', '#/sign-in'],
  ['projects', '#/projects'],
  ['project', `#/projects/${PID}`],
  ['profile', '#/profile'],
  ['privacy', '#/privacy'],
];
const only = process.argv[2]?.split(',');
const mock = createMock({ imageFile: IMG, users: { [TOKEN]: USER } });
mock.state.projects.push(
  { id: PID, user_id: USER.id, title: 'A deliberately long project name to test wrapping on very narrow phone screens', room_type: 'Living room', interior_style: 'Japandi', budget_range: '€2,000 – €5,000', notes: 'Legacy labels saved before migration 003.', photo_path: `${USER.id}/${PID}/photo.webp`, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-02T10:00:00Z' },
  { id: 'bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee', user_id: USER.id, title: 'Bathroom', room_type: 'bathroom', interior_style: 'wabi-sabi', budget_range: null, notes: null, photo_path: null, created_at: '2026-12-03T10:00:00Z', updated_at: '2026-12-03T10:00:00Z' },
);
mock.state.objects.set(`${USER.id}/${PID}/photo.webp`, { owner: USER.id, bytes: Buffer.alloc(0), type: 'image/webp' });

const browser = await chromium.launch();
const report = [];
for (const width of WIDTHS) {
  const context = await browser.newContext({ viewport: { width, height: width < 768 ? 800 : 900 } });
  await context.route('https://vzmock.supabase.co/**', mock.handle);
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  await page.goto(`${APP}#access_token=${TOKEN}&expires_at=${exp}&expires_in=3600&refresh_token=r&token_type=bearer&type=magiclink`);
  await page.waitForURL(/#\/projects$/, { timeout: 15000 });
  for (const [name, hash] of SCREENS) {
    if (only && !only.includes(name)) continue;
    await page.goto('about:blank');
    await page.goto(`${APP}${hash}`);
    await page.waitForTimeout(name === 'home' ? 3800 : 1600);
    // scroll through the page so reveal-on-scroll content is laid out as users see it
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight * 0.8) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const vw = window.innerWidth;
      const overflow = document.documentElement.scrollWidth - vw;
      const offenders = [];
      if (overflow > 1) {
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.right > vw + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed') offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} r=${Math.round(r.right)}`);
          if (offenders.length > 4) break;
        }
      }
      const named = (el) => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '').trim().length > 0 || el.querySelector('img[alt]:not([alt=""])');
      const unnamedButtons = [...document.querySelectorAll('button, [role=button], a[href]')].filter((el) => !named(el)).length;
      const smallTargets = [...document.querySelectorAll('button, [role=button], a[href], input[type=checkbox], [role=switch], [role=radio]')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.height < 40 || r.width < 40) && getComputedStyle(el).visibility !== 'hidden';
      }).map((el) => `${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)}(${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)})`);
      return {
        overflow,
        offenders,
        h1: document.querySelectorAll('h1').length,
        main: document.querySelectorAll('main').length,
        imgNoAlt: document.querySelectorAll('img:not([alt])').length,
        unnamedButtons,
        smallTargets: smallTargets.slice(0, 6),
        smallCount: smallTargets.length,
        headingsSkip: (() => {
          const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
          return levels.some((l, i) => i > 0 && l - levels[i - 1] > 1);
        })(),
      };
    });
    report.push({ width, name, ...info });
    if (width === 360 || width === 1440 || width === 768) await page.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/r-${name}-${width}.png`, fullPage: true });
  }
  if (errors.length) report.push({ width, name: 'pageerrors', errors });
  await context.close();
}
await browser.close();
for (const r of report) {
  const flags = [];
  if (r.errors) flags.push(`ERRORS ${r.errors.join(' | ')}`);
  if (r.overflow > 1) flags.push(`OVERFLOW ${r.overflow}px ${r.offenders?.join(', ')}`);
  if (r.h1 !== undefined && r.h1 !== 1) flags.push(`h1=${r.h1}`);
  if (r.main !== undefined && r.main !== 1) flags.push(`main=${r.main}`);
  if (r.imgNoAlt) flags.push(`img-no-alt=${r.imgNoAlt}`);
  if (r.unnamedButtons) flags.push(`unnamed=${r.unnamedButtons}`);
  if (r.headingsSkip) flags.push('heading-skip');
  if (r.smallCount && r.width <= 768) flags.push(`small(${r.smallCount}): ${r.smallTargets.join('; ')}`);
  console.log(`${String(r.width).padEnd(5)} ${r.name.padEnd(13)} ${flags.length ? flags.join(' · ') : 'ok'}`);
}
