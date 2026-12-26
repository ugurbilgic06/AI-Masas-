// Ek dakika arayüzü denemesi (1.1, yerel düzen): süre bitince ek dakika teklifi, satın alma, bakiye ve derse dönüş.
// Abone olmayan: planların altında "Ya da tek seferlik ek dakika al". Abone: aylık süresi bitince ek dakika ana teklif.
// Dördüncü bölüm: deneme süresi biten cihaz Hoca aboneliğini alır, plan açılır.
// Beşinci bölüm: yolunda gitmeyen satın almalar (onay bekleyen, sonucu belirsiz, sunucu yanıtsız, zaten abone, geri yükleme).
// Satın alma mağaza eklentisi taklidiyle yapılır; taklit, sahte RevenueCat'in okuduğu dosyaya alımı yazar, sunucu da
// yoklamada bunu paket bakiyesine ya da plana çevirir (gerçek sunucu 0.9.0 akışı).
// Taklit iPhone köprüsü gibi davranır: çağrının verisi kopyalanamıyorsa (Svelte'in $state ile sardığı nesne) yerel tarafa
// ulaşmaz ve hiç yanıtlanmaz. 2.0.0 ve 2.0.1 (9) yapılarında satın alma bu yüzden başlamıyordu.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/ek.mjs [çıktı klasörü]
// Denemede satış açık, ücretsiz süre ve ikinci bölümde Hoca dakikası 0 olur ki ders hemen "süre bitti"ye düşsün; sonda varsayılana döner.
import { createRequire } from "node:module";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { randomBytes, randomInt } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const ADRES = "http://127.0.0.1:5173/";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`;
const CIKTI = process.argv[2] || `${D}/ek`;
fs.mkdirSync(CIKTI, { recursive: true });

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
// Her telefon kendi ağında: ağ başına sınırlar bu denemenin konusu değil.
const aglar = new Map();
const ag = (cihaz) => aglar.get(cihaz) || aglar.set(cihaz, `198.51.${randomInt(256)}.${randomInt(256)}`).get(cihaz);
const durum = async (cihaz, yokla = false) => (await fetch(`${S}/api/durum?cihaz=${cihaz}${yokla ? "&yokla=1" : ""}`, { headers: { "cf-connecting-ip": ag(cihaz) } })).json();
const rcOku = () => JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
const rcYaz = (veri) => {
  fs.writeFileSync(RC + ".yeni", JSON.stringify(veri)); // tek adımda değişir: taklit yarım kaydı okumasın
  fs.renameSync(RC + ".yeni", RC);
};
const uuid = () => {
  const h = randomBytes(16).toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`],
});

