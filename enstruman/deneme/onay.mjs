// Yerel deneme: canlı hoca onayı (önce deneme/baslat.sh). Eski sürümde verilmiş onayla açılan uygulamada gitar dersi
// sormadan bağlanır; puansız ud dersi kendi metniyle yeniden sorar, onaylanmadan bağlanmaz. Hesap'tan geri alınan onay
// yeniden sorulur.
// Kullanım: node enstruman/deneme/onay.mjs   (isteğe bağlı: ADRES, CIKTI)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.env.CIKTI || "/tmp/enstruman-deneme/onay";
mkdirSync(CIKTI, { recursive: true });
let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };
const ONAY = "18 yaşından büyüğüm, kabul ediyorum";

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: "tr-TR", permissions: ["microphone", "camera"] });
await ctx.addInitScript(() => {
  const w = window;
  w.Capacitor = { getPlatform: () => "android", Plugins: { Ekran: { acikTut: async () => {}, ayarlar: async () => {} } } };
  w.__ac = 0;
  const Asil = w.WebSocket;
  w.WebSocket = class extends Asil {
    constructor(u, p) { super(u, p); if (/\/api\/canli/.test(String(u))) w.__ac++; }
  };
  if (localStorage.getItem("enstruman")) return;
  // Eski sürümün kaydı: onay var, puansız derslerin ayrı onayı yok.
  localStorage.setItem("enstruman", JSON.stringify({ cihaz: "onay-deneme-" + Math.random().toString(36).slice(2, 14).padEnd(12, "a"), ayar: { dil: "tr", el: "sag", kulaklik: false, kamera: "user", metronom: 0.8 }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, ilerleme: {}, gunler: [], sure: {}, yas: 1, onay_surum: 3 }));
});
const s = await ctx.newPage();
const hatalar = [];
s.on("pageerror", (e) => hatalar.push(String(e)));
const baglanti = () => s.evaluate(() => window.__ac);
const git = (ekran) => s.evaluate((e) => window.__enstruman.ui.git(e), ekran);
const onay = s.getByRole("button", { name: ONAY });
await s.goto(ADRES);
await s.waitForFunction(() => window.__enstruman?.ui.enstruman("ud")?.ekDersSurumu, null, { timeout: 15000 });

await git({ ad: "ders", id: "gitar-1", canli: true });
await s.waitForFunction(() => window.__ac === 1, null, { timeout: 8000 }).catch(() => {});
sonuc("puanlı ders: eski onay yeterli, sormadan bağlandı", (await baglanti()) === 1 && (await onay.count()) === 0);

await git({ ad: "enstruman", id: "ud" });
await s.waitForFunction(() => window.__enstruman.ui.dersleri("ud").length, null, { timeout: 15000 });
const once = await baglanti();
await git({ ad: "ders", id: "ud-1", canli: true });
await onay.waitFor({ timeout: 6000 }).catch(() => {});
const metin = await s.evaluate(() => document.querySelector(".onay")?.innerText || "");
await s.waitForTimeout(500);
await s.screenshot({ path: `${CIKTI}/1-puansiz-onay.png` });
sonuc("puansız ders: onay kendi metniyle yeniden soruldu", (await onay.count()) === 1 && /Bu derste telefon puan vermez; mikrofon açıkken çaldığın da hocaya gider/.test(metin) && !/yalnız telefon dinler/.test(metin));
sonuc("onaylanmadan bağlanmadı", (await baglanti()) === once);
await onay.click();
await s.waitForFunction((n) => window.__ac > n, once, { timeout: 8000 }).catch(() => {});
sonuc("onaydan sonra bağlandı", (await baglanti()) === once + 1);

await git({ ad: "hesap" });
await s.waitForTimeout(400);
const geri = s.getByRole("button", { name: /Canlı hoca onayını geri al/ });
await geri.scrollIntoViewIfNeeded();
await s.screenshot({ path: `${CIKTI}/2-hesap.png` });
await geri.click();
await s.waitForTimeout(300);
await s.screenshot({ path: `${CIKTI}/3-geri-alindi.png` });
sonuc("onay geri alındı, satır kalktı, ileti göründü", (await geri.count()) === 0 && (await s.getByText("Canlı hoca onayın geri alındı.").count()) === 1);
const once2 = await baglanti();
await s.reload();
await s.waitForFunction(() => window.__enstruman?.ui.dersleri("gitar").length, null, { timeout: 15000 });
await git({ ad: "ders", id: "gitar-1", canli: true });
await onay.waitFor({ timeout: 6000 }).catch(() => {});
sonuc("geri alınınca puanlı derste de yeniden soruldu, bağlanmadı", (await onay.count()) === 1 && (await baglanti()) === 0, `önceki ${once2}`);
sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 3).join(" | "));
await tarayici.close();
console.log(`\n${gecen} geçti, ${kalan} kaldı. Ekran görüntüleri: ${CIKTI}`);
process.exit(kalan ? 1 : 0);
