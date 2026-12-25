// Mantia mağaza görselleri (İngilizce): App Store 6,7" (1290×2796), Google Play telefon (1080×2160) ve Play öne çıkan
// görsel (1024×500). Ekranlar yerel deneme düzeninden, 3x ölçekte:
//   EKRAN_GORUNUM=acik EKRAN_OLCEK=3 node mantia/deneme/ekran.mjs oku,bugun,harita,portre,gokyuzu,uyum,canli /tmp/mantia-magaza/ekran
// Okuma ekranlarındaki fincan ve avuç, sahte kamera akışına konan yapay zekâ üretimi fotoğraflardır (görsellerde not düşülür);
// rehberin sözleri gerçek modelin aynı fotoğraflara ve kartlara yazdığı okumadır (deneme/girdi/okumalar.en.json).
// Çalıştırma: node mantia/magaza/gorsel.mjs [ekran klasörü] [çıktı klasörü=gorseller-en]
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire("/opt/");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }

const BURASI = dirname(fileURLToPath(import.meta.url));
const EKRAN = process.argv[2] || "/tmp/mantia-magaza/ekran";
const CIKTI = process.argv[3] || join(BURASI, "gorseller-en");
const YAZI = join(BURASI, "../uygulama/node_modules/@fontsource-variable");
mkdirSync(CIKTI, { recursive: true });
const GECICI = mkdtempSync(join(tmpdir(), "mantia-magaza-"));
const ekran = (ad) => join(EKRAN, `${ad}.png`);
const DESTE = join(BURASI, "../uygulama/src/okuma/deste"); // tanıtım görselinde Mantia'nın kendi kartları

// Sıra: önce canlı okumalar (kart, fincan, avuç), sonra okuma ve rehber seçimi, harita, portre, günlük, gökyüzü. Play en çok 8
// görsel alır: son iki kare yalnız App Store'da. Avuç okuması üç eyalette kapalı olduğu için notunda yazar.
const KARELER = [
  { resim: ekran("canli-tarot"), etiket: "Live tarot", baslik: "Draw your cards.<br>Talk it through.", alt: "Your AI guide turns them over one by one and reads them to you, out loud." },
  { resim: ekran("canli-kahve"), etiket: "Coffee cup", baslik: "Show your cup.<br>See what’s in it.", alt: "Every shape lights up in your photo while your guide tells you about it.", not: "Cup photo is illustrative. For entertainment and self-reflection, 18+." },
  { resim: ekran("canli-el"), etiket: "Palm reading", baslik: "Your palm,<br>line by line", alt: "Hold up your hand and hear what palm readers have always seen in it.", not: "Palm photo is illustrative. Not offered in Illinois, Texas or Washington. For entertainment, 18+." },
  { resim: ekran("oku"), etiket: "Readings", baslik: "Coffee, tea, tarot<br>and I Ching", alt: "Pick a reading and a guide: warm Selene, grounded Orion or playful Nova." },
  { resim: ekran("portre"), etiket: "Your chart in words", baslik: "A portrait<br>only you could get", alt: "Written from your birth chart in plain words. No horoscope clichés.", not: "The opening is free, all five chapters come with Mantia Plus and Pro. For entertainment, 18+." },
  { resim: ekran("harita-bati"), etiket: "Birth chart", baslik: "Your chart,<br>three ways", alt: "Western, Vedic and Chinese astrology, calculated on your phone." },
  { resim: ekran("bugun"), etiket: "Today", baslik: "Your sky,<br>every day", alt: "Moon phases, retrogrades and a free daily horoscope for every sign." },
  { resim: ekran("gokyuzu"), etiket: "Star map", baslik: "The night<br>you were born", alt: "The real sky over your birthplace, ready to save and share." },
  { resim: ekran("uyum-detay"), etiket: "Compatibility", baslik: "You and<br>your people", alt: "Compare charts with a partner, friends or family.", yalniz: "apple" },
  { resim: ekran("harita-cin"), etiket: "BaZi · Vedic", baslik: "Four Pillars<br>and nakshatras", alt: "Your Chinese zodiac, elements and Day Master, and your Vedic Moon sign.", yalniz: "apple" },
];
const GENEL_NOT = "For entertainment and self-reflection. 18+.";
const BOYUTLAR = [
  { ad: "apple", W: 1290, H: 2796 },
  { ad: "play", W: 1080, H: 2160 },
];
// Uygulamanın gündüz masası (tasarim/temel.css): çağla rengi örtü, dokuma şerit, mürekkep yazı, nar kırmızısı.
const R = { ortu: "#cfdad6", iplik: "rgb(127 159 160 / 24%)", serit: "#7f9fae", kagit: "#fbfaf5", murekkep: "#1d2a2b", ikincil: "#435452", vurgu: "#a3262a" };
const yazilar = `<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "bricolage-grotesque/standard.css")).href}">`;
const YAZI_TIPI = '"Bricolage Grotesque Variable", sans-serif';
/** Örtünün iplik dokusu ve şeridi; en: iplik aralığı, y: şeridin yeri (px). */
const ortu = (en, y) => {
  const ip = Math.max(1, Math.round(en * 0.35));
  const [ince, ara, kalin] = [en, en * 2, en * 5];
  const s1 = y + ince + ara, s2 = s1 + kalin, s3 = s2 + ara;
  return `linear-gradient(transparent ${y}px, ${R.serit} ${y}px ${y + ince}px, transparent ${y + ince}px ${s1}px, ${R.serit} ${s1}px ${s2}px, transparent ${s2}px ${s3}px, ${R.serit} ${s3}px ${s3 + ince}px, transparent ${s3 + ince}px),
    repeating-linear-gradient(0deg, ${R.iplik} 0 ${ip}px, transparent ${ip}px ${en}px), repeating-linear-gradient(90deg, ${R.iplik} 0 ${ip}px, transparent ${ip}px ${en}px), ${R.ortu}`;
};

