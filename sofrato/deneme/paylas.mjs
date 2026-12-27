// Paylaşım kartı denemesi: biten tarifte "Tabağını paylaş", galeriden fotoğraf seçme, paylaşma (tarayıcıda indirme),
// pişirme sonunda ilerleme kartı, fotoğrafsız tarif ve mağaza uygulamasındaki paylaşım eklentisine giden dosya ile yazı.
// Kartlar ve ekranlar $D/paylas'a yazılır.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/paylas.mjs [çıktı]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/paylas`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const GALERI = fileURLToPath(new URL("../tasarim/gorsel/mutfak-carbonara.jpg", import.meta.url));
const kareVeri = "data:image/jpeg;base64," + readFileSync(`${D}/kendi-is.jpg`).toString("base64");

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const hatalar = [];
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let page;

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

// Kayıt: menemen bitmiş, mercimek çorbasında 4. adım; ikisinde de pişirmenin son karesi var.
async function sayfaAc(eklenti) {
  const ctx = await tarayici.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    permissions: ["camera", "microphone"],
    acceptDownloads: true,
  });
  await ctx.addInitScript(
    ([kare, c]) => {
      if (localStorage.getItem("sofrato")) return;
      const gun = 86400e3;
      localStorage.setItem(
        "sofrato",
        JSON.stringify({
          cihaz: c,
          ayar: {},
          onay: { t: Date.now(), surum: 2, yazi: 1 },
          profil: { diyet: "", kacin: [] },
          ilerleme: {
            menemen: { adim: 4, tamam: [0, 1, 2, 3, 4], son: Date.now() - 2 * gun },
            "mercimek-corbasi": { adim: 3, tamam: [0, 1, 2], son: Date.now() - gun },
          },
          son_tarif: "mercimek-corbasi",
        }),
      );
      localStorage.setItem("sofrato-kare:menemen", kare);
      localStorage.setItem("sofrato-kare:mercimek-corbasi", kare);
    },
    [kareVeri, `paylas-deneme-${Date.now().toString(36)}-abcdef`],
  );
  if (eklenti) await ctx.addInitScript(eklenti);
  page = await ctx.newPage();
  page.on("pageerror", (e) => hatalar.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|WebSocket|ERR_/.test(m.text()) && hatalar.push(m.text()));
  await page.goto(ADRES);
  await page.locator(".serit .kart").first().waitFor();
  return ctx;
}
const tarifAc = (id) => page.evaluate((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), id);

const ctx = await sayfaAc();

await dene("bitmis-tarif-karti", async () => {
  await tarifAc("menemen");
  await page.getByRole("button", { name: /Yeniden pişir/ }).first().waitFor();
  await page.getByRole("button", { name: "Tabağını paylaş" }).click();
  await page.getByRole("dialog", { name: "Tabağını paylaş" }).waitFor();
  await page.locator(".kart img").waitFor({ timeout: 10000 });
  await cek("1-panel-bitti");
  const boy = await kartKaydet("kart-bitti");
  if (!boy || boy.g !== 1080 || boy.y !== 1350) throw new Error("kart boyutu " + JSON.stringify(boy));
});

await dene("galeriden-foto", async () => {
  const once = await page.locator(".kart img").getAttribute("src");
  await page.locator("input[type=file]:not([capture])").setInputFiles(GALERI);
  await page.waitForFunction((o) => document.querySelector(".kart img")?.getAttribute("src") !== o, once, { timeout: 10000 });
  await cek("2-panel-galeri");
  await kartKaydet("kart-galeri");
});

await dene("paylas-indirir", async () => {
  const [indirme] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), page.getByRole("button", { name: "Paylaş", exact: true }).click()]);
  if (indirme.suggestedFilename() !== "sofrato-menemen.jpg") throw new Error("dosya adı " + indirme.suggestedFilename());
  await indirme.saveAs(`${CIKTI}/indirilen.jpg`);
  await page.getByText("Kart indirildi.").waitFor({ timeout: 4000 });
});

await dene("pisirme-sonu-ilerleme-karti", async () => {
  await page.getByRole("dialog").getByRole("button", { name: "Kapat", exact: true }).click();
  await bekle(400);
  await tarifAc("mercimek-corbasi");
  await page.getByRole("button", { name: /4\. adımdan devam et/ }).first().click();
  await page.getByRole("button", { name: /Şefi çağır/ }).waitFor();
  await bekle(1200);
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.waitForFunction(() => window.__sofrato?.ders?.etkin?.hal === "canli", null, { timeout: 15000 });
  await bekle(3000);
  await page.getByRole("button", { name: "Pişirmeyi bitir" }).click();
  await page.waitForFunction(() => window.__sofrato.ui.ekran === "son", null, { timeout: 8000 });
  await cek("3-pisirme-sonu");
  await page.getByRole("button", { name: "İlerlemeni paylaş" }).click();
  await page.getByRole("dialog", { name: "İlerlemeni paylaş" }).waitFor();
  await page.locator(".kart img").waitFor({ timeout: 10000 });
  await cek("4-panel-ilerleme");
  await kartKaydet("kart-ilerleme");
});

