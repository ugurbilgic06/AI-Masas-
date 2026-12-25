// Satın alma denemesi (yerel): uygulamanın gerçek abonelik ekranı ve gerçek sunucu kodu, taklit mağazayla. Plan, ek
// dakika, vazgeçme, hata, geri yükleme, askıda ve yarım kalan ödeme, mağazada var olan abonelik, yanıt vermeyen sunucu;
// iPhone ve Android köprüsü ayrı ayrı.
// Köprüler gerçeğindeki gibi davranır: iPhone'da veri structured clone ile, Android'de JSON metniyle geçer; geçemeyen
// çağrıda Capacitor hatayı yutar ve çağrı hiç yanıt vermez (22 Ara'da bulunan kusur böyleydi).
// Önce: enstruman/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node enstruman/deneme/satin-alma.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme";
const RC = `${D}/kayit/rc-durum.json`;
const SUNUCU = "http://127.0.0.1:8787";
const UYGULAMA = process.env.ADRES || "http://127.0.0.1:5173/";
const KOD = "yerel-test-kodu-1234";
const RESIM = process.env.RESIM; // klasör verilirse her durumun ekranı oraya yazılır

let kalan = 0;
const not = (ad, ok, ek = "") => {
  if (!ok) kalan++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const ayar = (alanlar) => fetch(`${SUNUCU}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
const iso = (gun) => new Date(Date.now() + gun * 86400e3).toISOString();

// ---------- taklit mağaza: RevenueCat'in Capacitor eklentisinin verdiği biçimde ----------
const paket = (teklif, identifier, packageType, urun, price, ek = {}) => ({
  identifier,
  packageType,
  offeringIdentifier: teklif,
  presentedOfferingContext: { offeringIdentifier: teklif, placementIdentifier: null, targetingContext: null },
  product: { identifier: urun, title: urun, priceString: `₺${price.toFixed(2)}`, price, currencyCode: "TRY", introPrice: null, discounts: [], ...ek },
});
const teklifler = (android) => {
  const u = (ios, play) => (android ? play : ios);
  const plan = [
    paket("default", "$rc_monthly", "MONTHLY", u("enstruman_hoca_aylik", "enstruman_hoca:aylik"), 349.99, { subscriptionPeriod: "P1M" }),
    paket("default", "usta_aylik", "CUSTOM", u("enstruman_usta_aylik", "enstruman_usta:aylik"), 499.99, { subscriptionPeriod: "P1M" }),
    paket("default", "$rc_annual", "ANNUAL", u("enstruman_hoca_yillik", "enstruman_hoca:yillik"), 2999.99, { subscriptionPeriod: "P1Y", pricePerMonthString: "₺250.00" }),
  ];
  const ek = [paket("ek_dakika", "ek_10", "CUSTOM", "enstruman_ek_10", 99.99), paket("ek_dakika", "ek_30", "CUSTOM", "enstruman_ek_30", 249.99)];
  const o = (identifier, availablePackages) => ({ identifier, serverDescription: identifier, metadata: {}, availablePackages });
  return { current: o("default", plan), all: { default: o("default", plan), ek_dakika: o("ek_dakika", ek) } };
};
const rcOku = () => { try { return JSON.parse(readFileSync(RC, "utf8")); } catch { return {}; } };
/** RevenueCat'in satın almadan sonraki müşteri kaydı. */
function rcYaz(cihaz, urun, android) {
  const kok = urun.split(":")[0], plan = kok.includes("usta") ? "usta" : kok.includes("hoca") ? "hoca" : null;
  const store = android ? "play_store" : "app_store";
  const eski = rcOku();
  const k = eski[cihaz] ?? { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  if (plan) {
    const bitis = iso(/yillik/.test(urun) ? 365 : 30);
    k.entitlements[plan] = { expires_date: bitis, purchase_date: iso(0), product_identifier: kok };
    k.subscriptions[kok] = { expires_date: bitis, purchase_date: iso(0), store, is_sandbox: true };
  } else (k.non_subscriptions[urun] ??= []).push({ id: `deneme-${Date.now()}`, purchase_date: iso(0), store, is_sandbox: true });
  writeFileSync(RC, JSON.stringify({ ...eski, [cihaz]: k }));
}

const tarayici = await chromium.launch();
// yarim: mağaza ödemeyi alır ya da onaya bırakır ama RevenueCat henüz bilmez; gerçek kitaplık gibi, onaylanan alım uygulama
// kitaplığı bir sonraki açışında (configure) gönderilir. hesapta: mağaza hesabında zaten olan abonelik (başka telefonda alınmış).
const KODLAR = { bekliyor: "20", kopuk: "10", sahip: "6", hata: "3" };
async function ac({ platform, sonuc = "tamam", ek = false, onceden, hesapta, saat = 0 }) {
  const cihaz = "satis-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
  const android = platform === "android";
  if (onceden) rcYaz(cihaz, onceden, android);
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "tr-TR" });
  const p = await ctx.newPage();
  if (saat) await p.clock.setSystemTime(Date.now() + saat); // telefonun saati yanlış
  const gelen = [];
  await p.exposeFunction("__magazayaGelen", (x) => {
    gelen.push(x);
    if (x.metot === "purchasePackage" && sonuc === "tamam") rcYaz(cihaz, x.veri.aPackage.product.identifier, android);
    if (x.metot === "teslim") rcYaz(cihaz, x.veri.urun, android);
    if (hesapta && /^(restore|sync)Purchases$/.test(x.metot)) rcYaz(cihaz, hesapta, android);
  });
  await p.addInitScript(({ platform, teklifler, sonuc, kod, bulunur, hesapta, kayit }) => {
    if (!localStorage.getItem("enstruman")) localStorage.setItem("enstruman", JSON.stringify(kayit));
    const gecir = platform === "ios" ? (v) => structuredClone(v) : (v) => JSON.parse(JSON.stringify(v));
    // Gerçek köprü gibi: geçemeyen veri yalnız konsola yazılır, söz (Promise) hiç sonuçlanmaz.
    const cagri = (metot, yanit) => (veri = {}) => new Promise((iyi, kotu) => {
      let gecen;
      try { gecen = gecir(veri); } catch (e) { console.error(e); return; }
      window.__magazayaGelen({ metot, veri: gecen }).then(() => { const y = yanit(gecen); y instanceof Error ? kotu(Object.assign(y, y.ek)) : iyi(gecir(y)); });
    });
    const musteri = (etkin) => ({ customerInfo: { entitlements: { active: etkin ? { hoca: { isActive: true } } : {} }, managementURL: null } });
    const hata = (code, userCancelled) => Object.assign(new Error("mağaza"), { ek: { code, userCancelled } });
    let esitlendi = false;
    const teslim = async (v) => {
      const urun = localStorage.getItem("deneme-yarim");
      if (urun && localStorage.getItem("deneme-onay")) { localStorage.removeItem("deneme-yarim"); await window.__magazayaGelen({ metot: "teslim", veri: { urun } }); }
      return v;
    };
    window.Capacitor = {
      getPlatform: () => platform,
      isNativePlatform: () => true,
      Plugins: { Purchases: {
        configure: (v) => cagri("configure", () => ({}))(v).then(teslim),
        getOfferings: cagri("getOfferings", () => teklifler),
        getCustomerInfo: cagri("getCustomerInfo", () => musteri(esitlendi)),
        restorePurchases: cagri("restorePurchases", () => musteri(bulunur || hesapta)),
        syncPurchases: cagri("syncPurchases", () => ((esitlendi = !!hesapta), {})),
        purchasePackage: (v) => {
          if (["bekliyor", "kopuk", "kapandi"].includes(sonuc)) localStorage.setItem("deneme-yarim", v.aPackage.product.identifier);
          const c = cagri("purchasePackage", (o) => sonuc === "tamam" ? { productIdentifier: o.aPackage.product.identifier, ...musteri(true) } : sonuc === "vazgec" ? hata("1", true) : hata(kod, false))(v);
          return sonuc === "kapandi" ? new Promise(() => {}) : c;
        },
      } },
    };
  }, {
    platform, sonuc, kod: KODLAR[sonuc], bulunur: !!onceden, hesapta: !!hesapta, teklifler: teklifler(android),
    kayit: { cihaz, ayar: { dil: "tr", kulaklik: false, kamera: "user", metronom: 0.8, gorunum: "acik" }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", ilerleme: {}, gunler: [], sure: {}, yas: Date.now(), onay_surum: 3 },
  });
  const hatalar = [];
  p.on("pageerror", (h) => hatalar.push(h.message));
  p.on("console", (m) => m.type() === "error" && /clone/i.test(m.text()) && hatalar.push(m.text()));
  await p.route("**/api/sayac", (yol) => yol.fulfill({ json: { ok: true } }));
  // Geri yükleme denemesinde sunucu aboneliği önce bilmesin: uygulama ancak düğmeye basınca sorsun.
  await p.goto(UYGULAMA, { waitUntil: "load" });
  await p.waitForFunction(() => window.__enstruman?.ui?.satisMumkun, null, { timeout: 15000 });
  await p.evaluate((ek) => window.__enstruman.ui.git({ ad: "abonelik", ek }), ek);
  return {
    p, cihaz, gelen, hatalar,
    sec: (fiyat) => p.locator(".plan", { has: p.locator(".fiyat b", { hasText: fiyat }) }).click({ timeout: 15000 }),
    ileti: async () => (await p.locator(".teklif .durum[role=status]").allInnerTexts())[0] ?? "",
    /** Mağaza onayladı; uygulama kapatılıp açıldı. */
    onaylaVeAc: async (onay = true) => { if (onay) await p.evaluate(() => localStorage.setItem("deneme-onay", "1")); await p.reload({ waitUntil: "load" }); },
    abone: (ms = 12000) => p.waitForFunction(() => window.__enstruman?.ui?.aboneMi, null, { timeout: ms }).then(() => true, () => false),
    al: (fiyat) => p.locator(".teklif", { has: p.locator('.plan[aria-checked="true"] .fiyat b', { hasText: fiyat }) }).locator(".al").click(),
    durum: () => fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`).then((r) => r.json()),
    resim: (ad) => RESIM && p.screenshot({ path: `${RESIM}/${ad}.png` }),
    kapat: () => ctx.close(),
  };
}
const satinAlinan = (e) => e.gelen.filter((x) => x.metot === "purchasePackage").map((x) => x.veri.aPackage);