function sayfa(k, W, H) {
  const s = W / 1290;
  const kisa = H / W < 2.1; // Play (1:2): telefon ve yazı biraz küçülür
  const px = (n) => `${Math.round(n * s * (kisa ? 0.94 : 1))}px`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
  body { background: ${ortu(9, Math.round(H * 0.72))}; color: ${R.murekkep};
    font-family: ${YAZI_TIPI}; display: flex; flex-direction: column; box-sizing: border-box;
    padding: ${px(kisa ? 100 : 140)} ${px(96)} ${px(kisa ? 60 : 76)}; }
  .ust { display: flex; align-items: baseline; justify-content: space-between; font-weight: 640; font-size: ${px(40)}; color: ${R.ikincil}; }
  .marka { color: ${R.vurgu}; font-weight: 700; font-size: ${px(46)}; letter-spacing: -.01em; }
  h1 { font-size: ${px(kisa ? 122 : 136)}; line-height: .98; font-weight: 680; font-stretch: 86%;
    letter-spacing: -.026em; margin: ${px(30)} 0 ${px(26)}; text-wrap: balance; min-height: 1.96em; }
  .alt { font-size: ${px(43)}; line-height: 1.3; color: ${R.ikincil}; font-weight: 500; margin: 0; min-height: 2.6em; text-wrap: pretty; }
  .sahne { flex: 1; min-height: 0; display: flex; justify-content: center; align-items: flex-start; margin-top: ${px(kisa ? 44 : 60)}; }
  .telefon { height: 100%; aspect-ratio: 1170 / 2532; box-sizing: border-box; border: ${px(12)} solid ${R.murekkep};
    border-radius: ${px(86)}; overflow: hidden; background: ${R.murekkep}; box-shadow: 0 ${px(22)} ${px(50)} rgb(29 42 43 / 30%); }
  .telefon img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: ${px(74)}; }
  .not { font-size: ${px(27)}; font-weight: 520; color: ${R.murekkep}; text-align: center; margin-top: ${px(26)}; }
</style></head><body>
  <div class="ust"><div>${k.etiket}</div><div class="marka">Mantia</div></div>
  <h1>${k.baslik}</h1>
  <p class="alt">${k.alt}</p>
  <div class="sahne"><div class="telefon"><img src="${pathToFileURL(k.resim).href}" alt=""></div></div>
  <div class="not">${k.not || GENEL_NOT}</div>
</body></html>`;
}

// Google Play öne çıkan görsel (1024×500): solda ad ve söz, sağda fincan okumasının üst kısmı.
function tanitim() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body { background: ${ortu(5, 430)}; color: ${R.murekkep}; font-family: ${YAZI_TIPI}; position: relative; }
  .sol { position: absolute; left: 64px; top: 88px; width: 480px; }
  .etiket { font-weight: 640; font-size: 23px; color: ${R.ikincil}; }
  h1 { font-size: 112px; line-height: .95; font-weight: 700; font-stretch: 88%; letter-spacing: -.03em; margin: 12px 0 16px -4px; color: ${R.vurgu}; }
  .alt { font-size: 28px; line-height: 1.28; font-weight: 520; margin: 0; }
  .deste { position: absolute; right: 246px; top: 66px; width: 0; }
  .deste img { position: absolute; left: -112px; width: 224px; height: 367px; border-radius: 8px;
    box-shadow: 0 10px 22px rgb(29 42 43 / 30%); transform-origin: 50% 128%; }
  .deste img:nth-child(1) { transform: rotate(-15deg); }
  .deste img:nth-child(2) { transform: rotate(15deg); }
</style></head><body>
  <div class="sol"><div class="etiket">Live astrology &amp; readings</div><h1>Mantia</h1>
  <p class="alt">Show your cup, cards or coins.<br>Your AI guide talks it through.</p></div>
  <div class="deste">${["moon", "sun", "star"].map((k) => `<img src="${pathToFileURL(join(DESTE, `${k}.webp`)).href}" alt="">`).join("")}</div>
</body></html>`;
}

for (const k of KARELER) if (!existsSync(k.resim)) throw new Error(`ekran görüntüsü yok: ${k.resim}`);
const tarayici = await chromium.launch();
try {
  for (const { ad, W, H } of BOYUTLAR) {
    const sayfaB = await tarayici.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    for (const [i, k] of KARELER.filter((k) => !k.yalniz || k.yalniz === ad).entries()) {
      const dosya = join(GECICI, `${ad}-${i}.html`);
      writeFileSync(dosya, sayfa(k, W, H));
      await sayfaB.goto(pathToFileURL(dosya).href);
      await sayfaB.evaluate(() => document.fonts.ready);
      await sayfaB.waitForTimeout(250);
      const cikti = join(CIKTI, `${ad}-${String(i + 1).padStart(2, "0")}.jpg`);
      await sayfaB.screenshot({ path: cikti, type: "jpeg", quality: 92 });
      console.log("ok", cikti);
    }
    await sayfaB.close();
  }
  const s = await tarayici.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const dosya = join(GECICI, "tanitim.html");
  writeFileSync(dosya, tanitim());
  await s.goto(pathToFileURL(dosya).href);
  await s.evaluate(() => document.fonts.ready);
  await s.waitForTimeout(250);
  await s.screenshot({ path: join(CIKTI, "play-tanitim.jpg"), type: "jpeg", quality: 92 });
  console.log("ok play-tanitim");
} finally {
  await tarayici.close();
  rmSync(GECICI, { recursive: true, force: true });
}
