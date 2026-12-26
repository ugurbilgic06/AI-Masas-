// Satın alma akışları (yerel düzen, sahte mağaza eklentisi ve sahte RevenueCat): plan, tek seferlik ek dakika, vazgeçme, hata,
// geri yükleme, pişirme sonunda alıp kaldığı yerden sürdürme, abonelik ekranından geri dönüş ve ücretsiz denemenin günlük sınırı.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/satin-alma.mjs [--dil=en]
// Denemede satış açılır, ucretsiz_sn ve günlük sınırlar değişir; sonda hepsi varsayılana döner.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const DIL = process.argv.find((a) => a.startsWith("--dil="))?.slice(6) || "tr";
const CIKTI = `${D}/satin-alma${DIL === "tr" ? "" : "-" + DIL}`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`;
const TARIF = "mercimek-corbasi";
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const rcOku = () => (existsSync(RC) ? JSON.parse(readFileSync(RC, "utf8") || "{}") : {});
const eski = rcOku();

/** Mağaza satın almayı onayladı: sahte RevenueCat'teki müşteriye yazar. */
function rcAl(cihaz, urun) {
  const v = rcOku();
  const m = (v[cihaz] ??= { entitlements: {}, subscriptions: {}, non_subscriptions: {} });
  const simdi = Date.now();
  if (urun.startsWith("sofrato_ek_")) (m.non_subscriptions[urun] ??= []).push({ id: "rc_" + randomUUID(), purchase_date: new Date(simdi).toISOString(), is_sandbox: true, store: "app_store" });
  else {
    const hak = urun.includes("bassef") ? "bassef" : "sef";
    m.entitlements[hak] = { expires_date: new Date(simdi + 30 * 86400e3).toISOString(), purchase_date: new Date(simdi).toISOString(), product_identifier: urun };
    m.subscriptions[urun] = { is_sandbox: true };
  }
  writeFileSync(RC, JSON.stringify(v));
}

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
async function yeniSayfa(cihaz, { son = false } = {}) {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: DIL === "tr" ? "tr-TR" : DIL, timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  await ctx.exposeFunction("__rcAl", (urun) => rcAl(cihaz, urun));
  await ctx.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
    const tr = navigator.language.startsWith("tr");
    const fiyat = (n) => new Intl.NumberFormat(navigator.language, { style: "currency", currency: tr ? "TRY" : "USD" }).format(n);
    const paket = (identifier, packageType, id, tl, usd) => {
      const n = tr ? tl : usd;
      return { identifier, packageType, product: { identifier: id, price: n, currencyCode: tr ? "TRY" : "USD", priceString: fiyat(n), pricePerMonthString: fiyat(packageType === "ANNUAL" ? n / 12 : n), subscriptionPeriod: packageType === "ANNUAL" ? "P1Y" : packageType === "MONTHLY" || id.includes("bassef") ? "P1M" : null } };
    };
    window.__magaza = { yanit: "tamam", teklifYok: false };
    window.Capacitor = {
      getPlatform: () => "ios",
      Plugins: {
        Purchases: {
          configure: async () => {},
          getOfferings: async () => {
            if (window.__magaza.teklifYok) throw new Error("ağ yok");
            const planlar = { availablePackages: [paket("$rc_monthly", "MONTHLY", "sofrato_sef_aylik", 349.99, 6.99), paket("$rc_custom_bassef", "CUSTOM", "sofrato_bassef_aylik", 499.99, 9.99), paket("$rc_annual", "ANNUAL", "sofrato_sef_yillik", 2999.99, 59.99)] };
            return { current: planlar, all: { default: planlar, ek_dakika: { availablePackages: [paket("$rc_custom_ek_30", "CUSTOM", "sofrato_ek_30", 249.99, 4.99), paket("$rc_custom_ek_10", "CUSTOM", "sofrato_ek_10", 99.99, 1.99)] } } };
          },
          purchasePackage: async (veri) => {
            // iPhone'da köprü veriyi kopyalayarak geçirir: Svelte'in sardığı nesne (Proxy) kopyalanamaz, alım hiç başlamaz.
            const { aPackage } = structuredClone(veri);
            if (window.__magaza.yanit === "vazgec") throw Object.assign(new Error("iptal"), { code: "1", userCancelled: true });
            if (window.__magaza.yanit === "hata") throw Object.assign(new Error("mağaza"), { code: "3" });
            await window.__rcAl(aPackage.product.identifier);
            return {};
          },
          restorePurchases: async () => ({ customerInfo: { entitlements: { active: {} } } }),
          getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: {} } } }),
        },
      },
    };
  });
  await ctx.addInitScript(
    ({ cihaz, dil, tarif, son }) => {
      if (localStorage.getItem("sofrato")) return;
      const dun = Date.now() - 3600e3;
      localStorage.setItem("sofrato", JSON.stringify({ cihaz, ilerleme: son ? { [tarif]: { adim: 2, tamam: [0, 1], son: dun } } : {}, ayar: { kamera: "user", kulaklik: false, dil }, onay: { t: Date.now(), surum: 2, yazi: 1 }, ...(son ? { son_tarif: tarif } : {}) }));
    },
    { cihaz, dil: DIL, tarif: TARIF, son },
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(10_000);
  page.on("pageerror", (e) => not("sayfa hatasız", false, e.message));
  await page.goto(ADRES);
  await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
  return { ctx, page };
}
const durum = (page) => page.evaluate(() => ({ ekran: window.__sofrato.ui.ekran, ...JSON.parse(JSON.stringify(window.__sofrato.durum)) }));
let no = 0;
async function cek(page, ad, tam = false) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(400);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  if (tam) {
    // Kayan alanın tamamı görünsün: sayfa içeriği kadar uzar.
    const boy = await page.evaluate(() => Math.max(844, ...[...document.querySelectorAll(".ekran, .icerik")].map((e) => e.scrollHeight + 120)));
    await page.setViewportSize({ width: 390, height: Math.min(boy, 2600) });
    await bekle(250);
    await page.screenshot({ path: yol });
    await page.setViewportSize({ width: 390, height: 844 });
  } else await page.screenshot({ path: yol });
  console.log("  çekildi", yol);
}
const teklif = (page) => page.locator("section.teklif");

try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "10", paket_gun: "0", sef_dk: "45", bassef_dk: "65" });

  // 1) Süresi biten ücretsiz kullanıcı pişirme sonunda ek dakika alır, kaldığı yerden sürdürür.
  {
    const cihaz = "satis-" + randomUUID();
    const { ctx, page } = await yeniSayfa(cihaz, { son: true });
    await page.evaluate((id) => { const s = window.__sofrato; s.git("tarif", s.tarifBul(id)); }, TARIF);
    await page.locator("button.pisir").click();
    await page.waitForFunction(() => window.__sofrato.ui.ekran === "son");
    await teklif(page).locator("label.plan").first().waitFor();
    not("pişirme sonunda üç plan", (await teklif(page).locator("label.plan").count()) === 3);
    await cek(page, "son-planlar", true);
    await page.locator(".digeri").first().click();
    await teklif(page).locator(".hap").waitFor();
    const paketler = teklif(page).locator("label.plan");
    await paketler.first().waitFor();
    const sira = await paketler.locator("b").allInnerTexts();
    not("ek dakika iki paket, küçükten büyüğe", sira.length === 2 && /10/.test(sira[0]) && /30/.test(sira[1]), sira.join(" | "));
    await cek(page, "son-ek-dakika", true);

    await page.evaluate(() => (window.__magaza.yanit = "vazgec"));
    await teklif(page).locator(".satin-al").click();
    await bekle(300);
    not("vazgeçince ileti yok", (await teklif(page).locator("p.durum").count()) === 0);
    await page.evaluate(() => (window.__magaza.yanit = "hata"));
    await teklif(page).locator(".satin-al").click();
    await teklif(page).locator("p.durum").waitFor();
    not("mağaza hatası yazılır", true, await teklif(page).locator("p.durum").innerText());
    await page.evaluate(() => (window.__magaza.yanit = "tamam"));
    await teklif(page).locator(".satin-al").click();
    await page.waitForFunction(() => (window.__sofrato.durum.paket_sn ?? 0) >= 600, null, { timeout: 20000 });
    let d = await durum(page);
    not("10 dakika geldi, ekran pişirme sonunda kaldı", d.paket_sn === 600 && d.ekran === "son", JSON.stringify({ paket: d.paket_sn, kalan: d.kalan_sn, ekran: d.ekran }));
    await teklif(page).waitFor({ state: "detached" });
    await cek(page, "son-dakika-geldi");
    await page.locator(".alt-alan button.dugme").first().click();
    await page.waitForFunction(() => window.__sofrato.ui.ekran === "ders" && !!window.__sofrato.ders.etkin, null, { timeout: 8000 });
    const il = await page.evaluate((id) => JSON.parse(JSON.stringify(window.__sofrato.kayit.ilerleme[id])), TARIF);
    not("pişirme kaldığı adımdan sürüyor", il.tamam.length === 2 && il.adim === 2, JSON.stringify({ adim: il.adim, tamam: il.tamam }));
    await ctx.close();
  }

  // 2) Hesap → abonelik: geri tuşu Hesap'a döner; ek dakika bakiyesi iki ekranda da yazar; plan alınca Hesap'a dönülür.
  {
    const cihaz = "satis-" + randomUUID();
    const { ctx, page } = await yeniSayfa(cihaz);
    await page.evaluate(() => window.__sofrato.git("hesap"));
    await cek(page, "hesap-ucretsiz");
    await page.locator("button.yonet").first().click();
    await teklif(page).nth(1).locator("label.plan").first().waitFor();
    await teklif(page).nth(0).locator("label.plan").first().waitFor();
    await cek(page, "abonelik-ucretsiz", true);
    await page.locator(".geri").click();
    not("geri tuşu Hesap'a döner", (await durum(page)).ekran === "hesap");
    await page.locator("button.yonet").first().click();
    await teklif(page).nth(1).locator("label.plan").nth(1).click();
    await teklif(page).nth(1).locator(".satin-al").click();
    await page.waitForFunction(() => (window.__sofrato.durum.paket_sn ?? 0) >= 1800, null, { timeout: 20000 });
    await page.locator(".ek-bakiye").first().waitFor();
    not("30 dakika bakiyesi yazar", /30/.test(await page.locator(".ek-bakiye").first().innerText()), await page.locator(".ek-bakiye").first().innerText());
    await bekle(3600); // aynı cihaza RevenueCat sıklık sınırı (3 sn)
    await teklif(page).nth(0).locator("label.plan").nth(1).click();
    await teklif(page).nth(0).locator(".satin-al").click();
    await page.waitForFunction(() => window.__sofrato.durum.plan === "bassef", null, { timeout: 25000 });
    await page.waitForFunction(() => window.__sofrato.ui.ekran === "hesap", null, { timeout: 5000 });
    const d = await durum(page);
    not("Baş Şef açıldı: 65 dk + 30 dk ek", d.taban_kalan_sn === 65 * 60 && d.paket_sn === 1800 && d.kalan_sn === 65 * 60 + 1800, JSON.stringify({ taban: d.taban_kalan_sn, paket: d.paket_sn, kalan: d.kalan_sn }));
    await cek(page, "hesap-abone");
    const yonet = page.locator("button.yonet");
    not("abonede ek dakika ve yönetme satırları", (await yonet.count()) === 2, (await yonet.allInnerTexts()).join(" | "));
    await yonet.first().click();
    await teklif(page).locator("label.plan").first().waitFor();
    not("abone yalnız ek dakika görür", (await teklif(page).count()) === 1 && (await teklif(page).locator("label.plan").count()) === 2);
    await cek(page, "abonelik-abone", true);
    await page.evaluate(() => window.__sofrato.git("mutfak", null));
    await cek(page, "mutfak-abone");
    await ctx.close();
  }

  // 3) Aylık süresi biten abone: pişirme sonunda doğrudan ek dakika; mağaza yanıt vermezse yeniden denenir.
  {
    await ayar({ sef_dk: "0" });
    const cihaz = "satis-" + randomUUID();
    rcAl(cihaz, "sofrato_sef_aylik");
    const { ctx, page } = await yeniSayfa(cihaz, { son: true });
    await page.evaluate(async (c) => { await fetch(`/api/durum?cihaz=${c}&yokla=1`); }, cihaz);
    await page.reload();
    await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi && window.__sofrato.durum.plan === "sef");
    await page.evaluate(() => (window.__magaza.teklifYok = true));
    await page.evaluate((id) => { const s = window.__sofrato; s.git("tarif", s.tarifBul(id)); }, TARIF);
    await page.locator("button.pisir").click();
    await page.waitForFunction(() => window.__sofrato.ui.ekran === "son");
    await teklif(page).locator(".tekrar").waitFor();
    not("paketler yüklenemezse neden ve yeniden deneme", true, await teklif(page).locator("p.durum").innerText());
    await page.evaluate(() => (window.__magaza.teklifYok = false));
    await teklif(page).locator(".tekrar").click();
    await teklif(page).locator("label.plan").first().waitFor();
    not("abonede plan düğmesi yok, iki paket var", (await teklif(page).locator("label.plan").count()) === 2 && (await page.locator(".digeri").count()) === 0);
    await cek(page, "son-abone-kota", true);
    await ctx.close();
  }

  // 4) Ücretsiz denemenin günlük sınırı (bütün denemeler ya da bu ağ) dolmuşken: ana sayfa söyler, pişirme sonunda ve Şefe
  //    sor'da planlar görünür, alınca kaldığı yerden sürer. Parası ödenmiş süre de kapalıysa planlar görünmez.
  const GENIS = { gunluk_tavan_sn: "1000000", ip_gunluk_sn: "1000000", odemeli_tavan_sn: "180000", sef_dk: "45", ucretsiz_sn: "600" };
  const sefiCagir = async (page) => {
    await page.evaluate((id) => { const s = window.__sofrato; s.git("tarif", s.tarifBul(id)); }, TARIF);
    await page.locator("button.pisir").click();
    await page.locator(".alt-eylem .ana-dugme").click();
    await page.waitForFunction(() => window.__sofrato.ui.ekran === "son", null, { timeout: 20000 });
  };
  for (const [ad, sinir] of [["ağ sınırı", { ip_gunluk_sn: "0" }], ["günlük sınır", { gunluk_tavan_sn: "0" }]]) {
    await ayar({ ...GENIS, ...sinir });
    const cihaz = "satis-" + randomUUID();
    const { ctx, page } = await yeniSayfa(cihaz, { son: true });
    const bant = page.locator(".ekran .servis");
    const metin = await bant.locator("p").innerText();
    not(`${ad}: ana sayfa söyler`, DIL !== "tr" || metin === (ad === "ağ sınırı" ? "Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene." : "Canlı şef bugün çok yoğun. Yarın yine buradayız."), metin);
    const yol = [];
    for (const e of ["mutfak", "tarif", "hazirlik"]) {
      await page.evaluate(([e, id]) => { const s = window.__sofrato; s.git(e, s.tarifBul(id)); }, [e, TARIF]);
      await bant.locator(".bag").click();
      await teklif(page).first().locator("label.plan").first().waitFor();
      const d = await durum(page);
      await page.locator(".abonelik .geri").click();
      yol.push(`${d.ekran}>${(await durum(page)).ekran}>${await page.evaluate(() => window.__sofrato.ui.tarif?.id)}`);
    }
    not(`${ad}: üç ekranın uyarısı planları açar, geri tuşu yerine döner`, yol.join() === ["mutfak", "tarif", "hazirlik"].map((e) => `abonelik>${e}>${TARIF}`).join(), yol.join(" "));
    await page.evaluate(() => { const s = window.__sofrato; s.git("mutfak", null); delete s.durum.satin_alinca; });
    await bekle(200);
    not(`${ad}: alanı göndermeyen sunucuda uyarı eskisi gibi`, (await bant.count()) === 1 && (await bant.locator(".bag").count()) === 0, await bant.innerText());
    if (ad === "günlük sınır") {
      await page.evaluate(() => Object.assign(window.__sofrato.durum, { satin_alinca: true, kalan_sn: 0 }));
      await bekle(200);
      not(`${ad}: ücretsiz süresi kalmayana yazılmaz`, (await bant.count()) === 0);
      await page.evaluate(() => (window.__sofrato.durum.kalan_sn = 600));
      await ayar({ ...GENIS });
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      not(`${ad}: yer açılınca öne gelen uygulamada uyarı kalkar`, await bant.waitFor({ state: "detached", timeout: 5000 }).then(() => true, () => false));
      await ayar({ ...GENIS, ...sinir });
    }
    await sefiCagir(page);
    await teklif(page).locator("label.plan").first().waitFor();
    not(`${ad}: pişirme sonunda neden ve üç plan`, (await teklif(page).locator("label.plan").count()) === 3 && (DIL !== "tr" || (await page.locator(".son .icerik > .aciklama").innerText()) === "Bugünkü ücretsiz süre doldu."), await page.locator(".son .aciklama").first().innerText());
    await cek(page, ad === "ağ sınırı" ? "son-ag-siniri" : "son-gunluk-sinir", true);
    await page.locator(".digeri").first().click();
    await teklif(page).locator(".hap").waitFor();
    await teklif(page).locator("label.plan").first().waitFor();
    await teklif(page).locator(".satin-al").click();
    await page.waitForFunction(() => (window.__sofrato.durum.paket_sn ?? 0) >= 600, null, { timeout: 20000 });
    await teklif(page).waitFor({ state: "detached" });
    await page.locator(".alt-alan button.dugme").first().click();
    await page.locator(".alt-eylem .ana-dugme").click();
    await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 20000 });
    const il = await page.evaluate((id) => JSON.parse(JSON.stringify(window.__sofrato.kayit.ilerleme[id])), TARIF);
    not(`${ad}: alınca şef kaldığı adımdan bağlanır`, il.tamam.length === 2 && il.adim === 2, JSON.stringify({ adim: il.adim, tamam: il.tamam }));
    await ctx.close();
  }
  {
    await ayar({ ...GENIS, ip_gunluk_sn: "0" });
    const { ctx, page } = await yeniSayfa("satis-" + randomUUID());
    const eylem = page.locator(".sor .bitis-eylemleri .dugme");
    await page.evaluate(() => window.__sofrato.sorBaslat());
    await eylem.waitFor({ timeout: 20000 });
    not("Şefe sor: planların yanında yalnız sürenin dolduğu yazar", DIL !== "tr" || (await page.locator(".sor .bitis .ikincil").innerText()) === "Bugünkü ücretsiz süre doldu.", await page.locator(".sor .bitis").innerText());
    await cek(page, "sor-ag-siniri");
    await eylem.click();
    await teklif(page).nth(1).locator("label.plan").first().waitFor();
    await teklif(page).nth(1).locator(".satin-al").click();
    await page.waitForFunction(() => (window.__sofrato.durum.paket_sn ?? 0) >= 600, null, { timeout: 20000 });
    await page.locator(".geri").click();
    await eylem.waitFor();
    not("Şefe sor: süre alıp dönünce yeniden sorulur", (await durum(page)).ekran === "sor", (await page.locator(".sor .bitis").innerText()) + " | " + (await eylem.innerText()));
    await cek(page, "sor-dakika-geldi");
    await eylem.click();
    await page.waitForFunction(() => window.__sofrato.sohbet.etkin?.hal === "canli", null, { timeout: 20000 });
    await ctx.close();
  }
  {
    await ayar({ ...GENIS, ip_gunluk_sn: "0", odemeli_tavan_sn: "0" });
    const { ctx, page } = await yeniSayfa("satis-" + randomUUID(), { son: true });
    not("parası ödenmiş süre de kapalı: uyarıda plan düğmesi yok", (await page.locator(".mutfak .servis").count()) === 1 && (await page.locator(".mutfak .servis .bag").count()) === 0, await page.locator(".mutfak .servis").innerText());
    await sefiCagir(page);
    const son = await page.locator(".alt-alan button.dugme").first().innerText();
    await page.evaluate(() => window.__sofrato.sorBaslat());
    const eylem = page.locator(".sor .bitis-eylemleri .dugme");
    await eylem.waitFor({ timeout: 20000 });
    not("parası ödenmiş süre de kapalı: planlar görünmez", (await teklif(page).count()) === 0 && !/Süre ekle|Add/.test(await eylem.innerText()), `${son} | ${await eylem.innerText()}`);
    await ctx.close();
  }
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  writeFileSync(RC, JSON.stringify(eski));
  await ayar({ satis_acik: "0", ucretsiz_sn: "600", sef_dk: "45", bassef_dk: "65", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
