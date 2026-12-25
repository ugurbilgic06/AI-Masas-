// Ek dakika arayüzü denemesi (1.1, yerel düzen): süre bitince ek dakika teklifi, satın alma, bakiye ve derse dönüş.
// Abone olmayan: planların altında "Ya da tek seferlik ek dakika al". Abone: aylık süresi bitince ek dakika ana teklif.
// Üçüncü bölüm: deneme süresi biten cihaz Hoca aboneliğini alır, plan açılır.
// Satın alma mağaza eklentisi taklidiyle yapılır; taklit, sahte RevenueCat'in okuduğu dosyaya alımı yazar, sunucu da
// yoklamada bunu paket bakiyesine ya da plana çevirir (gerçek sunucu 0.9.0 akışı).
// Taklit iPhone köprüsü gibi davranır: çağrının verisi kopyalanamıyorsa (Svelte'in $state ile sardığı nesne) yerel tarafa
// ulaşmaz ve hiç yanıtlanmaz. 2.0.0 ve 2.0.1 (9) yapılarında satın alma bu yüzden başlamıyordu.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/ek.mjs [çıktı klasörü]
// Denemede satış açık, ücretsiz süre ve Hoca dakikası 0 olur ki ders hemen "süre bitti"ye düşsün; sonda varsayılana döner.
import { createRequire } from "node:module";
import fs from "node:fs";
import { randomBytes } from "node:crypto";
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
const durum = async (cihaz, yokla = false) => (await fetch(`${S}/api/durum?cihaz=${cihaz}${yokla ? "&yokla=1" : ""}`)).json();
const rcOku = () => JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
const rcYaz = (veri) => fs.writeFileSync(RC, JSON.stringify(veri));
const uuid = () => {
  const h = randomBytes(16).toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`],
});

// Mağaza uygulaması taklidi: iOS, RevenueCat eklentisi (planlar + ek_dakika teklifi), satın alma sahte RevenueCat'e yazılır.
async function sayfaAc(cihaz, abone, ekKayit = {}) {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  await ctx.exposeFunction("__satinAl", (urun) => {
    const rc = rcOku();
    const m = rc[cihaz] || { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
    if (urun.startsWith("atolyem_ek_")) {
      m.non_subscriptions = m.non_subscriptions || {};
      (m.non_subscriptions[urun] = m.non_subscriptions[urun] || []).push({ id: "rc_ui_" + randomBytes(6).toString("hex"), purchase_date: new Date().toISOString(), is_sandbox: true, store: "app_store" });
    } else {
      m.entitlements[urun.includes("usta") ? "usta" : "hoca"] = { expires_date: new Date(Date.now() + 30 * 86400e3).toISOString(), purchase_date: new Date().toISOString(), product_identifier: urun };
      m.subscriptions[urun] = { is_sandbox: true };
    }
    rc[cihaz] = m;
    rcYaz(rc);
    return true;
  });
  await ctx.addInitScript(
    ({ cihaz, abone, ekKayit }) => {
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
        getPlatform: () => "ios",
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
              await window.__satinAl(aPackage.product.identifier);
              return {};
            }),
            restorePurchases: kopru(async () => ({ customerInfo: { entitlements: { active: abone ? { hoca: {} } : {} } } })),
            getCustomerInfo: kopru(async () => ({ customerInfo: { entitlements: { active: abone ? { hoca: {} } : {} } } })),
          },
        },
      };
    },
    { cihaz, abone, ekKayit },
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
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "0", paket_gun: "0", hoca_dk: "45", usta_dk: "65", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });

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
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  rcYaz(eskiRc);
  await ayar({ satis_acik: "0", ucretsiz_sn: "600", hoca_dk: "45", usta_dk: "65", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti · ekranlar: ${CIKTI}`);
