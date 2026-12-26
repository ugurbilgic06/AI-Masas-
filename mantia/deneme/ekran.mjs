// Mantia ekranları (Playwright, vite dev'deki window.__mantia kancasıyla), iPhone 13 boyutunda (390×844, 2x).
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/ekran.mjs [ekranlar=hepsi] [çıktı klasörü]
// ekranlar virgülle: oku, bugun, harita, portre, gokyuzu, defter, uyum, abonelik, teklif, sen, ilk, canli (ya da canli-tarot,
// canli-kahve, canli-el). EKRAN_ADRES başka sürümü,
// EKRAN_GORUNUM=acik gündüz görünümünü çeker (varsayılan koyu).
import { createRequire } from "node:module";
const require = createRequire("/opt/");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }
import { existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const BURASI = dirname(fileURLToPath(import.meta.url));
const ADRES = process.env.EKRAN_ADRES || "http://127.0.0.1:5173/";
// Mağaza görselleri için EKRAN_OLCEK=3 (390×844 → 1170×2532); varsayılan 2.
const OLCEK = Number(process.env.EKRAN_OLCEK) || 2;
// Başka dilde çekim: EKRAN_DIL=de (sözlüğü src/diller altında olan bir dil); varsayılan İngilizce.
const DIL = process.env.EKRAN_DIL || "en";
const YEREL = DIL === "en" ? "en-US" : DIL;
const CIKTI = process.argv[3] || `${process.env.MANTIA_DENEME || "/tmp/mantia-deneme"}/ekran`;
mkdirSync(CIKTI, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: OLCEK, isMobile: true, hasTouch: true, locale: YEREL, timezoneId: "Europe/London" });
const simdi = Date.now();
await ctx.addInitScript(([t, g, dil]) => {
  localStorage.setItem("mantia", JSON.stringify({
    cihaz: `ekran-${t}`, // her çekimde başka: sunucu cihazın yazılı portresini 30 gün saklar
    ayar: { kamera: "environment", kulaklik: false, rehber: "selene", gorunum: g, dil },
    onay: { t, surum: 1 },
    profil: { ad: "Ava", dogumAdi: "Ava Marie Collins", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } },
    kisiler: [{ id: "k1", ad: "Sam", iliski: "partner", dogum: { tarih: "1992-03-02", saat: "21:10", yer: { ad: "New York", ulke: "US", eyalet: "NY", enlem: 40.7128, boylam: -74.006, tz: "America/New_York" } } }],
    defter: [
      { id: "d1", tur: "tarot", zaman: t - 3600e3 * 5, dk: 9, niyet: "Should I take the new job?", ozet: "The Star after the Tower: a hopeful rebuild. Trust the slow, steady path.", kartlar: [{ kart: "tower", ters: false, pozisyon: "past" }, { kart: "star", ters: false, pozisyon: "present" }, { kart: "three-of-cups", ters: true, pozisyon: "future" }] },
      { id: "d2", tur: "not", zaman: t - 86400e3 * 2, ozet: "Dreamt of water again. Third time this month." },
      { id: "d3", tur: "kahve", zaman: t - 86400e3 * 12, dk: 7, ozet: "A bird near the rim: news is coming soon.", semboller: [{ ad: "Bird", anlam: "news, a message" }, { ad: "Ring", anlam: "a promise or commitment" }] },
    ],
  }));
}, [simdi, process.env.EKRAN_GORUNUM || "koyu", DIL]);
const s = await ctx.newPage();
s.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
s.on("console", (m) => { if (m.type() === "error") console.log("KONSOL:", m.text().slice(0, 200)); });
await s.goto(ADRES);
await s.waitForTimeout(1500);
const git = async (e, ek = "") => { await s.evaluate(([e, ek]) => { const m = window.__mantia; if (ek) eval(ek); m.git(e); }, [e, ek]); await s.waitForTimeout(900); };
const cek = async (ad, tam = true) => { await s.screenshot({ path: `${CIKTI}/${ad}.png`, fullPage: tam }); console.log("ok", ad); };
const hedef = process.argv[2] || "hepsi";
const listede = (x) => hedef === "hepsi" || hedef.split(",").includes(x);
if (listede("oku")) {
  await git("oku");
  await cek("oku");
  await s.locator(".oku .surdur").click();
  await s.waitForSelector(".hazirlik .acilim img.ters");
  await s.waitForFunction(() => Array.from(document.querySelectorAll(".acilim img")).every((i) => i.complete && i.naturalWidth));
  await cek("oku-devam-hazirlik");
  await s.locator(".hazirlik .geri").click();
  await s.locator(".oku .tumu").click();
  await s.waitForSelector("dialog[open] .turler");
  await s.waitForTimeout(400);
  await cek("oku-tumu");
  await s.locator("dialog header button").click();
  await s.waitForSelector("dialog[open]", { state: "detached" });
}
if (listede("bugun")) { await git("bugun"); await s.waitForTimeout(800); await cek("bugun"); }
if (listede("harita")) {
  await git("harita"); await cek("harita-bati");
  for (const [i, ad] of [[1, "vedik"], [2, "cin"], [3, "diger"]]) { await s.locator('[role="tab"]').nth(i).click(); await s.waitForTimeout(400); await cek("harita-" + ad); }
}
// Yazılı harita portresi (Harita sekmesi): sahte model gerçek modelin bu profile yazdığı portreyi verir (/ayar?gercek=1).
if (listede("portre")) {
  await fetch("http://127.0.0.1:8790/ayar?gercek=1").catch(() => {});
  try {
    await git("harita");
    await s.locator('[role="tab"]').first().click(); // önceki çekim başka sekmede bırakmış olabilir
    await s.getByRole("button", { name: /portrait/i }).first().click();
    await s.locator(".portre h3, .portre .acilis").first().waitFor({ timeout: 30000 });
    await s.waitForTimeout(900);
    await s.evaluate(() => document.querySelector(".portre")?.scrollIntoView({ block: "start" }));
    await s.waitForTimeout(500);
    await cek("portre", false);
  } finally {
    await fetch("http://127.0.0.1:8790/ayar?gercek=0").catch(() => {});
  }
}
if (listede("gokyuzu")) { await git("gokyuzu"); await s.waitForTimeout(1500); await cek("gokyuzu"); }
if (listede("defter")) { await git("defter"); await cek("defter"); await git("kayit", "m.ui.kayitId='d1'"); await cek("kayit"); }
if (listede("uyum")) { await git("uyum", "m.ui.kisiId=null"); await cek("uyum-liste"); await git("uyum", "m.ui.kisiId='k1'"); await cek("uyum-detay"); await git("kisi", "m.ui.kisiId='k1'"); await cek("kisi"); }
if (listede("abonelik")) { await git("abonelik"); await cek("abonelik"); }
// Satış açıkken ödeme ekranı: yerel sunucuda satış geçici olarak açılır, mağaza (RevenueCat) sahte fiyatlarla taklit edilir.
// İlk görünüm ve plan seçimi kaydırılmış hâliyle iki kare; satın alma düğmesinin ilk görünümdeki yeri yazılır.
if (listede("teklif")) {
  const SUNUCU = process.env.EKRAN_SUNUCU || "http://127.0.0.1:8787";
  const ayarla = (a) => fetch(`${SUNUCU}/yonetim/ayar?kod=${encodeURIComponent(process.env.EKRAN_KOD || "yerel-test-kodu-1234")}`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
  await ayarla({ satis_acik: "1", rc_ios: "appl_yerel_sahte" });
  try {
    const s4 = await ctx.newPage();
    s4.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
    await s4.addInitScript(() => {
      const paket = (id, tur, fiyat, ay) => ({ identifier: id, packageType: tur, product: { identifier: id, priceString: fiyat, pricePerMonthString: ay, subscriptionPeriod: tur === "ANNUAL" ? "P1Y" : "P1M" } });
      const liste = [paket("mantia_plus_aylik", "MONTHLY", "$6.99"), paket("mantia_plus_yillik", "ANNUAL", "$44.99", "$3.75"), paket("mantia_pro_aylik", "MONTHLY", "$14.99"), paket("mantia_pro_yillik", "ANNUAL", "$89.99", "$7.50")];
      const Purchases = {
        configure: async () => {},
        getOfferings: async () => ({ current: { availablePackages: liste }, all: { dakika: { availablePackages: [paket("mantia_dk_15", "CUSTOM", "$3.99"), paket("mantia_dk_45", "CUSTOM", "$9.99")] } } }),
        purchasePackage: async () => { throw { userCancelled: true }; },
        restorePurchases: async () => ({}),
        getCustomerInfo: async () => ({}),
      };
      window.Capacitor = { getPlatform: () => "ios", Plugins: { Purchases } };
    });
    await s4.goto(ADRES);
    await s4.waitForTimeout(1500);
    await s4.evaluate(() => window.__mantia.git("abonelik"));
    await s4.waitForTimeout(1500);
    const yer = await s4.evaluate(() => {
      const d = document.querySelector(".satin-al"), f = document.querySelector(".planlar");
      return { dugme: d ? Math.round(d.getBoundingClientRect().top) : null, planlar: f ? Math.round(f.getBoundingClientRect().top) : null, yukseklik: innerHeight };
    });
    console.log("teklif yeri", JSON.stringify(yer));
    await s4.screenshot({ path: `${CIKTI}/teklif-1.png` });
    // 2: yıllık dönem seçili (aynı kademe seçili kalır), 3: alttaki yenileme ve iptal yazısına kadar kaydırılmış.
    await s4.locator(".donem label", { hasText: "Yearly" }).click();
    await s4.waitForTimeout(300);
    await s4.screenshot({ path: `${CIKTI}/teklif-2.png` });
    await s4.evaluate(() => document.querySelector(".satin-al")?.parentElement?.lastElementChild?.scrollIntoView({ block: "end" }));
    await s4.waitForTimeout(400);
    await s4.screenshot({ path: `${CIKTI}/teklif-3.png` });
    // 4: dakika paketi paneli (tek seferlik alım; mağaza inceleme görseli).
    await s4.evaluate(() => { window.__mantia.ui.panel = "dakika"; });
    await s4.waitForTimeout(1200);
    await s4.screenshot({ path: `${CIKTI}/teklif-dakika.png` });
    console.log("ok teklif-1, teklif-2, teklif-3, teklif-dakika");
    await s4.close();
  } finally {
    await ayarla({ satis_acik: "0" });
  }
}
if (listede("sen")) { await git("sen"); await cek("sen"); }

// İlk açılış: onay ve profil kurulumu (boş kayıt).
if (listede("ilk")) {
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: OLCEK, isMobile: true, hasTouch: true, locale: YEREL, timezoneId: "Europe/London" });
  const s2 = await c2.newPage();
  await s2.goto(ADRES); await s2.waitForTimeout(1500);
  await s2.screenshot({ path: `${CIKTI}/onay.png` }); console.log("ok onay");
  await s2.evaluate(() => { const m = window.__mantia; m.kayit.onay = { t: Date.now(), surum: 1 }; m.git("kurulum"); });
  await s2.waitForTimeout(900);
  await s2.screenshot({ path: `${CIKTI}/kurulum.png` }); console.log("ok kurulum");
  await c2.close();
}
await b.close();

