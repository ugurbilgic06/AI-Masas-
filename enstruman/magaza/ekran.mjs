// Müzik Hocam mağaza ekranları: yerel deneme düzeninden (önce enstruman/deneme/baslat.sh) 3x ekran görüntüleri.
// Kamera bir çizimle beslenir (gerçek kişi yok; görselde "temsilîdir" notu var). Mikrofon üretilmiş tonla beslenir:
// akort ekranı La2'yi biraz pes duyar, "Orta Do'yu bul" Do4'ü duyar; canlı derste mikrofon sessizdir, böylece sahte
// model telefon raporuna göre düzeltme yapar. Ekran iPhone gibi 390×844 nokta; üstte 54, altta 34 noktalık güvenli alan
// (uygulamanın --ust/--alt değişkenleri) açılır, gorsel.mjs durum çubuğunu ve ev çizgisini bu alanlara çizer.
// Çalıştırma: NODE_PATH=$(npm root -g) node enstruman/magaza/ekran.mjs [--dil=en]  → /tmp/enstruman-magaza/<dil>/*.png
import { createRequire } from "node:module";
import { atolye } from "../araclar/atolye.mjs";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const DIL = process.argv.includes("--dil=en") ? "en" : "tr";
const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const D = process.env.ENSTRUMAN_MAGAZA || "/tmp/enstruman-magaza";
const CIKTI = join(D, DIL);
const ARAC = join(D, "arac");
mkdirSync(CIKTI, { recursive: true });
mkdirSync(ARAC, { recursive: true });
const SADECE = (process.argv.find((a) => a.startsWith("--ekran=")) || "").slice(8).split(",").filter(Boolean);

// 48 kHz tek kanal WAV: temel frekans ve birkaç harmonik (telli çalgıya benzer). hz 0 ise sessizlik. kesik verilirse
// ton [açık sn, kapalı sn] aralıklarla gelir: "Orta Do'yu bul" yarım saniye tutulmadan bulundu saymaz, ekran
// "Buldun, biraz tut" hâlinde kalır.
function wav(yol, hz, sn = 20, kesik = null, harmonik = [1, 0.5, 0.3, 0.2, 0.12]) {
  const oran = 48000, n = oran * sn, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(oran, 24); b.writeUInt32LE(oran * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  const top = harmonik.reduce((a, x) => a + x, 0);
  for (let i = 0; i < n && hz; i++) {
    let v = 0;
    for (let h = 0; h < harmonik.length; h++) v += harmonik[h] * Math.sin((2 * Math.PI * hz * (h + 1) * i) / oran);
    let g = 1;
    if (kesik) {
      const t = (i / oran) % (kesik[0] + kesik[1]);
      g = t >= kesik[0] ? 0 : Math.min(1, t / 0.01, (kesik[0] - t) / 0.01);
    }
    b.writeInt16LE(Math.round((9000 * g * v) / top), 44 + i * 2);
  }
  writeFileSync(yol, b);
  return yol;
}
const SES = {
  sessiz: wav(join(ARAC, "sessiz.wav"), 0, 30),
  la4pes: wav(join(ARAC, "la4-pes.wav"), 437), // keman La4 440 Hz'den ~12 sent pes: "Teli biraz sık"
  do4: wav(join(ARAC, "do4-kesik.wav"), 261.63, 20, [0.4, 0.25]),
};

// Kamera çizimi: gitarlı bir öğrenci (yüzsüz, düz çizim), uygulamanın kendi gitar çizimiyle.
const kameraHtml = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:480px;height:640px;overflow:hidden}</style></head><body>
${atolye}
<svg width="480" height="640" viewBox="0 0 480 640" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7EBD6"/><stop offset="1" stop-color="#E6D2B3"/></linearGradient>
  <radialGradient id="l" cx=".18" cy=".1" r=".55"><stop offset="0" stop-color="#FFF8E8" stop-opacity=".95"/><stop offset="1" stop-color="#FFF8E8" stop-opacity="0"/></radialGradient></defs>
  <rect width="480" height="640" fill="url(#d)"/><rect width="480" height="640" fill="url(#l)"/>
  <rect x="318" y="70" width="118" height="146" rx="8" fill="#D8C3A2"/><rect x="330" y="82" width="94" height="122" rx="4" fill="#f9d28b" opacity=".75"/>
  <path d="M352 170c10-34 40-52 52-30" stroke="#301c13" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>
  <rect x="0" y="560" width="480" height="80" fill="#CDB693"/>
  <path d="M78 640c6-150 60-232 162-232s156 82 162 232Z" fill="#2E6B5A"/>
  <path d="M206 410h68l-6 38c-18 14-38 14-56 0Z" fill="#C98F6B"/>
  <circle cx="240" cy="318" r="74" fill="#D9A07C"/>
  <path d="M166 318c-4-62 30-96 76-96 50 0 80 36 72 92-12-34-40-50-74-48-34 2-60 20-74 52Z" fill="#3B2A22"/>
  <use href="#guitar" transform="translate(175 514) rotate(72) scale(.58)"/>
  <path d="M300 520c20-8 40-4 52 10" stroke="#C98F6B" stroke-width="26" fill="none" stroke-linecap="round"/>
  <path d="M136 470c14 10 30 12 46 4" stroke="#C98F6B" stroke-width="24" fill="none" stroke-linecap="round"/>
