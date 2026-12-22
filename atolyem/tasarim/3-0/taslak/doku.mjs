import { createRequire } from "node:module"; import { writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const t = await chromium.launch(); const p = await t.newPage();
p.on("pageerror", (e) => console.log("HATA", e.message));
await p.goto(new URL("doku.html", import.meta.url).href); await p.waitForFunction(() => window.hazir, null, { timeout: 40000 });
for (const ad of await p.evaluate(() => Object.keys(C))) { const v = await p.evaluate((a) => C[a].toDataURL("image/png"), ad); writeFileSync(`g/d-${ad}.png`, Buffer.from(v.split(",")[1], "base64")); console.log(ad); }
await t.close();
