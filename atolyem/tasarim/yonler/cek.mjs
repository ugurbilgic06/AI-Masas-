// Her yön sayfasının panosunu PNG olarak çeker: node cek.mjs a-desen-defteri [olcek]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ad = process.argv[2];
const olcek = Number(process.argv[3] || 2);
const b = await chromium.launch();
const s = await b.newPage({ viewport: { width: 1900, height: 1100 }, deviceScaleFactor: olcek });
await s.goto("file://" + process.cwd() + "/" + ad + ".html", { waitUntil: "networkidle" });
await s.evaluate(() => document.fonts.ready);
await s.waitForTimeout(400);
const pano = await s.$(".pano");
await pano.screenshot({ path: `/tmp/tasarim/${ad}-${olcek}x.png` });
// tek tek ekranlar
const cihazlar = await s.$$(".cihaz");
for (let i = 0; i < cihazlar.length; i++) await cihazlar[i].screenshot({ path: `/tmp/tasarim/${ad}-${i + 1}.png` });
await b.close();
console.log("tamam", ad);
