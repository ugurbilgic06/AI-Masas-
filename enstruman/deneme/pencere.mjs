// Yerel deneme: alışılmış telefon boyunun dışındaki pencereler (önce deneme/baslat.sh). Katlanan iPhone Duo'nun beş duruşu,
// iPhone uygulamasının iPad'deki penceresi, Android tablet ve küçük telefon; sistemin kapladığı kenarlar tarayıcıya
// güvenli alan payı olarak verilir. Duo kapalıyken kamera, saat ve pil sağdaki 84 pt'lik şerittedir ve uygulama o şeridin
// altına da çizilir (iOS 27.1 SDK'sı): orada kalan düğmeye basılamaz. iPad'de sistem pencerenin sağ altına iki yuvarlak
// düğme (büyüt, döndür) çizer; alttaki 76 pt'lik payı uygulamanın kabuğu verir (YasSinyali.swift).
// Denetlenen: bütün ekranlarda, açılan panelde, bildirimde ve canlı derste düğme ve yazılar o kenarların dışında; sayfa yana
// kaymıyor. Boylar: developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo, 27.1 benzeticisi.
// Kullanım: node enstruman/deneme/pencere.mjs [pencere adı] (ekran görüntüleri: CIKTI ya da /tmp/enstruman-deneme/pencere)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.env.CIKTI || "/tmp/enstruman-deneme/pencere";
mkdirSync(CIKTI, { recursive: true });

// ad, dil, en, boy, paylar [üst, sağ, alt, sol]
const PENCERELER = [
  ["duo-kapali", "tr", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "de", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "ja", 466, 678, [0, 84, 34, 0]],
  ["duo-acik-yatay", "en", 951, 669, [0, 84, 20, 0]],
  ["duo-acik-dikey", "de", 669, 951, [82, 0, 34, 0]],
  ["duo-bolunmus-sol", "fr", 475, 669, [0, 0, 20, 84]],
  ["duo-bolunmus-sag", "es", 475, 669, [0, 84, 20, 0]],
  ["ipad-pencere", "de", 375, 667, [28, 0, 0, 0]],
  ["ipad-mini", "en", 378, 1158, [32, 0, 76, 0]],
  ["ipad-air", "tr", 410, 1180, [32, 0, 76, 0]],
  ["ipad-yatay", "de", 378, 744, [32, 0, 140, 0]],
  ["kucuk-telefon", "de", 320, 568, [20, 0, 0, 0]],
  ["tablet-yatay", "tr", 1280, 800, [0, 0, 0, 0]],
].filter((x) => !process.argv[2] || x[0] === process.argv[2]);

let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };

/** Sistemin kapladığı kenarda ya da pencerenin dışında kalan düğme ve yazılar (sayfada çalışır). */
function ortulenler([en, boy, [ust, sag, alt, sol]]) {
  const kotu = [];
  const yatayKayan = (e) => {
    for (let y = e.parentElement; y; y = y.parentElement) if (y.scrollWidth > y.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(y).overflowX)) return true;
    return false;
  };
  for (const e of document.querySelectorAll("button, a[href], input, h1, h2, h3, p, b, video, svg.durus")) {
    const k = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    if (!k.width || !k.height || s.visibility === "hidden" || s.opacity === "0" || yatayKayan(e)) continue;
    const ad = (e.getAttribute("aria-label") || e.innerText || e.tagName).replace(/\s+/g, " ").trim().slice(0, 30);
    if (k.right > en - sag + 1) kotu.push(`sağda ${Math.round(k.right - en + sag)} pt: ${ad}`);
    if (k.left < sol - 1) kotu.push(`solda ${Math.round(sol - k.left)} pt: ${ad}`);
    // Yerinde duran çubuklar: üstte saatin, altta ana ekran çizgisinin payı.
    if (e.closest(".alt-menu, .eylem, .panel .ayak") && k.bottom > boy - alt + 1) kotu.push(`altta ${Math.round(k.bottom - boy + alt)} pt: ${ad}`);
    if (e.closest(".ust-cubuk, .panel .ust, .sahne .ust") && k.top < ust - 1) kotu.push(`üstte ${Math.round(ust - k.top)} pt: ${ad}`);
  }
  // Açık panel: görünen satırların üstüne başka düğme binmez, başlığı zemininden ayrılır.
  const panel = document.querySelector(".panel");
  if (panel) {
    const govde = panel.querySelector(".govde").getBoundingClientRect();
    for (const e of panel.querySelectorAll("button")) {
      const k = e.getBoundingClientRect(), y = k.top + k.height / 2;
      if (e.closest(".govde") && (y < govde.top || y > govde.bottom)) continue;
      const ustteki = document.elementFromPoint(k.left + k.width / 2, y);
      if (ustteki && !panel.contains(ustteki)) kotu.push(`panelin üstünde: ${(ustteki.closest("button") ?? ustteki).textContent.trim().slice(0, 30)}`);
    }
    const renk = (e) => getComputedStyle(e).color;
    if (panel.querySelector(".satir") && renk(panel.querySelector("h2")) !== renk(panel.querySelector(".satir"))) kotu.push("panel başlığı satırlardan ayrı renkte");
  }
  const ekran = document.querySelector(".ekran");
  const tasma = Math.max(document.documentElement.scrollWidth - en, ekran ? ekran.scrollWidth - ekran.clientWidth : 0);
  if (tasma > 1) kotu.push(`sayfa yana ${tasma} pt kayıyor`);
  return [...new Set(kotu)];
}

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });

