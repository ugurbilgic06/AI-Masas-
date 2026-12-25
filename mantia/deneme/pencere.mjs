// Alışılmış telefon boyunun dışındaki pencereler (yerel düzen; önce mantia/deneme/baslat.sh): katlanan iPhone Duo'nun beş
// duruşu, iPhone uygulamasının iPad'deki penceresi, Android tablet ve küçük telefon. Sistemin kapladığı kenarlar
// tarayıcıya güvenli alan payı olarak verilir. Duo kapalıyken kamera, saat ve pil sağdaki 84 pt'lik şerittedir ve uygulama
// o şeridin altına da çizilir (iOS 27.1 SDK'sı): orada kalan düğmeye basılamaz.
// Denetlenen: bütün ekranlarda, panellerde, bildirimde ve canlı okumada düğme ve yazılar o kenarların dışında, sayfa yana
// kaymıyor. Boylar: developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo.
// Çalıştırma: node mantia/deneme/pencere.mjs [pencere adı] (ekran görüntüleri: /tmp/mantia-deneme/pencere)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire("/opt/");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }

const ADRES = process.env.EKRAN_ADRES || "http://127.0.0.1:5173/";
const YEREL = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const D = process.env.MANTIA_DENEME || "/tmp/mantia-deneme"; // baslat.sh ile aynı klasör
const CIKTI = `${D}/pencere`;
mkdirSync(CIKTI, { recursive: true });

// ad, dil, en, boy, paylar [üst, sağ, alt, sol]
const PENCERELER = [
  ["duo-kapali", "tr", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "de", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "he", 466, 678, [0, 84, 34, 0]],
  ["duo-acik-yatay", "en", 951, 669, [0, 84, 20, 0]],
  ["duo-acik-dikey", "de", 669, 951, [82, 0, 34, 0]],
  ["duo-bolunmus-sol", "fr", 475, 669, [0, 0, 20, 84]],
  ["duo-bolunmus-sag", "es", 475, 669, [0, 84, 20, 0]],
  ["ipad-pencere", "de", 375, 667, [28, 0, 0, 0]],
  ["ipad-mini", "fr", 378, 1158, [32, 0, 76, 0]],
  ["ipad-air", "tr", 410, 1180, [32, 0, 76, 0]],
  ["ipad-yatay", "de", 410, 820, [32, 0, 140, 0]],
  ["kucuk-telefon", "de", 320, 568, [20, 0, 0, 0]],
  ["tablet-yatay", "tr", 1280, 800, [0, 0, 0, 0]],
].filter((x) => !process.argv[2] || x[0] === process.argv[2]);

let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"} · ${ad}${ayrinti ? ` · ${ayrinti}` : ""}`); };
const ayar = (alanlar) => fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });

/** Sistemin kapladığı kenarda ya da pencerenin dışında kalan düğme ve yazılar (sayfada çalışır). */
function ortulenler([en, boy, [ust, sag, alt, sol]]) {
  const kotu = [];
  const yatayKayan = (e) => {
    for (let y = e.parentElement; y; y = y.parentElement) if (y.scrollWidth > y.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(y).overflowX)) return true;
    return false;
  };
  const panel = document.querySelector("dialog[open]");
  for (const e of (panel || document).querySelectorAll("button, a[href], input, textarea, select, h1, h2, h3, p, b, strong, small, table, figure svg, .cizim svg")) {
    const k = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    if (!k.width || !k.height || s.visibility === "hidden" || s.opacity === "0" || yatayKayan(e)) continue;
    // Görünmeyen, yalnız dokunma ya da okuyucu için duran kutular (1 pt) sayılmaz.
    if (k.width < 3 || k.height < 3) continue;
    const ad = (e.getAttribute("aria-label") || e.innerText || e.tagName).replace(/\s+/g, " ").trim().slice(0, 30);
    if (k.right > en - sag + 1) kotu.push(`sağda ${Math.round(k.right - en + sag)} pt: ${ad}`);
    if (k.left < sol - 1) kotu.push(`solda ${Math.round(sol - k.left)} pt: ${ad}`);
    // Yerinde duran çubuklar: üstte saatin, altta ana ekran çizgisinin payı.
    if (e.closest(".alt-menu, .alt-alan, .alt-eylem, .kumanda") && k.bottom > boy - alt + 1) kotu.push(`altta ${Math.round(k.bottom - boy + alt)} pt: ${ad}`);
    if (e.closest(".kamera-ust, dialog header") && k.top < ust - 1) kotu.push(`üstte ${Math.round(ust - k.top)} pt: ${ad}`);
  }
  // Sayfanın başındayken geri düğmesi saatin altında.
  const bas = document.querySelector(".ekran .ust-cubuk button");
  if (bas && !panel && document.querySelector(".ekran").scrollTop < 1 && bas.getBoundingClientRect().top < ust - 1) kotu.push("geri düğmesi saatin altında");
  const ekran = document.querySelector(".ekran");
  const tasma = Math.max(document.documentElement.scrollWidth - en, ekran ? ekran.scrollWidth - ekran.clientWidth : 0);
  if (tasma > 1) kotu.push(`sayfa yana ${tasma} pt kayıyor`);
  return [...new Set(kotu)];
}

/** Baştan sona görünen şehir sonuçları (sayfada çalışır). */
const gorunenSehir = () =>
  [...document.querySelectorAll(".sonuclar button")].filter((e) => {
    const k = e.getBoundingClientRect();
    return [k.top + 3, k.bottom - 3].every((y) => e.contains(document.elementFromPoint(k.left + k.width / 2, y)));
  }).length;

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"] });