</svg></body></html>`;

async function kameraDosyasi(tarayici) {
  const y4m = join(ARAC, "kamera.y4m");
  if (existsSync(y4m)) return y4m;
  const html = join(ARAC, "kamera.html"), png = join(ARAC, "kamera.png");
  writeFileSync(html, kameraHtml);
  const ctx = await tarayici.newContext({ viewport: { width: 480, height: 640 } });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(html).href);
  await p.screenshot({ path: png });
  await ctx.close();
  execFileSync("ffmpeg", ["-v", "error", "-y", "-loop", "1", "-i", png, "-t", "0.5", "-r", "30", "-pix_fmt", "yuv420p", y4m]);
  return y4m;
}

// Telefonda bir haftalık düzenli çalışma: gitar 1. ders bitti, 2. derste kalındı, bugün 7 dakika, 5 gün üst üste.
// Her ekran ayrı cihaz kimliğiyle açılır: canlı ders süre harcar, öbür ekranlar 5 dakikalık ücretsiz hakkı gösterir.
const durum = (dil, ad, ek = {}) => {
  const g = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const simdi = Date.now();
  const gunler = [4, 3, 2, 1, 0].map((i) => g(simdi - i * 86400000));
  return {
    cihaz: `magaza-${ad}-${Date.now()}`, ayar: { dil, kulaklik: false, kamera: "user", metronom: 0.8, gorunum: "acik" },
    enstrumanlar: ["gitar", "piyano", "baglama"], secili: "gitar", karsilandi: true, son_ders: "gitar-2",
    ilerleme: { "gitar-1": { tamam: [0, 1, 2, 3, 4], adim: 4 }, "gitar-2": { tamam: [0, 1], adim: 2 } },
    gunler, sure: { [gunler[4]]: 7 * 60 + 12 }, yas: simdi, onay_surum: 3, ...ek, ...(ek.ayar ? { ayar: { dil, ...ek.ayar } } : {}),
  };
};

const EKRANLAR = [
  // Hocanın düzeltmesi ("parmağını bir perde ileri al") sap resmindeki notalarla birlikte görünsün.
  { ad: "canli", ses: "sessiz", git: { ad: "ders", id: "gitar-6", adim: 0, canli: true }, canli: true,
    kayit: { ayar: { kulaklik: false, kamera: "user", kamera_acik: true, metronom: 0.8, gorunum: "acik" }, ilerleme: { "gitar-1": { tamam: [0, 1, 2, 3, 4], adim: 4 }, "gitar-6": { tamam: [], adim: 0 } }, son_ders: "gitar-6" } },
  { ad: "bul", ses: "do4", git: { ad: "ders", id: "piyano-1", adim: 2 }, bul: true, kayit: { ilerleme: { "piyano-1": { tamam: [0, 1], adim: 2 } } } },
  { ad: "calis", ses: "sessiz", git: { ad: "calis" } },
  { ad: "kesfet", ses: "sessiz", git: { ad: "kesfet" } },
  { ad: "akort", ses: "la4pes", git: { ad: "araclar", enst: "keman" }, bekle: 2600 },
  // Test yanıtları (soru sırasıyla): şarkılara eşlik, fark etmez, tel, 100 doların altı, yanımda taşımak, hemen çalmak.
  { ad: "test", ses: "sessiz", git: { ad: "test" }, test: [0, 5, 0, 0, 1, 0] },
].filter((e) => !SADECE.length || SADECE.includes(e.ad));

// Ücretsiz süre 1.1.0 ile 5 dakikaya iner; görseller de öyle göstersin (yalnız yerel deneme sunucusu).
const ayar = await fetch("http://127.0.0.1:8787/yonetim/ayar?kod=yerel-test-kodu-1234", { method: "POST", body: new URLSearchParams({ ucretsiz_sn: "300" }), redirect: "manual" });
if (ayar.status !== 303) throw new Error(`yerel sunucu ayarı yazılamadı: ${ayar.status}`);

const tarayici0 = await chromium.launch();
const kamera = await kameraDosyasi(tarayici0);
await tarayici0.close();

for (const e of EKRANLAR) {
  const tarayici = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${SES[e.ses]}`,
      `--use-file-for-fake-video-capture=${kamera}`, "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: DIL === "en" ? "en-US" : "tr-TR", permissions: ["microphone", "camera"] });
  await ctx.addInitScript((k) => { if (!localStorage.getItem("enstruman")) localStorage.setItem("enstruman", JSON.stringify(k)); }, durum(DIL, e.ad, e.kayit));
  const p = await ctx.newPage();
  p.on("pageerror", (h) => console.log("HATA", e.ad, h.message));
  await p.goto(ADRES, { waitUntil: "networkidle" });
  await p.addStyleTag({ content: ":root { --ust: 54px !important; --alt: 34px !important; }" });
  await p.waitForFunction(() => window.__enstruman?.ui?.durum, null, { timeout: 15000 }).catch(() => console.log("uyarı: dakika durumu gelmedi"));
  await p.evaluate((g) => window.__enstruman.ui.git(g), e.git);
  await p.waitForTimeout(600);
  if (e.canli) {
    // Derse "canli" ile girince hoca kendiliğinden çağrılır (1.0.0 (4)'ten beri); düğme yalnız çağrılmadıysa durur.
    await p.waitForTimeout(500);
    if (await p.locator(".cagir").count()) await p.click(".cagir");
    // Hoca selam verir, dinler; mikrofon sessiz olduğu için rapor "duymadı" der ve hoca düzeltme cümlesini söyler.
    // Cümle tamamlanınca hemen çekilir: hoca susunca yeniden "dinle" sayımı başlar.
    const son = DIL === "en" ? "play it once more." : "bir kez daha çal.";
    await p.waitForFunction((m) => (document.querySelector(".sahne")?.textContent || "").toLowerCase().includes(m), son, { timeout: 45000, polling: "raf" });
    // Canlı hoca kartı (kamera ve hocanın sözü) sabit başlığın hemen altında, sap resmi onun altında görünsün.
    await p.evaluate(() => {
      const ek = document.querySelector(".ders > .sayfa"), h = document.querySelector(".sahne");
      if (ek && h) ek.scrollBy({ top: h.getBoundingClientRect().top - ek.getBoundingClientRect().top - 6, behavior: "instant" });
    });
    await p.waitForTimeout(350);
  }
  if (e.bul) {
    // Gösterge alttaki sabit düğmelerin üstünde kalsın; nota duyulup "Buldun, biraz tut" görünür görünmez çekilir.
    // Ekran "Bul · Do4" satırı durum çubuğunun hemen altına gelecek kadar kaydırılır (klavye ve gösterge tam görünür).
    await p.evaluate(() => {
      const ek = document.querySelector(".ders > .sayfa"), h = document.querySelector(".bul .hedef-satir");
      if (ek && h) ek.scrollBy(0, h.getBoundingClientRect().top - ek.getBoundingClientRect().top - 8);
    });
    // Ton kesik geldiği için gösterge boşalıp yeniden dolar: dolduğu anda çekilsin.
    await p.mouse.move(0, 0);
    await p.waitForSelector(".gosterge.bos", { timeout: 20000 });
    await p.waitForSelector(".gosterge.tamam", { timeout: 20000 });
  }
  if (e.test) for (const n of e.test) { await p.click(`.yanit >> nth=${n}`); await p.waitForTimeout(420); }
  if (e.bekle) await p.waitForTimeout(e.bekle);
  if (!e.bul) await p.mouse.move(0, 0);
  await p.screenshot({ path: join(CIKTI, `${e.ad}.png`) });
  console.log("yazıldı", join(CIKTI, `${e.ad}.png`));
  await tarayici.close();
}
