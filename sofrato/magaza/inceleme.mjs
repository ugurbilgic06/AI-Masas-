// Sofrato satın alma inceleme görselleri: App Store Connect'te her ürünün "Review Screenshot" alanı için, o ürün seçiliyken
// abonelik ekranı (İngilizce, ABD fiyatları), 1290×2796. Yerel deneme düzeni açık olmalı (sofrato/deneme/baslat.sh).
// Mağaza burada taklittir: Capacitor ve Purchases yerine ürünleri ABD fiyatıyla veren küçük bir nesne konur, /api/durum
// yanıtında satış açık gösterilir. Gerçek sunucuda ve uygulamada satış bu betikle açılmaz.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/magaza/inceleme.mjs  → magaza/gorseller-en/inceleme-<ürün>.jpg
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const CIKTI = join(BURASI, "gorseller-en");
mkdirSync(CIKTI, { recursive: true });

// Fiyatlar 22 Ara 00.47 UTC kararı (Türkiye dışı); dakikalar sunucunun varsayılan ayarından okunur.
const sunucu = readFileSync(join(BURASI, "../sunucu/worker.js"), "utf8");
const ayar = (ad) => {
  const m = sunucu.match(new RegExp(`^  ${ad}: (\\d+|"[^"]*")`, "m"));
  if (!m) throw new Error(`worker.js'de ayar yok: ${ad}`);
  return JSON.parse(m[1]);
};
const planlar = { sef_dk: ayar("sef_dk"), bassef_dk: ayar("bassef_dk") };
const paketler = Object.fromEntries(ayar("paket_urun").split(",").map((x) => x.split("=")).map(([u, sn]) => [u, sn / 60]));

const paket = (identifier, packageType, urun, price, ek = {}) =>
  ({ identifier, packageType, product: { identifier: urun, priceString: `$${price}`, price, currencyCode: "USD", ...ek } });
const TEKLIFLER = {
  current: { availablePackages: [
    paket("$rc_monthly", "MONTHLY", "sofrato_sef_aylik", 6.99, { subscriptionPeriod: "P1M", pricePerMonthString: "$6.99" }),
    paket("$rc_custom_bassef", "CUSTOM", "sofrato_bassef_aylik", 9.99, { subscriptionPeriod: "P1M", pricePerMonthString: "$9.99" }),
    paket("$rc_annual", "ANNUAL", "sofrato_sef_yillik", 59.99, { subscriptionPeriod: "P1Y", pricePerMonthString: "$5.00" }),
  ] },
  all: { ek_dakika: { availablePackages: [paket("$rc_custom_ek_10", "CUSTOM", "sofrato_ek_10", 1.99), paket("$rc_custom_ek_30", "CUSTOM", "sofrato_ek_30", 4.99)] } },
};
const EKRANLAR = [
  { urun: "sofrato_sef_aylik", fiyat: "$6.99" },
  { urun: "sofrato_bassef_aylik", fiyat: "$9.99" },
  { urun: "sofrato_sef_yillik", fiyat: "$59.99" },
  { urun: "sofrato_ek_10", fiyat: "$1.99" },
  { urun: "sofrato_ek_30", fiyat: "$4.99" },
];

const tarayici = await chromium.launch();
await Promise.all(EKRANLAR.map(async (e) => {
  const cihaz = `inceleme-${e.urun.replaceAll("_", "-")}-${Date.now()}`;
  const gercek = await (await fetch(`${ADRES}api/durum?cihaz=${cihaz}`)).json();
  if (!gercek.ok) throw new Error(`durum alınamadı: ${JSON.stringify(gercek)}`);
  const durum = { ...gercek, satis: true, rc: { ios: "taklit", android: "" }, planlar, paketler, paket_sn: 0 };
  const ctx = await tarayici.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, locale: "en-US" });
  await ctx.addInitScript(({ teklifler, kayit }) => {
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify(kayit));
    const tamam = async () => ({ customerInfo: { entitlements: { active: {} }, managementURL: null } });
    window.Capacitor = {
      getPlatform: () => "ios",
      Plugins: { Purchases: { configure: async () => {}, getOfferings: async () => teklifler, getCustomerInfo: tamam, restorePurchases: tamam, purchasePackage: tamam } },
    };
  }, {
    teklifler: TEKLIFLER,
    kayit: { cihaz, ilerleme: {}, ayar: { dil: "en", gorunum: "acik", kamera: "environment", hareket: false }, onay: { t: Date.now(), surum: 2 } },
  });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on("pageerror", (h) => hatalar.push(h.message));
  await p.route("**/api/durum**", (yol) => yol.fulfill({ json: durum }));
  await p.route("**/api/sayac", (yol) => yol.fulfill({ json: { ok: true } }));
  await p.goto(ADRES, { waitUntil: "load" });
  await p.addStyleTag({ content: ":root { --ust: 54px !important; --alt: 34px !important; }" });
  await p.waitForFunction(() => window.__sofrato?.ui?.yuklendi && window.__sofrato.durum.satis, null, { timeout: 15000 });
  await p.evaluate(() => window.__sofrato.git("abonelik"));
  const plan = p.locator("label.plan", { has: p.locator(".fiyat > span", { hasText: e.fiyat }) });
  await plan.waitFor({ timeout: 15000 });
  await p.waitForFunction(() => document.querySelectorAll("label.plan").length === 5);
  await plan.click();
  await p.evaluate(() => document.fonts.ready);
  // Seçili ürünün bulunduğu teklif (seçenekler, düğme, yasal bilgi, bağlantılar) tek karede görünsün.
  await p.evaluate((fiyat) => {
    const plan = [...document.querySelectorAll("label.plan.sec")].find((x) => x.querySelector(".fiyat > span").textContent === fiyat);
    const ekran = document.querySelector(".ekran.abonelik"), t = plan.closest(".teklif");
    const r = t.getBoundingClientRect(), fazla = r.bottom - (innerHeight - 34 - 16);
    if (fazla > 0) ekran.scrollBy(0, Math.min(fazla, r.top - 54 - 70));
  }, e.fiyat);
  await p.mouse.move(0, 0);
  await p.evaluate(() => document.activeElement?.blur());
  await p.waitForTimeout(500);
  const teklif = p.locator("section.teklif", { has: plan });
  const secili = await teklif.locator("label.plan:has(input:checked) .fiyat > span").innerText();
  const dugme = await teklif.locator(".satin-al").innerText();
  if (secili !== e.fiyat || hatalar.length) throw new Error(`${e.urun}: seçili ${secili}, düğme "${dugme}", hata ${hatalar.join(" | ") || "yok"}`);
  const yol = join(CIKTI, `inceleme-${e.urun.replace("sofrato_", "")}.jpg`);
  await p.screenshot({ path: yol, type: "jpeg", quality: 90 });
  console.log("yazıldı", yol, "·", dugme);
  await ctx.close();
}));
await tarayici.close();
