// Müzik Hocam mağaza görselleri (yön A "Canlı ve neşeli"): App Store 6,9" (1290×2796), Google Play telefon (1080×2160)
// ve Play öne çıkan görsel (1024×500). Ekranlar magaza/ekran.mjs'den (yerel deneme düzeni, 3x, 390×844 nokta, güvenli
// alanlar açık); üstteki 54 noktaya durum çubuğu ve ada, alttaki 34 noktaya ev çizgisi çizilir.
// Çalıştırma: NODE_PATH=$(npm root -g) node enstruman/magaza/gorsel.mjs [--dil=en] [--kare=1]  → magaza/gorseller(-en)/
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const EN = process.argv.includes("--dil=en");
// --kare=1,3: yalnız bu kareler (Play öne çıkan görseli de yapılmaz).
const YALNIZ = (process.argv.find((a) => a.startsWith("--kare=")) || "").slice(7).split(",").filter(Boolean).map(Number);
const secili = (i) => !YALNIZ.length || YALNIZ.includes(i + 1);
const DIL = EN ? "en" : "tr";
const EKRAN = join(process.env.ENSTRUMAN_MAGAZA || "/tmp/enstruman-magaza", DIL);
const CIKTI = join(BURASI, EN ? "gorseller-en" : "gorseller");
const YAZI = join(BURASI, "../uygulama/node_modules/@fontsource-variable");
mkdirSync(CIKTI, { recursive: true });
const GECICI = mkdtempSync(join(tmpdir(), "muzik-hocam-magaza-"));

// Uygulamanın kendi çizimleri (tasarim/resimler.ts): işaret, patlama, kıvılcım ve altı enstrüman.
const resimler = readFileSync(join(BURASI, "../uygulama/src/tasarim/resimler.ts"), "utf8");
const sabit = (ad) => JSON.parse(resimler.match(new RegExp(`export const ${ad} = ("(?:[^"\\\\]|\\\\.)*")`))[1]);
const cizim = (id) => JSON.parse(resimler.match(new RegExp(`"${id}": ("(?:[^"\\\\]|\\\\.)*")`))[1]);
const ISARET = sabit("ISARET"), PATLAMA = sabit("PATLAMA"), KIVILCIM = sabit("KIVILCIM");

const R = { limon: "#BEF544", pembe: "#FFAFD4", cam: "#102E28", kagit: "#FFFEF9", sari: "#FFDA57" };
const ekran = (ad) => join(EKRAN, `${ad}.png`);
// Ders sayısı: altı enstrümanda 36 Çırak dersi; katalog 130 enstrüman (web/enstrumanlar.json).
const KARELER = EN
  ? [
      { resim: ekran("canli"), etiket: "Live teacher", baslik: "You play,<br>your teacher listens", alt: "Your AI teacher talks you through it, checks your posture on camera and corrects you right away.", not: "Camera image is illustrative." },
      { resim: ekran("bul"), etiket: "Your phone listens", baslik: "See the right<br>note instantly", alt: "Your phone hears the note you play and shows if it's right, flat or sharp." },
      { resim: ekran("calis"), etiket: "Lessons", baslik: "10 minutes a day,<br>step by step", alt: "Beginner lessons for guitar, bass, piano, violin, ukulele and bağlama." },
      { resim: ekran("kesfet"), etiket: "Discover", baslik: "130 instruments<br>from everywhere", alt: "From qanun to kalimba, meet each one with your teacher. Full courses for six." },
      { resim: ekran("akort"), etiket: "Free tools", baslik: "Free tuner<br>and metronome", alt: "Your phone finds the string and tells you to tighten or loosen it." },
      { resim: ekran("test"), etiket: "Your match", baslik: "Which instrument<br>suits you?", alt: "Take a 6-question quiz, find your match and start right away." },
    ]
  : [
      { resim: ekran("canli"), etiket: "Canlı hoca", baslik: "Sen çal,<br>hocan dinlesin", alt: "Yapay zekâ hocan sesli anlatır, kameradan duruşuna bakar, hatanı hemen düzeltir.", not: "Kamera görüntüsü temsilîdir." },
      { resim: ekran("bul"), etiket: "Telefon dinler", baslik: "Doğru notayı<br>anında gör", alt: "Telefonun çaldığın notayı duyar: doğru mu, pes mi, tiz mi, hemen gösterir." },
      { resim: ekran("calis"), etiket: "Ders yolu", baslik: "Günde 10 dakika,<br>adım adım", alt: "Gitar, bas gitar, piyano, keman, ukulele ve bağlamada sıfırdan başlayan dersler." },
      { resim: ekran("kesfet"), etiket: "Keşfet", baslik: "Dünyanın<br>130 enstrümanı", alt: "Kanundan kalimbaya hepsini hocanla tanı. Altısında baştan sona kurs var." },
      { resim: ekran("akort"), etiket: "Ücretsiz araçlar", baslik: "Akort ve metronom<br>ücretsiz", alt: "Telefonun teli kendisi bulur; sıkmanı mı gevşetmeni mi, söyler." },
      { resim: ekran("test"), etiket: "Sana uygun", baslik: "Hangi enstrüman<br>sana göre?", alt: "6 soruluk testi çöz, sana uygun enstrümanı bul, hemen başla." },
    ];
