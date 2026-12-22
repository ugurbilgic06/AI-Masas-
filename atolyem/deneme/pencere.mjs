// Yerel deneme: alışılmış telefon boyunun dışındaki pencereler. Katlanan iPhone Duo'nun beş duruşu, iPhone uygulamasının
// iPad'deki penceresi, Android tablet ve küçük telefon; sistemin kapladığı kenarlar tarayıcıya güvenli alan payı olarak
// verilir. Duo kapalıyken kamera, saat ve pil sağdaki 84 pt'lik şerittedir ve uygulama o şeridin altına da çizilir
// (iOS 27.1 SDK'sı): orada kalan düğmeye basılamaz.
// Denetlenen: bütün ekranlarda, panellerde, bildirimde ve canlı derste düğme ve yazılar o kenarların dışında; kaydırılan yazı
// saatin altından geçmiyor; sayfa yana kaymıyor, sekme adları kesilmiyor. Boylar: developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/pencere.mjs [pencere adı]
// Ekranlar: $ATOLYEM_DENEME/pencere (ya da CIKTI).
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.env.CIKTI || `${D}/pencere`;
mkdirSync(CIKTI, { recursive: true });

// ad, dil, en, boy, paylar [üst, sağ, alt, sol]
const PENCERELER = [
  ["duo-kapali", "tr", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "en", 466, 678, [0, 84, 34, 0]],
  ["duo-acik-yatay", "tr", 951, 669, [0, 84, 20, 0]],
  ["duo-acik-dikey", "en", 669, 951, [82, 0, 34, 0]],
  ["duo-bolunmus-sol", "tr", 475, 669, [0, 0, 20, 84]],
  ["duo-bolunmus-sag", "en", 475, 669, [0, 84, 20, 0]],
  ["ipad-26", "tr", 375, 667, [28, 0, 0, 0]],
  ["ipad-mini", "en", 378, 1158, [32, 0, 76, 0]],
  ["ipad-air", "tr", 410, 1180, [32, 0, 76, 0]],
  ["ipad-yatay", "tr", 410, 820, [32, 0, 140, 0]],
  ["ipad-yatay", "en", 410, 820, [32, 0, 140, 0]],
  ["kucuk-telefon", "tr", 320, 568, [20, 0, 0, 0]],
  ["kucuk-telefon", "en", 320, 568, [20, 0, 0, 0]],
  ["tablet-dikey", "tr", 800, 1280, [24, 0, 16, 0]],
  ["tablet-yatay", "en", 1280, 800, [24, 0, 16, 0]],
].filter((x) => !process.argv[2] || x[0] === process.argv[2]);

const PROJE = "tig-ilk-adim";
let gecen = 0;
let kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => {
  ok ? gecen++ : kalan++;
  console.log(`${ok ? "GEÇTİ" : "KALDI"} · ${ad}${ayrinti ? " · " + ayrinti : ""}`);
};

/** Sistemin kapladığı kenarda ya da pencerenin dışında kalan düğme ve yazılar (sayfada çalışır). */
function ortulenler([en, boy, [ust, sag, alt, sol]]) {
  const kotu = [];
  const yatayKayan = (e) => {
    for (let y = e.parentElement; y; y = y.parentElement) if (y.scrollWidth > y.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(y).overflowX)) return true;
    return false;
  };
  for (const e of document.querySelectorAll("button, a[href], input, label, h1, h2, h3, p, b, small, li, .etiket")) {
    const k = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    if (k.width < 2 || k.height < 2 || s.visibility === "hidden" || s.opacity === "0" || yatayKayan(e)) continue;
    const ad = (e.getAttribute("aria-label") || e.innerText || e.tagName).replace(/\s+/g, " ").trim().slice(0, 30);
    if (k.right > en - sag + 1) kotu.push(`sağda ${Math.round(k.right - en + sag)} pt: ${ad}`);
    if (k.left < sol - 1) kotu.push(`solda ${Math.round(sol - k.left)} pt: ${ad}`);
    // Yerinde duran çubuklar: üstte saatin, altta ana ekran çizgisinin payı.
    if (e.closest(".sekmeler, .alt-alan, .kontroller, .iki-dugme") && !e.closest(".govde") && k.bottom > boy - alt + 1) kotu.push(`altta ${Math.round(k.bottom - boy + alt)} pt: ${ad}`);
    if (e.closest(".ust-cubuk, .canli .ust, .yaprak > header") && scrollY < 1 && k.top < ust - 1) kotu.push(`üstte ${Math.round(ust - k.top)} pt: ${ad}`);
  }
  // Bölünmeyen yazı kendi kutusundan taşıyor mu (yandaki öğenin ya da kenarın üstüne biner).
  for (const e of document.querySelectorAll("span, b, p, h1, h2, h3, button")) {
    const s = getComputedStyle(e);
    if (s.whiteSpace === "nowrap" && s.overflowX === "visible" && s.display !== "inline" && e.clientWidth && e.scrollWidth > e.clientWidth + 1 && !yatayKayan(e))
      kotu.push(`yazı ${e.scrollWidth - e.clientWidth} pt taşıyor: ${e.innerText.replace(/\s+/g, " ").trim().slice(0, 30)}`);
  }
  for (const a of document.querySelectorAll(".sekme .ad")) if (a.scrollWidth > a.clientWidth + 1) kotu.push(`sekme adı kesik: ${a.textContent}`);
  const tasma = document.documentElement.scrollWidth - en;
  if (tasma > 1) kotu.push(`sayfa yana ${tasma} pt kayıyor`);
  return [...new Set(kotu)];
}

