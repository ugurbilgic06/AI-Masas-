// Süre öğrencinin elinde olmayan bir bekleyişte işlemez: hoca çağrılıp izin penceresi açık kalırsa hoca bağlanmaz, süre başlamaz.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/izin.mjs   (yaklaşık 15 saniye)
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const cihaz = randomUUID();
let kaldi = 0;
const not = (ad, ok, ek = "") => {
  if (!ok) kaldi++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`] });
const ctx = await tarayici.newContext({ ...devices["iPhone 13"], locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
await ctx.addInitScript((cihaz) => {
  if (!localStorage.getItem("atolyem")) localStorage.setItem("atolyem", JSON.stringify({ cihaz, ilerleme: {}, ayar: { kamera: "user", kulaklik: false }, onay: { t: Date.now(), surum: 4 } }));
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
  await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.waitForTimeout(3000);
  not("izin penceresi açıkken hoca bağlanmaz", baglanti.length === 0, `${baglanti.length} bağlantı`);
  await page.evaluate(() => window.izinVer());
  for (let i = 0; i < 50 && !baglanti.length; i++) await page.waitForTimeout(200);
  not("izin verilince hoca kendiliğinden bağlanır", baglanti.length === 1, `${baglanti.length} bağlantı`);
} catch (e) {
  not("deneme hatasız bitti", false, String(e.message).split("\n")[0]);
} finally {
  await tarayici.close();
}
process.exit(kaldi ? 1 : 0);