async function pencere([ad, dil, en, boy, paylar]) {
  const [ust, sag, alt, sol] = paylar;
  const bulunan = [];
  const hatalar = [];
  let ekranSayisi = 0;
  const ac = async (depo) => {
    const ctx = await tarayici.newContext({ viewport: { width: en, height: boy }, isMobile: true, hasTouch: true, locale: dil === "en" ? "en-US" : dil, timezoneId: "Europe/London", colorScheme: "light", permissions: ["microphone", "camera"] });
    await ctx.addInitScript((k) => localStorage.getItem("mantia") || localStorage.setItem("mantia", k), JSON.stringify(depo));
    const s = await ctx.newPage();
    s.on("pageerror", (e) => hatalar.push(String(e)));
    const cdp = await ctx.newCDPSession(s);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: ust, topMax: ust, right: sag, rightMax: sag, bottom: alt, bottomMax: alt, left: sol, leftMax: sol } });
    await s.goto(ADRES);
    await s.waitForFunction((d) => window.__mantia?.ui.yuklendi && document.documentElement.lang.startsWith(d), dil, { timeout: 30000 });
    await s.waitForTimeout(500);
    const bak = async (ekran) => {
      ekranSayisi++;
      // Giriş hareketi (alttan gelen şerit) sürerken ölçülmez: biten hareketlerin son yeri denetlenir.
      await s.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {}))));
      await s.screenshot({ path: `${CIKTI}/${ad}-${dil}-${ekran}.jpg`, type: "jpeg", quality: 82 });
      for (const k of await s.evaluate(ortulenler, [en, boy, paylar])) bulunan.push(`${ekran}: ${k}`);
    };
    return { ctx, s, bak };
  };
  const t = Date.now();
  const temel = { cihaz: `pencere-${ad}-${dil}-${t}`, elOnay: t, ayar: { kamera: "environment", kulaklik: false, rehber: "selene", dil, gorunum: "acik" } };
  const profil = { ad: "Ava", dogumAdi: "Ava Marie Collins", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } };

  // İlk açılış: karşılama, dil paneli, onay, doğum bilgisi, ilk harita.
  const ilk = await ac(temel);
  await ilk.bak("01-karsilama");
  await ilk.s.click(".dil-dugme");
  await ilk.s.waitForSelector("dialog[open]");
  await ilk.s.waitForTimeout(400);
  await ilk.bak("02-dil-paneli");
  await ilk.s.evaluate(() => (window.__mantia.ui.panel = null));
  await ilk.s.waitForSelector("dialog[open]", { state: "detached" });
  await ilk.s.click(".giris .alt-alan .dugme");
  await ilk.s.waitForSelector(".riza");
  await ilk.bak("03-onay");
  for (const k of await ilk.s.locator(".riza .kare").all()) await k.click();
  await ilk.s.click(".izin .alt-alan .dugme");
  await ilk.s.waitForSelector("#kurulum-ad");
  await ilk.s.waitForTimeout(300);
  await ilk.bak("04-dogum-bilgisi");
  await ilk.s.locator("input[type=date]").fill("1994-08-21");
  await ilk.s.locator("input[type=time]").fill("07:45");
  // Klavye pencereyi kısaltır; sonuçlar kalan yerde görünmeli.
  await ilk.s.locator(".form-ekrani input[type=search]").focus();
  await ilk.s.setViewportSize({ width: en, height: Math.round(boy - Math.min(boy * 0.45, 340)) });
  await ilk.s.locator(".form-ekrani input[type=search]").fill("London");
  await ilk.s.waitForSelector(".sonuclar button");
  await ilk.s.waitForTimeout(300);
  await ilk.s.screenshot({ path: `${CIKTI}/${ad}-${dil}-04-klavye.jpg`, type: "jpeg", quality: 82 });
  const gorunen = await ilk.s.evaluate(gorunenSehir);
  if (gorunen < 2) bulunan.push(`04-klavye: klavye açıkken ${gorunen} şehir sonucu görünüyor`);
  await ilk.s.setViewportSize({ width: en, height: boy });
  await ilk.s.locator(".sonuclar button").first().click();
  await ilk.s.click(".form-ekrani .alt-alan .dugme:not(:disabled)");
  await ilk.s.waitForSelector(".acilis .uclu");
  await ilk.s.waitForTimeout(900);
  await ilk.bak("05-ilk-harita");
  await ilk.ctx.close();

  const { ctx, s, bak } = await ac({
    ...temel, onay: { t, surum: 1 }, profil,
    kisiler: [{ id: "k1", ad: "Sam", iliski: "partner", dogum: { tarih: "1992-03-02", saat: "21:10", yer: { ad: "New York", ulke: "US", eyalet: "NY", enlem: 40.7128, boylam: -74.006, tz: "America/New_York" } } }],
    defter: [
      { id: "d1", tur: "tarot", zaman: t - 3600e3 * 5, dk: 9, niyet: "Should I take the new job?", ozet: "The Star after the Tower: a hopeful rebuild. Trust the slow, steady path.", kartlar: [{ kart: "tower", ters: false }, { kart: "star", ters: false }, { kart: "sun", ters: true }] },
      { id: "d2", tur: "not", zaman: t - 86400e3 * 2, ozet: "Dreamt of water again. Third time this month." },
    ],
  });
  const git = async (ekran, ek, ad2) => {
    await s.evaluate(([e, ek]) => { const m = window.__mantia; Object.assign(m.ui, ek || {}); m.git(e); }, [ekran, ek]);
    await s.waitForTimeout(600);
    await bak(ad2);
  };
  await git("oku", null, "06-oku");
  await git("bugun", null, "07-bugun");
  await git("harita", null, "08-harita");
  await git("defter", null, "09-defter");
  await git("sen", null, "10-sen");
  await git("kayit", { kayitId: "d1" }, "11-kayit");
  await git("uyum", { kisiId: null }, "12-uyum");
  await git("uyum", { kisiId: "k1" }, "13-uyum-kisi");
  await git("kisi", { kisiId: "k1" }, "14-kisi");
  await git("gokyuzu", null, "15-gokyuzu");
  await git("abonelik", null, "16-abonelik");
  for (const [panel, no] of [["rehberSec", "17"], ["dakika", "18"], ["bildir", "19"]]) {
    await s.evaluate((p) => { const m = window.__mantia; m.git("sen"); m.ui.panel = p; }, panel);
    await s.waitForSelector("dialog[open]", { timeout: 5000 });
    await s.waitForTimeout(400);
    await bak(`${no}-panel-${panel}`);
    await s.evaluate(() => (window.__mantia.ui.panel = null));
    await s.waitForSelector("dialog[open]", { state: "detached" });
  }
  await s.evaluate(() => (window.__mantia.ui.bildirim = "Deneme bildirimi: uzun bir cümle iki satıra bölünse de kenardaki şeridin altına girmemeli."));
  await s.waitForTimeout(300);
  await bak("20-bildirim");
  await s.evaluate(() => (window.__mantia.ui.bildirim = ""));
  await s.waitForSelector(".bildirim", { state: "detached" });
  // Mağazanın yaş sinyali: 18 altı ve doğrulama ekranı.
  for (const [yas, no] of [["kucuk", "29"], ["dogrulama", "30"]]) {
    await s.evaluate((y) => (window.__mantia.ui.yas = y), yas);
    await s.waitForSelector(".kapali h1");
    await bak(`${no}-yas-${yas}`);
  }
  await s.evaluate(() => (window.__mantia.ui.yas = "serbest"));

  // Canlı okuma (sahte rehber): kartlı (kamerasız) ve kameralı ekran; kapatma düğmesi sağ üst köşededir.
  for (const [tur, no] of [["tarot", 21], ["kahve", 25]]) {
    await s.evaluate((x) => window.__mantia.hazirlikAc(x), tur);
    await s.waitForTimeout(600);
    await bak(`${no}-${tur}-hazirlik`);
    await s.evaluate(([tur, ek]) => { const m = window.__mantia; m.okumaBaslat(m.ui.tur, { niyet: "", ...ek }); }, [tur, tur === "tarot" ? { cekilen: [{ kart: "wheel-of-fortune", ters: false }, { kart: "star", ters: false }, { kart: "ace-of-cups", ters: true }] } : {}]);
    await s.locator(".ana-dugme:not(:disabled)").waitFor({ timeout: 20000 });
    await s.waitForTimeout(700);
    await bak(`${no + 1}-${tur}-masa`);
    await s.locator(".ana-dugme").click();
    await s.waitForFunction(() => window.__mantia.okuma.etkin?.hal === "canli", null, { timeout: 20000 });
    await s.waitForSelector(".altyazi", { timeout: 20000 }).catch(() => {});
    await s.waitForTimeout(700);
    await bak(`${no + 2}-${tur}-canli`);
    await s.evaluate(() => window.__mantia.okuma.etkin?.bitir(null, "kullanici"));
    await s.waitForFunction(() => window.__mantia.ui.ekran !== "okuma", null, { timeout: 15000 });
    await s.waitForTimeout(700);
    await bak(`${no + 3}-${tur}-son`);
  }
  await ctx.close();
  sonuc(`${ad} ${en}×${boy} (${dil}): ${ekranSayisi} ekran`, !bulunan.length && !hatalar.length, [...bulunan.slice(0, 14), ...hatalar.slice(0, 2)].join(" | "));
}

// Aynı ağdan çok sayıda deneme okuması: ağ başına günlük sınır deneme boyunca yükselir.
await ayar({ ip_gunluk_sn: "90000" });
const sira = [...PENCERELER];
await Promise.all(Array.from({ length: 3 }, async () => {
  while (sira.length) {
    const p = sira.shift();
    await pencere(p).catch((e) => sonuc(`${p[0]} (${p[1]})`, false, String(e).split("\n")[0].slice(0, 220)));
  }
}));
await tarayici.close();
await ayar({ ip_gunluk_sn: "900" }); // sunucu/worker.js AYAR_VARSAYILAN ile aynı
console.log(`\n${gecen} geçti, ${kalan} kaldı`);
process.exit(kalan ? 1 : 0);
