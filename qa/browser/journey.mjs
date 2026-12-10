// Full user journey against the mock-configured build (Supabase mocked with page.route).
// Run: node journey.mjs   (expects `vite preview` of dist-mock on :4173)
import { createRequire } from 'node:module';
import path from 'node:path';
import { createMock, makeJwt } from './mock-supabase.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const APP = process.env.VZ_MOCK_URL ?? 'http://localhost:4173/';
const OUT = path.resolve(process.env.VZ_SHOTS ?? 'qa-shots');
const IMG = new URL('../../public/media/interiors/before-1600.webp', import.meta.url).pathname;
const USER = {
  id: '11111111-2222-4333-8444-555555555555',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'tester@example.com',
  created_at: '2026-11-20T10:00:00Z',
  last_sign_in_at: '2026-12-10T09:00:00Z',
  app_metadata: { provider: 'email' },
  user_metadata: {},
  identities: [],
};
const TOKEN = makeJwt(USER);

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const mock = createMock({ imageFile: IMG, users: { [TOKEN]: USER } });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.route('https://vzmock.supabase.co/**', mock.handle);
await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const consoleErrors = [];
function attach(p) {
  p.on('console', (m) => {
    if (m.type() === 'error' && !/fonts\.g|ERR_FAILED|Failed to load resource/.test(m.text())) consoleErrors.push(m.text());
  });
  p.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
  return p;
}
let page = attach(await context.newPage());
/** The email link opens a new tab (a full page load), like a mail client does. */
async function openLink(url) {
  const next = attach(await context.newPage());
  await page.close();
  page = next;
  await page.goto(url);
}

const h1s = () => page.$$eval('h1', (els) => els.map((e) => e.textContent?.replace(/\s+/g, ' ').trim()));
const mains = () => page.$$eval('main', (els) => els.length);

// ---- Home ----
await page.goto(APP);
await page.waitForTimeout(3500);
check('Home: one h1', (await h1s()).length === 1, JSON.stringify(await h1s()));
check('Home: one main landmark', (await mains()) === 1);
await page.screenshot({ path: `${OUT}/01-home.png` });

// ---- Home style index → Explore filtered ----
await page.getByRole('button', { name: /Mediterranean: .*Explore this direction/ }).click();
await page.waitForURL(/#\/explore$/);
await page.waitForTimeout(800);
check('Explore: URL hash', page.url().endsWith('#/explore'));
check('Explore: one h1', (await h1s()).length === 1, JSON.stringify(await h1s()));
const pressed = await page.getByRole('group', { name: 'Direction' }).getByRole('button', { pressed: true }).textContent();
check('Explore: direction filter prefilled from Home', pressed?.trim() === 'Mediterranean', pressed ?? '');
const status1 = await page.getByRole('status').filter({ hasText: 'Showing' }).textContent();
check('Explore: filtered count', /Showing 2 of 12/.test(status1 ?? ''), status1 ?? '');

// search + room filter + empty state
await page.getByRole('group', { name: 'Direction' }).getByRole('button', { name: 'All' }).click();
await page.getByLabel('Search concepts').fill('terracotta');
await page.waitForTimeout(400);
const status2 = await page.getByRole('status').filter({ hasText: 'Showing' }).textContent();
check('Explore: search narrows results', /Showing [1-9] of 12/.test(status2 ?? ''), status2 ?? '');
await page.getByRole('group', { name: 'Room' }).getByRole('button', { name: 'Bathroom' }).click();
await page.waitForTimeout(300);
check('Explore: empty state', await page.getByText('No concept matches').isVisible());
await page.getByRole('button', { name: 'Clear filters' }).first().click();
await page.waitForTimeout(300);
const status3 = await page.getByRole('status').filter({ hasText: 'Showing' }).textContent();
check('Explore: clear filters', /Showing 12 of 12/.test(status3 ?? ''), status3 ?? '');
const brokenImages = await page.$$eval('img', (imgs) => imgs.filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.src));
check('Explore: no broken eager images', brokenImages.length === 0, brokenImages.join(', '));
await page.screenshot({ path: `${OUT}/02-explore.png`, fullPage: false });

