// Ödeme ekranı denemesi (yerel düzen, sahte mağaza eklentisi ve sahte RevenueCat): onay bekleyen ödeme, yarıda kesilen alım, yeni telefon,
// yanıt vermeyen sunucu, arka planda yenilenen ay. Parasını ödeyen kişi ne görüyor, dakikası kendiliğinden geliyor mu, ikinci kez ödetiliyor mu.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/odeme-ekran.mjs [askida,acilis,kesilen,sahip,sunucu,iki,android,tazele,geri,diger]
// Hepsi yaklaşık 4 dakika sürer; bölüm adı verilirse yalnız o bölümler. Değiştirdiği ayarları sonda varsayılana döndürür.
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const S = "http://127.0.0.1:8787";
const RC = `${D}/kayit/rc-durum.json`;
const GUN = 86400e3;
const secim = (process.argv[2] || "").split(",").filter(Boolean);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=yerel-test-kodu-1234`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}

// ---------- sahte RevenueCat ----------
const eski = existsSync(RC) ? JSON.parse(readFileSync(RC, "utf8") || "{}") : {};
const musteri = { ...eski };
const yaz = () => writeFileSync(RC, JSON.stringify(musteri));
const iso = (ms) => new Date(ms).toISOString();
const kayit = (cihaz) => (musteri[cihaz] ??= { entitlements: {}, subscriptions: {}, non_subscriptions: {} });
/** Mağaza alımı onayladı: RevenueCat'teki müşteriye yazılır. */
function onayla(cihaz, urun, { bas = Date.now(), bitis = bas + 30 * GUN } = {}) {
  const m = kayit(cihaz);
  if (urun.startsWith("sofrato_ek_")) (m.non_subscriptions[urun] ??= []).push({ id: "rc_" + randomUUID(), purchase_date: iso(bas), is_sandbox: true, store: "app_store" });
  else {
    const ortak = { purchase_date: iso(bas), expires_date: iso(bitis) };
    m.entitlements[urun.includes("bassef") ? "bassef" : "sef"] = { ...ortak, product_identifier: urun };
    m.subscriptions[urun] = { ...ortak, is_sandbox: true, store: "app_store", store_transaction_id: randomUUID() };
  }
  yaz();
}
/** Alımlar eski telefondan yenisine geçer (RevenueCat'in varsayılanı: aktarma). */
function aktar(kimden, kime) {
  musteri[kime] = musteri[kimden];
  delete musteri[kimden];
  yaz();
}
/** Uygulamadaki eklentinin gördüğü müşteri bilgisi. */
function bilgi(cihaz) {
  const m = kayit(cihaz);
  const active = Object.fromEntries(Object.entries(m.entitlements).filter(([, h]) => Date.parse(h.expires_date) > Date.now()));
  return { customerInfo: { entitlements: { active }, allPurchasedProductIdentifiers: Object.keys({ ...m.subscriptions, ...m.non_subscriptions }), nonSubscriptionTransactions: Object.entries(m.non_subscriptions).flatMap(([productIdentifier, l]) => l.map((x) => ({ productIdentifier, transactionIdentifier: x.id }))) } };
}

// ---------- telefon ----------
const tarayici = await chromium.launch();
/** magaza: { al: kod | "tamam", oncekiCihaz, platform, esitleme: ms }. Kodlar RevenueCat eklentisinin hata kodlarıdır.
 *  magaza.kayit: telefondaki kayda eklenenler (varsayılan: yeni sürümde hiç satın almamış kişi); null: uygulama ilk kez açılıyor. */
async function telefon(cihaz, magaza = {}) {
  const alimlar = [];
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  await ctx.exposeFunction("__magazaAl", async (urun) => {
    alimlar.push(urun);
    if (magaza.sure) await bekle(magaza.sure);
    const yanit = magaza.al ?? "tamam";
    if (yanit === "tamam" || magaza.paraAlindi) onayla(cihaz, urun);
    return yanit;
  });
  await ctx.exposeFunction("__magazaGeri", async () => {
    if (magaza.oncekiCihaz) aktar(magaza.oncekiCihaz, cihaz), (magaza.oncekiCihaz = null);
    return bilgi(cihaz);
  });
  await ctx.exposeFunction("__magazaBilgi", async () => bilgi(cihaz));
  await ctx.exposeFunction("__magazaEsitle", async () => {
    await bekle(magaza.esitleme ?? 0);
    if (magaza.oncekiCihaz) aktar(magaza.oncekiCihaz, cihaz), (magaza.oncekiCihaz = null);
  });
  await ctx.addInitScript((platform) => {
    const paket = (identifier, packageType, id, price, subscriptionPeriod = null) => ({ identifier, packageType, product: { identifier: id, price, currencyCode: "TRY", priceString: `₺${String(price).replace(".", ",")}`, subscriptionPeriod } });
    const planlar = { availablePackages: [paket("$rc_monthly", "MONTHLY", "sofrato_sef_aylik", 351.23, "P1M"), paket("$rc_custom_bassef", "CUSTOM", "sofrato_bassef_aylik", 502.34, "P1M"), paket("$rc_annual", "ANNUAL", "sofrato_sef_yillik", 3003.45, "P1Y")] };
    const ek = { availablePackages: [paket("$rc_custom_ek_10", "CUSTOM", "sofrato_ek_10", 101.12), paket("$rc_custom_ek_30", "CUSTOM", "sofrato_ek_30", 252.13)] };
    window.Capacitor = {
      getPlatform: () => platform,
      Plugins: {
        Purchases: {
          configure: async () => void (window.__magazaKuruldu = true),
          getOfferings: async () => ({ current: planlar, all: { default: planlar, ek_dakika: ek } }),
          purchasePackage: async ({ aPackage }) => {
            const kod = await window.__magazaAl(aPackage.product.identifier);
            if (kod !== "tamam") throw Object.assign(new Error("mağaza"), { code: kod, userCancelled: kod === "1" });
            return {};
          },
          restorePurchases: () => window.__magazaGeri(),
          getCustomerInfo: () => window.__magazaBilgi(),
          syncPurchases: () => window.__magazaEsitle(),
        },
      },
    };
  }, magaza.platform ?? "ios");
  if (magaza.kayit !== null)
    await ctx.addInitScript((k) => {
      if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify(k));
    }, { cihaz, ilerleme: {}, ayar: { kamera: "user", kulaklik: false, dil: "tr" }, onay: { t: Date.now(), surum: 2 }, ...(magaza.kayit ?? { alim_oldu: false }) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10_000);
  page.on("pageerror", (e) => not("sayfa hatasız", false, e.message));
  const t = {
    ctx, page, alimlar, magaza,
    async ac() {
      await page.goto("http://127.0.0.1:5173/");
      await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
    },
    async abonelikEkrani() {
      await page.evaluate(() => window.__sofrato.git("abonelik"));
      await page.locator("section.teklif label.plan").nth(3).waitFor(); // üç plan ve ek dakika paketleri
    },
    /** 0: abonelik, 1: ek dakika bölümü (ücretsiz kullanıcının ekranında) */
    bolum: (i) => page.locator("section.teklif").nth(i),
    al: (i) => t.bolum(i).locator(".satin-al").click(),
    ileti: async (i) => ((await t.bolum(i).locator("p.durum").count()) ? t.bolum(i).locator("p.durum").innerText() : ""),
    durum: () => page.evaluate(() => JSON.parse(JSON.stringify(window.__sofrato.durum))),
    /** Telefonda duran satın alma izi. */
    iz: () => page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")).alim_oldu ?? null),
    /** Uygulamanın kendi eylemi (onayVer, verileriSil). */
    eylem: (ad) => page.evaluate((ad) => window.__sofrato[ad](), ad),
    /** Koşul en çok ms içinde doğru olursa true. */
    olur: (fn, ms, arg) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false),
    serbest: (i, ms) => t.olur((i) => { const b = document.querySelectorAll("section.teklif")[i]?.querySelector(".satin-al"); return !b || b.getAttribute("aria-busy") !== "true"; }, ms, i),
    /** Uygulama arka plana gidip geri gelir. */
    async arkaPlan(arada = async () => {}) {
      const gizle = (g) => page.evaluate((g) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => g }); Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (g ? "hidden" : "visible") }); document.dispatchEvent(new Event("visibilitychange")); }, g);
      await gizle(true);
      await arada();
      await gizle(false);
    },
  };
  return t;
}
const yeni = (ad) => `ekran-${ad}-${randomUUID().slice(0, 13)}`;
const PAKET = (sn) => (window.__sofrato.durum.paket_sn ?? 0) === sn;
const PLAN = (p) => window.__sofrato.durum.plan === p;
const OLUMSUZ = /tamamlanamadı/;

const BOLUM = {
  // Kasada ödeme, ebeveyn ya da banka onayı bekleyen alım
  async askida() {
    const A = yeni("askida");
    const t = await telefon(A, { al: "20" });
    await t.ac();
    await t.abonelikEkrani();
    await t.al(1);
    await t.serbest(1, 15000);
    let m = await t.ileti(1);
    not("onay bekleyen ödemeye başarısız denmez, yeniden satın aldırılmaz", /onaylanmadı/.test(m) && !OLUMSUZ.test(m), m);
    await bekle(3200); // aynı cihaza RevenueCat sıklık sınırı (3 sn)
    await t.arkaPlan(async () => onayla(A, "sofrato_ek_10"));
    not("ödeme onaylanınca dakikalar uygulamaya dönünce kendiliğinden gelir", await t.olur(PAKET, 9000, 600), `ek ${(await t.durum()).paket_sn} sn`);
    await t.ctx.close();

    const B = yeni("kapali");
    const k = await telefon(B, { al: "20" });
    await k.ac();
    await k.abonelikEkrani();
    await k.al(1);
    await k.serbest(1, 15000);
    await bekle(3200);
    onayla(B, "sofrato_ek_10");
    await k.ac(); // uygulama kapatılıp açıldı, bildirim hiç gelmedi
    not("uygulama kapalıyken onaylanan ödeme açılışta gelir", await k.olur(PAKET, 9000, 600), `ek ${(await k.durum()).paket_sn} sn`);
    await k.ctx.close();

    const C = yeni("red");
    const r = await telefon(C, { al: "20" });
    await r.ac();
    await r.abonelikEkrani();
    await r.al(0);
    await r.serbest(0, 15000);
    r.magaza.al = "tamam"; // ödeme reddedildi, kişi yeniden alıyor
    await bekle(3200);
    await r.al(0);
    not("reddedilen ödemeden sonra yeniden satın alınabilir", (await r.olur(PLAN, 25000, "sef")) && r.alimlar.length === 2, `${r.alimlar.length} alım, plan ${(await r.durum()).plan}`);
    await r.ctx.close();
  },

  // RevenueCat'e cihaz kimliği yalnız satın alma yolunda gider: teklif açılınca ya da bu telefonda daha önce satın alma olduysa
  async acilis() {
    const kuruldu = (t) => t.olur(() => !!window.__magazaKuruldu, 2500);
    const A = yeni("acilis");
    const t = await telefon(A);
    await t.ac();
    await t.arkaPlan();
    not("hiç satın almamış kişide açılışta ve uygulamaya dönünce RevenueCat'e bağlanılmaz", !(await kuruldu(t)));
    await t.abonelikEkrani();
    not("teklif açılınca bağlanılır", await kuruldu(t));
    t.magaza.al = "20";
    await t.al(1);
    await t.serbest(1, 15000);
    await t.ac();
    not("satın alma başlatılmış telefonda açılışta bağlanılır (onaylanan ödeme böyle gelir)", await kuruldu(t));
    await t.ctx.close();

    // Uygulama ilk kez kuruldu: iz baştan "olmadı"dır, onaydan önce de sonra da bağlanılmaz.
    const y = await telefon(yeni("ilkkez"), { kayit: null });
    await y.ac();
    const oncesi = await kuruldu(y);
    await y.eylem("onayVer");
    await y.arkaPlan();
    not("yeni kurulan uygulama satın alma yoluna girilmeden bağlanmaz", !oncesi && !(await kuruldu(y)) && (await y.iz()) === false, `iz ${await y.iz()}`);
    await y.ctx.close();

    // İzi yazmayan eski sürümden güncelleyenler: mağazaya bir kez bakılır.
    const ESKI = { kayit: {} };
    const B = yeni("eskialici");
    onayla(B, "sofrato_ek_10"); // eski sürümde ödendi, sunucuya hiç düşmedi
    const b = await telefon(B, { ...ESKI });
    await b.ac();
    not("eski sürümde ödenip gelmemiş ek dakika güncellemeden sonra açılışta gelir", (await b.olur(PAKET, 9000, 600)) && (await b.iz()) === true, `ek ${(await b.durum()).paket_sn} sn, iz ${await b.iz()}`);
    await b.ctx.close();

    const C = yeni("eskiabone");
    onayla(C, "sofrato_sef_aylik"); // mağazada sürüyor, sunucu ücretsiz sanıyor
    const c = await telefon(C, { ...ESKI });
    await c.ac();
    not("sunucunun bilmediği etkin abonelik güncellemeden sonra açılışta açılır", (await c.olur(PLAN, 9000, "sef")) && (await c.iz()) === true, `plan ${(await c.durum()).plan}, iz ${await c.iz()}`);
    await c.ctx.close();

    const E = yeni("eskidebitti");
    onayla(E, "sofrato_sef_aylik", { bas: Date.now() - 60 * GUN, bitis: Date.now() - 30 * GUN }); // aboneliği bitmiş: yeniden başlayabilir
    const e = await telefon(E, { ...ESKI });
    await e.ac();
    await kuruldu(e);
    not("eskiden satın almış kişi izlenmeye devam eder", await e.olur(() => JSON.parse(localStorage.getItem("sofrato")).alim_oldu === true, 3000), `iz ${await e.iz()}`);
    await e.ctx.close();

    const h = await telefon(yeni("eskibos"), { ...ESKI });
    await h.ac();
    const ilk = await kuruldu(h);
    await h.olur(() => JSON.parse(localStorage.getItem("sofrato")).alim_oldu === false, 3000);
    await h.ac();
    not("eski sürümde hiç satın almamış kişide bir kez bakılır, sonraki açılışta bağlanılmaz", ilk && !(await kuruldu(h)) && (await h.iz()) === false, `iz ${await h.iz()}`);
    await h.ctx.close();

    const F = yeni("onaysiz");
    onayla(F, "sofrato_ek_10");
    const f = await telefon(F, { kayit: { onay: { t: 1, surum: 1 } } }); // onay metni değişti, yenisi daha onaylanmadı
    await f.ac();
    const once = await kuruldu(f);
    await f.eylem("onayVer");
    not("onaydan önce bağlanılmaz, onaylanınca bakılır", !once && (await f.olur(PAKET, 9000, 600)), `onaydan önce ${once ? "bağlandı" : "bağlanmadı"}, sonra ek ${(await f.durum()).paket_sn} sn`);
    await f.ctx.close();

    // Ödemesi onay beklerken verilerini silen kişi
    const G = yeni("silen");
    const g = await telefon(G, { al: "20" });
    await g.ac();
    await g.abonelikEkrani();
    await g.al(1);
    await g.serbest(1, 15000);
    await g.eylem("verileriSil");
    onayla(G, "sofrato_ek_10");
    await bekle(3200);
    await g.ac();
    await g.eylem("onayVer");
    not("verilerini silen kişinin sonradan onaylanan ödemesi yine gelir", await g.olur(PAKET, 9000, 600), `ek ${(await g.durum()).paket_sn} sn, iz ${await g.iz()}`);
    await g.ctx.close();
  },

  // Mağaza parayı aldı ama uygulamaya hata döndü (bağlantı koptu, mağaza sorunu)
  async kesilen() {
    for (const [kod, ad] of [["2", "mağaza sorunu"], ["10", "ağ kesildi"]]) {
      const A = yeni("kesilen");
      const t = await telefon(A, { al: kod, paraAlindi: true });
      await t.ac();
      await t.abonelikEkrani();
      await t.al(1);
      const geldi = await t.olur(PAKET, 9000, 600);
      const m = await t.ileti(1);
      not(`para alınıp hata dönerse (${ad}) dakikalar hemen gelir`, geldi && !OLUMSUZ.test(m), `ek ${(await t.durum()).paket_sn} sn, ileti: ${m || "yok"}`);
      await t.ctx.close();
    }
    const B = yeni("cevrimdisi");
    const c = await telefon(B, { al: "35" });
    await c.ac();
    await c.abonelikEkrani();
    await c.al(0);
    await c.serbest(0, 15000);
    const d = await c.durum();
    not("çevrimdışı alımda ekran kilitlenmez, hak yazılmaz, sonucun belli olmadığı söylenir", d.plan === "ucretsiz" && /onaylanmadı/.test(await c.ileti(0)), await c.ileti(0));
    await c.ctx.close();
  },

  // Abonelik bu mağaza hesabında zaten var: yeni telefon ya da silinip kurulan uygulama
  async sahip() {
    for (const kod of ["6", "7"]) {
      const eskiTel = yeni("eskitel"), A = yeni("yenitel");
      onayla(eskiTel, "sofrato_sef_aylik");
      const t = await telefon(A, { al: kod, oncekiCihaz: eskiTel });
      await t.ac();
      await t.abonelikEkrani();
      await t.al(0);
      not(`"zaten abonesin" diyen mağazada (kod ${kod}) abonelik kendiliğinden geri yüklenir`, await t.olur(PLAN, 15000, "sef"), `plan ${(await t.durum()).plan}, ileti: ${(await t.ileti(0).catch(() => "")) || "yok"}`);
      await t.ctx.close();
    }
  },

  // Ödeme sırasında sunucumuz yanıt vermiyor
  async sunucu() {
    const A = yeni("sunucu");
    const t = await telefon(A);
    await t.ac();
    await t.abonelikEkrani();
    const asili = [];
    await t.page.route("**/api/durum*", (r) => void asili.push(r)); // istek asılı kalır, sunucuya hiç ulaşmaz
    await t.al(1);
    const serbest = await t.serbest(1, 62000);
    not("sunucu yanıt vermezken ödeme ekranı bir dakikada serbest kalır", serbest, serbest ? await t.ileti(1) : "düğme hâlâ kilitli");
    not("ödemenin alındığı söylenir", /Ödemen alındı/.test(await t.ileti(1)), await t.ileti(1));
    for (const r of asili) await r.abort().catch(() => {});
    await t.page.unroute("**/api/durum*");
    await t.ac(); // bildirim de gelmedi; uygulama yeniden açılıyor
    not("sunucu düzelince dakikalar açılışta gelir, ikinci ödeme gerekmez", (await t.olur(PAKET, 9000, 600)) && t.alimlar.length === 1, `ek ${(await t.durum()).paket_sn} sn, ${t.alimlar.length} alım`);
    await t.ctx.close();
  },

  // İkinci kez ödetmeme
  async iki() {
    const A = yeni("ikinci");
    const t = await telefon(A);
    await t.ac();
    await t.abonelikEkrani();
    onayla(A, "sofrato_sef_yillik"); // alım mağazada var, sunucu daha bilmiyor
    await bekle(3200);
    await t.al(0);
    not("mağazada etkin aboneliği olana ikinci abonelik satılmaz, var olan açılır", (await t.olur(PLAN, 25000, "sef")) && t.alimlar.length === 0, `${t.alimlar.length} yeni alım, plan ${(await t.durum()).plan}`);
    await t.ctx.close();

    const B = yeni("cift");
    const c = await telefon(B, { sure: 1200 });
    await c.ac();
    await c.abonelikEkrani();
    await c.page.evaluate(() => { const b = document.querySelectorAll("section.teklif")[1].querySelector(".satin-al"); b.click(); b.click(); b.click(); });
    await c.olur(PAKET, 20000, 600);
    await bekle(1500);
    not("düğmeye üst üste basınca tek alım olur", c.alimlar.length === 1 && (await c.durum()).paket_sn === 600, `${c.alimlar.length} alım`);
    await c.ctx.close();
  },

  // Android: abonelik satılmadan önce hesaptaki alımlar eşitlenir; mağaza yavaşsa kişi kapalı düğmeye iletisiz bakmasın
  async android() {
    const eskiTel = yeni("eskiandroid");
    onayla(eskiTel, "sofrato_sef_aylik");
    const y = await telefon(yeni("yeniandroid"), { platform: "android", esitleme: 8000, oncekiCihaz: eskiTel });
    await y.ac();
    await y.abonelikEkrani();
    await y.al(0);
    not("eşitleme 8 saniye sürse de eski telefonda alınmış abonelik görülür, ikincisi satılmaz", (await y.olur(PLAN, 25000, "sef")) && y.alimlar.length === 0, `${y.alimlar.length} yeni alım, plan ${(await y.durum()).plan}`);
    await y.ctx.close();

    const t = await telefon(yeni("android"), { platform: "android", esitleme: 30000 });
    await t.ac();
    await t.abonelikEkrani();
    const t0 = Date.now();
    await t.al(0);
    await bekle(500);
    const m = await t.ileti(0);
    not("eşitleme sürerken ekranda ileti var", !!m, m || "ileti yok");
    while (!t.alimlar.length && Date.now() - t0 < 40000) await bekle(100);
    const sn = Math.round((Date.now() - t0) / 1000);
    not("yanıt vermeyen mağazada satın alma penceresi 16 saniye içinde açılır", t.alimlar.length === 1 && sn <= 16, `${sn} sn`);
    not("satın alınan plan açılır", await t.olur(PLAN, 25000, "sef"), `plan ${(await t.durum()).plan}`);
    await t.ctx.close();
  },

  // Telefonda duran eski sayı
  async tazele() {
    const A = yeni("ay");
    const bitis = Date.now() + 14000;
    onayla(A, "sofrato_sef_aylik", { bas: bitis - 30 * GUN, bitis });
    await fetch(`${S}/api/durum?cihaz=${A}&yokla=1`);
    const t = await telefon(A);
    await t.ac();
    const once = (await t.durum()).plan;
    await t.page.evaluate(() => Object.assign(window.__sofrato.durum, { kalan_sn: 0, taban_kalan_sn: 0 })); // geçen aydan kalan sayı
    await t.arkaPlan(async () => {
      await bekle(Math.max(0, bitis - Date.now()) + 500);
      onayla(A, "sofrato_sef_aylik", { bas: bitis });
    });
    not("arka plandayken yenilenen abonelik ayı dönünce görünür", (await t.olur(() => window.__sofrato.durum.kalan_sn === 2700, 9000)) && once === "sef", `kalan ${(await t.durum()).kalan_sn} sn`);
    await t.page.evaluate(() => { const s = window.__sofrato; Object.assign(s.durum, { kalan_sn: 0, taban_kalan_sn: 0 }); s.kayit.ilerleme["mercimek-corbasi"] = { adim: 2, tamam: [0, 1], son: Date.now() }; s.git("tarif", s.tarifBul("mercimek-corbasi")); });
    await t.page.locator("button.pisir").click();
    not("süre bitti ekranı eski sayıyla kalmaz", await t.olur(() => window.__sofrato.durum.kalan_sn === 2700, 9000), `kalan ${(await t.durum()).kalan_sn} sn`);
    await t.ctx.close();

    const B = yeni("eskisayi");
    const b = await telefon(B);
    await b.ac();
    await b.abonelikEkrani();
    await b.page.evaluate(() => (window.__sofrato.durum.paket_sn = 900)); // ek dakika başka bir pişirmede bitti, telefondaki sayı eski
    await b.al(1);
    await b.serbest(1, 40000);
    const m = await b.ileti(1);
    not("telefondaki eski bakiye yeni dakikaların geldiğini gizlemez", (await b.durum()).paket_sn === 600 && !m, `ek ${(await b.durum()).paket_sn} sn, ileti: ${m || "yok"}`);
    await b.ctx.close();
  },

  // "Satın alımları geri yükle"
  async geri() {
    const dugme = (t) => t.bolum(0).getByRole("button", { name: "Satın alımları geri yükle" }).click();
    const eski1 = yeni("eski"), A = yeni("geri");
    onayla(eski1, "sofrato_bassef_aylik");
    const t = await telefon(A, { oncekiCihaz: eski1 });
    await t.ac();
    await t.abonelikEkrani();
    await dugme(t);
    not("yeni telefonda geri yükleme aboneliği açar", await t.olur(PLAN, 15000, "bassef"), `plan ${(await t.durum()).plan}`);
    await t.ctx.close();

    const eski2 = yeni("eskiek"), B = yeni("geriek");
    onayla(eski2, "sofrato_ek_30");
    const e = await telefon(B, { oncekiCihaz: eski2 });
    await e.ac();
    await e.abonelikEkrani();
    await dugme(e);
    const geldi = await e.olur(PAKET, 9000, 1800);
    await e.serbest(0, 5000);
    const m = await e.ileti(0);
    not("aboneliği olmayan kişinin ek dakikaları da geri yüklenir", geldi && !/bulunamadı/.test(m), `ek ${(await e.durum()).paket_sn} sn, ileti: ${m || "yok"}`);
    await e.ctx.close();

    const eski3 = yeni("eskisus"), D = yeni("gerisus");
    onayla(eski3, "sofrato_sef_aylik");
    const s = await telefon(D, { oncekiCihaz: eski3 });
    await s.ac();
    await s.abonelikEkrani();
    const asili = [];
    await s.page.route("**/api/durum*", (r) => void asili.push(r)); // geri yüklerken sunucumuz yanıt vermiyor
    await dugme(s);
    await s.serbest(0, 62000);
    for (const r of asili) await r.abort().catch(() => {});
    await s.page.unroute("**/api/durum*");
    await s.ac();
    not("sunucu yanıt vermezken geri yüklenen abonelik sonraki açılışta gelir", await s.olur(PLAN, 9000, "sef"), `plan ${(await s.durum()).plan}`);
    await s.ctx.close();

    const C = yeni("bos");
    const c = await telefon(C);
    await c.ac();
    await c.abonelikEkrani();
    await dugme(c);
    await c.bolum(0).locator("p.durum").waitFor();
    not("geri yüklenecek bir şey yoksa bu söylenir", /bulunamadı/.test(await c.ileti(0)), await c.ileti(0));
    await c.ctx.close();
  },

  // Vazgeçme, telefon saati, mağaza fiyatı, koşul bağlantıları, sona eren abonelik
  async diger() {
    const A = yeni("diger");
    const t = await telefon(A, { al: "1" });
    await t.page.clock.setFixedTime(new Date(Date.now() + 730 * GUN)); // telefonun takvimi iki yıl ileride
    await t.ac();
    await t.abonelikEkrani();
    const fiyatlar = await t.page.locator("section.teklif label.plan .fiyat > span").allInnerTexts();
    not("fiyatlar mağazadan geldiği gibi yazar", ["₺351,23", "₺502,34", "₺3003,45", "₺101,12", "₺252,13"].every((f) => fiyatlar.includes(f)), fiyatlar.join(" "));
    not("koşullar, gizlilik ve geri yükleme ödeme ekranında", (await t.bolum(0).getByRole("button", { name: /Kullanım koşulları|Gizlilik|Satın alımları geri yükle/ }).count()) === 3);
    await t.al(0);
    await t.serbest(0, 5000);
    await bekle(300);
    not("vazgeçince ileti yok, hak yok", (await t.ileti(0)) === "" && (await t.durum()).plan === "ucretsiz");
    t.magaza.al = "tamam";
    await t.al(0);
    not("telefonun saati yanlışken de satın alınan plan açılır", await t.olur(PLAN, 25000, "sef"), `plan ${(await t.durum()).plan}`);
    await bekle(3200);
    // Abonelik iade edildi: mağaza dönemi hemen bitirir.
    const m = kayit(A);
    for (const x of [...Object.values(m.entitlements), ...Object.values(m.subscriptions)]) x.expires_date = iso(Date.now() - 60e3);
    m.subscriptions.sofrato_sef_aylik.refunded_at = iso(Date.now() - 60e3);
    await t.arkaPlan(async () => {
      yaz();
      await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", body: JSON.stringify({ api_version: "1.0", event: { id: "olay_" + randomUUID(), type: "CANCELLATION", event_timestamp_ms: Date.now(), environment: "SANDBOX", store: "APP_STORE", app_user_id: A, product_id: "sofrato_sef_aylik" } }) });
    });
    not("biten abonelik uygulamaya dönünce kapalı görünür", await t.olur(PLAN, 9000, "ucretsiz"), `plan ${(await t.durum()).plan}`);
    await t.ctx.close();
  },
};

try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", rc_android: "goog_yerel_deneme", ucretsiz_sn: "10", paket_gun: "0", sef_dk: "45", bassef_dk: "65" });
  for (const ad of secim.length ? secim : Object.keys(BOLUM)) {
    console.log(`— ${ad}`);
    await BOLUM[ad]().catch((e) => not(`${ad} hatasız bitti`, false, String((e && e.stack) || e).split("\n").slice(0, 3).join(" ")));
  }
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  writeFileSync(RC, JSON.stringify(eski));
  await ayar({ satis_acik: "0", ucretsiz_sn: "600" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
