// Sofrato hareketli görseller: tarif kapağının döngüsü görünürken oynar, kaydırınca ve arka planda durur,
// Hesap'taki "Hareketli görseller" anahtarı ve telefonun "hareketi azalt" ayarı kapatır, video açılmazsa
// fotoğraf yerinde kalır. Önce: sofrato/deneme/baslat.sh.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/hareket.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/hareket`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";

const tarayici = await chromium.launch();
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}

async function sayfaAc(ekSecenek = {}) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    ...ekSecenek,
  });
  const simdi = Date.now();
  await ctx.addInitScript(
    ([t, c]) => {
      if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: 1 } }));
    },
    [simdi, "hareket-deneme-" + simdi.toString(36) + "-abcdef"],
  );
  const page = await ctx.newPage();
  const hatalar = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));
  await page.goto(ADRES);
  await page.locator(".serit .kart").first().waitFor();
  await bekle(500);
  return { ctx, page, hatalar };
}

const tarifAc = async (page, id) => {
  await page.evaluate((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), id);
  await page.locator(".hizli").first().waitFor();
  await bekle(400);
};
// Videoyu taşıyan kaydırılabilir kutuyu (tarif sayfasında .tarif-icerik) sona ya da başa kaydırır.
const kaydir = (page, yer) =>
  page.evaluate((yer) => {
    let e = document.querySelector("video.dongu");
    while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement;
    (e || document.scrollingElement).scrollTop = yer === "son" ? 1e6 : 0;
  }, yer);
const videoDurumu = (page) =>
  page.evaluate(() => {
    const v = document.querySelector("video.dongu");
    if (!v) return null;
    const img = v.parentElement?.querySelector("img");
    return {
      src: v.getAttribute("src"),
      oynuyor: v.classList.contains("oynuyor"),
      duruk: v.paused,
      sessiz: v.muted,
      dongu: v.loop,
      satirIci: v.playsInline,
      opaklik: getComputedStyle(v).opacity,
      foto: !!img && img.complete,
    };
  });

// 1) Normal telefon
{
  const { ctx, page, hatalar } = await sayfaAc();
  console.log("Tarif sayfası kapağı");
  await tarifAc(page, "menemen");
  let d = await videoDurumu(page);
  kontrol("kapakta döngü videosu var", !!d && /\/tarifler\/video\/menemen\.mp4$/.test(d.src), JSON.stringify(d));
  const basladi = await page
    .waitForFunction(() => document.querySelector("video.dongu")?.classList.contains("oynuyor"), null, { timeout: 10000 })
    .then(() => true, () => false);
  kontrol("görününce oynamaya başlar", basladi);
  await bekle(900);
  d = await videoDurumu(page);
  kontrol("sessiz, döngülü, satır içi", !!d && d.sessiz && d.dongu && d.satirIci, JSON.stringify(d));
  kontrol("oynuyor ve fotoğrafın üstüne geçti", !!d && !d.duruk && d.opaklik === "1", JSON.stringify(d));
  kontrol("fotoğraf altta duruyor", !!d && d.foto, JSON.stringify(d));
  await page.screenshot({ path: `${CIKTI}/01-tarif-hareketli.png` });

  console.log("Kaydırma ve arka plan");
  await kaydir(page, "son");
  await bekle(700);
  d = await videoDurumu(page);
  kontrol("kaydırıp görünmez olunca durur", !!d && d.duruk, JSON.stringify(d));
  await kaydir(page, "bas");
  await bekle(700);
  d = await videoDurumu(page);
  kontrol("geri kaydırınca yeniden oynar", !!d && !d.duruk, JSON.stringify(d));
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await bekle(300);
  d = await videoDurumu(page);
  kontrol("uygulama arka plana geçince durur", !!d && d.duruk, JSON.stringify(d));
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await bekle(500);
  d = await videoDurumu(page);
  kontrol("öne gelince sürer", !!d && !d.duruk, JSON.stringify(d));

  console.log("Video açılmazsa");
  await page.route("**/tarifler/video/sutlac.mp4", (r) => r.fulfill({ status: 404, body: "yok" }));
  await tarifAc(page, "sutlac");
  await bekle(1500);
  d = await videoDurumu(page);
  const foto = await page.evaluate(() => !!document.querySelector(".gorsel img"));
  kontrol("bozuk video kalkar, fotoğraf kalır", d === null && foto, JSON.stringify(d));

  console.log("Serbest pişirme");
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("serbest")));
  await bekle(600);
  kontrol("serbest pişirmede video yok", (await videoDurumu(page)) === null);

  console.log("Hesap anahtarı");
  await page.evaluate(() => window.__sofrato.git("hesap", null));
  await bekle(600);
  const anahtar = page.getByRole("switch", { name: /Hareketli görseller/ });
  kontrol("Hesap'ta anahtar var, açık başlar", (await anahtar.count()) === 1 && (await anahtar.getAttribute("aria-checked")) === "true");
  await anahtar.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${CIKTI}/02-hesap-anahtar.png` });
  await anahtar.click();
  await bekle(300);
  const ayar = await page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")).ayar.hareket);
  kontrol("kapatınca telefona yazılır", ayar === false && (await anahtar.getAttribute("aria-checked")) === "false", String(ayar));
  await tarifAc(page, "menemen");
  await bekle(800);
  kontrol("kapalıyken tarifte video yok", (await videoDurumu(page)) === null);
  await page.evaluate(() => window.__sofrato.git("hesap", null));
  await bekle(500);
  await page.getByRole("switch", { name: /Hareketli görseller/ }).click();
  await tarifAc(page, "menemen");
  const yeniden = await page
    .waitForFunction(() => document.querySelector("video.dongu")?.classList.contains("oynuyor"), null, { timeout: 10000 })
    .then(() => true, () => false);
  kontrol("yeniden açınca döngü geri gelir", yeniden);
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

// 2) Telefonda "hareketi azalt" açık
{
  console.log("Hareketi azalt");
  const { ctx, page, hatalar } = await sayfaAc({ reducedMotion: "reduce" });
  await tarifAc(page, "menemen");
  await bekle(1200);
  kontrol("hareketi azalt açıkken video yok", (await videoDurumu(page)) === null);
  kontrol("fotoğraf var", await page.evaluate(() => !!document.querySelector(".gorsel img")));
  kontrol("sayfa hatası yok (azalt)", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

await tarayici.close();
console.log(`\n${gecen} geçti, ${kalan.length} kaldı`);
if (kalan.length) {
  console.log("Kalanlar:\n- " + kalan.join("\n- "));
  process.exit(1);
}
