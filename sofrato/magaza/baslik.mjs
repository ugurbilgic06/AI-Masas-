// App Store ürün sayfasının geniş başlık görseli (iOS 27 ve sonrası, isteğe bağlı): 3840×1646, PNG, saydamlık yok.
// Yazı taşımaz; bütün dillerde aynısı kullanılır. Ana konu (tava ve konuşan şef) Apple'ın güvenli alanında durur:
// ortadaki 1646×661 (x 1097, y 493). Biçim mağaza görselleriyle aynıdır: düz marka rengi, çizgi zeytin dalı, gölge yok.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/magaza/baslik.mjs  → magaza/gorseller/apple-baslik-3840x1646.png
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const gorsel = (ad) => pathToFileURL(join(BURASI, "../tasarim/gorsel", ad)).href;
const kapak = readFileSync(join(BURASI, "../uygulama/src/tasarim/bilesenler/TarifGorsel.svelte"), "utf8");
const DAL = kapak.match(/viewBox="0 0 100 180"[\s\S]*?>\s*(<path[\s\S]*?)<\/svg/)[1];
const SES = [14, 30, 50, 24, 62, 38, 56, 20, 42, 28, 48, 16];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 1920px; height: 823px; overflow: hidden; }
  body { background: #B93E29; position: relative; }
  .tabak { position: absolute; box-sizing: border-box; border-radius: 50%; overflow: hidden; border: 9px solid #F2C4A8; }
  .tabak img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .dal { position: absolute; width: 330px; fill: none; stroke: #F2C4A8; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; opacity: .75; }
  .balon { position: absolute; left: 1016px; top: 448px; display: flex; align-items: center; gap: 22px; padding: 16px 34px 16px 18px; background: #17130F; border-radius: 60px; }
  .balon img { display: block; width: 84px; height: 84px; border-radius: 50%; border: 3px solid #FBF7F0; }
  .ses { display: flex; align-items: center; gap: 7px; height: 70px; }
  .ses i { width: 7px; border-radius: 4px; background: #F2C4A8; }
</style></head><body>
  <svg class="dal" style="left:330px;top:-330px;transform:rotate(146deg)" viewBox="0 0 100 180">${DAL}</svg>
  <svg class="dal" style="left:1262px;top:560px;transform:rotate(-34deg)" viewBox="0 0 100 180">${DAL}</svg>
  <div class="tabak" style="left:56px;top:250px;width:470px;height:470px"><img src="${gorsel("mutfak-pankek.jpg")}" alt="" style="object-position:50% 62%"></div>
  <div class="tabak" style="left:1430px;top:96px;width:470px;height:470px"><img src="${gorsel("tarif-tavuklu-pad-thai.jpg")}" alt="" style="object-position:50% 60%"></div>
  <div class="tabak" style="left:602px;top:54px;width:716px;height:716px;border-width:12px"><img src="${gorsel("mutfak-antrikot.jpg")}" alt="" style="object-position:50% 45%"></div>
  <div class="balon"><img src="${pathToFileURL(join(BURASI, "../uygulama/src/varliklar/sefler/ada.jpg")).href}" alt=""><span class="ses">${SES.map((h) => `<i style="height:${h}px"></i>`).join("")}</span></div>
</body></html>`;

const gecici = mkdtempSync(join(tmpdir(), "sofrato-baslik-"));
const dosya = join(gecici, "baslik.html");
writeFileSync(dosya, html);
const tarayici = await chromium.launch();
const page = await (await tarayici.newContext({ viewport: { width: 1920, height: 823 }, deviceScaleFactor: 2 })).newPage();
await page.goto(pathToFileURL(dosya).href);
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
const yol = process.argv[2] || join(BURASI, "gorseller/apple-baslik-3840x1646.png");
await page.screenshot({ path: yol });
await tarayici.close();
rmSync(gecici, { recursive: true, force: true });
console.log("yazıldı", yol);
