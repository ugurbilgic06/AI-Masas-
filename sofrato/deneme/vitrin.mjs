// Sofrato vitrin ekranları: tasarım önce/sonra karşılaştırması için aynı akışta 15 ekran (2x).
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/vitrin.mjs <çıktı klasörü>
// Başka bir vite adresi için VITRIN_ADRES (ör. eski sürümün kopyası http://127.0.0.1:5174/).
// Yalnız görünen yazıdan bağımsız seçiciler ve yerel denemedeki window.__sofrato kancası kullanılır,
// böylece tasarım değişse de betik aynı kalır.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/vitrin`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const ctx = await tarayici.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
  permissions: ["camera", "microphone"],
});
const simdi = Date.now();
await ctx.addInitScript((t) => {
  if (!localStorage.getItem("sofrato"))
    localStorage.setItem(
      "sofrato",
      JSON.stringify({
        cihaz: "vitrin-cihaz-0001-abcdef",
        ilerleme: { "mercimek-corbasi": { adim: 4, tamam: [0, 1, 2, 3], son: t - 2 * 3600e3 } },
        son_tarif: "mercimek-corbasi",
        ayar: {},
        onay: { t, surum: 2, yazi: 1 },
      }),
    );
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
    document.head.appendChild(s);
  });
}, simdi);
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
page.on("console", (m) => m.type() === "error" && console.log("KONSOL:", m.text()));

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let no = 0;
async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(400);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  await page.screenshot({ path: yol });
  console.log("çekildi", yol);
}
const kaydir = async (y) => {
  await page.evaluate((y) => {
    const e = document.querySelector(".tarif-icerik") ?? document.querySelector(".ekran");
    if (e && e.scrollHeight > e.clientHeight + 4) e.scrollTo(0, y);
    else window.scrollTo(0, y);
  }, y);
  await bekle(250);
};
const motor = (kod, arg) => page.evaluate(kod, arg);
const tarifeGit = (id) => motor((id) => { const s = window.__sofrato; s.git("tarif", s.tarifBul(id)); }, id);

await page.goto(ADRES);
await page.getByText("Mercimek çorbası").first().waitFor();
await bekle(800);
// VITRIN_YALNIZ_YENI=1: yalnız 11-15 (hesap, adımlar, afiyet, ilk açılış), ör. eski sürümün kopyasında.
if (!process.env.VITRIN_YALNIZ_YENI) {
  await cek("mutfak");
  await kaydir(640);
  await cek("mutfak-raflar");

  await tarifeGit("menemen");
  await bekle(600);
  await cek("tarif");
  await kaydir(520);
  await cek("tarif-malzeme");
  await page.locator("#adim-baslik").click();
  await page.locator("#adim-baslik").evaluate((e) => {
    e.closest(".tarif-icerik").scrollBy(0, e.getBoundingClientRect().top - 60);
  });
  await cek("tarif-adimlar");

  await tarifeGit("mercimek-corbasi");
  await bekle(500);
  await page.getByRole("button", { name: /Derse başla|Şefle pişir|adımdan devam et|Yeniden/ }).first().click();
  await page.getByRole("button", { name: /Şefi çağır/ }).first().waitFor();
  await bekle(2600);
  await cek("canli-hazirlik");

  await page.getByRole("button", { name: /Şefi çağır/ }).first().click();
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 15000 });
  await bekle(1800);
  await cek("canli");

  await motor(() => {
    const d = window.__sofrato.ders.etkin;
    d.zamanlayiciKur(8, "Soğan kavrulsun", false);
    d.notGoster("Kısık ateş · 20 dk\nKapak aralık kalsın");
  });
  await bekle(600);
  await cek("canli-not");

  await motor(() => window.__sofrato.ders.etkin.zamanlayiciKur(20, "Çorba kısık ateşte", true));
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "bekliyor", null, { timeout: 8000 });
  await bekle(1400);
  await cek("bekleme");

  await motor(() => window.__sofrato.ders.etkin.bitir(null, "kullanici"));
  await bekle(1500);
  await cek("ders-sonu");
} else no = 10;

// Hesap paneli
await motor(() => { window.__sofrato.ui.panel = "hesap"; });
await bekle(900);
await cek("hesap");
await motor(() => { window.__sofrato.ui.panel = null; });
await bekle(500);

// Pişirme sırasında adımlar paneli (olmazsa ekran atlanır, betik sürer)
try {
  await tarifeGit("mercimek-corbasi");
  await bekle(500);
  await page.getByRole("button", { name: /Derse başla|Şefle pişir|adımdan devam et|Yeniden/ }).first().click();
  // Yarım kalan pişirme Hazırlık'ı atlayıp doğrudan bağlanabilir (kaldığın yerden devam).
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli" || [...document.querySelectorAll("button")].some((b) => /Şefi çağır|Kaldığın yerden devam et/.test(b.textContent || "")), null, { timeout: 30000 });
  const cagir = page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ });
  if (await cagir.count()) {
    await bekle(800);
    await cagir.first().click();
  }
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 15000 });
  await bekle(800);
  await motor(() => { window.__sofrato.ui.panel = "adimlar"; });
  await bekle(900);
  await cek("adimlar");
  await motor(() => { window.__sofrato.ui.panel = null; window.__sofrato.ders.etkin.bitir(null, "kullanici"); });
  await bekle(1200);
} catch (e) {
  console.log("adımlar ekranı atlandı:", String(e.message || e).split("\n")[0]);
  await page.screenshot({ path: `${CIKTI}/hata-adimlar.png` });
  no = 12;
  await motor(() => { const s = window.__sofrato; s.ui.panel = null; s.ders.etkin?.bitir(null, "kullanici"); });
  await bekle(800);
}

// Tarif bitti: kutlama ekranı (sonuç doğrudan yazılır)
await motor(() => {
  const s = window.__sofrato;
  s.ders.tarif = s.tarifBul("menemen");
  const n = s.ders.tarif.adimlar.length;
  s.kayit.ilerleme.menemen = { adim: n - 1, tamam: [...Array(n).keys()], son: Date.now() };
  s.ders.sonuc = { kod: "kullanici", neden: null, sureDk: 18, ilerlenen: n, tarifBitti: true, kare: null, sonNot: "Yumurtaları fazla karıştırmadın, kıvamı tam oldu. Sıcak servis et." };
  s.git("son", null);
});
await bekle(1000);
await cek("afiyet");

// İlk açılış: tanıtım ve rıza
await motor(() => { const s = window.__sofrato; s.ui.panel = null; s.kayit.onay = undefined; s.git("mutfak", null); });
await bekle(1000);
await cek("onay-giris");
await page.locator(".alt-alan .dugme").first().click();
await bekle(800);
await cek("onay-riza");

await tarayici.close();
