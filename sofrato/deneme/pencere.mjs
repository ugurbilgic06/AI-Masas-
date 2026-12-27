// Alışılmış telefon boyunun dışındaki pencereler (yerel düzen; önce sofrato/deneme/baslat.sh): katlanan iPhone Duo'nun
// duruşları, iPhone uygulamasının iPad'deki penceresi, Android tablet ve küçük telefon. Sistemin kapladığı kenarlar tarayıcıya
// güvenli alan payı olarak verilir: Duo kapalıyken kamera, saat ve pil sağdaki 84 pt'lik şerittedir, uygulama o şeridin altına
// da çizilir ve orada kalan düğmeye basılamaz (iOS 27.1 SDK'sı). iPad'de sistem pencerenin sağ altına iki yuvarlak düğme
// (büyüt, döndür) çizer: dikeyde yan yana, yatayda üst üste. Alttaki 76 ve 140 pt'lik payı uygulamanın kabuğu verir
// (CapacitorView.swift).
// Denetlenen: ilk açılış, bütün ekranlar, açılan paneller, bildirim ve canlı şefte düğme ve yazılar o kenarların dışında,
// sayfa yana kaymıyor, sabit çubuklar üstteki ve alttaki paya uyuyor, kaydırılan sayfa saatin altından geçmiyor.
// Kullanım: NODE_PATH=$(npm root -g) node sofrato/deneme/pencere.mjs [pencere adı] (görüntüler: $SOFRATO_DENEME/pencere)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const CIKTI = `${D}/pencere`;
mkdirSync(CIKTI, { recursive: true });

// ad, dil, en, boy, paylar [üst, sağ, alt, sol]
const PENCERELER = [
  ["duo-kapali", "tr", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "de", 466, 678, [0, 84, 34, 0]],
  ["duo-kapali", "ar", 466, 678, [0, 84, 34, 0]],
  ["duo-acik-yatay", "en", 951, 669, [0, 84, 20, 0]],
  ["duo-acik-dikey", "de", 669, 951, [82, 0, 34, 0]],
  ["duo-bolunmus-sol", "fr", 475, 669, [0, 0, 20, 84]],
  ["duo-bolunmus-sag", "es", 475, 669, [0, 84, 20, 0]],
  ["ipad-pencere", "de", 375, 667, [28, 0, 0, 0]],
  ["ipad-mini", "en", 378, 1158, [32, 0, 76, 0]],
  ["ipad-air", "tr", 410, 1180, [32, 0, 76, 0]],
  ["ipad-yatay", "de", 410, 820, [32, 0, 140, 0]],
  ["kucuk-telefon", "de", 320, 568, [20, 0, 0, 0]],
  ["tablet-yatay", "tr", 1280, 800, [0, 0, 0, 0]],
].filter((x) => !process.argv[2] || x[0] === process.argv[2]);

const EKRANLAR = ["mutfak", "kesfet", "plan", "dolap", "hesap", "tarif:menemen", "hazirlik:menemen", "abonelik", "desen", "defter", "sor", "sofra", "okul"];
const PANELLER = ["bildir", "paylas", "sefSec", "market", "gunSec"];

let gecen = 0;
let kalan = 0;
const sonuc = (ad, ok, ek = "") => {
  if (ok) gecen++;
  else kalan++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};