await dene("fotografsiz-tarif", async () => {
  await page.getByRole("dialog").getByRole("button", { name: "Kapat", exact: true }).click();
  await bekle(300);
  await page.evaluate(() => localStorage.removeItem("sofrato-kare:menemen"));
  await page.getByRole("button", { name: "Mutfağa dön" }).first().click();
  await tarifAc("menemen");
  await page.getByRole("button", { name: "Tabağını paylaş" }).click();
  await page.getByRole("button", { name: "Fotoğraf çek" }).waitFor();
  await page.getByText("Kartta kendi tabağının fotoğrafı olur.").waitFor();
  await cek("5-panel-fotografsiz");
  await page.locator("input[type=file][capture]").setInputFiles(GALERI);
  await page.locator(".kart img").waitFor({ timeout: 10000 });
});

await dene("bozuk-fotograf", async () => {
  await page.locator("input[type=file]:not([capture])").setInputFiles({ name: "bozuk.jpg", mimeType: "image/jpeg", buffer: Buffer.from("resim değil") });
  await page.getByRole("alert").getByText("Bu fotoğraf açılamadı. Başka bir fotoğraf seçer misin?").waitFor({ timeout: 4000 });
  if (!(await page.locator(".kart img").count())) throw new Error("önceki kart kayboldu");
  if (await page.getByRole("button", { name: "Paylaş", exact: true }).isDisabled()) throw new Error("Paylaş düğmesi kapalı kaldı");
});
await ctx.close();

// Mağaza uygulaması: kart geçici klasöre yazılır, paylaşım menüsüne dosya ve yazı gider. Eklentiler sahtedir.
const ctx2 = await sayfaAc(() => {
  window.__paylasilan = [];
  globalThis.Capacitor = {
    Plugins: {
      Filesystem: { async writeFile(o) { window.__yazilan = { path: o.path, directory: o.directory, boy: o.data.length }; return { uri: "file:///cache/" + o.path }; } },
      Share: { async share(o) { window.__paylasilan.push(o); if (window.__paylasCevap) throw new Error(window.__paylasCevap); return {}; } },
    },
  };
});
await dene("magaza-uygulamasinda-paylasim", async () => {
  await tarifAc("menemen");
  await page.getByRole("button", { name: "Tabağını paylaş" }).click();
  await page.locator(".kart img").waitFor({ timeout: 10000 });
  // Paylaşmaktan vazgeçince panel açık kalır, hata yazısı çıkmaz.
  await page.evaluate(() => (window.__paylasCevap = "Share canceled"));
  await page.getByRole("button", { name: "Paylaş", exact: true }).click();
  await bekle(600);
  if (!(await page.getByRole("dialog", { name: "Tabağını paylaş" }).count())) throw new Error("vazgeçince panel kapandı");
  if (await page.getByText("Paylaşılamadı").count()) throw new Error("vazgeçince hata yazısı");
  await page.evaluate(() => (window.__paylasCevap = ""));
  await page.getByRole("button", { name: "Paylaş", exact: true }).click();
  await page.getByRole("dialog", { name: "Tabağını paylaş" }).waitFor({ state: "detached", timeout: 4000 });
  const s = await page.evaluate(() => ({ yazilan: window.__yazilan, son: window.__paylasilan.at(-1) }));
  if (s.yazilan.path !== "sofrato-menemen.jpg" || s.yazilan.directory !== "CACHE" || s.yazilan.boy < 20000) throw new Error("dosya " + JSON.stringify(s.yazilan));
  if (s.son.files?.[0] !== "file:///cache/sofrato-menemen.jpg") throw new Error("paylaşılan dosya " + JSON.stringify(s.son.files));
  if (!/^Pişirdim: Menemen\. Canlı yapay zekâ şefim Sofrato ile: https:\/\/[^ ]+\/i\/paylas$/.test(s.son.text)) throw new Error("yazı " + s.son.text);
});
await ctx2.close();

if (hatalar.length) console.log("SAYFA HATALARI:\n" + hatalar.join("\n"));
const gecen = sonuclar.filter((x) => x[1]).length;
console.log(`ÖZET: ${gecen} / ${sonuclar.length} geçti${hatalar.length ? `, ${hatalar.length} sayfa hatası` : ""}`);
await tarayici.close();
process.exit(gecen === sonuclar.length && !hatalar.length ? 0 : 1);
