// Durgun görüntüde kare atlama denemesi: aynı 20 saniyelik pişirmede şefe kaç kare gittiğini sayar.
// A) durgun kamera, kare_esik 0 (1.0 davranışı: her 2 sn, konuşurken her 1 sn)
// B) durgun kamera, kare_esik 3 (yalnız arada bir kare)
// C) 3 sn'de bir değişen kamera, kare_esik 3 (değişimde kare gider)
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/kare.mjs
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const ADRES = "http://127.0.0.1:5173/";
const YONETIM = "http://127.0.0.1:8787/yonetim/ayar?kod=yerel-test-kodu-1234";
const SURE = 20_000;

// Değişen kamera: 3 sn bir fotoğraf, 3 sn başka bir fotoğraf (döngü)
const HAREKET = `${D}/kamera-hareket.y4m`;
if (!existsSync(HAREKET)) {
  const ikinci = new URL("../tasarim/gorsel/mutfak-carbonara.jpg", import.meta.url).pathname;
  const f = "scale=480:640:force_original_aspect_ratio=increase,crop=480:640,setsar=1,fps=5";
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-loop", "1", "-t", "3", "-i", `${D}/kendi-is.jpg`, "-loop", "1", "-t", "3", "-i", ikinci,
    "-filter_complex", `[0:v]${f}[a];[1:v]${f}[b];[a][b]concat=n=2:v=1[v]`, "-map", "[v]", "-pix_fmt", "yuv420p", HAREKET]);
}

