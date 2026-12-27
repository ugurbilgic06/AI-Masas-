// Sofrato tasarım turu 4 ekranları: hazırlık, şef seçimi, canlı şef, tarif adımları, adımlar paneli; açık ve koyu.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/tur4.mjs <çıktı klasörü>
// Seçiciler görünen yazıdan bağımsız tutulur (window.__sofrato kancası), böylece tasarım değişse de betik aynı kalır.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/tur4`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const OLCEK = Number(process.env.VITRIN_OLCEK || 2);

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});

async function tur(gorunum) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: OLCEK,
    isMobile: true,
    hasTouch: true,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    permissions: ["camera", "microphone"],
  });
  const simdi = Date.now();
  await ctx.addInitScript(
    ([t, g]) => {
      if (!localStorage.getItem("sofrato"))
        localStorage.setItem(
          "sofrato",
          JSON.stringify({
            cihaz: "tur4-cihaz-0001-abcdef",
            ilerleme: { "mercimek-corbasi": { adim: 2, tamam: [0, 1], son: t - 2 * 3600e3 } },
            son_tarif: "mercimek-corbasi",
            ayar: { gorunum: g, sef: "selim" },
            onay: { t, surum: 2, yazi: 1 },
          }),
        );
      document.addEventListener("DOMContentLoaded", () => {
        const s = document.createElement("style");
        s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
        document.head.appendChild(s);
      });
    },
    [simdi, gorunum],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
  const ek = gorunum === "koyu" ? "-koyu" : "";
  async function cek(ad) {
    await page.evaluate(() => document.fonts.ready);
    await bekle(450);
    const yol = `${CIKTI}/${ad}${ek}.png`;
    await page.screenshot({ path: yol });
    console.log("çekildi", yol);
  }
  const s = (kod, arg) => page.evaluate(kod, arg);
  const tarifeGit = (id) => s((id) => { const x = window.__sofrato; x.git("tarif", x.tarifBul(id)); }, id);
  const kaydir = (secici, pay = 90) =>
    s(([q, p]) => {
      const e = document.querySelector(q);
      const k = e?.closest(".tarif-icerik, .ekran");
      if (e && k) k.scrollTo(0, Math.max(0, k.scrollTop + e.getBoundingClientRect().top - p));
    }, [secici, pay]);
  const PISIR = /Şefle pişir|adımdan devam et|Yeniden/;

  await page.goto(ADRES);
  await page.locator(".serit .kart").first().waitFor();
  await bekle(900);
  await cek("01-mutfak");

  // Hazırlık: menemen, iki malzeme ve bir ekipman işaretli
  await tarifeGit("menemen");
  await bekle(500);
  await page.locator("#adim-baslik").click();
  await kaydir(".adim-listesi", 120);
  await s(() => document.querySelector(".adim-listesi li:nth-child(2) .adim-dugme")?.click());
  await bekle(300);
  await cek("02-tarif-adimlar");
  await s(() => document.querySelector(".tarif-icerik")?.scrollTo(0, 0));
  await page.getByRole("button", { name: PISIR }).first().click();
  await bekle(500);
  const kutular = page.locator('[role="checkbox"]');
  await kutular.nth(0).click();
  await kutular.nth(2).click();
  await page.locator(".ekipmanlar button").first().click().catch(() => {});
  await bekle(300);
  await page.locator(".ekran.hazirlik").evaluate((e) => e.scrollTo(0, 0));
  await bekle(200);
  await cek("03-hazirlik-ust");
  await kaydir(".ekipmanlar", 420);
  await cek("03-hazirlik");
  await page.locator(".ekran.hazirlik").evaluate((e) => e.scrollTo(0, e.scrollHeight));
  await cek("04-hazirlik-alt");

  // Şef seçimi paneli
  await s(() => (window.__sofrato.ui.panel = "sefSec"));
  await bekle(700);
  await cek("05-sef-sec");
  await s(() => (window.__sofrato.ui.panel = null));
  await bekle(400);

  // Canlı şef: hazırlık ve canlı hâl
  await page.getByRole("button", { name: /Pişirmeye başla/ }).click().catch(() => {});
  await page.waitForFunction(() => !!window.__sofrato.ders.etkin, null, { timeout: 10000 }).catch(() => {});
  await bekle(2600);
  await cek("06-canli-oncesi");
  await s(() => { const b = [...document.querySelectorAll("button")].find((x) => /Şefi çağır/.test(x.textContent || "")); b?.click(); });
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 15000 }).catch(() => {});
  await bekle(2500);
  await cek("07-canli");
  await s(() => (window.__sofrato.ui.panel = "adimlar"));
  await bekle(800);
  await cek("08-adimlar-paneli");
  await s(() => (window.__sofrato.ui.panel = null));
  await s(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
  await bekle(1500);

  // Hesap (şef satırı ve görünüm)
  await s(() => window.__sofrato.git("hesap", null));
  await bekle(600);
  await cek("09-hesap");
  await ctx.close();
}

const yalniz = process.env.TUR4_GORUNUM;
for (const g of yalniz ? [yalniz] : ["acik", "koyu"]) await tur(g);
await tarayici.close();
