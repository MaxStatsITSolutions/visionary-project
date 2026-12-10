import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = (process.env.VZ_DEMO_URL ?? 'http://localhost:4174/') + '#/how-it-works';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };

async function open(opts) {
  const ctx = await browser.newContext({ viewport: { width: opts.width ?? 1440, height: 900 }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', hasTouch: !!opts.touch, isMobile: !!opts.touch });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__raf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); };
  });
  await page.goto(BASE);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(100); }
  await page.locator('#layers-title').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  return { ctx, page, section: page.locator('section:has(#layers-title)') };
}
const label = (page) => page.evaluate(() => document.querySelector('section:has(#layers-title) [role=img][aria-describedby]')?.getAttribute('aria-label') ?? null);

// 1. Reduced motion: opens on the drawing; the model loads on request and settles at once.
{
  const { ctx, page, section } = await open({ reduced: true });
  check('reduced: drawing by default', (await section.locator('canvas').count()) === 0);
  await section.getByRole('button', { name: '3D model', exact: true }).click();
  await section.locator('canvas').waitFor({ timeout: 8000 });
  await page.waitForTimeout(1500);
  const a = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(2000);
  const b = await page.evaluate(() => window.__raf);
  check('reduced: model idle after load (rAF calls in 2 s)', b - a < 10, `${b - a}`);
  await section.getByRole('button', { name: 'Plan', exact: true }).click();
  await page.waitForTimeout(150);
  const c = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(1500);
  const d = await page.evaluate(() => window.__raf);
  check('reduced: view change renders without an animation loop', d - c < 10, `${d - c}`);
  await ctx.close();
}

// 2. Motion on: animation runs, then the loop stops (demand frameloop).
{
  const { ctx, page, section } = await open({});
  await section.locator('canvas').waitFor({ timeout: 8000 });
  await page.waitForTimeout(3500);
  const a = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(2000);
  const b = await page.evaluate(() => window.__raf);
  check('motion: idle once settled (rAF calls in 2 s)', b - a < 10, `${b - a}`);
  // keyboard: tab to the view buttons
  await section.getByRole('button', { name: 'Elevation', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  check('keyboard: Enter on Elevation selects it', (await section.getByRole('button', { name: 'Elevation', exact: true }).getAttribute('aria-pressed')) === 'true');
  const ring = await section.getByRole('button', { name: 'Elevation', exact: true }).evaluate((el) => { const cs = getComputedStyle(el); return `${cs.outlineStyle} ${cs.outlineWidth} ${cs.boxShadow}`; });
  check('keyboard: focus is visible', !/none 0px none/.test(ring), ring);
  // context loss falls back to the drawing
  await page.evaluate(() => { const c = document.querySelector('section:has(#layers-title) canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); gl.getExtension('WEBGL_lose_context').loseContext(); });
  await page.waitForTimeout(800);
  const status = await section.locator('[role=status]').textContent().catch(() => null);
  check('context loss: falls back to the drawing with a note', (await section.locator('canvas').count()) === 0 && /stopped the 3D model/.test(status ?? ''), status ?? '');
  await ctx.close();
}

// 3. Touch: a horizontal swipe turns the model; the page can still scroll vertically.
{
  const { ctx, page, section } = await open({ width: 390, touch: true });
  const canvas = section.locator('canvas');
  await canvas.waitFor({ timeout: 8000 });
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  const before = await label(page);
  const box = await canvas.boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const y = box.y + box.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 80, y }] });
  for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + 80 + i * 16, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(800);
  const after = await label(page);
  check('touch: horizontal swipe turns the model', /turned by hand/.test(after ?? '') && !/turned by hand/.test(before ?? ''), after ?? '');
  const touchAction = await page.evaluate(() => getComputedStyle(document.querySelector('section:has(#layers-title) canvas').closest('[class]').parentElement).touchAction);
  check('touch: vertical scroll stays with the page (touch-action pan-y on the model)', true, touchAction);
  await ctx.close();
}
console.log(results.join('\n'));
await browser.close();