/** Sistemin kapladığı kenarda ya da pencerenin dışında kalan düğme ve yazılar (sayfada çalışır). */
function ortulenler([en, boy, [ust, sag, alt, sol]]) {
  const kotu = new Set();
  // Yana kayan şeritte (raflar, süzgeçler) ekran dışındaki kart kusur değildir.
  const yanaKayan = (e) => {
    for (let y = e.parentElement; y; y = y.parentElement) if (y.scrollWidth > y.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(y).overflowX)) return true;
    return false;
  };
  const panel = document.querySelector("dialog[open]");
  for (const e of document.querySelectorAll("button, a[href], input, select, textarea, summary, label.dil-secici, h1, h2, h3, p, b, small, strong")) {
    if (panel && !panel.contains(e)) continue;
    const k = e.getBoundingClientRect();
    if (!k.width || !k.height || e.closest("[aria-hidden=true]") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || yanaKayan(e)) continue;
    const ad = (e.getAttribute("aria-label") || e.innerText || e.tagName).replace(/\s+/g, " ").trim().slice(0, 30);
    if (k.right > en - sag + 1) kotu.add(`sağda ${Math.round(k.right - en + sag)} pt: ${ad}`);
    if (k.left < sol - 1) kotu.add(`solda ${Math.round(sol - k.left)} pt: ${ad}`);
    // Yerinde duran çubuklar: üstte saatin, altta ana ekran çizgisinin payı.
    if (e.closest(".alt-menu, .alt-alan, .alt-eylem, .kumanda") && k.bottom > boy - alt + 1) kotu.add(`altta ${Math.round(k.bottom - boy + alt)} pt: ${ad}`);
    if (e.closest(".alt-menu, .kamera-ust, .dil-secici") && k.top < ust - 1) kotu.add(`üstte ${Math.round(ust - k.top)} pt: ${ad}`);
  }
  // Canlı şefin düğmeleri: sözcük ortasından bölünmez (tire ve yazının kendi satır kuralı sayılmaz).
  const yazi = document.createRange();
  for (const e of document.querySelectorAll(".kumanda-dugme")) {
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode())
      for (const m of n.data.matchAll(/[\p{L}\p{M}]+/gu)) {
        yazi.setStart(n, m.index);
        yazi.setEnd(n, m.index + m[0].length);
        if (new Set([...yazi.getClientRects()].filter((k) => k.width).map((k) => Math.round(k.top))).size > 1) kotu.add(`bölünen sözcük: ${m[0]}`);
      }
  }
  const ekran = document.querySelector(".ekran");
  const tasma = Math.max(document.documentElement.scrollWidth - en, ekran ? ekran.scrollWidth - ekran.clientWidth : 0);
  if (tasma > 1) kotu.add(`sayfa yana ${tasma} pt kayıyor`);
  return [...kotu];
}

/** Sayfa kaydırılınca saatin altında kalan yazı ve düğmeler (sayfada çalışır; kaydırma yerine geri konur). */
async function kayanlar([en, [ust, sag, , sol]]) {
  const kaydirilan = [...document.querySelectorAll(".ekran, .ekran *")].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY));
  const kotu = new Set();
  for (const e of kaydirilan) {
    const ilk = e.scrollTop;
    for (const y of [90, 210, 330]) {
      e.scrollTop = y;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (let x = sol + 24; x < en - sag; x += 48) {
        const u = document.elementFromPoint(x, ust / 2);
        if (u?.closest(".ekran") && !u.matches(".ekran") && !u.closest(".ust-cubuk")) kotu.add(`kayınca saatin altında: ${(u.innerText || u.className || u.tagName).toString().replace(/\s+/g, " ").trim().slice(0, 30)}`);
      }
    }
    e.scrollTop = ilk;
  }
  return [...kotu].slice(0, 3);
}

const gun = (k) => new Date(Date.now() + k * 864e5).toLocaleDateString("sv-SE");
const KAYIT = {
  onay: { t: Date.now(), surum: 2, yazi: 1 },
  profil: { diyet: "", kacin: [] },
  ilerleme: { menemen: { adim: 2, tamam: [0, 1], son: Date.now() - 36e5 } },
  son_tarif: "menemen",
  dolap: { malzemeler: ["yumurta", "domates", "soğan", "zeytinyağı", "un"], temel: true },
  plan: { [gun(0)]: ["menemen", "tavuk-tikka-masala"], [gun(1)]: ["firinda-tavuk-patates"] },
  sofra: { tarifler: ["firinda-tavuk-patates", "tavuk-tikka-masala", "menemen"], kisi: 4 },
  defter: [{ id: "d1", tarif: "menemen", ad: "Menemen", zaman: Date.now() - 864e5, sn: 1500, puan: 5 }],
};

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});

