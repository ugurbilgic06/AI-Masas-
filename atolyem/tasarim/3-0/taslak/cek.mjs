import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const t = await chromium.launch(); const c = await t.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 }); const p = await c.newPage();
p.on("pageerror", (e) => console.log("HATA", e.message)); p.on("requestfailed", (r) => console.log("YOK", r.url()));
for (const ad of process.argv.slice(2)) {
  await p.goto(new URL(`${ad}.html`, import.meta.url).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
  const tel = await p.$$(".tel");
  for (const e of tel) { const id = await e.getAttribute("id"); await e.screenshot({ path: `cik/${ad}-${id}.png` });
    const tasan = await e.evaluate((k) => { const K = k.getBoundingClientRect(); return [...k.querySelectorAll("[data-t]")].filter((x) => { const r = x.getBoundingClientRect(); return x.scrollWidth > x.clientWidth + 1 || r.right > K.right || r.left < K.left; }).map((x) => x.textContent.slice(0, 40)); });
    if (tasan.length) console.log(ad, id, "TASAN", tasan); }
  console.log(ad, tel.length);
}
await t.close();