async function ayar(esik) {
  const r = await fetch(YONETIM, { method: "POST", body: new URLSearchParams({ kare_esik: String(esik), kare_max_ms: "6000" }), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}

const hatalar = [];
async function olc(kamera, esik) {
  await ayar(esik);
  const tarayici = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${kamera}`, "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => hatalar.push(e.message));
  const kareler = [];
  const yakinlar = [];
  let sesParca = 0;
  page.on("websocket", (ws) =>
    ws.on("framesent", (f) => {
      if (typeof f.payload !== "string") return;
      if (f.payload.includes('"type":"kare"')) kareler.push(Date.now());
      else if (f.payload.includes('"type":"yakin"')) yakinlar.push(Date.now());
      else if (f.payload.includes('"type":"ses"')) sesParca++;
    }),
  );
  // Kayıt ve ilerleme: mercimek çorbasında 4. adımdayız; pişirme doğrudan canlı şef ekranına açılır.
  await ctx.addInitScript((c) => {
    if (localStorage.getItem("sofrato")) return;
    const ilerleme = { "mercimek-corbasi": { adim: 3, tamam: [0, 1, 2], son: Date.now() - 86400e3 } };
    localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ayar: {}, onay: { t: Date.now(), surum: 2, yazi: 1 }, profil: { diyet: "", kacin: [] }, ilerleme, son_tarif: "mercimek-corbasi" }));
  }, `kare-deneme-${Date.now().toString(36)}-abcdef`);
  await page.goto(ADRES);
  await page.locator(".serit .kart").first().waitFor();
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("mercimek-corbasi")));
  await page.getByRole("button", { name: /4\. adımdan devam et/ }).first().click();
  await page.getByRole("button", { name: /Şefi çağır/ }).waitFor();
  await new Promise((c) => setTimeout(c, 1200));
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.waitForFunction(() => window.__sofrato?.ders?.etkin?.hal === "canli", null, { timeout: 15000 });
  // Kameradaki görüntü değişimlerini sayfada ölç (100 ms'de bir 32×18 küçük kare, piksel piksel ortalama fark;
  // iki fotoğrafın ortalama parlaklığı aynı olabilir)
  await page.evaluate(() => {
    const v = document.querySelector("video");
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 18;
    const g = c.getContext("2d", { willReadFrequently: true });
    window.__degisim = [];
    let son = null;
    setInterval(() => {
      if (!v || !v.videoWidth) return;
      g.drawImage(v, 0, 0, 32, 18);
      const d = g.getImageData(0, 0, 32, 18).data;
      const p = new Float32Array(d.length / 4);
      for (let i = 0; i < p.length; i++) p[i] = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000;
      if (son && p.reduce((t, x, i) => t + Math.abs(x - son[i]), 0) / p.length >= 12) window.__degisim.push(Date.now());
      son = p;
    }, 100);
  });
  const bas = Date.now();
  await new Promise((c) => setTimeout(c, SURE));
  const degisim = (await page.evaluate(() => window.__degisim)).filter((t) => t >= bas && t < bas + SURE - 2500);
  const say = kareler.filter((t) => t >= bas && t < bas + SURE);
  const yakin = yakinlar.filter((t) => t >= bas - 3000 && t < bas + SURE);
  // Aralıklar yakın çekimi de kare sayar: geri sayımda olağan kare durur, sonunda net fotoğraf gider.
  const hepsi = [...say, ...yakin.filter((t) => t >= bas)].sort((x, y) => x - y);
  const araliklar = hepsi.slice(1).map((t, i) => t - hepsi[i]);
  // Her görüntü değişiminden sonra en geç bir turda (2 sn + pay) kare gitmeli; yakın çekim geri sayımı (2,4 sn) hariç.
  let denenen = 0;
  const kacan = [];
  for (const c of degisim) {
    if (yakin.some((y) => c >= y - 2700 && c <= y)) continue;
    denenen++;
    if (!say.some((t) => t > c && t <= c + 2300)) kacan.push(+((c - bas) / 1000).toFixed(1));
  }
  await page.getByRole("button", { name: "Pişirmeyi bitir" }).click();
  await page.waitForFunction(() => window.__sofrato.ui.ekran === "son", null, { timeout: 8000 });
  await tarayici.close();
  const sn = (l) => l.map((t) => +((t - bas) / 1000).toFixed(1)).join(" ");
  return { kare: say.length, enUzunAralik: araliklar.length ? Math.max(...araliklar) : null, sesParca, zamanlar: sn(say), yakin: sn(yakin), degisim: sn(degisim), denenen, kacan };
}

// Sahte model her 3. konuşmada bekleme zamanlayıcısı kurar; beklemede kare gitmediği için burada kapatılır.
await fetch("http://127.0.0.1:8790/ayar?bekle=0");
const sonuc = {};
let kod = 0;
try {
  sonuc.A_durgun_esik0 = await olc(`${D}/kamera.y4m`, 0);
  sonuc.B_durgun_esik3 = await olc(`${D}/kamera.y4m`, 3);
  sonuc.C_hareketli_esik3 = await olc(HAREKET, 3);
  console.log(JSON.stringify(sonuc, null, 1));
  const { A_durgun_esik0: a, B_durgun_esik3: b, C_hareketli_esik3: c } = sonuc;
  const denetim = [
    ["eşik 0 her 2 sn ya da daha sık kare gönderir", a.kare >= 9],
    ["durgun görüntüde kare en az yarı yarıya azalır", b.kare <= a.kare / 2],
    ["durgun görüntüde de en geç 6 sn'de bir kare gider", b.enUzunAralik != null && b.enUzunAralik <= 6600],
    ["değişen görüntüde durgundan çok kare gider", c.kare > b.kare],
    ["değişen görüntüde her değişimden sonra bir turda kare gider", c.denenen >= 3 && c.kacan.length === 0],
    ["durgun görüntüde değişim ölçülmez (ölçüm doğru)", b.denenen === 0],
  ];
  for (const [ad, ok] of denetim) console.log(ok ? "GEÇTİ" : "KALDI", ad);
  if (denetim.some((d) => !d[1])) kod = 1;
} finally {
  await ayar(3).catch(() => {}); // yerel ayar varsayılana dönsün
  await fetch("http://127.0.0.1:8790/ayar?bekle=1").catch(() => {});
}
if (hatalar.length) console.log("SAYFA HATALARI:\n" + hatalar.join("\n"));
process.exit(kod || (hatalar.length ? 1 : 0));