async function pencere([ad, dil, en, boy, paylar]) {
  const [ust, sag, alt, sol] = paylar;
  const bulunan = [];
  let sayi = 0;
  const ac = async (kayit) => {
    const ctx = await tarayici.newContext({ viewport: { width: en, height: boy }, locale: dil, hasTouch: true, reducedMotion: "reduce", permissions: ["camera", "microphone"] });
    await ctx.addInitScript((k) => localStorage.getItem("sofrato") || localStorage.setItem("sofrato", k), JSON.stringify(kayit));
    const s = await ctx.newPage();
    s.on("pageerror", (h) => bulunan.push(`HATA ${h.message}`));
    const cdp = await ctx.newCDPSession(s);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: ust, topMax: ust, right: sag, rightMax: sag, bottom: alt, bottomMax: alt, left: sol, leftMax: sol } });
    await s.goto(ADRES);
    await s.waitForFunction(() => window.__sofrato?.ui?.yuklendi, null, { timeout: 30000 });
    const bak = async (ekran) => {
      await s.waitForTimeout(350);
      await s.screenshot({ path: `${CIKTI}/${ad}-${dil}-${String(++sayi).padStart(2, "0")}-${ekran.replace(":", "_")}.jpg`, type: "jpeg", quality: 82 });
      for (const k of await s.evaluate(ortulenler, [en, boy, paylar])) bulunan.push(`${ekran}: ${k}`);
      if (ust && EKRANLAR.includes(ekran)) for (const k of await s.evaluate(kayanlar, [en, paylar])) bulunan.push(`${ekran}: ${k}`);
    };
    return { ctx, s, bak };
  };
  const cihaz = `pencere-${ad}-${dil}-${Date.now()}`;
  const ayar = dil === "tr" ? {} : { dil };

  // İlk açılışın dört adımı
  const ilk = await ac({ cihaz, ayar });
  const ileri = () => ilk.s.locator(".alt-alan .dugme").first().click();
  await ilk.bak("onay-1");
  await ileri();
  await ilk.bak("onay-2");
  for (const i of [0, 1]) await ilk.s.locator("label.kutu").nth(i).click({ position: { x: 12, y: 18 } });
  await ileri();
  await ilk.bak("onay-3");
  await ileri();
  await ilk.bak("onay-4");
  await ilk.ctx.close();

  const { ctx, s, bak } = await ac({ cihaz, ayar, ...KAYIT });
  const git = (e) => s.evaluate((e) => { const x = window.__sofrato; const [a, b] = e.split(":"); x.ui.panel = null; x.git(a, b ? x.tarifBul(b) : null); }, e);
  for (const e of EKRANLAR) {
    await git(e);
    await bak(e);
  }
  await git("tarif:menemen");
  for (const p of PANELLER) {
    await s.evaluate((p) => (window.__sofrato.ui.panel = p), p);
    await bak(`panel-${p}`);
  }
  await s.evaluate(() => (window.__sofrato.ui.panel = null));
  await s.locator("#adim-baslik").click();
  await s.locator(".adim-listesi button.foto").first().click();
  await s.locator("dialog[data-foto-pencere][open]").waitFor();
  await bak("buyuk-foto");
  await git("mutfak");
  await s.evaluate(() => (window.__sofrato.ui.bildirim = "Deneme bildirimi: uzun bir cümle iki satıra bölünse de kenardaki şeridin altına girmemeli."));
  await bak("bildirim");
  await s.evaluate(() => (window.__sofrato.ui.bildirim = ""));

  // Canlı şef (sahte model): yarım kalan tarif hazırlığa uğramadan canlı ekranı açar.
  await git("tarif:menemen");
  await s.locator(".eylem-icerik .dugme").first().click();
  await s.waitForFunction(() => window.__sofrato.ders.etkin, null, { timeout: 15000 });
  await bak("canli-hazirlik");
  await s.waitForTimeout(1000);
  await s.locator(".alt-eylem .ana-dugme").click();
  await s.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 20000 });
  await s.waitForTimeout(1500);
  await bak("canli");
  await s.evaluate(() => (window.__sofrato.ui.panel = "adimlar"));
  await bak("panel-adimlar");
  await ctx.close();
  sonuc(`${ad} ${en}×${boy} (${dil}): ${sayi} ekran`, !bulunan.length, bulunan.slice(0, 12).join(" | "));
}

const sira = [...PENCERELER];
await Promise.all(Array.from({ length: 4 }, async () => { while (sira.length) await pencere(sira.shift()).catch((h) => sonuc("deneme akışı", false, h.message.split("\n").slice(0, 3).join(" "))); }));
await tarayici.close();
console.log(`\nÖZET: ${gecen} / ${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
