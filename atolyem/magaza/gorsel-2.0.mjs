// Atölyem / My Workshop 2.0 mağaza görselleri (Atölye defteri): App Store 6,9" (1290×2796), Google Play telefon
// (1080×2160) ve Play öne çıkan görsel (1024×500). Ekranlar yerel deneme düzeninden: magaza/ekran-2.0.mjs (Keşfet,
// Atölyeler, Fotoğraftan yap, ütü boncuğu, giriş) ve canlı ders için deneme/ekran.mjs (Türkçe), deneme/ingilizce.mjs.
// Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/magaza/gorsel-2.0.mjs [--dil=en]
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const EN = process.argv.includes("--dil=en");
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const EKRAN = join(D, "magaza-2.0", EN ? "en" : "tr");
const CANLI = EN ? join(D, "eski-ingilizce", "07-canli-altyazi.png") : join(D, "eski-ekran", "08-canli-altyazi.png");
const CIKTI = join(BURASI, EN ? "gorseller-2.0-en" : "gorseller-2.0");
const YAZI = join(BURASI, "../uygulama/node_modules/@fontsource-variable");
const PROJE = join(BURASI, "../web/projeler");
mkdirSync(CIKTI, { recursive: true });
const GECICI = mkdtempSync(join(tmpdir(), "atolyem-magaza-"));

const ekran = (ad) => join(EKRAN, `${ad}.png`);
// Proje sayısı: Örgü ve tığ 30, Nakış 4, Boncuk ve takı 8, Kil 5 (web/atolyeler.json ve katalogları).
const KARELER_TR = [
  { resim: ekran("kesfet"), etiket: "Keşfet", baslik: "Gördüğün işi<br>hocanla yap", alt: "Dünyada öne çıkan el işleri. Birine dokun, canlı hocan adım adım anlatsın." },
  { resim: CANLI, etiket: "Canlı ders", baslik: "Yapay zekâ hocan<br>işini görür", alt: "Kamerandan bakar, Türkçe ve sesli anlatır." },
  { resim: ekran("foto-sonuc"), etiket: "Fotoğraftan yap", baslik: "Fotoğrafını çek,<br>hocanla yap", alt: "Beğendiğin bir işin tekniğini ve adımlarını çıkarır." },
  { resim: ekran("atolyeler"), etiket: "4 atölye · 47 proje", baslik: "Örgü, nakış,<br>boncuk ve kil", alt: "Başlangıçtan ustalığa, her atölyede adım adım projeler." },
  { resim: ekran("piksel"), etiket: "Ütü boncuğu", baslik: "Fotoğraftan<br>boncuk deseni", alt: "Sevdiğin bir resmi desene çevirir, hocan sıra sıra dizdirir." },
  { resim: ekran("giris"), etiket: "İlk ders", baslik: "Hesap yok,<br>hemen başla", alt: "İlk 10 dakika canlı ders ücretsiz." },
];
const KARELER_EN = [
  { resim: ekran("kesfet"), etiket: "Discover", baslik: "See it,<br>make it", alt: "Trending crafts from around the world. Tap one and your live teacher walks you through it." },
  { resim: CANLI, etiket: "Live lesson", baslik: "Your AI teacher<br>sees your work", alt: "It watches through your camera and explains out loud." },
  { resim: ekran("foto-sonuc"), etiket: "From a photo", baslik: "Snap it,<br>make it together", alt: "It works out the technique and steps of a piece you like." },
  { resim: ekran("atolyeler"), etiket: "4 workshops · 47 projects", baslik: "Yarn, embroidery,<br>beads and clay", alt: "Step-by-step projects in every workshop, from first steps up." },
  { resim: ekran("piksel"), etiket: "Fuse beads", baslik: "Turn a photo<br>into a pattern", alt: "Your phone maps a picture to beads; your teacher has you place them row by row." },
  { resim: ekran("giris"), etiket: "First lesson", baslik: "No account,<br>just start", alt: "Your first 10 minutes of live lessons are free." },
];
const KARELER = EN ? KARELER_EN : KARELER_TR;
const NOT = EN ? "Project photos are illustrative and AI-generated." : "Proje fotoğrafları temsilîdir, yapay zekâyla üretildi.";
const DIL = EN ? "en" : "tr";
const BOYUTLAR = [
  { ad: "apple", W: 1290, H: 2796 },
  { ad: "play", W: 1080, H: 2160 },
];
// Atölye defteri: kâğıt, mürekkep, kök boya kırmızısı; atölye renkleri uygulamadaki kutularla aynı.
const R = { kagit: "#FBFAF4", murekkep: "#1C1C19", ikincil: "#595A52", cizgi: "#CECEC5", marka: "#B6322D" };
const ATOLYE_RENK = ["#D9734E", "#A7BA9F", "#CDB8E5", "#DD946F"];
const yazilar = `<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "archivo/wdth.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "jetbrains-mono/wght.css")).href}">`;