const ilk = await fetch(`${SUNUCU}/yonetim?kod=${KOD}`).then((r) => r.text());
const eskiAcik = ilk.match(/name="satis_acik" value="([^"]*)"/)?.[1] || "0";
await ayar({ satis_acik: "1", satis_android: "1", rc_ios: "appl_yerel_deneme", rc_android: "goog_yerel_deneme" });
try {
  // 1) Plan satın alma: mağazaya düz paket gider, sunucu RevenueCat'ten doğrular, ekran aboneliğe döner.
  for (const [platform, fiyat, plan, urun] of [["ios", "₺349.99", "hoca", "enstruman_hoca_aylik"], ["ios", "₺2999.99", "hoca", "enstruman_hoca_yillik"], ["android", "₺499.99", "usta", "enstruman_usta:aylik"]]) {
    const e = await ac({ platform });
    await e.sec(fiyat);
    await e.al(fiyat);
    const acildi = await e.p.waitForFunction(() => window.__enstruman.ui.aboneMi, null, { timeout: 25000 }).then(() => true, () => false);
    const g = satinAlinan(e)[0], d = await e.durum();
    not(`${platform}: ${urun} alındı, abonelik açıldı`, acildi && g?.product.identifier === urun && g.presentedOfferingContext?.offeringIdentifier === "default" && d.plan === plan && d.kalan_sn > 0 && !e.hatalar.length, `plan ${d.plan}, kalan ${Math.round((d.kalan_sn || 0) / 60)} dk${e.hatalar.length ? ", " + e.hatalar[0].slice(0, 160) : ""}`);
    await e.p.evaluate(() => window.__enstruman.ui.git({ ad: "abonelik" }));
    await e.p.waitForTimeout(400);
    not(`${platform}: abonelik ekranı bakiyeyi gösteriyor`, await e.p.locator(".bakiye-sayi").isVisible().catch(() => false), (await e.p.locator(".bakiye").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 120));
    await e.resim(`abone-${platform}-${plan}`);
    await e.kapat();
  }

  // 2) Ek dakika: bakiye artar, ekran kapanır.
  for (const platform of ["ios", "android"]) {
    const e = await ac({ platform, ek: true });
    await e.sec("₺99.99");
    await e.al("₺99.99");
    const artti = await e.p.waitForFunction(() => (window.__enstruman.ui.durum.paket_sn ?? 0) >= 600, null, { timeout: 25000 }).then(() => true, () => false);
    const g = satinAlinan(e)[0], d = await e.durum();
    not(`${platform}: ek 10 dakika alındı, bakiye arttı`, artti && g?.product.identifier === "enstruman_ek_10" && g.presentedOfferingContext?.offeringIdentifier === "ek_dakika" && d.paket_sn === 600 && !e.hatalar.length, `paket ${d.paket_sn} sn${e.hatalar.length ? ", " + e.hatalar[0].slice(0, 160) : ""}`);
    await e.kapat();
  }

  // 3) Vazgeçme ve mağaza hatası: düğme yeniden açılır; vazgeçende ileti yok, hatada açıklama var.
  for (const [sonuc, beklenen] of [["vazgec", ""], ["hata", "Satın alma tamamlanamadı. Biraz sonra tekrar dene."]]) {
    const e = await ac({ platform: "ios", sonuc });
    await e.sec("₺349.99");
    await e.al("₺349.99");
    await e.p.waitForTimeout(700);
    const ileti = await e.p.locator(".teklif .durum[role=status]").allInnerTexts();
    const acik = await e.p.locator(".teklif .al").first().isEnabled();
    not(`ios: ${sonuc === "vazgec" ? "vazgeçince" : "hatada"} ekran açık kalır`, acik && (ileti[0] ?? "") === beklenen && !(await e.p.evaluate(() => window.__enstruman.ui.aboneMi)), ileti[0] ?? "ileti yok");
    if (sonuc === "hata") await e.resim("hata");
    await e.kapat();
  }

  // 4) Geri yükleme: mağazada etkin abonelik varsa açılır, yoksa söylenir.
  {
    const e = await ac({ platform: "ios" });
    await e.p.getByRole("button", { name: "Satın alımları geri yükle" }).click({ timeout: 15000 });
    await e.p.waitForTimeout(700);
    const ileti = (await e.p.locator(".teklif .durum[role=status]").allInnerTexts())[0] ?? "";
    not("ios: geri yüklemede abonelik yoksa söylenir", /bulunamadı/.test(ileti), ileti);
    // Aynı cihaz kimliğiyle mağazada abonelik bulunur (başka telefonda alınmış gibi).
    rcYaz(e.cihaz, "enstruman_hoca_aylik", false);
    await e.p.evaluate(() => { window.Capacitor.Plugins.Purchases.restorePurchases = async () => ({ customerInfo: { entitlements: { active: { hoca: {} } } } }); });
    await e.p.waitForTimeout(3200); // önceki soru geride kalsın
    await e.p.getByRole("button", { name: "Satın alımları geri yükle" }).click();
    not("ios: geri yüklenen abonelik açılır", await e.p.waitForFunction(() => window.__enstruman.ui.aboneMi, null, { timeout: 25000 }).then(() => true, () => false));
    await e.kapat();
  }

  // 5) Askıda ödeme: onay beklediği söylenir; onaylanınca uygulama açılışta kendisi tamamlar, reddedilirse yeniden alınabilir.
  for (const platform of ["android", "ios"]) {
    const e = await ac({ platform, sonuc: "bekliyor" });
    await e.sec("₺349.99");
    await e.al("₺349.99");
    await e.p.waitForTimeout(900);
    const ileti = await e.ileti();
    not(`${platform}: onay bekleyen ödeme söylenir`, /onay bekliyor/.test(ileti), ileti || "ileti yok");
    await e.onaylaVeAc(platform === "android");
    const acildi = await e.abone(platform === "android" ? 12000 : 3000);
    if (platform === "android") not("android: onaylanan ödeme uygulama açılınca abonelik olur", acildi);
    else {
      await e.p.evaluate(() => window.__enstruman.ui.git({ ad: "abonelik" }));
      not("ios: reddedilen ödeme hak açmaz, yeniden satın alınabilir", !acildi && (await e.p.locator(".teklif .al").first().isEnabled({ timeout: 8000 }).catch(() => false)));
    }
    await e.kapat();
  }

  // 5b) Onay ya da kopan bağlantı uygulama açıkken sonuçlanır: hak kendiliğinden gelir, ileti kalkar.
  for (const [platform, sonuc, ek, fiyat, urun, ad] of [["android", "bekliyor", false, "₺349.99", "enstruman_hoca:aylik", "onaylanan abonelik"], ["ios", "kopuk", true, "₺99.99", "enstruman_ek_10", "sonucu belirsiz ek dakika"]]) {
    const e = await ac({ platform, sonuc, ek });
    await e.sec(fiyat);
    await e.al(fiyat);
    await e.p.waitForTimeout(900);
    const once = await e.ileti();
    rcYaz(e.cihaz, urun, platform === "android");
    const geldi = await e.p.waitForFunction((ek) => (ek ? (window.__enstruman.ui.durum.paket_sn ?? 0) >= 600 : window.__enstruman.ui.aboneMi), ek, { timeout: 30000 }).then(() => true, () => false);
    await e.p.waitForTimeout(400);
    not(`${platform}: ${ad} uygulama kapanmadan gelir, ileti kalkar`, !!once && geldi && !(await e.ileti()), (await e.ileti()) || "ileti yok");
    await e.kapat();
  }

  // 6) Mağaza parayı aldı, yanıt gelirken bağlantı koptu ya da uygulama kapandı: açılışta tamamlanır.
  for (const [sonuc, ad] of [["kopuk", "bağlantı kopunca"], ["kapandi", "uygulama ödeme sırasında kapanınca"]]) {
    const e = await ac({ platform: "android", sonuc, ek: true });
    await e.sec("₺99.99");
    await e.al("₺99.99");
    await e.p.waitForTimeout(900);
    const ileti = await e.ileti();
    if (sonuc === "kopuk") not("android: sonucu belirsiz ödemede 'tamamlanamadı' denmez", /henüz belli değil/.test(ileti), ileti || "ileti yok");
    await e.onaylaVeAc();
    const geldi = await e.p.waitForFunction(() => (window.__enstruman?.ui?.durum.paket_sn ?? 0) >= 600, null, { timeout: 12000 }).then(() => true, () => false);
    not(`android: ${ad} ek dakika açılışta gelir`, geldi, `${(await e.durum()).paket_sn} sn`);
    await e.kapat();
  }

  // 7) Mağaza hesabında abonelik var ama bu telefon bilmiyor (yeni telefon, silip kurma): ikinci abonelik satılmaz, var olan açılır.
  {
    const e = await ac({ platform: "android", hesapta: "enstruman_hoca:aylik" });
    await e.sec("₺499.99");
    await e.al("₺499.99");
    const acildi = await e.abone();
    not("android: aboneliği olan ikinci kez ödemez, aboneliği açılır", acildi && !satinAlinan(e).length, `satın alma çağrısı ${satinAlinan(e).length}, plan ${(await e.durum()).plan}`);
    await e.kapat();
    const s = await ac({ platform: "ios", sonuc: "sahip", hesapta: "enstruman_hoca_aylik" });
    await s.sec("₺349.99");
    await s.al("₺349.99");
    not("ios: mağaza 'zaten sahipsin' derse abonelik açılır", await s.abone(), (await s.ileti()) || "ileti yok");
    await s.kapat();
  }

  // 8) Telefonun saati ileri ya da geri: hak sunucunun saatiyle açılır. Koşullar ve gizlilik satın alma ekranından açılır.
  for (const [yon, saat] of [["ileri", 400 * 86400e3], ["geri", -400 * 86400e3]]) {
    const e = await ac({ platform: "ios", saat });
    await e.sec("₺349.99");
    if (saat > 0) {
      const acilan = await e.p.evaluate(() => { const a = []; window.open = (x) => (a.push(x), null); document.querySelectorAll(".teklif .yasal-bag").forEach((b) => b.click()); return [...new Set(a)]; });
      not("ios: koşullar ve gizlilik satın alma ekranından açılır", acilan.length === 2 && acilan.every((x) => /^https:\/\//.test(x)), acilan.join(" "));
    }
    await e.al("₺349.99");
    const acildi = await e.abone(25000), d = await e.durum();
    not(`ios: telefon saati bir yıl ${yon}yken alınan abonelik açılır, dakika değişmez`, acildi && d.plan === "hoca" && d.kalan_sn === d.hak_sn, `kalan ${d.kalan_sn / 60} dk`);
    await e.kapat();
  }

  // 9) Ödeme alındı ya da abonelik bulundu, sunucu yanıt vermiyor: ekran kilitli kalmaz, ne olacağı söylenir.
  await Promise.all([
    (async () => {
      const e = await ac({ platform: "ios" });
      await e.p.route("**/api/durum*", () => {});
      await e.sec("₺349.99");
      await e.al("₺349.99");
      const bitti = await e.p.locator(".teklif .durum[role=status]", { hasText: "birkaç dakika içinde açılacak" }).waitFor({ timeout: 34000 }).then(() => true, () => false);
      not("ios: ödemeden sonra sunucu yanıt vermezse ekran kilitlenmez", bitti && (await e.p.locator(".teklif .al").first().isEnabled()), await e.ileti());
      await e.p.unroute("**/api/durum*");
      await e.onaylaVeAc(false);
      not("ios: sunucu dönünce abonelik açılır", await e.abone());
      await e.kapat();
    })(),
    (async () => {
      const e = await ac({ platform: "ios" });
      await e.p.evaluate(() => { window.Capacitor.Plugins.Purchases.restorePurchases = async () => ({ customerInfo: { entitlements: { active: { hoca: {} } } } }); });
      await e.p.getByRole("button", { name: "Satın alımları geri yükle" }).click({ timeout: 15000 });
      await e.p.waitForFunction(() => { const b = [...document.querySelectorAll(".teklif .bag")].at(-1); return b && !b.disabled; }, null, { timeout: 34000 }).catch(() => {});
      const ileti = await e.ileti();
      not("ios: bulunan abonelik gecikirse 'açılıyor' yazısında kalmaz", /birkaç dakika içinde/.test(ileti), ileti);
      await e.kapat();
    })(),
  ]);
} finally {
  await ayar({ satis_acik: eskiAcik, satis_android: "0" });
  await tarayici.close();
}
console.log(kalan ? `\n${kalan} deneme kaldı` : "\nBütün satın alma denemeleri geçti");
process.exit(kalan ? 1 : 0);