const AD = EN ? "My Music Teacher" : "Müzik Hocam";
const BOYUTLAR = [
  { ad: "apple", W: 1290, H: 2796 },
  { ad: "play", W: 1080, H: 2160 },
];
const yazilar = `<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "bricolage-grotesque/wght.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(join(YAZI, "inter/wght.css")).href}">`;

// iPhone durum çubuğu (9:41, çekim, kablosuz, pil) ve ada; ekran görüntüsü kâğıt zeminle başlar.
const DURUM = `<svg class="sag" viewBox="0 0 78 14" aria-hidden="true"><g fill="${R.cam}"><rect x="0" y="9" width="3.2" height="4.4" rx="1"/><rect x="4.8" y="6.6" width="3.2" height="6.8" rx="1"/><rect x="9.6" y="4" width="3.2" height="9.4" rx="1"/><rect x="14.4" y="1.4" width="3.2" height="12" rx="1"/>
<path d="M29.5 4.2a10.6 10.6 0 0 1 14.6 0l1.3-1.4a12.5 12.5 0 0 0-17.2 0Zm2.4 2.5a7.2 7.2 0 0 1 9.8 0l1.3-1.4a9.1 9.1 0 0 0-12.4 0Zm2.4 2.5a3.8 3.8 0 0 1 5 0L36.8 12Z"/>
<rect x="52" y="1.2" width="23" height="11.6" rx="3.6" fill="none" stroke="${R.cam}" stroke-opacity=".45" stroke-width="1.1"/><rect x="54" y="3.2" width="19" height="7.6" rx="2.2"/><path d="M76.4 5v4c.9-.3 1.4-1.1 1.4-2s-.5-1.7-1.4-2Z" fill-opacity=".5"/></g></svg>`;

