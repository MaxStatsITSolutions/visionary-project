import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.argv[2] ?? process.env.VZ_DEMO_URL ?? 'http://localhost:4174/';
const routes = (process.argv[3] ?? ',explore,how-it-works,studio,sign-in,privacy').split(',');
const tabs = Number(process.argv[4] ?? 40);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let invisible = 0, total = 0;
for (const r of routes) {
  await page.goto(BASE + '#/' + r);
  await page.waitForTimeout(r === '' ? 4500 : 1500);
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  const seen = [];
  for (let i = 0; i < tabs; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(Number(process.env.WAIT ?? 0));
    const f = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const visibleRing = (node) => { const cs = getComputedStyle(node); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none'); };
      let ok = visibleRing(el);
      // visually hidden inputs show focus on their label/tile
      if (!ok) { let p = el.parentElement; for (let d = 0; d < 3 && p && !ok; d++, p = p.parentElement) ok = visibleRing(p); }
      const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 32);
      return { tag: el.tagName.toLowerCase(), name, ok };
    });
    if (!f) continue;
    total++;
    if (!f.ok) { invisible++; seen.push(`${f.tag}:"${f.name}"`); }
  }
  console.log(`#/${r || '(home)'} — no visible focus on: ${seen.length ? [...new Set(seen)].join(', ') : 'none'}`);
}
console.log(`focus stops checked: ${total}, without visible indicator: ${invisible}`);
await browser.close();
