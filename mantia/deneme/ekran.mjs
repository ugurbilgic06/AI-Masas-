// Mantia ekranları (Playwright, vite dev'deki window.__mantia kancasıyla), iPhone 13 boyutunda (390×844, 2x).
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/ekran.mjs [ekranlar=hepsi] [çıktı klasörü]
// ekranlar virgülle: oku, bugun, harita, gokyuzu, defter, uyum, abonelik, sen. EKRAN_ADRES başka sürümü çeker.
import { createRequire } from "node:module";
const require = createRequire("/opt/");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }
import { mkdirSync } from "node:fs";
const ADRES = process.env.EKRAN_ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.argv[3] || `${process.env.MANTIA_DENEME || "/tmp/mantia-deneme"}/ekran`;
mkdirSync(CIKTI, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "en-US", timezoneId: "Europe/London" });
const simdi = Date.now();
await ctx.addInitScript((t) => {
  localStorage.setItem("mantia", JSON.stringify({
    cihaz: "deneme-cihaz-0001",
    ayar: { kamera: "environment", kulaklik: false, rehber: "selene" },
    onay: { t, surum: 1 },
    profil: { ad: "Ava", dogumAdi: "Ava Marie Collins", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } },
    kisiler: [{ id: "k1", ad: "Sam", iliski: "partner", dogum: { tarih: "1992-03-02", saat: "21:10", yer: { ad: "New York", ulke: "US", eyalet: "NY", enlem: 40.7128, boylam: -74.006, tz: "America/New_York" } } }],
    defter: [
      { id: "d1", tur: "tarot", zaman: t - 3600e3 * 5, dk: 9, niyet: "Should I take the new job?", ozet: "The Star after the Tower: a hopeful rebuild. Trust the slow, steady path.", kartlar: [{ kart: "tower", ters: false, pozisyon: "past" }, { kart: "star", ters: false, pozisyon: "present" }, { kart: "three-of-cups", ters: true, pozisyon: "future" }] },
      { id: "d2", tur: "not", zaman: t - 86400e3 * 2, ozet: "Dreamt of water again. Third time this month." },
      { id: "d3", tur: "kahve", zaman: t - 86400e3 * 12, dk: 7, ozet: "A bird near the rim: news is coming soon.", semboller: [{ ad: "Bird", anlam: "news, a message" }, { ad: "Ring", anlam: "a promise or commitment" }] },
    ],
  }));
}, simdi);
const s = await ctx.newPage();
s.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
s.on("console", (m) => { if (m.type() === "error") console.log("KONSOL:", m.text().slice(0, 200)); });
await s.goto(ADRES);
await s.waitForTimeout(1500);
const git = async (e, ek = "") => { await s.evaluate(([e, ek]) => { const m = window.__mantia; if (ek) eval(ek); m.git(e); }, [e, ek]); await s.waitForTimeout(900); };
const cek = async (ad, tam = true) => { await s.screenshot({ path: `${CIKTI}/${ad}.png`, fullPage: tam }); console.log("ok", ad); };
const hedef = process.argv[2] || "hepsi";
const listede = (x) => hedef === "hepsi" || hedef.split(",").includes(x);
if (listede("oku")) { await git("oku"); await cek("oku"); }
if (listede("bugun")) { await git("bugun"); await s.waitForTimeout(800); await cek("bugun"); }
if (listede("harita")) {
  await git("harita"); await cek("harita-bati");
  for (const [i, ad] of [[1, "vedik"], [2, "cin"], [3, "diger"]]) { await s.locator('[role="tab"]').nth(i).click(); await s.waitForTimeout(400); await cek("harita-" + ad); }
}
if (listede("gokyuzu")) { await git("gokyuzu"); await s.waitForTimeout(1500); await cek("gokyuzu"); }
if (listede("defter")) { await git("defter"); await cek("defter"); await git("kayit", "m.ui.kayitId='d1'"); await cek("kayit"); }
if (listede("uyum")) { await git("uyum", "m.ui.kisiId=null"); await cek("uyum-liste"); await git("uyum", "m.ui.kisiId='k1'"); await cek("uyum-detay"); await git("kisi", "m.ui.kisiId='k1'"); await cek("kisi"); }
if (listede("abonelik")) { await git("abonelik"); await cek("abonelik"); }
if (listede("sen")) { await git("sen"); await cek("sen"); }
await b.close();
