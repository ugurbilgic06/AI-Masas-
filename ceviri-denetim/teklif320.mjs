// 320 pt genişlikte teklif ekranı (plan ve ek dakika) her dilde, sahte mağazayla: taşan ve kesilen yazı aranır, görüntü alınır.
// Gerçek mağaza ve ödeme yoktur. Önce: <uygulama>/deneme/baslat.sh
// Kullanım: NODE_PATH=$(npm root -g) node ceviri-denetim/teklif320.mjs sofrato|enstruman|atolyem [dil,dil...]   (görüntüler: /tmp/teklif320)
import { createRequire } from "node:module";
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { KOK } from "./ortak.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const [uyg, secilen] = process.argv.slice(2);
const CIKTI = "/tmp/teklif320";
mkdirSync(CIKTI, { recursive: true });
const diller = secilen
  ? secilen.split(",")
  : uyg === "atolyem"
    ? ["tr", "en", "en-GB"]
    : ["tr", ...readdirSync(join(KOK, uyg, "uygulama/src/diller")).filter((x) => x.endsWith(".json") && x !== "kaynak.json").map((x) => x.slice(0, -5))];
const PLAN = { sofrato: ["sef", "bassef"], enstruman: ["hoca", "usta"], atolyem: ["hoca", "usta"] }[uyg];
const ayar = (x) => fetch("http://127.0.0.1:8787/yonetim/ayar?kod=yerel-test-kodu-1234", { method: "POST", body: new URLSearchParams(x), redirect: "manual" });
if ((await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme" })).status !== 303) throw new Error("ayar kaydedilemedi");

const tarayici = await chromium.launch();
let kalan = 0;
async function bir(dil) {
  const yerel = { tr: "tr-TR", en: "en-US" }[dil] ?? dil;
  const ctx = await tarayici.newContext({ viewport: { width: 320, height: 1500 }, locale: yerel, reducedMotion: "reduce" });
  const s = await ctx.newPage();
  const kotu = [];
  s.on("pageerror", (h) => kotu.push("HATA " + h.message));
  await s.addInitScript(
    ({ uyg, dil, yerel, PLAN }) => {
      const cihaz = `teklif-${dil}-${Date.now()}`;
      const temel = { cihaz, ayar: { dil, kamera: "user", kulaklik: false }, ilerleme: {} };
      const kayit = {
        sofrato: { ...temel, onay: { t: Date.now(), surum: 2 } },
        atolyem: { ...temel, onay: { t: Date.now(), surum: 99 } },
        enstruman: { ...temel, ayar: { ...temel.ayar, metronom: 0.8, gorunum: "acik" }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", gunler: [], sure: {}, yas: Date.now(), onay_surum: 3 },
      }[uyg];
      if (!localStorage.getItem(uyg)) localStorage.setItem(uyg, JSON.stringify(kayit));
      // Uzun fiyat bilerek seçildi: "₺2.999,99", "2.999,99 kr." gibi yazılar satırı en çok zorlayanlardır.
      const para = dil === "tr" ? "TRY" : "SEK";
      const f = (n) => new Intl.NumberFormat(yerel, { style: "currency", currency: para }).format(n);
      const p = (identifier, packageType, id, n, sure) => ({ identifier, packageType, presentedOfferingContext: { offeringIdentifier: "default" }, product: { identifier: id, price: n, currencyCode: para, priceString: f(n), pricePerMonthString: f(sure === "P1Y" ? n / 12 : n), subscriptionPeriod: sure } });
      const plan = { availablePackages: [p("$rc_monthly", "MONTHLY", `${uyg}_${PLAN[0]}_aylik`, 349.99, "P1M"), p("usta_aylik", "CUSTOM", `${uyg}_${PLAN[1]}_aylik`, 499.99, "P1M"), p("$rc_annual", "ANNUAL", `${uyg}_${PLAN[0]}_yillik`, 2999.99, "P1Y")] };
      const ek = { availablePackages: [p("ek_30", "CUSTOM", `${uyg}_ek_30`, 249.99, null), p("ek_10", "CUSTOM", `${uyg}_ek_10`, 99.99, null)] };
      const musteri = async () => ({ customerInfo: { entitlements: { active: {} } } });
      window.Capacitor = { getPlatform: () => "ios", isNativePlatform: () => true, Plugins: { Purchases: { configure: async () => {}, getOfferings: async () => ({ current: plan, all: { default: plan, ek_dakika: ek } }), restorePurchases: musteri, getCustomerInfo: musteri } } };
    },
    { uyg, dil, yerel, PLAN },
  );
  await s.goto("http://127.0.0.1:5173/");
  if (uyg === "atolyem") {
    await s.waitForFunction(() => performance.getEntriesByType("resource").some((k) => k.name.includes("/uygulama.svelte.ts")), null, { timeout: 30000 });
    await s.evaluate(async () => (window.__uyg = await import(performance.getEntriesByType("resource").find((k) => k.name.includes("/uygulama.svelte.ts")).name)));
    await s.waitForFunction(() => window.__uyg.satisMumkun(), null, { timeout: 15000 });
    await s.evaluate(() => window.__uyg.git("abonelik"));
  } else if (uyg === "sofrato") {
    await s.waitForFunction(() => window.__sofrato?.ui?.yuklendi, null, { timeout: 30000 });
    await s.waitForTimeout(800);
    await s.evaluate(() => window.__sofrato.git("abonelik"));
  } else {
    await s.waitForFunction(() => window.__enstruman?.ui?.satisMumkun, null, { timeout: 30000 });
    await s.evaluate(() => window.__enstruman.ui.git({ ad: "abonelik" }));
  }
  const plan = s.locator('[role="radio"], .plan').first();
  await plan.waitFor({ timeout: 15000 }).catch(() => kotu.push("planlar görünmedi"));
  const bak = async (ad) => {
    await s.evaluate(() => document.fonts.ready);
    await s.waitForTimeout(400);
    await s.screenshot({ path: `${CIKTI}/${uyg}-${dil}-${ad}.jpg`, type: "jpeg", quality: 85 });
    for (const k of await s.evaluate(() => {
      const c = new Set();
      for (const e of document.querySelectorAll("body *")) {
        const g = getComputedStyle(e), r = e.getBoundingClientRect();
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || g.visibility === "hidden" || !r.width || e.closest("[aria-hidden=true], .gizli, .gorunmez, svg")) continue;
        const y = e.innerText.replace(/\s+/g, " ").trim().slice(0, 50);
        if (/\d/.test(y) && y.length < 16 && g.fontWeight >= 700) { const a = document.createRange(); a.selectNodeContents(e); if (new Set([...a.getClientRects()].map((k) => Math.round(k.top))).size > 1 && !/\s/.test(y.replace(/\u00a0|\u202f/g, ""))) c.add(`bölünen fiyat: ${y}`); }
        if (r.right > 321 || r.left < -1) c.add(`ekran dışında: ${y}`);
        if (g.display !== "inline" && e.scrollWidth > e.clientWidth + 1) c.add(`${e.scrollWidth - e.clientWidth} pt taşıyor: ${y}`);
      }
      return [...c];
    })) kotu.push(`${ad}: ${k}`);
  };
  await bak("plan");
  const ekDugme = s.locator("button.ek-satiri, .ek-kapi, button.yalniz-ek");
  if (await ekDugme.count()) (await ekDugme.first().click(), await bak("ek"));
  else if (uyg === "enstruman") (await s.evaluate(() => window.__enstruman.ui.git({ ad: "abonelik", ek: true })), await bak("ek"));
  await ctx.close();
  if (kotu.length) kalan++;
  console.log(kotu.length ? "KALDI" : "GEÇTİ", dil, kotu.join(" | "));
}
const sira = [...diller];
await Promise.all(Array.from({ length: 5 }, async () => { while (sira.length) { const d = sira.shift(); await bir(d).catch((h) => (kalan++, console.log("KALDI", d, h.message.split("\n")[0]))); } }));
await tarayici.close();
await ayar({ satis_acik: "0" });
console.log(`${diller.length - kalan} / ${diller.length} dil geçti`);
process.exit(kalan ? 1 : 0);
