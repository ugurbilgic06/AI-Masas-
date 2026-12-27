// Canlı dersin bittiği ve başlayamadığı anlar (yerel): kalan süre kartı, süre bitince dakika paketleri, bağlantı, yoğunluk ve günlük sınır
// kartları, satış kapalıyken hocasız ders, ek adım sayacı. Taklit hoca ve taklit mağaza. Önce deneme/baslat.sh; aynı anda başka
// deneme çalıştırma (sunucu ayarları değişir, sonunda geri alınır).
// Kullanım: node enstruman/deneme/ders-sonu.mjs   (isteğe bağlı: ADRES, RESIM klasörü, YALNIZ bölüm adı)
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/", RESIM = process.env.RESIM;
const S = "http://127.0.0.1:8787", KOD = "yerel-test-kodu-1234";
const RC = `${process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme"}/kayit/rc-durum.json`;
if (RESIM) mkdirSync(RESIM, { recursive: true });
let kalan = 0;
const sonuc = (ad, ok, ek = "") => { if (!ok) kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"} · ${ad}${ok || !ek ? "" : ` · ${ek}`}`); };
const ayar = (a) => fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
const OLAGAN = { ucretsiz_sn: "600", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000", ip_gunluk_sn: "2400", adim_say: "0", satis_acik: "1", satis_android: "1", rc_android: "goog_deneme", rc_ios: "appl_deneme" };

const baslangicDk = Number(OLAGAN.ucretsiz_sn) / 60;
const paket = (teklif, identifier, packageType, urun, price, ek = {}) => ({
  identifier, packageType, offeringIdentifier: teklif, presentedOfferingContext: { offeringIdentifier: teklif },
  product: { identifier: urun, title: urun, priceString: `₺${price.toFixed(2).replace(".", ",")}`, price, currencyCode: "TRY", introPrice: null, discounts: [], ...ek },
});
const teklif = (identifier, availablePackages) => ({ identifier, metadata: {}, availablePackages });
const planlar = teklif("default", [
  paket("default", "$rc_monthly", "MONTHLY", "enstruman_hoca:aylik", 349.99, { subscriptionPeriod: "P1M" }),
  paket("default", "usta_aylik", "CUSTOM", "enstruman_usta:aylik", 499.99, { subscriptionPeriod: "P1M" }),
  paket("default", "$rc_annual", "ANNUAL", "enstruman_hoca:yillik", 2999.99, { subscriptionPeriod: "P1Y", pricePerMonthString: "₺250,00" }),
]);
const ekler = teklif("ek_dakika", [paket("ek_dakika", "ek_10", "CUSTOM", "enstruman_ek_10", 99.99), paket("ek_dakika", "ek_30", "CUSTOM", "enstruman_ek_30", 249.99)]);
/** RevenueCat'in ek dakika alındıktan sonraki müşteri kaydı. */
function alindi(cihaz, urun) {
  const e = existsSync(RC) ? JSON.parse(readFileSync(RC, "utf8")) : {};
  const k = e[cihaz] ?? { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  (k.non_subscriptions[urun] ??= []).push({ id: `d-${Date.now()}`, purchase_date: new Date().toISOString(), store: "play_store", is_sandbox: true });
  writeFileSync(RC, JSON.stringify({ ...e, [cihaz]: k }));
}

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
async function ac({ ilk = false, magaza = "tamam", dil = "tr", genislik = 390, gorunum = "acik" } = {}) {
  const cihaz = "dsonu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
  const ctx = await tarayici.newContext({ viewport: { width: genislik, height: 844 }, deviceScaleFactor: 2, locale: "tr-TR", permissions: ["microphone"] });
  const s = await ctx.newPage();
  s.setDefaultTimeout(10000);
  await s.exposeFunction("__alindi", (urun) => alindi(cihaz, urun));
  const kayit = { cihaz, ayar: { dil, kulaklik: false, kamera: "user", metronom: 0.8, gorunum }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", ilerleme: {}, gunler: [], sure: {}, yas: Date.now(), onay_surum: 3 };
  await ctx.addInitScript(({ kayit, magaza, planlar, ekler }) => {
    if (kayit && !localStorage.getItem("enstruman")) localStorage.setItem("enstruman", JSON.stringify(kayit));
    window.__istek = [];
    const f = window.fetch.bind(window);
    window.fetch = (u, a) => { if (String(u).endsWith("/api/sayac")) window.__istek.push(JSON.parse(a.body)); return f(u, a); };
    const musteri = { customerInfo: { entitlements: { active: {} }, managementURL: null } };
    window.Capacitor = { getPlatform: () => "android", isNativePlatform: () => true, Plugins: {
      Ekran: { acikTut: async () => {}, ayarlar: async () => {} },
      Purchases: {
        configure: async () => ({}), getCustomerInfo: async () => musteri, restorePurchases: async () => musteri,
        getOfferings: async () => (magaza === "bos" ? { current: null, all: {} } : structuredClone({ current: planlar, all: { default: planlar, ek_dakika: ekler } })),
        purchasePackage: async (o) => {
          if (magaza !== "tamam") throw Object.assign(new Error("mağaza"), magaza === "vazgec" ? { code: "1", userCancelled: true } : { code: "2" });
          await window.__alindi(o.aPackage.product.identifier);
          return musteri;
        },
      },
    } };
  }, { kayit: ilk ? null : kayit, magaza, planlar, ekler });
  s.hatalar = [];
  s.on("pageerror", (e) => s.hatalar.push(String(e)));
  s.basla = async () => { await s.goto(ADRES); await s.waitForFunction(() => window.__enstruman?.ui.durum.ok); };
  s.derse = () => s.evaluate(() => window.__enstruman.ui.git({ ad: "ders", id: "gitar-1", canli: true }));
  s.dugme = (name) => s.getByRole("button", { name, exact: true });
  s.kart = () => s.locator('.bilgi-kart[role="status"]');
  s.resim = async (ad) => { if (RESIM) { await s.waitForTimeout(500); await s.screenshot({ path: `${RESIM}/${ad}.png` }); } };
  s.tasma = () => s.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  s.gorunur = async (yer) => { const k = await yer.boundingBox(); return !!k && k.y >= 0 && k.y + k.height <= 844; };
  return { s, ctx, cihaz };
}
const canli = (s) => s.waitForFunction(() => /Hoca (dinliyor|konuşuyor|çalıyor|düşünüyor)/.test(document.body.innerText), null, { timeout: 15000 }).then(() => true, () => false);
const dene = async (ad, f) => (!process.env.YALNIZ || ad.includes(process.env.YALNIZ)) && f().catch((e) => sonuc(ad, false, String(e).slice(0, 200)));

async function kapatinca() {
  const { s, ctx } = await ac();
  await s.basla();
  await s.derse();
  await canli(s);
  await s.waitForTimeout(3000);
  await s.dugme("Canlı hocayı bitir").click();
  await s.kart().waitFor();
  await s.waitForTimeout(1500);
  const yazi = await s.kart().innerText();
  sonuc("hoca kapatılınca kalan süre, Hocayı çağır ve Planları gör görünür", yazi.includes(`${baslangicDk - 1} dk kaldı · Ücretsiz`) && /Hocayı çağır/.test(yazi) && /Planları gör/.test(yazi), yazi);
  await s.resim("1-kapatinca");
  await s.dugme("Planları gör").click();
  sonuc("Planları gör abonelik ekranını açar", await s.getByText("Canlı hocanla daha çok çal").isVisible());
  await s.dugme("Kapat").click();
  await s.dugme("Hocayı çağır").click();
  sonuc("dönünce hoca yeniden çağrılır", await canli(s));
  sonuc("sayfa hatası yok", !s.hatalar.length, s.hatalar[0]);
  await ctx.close();
}
/** Bir dakikadan az kala kapatılan ders. */
async function azKalinca() {
  const { s, ctx } = await ac();
  await s.basla();
  await s.derse();
  await canli(s);
  await s.waitForTimeout(4000);
  await s.dugme("Canlı hocayı bitir").click();
  await s.kart().waitFor();
  await s.waitForTimeout(1000);
  const yazi = await s.kart().innerText();
  sonuc("bir dakikadan az kalınca kart süren bitti der, Dakika al görünür", /Canlı hoca süren bitti/.test(yazi) && /Dakika al/.test(yazi) && !/0 dk/.test(yazi), yazi);
  await s.resim("1b-az-kalinca");
  await ctx.close();
}
/** Hoca yoğun: model bağlantıyı geri çevirir. */
async function yogun() {
  const { s, ctx } = await ac();
  await s.basla();
  await fetch("http://127.0.0.1:8790/red?durum=429&kac=3");
  await s.derse();
  await s.dugme("Tekrar dene").waitFor({ timeout: 25000 });
  await s.resim("3a-yogun");
  await fetch("http://127.0.0.1:8790/red?kac=0");
  await s.dugme("Tekrar dene").click();
  sonuc("hoca yoğunken kartta Tekrar dene var, sonra bağlanır", await canli(s));
  const giden = await s.evaluate(() => window.__istek.filter((x) => x.a).map((x) => x.a));
  sonuc("başlayamayan ders bir kez baglanamadi sayılır", giden.filter((x) => x === "baglanamadi").length === 1, giden.join());
  await ctx.close();
}
async function internetsiz() {
  const { s, ctx } = await ac();
  await s.basla();
  await ctx.setOffline(true);
  await s.derse();
  await s.dugme("Tekrar dene").waitFor({ timeout: 32000 });
  sonuc("internet yokken kartta Tekrar dene var", /Bağlantı kurulamadı/.test(await s.kart().innerText()));
  await s.resim("3-baglanti");
  await ctx.setOffline(false);
  await s.dugme("Tekrar dene").click();
  sonuc("internet gelince Tekrar dene hocayı bağlar", await canli(s));
  await ctx.close();
}
async function yanitsiz() {
  const { s, ctx } = await ac();
  await s.routeWebSocket(/\/api\/canli/, () => {});
  await s.basla();
  await s.derse();
  const t = Date.now();
  await s.dugme("Tekrar dene").waitFor({ timeout: 40000 }).catch(() => {});
  const sn = Math.round((Date.now() - t) / 1000);
  sonuc("sunucu susarsa çağrı 30 sn'de biter", sn >= 25 && sn <= 33, `${sn} sn`);
  await ctx.close();
}
async function sureBitince() {
  const { s, ctx } = await ac();
  await s.basla();
  sonuc("ana ekranda Dakika al görünür", /Dakika al/.test(await s.locator(".hoca-kart").innerText()));
  await s.derse();
  await s.dugme("Dakika al").waitFor();
  await s.resim("2a-sure-bitti");
  await s.dugme("Dakika al").click();
  const al = s.getByRole("button", { name: /10 dakika al/ });
  await al.waitFor();
  sonuc("dakika paketleri ve satın alma düğmesi kaydırmadan görünür", (await s.gorunur(al)) && (await s.gorunur(s.getByRole("radio", { name: /30 dakika/ }))), JSON.stringify(await al.boundingBox()));
  sonuc("planlar aynı ekranda aşağıda", await s.getByText("Ya da plan seç").count() === 1);
  sonuc("yana taşma yok", !(await s.tasma()));
  await s.resim("2b-dakika-al");
  await s.dugme("Kapat").click();
  await s.kart().waitFor();
  sonuc("almadan dönünce hoca hazır demez, neden ve Dakika al kalır", /süren doldu/.test(await s.kart().innerText()) && !(await s.getByText("Canlı hoca hazır").count()));
  await s.dugme("Dakika al").click();
  await al.click();
  await s.dugme("Hocayı çağır").waitFor({ timeout: 25000 });
  await s.dugme("Hocayı çağır").click();
  sonuc("dakika alınca derse dönülür ve hoca bağlanır", await canli(s));
  await ctx.close();
}
/** Satın alma sunucuya geç düştü: kişi derse dönmüştür, kart kendiliğinden kalkar. */
async function gecDusen() {
  const { s, ctx, cihaz } = await ac();
  await s.basla();
  await s.derse();
  await s.dugme("Dakika al").click();
  await s.dugme("Kapat").click();
  await s.dugme("Dakika al").waitFor();
  alindi(cihaz, "enstruman_ek_10");
  await fetch(`${S}/api/durum?cihaz=${cihaz}&yokla=1&platform=android`);
  const geldi = await s.dugme("Hocayı çağır").waitFor({ timeout: 13000 }).then(() => true, () => false);
  sonuc("dakika sonradan gelince Dakika al kalkar, Hocayı çağır görünür", geldi && !(await s.dugme("Dakika al").count()));
  await ctx.close();
}
/** Sınır doluyken arka plana giden uygulama ertesi gün öne gelir. */
async function gunDonunce() {
  const [ana, ders] = [await ac(), await ac()];
  await Promise.all([ana.s.basla(), ders.s.basla()]);
  await ders.s.derse();
  await ders.s.dugme("Dakika al").waitFor();
  const once = await ana.s.locator(".hoca-kart").innerText();
  await ayar({ gunluk_tavan_sn: OLAGAN.gunluk_tavan_sn });
  for (const x of [ana, ders]) await x.s.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });
  await ders.s.dugme("Hocayı çağır").waitFor({ timeout: 5000 }).catch(() => {});
  await ana.s.waitForTimeout(500);
  const sonra = await ana.s.locator(".hoca-kart").innerText();
  sonuc("yer açılınca öne gelen uygulamada ana ekran uyarısı kalkar", /çok yoğun/.test(once) && sonra.includes(`${baslangicDk} dk kaldı`), once + " / " + sonra);
  sonuc("yer açılınca öne gelen derste Hocayı çağır görünür", (await ders.s.dugme("Hocayı çağır").count()) === 1 && !(await ders.s.dugme("Dakika al").count()));
  await Promise.all([ana.ctx.close(), ders.ctx.close()]);
}
async function satisKapali() {
  const { s, ctx } = await ac();
  await s.basla();
  const kart = s.locator(".hoca-kart");
  sonuc("satış kapalıyken süre bitince Dakika al görünmez", /Derse başla/.test(await kart.innerText()) && !/Dakika al/.test(await kart.innerText()), await kart.innerText());
  await s.resim("2c-satis-kapali");
  await kart.click();
  await s.waitForTimeout(1200);
  sonuc("hocasız ders açılır", (await s.evaluate(() => window.__enstruman.ui.ekran.ad)) === "ders" && !(await s.kart().count()));
  await ctx.close();
}
async function gunlukDolu(ad, beklenen, resim, satin = true, ek = {}) {
  const { s, ctx } = await ac(ek);
  await s.basla();
  const ana = await s.locator(".hoca-kart").innerText();
  await s.resim(`${resim}-ana`);
  await s.derse();
  await s.kart().waitFor();
  const yazi = await s.kart().innerText();
  sonuc(`${ad}: nedeni ana ekranda ve derste yazar`, ana.includes(beklenen) && yazi.includes(beklenen), ana + " / " + yazi);
  sonuc(`${ad}: Dakika al ${satin ? "görünür" : "görünmez"}`, /Dakika al/.test(yazi) === satin && /Dakikası ya da aboneliği/.test(yazi) === satin, yazi);
  sonuc(`${ad}: yana taşma yok`, !(await s.tasma()));
  await s.resim(`${resim}-ders`);
  if (satin) {
    await s.dugme("Dakika al").click();
    await s.dugme("Kapat").click();
    await s.kart().waitFor();
    const donus = await s.kart().innerText();
    sonuc(`${ad}: almadan dönünce hoca hazır demez, neden ve Dakika al kalır`, donus.includes(beklenen) && /Dakika al/.test(donus) && !(await s.getByText("Canlı hoca hazır").count()), donus);
  }
  await s.evaluate(() => window.__enstruman.ui.git({ ad: "enstruman", id: "gitar" }));
  sonuc(`${ad}: nedeni enstrüman ekranında da yazar`, await s.getByText(beklenen).isVisible());
  await s.resim(`${resim}-enstruman`);
  await ctx.close();
}
async function sayac() {
  const { s, ctx } = await ac({ ilk: true, magaza: "vazgec" });
  await s.basla();
  await s.dugme("Başla").click();
  await s.getByRole("button", { name: /^Gitar/ }).click();
  await s.dugme("18 yaşından büyüğüm, kabul ediyorum").click();
  await s.dugme("Dakika al").click();
  await s.getByRole("button", { name: /10 dakika al/ }).click();
  await s.waitForTimeout(1500);
  const giden = await s.evaluate(() => window.__istek.filter((x) => x.a));
  const sira = ["basla", "secim", "onay", "mikrofon", "sure_bitti", "odeme_ekrani", "teklif", "satin_al", "magaza", "vazgec"];
  sonuc("sayaç açıkken adımlar birer kez, yalnız platform ve adımla gider", JSON.stringify(giden) === JSON.stringify(sira.map((a) => ({ p: "android", a }))), JSON.stringify(giden));
  await ctx.close();
}

try {
  await ayar(OLAGAN);
  await Promise.all([dene("kapatınca", kapatinca), dene("internetsiz", internetsiz), dene("yanıtsız", yanitsiz)]);
  await ayar({ adim_say: "1" });
  await dene("yoğun", yogun);
  await ayar({ adim_say: "0", ucretsiz_sn: "62" });
  await dene("az kalınca", azKalinca);
  await ayar({ ucretsiz_sn: "10" });
  await Promise.all([dene("süre bitince", sureBitince), dene("geç düşen dakika", gecDusen)]);
  await ayar({ adim_say: "1" });
  await dene("sayaç", sayac);
  await ayar({ adim_say: "0", satis_acik: "0" });
  await dene("satış kapalı", satisKapali);
  await ayar({ ...OLAGAN, gunluk_tavan_sn: "0" });
  await dene("günlük sınır", () => gunlukDolu("günlük sınır", "Canlı hoca bugün çok yoğun. Yarın tekrar dene.", "3b-gunluk"));
  await dene("gün dönünce", gunDonunce);
  await ayar({ gunluk_tavan_sn: "0", odemeli_tavan_sn: "0" });
  await dene("ödeyen sınırı", () => gunlukDolu("ödeyenin sınırı da dolu", "Canlı hoca bugün çok yoğun. Yarın tekrar dene.", "3d-odeyen", false));
  await ayar({ ...OLAGAN, ip_gunluk_sn: "0" });
  await dene("ağ sınırı", () => gunlukDolu("ağ sınırı", "Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene.", "3c-ag", true, { genislik: 320 }));
} finally {
  await ayar(OLAGAN);
  await tarayici.close();
}
console.log(kalan ? `${kalan} denetim kaldı` : "hepsi geçti");
process.exit(kalan ? 1 : 0);