async function pencere([ad, dil, en, boy, paylar]) {
  const [ust, sag, alt, sol] = paylar;
  const bulunan = [];
  const hatalar = [];
  let ekranSayisi = 0;
  const ac = async (kayit) => {
    const ctx = await tarayici.newContext({ viewport: { width: en, height: boy }, permissions: ["microphone", "camera"] });
    await ctx.addInitScript((k) => localStorage.getItem("enstruman") || localStorage.setItem("enstruman", k), JSON.stringify(kayit));
    const s = await ctx.newPage();
    s.on("pageerror", (e) => hatalar.push(String(e)));
    const cdp = await ctx.newCDPSession(s);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: ust, topMax: ust, right: sag, rightMax: sag, bottom: alt, bottomMax: alt, left: sol, leftMax: sol } });
    await s.goto(ADRES);
    await s.waitForFunction(() => window.__enstruman?.ui.durum.kalan_sn != null, null, { timeout: 30000 });
    await s.waitForTimeout(400);
    const bak = async (ekran) => {
      ekranSayisi++;
      await s.screenshot({ path: `${CIKTI}/${ad}-${dil}-${ekran}.jpg`, type: "jpeg", quality: 82 });
      for (const k of await s.evaluate(ortulenler, [en, boy, paylar])) bulunan.push(`${ekran}: ${k}`);
    };
    const git = async (e, ekran) => {
      await s.evaluate((x) => window.__enstruman.ui.git(x), e);
      await s.waitForTimeout(450);
      if (ekran) await bak(ekran);
    };
    return { ctx, s, bak, git };
  };
  const temel = { cihaz: `pencere-${ad}-${dil}-${Date.now()}`, ayar: { dil, metronom: 0.8, gorunum: "acik" }, ilerleme: {}, gunler: [], sure: {} };

  const ilk = await ac({ ...temel, enstrumanlar: [], secili: null, karsilandi: false, son_ders: null });
  await ilk.bak("01-karsilama");
  await ilk.s.click(".dil-dugme");
  await ilk.s.waitForSelector(".panel");
  await ilk.s.waitForTimeout(400);
  await ilk.bak("02-panel");
  await ilk.ctx.close();

  const { ctx, s, bak, git } = await ac({ ...temel, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1" });
  await bak("03-calis");
  await git({ ad: "kesfet" }, "04-kesfet");
  await git({ ad: "enstruman", id: "gitar" }, "05-enstruman");
  await git({ ad: "test" }, "06-test");
  await git({ ad: "ders", id: "gitar-1" }, "07-ders");
  await s.evaluate(() => document.querySelectorAll(".adim-nokta")[3].click());
  await s.waitForTimeout(500);
  await bak("08-ders-nota");
  await git({ ad: "araclar", sekme: "akort" }, "09-akort");
  await git({ ad: "araclar", sekme: "metronom" }, "10-metronom");
  await git({ ad: "abonelik" }, "11-abonelik");
  await git({ ad: "hesap" }, "12-hesap");
  await s.evaluate(() => {
    window.__enstruman.ui.bildir("Deneme bildirimi: uzun bir cümle iki satıra bölünse de kenardaki şeridin altına girmemeli.", 60000);
  });
  await s.waitForTimeout(300);
  await bak("13-bildirim");
  await s.evaluate(() => (window.__enstruman.ui.bildirim = null));
  // Canlı ders (sahte hoca): önce 18+ onayı; şeritte "bitir" ve "bildir" düğmeleri sağ üst köşededir.
  await git({ ad: "ders", id: "tanis-darbuka", canli: true }, "14-onay");
  await s.click(".panel .ayak .dugme");
  await s.waitForSelector(".sahne .kucuk-dugme", { timeout: 20000 });
  await s.waitForTimeout(800);
  await bak("15-canli");
  await ctx.close();
  sonuc(`${ad} ${en}×${boy} (${dil}): ${ekranSayisi} ekran`, !bulunan.length && !hatalar.length, [...bulunan.slice(0, 8), ...hatalar.slice(0, 2)].join(" | "));
}

// Beşer beşer: hepsi birden açılınca ekran geçişleri yavaşlar.
const sira = [...PENCERELER];
await Promise.all(Array.from({ length: 5 }, async () => { while (sira.length) await pencere(sira.shift()); }));
await tarayici.close();
console.log(`\n${gecen} geçti, ${kalan} kaldı`);
process.exit(kalan ? 1 : 0);
