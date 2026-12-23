// Paylaşım kartı denemesi: biten projede "İşini paylaş", galeriden fotoğraf seçme, paylaşma
// (tarayıcıda indirme) ve ders sonunda ilerleme kartı. Kartlar ve ekranlar $D/paylas'a yazılır.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/paylas.mjs
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/paylas`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const GALERI = fileURLToPath(new URL("../tasarim/gorsel/kamera-tig.jpg", import.meta.url));
const kareVeri = "data:image/jpeg;base64," + readFileSync(`${D}/kendi-is.jpg`).toString("base64");

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const ctx = await tarayici.newContext({
  ...devices["iPhone 13"],
  viewport: { width: 390, height: 844 },
  screen: { width: 390, height: 844 },
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
  permissions: ["camera", "microphone"],
  acceptDownloads: true,
});
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const sonuclar = [];
async function dene(ad, f) {
  try {
    await f();
    sonuclar.push([ad, true]);
    console.log("GEÇTİ", ad);
  } catch (e) {
    sonuclar.push([ad, false]);
    console.log("KALDI", ad, "-", String(e.message || e).split("\n")[0]);
    await page.screenshot({ path: `${CIKTI}/hata-${ad}.png` }).catch(() => {});
  }
}

async function kartKaydet(ad) {
  const b64 = await page.evaluate(async () => {
    const img = document.querySelector(".kart img");
    const b = await (await fetch(img.src)).blob();
    return await new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(",")[1]);
      r.readAsDataURL(b);
    });
  });
  const veri = Buffer.from(b64, "base64");
  writeFileSync(`${CIKTI}/${ad}.jpg`, veri);
  // JPEG başlığından boyut
  let i = 2;
  while (i < veri.length) {
    const tur = veri[i + 1];
    const uz = veri.readUInt16BE(i + 2);
    if (tur >= 0xc0 && tur <= 0xc2) return { g: veri.readUInt16BE(i + 7), y: veri.readUInt16BE(i + 5) };
    i += 2 + uz;
  }
  return null;
}

async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
}

// Açılış ve kayıt: "Tığ işine ilk adım" bitmiş, çilekte 4. adım; ikisinde de dersin son karesi
await page.goto(ADRES);
await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
await page.locator(".ekran.proje .alt-alan .dugme").first().click();
await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
await page.getByRole("button", { name: "Kabul ediyorum" }).click();
await page.getByRole("button", { name: "Başka bir proje seç" }).click();
await page.getByText("İLK DERS İÇİN").waitFor();
await page.evaluate((kare) => {
  const k = JSON.parse(localStorage.getItem("atolyem"));
  const dun = Date.now() - 86400e3;
  k.ilerleme = {
    "tig-ilk-adim": { adim: 7, tamam: [0, 1, 2, 3, 4, 5, 6, 7], son: dun - 86400e3 },
    "amigurumi-cilek": { adim: 3, tamam: [0, 1, 2], son: dun },
  };
  k.son_proje = "amigurumi-cilek";
  localStorage.setItem("atolyem", JSON.stringify(k));
  localStorage.setItem("atolyem-kare:tig-ilk-adim", kare);
  localStorage.setItem("atolyem-kare:amigurumi-cilek", kare);
}, kareVeri);
await page.reload();
await page.getByRole("button", { name: /Derse devam et/ }).waitFor();
// 2.0: biten projeler Projelerim > Biten'de.
async function bitenden() {
  await page.locator("nav.sekmeler button").nth(3).click();
  await page.getByRole("tab", { name: "Biten" }).click();
  await page.getByRole("button", { name: /Tığ işine ilk adım/ }).click();
}

await dene("bitmis-proje-karti", async () => {
  await bitenden();
  await page.getByRole("button", { name: "Yeniden yap" }).waitFor();
  await page.getByRole("button", { name: "İşini paylaş" }).click();
  await page.getByRole("dialog", { name: "İşini paylaş" }).waitFor();
  await page.locator(".kart img").waitFor({ timeout: 10000 });
  await cek("1-panel-bitti");
  const boy = await kartKaydet("kart-bitti");
  if (!boy || boy.g !== 1080 || boy.y !== 1350) throw new Error("kart boyutu " + JSON.stringify(boy));
});

await dene("galeriden-foto", async () => {
  const once = await page.locator(".kart img").getAttribute("src");
  await page.locator('input[type=file]:not([capture])').setInputFiles(GALERI);
  await page.waitForFunction((o) => document.querySelector(".kart img")?.getAttribute("src") !== o, once, { timeout: 10000 });
  await cek("2-panel-galeri");
  await kartKaydet("kart-galeri");
});

await dene("paylas-indirir", async () => {
  const [indirme] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), page.getByRole("button", { name: "Paylaş", exact: true }).click()]);
  if (indirme.suggestedFilename() !== "atolyem-tig-ilk-adim.jpg") throw new Error("dosya adı " + indirme.suggestedFilename());
  await indirme.saveAs(`${CIKTI}/indirilen.jpg`);
  await page.getByText("Kart indirildi.").waitFor({ timeout: 4000 });
});

await dene("ders-sonu-ilerleme-karti", async () => {
  await page.getByRole("dialog").getByRole("button", { name: "Kapat", exact: true }).click();
  await bekle(400);
  await page.getByRole("button", { name: "Geri" }).click();
  await page.locator("nav.sekmeler button").nth(0).click(); // 2.0: kaldığın yer Keşfet'te
  await page.getByRole("button", { name: /Derse devam et/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(3000);
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
  await cek("3-ders-sonu");
  await page.getByRole("button", { name: "İlerlemeni paylaş" }).click();
  await page.getByRole("dialog", { name: "İlerlemeni paylaş" }).waitFor();
  await page.locator(".kart img").waitFor({ timeout: 10000 });
  await cek("4-panel-ilerleme");
  await kartKaydet("kart-ilerleme");
});

await dene("fotografsiz-proje", async () => {
  await page.getByRole("dialog").getByRole("button", { name: "Kapat", exact: true }).click();
  await bekle(300);
  await page.evaluate(() => {
    localStorage.removeItem("atolyem-kare:tig-ilk-adim");
  });
  await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
  await bitenden();
  await page.getByRole("button", { name: "İşini paylaş" }).click();
  await page.getByRole("button", { name: "Fotoğraf çek" }).waitFor();
  await cek("5-panel-fotografsiz");
  await page.locator("input[type=file][capture]").setInputFiles(GALERI);
  await page.locator(".kart img").waitFor({ timeout: 10000 });
});

if (hatalar.length) console.log("SAYFA HATALARI:\n" + hatalar.join("\n"));
const gecen = sonuclar.filter((x) => x[1]).length;
console.log(`ÖZET: ${gecen} / ${sonuclar.length} geçti${hatalar.length ? `, ${hatalar.length} sayfa hatası` : ""}`);
await tarayici.close();
process.exit(gecen === sonuclar.length && !hatalar.length ? 0 : 1);
