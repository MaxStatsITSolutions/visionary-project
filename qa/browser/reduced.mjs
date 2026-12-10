import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const routes = ['', 'explore', 'how-it-works', 'studio', 'sign-in', 'privacy'];
for (const [label, opts] of [['os reduce', { reducedMotion: 'reduce' }], ['site toggle off', {}]]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  if (label === 'site toggle off') await ctx.addInitScript(() => localStorage.setItem('vz-motion', 'off'));
  const page = await ctx.newPage();
  for (const r of routes) {
    await page.goto((process.env.VZ_DEMO_URL ?? 'http://localhost:4174/') + '#/' + r);
    await page.waitForTimeout(r === '' ? 1500 : 900);
    const res = await page.evaluate(() => {
      const hidden = [];
      for (const el of document.querySelectorAll('main *')) {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (!r.height || !el.textContent.trim()) continue;
        if (cs.opacity === '0' || cs.visibility === 'hidden') hidden.push(el.tagName.toLowerCase() + ' "' + el.textContent.trim().slice(0, 30) + '"');
      }
      const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().duration > 0 && a.effect.getComputedTiming().iterations === Infinity).length;
      return { reducedClass: document.documentElement.classList.contains('vz-reduced'), hidden: hidden.slice(0, 6), hiddenCount: hidden.length, infinite: running };
    });
    console.log(`${label.padEnd(16)} #/${(r || 'home').padEnd(13)} vz-reduced=${res.reducedClass} hidden=${res.hiddenCount} infinite-anims=${res.infinite}${res.hiddenCount ? ' ' + JSON.stringify(res.hidden) : ''}`);
  }
  await ctx.close();
}
await browser.close();
