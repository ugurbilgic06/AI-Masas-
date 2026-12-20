// Atölyem 1.1 mağaza görselleri (Desen defteri): App Store 6,9" (1290×2796) ve 6,3" (1206×2622),
// Google Play telefon (1080×2160) ve öne çıkan görsel (1024×500). Ekran görüntüleri deneme düzeninden gelir:
// Türkçe atolyem/deneme/ekran.mjs, İngilizce (Willow Workshop) atolyem/deneme/ingilizce.mjs.
// Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/magaza/gorsel-1.1.mjs [ekran klasörü] [--dil=en]
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const ARG = process.argv.slice(2);
const EN = ARG.includes("--dil=en");
const DENEME = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const EKRAN = ARG.find((a) => !a.startsWith("--")) || `${DENEME}/${EN ? "ingilizce" : "ekran"}`;
const CIKTI = join(BURASI, EN ? "gorseller-1.1-en" : "gorseller-1.1");
const YAZI = join(BURASI, "../uygulama/node_modules/@fontsource-variable");
mkdirSync(CIKTI, { recursive: true });
const GECICI = mkdtempSync(join(tmpdir(), "atolyem-magaza-"));

const KARELER_TR = [
  { ekran: "08-canli-altyazi", etiket: "Canlı ders", baslik: "Hocan<br>ilmeklerini görür", alt: "Kamerandan bakar, Türkçe ve sesli anlatır." },
  { ekran: "10-canli-sayac", etiket: "Örgü şeması", baslik: "Sen ör,<br>hocan saysın", alt: "Şema ve ilmek sayacı hep gözünün önünde." },
  { ekran: "09-yakin-cekim", etiket: "Yakın çekim", baslik: "Yakından bak,<br>hatayı yakala", alt: "İşini kameraya yaklaştır, nasıl düzelteceğini söylesin." },
  { ekran: "04-masa-devam", etiket: "7 proje", baslik: "Kaldığın yerden<br>devam et", alt: "Zincirden amigurumiye, adım adım projeler." },
  { ekran: "01-giris", etiket: "İlk ders", baslik: "Hesap yok,<br>hemen başla", alt: "İlk 10 dakika canlı ders ücretsiz." },
];
// İngilizce (Willow Workshop): hocanın yapay zekâ olduğu ilk karede açıkça yazar. Yakın çekim ekranı yerine proje sayfası.
const KARELER_EN = [
  { ekran: "07-canli-altyazi", etiket: "Live lesson", baslik: "Your AI teacher<br>sees your stitches", alt: "Watches through your camera, explains out loud." },
  { ekran: "08-canli-sayac", etiket: "Stitch chart", baslik: "You stitch,<br>it keeps count", alt: "The chart and stitch counter stay in view." },
  { ekran: "05-proje", etiket: "Projects", baslik: "From first chain<br>to amigurumi", alt: "Step-by-step projects, from beginner up." },
  { ekran: "04-masa-devam", etiket: "Your table", baslik: "Pick up where<br>you left off", alt: "Your progress is saved on every project." },
  { ekran: "01-giris", etiket: "First lesson", baslik: "No account,<br>just start", alt: "Your first 10 minutes of live lessons are free." },
];
const KARELER = EN ? KARELER_EN : KARELER_TR;
const NOT = EN ? "Images are illustrative and AI-generated." : "Görüntüler temsilîdir, yapay zekâyla üretildi.";
const DIL = EN ? "en" : "tr";
const BOYUTLAR = [
  { ad: "apple", W: 1290, H: 2796 },
  { ad: "apple63", W: 1206, H: 2622 },
  { ad: "play", W: 1080, H: 2160 },
];

// Uygulamadaki örgü şeması işaretleri (tasarim/simgeler.ts): sık, arttırma.
const SIK = '<path d="m5 5 10 10M15 5 5 15"/>';
const ARTIR = '<path d="M3.5 4 10 17l6.5-13"/><path d="m4.6 9.6 2.8-1.4M12.6 8.2l2.8 1.4"/>';
const isaret = (ic, simdi) => `<span class="${simdi ? "isaret simdi" : "isaret"}"><svg viewBox="0 0 20 20">${ic}</svg></span>`;
const serit = [SIK, SIK, SIK, ARTIR, SIK, SIK, SIK, ARTIR].map((p, i) => isaret(p, i === 5)).join("");