/** Sayfa kaydırılınca saatin ve pilin durduğu üst paya sayfanın yazısı ya da görseli giriyor mu (sayfada çalışır). */
async function saatinAltinda([en, [ust]]) {
  if (!ust || !document.querySelector(".ekran:not(.giris)") || document.querySelector(".perde")) return "";
  const y = scrollY;
  const gorulen = new Set();
  for (const k of [40, 90, 150, 260]) {
    scrollTo(0, k);
    await new Promise((c) => requestAnimationFrame(c));
    for (let x = 12; x < en - 12; x += 24) {
      const e = document.elementFromPoint(x, ust / 2);
      if (e && !e.matches(".ekran, html, body, .kok")) gorulen.add((e.innerText || e.tagName).replace(/\s+/g, " ").trim().slice(0, 30));
    }
  }
  scrollTo(0, y);
  return [...gorulen].slice(0, 3).join(", ");
}

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});

async function pencere([ad, dil, en, boy, paylar]) {
  const [ust, sag, alt, sol] = paylar;
  const bulunan = [];
  const hatalar = [];
  let ekranSayisi = 0;
  const ac = async (kayit) => {
    const ctx = await tarayici.newContext({
      viewport: { width: en, height: boy },
      locale: dil === "tr" ? "tr-TR" : "en-US",
      hasTouch: true,
      isMobile: true,
      permissions: ["microphone", "camera"],
    });
    await ctx.addInitScript((k) => k && (localStorage.getItem("atolyem") || localStorage.setItem("atolyem", k)), kayit ? JSON.stringify(kayit) : "");
    const s = await ctx.newPage();
    s.on("pageerror", (e) => hatalar.push(String(e)));
    const cdp = await ctx.newCDPSession(s);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: ust, topMax: ust, right: sag, rightMax: sag, bottom: alt, bottomMax: alt, left: sol, leftMax: sol } });
    await s.goto(ADRES);
    // Sayfadaki uygulamanın kendi modülü: vite aynı adresi (varsa ?t= ekiyle) aynı örnek olarak verir, ekranlar buradan açılır.
    await s.waitForFunction(() => performance.getEntriesByType("resource").some((k) => k.name.includes("/uygulama.svelte.ts")), null, { timeout: 30000 });
    await s.evaluate(async () => {
      window.__uyg = await import(performance.getEntriesByType("resource").find((k) => k.name.includes("/uygulama.svelte.ts")).name);
    });
    await s.waitForFunction(() => window.__uyg.ui.yuklendi, null, { timeout: 30000 });
    /** Geçişler bitsin: süreli bekleme yerine sayfadaki canlandırmalar beklenir (en çok 1 sn; hoca dalgası sürer gider). */
    const dur = () =>
      s.evaluate(async () => {
        for (let i = 0; i < 3; i++) await new Promise((c) => requestAnimationFrame(c));
        const biten = document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime));
        await Promise.race([Promise.allSettled(biten.map((a) => a.finished)), new Promise((c) => setTimeout(c, 1000))]);
      });
    const bak = async (ekran) => {
      await dur();
      ekranSayisi++;
      await s.evaluate(() => document.fonts.ready);
      await s.screenshot({ path: `${CIKTI}/${ad}-${dil}-${ekran}.jpg`, type: "jpeg", quality: 82 });
      for (const k of await s.evaluate(ortulenler, [en, boy, paylar])) bulunan.push(`${ekran}: ${k}`);
      const altta = await s.evaluate(saatinAltinda, [en, paylar]);
      if (altta) bulunan.push(`${ekran}: kaydırınca saatin altından geçiyor: ${altta}`);
    };
    /** Uygulamanın gezinme işlevini çağırır: git("abonelik"), atolyeAc("kil")... */
    const cagir = async (islev, girdi, ekran) => {
      await s.evaluate(([i, g]) => window.__uyg[i](g), [islev, girdi]);
      await (ekran ? bak(ekran) : dur());
    };
    return { ctx, s, bak, cagir, dur };
  };

  const ilk = await ac(null);
  await ilk.bak("01-karsilama");
  await ilk.s.locator(".giris .alt-alan .dugme").click();
  await ilk.bak("02-onay");
  await ilk.ctx.close();

  const kayit = {
    cihaz: `pencere-${ad}-${dil}-${Date.now()}`,
    ayar: { kamera: "user", kulaklik: false },
    onay: { t: Date.now(), surum: 99 },
    desen_onay: Date.now(),
    desen_onay_surum: 99,
    // Dördüncü adımda hem teknik çizimi (Göster) hem ilmek şeması var.
    ilerleme: { [PROJE]: { adim: 3, tamam: [0, 1, 2], son: Date.now() } },
    son_proje: PROJE,
    kaydedilen: [PROJE],
    hatirlatma: false,
  };
  const { ctx, s, bak, cagir } = await ac(kayit);
  await bak("03-kesfet");
  await cagir("sekmeAc", "atolyeler", "04-atolyeler");
  await cagir("atolyeAc", "kil", "05-atolye");
  await s.evaluate(() => window.__uyg.katalogAc({ tur: "tum" }, "kil"));
  await bak("06-katalog");
  await cagir("sekmeAc", "fotograf", "07-fotograftan");
  await cagir("sekmeAc", "projelerim", "08-projelerim");
  await s.evaluate((id) => window.__uyg.git("proje", window.__uyg.projeBul(id)), PROJE);
  await bak("09-proje");
  await cagir("git", "desen", "10-desen");
  await cagir("git", "abonelik", "11-abonelik");
  await cagir("sekmeAc", "kesfet");
  await cagir("panelAc", "hesap", "12-hesap");
  await cagir("panelAc", "bildir", "13-bildir");
  await cagir("panelAc", null);
  await s.evaluate((id) => window.__uyg.paylasimAc(window.__uyg.projeBul(id)), PROJE);
  await s.waitForTimeout(300); // kart görseli çizilsin
  await bak("14-paylas");
  await cagir("panelAc", null);
  await s.evaluate(() => window.__uyg.bildir("Deneme bildirimi: uzun bir cümle iki satıra bölünse de kenardaki şeridin altına girmemeli.", 60000));
  await bak("15-bildirim");
  await s.evaluate(() => (window.__uyg.ui.bildirim = ""));

  // Canlı ders (sahte hoca): kamerayı çevir ve dersi bitir düğmeleri sağ üst köşededir.
  await s.evaluate((id) => {
    window.__uyg.git("proje", window.__uyg.projeBul(id));
    window.__uyg.dersBaslat(window.__uyg.projeBul(id));
  }, PROJE);
  await s.waitForFunction(() => document.querySelector(".canli video")?.videoWidth > 0, null, { timeout: 8000 });
  await bak("16-ders-hazirlik");
  await s.locator(".canli .yaprak .dugme").first().click();
  await s.locator(".canli .altyazi").waitFor({ timeout: 8000 });
  await bak("17-ders-canli");
  await s.locator(".goster").click();
  await s.locator(".gosterim .sahne svg").first().waitFor({ timeout: 10000 });
  await bak("18-ders-gosterim");
  await cagir("panelAc", "adimlar", "19-adimlar");
  await cagir("panelAc", null);
  await s.locator(".canli .kadraj .ust .ikon").last().click();
  await s.locator(".ekran.son").waitFor({ timeout: 8000 });
  await bak("20-ders-sonu");
  await ctx.close();
  sonuc(`${ad} ${en}×${boy} (${dil}): ${ekranSayisi} ekran`, !bulunan.length && !hatalar.length, [...bulunan.slice(0, 12), ...hatalar.slice(0, 2)].join(" | "));
}

// Dörder dörder: hepsi birden açılınca canlı dersler birbirini yavaşlatır.
const sira = [...PENCERELER];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let x = sira.shift(); x; x = sira.shift()) await pencere(x).catch((e) => sonuc(`${x[0]} (${x[1]})`, false, String(e).split("\n").slice(0, 3).join(" ")));
  }),
);
await tarayici.close();
console.log(`\nÖZET: ${gecen} / ${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