// compare slider keyboard
const slider = page.getByRole('slider').first();
await slider.focus();
const before = Number(await slider.getAttribute('aria-valuenow'));
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
const after = Number(await slider.getAttribute('aria-valuenow'));
check('Slider: arrow keys move it', after === before + 4, `${before} → ${after}`);
await page.keyboard.press('End');
check('Slider: End = 100', (await slider.getAttribute('aria-valuenow')) === '100');
// pointer drag
await slider.scrollIntoViewIfNeeded();
const box = await slider.evaluate((el) => el.parentElement.getBoundingClientRect().toJSON());
await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
await page.mouse.down();
await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.5, { steps: 5 });
await page.mouse.up();
const dragged = Number(await slider.getAttribute('aria-valuenow'));
check('Slider: mouse drag', dragged > 20 && dragged < 30, String(dragged));

// open concept sheet (dialog) and start a project
await page.getByRole('button', { name: 'Open Terracotta kitchen' }).click();
const dialog = page.getByRole('dialog');
await dialog.waitFor();
check('Explore: concept dialog labelled', (await dialog.getAttribute('aria-labelledby')) !== null);
await page.screenshot({ path: `${OUT}/03-explore-dialog.png` });
await page.keyboard.press('Escape');
await dialog.waitFor({ state: 'hidden' });
check('Explore: Escape closes dialog and returns focus', await page.evaluate(() => document.activeElement?.textContent?.includes('Open sheet')));
await page.getByRole('button', { name: 'Open Terracotta kitchen' }).click();
await dialog.getByRole('button', { name: /Start a project in Mediterranean/ }).click();
await page.waitForURL(/#\/studio$/);
await page.waitForTimeout(700);

// ---- Studio ----
check('Studio: one h1', (await h1s()).length === 1, JSON.stringify(await h1s()));
check('Studio: prefill notice', await page.getByText(/Direction set to Mediterranean/).isVisible());
await page.getByRole('button', { name: /Next: Direction/ }).click();
await page.waitForTimeout(300);
const titleError = await page.getByText('Give the project a name.').isVisible();
check('Studio: validation blocks Next without a name', titleError);
check('Studio: room prefilled (Kitchen checked)', await page.getByRole('radio', { name: /Kitchen/ }).isChecked());
await page.getByLabel('Project name').fill('Terracotta kitchen for QA');
await page.getByRole('button', { name: /Next: Direction/ }).click();
await page.waitForTimeout(400);
check('Studio: on Direction step', await page.getByRole('heading', { name: 'A direction' }).isVisible());
check('Studio: Mediterranean preselected', await page.getByRole('radio', { name: /Mediterranean/ }).isChecked());
await page.locator('label[for="budgetRange-2k-5k"]').click();
await page.getByLabel('Notes (optional)').fill('Keep the old table.');
await page.getByRole('button', { name: /Next: Photo/ }).click();
await page.waitForTimeout(400);
// invalid file type
await page.setInputFiles('input[type=file]', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
check('Studio: rejects non-image', await page.getByText('Use a JPEG, PNG or WebP photo.').isVisible());
await page.setInputFiles('input[type=file]', IMG);
await page.getByAltText('Preview of your room photo').waitFor({ timeout: 5000 });
check('Studio: photo preview shown', true);
await page.screenshot({ path: `${OUT}/04-studio-photo.png` });
await page.getByRole('button', { name: /Next: Review/ }).click();
await page.waitForTimeout(400);
check('Studio: review shows direction', await page.getByText('Mediterranean', { exact: true }).first().isVisible());
check('Studio: signed out → sign-in prompt', await page.getByRole('button', { name: 'Sign in to save' }).isVisible());
check('Studio: Save disabled when signed out', await page.getByRole('button', { name: 'Save project' }).isDisabled());
await page.screenshot({ path: `${OUT}/05-studio-review-signedout.png` });
await page.getByRole('button', { name: 'Sign in to save' }).click();
await page.waitForURL(/#\/sign-in$/);
await page.waitForTimeout(500);

// ---- Auth ----
check('Auth: one h1', (await h1s()).length === 1, JSON.stringify(await h1s()));
check('Auth: one main', (await mains()) === 1);
check('Auth: Studio-specific lede', await page.getByText(/Sign in to save your Studio project/).isVisible());
check('Auth: no developer diagnostics in production build', !(await page.getByText(/connection check/i).count()));
await page.getByRole('button', { name: 'Send sign-in link' }).click();
check('Auth: empty email error', await page.getByText('Enter your email address.').isVisible());
await page.getByLabel('Email address').fill('tester@example.com');
await page.getByRole('button', { name: 'Send sign-in link' }).click();
await page.getByText('Check your inbox.').waitFor();
check('Auth: link sent state', true);
check('Auth: resend cooldown', await page.getByRole('button', { name: /Send again in \d+s/ }).isDisabled());
const otpUrl = mock.state.log.filter((l) => l.startsWith('POST /auth/v1/otp')).at(-1);
check('Auth: redirect_to = app origin', new RegExp(`redirect_to=${encodeURIComponent(new URL(APP).origin).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(&|$)`).test(otpUrl ?? ''), otpUrl ?? '');

// ---- Magic link returns (implicit flow hash) ----
const exp = Math.floor(Date.now() / 1000) + 3600;
await openLink(`${APP}#access_token=${TOKEN}&expires_at=${exp}&expires_in=3600&refresh_token=mock-refresh&token_type=bearer&type=magiclink`);
await page.waitForURL(/#\/studio$/, { timeout: 15000 });
await page.waitForTimeout(1200);
check('Magic link: returned to Studio', page.url().endsWith('#/studio'));
check('Magic link: token removed from URL', !page.url().includes('access_token'));
check('Studio: draft restored after sign-in', await page.getByText(/restored your draft/).isVisible());
check('Studio: header shows Account', await page.getByRole('button', { name: 'Account' }).first().isVisible());
check('Studio: still on review step', await page.getByRole('heading', { name: 'Review and save' }).isVisible());
check('Studio: photo restored from IndexedDB', await page.getByAltText('Your room photo').isVisible());
await page.getByRole('button', { name: 'Save project' }).click();
check('Studio: confirmation required for photo', await page.getByText(/Confirm the upload, or remove the photo/).isVisible());
await page.getByLabel('Upload this photo to my private project folder.').check();
mock.state.fail.insertOnce = true; // first insert: network failure after the upload
await page.getByRole('button', { name: 'Save project' }).click();
await page.getByText(/Network problem/).waitFor({ timeout: 8000 });
check('Studio: save failure shows message and keeps draft', true);
const objectsAfterFail = mock.state.objects.size;
await page.getByRole('button', { name: 'Save project' }).click();
await page.getByText('Saved · issued for your projects').waitFor({ timeout: 8000 });
check('Studio: retry saves', true);
check('Studio: exactly one project row after retry', mock.state.projects.length === 1, String(mock.state.projects.length));
check('Studio: exactly one stored photo after retry', mock.state.objects.size === 1, `${objectsAfterFail} → ${mock.state.objects.size}`);
const row = mock.state.projects[0];
check('DB row uses stable codes', row.room_type === 'kitchen' && row.interior_style === 'mediterranean' && row.budget_range === '2k-5k', JSON.stringify({ r: row.room_type, s: row.interior_style, b: row.budget_range }));
check('Photo path is <user>/<project>/…', row.photo_path?.startsWith(`${USER.id}/${row.id}/`), row.photo_path);
await page.screenshot({ path: `${OUT}/06-studio-saved.png` });
const draftLeft = await page.evaluate(() => localStorage.getItem('visionary:studio-draft-v2'));
check('Studio: draft cleared after save', draftLeft === null);

// ---- Project details ----
await page.getByRole('button', { name: 'Open the project' }).click();
await page.waitForURL(/#\/projects\/[0-9a-f-]{36}$/);
await page.getByRole('heading', { level: 1, name: /Terracotta kitchen for QA/ }).waitFor();
check('Details: title is the h1', (await h1s())[0]?.includes('Terracotta kitchen for QA'));
await page.getByAltText(/Your photo of the room/).waitFor({ timeout: 5000 });
const photoOk = await page.getByAltText(/Your photo of the room/).evaluate((img) => img.complete && img.naturalWidth > 0);
check('Details: private photo loads via signed URL', photoOk);
check('Details: labels from codes', (await page.getByText('Kitchen', { exact: true }).count()) > 0 && (await page.getByText('€2,000 – €5,000').count()) > 0);
await page.screenshot({ path: `${OUT}/07-details.png` });

// edit
await page.getByRole('button', { name: 'Edit project' }).click();
const edit = page.getByRole('dialog', { name: 'Edit project' });
await edit.waitFor();
await edit.getByLabel('Project name').fill('');
await edit.getByRole('button', { name: 'Save changes' }).click();
check('Edit: validation', await edit.getByText('Give the project a name.').isVisible());
await edit.getByLabel('Project name').fill('Terracotta kitchen, edited');
await edit.getByRole('button', { name: 'Save changes' }).click();
await page.getByText('Changes saved.').waitFor();
check('Edit: saved and h1 updated', (await h1s())[0]?.includes('edited'));
check('Edit: stored', mock.state.projects[0].title === 'Terracotta kitchen, edited');

// back/forward
await page.goBack();
await page.waitForTimeout(600);
check('History: Back returns to Studio', page.url().endsWith('#/studio'), page.url());
await page.goForward();
await page.waitForTimeout(800);
check('History: Forward returns to project', /#\/projects\/[0-9a-f-]{36}$/.test(page.url()), page.url());

// delete with partial failure first
await page.getByRole('heading', { level: 1, name: /edited/ }).waitFor();
await page.getByRole('button', { name: 'Delete…' }).click();
const del = page.getByRole('dialog', { name: /Delete/ });
await del.waitFor();
mock.state.fail.deleteRowOnce = true;
await del.getByRole('button', { name: 'Delete project' }).click();
await del.getByText(/The photo was deleted, but the project could not be/).waitFor({ timeout: 8000 });
check('Delete: partial failure reported', true);
check('Delete: row now points at no photo', mock.state.projects[0]?.photo_path === null, String(mock.state.projects[0]?.photo_path));
await del.getByRole('button', { name: 'Delete project' }).click();
await page.waitForURL(/#\/projects$/);
await page.getByText(/was deleted/).waitFor();
check('Delete: list confirms deletion', true);
check('Delete: no rows, no objects left', mock.state.projects.length === 0 && mock.state.objects.size === 0, `${mock.state.projects.length}/${mock.state.objects.size}`);
check('Projects: empty state', await page.getByText('No projects yet').isVisible());
await page.screenshot({ path: `${OUT}/08-projects-empty.png` });

// ---- Profile ----
await page.getByRole('button', { name: 'Account' }).first().click();
await page.waitForURL(/#\/profile$/);
await page.getByText('tester@example.com').first().waitFor();
check('Profile: email shown', true);
await page.getByText(/^00/).first().waitFor();
check('Profile: project count 00', true);
await page.screenshot({ path: `${OUT}/09-profile.png` });
await page.getByRole('button', { name: 'Sign out' }).click();
await page.getByText('You are not signed in').waitFor();
check('Sign out: signed-out presentation', true);
check('Sign out: no "session ended" warning for a deliberate sign-out', !(await page.getByText(/Your session has ended/).isVisible()));
check('Sign out: header shows Sign in', await page.getByRole('button', { name: 'Sign in' }).first().isVisible());
const sessionKey = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sb-')));
check('Sign out: session removed from storage', sessionKey.length === 0, JSON.stringify(sessionKey));

// ---- Network failure on My projects ----
mock.state.fail.rest = true;
await openLink(`${APP}#access_token=${TOKEN}&expires_at=${exp}&expires_in=3600&refresh_token=mock-refresh&token_type=bearer&type=magiclink`);
await page.waitForURL(/#\/projects$/, { timeout: 15000 });
check('Magic link from Sign-in: lands on My projects', true);
await page.getByText('Your projects did not load').waitFor({ timeout: 8000 });
check('Network failure: error state with retry', await page.getByRole('button', { name: 'Try again' }).isVisible());
mock.state.fail.rest = false;
await page.getByRole('button', { name: 'Try again' }).click();
await page.getByText('No projects yet').waitFor();
check('Network failure: retry recovers', true);

// unknown project id → not found
await page.evaluate(() => (window.location.hash = '#/projects/99999999-2222-4333-8444-555555555555'));
await page.getByText('Project not found').waitFor();
check('Details: unknown/foreign id → not found', true);

// ---- Expired magic link (signed-out visitor) ----
await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sb-')).forEach((k) => localStorage.removeItem(k)));
await openLink(`${APP}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`);
await page.waitForTimeout(1500);
check('Expired link: friendly message', await page.getByText(/sign-in link has expired or was already used/).isVisible());
check('Expired link: route is sign-in', page.url().endsWith('#/sign-in'), page.url());

// The app logs raw errors for developers; the three simulated failures above are expected.
const unexpected = consoleErrors.filter((e) => !/Studio save failed: \{message: TypeError: Failed to fetch|Projects: \{code: XX000|Projects: \{message: TypeError: Failed to fetch/.test(e));
check('Console: no unexpected errors', unexpected.length === 0, `${consoleErrors.length} logged, unexpected: ${unexpected.slice(0, 5).join(' | ')}`);
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