function sayfa(k, W, H) {
  const s = W / 1290;
  const kisa = H / W < 2.1; // Play (1:2): telefon ve yazı biraz küçülür
  const px = (n) => `${Math.round(n * s * (kisa ? 0.94 : 1))}px`;
  const kutular = ATOLYE_RENK.map((r, i) => `<span class="kutu" style="background:${r}"><i>0${i + 1}</i></span>`).join("");
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
  body { background: ${R.kagit}; color: ${R.murekkep}; font-family: "Archivo Variable", sans-serif; display: flex; flex-direction: column;
    box-sizing: border-box; padding: ${px(kisa ? 104 : 140)} ${px(96)} ${px(kisa ? 64 : 80)}; }
  .ust { display: flex; align-items: center; justify-content: space-between; }
  .etiket { font-family: "JetBrains Mono Variable", monospace; font-weight: 600; font-size: ${px(30)}; letter-spacing: .1em;
    text-transform: uppercase; color: ${R.marka}; display: flex; align-items: center; gap: ${px(18)}; }
  .etiket::before { content: ""; width: ${px(44)}; height: ${px(4)}; background: ${R.marka}; }
  .kutular { display: flex; gap: ${px(10)}; }
  .kutu { width: ${px(46)}; height: ${px(46)}; border-radius: ${px(6)}; position: relative; }
  .kutu i { position: absolute; left: ${px(6)}; bottom: ${px(3)}; font: normal 600 ${px(15)}/1 "JetBrains Mono Variable", monospace; color: ${R.murekkep}; opacity: .75; }
  h1 { font-size: ${px(kisa ? 116 : 128)}; line-height: .94; font-weight: 780; font-stretch: 74%; letter-spacing: -.012em;
    margin: ${px(30)} 0 ${px(24)}; text-wrap: balance; min-height: 1.88em; }
  .alt { font-size: ${px(42)}; line-height: 1.28; color: ${R.ikincil}; font-weight: 430; margin: 0; min-height: 2.56em; text-wrap: pretty; }
  .cizgi { height: ${px(3)}; background: ${R.murekkep}; margin: ${px(34)} 0 ${px(kisa ? 40 : 52)}; }
  .sahne { flex: 1; min-height: 0; display: flex; justify-content: center; align-items: flex-start; }
  .telefon { height: 100%; aspect-ratio: 1170 / 2532; box-sizing: border-box; border: ${px(14)} solid ${R.murekkep};
    border-radius: ${px(86)}; overflow: hidden; background: ${R.murekkep}; }
  .telefon img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: ${px(72)}; }
  .not { font-family: "JetBrains Mono Variable", monospace; font-size: ${px(26)}; color: ${R.ikincil}; letter-spacing: .02em; text-align: center; margin-top: ${px(28)}; }
</style></head><body>
  <div class="ust"><div class="etiket">${k.etiket}</div><div class="kutular">${kutular}</div></div>
  <h1>${k.baslik}</h1>
  <p class="alt">${k.alt}</p>
  <div class="cizgi"></div>
  <div class="sahne"><div class="telefon"><img src="${pathToFileURL(k.resim).href}" alt=""></div></div>
  <div class="not">${NOT}</div>
</body></html>`;
}

// Google Play öne çıkan görsel (1024×500): solda ad ve söz, sağda dört atölyenin proje fotoğrafları.
function tanitim() {
  const fotolar = ["amigurumi-cilek.jpg", "nakis-cicek-buketi.jpg", "boncuk-canta-susu.jpg", "kil-mantar.jpg"];
  const m = EN
    ? { etiket: "Live craft lessons", ad: "My<br>Workshop", adBoy: 96, alt: "Your AI teacher sees your work.<br>Yarn, embroidery, beads, clay." }
    : { etiket: "Canlı el işi dersi", ad: "Atölyem", adBoy: 112, alt: "Yapay zekâ hocan işini görür.<br>Örgü, nakış, boncuk, kil." };
  const kareler = fotolar.map((f, i) => `<span class="foto"><img src="${pathToFileURL(join(PROJE, f)).href}" alt=""><i style="background:${ATOLYE_RENK[i]}">0${i + 1}</i></span>`).join("");
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body { background: ${R.kagit}; color: ${R.murekkep}; font-family: "Archivo Variable", sans-serif; position: relative; }
  .sol { position: absolute; left: 60px; top: 66px; width: 440px; }
  .etiket { font-family: "JetBrains Mono Variable", monospace; font-weight: 600; font-size: 17px; letter-spacing: .1em; text-transform: uppercase;
    color: ${R.marka}; display: flex; align-items: center; gap: 12px; }
  .etiket::before { content: ""; width: 28px; height: 3px; background: ${R.marka}; }
  h1 { font-size: ${m.adBoy}px; line-height: .9; font-weight: 780; font-stretch: 74%; letter-spacing: -.012em; margin: 18px 0 16px; }
  .alt { font-size: 28px; line-height: 1.25; color: ${R.ikincil}; font-weight: 430; margin: 0; }
  .izgara { position: absolute; right: 56px; top: 50px; width: 400px; height: 400px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .foto { position: relative; border-radius: 12px; overflow: hidden; background: ${R.cizgi}; }
  .foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .foto i { position: absolute; left: 10px; bottom: 10px; width: 30px; height: 30px; border-radius: 5px; font: normal 600 12px/30px "JetBrains Mono Variable", monospace;
    text-indent: 5px; color: ${R.murekkep}; }
</style></head><body>
  <div class="sol"><div class="etiket">${m.etiket}</div><h1>${m.ad}</h1><p class="alt">${m.alt}</p></div>
  <div class="izgara">${kareler}</div>
</body></html>`;
}

for (const k of KARELER) if (!existsSync(k.resim)) throw new Error(`ekran görüntüsü yok: ${k.resim}`);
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