function sayfa(k, W, H) {
  const s = W / 1290; // ölçek: 6,9" tabanı
  const kisa = H / W < 2.1; // Play (1:2) daha basık: telefon küçülür, yazı biraz küçülür
  const px = (n) => `${Math.round(n * s * (kisa ? 0.94 : 1))}px`;
  const resim = pathToFileURL(join(EKRAN, `${k.ekran}.png`)).href;
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "archivo/wdth.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "jetbrains-mono/wght.css")).href}">
<style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
  body {
    background-color: #F6F6F3;
    background-image: radial-gradient(#D6D6CF ${px(2.2)}, transparent ${px(2.6)});
    background-size: ${px(54)} ${px(54)};
    background-position: ${px(27)} ${px(27)};
    color: #141413; font-family: "Archivo Variable", sans-serif;
    display: flex; flex-direction: column; box-sizing: border-box;
    padding: ${px(kisa ? 112 : 150)} ${px(96)} ${px(kisa ? 70 : 84)};
  }
  .etiket { font-family: "JetBrains Mono Variable", monospace; font-weight: 600; font-size: ${px(30)}; letter-spacing: .12em;
    text-transform: uppercase; color: #CF3A49; display: flex; align-items: center; gap: ${px(18)}; }
  .etiket::before { content: ""; width: ${px(44)}; height: ${px(4)}; background: #CF3A49; }
  h1 { font-size: ${px(kisa ? 118 : 132)}; line-height: .94; font-weight: 780; font-stretch: 74%; letter-spacing: -.012em;
    margin: ${px(26)} 0 ${px(22)}; text-wrap: balance; min-height: 1.88em; /* hep iki satır: telefon her karede aynı yerde */ background: #F6F6F3; box-shadow: 0 0 0 ${px(10)} #F6F6F3; }
  .alt { font-size: ${px(44)}; line-height: 1.28; color: #67675F; font-weight: 430; margin: 0; background: #F6F6F3;
    box-shadow: 0 0 0 ${px(8)} #F6F6F3; width: fit-content; }
  .serit { display: flex; gap: ${px(12)}; margin: ${px(36)} 0 ${px(kisa ? 44 : 56)}; }
  .isaret { width: ${px(50)}; height: ${px(50)}; display: grid; place-items: center; background: #F6F6F3; }
  .isaret svg { width: ${px(38)}; height: ${px(38)}; fill: none; stroke: #141413; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .isaret.simdi { background: #F9E3E5; outline: ${px(3)} solid #CF3A49; }
  .isaret.simdi svg { stroke: #CF3A49; }
  .sahne { flex: 1; min-height: 0; display: flex; justify-content: center; align-items: flex-start; }
  .telefon { height: 100%; aspect-ratio: 1170 / 2532; box-sizing: border-box; border: ${px(14)} solid #141413;
    border-radius: ${px(86)}; overflow: hidden; background: #141413; }
  .telefon img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: ${px(72)}; }
  .not { font-family: "JetBrains Mono Variable", monospace; font-size: ${px(28)}; color: #67675F; letter-spacing: .02em;
    text-align: center; margin-top: ${px(30)}; }
</style></head><body>
  <div class="etiket">${k.etiket}</div>
  <h1>${k.baslik}</h1>
  <p class="alt">${k.alt}</p>
  <div class="serit">${serit}</div>
  <div class="sahne"><div class="telefon"><img src="${resim}" alt=""></div></div>
  <div class="not">${NOT}</div>
</body></html>`;
}

// Google Play öne çıkan görsel (1024×500).
function tanitim() {
  const foto = pathToFileURL(join(BURASI, "../tasarim/gorsel/isin-cilek.jpg")).href;
  const m = EN
    ? { etiket: "Live crochet and knitting lessons", ad: "Willow<br>Workshop", adBoy: 92, alt: "Your AI teacher sees your work.<br>Step by step, out loud.", adim: "STEP", not: "Image is illustrative and AI-generated." }
    : { etiket: "Canlı örgü ve tığ dersi", ad: "Atölyem", adBoy: 112, alt: "Kameranı aç, usta yanında.<br>Türkçe, sesli, adım adım.", adim: "ADIM", not: "Görüntü temsilîdir, yapay zekâyla üretildi." };
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "archivo/wdth.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "jetbrains-mono/wght.css")).href}">
<style>
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body { background-color: #F6F6F3; background-image: radial-gradient(#D6D6CF 1.6px, transparent 2px); background-size: 32px 32px;
    background-position: 16px 16px; color: #141413; font-family: "Archivo Variable", sans-serif; position: relative; }
  .sol { position: absolute; left: 64px; top: 70px; width: 470px; }
  .etiket { font-family: "JetBrains Mono Variable", monospace; font-weight: 600; font-size: 17px; letter-spacing: .12em; text-transform: uppercase;
    color: #CF3A49; display: flex; align-items: center; gap: 12px; }
  .etiket::before { content: ""; width: 28px; height: 3px; background: #CF3A49; }
  h1 { font-size: ${m.adBoy}px; line-height: .9; font-weight: 780; font-stretch: 74%; letter-spacing: -.012em; margin: 18px 0 14px; }
  .alt { font-size: 31px; line-height: 1.22; color: #67675F; font-weight: 430; margin: 0; }
  .serit { display: flex; gap: 8px; margin-top: 30px; }
  .isaret { width: 34px; height: 34px; display: grid; place-items: center; background: #F6F6F3; }
  .isaret svg { width: 26px; height: 26px; fill: none; stroke: #141413; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .isaret.simdi { background: #F9E3E5; outline: 2px solid #CF3A49; }
  .isaret.simdi svg { stroke: #CF3A49; }
  .foto { position: absolute; right: 64px; top: 50px; width: 340px; height: 400px; box-sizing: border-box; border: 8px solid #141413;
    border-radius: 30px; overflow: hidden; background: #141413; }
  .foto img { width: 100%; height: 100%; object-fit: cover; border-radius: 22px; display: block; }
  .plaka { position: absolute; left: 22px; top: 22px; background: #FFFFFF; border-radius: 10px; padding: 7px 11px; font-family: "JetBrains Mono Variable", monospace;
    font-size: 14px; letter-spacing: .04em; }
  .plaka b { color: #CF3A49; font-weight: 600; }
  .not { position: absolute; left: 64px; bottom: 26px; font-family: "JetBrains Mono Variable", monospace; font-size: 12.5px; color: #67675F; }
</style></head><body>
  <div class="sol">
    <div class="etiket">${m.etiket}</div>
    <h1>${m.ad}</h1>
    <p class="alt">${m.alt}</p>
    <div class="serit">${serit}</div>
  </div>
  <div class="foto"><img src="${foto}" alt=""><span class="plaka">${m.adim} <b>04</b>/10</span></div>
  <div class="not">${m.not}</div>
</body></html>`;
}

for (const k of KARELER) if (!existsSync(join(EKRAN, `${k.ekran}.png`))) throw new Error(`ekran görüntüsü yok: ${k.ekran} (${EKRAN})`);
const tarayici = await chromium.launch();
for (const b of BOYUTLAR) {
  const ctx = await tarayici.newContext({ viewport: { width: b.W, height: b.H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const [i, k] of KARELER.entries()) {
    const html = join(GECICI, `${b.ad}-${i + 1}.html`);
    writeFileSync(html, sayfa(k, b.W, b.H));
    await page.goto(pathToFileURL(html).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    const yol = join(CIKTI, `${b.ad}-${i + 1}.png`);
    await page.screenshot({ path: yol });
    console.log("yazıldı", yol);
  }
  await ctx.close();
}
{
  const ctx = await tarayici.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const html = join(GECICI, "tanitim.html");
  writeFileSync(html, tanitim());
  await page.goto(pathToFileURL(html).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: join(CIKTI, "play-tanitim-1024x500.png") });
  console.log("yazıldı", join(CIKTI, "play-tanitim-1024x500.png"));
  await ctx.close();
}
await tarayici.close();
rmSync(GECICI, { recursive: true, force: true });