const ekAlim = () => ({ id: "rc_ui_" + randomBytes(6).toString("hex"), purchase_date: new Date().toISOString(), is_sandbox: true, store: "app_store" });
/** Mağazadaki alımı RevenueCat kaydına işler. */
function alimIsle(cihaz, urun) {
  const rc = rcOku();
  const m = rc[cihaz] || { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  if (urun.startsWith("atolyem_ek_")) {
    m.non_subscriptions = m.non_subscriptions || {};
    (m.non_subscriptions[urun] = m.non_subscriptions[urun] || []).push(ekAlim());
  } else {
    m.entitlements[urun.includes("usta") ? "usta" : "hoca"] = { expires_date: new Date(Date.now() + 30 * 86400e3).toISOString(), purchase_date: new Date().toISOString(), product_identifier: urun };
    m.subscriptions[urun] = { is_sandbox: true };
  }
  rc[cihaz] = m;
  rcYaz(rc);
}

// Mağaza uygulaması taklidi: iOS, RevenueCat eklentisi (planlar + ek_dakika teklifi), satın alma sahte RevenueCat'e yazılır.
// dukkan: { platform, kod: satın almanın döndüğü RevenueCat hata kodu, yazma: alım kendiliğinden işlenmesin,
//   hesapta: mağaza hesabında duran ama RevenueCat'in bu cihazda bilmediği ürün (eşitleyince ya da geri yükleyince işlenir),
//   magazada: telefondaki eklenti abonelik görüyor ama sunucunun RevenueCat okuması görmüyor }.
// dukkan.cagri eklentiye gelen çağrıları tutar.
async function sayfaAc(cihaz, abone, ekKayit = {}, dukkan = {}) {
  dukkan.cagri = [];
  const hesaptanIsle = () => {
    if (dukkan.hesapta) alimIsle(cihaz, dukkan.hesapta);
    dukkan.hesapta = null;
  };
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  await ctx.route((u) => u.pathname.startsWith("/api/"), (y) => y.continue({ headers: { ...y.request().headers(), "cf-connecting-ip": ag(cihaz) } }));
  await ctx.exposeFunction("__dukkan", (islem, urun) => {
    dukkan.cagri.push(islem);
    if (islem === "satin") {
      if (!dukkan.yazma) alimIsle(cihaz, urun);
      return { kod: dukkan.kod };
    }
    if (islem === "esitle" || islem === "geri") hesaptanIsle();
    const m = rcOku()[cihaz] || {};
    const active = Object.fromEntries(Object.entries(m.entitlements || {}).filter(([, e]) => Date.parse(e.expires_date) > Date.now()));
    if (dukkan.magazada) active.hoca = {};
    return { customerInfo: { entitlements: { active }, nonSubscriptionTransactions: Object.values(m.non_subscriptions || {}).flat() } };
  });
  await ctx.addInitScript(
    ({ cihaz, abone, ekKayit, platform }) => {
      document.addEventListener("DOMContentLoaded", () => {
        const s = document.createElement("style");
        s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
        document.head.appendChild(s);
      });
      if (!localStorage.getItem("atolyem")) {
        localStorage.setItem("atolyem", JSON.stringify({ cihaz, ilerleme: {}, ayar: { kamera: "user", kulaklik: false }, onay: { t: Date.now(), surum: 4 }, ...ekKayit }));
      }
      const urun = (identifier, priceString, price, ek = {}) => ({ identifier, priceString, price, currencyCode: "TRY", ...ek });
      const paket = (identifier, packageType, product) => ({ identifier, packageType, product, presentedOfferingContext: { offeringIdentifier: "default", placementIdentifier: null, targetingContext: null } });
      const kopru = (yerel) => (veri) =>
        new Promise((tamam, hata) => {
          try {
            veri = structuredClone(veri ?? {});
          } catch (e) {
            console.error("köprü: çağrı yerel tarafa ulaşmadı,", String(e));
            return;
          }
          yerel(veri).then(tamam, hata);
        });
      const aylik = (id, fiyat, sayi) => urun(id, fiyat, sayi, { pricePerMonthString: fiyat, subscriptionPeriod: "P1M" });
      window.Capacitor = {
        getPlatform: () => platform,
        Plugins: {
          Purchases: {
            configure: kopru(async () => {
              window.__magazaAcilis = (window.__magazaAcilis || 0) + 1;
            }),
            getOfferings: kopru(async () => {
              const current = {
                availablePackages: [
                  paket("$rc_monthly", "MONTHLY", aylik("atolyem_hoca_aylik", "₺349,99", 349.99)),
                  paket("$rc_custom_usta", "CUSTOM", aylik("atolyem_usta_aylik", "₺499,99", 499.99)),
                  paket("$rc_annual", "ANNUAL", urun("atolyem_hoca_yillik", "₺2.999,99", 2999.99, { pricePerMonthString: "₺250,00", subscriptionPeriod: "P1Y" })),
                ],
              };
              const ek = {
                availablePackages: [paket("$rc_custom_ek_30", "CUSTOM", urun("atolyem_ek_30", "₺249,99", 249.99)), paket("$rc_custom_ek_10", "CUSTOM", urun("atolyem_ek_10", "₺99,99", 99.99))],
              };
              return { current, all: { default: current, ek_dakika: ek } };
            }),
            purchasePackage: kopru(async ({ aPackage }) => {
              if (!aPackage?.identifier || !aPackage.presentedOfferingContext) throw new Error("aPackage eksik");
              const { kod } = await window.__dukkan("satin", aPackage.product.identifier);
              if (kod) throw Object.assign(new Error("satın alma hatası " + kod), { code: kod });
              return {};
            }),
            syncPurchases: kopru(async () => void (await window.__dukkan("esitle"))),
            restorePurchases: kopru(() => window.__dukkan("geri")),
            getCustomerInfo: kopru(async () => (abone ? { customerInfo: { entitlements: { active: { hoca: {} } } } } : window.__dukkan("bilgi"))),
          },
        },
      };
    },
    { cihaz, abone, ekKayit, platform: dukkan.platform || "ios" },
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|ERR_|404/.test(m.text()) && console.log("  KONSOL:", m.text()));
  return { ctx, page };
}
const cek = async (page, ad) => {
  await page.evaluate(() => document.fonts.ready);
  await bekle(350);
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
};
async function sureyiBitir(page) {
  await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
}

const eskiRc = rcOku();
try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", rc_android: "goog_yerel_deneme", ucretsiz_sn: "0", paket_gun: "0", hoca_dk: "45", usta_dk: "65", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });

  // 1) Abone olmayan, deneme süresi bitmiş cihaz
  {
    const A = uuid();
    const d0 = await durum(A);
    not("satış açık ve paket haritası geliyor", d0.satis && d0.paketler?.atolyem_ek_10 === 10 && d0.paketler?.atolyem_ek_30 === 30 && d0.kalan_sn === 0, JSON.stringify({ satis: d0.satis, paketler: d0.paketler, kalan: d0.kalan_sn }));
    const { ctx, page } = await sayfaAc(A, false);
    try {
      await page.goto(ADRES);
      await page.locator(".ekran.kesfet").waitFor();
      await bekle(2500);
      const acilis = await page.evaluate(() => window.__magazaAcilis || 0);
      await sureyiBitir(page);
      await page.getByText("Deneme süren bitti.").waitFor();
      await page.getByRole("radiogroup", { name: "Abonelik planları" }).waitFor();
      const teklifte = await page.evaluate(() => window.__magazaAcilis || 0);
      not("RevenueCat açılışta değil, abonelik teklifi görününce başlıyor", acilis === 0 && teklifte === 1, `${acilis} → ${teklifte}`);
      const ikincil = page.getByRole("button", { name: "Ya da tek seferlik ek dakika al" });
      not("planların altında ikinci yol", await ikincil.isVisible());
      await ikincil.click();
      const grup = page.getByRole("radiogroup", { name: "Ek dakika paketleri" });
      await grup.waitFor();
      const satirlar = await grup.getByRole("radio").allInnerTexts();
      const sira = satirlar.map((t) => t.split("\n")[0].trim());
      not("paketler küçükten büyüğe", sira[0] === "10 dakika" && sira[1] === "30 dakika", JSON.stringify(sira));
      const birim = satirlar.join(" ");
      not("dakika başı fiyat", /dakikası ₺10,00/.test(birim) && /dakikası ₺8,33/.test(birim), birim.replace(/\s+/g, " ").slice(0, 160));
      not("yasal metin süresiz diyor", await page.getByText(/Süresi dolmaz; önce aylık ya da ücretsiz dakikan/).isVisible());
      not("12 ay yazısı yok", !(await page.getByText(/12 ay/).count()));
      await page.locator(".ek-yer").scrollIntoViewIfNeeded();
      await cek(page, "1-deneme-bitti-ek");
      await page.getByRole("button", { name: "10 dakika al" }).click();
      await page.getByText("Dakikaların eklendi.").waitFor({ timeout: 45000 });
      not("satın alınca derse dönülebiliyor", await page.getByRole("button", { name: /Derse dön/ }).isVisible());
      const d1 = await durum(A);
      not("sunucuda 10 dk paket", d1.paket_sn === 600 && d1.kalan_sn === 600, JSON.stringify({ paket: d1.paket_sn, kalan: d1.kalan_sn }));
      await page.evaluate(() => window.scrollTo(0, 0));
      await cek(page, "2-eklendi");
      await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
      not("masada süre ek dakika olarak görünüyor", await page.getByRole("button", { name: /10 dk ek/ }).isVisible());
      await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
      await page.getByRole("dialog").waitFor();
      await bekle(400);
      not("hesapta ek dakika satırı", await page.getByRole("button", { name: /Ek dakika al/ }).isVisible());
      not("hesapta yalnız ek dakika olarak görünüyor", (await page.getByText("Ek dakika", { exact: true }).isVisible()) && (await page.getByText(/Tek seferlik aldığın dakikalar/).isVisible()));
      await cek(page, "3-hesap");
    } catch (e) {
      not("abone olmayan akışı", false, e.message.split("\n")[0]);
      await cek(page, "hata-1").catch(() => {});
    }
    await ctx.close();
  }

  // 2) Abone, aylık süresi bitmiş (Hoca dakikası denemede 0)
  {
    const B = uuid();
    await ayar({ hoca_dk: "0" });
    const rc = rcOku();
    rc[B] = {
      entitlements: { hoca: { expires_date: new Date(Date.now() + 20 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 10 * 86400e3).toISOString(), product_identifier: "atolyem_hoca_aylik" } },
      subscriptions: { atolyem_hoca_aylik: { is_sandbox: true } },
      non_subscriptions: {},
    };
    rcYaz(rc);
    const d0 = await durum(B, true);
    not("abone ve süresi bitmiş", d0.plan === "hoca" && d0.kalan_sn === 0, JSON.stringify({ plan: d0.plan, kalan: d0.kalan_sn }));
    await bekle(3200); // sunucunun aynı cihaza RevenueCat sıklık sınırı (3 sn)
    const { ctx, page } = await sayfaAc(B, true);
    try {
      await page.goto(ADRES);
      await page.locator(".ekran.kesfet").waitFor();
      await sureyiBitir(page);
      await page.getByText("Bu ayki süren doldu.").waitFor();
      const grup = page.getByRole("radiogroup", { name: "Ek dakika paketleri" });
      await grup.waitFor();
      not("abonede ek dakika ana teklif", await page.getByText("Ek dakikayla devam et.").isVisible());
      not("abonede plan teklifi yok", !(await page.getByRole("radiogroup", { name: "Abonelik planları" }).count()));
      await grup.getByRole("radio").nth(1).click();
      await cek(page, "4-abone-suresi-bitti");
      await page.getByRole("button", { name: "30 dakika al" }).click();
      await page.getByText("Dakikaların eklendi.").waitFor({ timeout: 45000 });
      not("abone: satın alınca derse dönülebiliyor", await page.getByRole("button", { name: /Derse dön/ }).isVisible());
      const d1 = await durum(B);
      not("sunucuda 30 dk paket", d1.paket_sn === 1800 && d1.kalan_sn === 1800, JSON.stringify({ paket: d1.paket_sn, kalan: d1.kalan_sn }));
      await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
      await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
      await page.getByRole("dialog").waitFor();
      await page.getByRole("button", { name: /Ek dakika al/ }).click();
      await page.getByText("Ek dakika", { exact: true }).waitFor();
      not("abonelik ekranında ek bakiye", await page.getByText(/\+30 dk/).isVisible());
      not("abonelik ekranında ek dakika bölümü", await page.getByRole("radiogroup", { name: "Ek dakika paketleri" }).isVisible());
      await page.evaluate(() => window.scrollTo(0, 0));
      await cek(page, "5-abonelik-ekrani");
    } catch (e) {
      not("abone akışı", false, e.message.split("\n")[0]);
      await cek(page, "hata-2").catch(() => {});
    }
    await ctx.close();
  }

  // 3) Eski abonenin yenilenmesini sunucu duymamış: uygulama açılışta mağazaya sorar, plan kendiliğinden açılır
  {
    const D = uuid();
    await ayar({ hoca_dk: "45" });
    const rc = rcOku();
    rc[D] = {
      entitlements: { hoca: { expires_date: new Date(Date.now() + 29 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 86400e3).toISOString(), product_identifier: "atolyem_hoca_aylik" } },
      subscriptions: { atolyem_hoca_aylik: { is_sandbox: true } },
      non_subscriptions: {},
    };
    rcYaz(rc);
    const d0 = await durum(D);
    const { ctx, page } = await sayfaAc(D, true, { abone_oldu: true });
    try {
      await page.goto(ADRES);
      await page.locator(".ekran.kesfet").waitFor();
      await page.getByRole("button", { name: /45 dk bu ay/ }).first().waitFor({ timeout: 15000 });
      const d1 = await durum(D);
      not("eski abonenin yenilenmesi açılışta tanınıyor", d0.plan !== "hoca" && d1.plan === "hoca", JSON.stringify({ once: d0.plan, sonra: d1.plan }));
    } catch (e) {
      not("eski abone akışı", false, e.message.split("\n")[0]);
      await cek(page, "hata-4").catch(() => {});
    }
    await ctx.close();
  }

  // 4) Deneme süresi bitmiş cihaz abone olur: satın alma yerel tarafa ulaşır, sunucu planı açar, ders kaldığı adımdan sürer
  {
    const C = uuid();
    await ayar({ hoca_dk: "45" });
    const { ctx, page } = await sayfaAc(C, false, { ilerleme: { "tig-ilk-adim": { adim: 2, tamam: [0, 1], son: Date.now() - 86400e3 } } });
    let dersAdimi = null;
    page.on("websocket", (w) => w.url().includes("/api/canli") && (dersAdimi = new URL(w.url()).searchParams.get("adim")));
    try {
      await page.goto(ADRES);
      await page.locator(".ekran.kesfet").waitFor();
      await sureyiBitir(page);
      await page.getByRole("radiogroup", { name: "Abonelik planları" }).waitFor();
      // Onaylı tasarımda yıllık plan seçili gelir; aylık Hoca'yı seç.
      await page.getByRole("radiogroup", { name: "Abonelik planları" }).getByRole("radio").first().click();
      await page.getByRole("button", { name: "Hoca ile devam et" }).click();
      await page.getByText(/Hoca aboneliğin etkin/).waitFor({ timeout: 45000 });
      const d1 = await durum(C);
      not("abone olunca plan açılıyor", d1.plan === "hoca" && d1.kalan_sn === 45 * 60, JSON.stringify({ plan: d1.plan, kalan: d1.kalan_sn }));
      not("abone olunduğu telefonda not ediliyor", await page.evaluate(() => JSON.parse(localStorage.getItem("atolyem")).abone_oldu === true));
      not("ders sonunda süre hazır, ek dakika teklifi yok", (await page.getByText("Canlı ders süren hazır.").isVisible()) && (await page.getByText(/Kalan ders süresi: 45 dk/).isVisible()) && !(await page.locator(".teklif").count()));
      await cek(page, "6-abone-oldu");
      not("abone olunca derse dönülebiliyor", (await page.getByRole("button", { name: /Derse dön/ }).isVisible()) && !(await page.getByText("Bu ayki süren doldu.").count()));
      await page.getByRole("button", { name: "Derse dön" }).click();
      await page.getByRole("button", { name: /Hocayı çağır/ }).click();
      await page.locator(".kontroller").waitFor({ timeout: 20000 });
      not("derse dönünce hoca bağlanıyor, ders aynı adımdan sürüyor", dersAdimi === "2", `adım ${dersAdimi}`);
    } catch (e) {
      not("abone olma akışı", false, e.message.split("\n")[0]);
      await cek(page, "hata-3").catch(() => {});
    }
    await ctx.close();
  }

  // 5) Yolunda gitmeyen satın almalar. Senaryolar birbirinden bağımsız cihazlarda birlikte koşar.
  {
    await ayar({ hoca_dk: "45" });
    const planlar = (page) => page.getByRole("radiogroup", { name: "Abonelik planları" });
    const teklifeGit = async (page) => {
      await page.goto(ADRES);
      await page.locator(".ekran.kesfet").waitFor();
      await sureyiBitir(page);
      await planlar(page).waitFor();
    };
    const ekAl = async (page) => {
      await page.getByRole("button", { name: "Ya da tek seferlik ek dakika al" }).click();
      await page.getByRole("button", { name: "10 dakika al" }).click();
    };
    const hocaAl = async (page) => {
      await planlar(page).getByRole("radio").first().click();
      await page.getByRole("button", { name: "Hoca ile devam et" }).click();
    };
    const gorundu = (yer, sure = 12000) => yer.first().waitFor({ timeout: sure }).then(() => true, () => false);
    const TAMAMLANAMADI = "Satın alma tamamlanamadı. Biraz sonra tekrar dene.";

    const senaryolar = {
      async "onay bekleyen ödeme"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "20", yazma: true });
        await teklifeGit(page);
        await ekAl(page);
        const ileti = await gorundu(page.getByText(/Ödemen onay bekliyor/), 6000);
        not("onay bekleyen ödemede başarısız denmiyor, beklemesi söyleniyor", ileti && !(await page.getByText(TAMAMLANAMADI).count()));
        await cek(page, "7-onay-bekliyor");
        alimIsle(cihaz, "atolyem_ek_10"); // ödeme sonradan onaylandı, kullanıcı uygulamayı yeniden açtı
        await page.goto(ADRES);
        const geldi = await gorundu(page.getByRole("button", { name: /10 dk ek/ }));
        not("sonradan onaylanan ödeme açılışta kendiliğinden ekleniyor", geldi && (await durum(cihaz)).paket_sn === 600);
      },
      async "sonucu belirsiz ödeme"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "2", yazma: true });
        await teklifeGit(page);
        setTimeout(() => alimIsle(cihaz, "atolyem_ek_10"), 7000); // mağaza hata verdi ama para alındı
        await ekAl(page);
        not("mağaza hata verip parayı aldıysa dakika yine ekleniyor", await gorundu(page.getByText("Dakikaların eklendi."), 20000));
      },
      async "sunucu yanıt vermezken ödeme"(page, cihaz) {
        let kapali = false;
        await page.context().route(/\/api\/durum/, (y) => (kapali ? y.abort() : y.fallback()));
        await teklifeGit(page);
        kapali = true;
        await hocaAl(page);
        await page.getByText("Ödemen alındı, aboneliğin açılıyor…").waitFor({ timeout: 15000 });
        await page.goto(ADRES); // kullanıcı uygulamayı kapatıp yeniden açtı; sunucu hâlâ yanıtsız
        await page.locator(".ekran.kesfet").waitFor();
        kapali = false;
        await page.goto(ADRES);
        not("sunucuya ulaşılamazken alınan abonelik sonraki açılışta görünüyor", await gorundu(page.getByRole("button", { name: /45 dk bu ay/ })));
      },
      async "zaten sahip"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "6", yazma: true, hesapta: "atolyem_hoca_aylik" });
        await teklifeGit(page);
        await hocaAl(page);
        not("mağaza 'zaten abonesin' derse abonelik açılıyor", await gorundu(page.getByText(/Hoca aboneliğin etkin/)));
      },
      async "ikinci abonelik"(page, cihaz, dukkan) {
        dukkan.hesapta = "atolyem_hoca_aylik"; // eski telefonda alınmış
        await teklifeGit(page);
        await hocaAl(page);
        const acildi = await gorundu(page.getByText(/Hoca aboneliğin etkin/));
        not("Android'de abonesi olana ikinci abonelik satılmıyor", acildi && !dukkan.cagri.includes("satin"), dukkan.cagri.join(","));
      },
      async "duyulmamış ek dakika"(page, cihaz) {
        alimIsle(cihaz, "atolyem_ek_10"); // ödenmiş, sunucuya bildirimi gelmemiş
        await teklifeGit(page).catch(() => {});
        const donebilir = await gorundu(page.getByRole("button", { name: /Derse dön/ }), 6000);
        not("ödenmiş ama sunucunun duymadığı ek dakika teklif görününce ekleniyor", donebilir && (await durum(cihaz)).paket_sn === 600);
      },
      async "eski bakiye"(page, cihaz, dukkan) {
        dukkan.yazma = true;
        await teklifeGit(page);
        await page.getByRole("button", { name: "Ya da tek seferlik ek dakika al" }).click();
        alimIsle(cihaz, "atolyem_ek_10"); // önceki alım uygulama açıkken işlendi, ekrandaki bakiye eski
        await durum(cihaz, true);
        const onceki = (await durum(cihaz)).paket_sn;
        setTimeout(() => alimIsle(cihaz, "atolyem_ek_10"), 7000);
        await page.getByRole("button", { name: "10 dakika al" }).click();
        await page.getByText("10 dakika eklendi. İyi çalışmalar!").waitFor({ timeout: 25000 });
        const son = (await durum(cihaz)).paket_sn;
        not("'eklendi' yeni alım gerçekten eklenince deniyor", onceki === 600 && son === 1200, `${onceki} → ${son}`);
      },
      async "uygulamaya dönüş"(page, cihaz) {
        await page.goto(ADRES);
        await page.locator(".ekran.kesfet").waitFor();
        await bekle(1500);
        alimIsle(cihaz, "atolyem_hoca_aylik"); // uygulama arka plandayken abonelik yenilendi, bildirimi sunucuya geldi
        await durum(cihaz, true);
        await page.evaluate(() => {
          const gercek = Date.now;
          Date.now = () => gercek() + 400 * 86400e3; // hem zaman geçti hem telefonun saati yanlış
          document.dispatchEvent(new Event("visibilitychange"));
        });
        not("arka plandan dönünce yenilenen süre görünüyor (telefon saati yanlışken)", await gorundu(page.getByRole("button", { name: /45 dk bu ay/ }), 6000));
      },
      async "silip kurma"(page, cihaz, dukkan) {
        dukkan.hesapta = "atolyem_hoca_aylik"; // yeni kurulum, yeni cihaz kimliği; abonelik mağaza hesabında
        await teklifeGit(page);
        await page.getByRole("button", { name: /Satın alımları geri yükle/ }).first().click();
        not("silip kurunca geri yükleme aboneliği açıyor", await gorundu(page.getByText(/Hoca aboneliğin etkin/)));
      },
    };
    // Önceki alımın sonucu belli değilken: ikinci kez ödetilmez, ödeme yokken "ödemen alındı" denmez.
    const saatIleri = (page, ms) =>
      page.evaluate((ms) => {
        const gercek = Date.now;
        Date.now = () => gercek() + ms;
      }, ms);
    const satis = (dukkan) => dukkan.cagri.filter((c) => c === "satin").length;
    const onDakikaAl = (page) => page.getByRole("button", { name: "10 dakika al" }).click();
    /** Alım bitene dek bekler (düğme yeniden açılır), ekrandaki son iletiyi döner. */
    const sonIleti = async (page, dugme) => {
      await page.getByRole("button", { name: dugme, disabled: false }).waitFor({ timeout: 60000 });
      return (await page.getByRole("status").allInnerTexts()).join(" ").trim();
    };
    const GUN = 86400e3;
    const senaryolar2 = {
      async "onay beklerken ikinci basış"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "20", yazma: true });
        await teklifeGit(page);
        await ekAl(page);
        await page.getByText(/Ödemen onay bekliyor/).waitFor({ timeout: 8000 });
        await onDakikaAl(page);
        await bekle(2500);
        const ileti = await sonIleti(page, "10 dakika al");
        not("onay bekleyen ödeme sürerken aynı düğme mağazayı yeniden açmıyor", satis(dukkan) === 1 && /onay bekliyor/.test(ileti), `${satis(dukkan)} satış, "${ileti}"`);
        await saatIleri(page, GUN); // ödeme reddedildi, mağaza bunu uygulamaya bildirmez
        Object.assign(dukkan, { kod: undefined, yazma: false });
        await onDakikaAl(page);
        not("reddedilen ödemeden sonra yeniden alınabiliyor", (await gorundu(page.getByText("Dakikaların eklendi."), 15000)) && satis(dukkan) === 2 && (await durum(cihaz)).paket_sn === 600);
      },
      async "abonelik onay beklerken"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "20", yazma: true });
        await teklifeGit(page);
        await hocaAl(page);
        await page.getByText(/Ödemen onay bekliyor/).waitFor({ timeout: 8000 });
        await page.goto(ADRES); // uygulamayı kapatıp açtı, başka planı seçti
        await teklifeGit(page);
        await planlar(page).getByRole("radio").nth(1).click();
        await page.getByRole("button", { name: "Usta ile devam et" }).click();
        const ileti = await gorundu(page.getByText(/Ödemen onay bekliyor/), 8000);
        not("onay bekleyen abonelik varken ikinci plan satılmıyor", ileti && satis(dukkan) === 1, `${satis(dukkan)} satış`);
      },
      async "sonucu okunamayan alım"(page, cihaz, dukkan) {
        let kapali = false;
        await page.context().route(/\/api\/durum/, (y) => (kapali ? y.abort() : y.fallback()));
        Object.assign(dukkan, { kod: "2", yazma: true });
        await teklifeGit(page);
        await ekAl(page);
        await page.getByText(/sonucu henüz belli değil/).waitFor({ timeout: 8000 });
        const bir = await sonIleti(page, "10 dakika al");
        await onDakikaAl(page);
        await bekle(1500);
        await sonIleti(page, "10 dakika al");
        not("sonucu belirsiz ödemeden hemen sonra yeniden satılmıyor", satis(dukkan) === 1, `${satis(dukkan)} satış, "${bir}"`);
        dukkan.kod = undefined; // mağaza artık çalışıyor; kaç kez satacağını sayıyoruz
        dukkan.cagri.length = 0;
        await saatIleri(page, GUN);
        kapali = true;
        await onDakikaAl(page);
        await bekle(2500);
        const iki = await sonIleti(page, "10 dakika al");
        const kapaliyken = satis(dukkan);
        kapali = false;
        const rc = rcOku();
        rc[cihaz] = { ...(rc[cihaz] || { entitlements: {}, subscriptions: {}, non_subscriptions: {} }), _yanit: 503 };
        rcYaz(rc);
        await bekle(3200);
        await onDakikaAl(page);
        await bekle(2500);
        await sonIleti(page, "10 dakika al");
        not("önceki alımın sonucu okunamıyorken yeniden satılmıyor (sunucu, RevenueCat)", kapaliyken === 0 && satis(dukkan) === 0 && /henüz belli değil/.test(iki), `${kapaliyken}, ${satis(dukkan)} satış, "${iki}"`);
        const rc2 = rcOku();
        delete rc2[cihaz]._yanit;
        rcYaz(rc2);
        dukkan.yazma = false;
        await bekle(3200);
        await onDakikaAl(page);
        not("önceki alımın işlenmediği okununca yeniden alınabiliyor", (await gorundu(page.getByText("Dakikaların eklendi."), 15000)) && satis(dukkan) === 1);
      },
      async "sunucunun görmediği abonelik"(page, cihaz, dukkan) {
        dukkan.magazada = true;
        await teklifeGit(page);
        await hocaAl(page);
        await page.getByText("Aboneliğin bulundu, açılıyor…").waitFor({ timeout: 8000 });
        const ileti = await sonIleti(page, "Hoca ile devam et");
        not("mağazadaki abonelik açılamazsa ödeme alındı denmiyor", satis(dukkan) === 0 && !!ileti && !/Ödemen alındı/.test(ileti), `"${ileti}"`);
      },
      async "geri yüklenen ama açılamayan abonelik"(page, cihaz, dukkan) {
        dukkan.magazada = true;
        await teklifeGit(page);
        await page.getByRole("button", { name: /Satın alımları geri yükle/ }).first().click();
        await page.getByText("Aboneliğin bulundu, açılıyor…").waitFor({ timeout: 8000 });
        const ileti = await sonIleti(page, /Satın alımları geri yükle/);
        not("geri yüklenen abonelik açılamazsa ödeme alındı denmiyor", !!ileti && !/Ödemen alındı/.test(ileti), `"${ileti}"`);
      },
      async "zaten sahip ama açılamıyor"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "7", yazma: true });
        await teklifeGit(page);
        await hocaAl(page);
        await page.getByText("Aboneliğin bulundu, açılıyor…").waitFor({ timeout: 8000 });
        const ileti = await sonIleti(page, "Hoca ile devam et");
        not("mağaza 'zaten abonesin' deyip abonelik açılmazsa ödeme alındı denmiyor", !!ileti && !/Ödemen alındı/.test(ileti), `"${ileti}"`);
      },
      async "ek dakikada zaten sahip"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "6", yazma: true });
        await teklifeGit(page);
        await ekAl(page);
        const ara = [];
        for (let i = 0; i < 4; i++) {
          await bekle(900);
          ara.push(...(await page.getByRole("status").allInnerTexts()));
        }
        const ileti = await sonIleti(page, "10 dakika al");
        not("ek dakikada mağaza 'zaten aldın' derse ödeme alındı denmiyor", !!ileti && ![...ara, ileti].some((x) => /Ödemen alındı/.test(x)), `"${ileti}"`);
      },
      async "ilk alım beklerken ikinci alım"(page, cihaz, dukkan) {
        Object.assign(dukkan, { kod: "20", yazma: true });
        await teklifeGit(page);
        await ekAl(page);
        await page.getByText(/Ödemen onay bekliyor/).waitFor({ timeout: 8000 });
        await saatIleri(page, GUN);
        Object.assign(dukkan, { kod: undefined, yazma: false });
        await onDakikaAl(page);
        const ikinci = await gorundu(page.getByText("Dakikaların eklendi."), 15000);
        alimIsle(cihaz, "atolyem_ek_10"); // ilk ödeme de onaylandı, bildirimi sunucuya ulaşmadı
        await page.goto(ADRES);
        const geldi = await gorundu(page.getByRole("button", { name: /20 dk ek/ }));
        const iz = await page.evaluate(() => JSON.parse(localStorage.getItem("atolyem")).bekleyen_alim);
        not("ikinci alım eklenince bekleyen ilk alım unutulmuyor", ikinci && geldi && !iz, `${(await durum(cihaz)).paket_sn} sn, iz ${JSON.stringify(iz ?? null)}`);
      },
    };
    // Bu telefonlar daha önce ders yapmış: hiç tanınmayan cihazların RevenueCat sorgusu dakikada sınırlı, hepsi birlikte sorar.
    const hepsi = [senaryolar, senaryolar2].flatMap((x) => Object.entries(x));
    const telefonlar = hepsi.map(uuid);
    const satirlar = telefonlar.map((c) => `('${c}', 1, ${Date.now()})`).join(", ");
    execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--command", `INSERT INTO cihaz (id, ilk, son) VALUES ${satirlar}`], { cwd: `${D}/sunucu`, stdio: "ignore" });
    const birlikte = (liste) => Promise.all(
      liste.map(async ([ad, kos]) => {
        const i = hepsi.findIndex(([x]) => x === ad);
        const cihaz = telefonlar[i];
        const dukkan = ["ikinci abonelik", "sunucunun görmediği abonelik"].includes(ad) ? { platform: "android" } : {};
        const { ctx, page } = await sayfaAc(cihaz, false, {}, dukkan);
        try {
          await kos(page, cihaz, dukkan);
        } catch (e) {
          not(ad, false, e.message.split("\n")[0]);
          await cek(page, `hata-5-${i}`).catch(() => {});
        }
        await ctx.close();
      }),
    );
    await birlikte(hepsi.slice(0, Object.keys(senaryolar).length));
    await birlikte(hepsi.slice(Object.keys(senaryolar).length));
  }
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  rcYaz(eskiRc);
  await ayar({ satis_acik: "0", ucretsiz_sn: "600", hoca_dk: "45", usta_dk: "65", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti · ekranlar: ${CIKTI}`);
