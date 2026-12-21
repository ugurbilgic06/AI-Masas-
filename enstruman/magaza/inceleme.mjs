// Müzik Hocam satın alma inceleme görselleri: App Store Connect'te her ürünün "Review Screenshot" alanı için, o ürün
// seçiliyken abonelik ekranı (İngilizce, ABD fiyatları), 1290×2796 (App Store ekran görüntüsü ölçüsü). Yerel deneme
// düzeni açık olmalı (enstruman/deneme/baslat.sh).
// Mağaza burada taklittir: Capacitor ve Purchases yerine ürünleri ABD fiyatıyla veren küçük bir nesne konur, /api/durum
// yanıtında satış açık gösterilir. Gerçek sunucuda ve uygulamada satış bu betikle açılmaz.
// Çalıştırma: NODE_PATH=$(npm root -g) node enstruman/magaza/inceleme.mjs  → magaza/gorseller-en/inceleme-<ürün>.jpg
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

// Fiyatlar 21 Ara 17.11 UTC kararı (Türkiye dışı); dakikalar sunucunun varsayılan ayarından okunur.
const sunucu = readFileSync(join(BURASI, "../sunucu/worker.js"), "utf8");
const ayar = (ad) => {
  const m = sunucu.match(new RegExp(`^  ${ad}: (\\d+|"[^"]*")`, "m"));
  if (!m) throw new Error(`worker.js'de ayar yok: ${ad}`);
  return JSON.parse(m[1]);
};
const planlar = { hoca_dk: ayar("hoca_dk"), usta_dk: ayar("usta_dk"), hoca_dk_dis: ayar("hoca_dk_dis"), usta_dk_dis: ayar("usta_dk_dis") };
const paketler = Object.fromEntries(ayar("paket_urun").split(",").map((x) => x.split("=")).map(([u, sn]) => [u, sn / 60]));

const paket = (identifier, packageType, urun, price, ek = {}) =>
  ({ identifier, packageType, product: { identifier: urun, priceString: `$${price}`, price, currencyCode: "USD", ...ek } });
const TEKLIFLER = {
  current: { availablePackages: [
    paket("$rc_monthly", "MONTHLY", "enstruman_hoca_aylik", 12.99, { subscriptionPeriod: "P1M" }),
    paket("usta_aylik", "CUSTOM", "enstruman_usta_aylik", 19.99, { subscriptionPeriod: "P1M" }),
    paket("$rc_annual", "ANNUAL", "enstruman_hoca_yillik", 99.99, { subscriptionPeriod: "P1Y", pricePerMonthString: "$8.33" }),
  ] },
  all: { ek_dakika: { availablePackages: [paket("ek_10", "CUSTOM", "enstruman_ek_10", 1.99), paket("ek_30", "CUSTOM", "enstruman_ek_30", 4.99)] } },
};

// Seçim, ekrandaki fiyata göre yapılır; ek paketler "dakikam bitti" yolundan açılan ekranda önce gelir.
const EKRANLAR = [
  { urun: "enstruman_hoca_aylik", fiyat: "$12.99" },
  { urun: "enstruman_usta_aylik", fiyat: "$19.99" },
  { urun: "enstruman_hoca_yillik", fiyat: "$99.99" },
  { urun: "enstruman_ek_10", fiyat: "$1.99", ek: true },
  { urun: "enstruman_ek_30", fiyat: "$4.99", ek: true },
];

const tarayici = await chromium.launch();
for (const e of EKRANLAR) {
  const cihaz = `inceleme-${e.urun.replaceAll("_", "-")}-${Date.now()}`;
  const gercek = await (await fetch(`${ADRES}api/durum?cihaz=${cihaz}`)).json();
  if (!gercek.ok) throw new Error(`durum alınamadı: ${JSON.stringify(gercek)}`);
  const durum = { ...gercek, satis: true, rc: { ios: "taklit", android: "" }, planlar, paketler, paket_sn: 0, ...(e.ek ? { kalan_sn: 0, taban_kalan_sn: 0 } : {}) };
  const ctx = await tarayici.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, locale: "en-US" });
  await ctx.addInitScript(({ teklifler, kayit }) => {
    if (!localStorage.getItem("enstruman")) localStorage.setItem("enstruman", JSON.stringify(kayit));
    const tamam = async () => ({ customerInfo: { entitlements: { active: {} }, managementURL: null } });
    window.Capacitor = {
      getPlatform: () => "ios",
      isNativePlatform: () => true,
      Plugins: { Purchases: { configure: async () => {}, getOfferings: async () => teklifler, getCustomerInfo: tamam, restorePurchases: tamam, purchasePackage: tamam } },
    };
  }, {
    teklifler: TEKLIFLER,
    kayit: {
      cihaz, ayar: { dil: "en", kulaklik: false, kamera: "user", metronom: 0.8, gorunum: "acik" },
      enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", ilerleme: {}, gunler: [], sure: {}, yas: Date.now(), onay_surum: 3,
    },
  });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on("pageerror", (h) => hatalar.push(h.message));
  await p.route("**/api/durum**", (yol) => yol.fulfill({ json: durum }));
  await p.route("**/api/sayac", (yol) => yol.fulfill({ json: { ok: true } }));
  await p.goto(ADRES, { waitUntil: "load" });
  await p.addStyleTag({ content: ":root { --ust: 54px !important; --alt: 34px !important; }" });
  await p.waitForFunction(() => window.__enstruman?.ui?.satisMumkun, null, { timeout: 15000 });
  await p.evaluate((ek) => window.__enstruman.ui.git({ ad: "abonelik", ek }), !!e.ek);
  const plan = p.locator(".plan", { has: p.locator(".fiyat b", { hasText: e.fiyat }) });
  await plan.waitFor({ timeout: 15000 });
  await plan.click();
  // Seçili ürünün bulunduğu teklif (planlar, düğme, yasal bilgi, bağlantılar) tek karede görünsün; üstte yarım satır kalmasın.
  await p.evaluate(() => {
    const UST = 54 + 12, ekran = document.querySelector(".ekran"), t = document.querySelector(".plan.sec")?.closest(".teklif");
    const r = t.getBoundingClientRect(), fazla = r.bottom - (innerHeight - 34);
    if (fazla > 0) ekran.scrollBy(0, Math.min(fazla, r.top - UST));
    const ilk = [...document.querySelectorAll(".abonelik .baslik, .abonelik .alt-yazi, .dahil li, .abonelik .teklif")].map((x) => x.getBoundingClientRect().top).find((y) => y >= 48);
    if (ekran.scrollTop > 0 && ilk !== undefined && ilk <= r.top) ekran.scrollBy(0, ilk - UST);
  });
  await p.mouse.move(0, 0);
  await p.evaluate(() => document.activeElement?.blur());
  await p.waitForTimeout(500);
  const secili = await p.locator(".teklif", { has: plan }).locator('.plan[aria-checked="true"] .fiyat b').innerText();
  const dugme = await p.locator(".teklif", { has: plan }).locator(".al").innerText();
  if (secili !== e.fiyat || !dugme.includes(e.fiyat) || hatalar.length) throw new Error(`${e.urun}: seçili ${secili}, düğme "${dugme}", hata ${hatalar.join(" | ") || "yok"}`);
  const yol = join(CIKTI, `inceleme-${e.urun.replace("enstruman_", "")}.jpg`);
  await p.screenshot({ path: yol, type: "jpeg", quality: 90 });
  console.log("yazıldı", yol, "·", dugme);
  await ctx.close();
}
await tarayici.close();
