import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  window.__draws = 0;
  for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    for (const fn of ['drawElements', 'drawArrays']) { const orig = proto[fn]; proto[fn] = function (...a) { window.__draws++; return orig.apply(this, a); }; }
  }
});
await page.goto((process.env.VZ_DEMO_URL ?? 'http://localhost:4174/') + '#/how-it-works');
await page.waitForTimeout(1000);
for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(100); }
await page.locator('#layers-title').scrollIntoViewIfNeeded();
await page.locator('section:has(#layers-title) canvas').waitFor();
const t0 = await page.evaluate(() => window.__draws);
await page.waitForTimeout(500);
const t1 = await page.evaluate(() => window.__draws);
await page.waitForTimeout(3500);
const a = await page.evaluate(() => window.__draws);
await page.waitForTimeout(2000);
const b = await page.evaluate(() => window.__draws);
console.log(`draw calls: first 0.5 s of intro ${t1 - t0}; idle 2 s after settling: ${b - a}`);
await page.locator('section:has(#layers-title)').getByRole('button', { name: 'Plan', exact: true }).click();
await page.waitForTimeout(3000);
const c = await page.evaluate(() => window.__draws);
await page.waitForTimeout(2000);
const d = await page.evaluate(() => window.__draws);
console.log(`after a view change, idle 2 s: ${d - c}`);
await browser.close();
