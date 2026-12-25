// My Workshop / Atölyem 2.0 mağaza ekranları: yerel deneme düzeninden (vite 5173 → wrangler 8787 → sahte model 8790)
// Türkçe ve İngilizce (ABD) arayüzün mağaza karelerine giren ekranlarını 390×844 @3 (1170×2532) çeker.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/magaza/ekran-2.0.mjs [çıktı klasörü]
// Canlı ders karesi atolyem/deneme/ekran.mjs (Türkçe) ve ingilizce.mjs (İngilizce) çıktısından gelir.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/magaza-2.0`;
const ADRES = "http://127.0.0.1:5173/";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const WEB = new URL("../web/projeler/", import.meta.url).pathname;
const FOTO = join(WEB, "kil-mantar.jpg");
const BONCUK = new URL("./kaynak/utu-boncugu-cilek-yakin.jpg", import.meta.url).pathname; // web/projeler/utu-boncugu-cilek.jpg kırpıntısı
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}

const DILLER = [
  { kod: "tr", locale: "tr-TR", basla: "Başlayalım", kabul: "Kabul ediyorum", akis: "Şu an öne çıkanlar", ne: "Ne yapmak istiyorsun?", hangi: "Hangi atölyede?", tamam: "Bunu birlikte yapabiliriz", boncuk: "Boncuk", piksel: "Fotoğrafından desen çıkardım", sira: "Sıra sıra göster", geri: "Geri" },
  { kod: "en", locale: "en-US", basla: "Let's begin", kabul: "I agree", akis: "Trending now", ne: "What do you want to make?", hangi: "Which workshop?", tamam: null, boncuk: "Beads", piksel: null, sira: null, geri: "Back" },
];

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`] });
await ayar({ desen_acik: "1", desen_deneme: "20", desen_cihaz_gunluk: "50", desen_ag_gunluk: "50" });
try {
  for (const d of DILLER) {
    const klasor = join(CIKTI, d.kod);
    mkdirSync(klasor, { recursive: true });
    const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale: d.locale, permissions: ["camera", "microphone"] });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
    const cek = async (ad) => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete));
      await bekle(500);
      await page.screenshot({ path: join(klasor, `${ad}.png`) });
      console.log("çekildi", d.kod, ad);
    };
    const sekme = (i) => page.locator("nav.sekmeler button").nth(i).click();

    await page.goto(ADRES);
    await page.getByRole("button", { name: d.basla }).waitFor();
    await cek("giris");
    await page.getByRole("button", { name: d.basla }).click();
    await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
    await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
    await page.getByRole("button", { name: d.kabul }).click();
    await page.getByText(d.akis).waitFor();
    // Keşfet: dün yarım kalmış bir proje (kaldığın yer kartı), altında akış.
    await page.evaluate(() => {
      const k = JSON.parse(localStorage.getItem("atolyem"));
      k.ilerleme = { ...k.ilerleme, "amigurumi-cilek": { adim: 3, tamam: [0, 1, 2], son: Date.now() - 20 * 3600e3 } };
      k.son_proje = "amigurumi-cilek";
      localStorage.setItem("atolyem", JSON.stringify(k));
    });
    await page.reload();
    await page.locator("section.devam").waitFor();
    await page.getByText(d.akis).waitFor();
    await bekle(1500);
    await cek("kesfet");

    await sekme(1);
    await page.getByText(d.ne).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await cek("atolyeler");
    await page.locator("button.at").nth(3).click();
    await bekle(800);
    await cek("atolye-kil");

    await sekme(2);
    await page.getByText(d.hangi).waitFor();
    await cek("foto-giris");
    await page.locator(".alt-alan label.kutu").click({ position: { x: 12, y: 18 } });
    await page.locator("input[type=file]:not([capture])").setInputFiles(FOTO);
    await page.locator(".sonuc, .tablo, h1").first().waitFor();
    await page.getByRole("button", { name: /Hocayla başla|Start with your teacher|Start with the teacher/ }).waitFor({ timeout: 20000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await cek("foto-sonuc");

    await page.getByRole("button", { name: d.geri }).click();
    await page.locator(".segment button", { hasText: d.boncuk }).first().click();
    await page.locator("button.mod").click();
    await page.locator("input[type=file]:not([capture])").setInputFiles(BONCUK);
    await page.locator(".pano-alan svg").first().waitFor();
    await page.locator('.segment.genis button').nth(1).click(); // Yakın / Close: arka plan azalır
    await bekle(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await cek("piksel");
    await ctx.close();
  }
} finally {
  await ayar({ desen_deneme: "1", desen_cihaz_gunluk: "10", desen_ag_gunluk: "6" }).catch(() => {});
  await tarayici.close();
}
