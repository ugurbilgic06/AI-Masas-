// Süre öğrencinin elinde olmayan bir bekleyişte işlemez: şef çağrılıp izin penceresi açık kalırsa şef bağlanmaz, süre başlamaz.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/izin.mjs   (yaklaşık 15 saniye)
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const cihaz = randomUUID();
let kaldi = 0;
const not = (ad, ok, ek = "") => {
  if (!ok) kaldi++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`] });
const ctx = await tarayici.newContext({ ...devices["iPhone 13"], locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
await ctx.addInitScript((cihaz) => {
  if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({ cihaz, ilerleme: {}, ayar: { kamera: "user", kulaklik: false, dil: "tr" }, onay: { t: Date.now(), surum: 2 } }));
  // İzin penceresi: izinVer() çağrılana kadar kamera isteği yanıtlanmaz.
  const asil = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  const izin = new Promise((c) => (window.izinVer = c));
  navigator.mediaDevices.getUserMedia = async (o) => (await izin, asil(o));
}, cihaz);
const page = await ctx.newPage();
page.setDefaultTimeout(10_000);
const baglanti = [];
page.on("websocket", (w) => w.url().includes("/api/canli") && baglanti.push(w));
try {
  await page.goto("http://127.0.0.1:5173/");
  await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("mercimek-corbasi")));
  await page.locator("button.pisir").click();
  await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.waitForTimeout(3000);
  not("izin penceresi açıkken şef bağlanmaz", baglanti.length === 0, `${baglanti.length} bağlantı`);
  await page.evaluate(() => window.izinVer());
  for (let i = 0; i < 50 && !baglanti.length; i++) await page.waitForTimeout(200);
  not("izin verilince şef kendiliğinden bağlanır", baglanti.length === 1, `${baglanti.length} bağlantı`);
} catch (e) {
  not("deneme hatasız bitti", false, String(e.message).split("\n")[0]);
} finally {
  await tarayici.close();
}
process.exit(kaldi ? 1 : 0);