// Canlı okumalar: tarot, kahve ve el falı. Kamera akışında girdi/ altındaki yapay zekâ üretimi fotoğraflar vardır; sahte model
// /ayar?gercek=1 ile gerçek modelin bu fotoğraflara ve kartlara yazdığı İngilizce okumayı verir (girdi/okumalar.en.json).
// Her okumadan hazırlık sayfası, rehber bir bölümü anlatırken (bolum) ve okuma sonu çekilir. El falı yerel sunucunun varsayılan
// konumunda (Teksas) kapalıdır: çekim boyunca açılır, sonunda geri kapatılır.
// Tarotta beşinci bölüm bütün kartların birlikte anlatıldığı bölümdür: üç kart da açık ve parlaktır.
const CANLI = {
  tarot: { bolum: 5, niyet: "Should I take the new job?", ek: { acilim: "uclu", cekilen: [{ kart: "tower", ters: false, pozisyon: "past" }, { kart: "star", ters: false, pozisyon: "present" }, { kart: "two-of-cups", ters: false, pozisyon: "future" }] } },
  kahve: { bolum: 2, kamera: "fincan", niyet: "Is it time to move to another city?", ek: { fincanHazir: true } },
  el: { bolum: 3, kamera: "avuc", niyet: "", ek: {} }, // ilk bölüm başparmak, ikincisi akıl çizgisi: fotoğrafta yeri aydınlanır
};
if (listede("canli") || Object.keys(CANLI).some((x) => listede(`canli-${x}`))) {
  const D = process.env.MANTIA_DENEME || "/tmp/mantia-deneme";
  const SUNUCU = process.env.EKRAN_SUNUCU || "http://127.0.0.1:8787";
  const MODEL = "http://127.0.0.1:8790";
  const sinir = (a) => fetch(`${SUNUCU}/yonetim/ayar?kod=${encodeURIComponent(process.env.EKRAN_KOD || "yerel-test-kodu-1234")}`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
  // Chromium'un sahte kamerası: fotoğraf 1080×1440 karelere çevrilir.
  const kamera = (ad) => {
    const y = join(D, `${ad}.y4m`);
    if (!existsSync(y)) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-loop", "1", "-i", join(BURASI, "girdi", `${ad}.jpg`), "-vf", "scale=1080:1440:force_original_aspect_ratio=increase,crop=1080:1440,format=yuv420p", "-frames:v", "5", "-r", "5", y]);
    return y;
  };
  await sinir({ el_kapali: "-", ip_gunluk_sn: "90000" }); // aynı gün çok çekim yapılınca ağ sınırı dolmasın
  await fetch(`${MODEL}/ayar?bekle=0&gercek=1&bakis_ms=1500`);
  try {
    for (const [tur, o] of Object.entries(CANLI)) {
      if (!listede("canli") && !listede(`canli-${tur}`)) continue;
      const b3 = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${o.kamera ? kamera(o.kamera) : join(D, "kamera.y4m")}`, "--autoplay-policy=no-user-gesture-required"] });
      try {
        const c3 = await b3.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: OLCEK, isMobile: true, hasTouch: true, locale: YEREL, timezoneId: "Europe/London", permissions: ["camera", "microphone"] });
        await c3.addInitScript(([t, dil, g, tur]) => localStorage.setItem("mantia", JSON.stringify({ cihaz: `ekran-${tur}-${t}`, elOnay: t, ayar: { kamera: "environment", kulaklik: false, rehber: "selene", dil, gorunum: g }, onay: { t, surum: 1 }, profil: { ad: "Ava", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } } })), [Date.now(), DIL, process.env.EKRAN_GORUNUM || "koyu", tur]);
        const s3 = await c3.newPage();
        s3.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
        const cek3 = async (ad, tam = false) => { await s3.screenshot({ path: `${CIKTI}/${ad}.png`, fullPage: tam }); console.log("ok", ad); };
        await s3.goto(ADRES);
        await s3.waitForFunction(() => window.__mantia, null, { timeout: 30000 });
        await s3.waitForTimeout(1500);
        await s3.evaluate((tur) => window.__mantia.hazirlikAc(tur), tur);
        await s3.waitForTimeout(1200);
        await cek3(`hazirlik-${tur}`);
        await s3.evaluate((o) => { const m = window.__mantia; m.okumaBaslat(m.ui.tur, { niyet: o.niyet, ...o.ek }); }, o);
        await s3.locator(".ana-dugme:not(:disabled)").waitFor({ timeout: 20000 });
        await s3.waitForTimeout(1200);
        await cek3(`masa-${tur}`);
        await s3.evaluate(() => window.__mantia.okuma.etkin.mikrofonDegistir());
        await s3.locator(".ana-dugme").click();
        // İlk bakış da bir bölümdür: "bolum: 2" açılıştan sonraki ilk bölümdür. Altyazının tamamı görünsün diye konuşmanın sonuna yakın çekilir.
        await s3.waitForFunction((n) => window.__mantia.okuma.etkin?.bolumler.length >= n, o.bolum, { timeout: 60000, polling: 50 });
        await s3.waitForTimeout(1450);
        await cek3(`canli-${tur}`);
        await s3.waitForFunction(() => window.__mantia.okuma.etkin?.ozet, null, { timeout: 60000 }).catch(() => console.log("özet gelmedi:", tur));
        await s3.waitForTimeout(2500);
        await s3.evaluate(() => window.__mantia.okuma.etkin?.bitir(null, "kullanici"));
        await s3.waitForTimeout(2000);
        await cek3(`son-${tur}`, true);
      } finally {
        await b3.close();
      }
    }
  } finally {
    await fetch(`${MODEL}/ayar?bekle=1&gercek=0&bakis_ms=0`).catch(() => {});
    await sinir({ el_kapali: "US-IL,US-TX,US-WA", ip_gunluk_sn: "900" });
  }
}
