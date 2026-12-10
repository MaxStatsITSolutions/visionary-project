import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.argv[2] ?? process.env.VZ_DEMO_URL ?? 'http://localhost:4174/';
const mode = process.argv[3] ?? 'webgl'; // webgl | nowebgl | reduced
const width = Number(process.argv[4] ?? 1440);
const args = mode === 'nowebgl' ? ['--disable-webgl', '--disable-3d-apis'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'];
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
const chunks = [];
page.on('request', (r) => { const u = r.url(); if (/RoomCanvas|RoomModelSection/.test(u)) chunks.push(u.split('/').pop()); });
await page.goto(BASE + '#/how-it-works');
await page.waitForTimeout(1500);
const gl = await page.evaluate(() => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); });
console.log('webgl in page:', gl, '| chunks before scroll:', JSON.stringify(chunks));
const title = page.locator('#layers-title');
// scroll progressively so reveals trigger
for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(120); }
await title.scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -80));
await page.waitForTimeout(2800);
console.log('chunks after scroll:', JSON.stringify(chunks));
const section = page.locator('section:has(#layers-title)');
const info = async () => page.evaluate(() => {
  const frame = document.querySelector('[aria-describedby] canvas')?.closest('[aria-describedby]') ?? document.querySelector('section:has(#layers-title) [aria-describedby]');
  const pressed = [...document.querySelectorAll('section:has(#layers-title) [aria-pressed]')].map((b) => `${b.textContent || b.getAttribute('aria-label')}=${b.getAttribute('aria-pressed')}`);
  const status = document.querySelector('section:has(#layers-title) [role=status]')?.textContent ?? null;
  return { canvas: !!document.querySelector('section:has(#layers-title) canvas'), role: frame?.getAttribute('role'), label: frame?.getAttribute('aria-label'), pressed, status };
});
console.log('state:', JSON.stringify(await info()));
await section.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/m-${mode}-${width}-1.png` });
if (await page.locator('section:has(#layers-title) canvas').count()) {
  const tool = (name) => section.getByRole('button', { name, exact: true });
  await tool('Plan').click(); await page.waitForTimeout(1600);
  await section.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/m-${mode}-${width}-plan.png` });
  await tool('Elevation').click(); await page.waitForTimeout(1600);
  await section.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/m-${mode}-${width}-elev.png` });
  await tool('Axonometric').click(); await tool('Exploded').click(); await page.waitForTimeout(1600);
  await section.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/m-${mode}-${width}-assembled.png` });
  await tool('Exploded').click();
  await section.getByRole('radio', { name: 'Industrial' }).click();
  await section.getByRole('switch', { name: /Furniture/ }).click();
  await page.waitForTimeout(1800);
  await section.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/m-${mode}-${width}-industrial-nofurn.png` });
  await section.getByRole('switch', { name: /Furniture/ }).click();
  // drag
  const box = await page.locator('section:has(#layers-title) canvas').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2 + 40, { steps: 12 }); await page.mouse.up();
  await page.waitForTimeout(1600);
  console.log('after drag:', JSON.stringify(await info()));
  await section.screenshot({ path: `${process.env.VZ_SHOTS ?? 'qa-shots'}/m-${mode}-${width}-dragged.png` });
  await tool('Turn the model right').click(); await page.waitForTimeout(400);
  await tool('Axonometric').click(); await page.waitForTimeout(1600);
  console.log('after preset:', JSON.stringify((await info()).pressed));
  // frame loop idles: count rAF-driven renders over 1s via canvas toDataURL change? measure via performance of rAF callbacks
}
console.log('errors:', JSON.stringify(errors.filter((e) => !/GPU stall|SwiftShader|WebGL-.*Performance|GL Driver Message/.test(e)), null, 1));
await browser.close();
