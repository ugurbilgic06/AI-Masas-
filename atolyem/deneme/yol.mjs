// İlk ekrandan ders sonuna (yerel düzen, sahte mağaza): ilk ekrandaki tanışma cümlesi, ücretsiz dersler bugünlük kapalıyken
// ders sonunda planlar, satın alınca dersin açılması, ağ uyarısı, planların gösterilmediği durumlar, kimliksiz adım
// sayacının istekleri.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/yol.mjs [çıktı klasörü]
// Denemede satış açılır, tavanlar değişir; sonda varsayılana döner.
import { createRequire } from "node:module";
import fs from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const ADRES = "http://127.0.0.1:5173/";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const MODEL = "http://127.0.0.1:8790";
const RC = `${D}/kayit/rc-durum.json`;
const CIKTI = process.argv[2] || `${D}/yol`;
fs.mkdirSync(CIKTI, { recursive: true });

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const rcOku = () => JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
const ACIK = { adim_say: "0", satis_acik: "1", satis_surum: "-", rc_android: "goog_yerel_deneme", ucretsiz_sn: "600", hoca_dk: "45", ip_gunluk_sn: "1000000", gunluk_tavan_sn: "1000000", odemeli_tavan_sn: "1000000" };

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`],
});

/** Android uygulaması taklidi: planlar ve ek dakika; satın alma sahte RevenueCat'in dosyasına yazılır. */
async function sayfaAc(kayit = {}, durum = null) {
  const cihaz = randomUUID();
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  await ctx.exposeFunction("__satinAl", (urun) => {
    const rc = rcOku();
    const m = (rc[cihaz] ??= { entitlements: {}, subscriptions: {}, non_subscriptions: {} });
    const tarih = new Date().toISOString();
    if (urun.startsWith("atolyem_ek_")) m.non_subscriptions[urun] = [{ id: "rc_yol_" + randomBytes(6).toString("hex"), purchase_date: tarih, is_sandbox: true, store: "play_store" }];
    else {
      m.entitlements.hoca = { expires_date: new Date(Date.now() + 30 * 86400e3).toISOString(), purchase_date: tarih, product_identifier: urun };
      m.subscriptions[urun] = { is_sandbox: true };
    }
    fs.writeFileSync(RC, JSON.stringify(rc));
  });
  await ctx.addInitScript(({ cihaz, kayit }) => {
    if (!localStorage.getItem("atolyem")) localStorage.setItem("atolyem", JSON.stringify({ cihaz, ilerleme: {}, ayar: { kamera: "user", kulaklik: false }, onay: { t: Date.now(), surum: 4 }, ...kayit }));
    const paket = (identifier, packageType, id, priceString, price, ek = {}) => ({ identifier, packageType, product: { identifier: id, priceString, price, currencyCode: "TRY", ...ek } });
    const current = { availablePackages: [paket("$rc_monthly", "MONTHLY", "atolyem_hoca_aylik", "₺349,99", 349.99, { subscriptionPeriod: "P1M" }), paket("$rc_annual", "ANNUAL", "atolyem_hoca_yillik", "₺2.999,99", 2999.99, { subscriptionPeriod: "P1Y" })] };
    const ek = { availablePackages: [paket("$rc_ek_10", "CUSTOM", "atolyem_ek_10", "₺99,99", 99.99)] };
    const bilgi = async () => ({ customerInfo: { entitlements: { active: {} } } });
    window.Capacitor = { getPlatform: () => "android", Plugins: { Purchases: {
      configure: async () => {},
      getOfferings: async () => window.__magazaBos ? { current: null, all: {} } : ({ current, all: { default: current, ek_dakika: ek } }),
      purchasePackage: async ({ aPackage }) => {
        if (window.__magaza) throw window.__magaza;
        await window.__satinAl(aPackage.product.identifier);
        return {};
      },
      restorePurchases: bilgi,
      getCustomerInfo: bilgi,
    } } };
  }, { cihaz, kayit });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
  // Sunucunun durum yanıtı gerekirse değiştirilir ({ kalan_sn: 0 }) ya da hiç gelmez ("yok").
  if (durum) await page.route("**/api/durum?*", async (r) => {
    if (durum === "yok") return r.abort();
    const y = await r.fetch();
    await r.fulfill({ response: y, json: { ...(await y.json()), ...durum } });
  });
  await page.goto(ADRES);
  await page.locator(".ekran.kesfet").waitFor();
  await bekle(2000);
  return { ctx, page };
}
const cek = async (page, ad) => {
  await page.evaluate(() => (window.scrollTo(0, 0), document.fonts.ready));
  await bekle(350);
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
};
const dugme = (page, ad) => page.getByRole("button", { name: ad, exact: typeof ad === "string" });
/** Büyük karttan derse girer, hocayı çağırır, ders sonunu bekler. */
async function geriCevril(page) {
  await dugme(page, "Canlı derse başla").first().click();
  await dugme(page, /Hocayı çağır/).click();
  await page.locator(".son").waitFor({ timeout: 20000 });
}
const planlar = (page) => page.getByRole("radiogroup", { name: "Abonelik planları" });
async function dersAcilir(page, ad) {
  await dugme(page, ad).first().click();
  await dugme(page, /Hocayı çağır/).click();
  await page.locator(".kontroller").waitFor({ timeout: 20000 });
  return true;
}
async function bolum(ad, kayit, f, durum) {
  const { ctx, page } = await sayfaAc(kayit, durum);
  try {
    await f(page);
  } catch (e) {
    not(ad, false, e.message.split("\n")[0]);
    await cek(page, "hata-" + sonuc.length).catch(() => {});
  }
  await ctx.close();
}

const tanisma = (page) => page.locator(".tanisma");

const eskiRc = rcOku();
try {
  await ayar(ACIK);
  await bolum("ilk ekran", {}, async (page) => {
    const yazi = await tanisma(page).innerText();
    not("ilk ekran ücretsiz süreyi ve hocayı söyler", /İlk 10 dakika canlı ders ücretsiz\. Hesap gerekmez\./.test(yazi) && /yapay zekâ/.test(yazi));
    await cek(page, "0-ilk");
    for (const [en, boy] of [[390, 844], [360, 800], [375, 667]]) {
      await page.setViewportSize({ width: en, height: boy });
      await bekle(300);
      const alt = await tanisma(page).evaluate((e) => e.getBoundingClientRect().bottom);
      const menu = await page.locator("nav").first().evaluate((e) => e.getBoundingClientRect().top);
      not(`${en}×${boy}: kaydırmadan görünür`, alt <= menu, `alt ${Math.round(alt)}, menü ${Math.round(menu)}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await dersAcilir(page, "Canlı derse başla");
    await bekle(4000);
    await page.goto(ADRES);
    await page.locator(".ekran.kesfet .devam").waitFor();
    await bekle(1500);
    not("ders yapınca kalkar", !(await tanisma(page).count()));
  });
  await bolum("internetsiz ilk açılış", { ilk_acilis: true }, async (page) => not("sunucu yanıtlamadan da ilk açılışta görünür", await tanisma(page).isVisible()), "yok");
  await bolum("süresi biten", {}, async (page) => not("süresi bitende görünmez", !(await tanisma(page).count())), { kalan_sn: 0, taban_kalan_sn: 0 });
  await bolum("süresinden harcayan", {}, async (page) => not("süresinden harcayanda görünmez", !(await tanisma(page).count())), { kalan_sn: 300, taban_kalan_sn: 300 });
  await bolum("abone", {}, async (page) => not("abonede görünmez", !(await tanisma(page).count())), { plan: "hoca", hak_sn: 2700, kalan_sn: 2700, taban_kalan_sn: 2700 });

  await ayar({ ...ACIK, gunluk_tavan_sn: "0" });
  await bolum("günlük tavan", {}, async (page) => {
    await geriCevril(page);
    await planlar(page).waitFor();
    not("günlük tavanda ders sonunda planlar var", (await page.getByText("Ücretsiz dersler bugün doldu.").isVisible()) && (await page.getByText("Abonelikle şimdi başlayabilirsin.").isVisible()));
    await cek(page, "1-tavan");
    await planlar(page).getByRole("radio").first().click();
    await dugme(page, "Hoca ile devam et").click();
    await page.getByText("Canlı ders süren hazır.").waitFor({ timeout: 45000 });
    not("abone olunca süre hazır, planlar kalkar", !(await page.locator(".teklif").count()) && (await page.getByText("Kalan ders süresi: 45 dk.").isVisible()));
    await cek(page, "2-tavan-abone");
    not("ve ders açılıyor", await dersAcilir(page, "Canlı derse başla"));
  });

  await ayar({ ...ACIK, ip_gunluk_sn: "0" });
  await bolum("ağ tavanı", {}, async (page) => {
    const uyari = page.locator(".duyuru");
    not("ağ dolduysa ana ekran derse girmeden söyler", /Bu ağdan bugünkü ücretsiz süre doldu/.test(await uyari.innerText()));
    await cek(page, "3-ag-uyari");
    await uyari.getByRole("button", { name: "Planlara bak" }).click();
    await planlar(page).waitFor();
    not("uyarıdan planlara gidiliyor", await page.locator(".abonelik").isVisible());
    not("abonelik ekranı aboneliğin zorunlu olmadığını yazar", await page.getByText("Abonelik zorunlu değil: projeler ve adımlar aboneliksiz açık.").isVisible());
    await dugme(page, "Kapat").click();
    await geriCevril(page);
    await planlar(page).waitFor();
    await dugme(page, "Ya da tek seferlik ek dakika al").click();
    await dugme(page, "10 dakika al").click();
    await page.getByText("Dakikaların eklendi.").waitFor({ timeout: 45000 });
    not("ek dakika alınca da ders açılıyor", await dersAcilir(page, "Canlı derse başla"));
  });

  // Kimliksiz adımlar: süresi biten telefon planı görür, vazgeçer, alım hata verir. Sayaç kapalıyken istek gitmez.
  for (const acik of ["0", "1"]) {
    await ayar({ ...ACIK, ucretsiz_sn: "0", adim_say: acik });
    await bolum("adım sayacı", {}, async (page) => {
      const giden = [];
      page.on("request", (r) => /\/api\/adim\?ad=/.test(r.url()) && giden.push(r.url().split("/api/adim")[1]));
      const devamEt = dugme(page, "Yıllık planla devam et");
      await dugme(page, "Canlı derse başla").first().click();
      for (const hata of [{ userCancelled: true }, { code: "2" }, { code: "2" }]) {
        await page.evaluate((h) => (window.__magaza = h), hata);
        await devamEt.click();
        await bekle(400);
      }
      await page.goto(ADRES);
      await page.locator(".ekran.kesfet").waitFor();
      await bekle(1500);
      await dugme(page, "Canlı derse başla").first().click();
      await devamEt.waitFor();
      await bekle(500);
      const kayitli = await page.evaluate(() => localStorage.getItem("atolyem.adim"));
      const beklenen = ["sure_bitti", "teklif", "satin_al", "vazgec", "alim_hata"].map((x) => `?ad=${x}`);
      if (acik === "1") not("sayaç açıkken her adım bir kez, yalnız adıyla gider", giden.join() === beklenen.join() && !/:0/.test(kayitli), giden.join(" "));
      else not("sayaç kapalıyken istek ve işaret yok", !giden.length && kayitli === null);
    });
  }

  await bolum("adım sayacı: mağaza boş, hoca kapalı", {}, async (page) => {
    const giden = [];
    page.on("request", (r) => /\/api\/adim\?ad=/.test(r.url()) && giden.push(r.url().split("?")[1]));
    await page.evaluate(() => (window.__magazaBos = true));
    await dugme(page, "Canlı derse başla").first().click();
    await page.getByText("Abonelik seçenekleri yüklenemedi.").waitFor();
    await ayar({ ucretsiz_sn: "600" });
    await fetch(`${MODEL}/ret/9/402/openrouter_credits`);
    await page.goto(ADRES);
    await page.locator(".ekran.kesfet").waitFor();
    await bekle(1500);
    await geriCevril(page);
    await bekle(300);
    not("mağaza ürün vermeyince ve hoca bağlanamayınca", giden.join() === "ad=sure_bitti,ad=urun_yok,ad=baglanamadi", giden.join(" "));
  });
  await fetch(`${MODEL}/ret/0/429/`);

  for (const [ad, a] of [["ödeyene de kapalıyken", { gunluk_tavan_sn: "0", odemeli_tavan_sn: "0" }], ["satış kapalıyken", { gunluk_tavan_sn: "0", satis_acik: "0" }]]) {
    await ayar({ ...ACIK, ...a });
    await bolum(ad, {}, async (page) => {
      await geriCevril(page);
      await bekle(2500); // ders bitince durum yeniden okunur
      not(`${ad} plan gösterilmez`, !(await page.locator(".teklif").count()) && (await page.getByText("Ders durdu.").isVisible()) && (await dugme(page, "Ana sayfaya dön").last().isVisible()));
    });
  }
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  fs.writeFileSync(RC, JSON.stringify(eskiRc));
  await fetch(`${MODEL}/ret/0/429/`).catch(() => {});
  await ayar({ adim_say: "0", satis_acik: "0", ucretsiz_sn: "600", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti · ekranlar: ${CIKTI}`);
process.exit(kalan ? 1 : 0);