function sayfa(k, i, W, H) {
  const s = W / 1290;
  const kisa = H / W < 2.1; // Play (1:2) biraz daha kısa: yazı ve telefon küçülür
  const px = (n) => `${Math.round(n * s * (kisa ? 0.93 : 1))}px`;
  const zemin = i % 2 ? R.pembe : R.limon;
  const karsit = i % 2 ? R.limon : R.pembe;
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
  body { background: ${zemin}; color: ${R.cam}; font-family: "Inter Variable", sans-serif; display: flex; flex-direction: column; box-sizing: border-box;
    padding: ${px(kisa ? 96 : 120)} ${px(92)} ${px(kisa ? 70 : 96)}; position: relative; }
  .ust { display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2; }
  .marka { display: flex; align-items: center; gap: ${px(18)}; font: 800 ${px(44)}/1 "Bricolage Grotesque Variable", sans-serif; letter-spacing: -.02em; }
  .marka svg { width: ${px(66)}; height: ${px(66)}; padding: ${px(12)}; background: ${R.cam}; color: ${zemin}; border-radius: ${px(22)}; box-sizing: border-box; }
  .etiket { background: ${R.cam}; color: ${zemin}; font-weight: 700; font-size: ${px(32)}; padding: ${px(16)} ${px(28)}; border-radius: 999px; letter-spacing: .01em; }
  h1 { font: 800 ${px(kisa ? 128 : 140)}/.95 "Bricolage Grotesque Variable", sans-serif; letter-spacing: -.035em; margin: ${px(56)} 0 ${px(26)};
    position: relative; z-index: 2; text-wrap: balance; }
  .alt { font-size: ${px(46)}; line-height: 1.3; font-weight: 500; margin: 0; max-width: ${px(1060)}; position: relative; z-index: 2; opacity: .86; min-height: 2.6em; text-wrap: pretty; }
  .sahne { flex: 1; min-height: 0; position: relative; display: flex; justify-content: center; align-items: flex-start; margin-top: ${px(kisa ? 48 : 64)}; }
  .patlama { position: absolute; width: ${px(820)}; height: ${px(820)}; right: ${px(-300)}; top: ${px(-210)}; color: ${karsit}; transform: rotate(${i * 17}deg); }
  .patlama.sol { right: auto; left: ${px(-330)}; top: auto; bottom: ${px(-60)}; width: ${px(560)}; height: ${px(560)}; color: ${R.sari}; transform: rotate(${i * -23}deg); }
  .kivilcim { position: absolute; color: ${R.cam}; }
  .telefon { position: relative; height: 100%; box-sizing: border-box; padding: ${px(15)}; background: ${R.cam};
    border-radius: ${px(104)}; box-shadow: 0 ${px(30)} ${px(70)} rgb(16 46 40 / 22%); }
  .ekran { height: 100%; aspect-ratio: 390 / 844; border-radius: ${px(90)}; overflow: hidden; background: ${R.kagit}; position: relative; }
  .ekran img { width: 100%; height: 100%; display: block; }
  .durum { position: absolute; left: 0; right: 0; top: 0; height: ${(54 / 844) * 100}%; display: flex; align-items: center; justify-content: space-between;
    padding: 0 9% 0 10.5%; box-sizing: border-box; }
  .saat { font-weight: 650; font-size: ${px(40)}; letter-spacing: -.01em; padding-top: 2%; }
  .sag { width: 19%; padding-top: 2%; }
  .ada { position: absolute; left: 50%; top: 1.25%; width: 31.5%; aspect-ratio: 125 / 37; transform: translateX(-50%); background: #000; border-radius: 999px; }
  .ev { position: absolute; left: 50%; bottom: ${(8 / 844) * 100}%; width: 34.4%; height: ${(5 / 844) * 100}%; transform: translateX(-50%); background: ${R.cam}; border-radius: 999px; }
  .not { position: absolute; left: 0; right: 0; bottom: ${px(kisa ? 22 : 30)}; text-align: center; font-size: ${px(26)}; font-weight: 500; opacity: .7; }
</style></head><body>
  <svg class="patlama" viewBox="0 0 100 100" aria-hidden="true">${PATLAMA}</svg>
  <svg class="patlama sol" viewBox="0 0 100 100" aria-hidden="true">${PATLAMA}</svg>
  <div class="ust"><div class="marka"><svg viewBox="0 0 512 512" aria-hidden="true">${ISARET}</svg>${AD}</div><div class="etiket">${k.etiket}</div></div>
  <h1>${k.baslik}</h1>
  <p class="alt">${k.alt}</p>
  <div class="sahne">
    <svg class="kivilcim" viewBox="0 0 24 24" style="width:${px(70)};height:${px(70)};left:${px(10)};top:${px(110)}" fill="currentColor" aria-hidden="true">${KIVILCIM}</svg>
    <svg class="kivilcim" viewBox="0 0 24 24" style="width:${px(44)};height:${px(44)};right:${px(20)};top:${px(560)}" fill="currentColor" aria-hidden="true">${KIVILCIM}</svg>
    <div class="telefon"><div class="ekran">
      <img src="${pathToFileURL(k.resim).href}" alt="">
      <div class="durum"><span class="saat">9:41</span>${DURUM}</div><span class="ada"></span><span class="ev"></span>
    </div></div>
  </div>
  ${k.not ? `<div class="not">${k.not}</div>` : ""}
</body></html>`;
}

// Google Play öne çıkan görsel (1024×500): solda işaret, ad ve söz; sağda pembe patlama üstünde altı enstrüman.
function tanitim() {
  const m = EN
    ? { ad: "My Music<br>Teacher", boy: 84, soz: "Learn an instrument with<br>a live AI teacher" }
    : { ad: "Müzik<br>Hocam", boy: 96, soz: "Canlı yapay zekâ hocanla<br>enstrüman öğren" };
  const yerler = [["gitar", 548, 64, 180, -8], ["keman", 742, 40, 150, 6], ["piyano", 640, 250, 190, 0], ["baglama", 858, 150, 170, 4], ["ukulele", 820, 316, 140, -6], ["bas-gitar", 470, 260, 150, 10]];
  const enstrumanlar = yerler.map(([id, x, y, b, a]) => `<svg viewBox="0 0 120 120" style="position:absolute;left:${x}px;top:${y}px;width:${b}px;height:${b}px;transform:rotate(${a}deg)">${cizim(id)}</svg>`).join("");
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body { background: ${R.limon}; color: ${R.cam}; font-family: "Inter Variable", sans-serif; position: relative; }
  .patlama { position: absolute; left: 470px; top: -120px; width: 680px; height: 680px; color: ${R.pembe}; }
  .sol { position: absolute; left: 64px; top: 70px; width: 420px; }
  .isaret { width: 76px; height: 76px; padding: 14px; box-sizing: border-box; background: ${R.cam}; color: ${R.limon}; border-radius: 24px; display: block; }
  h1 { font: 800 ${m.boy}px/.92 "Bricolage Grotesque Variable", sans-serif; letter-spacing: -.035em; margin: 26px 0 20px; }
  p { font-size: 27px; line-height: 1.25; font-weight: 600; margin: 0; }
</style></head><body>
  <svg class="patlama" viewBox="0 0 100 100" aria-hidden="true">${PATLAMA}</svg>
  ${enstrumanlar}
  <div class="sol"><svg class="isaret" viewBox="0 0 512 512" aria-hidden="true">${ISARET}</svg><h1>${m.ad}</h1><p>${m.soz}</p></div>
</body></html>`;
}

for (const [i, k] of KARELER.entries()) if (secili(i) && !existsSync(k.resim)) throw new Error(`ekran görüntüsü yok: ${k.resim} (önce magaza/ekran.mjs)`);
const tarayici = await chromium.launch();
async function cek(html, W, H, yol) {
  const ctx = await tarayici.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const dosya = join(GECICI, "sayfa.html");
  writeFileSync(dosya, html);
  await page.goto(pathToFileURL(dosya).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: yol });
  await ctx.close();
  console.log("yazıldı", yol);
}
for (const b of BOYUTLAR) for (const [i, k] of KARELER.entries()) if (secili(i)) await cek(sayfa(k, i, b.W, b.H), b.W, b.H, join(CIKTI, `${b.ad}-${i + 1}.png`));
if (!YALNIZ.length) await cek(tanitim(), 1024, 500, join(CIKTI, "play-tanitim-1024x500.png"));
await tarayici.close();
rmSync(GECICI, { recursive: true, force: true });
