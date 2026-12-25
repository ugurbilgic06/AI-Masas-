// Yerel deneme: canlı ders döngüsünü tarayıcıda sahte modelle dener (önce deneme/baslat.sh).
// Hoca "dinle" der → telefon sayar ve dinler (bu sırada mikrofon sesi modele gitmez) → ölçüm raporu gider →
// hoca yanıtlar. Sonra ders bitirilir ve kalan süre düşer. Kullanım: node enstruman/deneme/canli-ders.mjs
// İsteğe bağlı: ADRES (vite), CIKTI (ekran görüntüleri klasörü), SES (sahte mikrofon WAV; yoksa sessizlik).
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const MODEL = process.env.MODEL || "http://127.0.0.1:8790";
const CIKTI = process.env.CIKTI || "/tmp/enstruman-deneme/canli";
mkdirSync(CIKTI, { recursive: true });

// Sessiz mikrofon: sahte model sesi konuşma sanmasın, yalnız uygulama olayı ve rapor konuşulsun.
let ses = process.env.SES;
if (!ses) {
  ses = `${CIKTI}/sessiz.wav`;
  const n = 48000 * 30, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  writeFileSync(ses, b);
}

let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${ses}`, "--autoplay-policy=no-user-gesture-required"] });
const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "tr-TR", permissions: ["microphone", "camera"] });
// WebSocket trafiğini kaydet: hangi ileti ne zaman gitti/geldi.
await ctx.addInitScript(() => {
  const w = window;
  w.__ws = [];
  const Asil = w.WebSocket;
  w.WebSocket = class extends Asil {
    constructor(u, p) {
      super(u, p);
      w.__ws.push({ y: "ac", t: performance.now(), u: String(u) });
      this.addEventListener("message", (e) => {
        try { const x = JSON.parse(e.data); w.__ws.push({ y: "al", t: performance.now(), tip: x.type, ad: x.ad, kod: x.kod }); } catch {}
      });
      this.addEventListener("close", (e) => w.__ws.push({ y: "kapandi", t: performance.now(), kod: e.code }));
    }
    send(d) {
      try { const x = JSON.parse(d); w.__ws.push({ y: "gon", t: performance.now(), tip: x.type, metin: x.metin }); } catch {}
      return super.send(d);
    }
  };
});
const s = await ctx.newPage();
const hatalar = [];
s.on("pageerror", (e) => hatalar.push(String(e)));
s.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
const ws = () => s.evaluate(() => window.__ws);
const bekle = async (ad, kosul, sn = 20) => {
  const son = Date.now() + sn * 1000;
  while (Date.now() < son) { const k = (await ws()).find(kosul); if (k) return k; await s.waitForTimeout(150); }
  sonuc(ad, false, "zaman aşımı"); return null;
};
const modelGunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
const ilkGunluk = (await modelGunluk()).length;

await s.goto(ADRES);
// Karşılama (iki adım): "Başla", sonra altı enstrümandan Gitar; ilk ders canlı hoca onayıyla açılır (yolun kendisi: ilk-yol.mjs).
await s.getByRole("button", { name: "Başla" }).click();
await s.getByRole("button", { name: /^Gitar/ }).click();
await s.waitForFunction(() => window.__enstruman?.ui.ekran.ad === "ders", null, { timeout: 15000 });
await s.evaluate(() => window.__enstruman.ui.sekme("calis"));
const cihaz = await s.evaluate(() => window.__enstruman.ui.kayit.cihaz);
const durum = async () => (await (await fetch(`${ADRES}api/durum?cihaz=${cihaz}`)).json());
const once = await durum();

// gitar-1, 4. alıştırma: altı boş tel (nota)
await s.evaluate(() => window.__enstruman.ui.git({ ad: "ders", id: "gitar-1", adim: 3 }));
await s.getByRole("button", { name: "Canlı hocaya sor" }).click();
await s.getByRole("button", { name: "18 yaşından büyüğüm, kabul ediyorum" }).click();

sonuc("bağlantı açıldı ve hoca hazır", !!(await bekle("hoca.hazir", (k) => k.y === "al" && k.tip === "hoca.hazir")));
const ac = (await ws()).find((k) => k.y === "ac" && /\/api\/canli/.test(k.u));
sonuc("bağlantı adresi ders ve adımı taşıyor", !!ac && /ders=gitar-1/.test(ac.u) && /adim=3/.test(ac.u) && /enstruman=gitar/.test(ac.u), ac?.u.replace(/cihaz=[^&]+/, "cihaz=…"));
const dinle = await bekle("hoca dinle aracını çağırdı", (k) => k.y === "al" && k.tip === "hoca.arac" && k.ad === "dinle");
if (dinle) sonuc("hoca dinle aracını çağırdı", true);
await s.waitForTimeout(1200);
await s.screenshot({ path: `${CIKTI}/1-sayim.png` });
// Sayım hoca susunca başlamalı: hocanın son ses parçasından önce sayım görünmesin.
const sayimT = await s.evaluate(() => new Promise((c) => {
  const bak = () => (document.querySelector(".sayim, [data-sayim]") ? c(performance.now()) : setTimeout(bak, 30));
  bak();
}));
const sonSesT = Math.max(...(await ws()).filter((k) => k.y === "al" && k.tip === "response.output_audio.delta" && k.t < sayimT).map((k) => k.t));
sonuc("sayım hoca susunca başladı", sayimT - sonSesT > 300, `son ses parçasından ${Math.round(sayimT - sonSesT)} ms sonra`);
const rapor = await bekle("ölçüm raporu gitti", (k) => k.y === "gon" && k.tip === "rapor", 30);
if (rapor) sonuc("ölçüm raporu gitti", true, JSON.stringify((rapor.metin || "").slice(0, 160)));
if (dinle && rapor) {
  const arada = (await ws()).filter((k) => k.y === "gon" && k.tip === "ses" && k.t > dinle.t && k.t < rapor.t).length;
  sonuc("hoca konuşurken ve çalış sırasında mikrofon sesi modele gitmedi", arada === 0, `${arada} ses parçası`);
}
await s.screenshot({ path: `${CIKTI}/2-sonuc.png` });
const yanit = rapor && (await bekle("hoca rapora yanıt verdi", (k) => k.y === "al" && k.tip === "hoca.arac" && k.t > rapor.t, 20));
if (yanit) sonuc("hoca rapora yanıt verdi", true, `araç: ${yanit.ad}`);
const altyazi = await s.evaluate(() => document.querySelector(".sahne")?.innerText || "");
sonuc("altyazı ekranda", /Telefonun ölçümüne göre|seni dinliyorum/.test(altyazi), JSON.stringify(altyazi.slice(0, 120)));
await s.waitForTimeout(800);
await s.screenshot({ path: `${CIKTI}/3-yanit.png` });

// Duraklat: bağlantı kapanır, süre işlemez; konuşma sesiyle dönmez, "Devam"la hoca yeniden bağlanır.
const tDur = await s.evaluate(() => performance.now());
await s.getByRole("button", { name: "Duraklat" }).click();
sonuc("duraklat: bağlantı kapandı", !!(await bekle("duraklat: bağlantı kapandı", (k) => k.y === "kapandi" && k.t > tDur, 8)));
await s.waitForTimeout(1500);
const durakYazi = await s.evaluate(() => document.querySelector(".sahne")?.innerText || "");
sonuc("duraklatıldı ve beklemede kaldı", /Duraklatıldı/.test(durakYazi) && !(await ws()).some((k) => k.y === "ac" && k.t > tDur), JSON.stringify(durakYazi.slice(0, 80)));
await s.screenshot({ path: `${CIKTI}/4-duraklat.png` });
const tDevam = await s.evaluate(() => performance.now());
await s.locator(".sahne").getByRole("button", { name: "Devam" }).click();
sonuc("devam: hoca yeniden hazır", !!(await bekle("devam: hoca yeniden hazır", (k) => k.y === "al" && k.tip === "hoca.hazir" && k.t > tDevam, 20)));
sonuc("devam: ilk sözü hoca söyledi", !!(await bekle("devam: ilk sözü hoca söyledi", (k) => k.y === "al" && k.tip === "response.output_audio.delta" && k.t > tDevam, 10)));

// Dersi bitir: bağlantı kapanır, süre düşer.
await s.getByRole("button", { name: "Canlı hocayı bitir" }).click();
sonuc("bitir iletisi gitti", !!(await bekle("bitir iletisi gitti", (k) => k.y === "gon" && k.tip === "bitir", 5)));
sonuc("bağlantı kapandı", !!(await bekle("bağlantı kapandı", (k) => k.y === "kapandi", 8)));
await s.waitForTimeout(1500);
const sonra = await durum();
sonuc("canlı süre düştü", sonra.kalan_sn < once.kalan_sn, `${once.kalan_sn} sn → ${sonra.kalan_sn} sn`);
const il = await s.evaluate(() => window.__enstruman.ui.kayit.ilerleme?.["gitar-1"] ?? null);
sonuc("kaldığı yer ve konuşma izi kaydedildi", il?.adim >= 3 && !!il?.iz?.length, JSON.stringify({ adim: il?.adim, iz: il?.iz?.slice(-2) }).slice(0, 200));

const gunluk = (await modelGunluk()).slice(ilkGunluk - 1).filter((l) => /session.update|oge|yanit|arac_cikti|kapandi/.test(l));
console.log("\nSahte model günlüğü:\n" + gunluk.map((l) => "  " + l.slice(0, 220)).join("\n"));
sonuc("sayfada hata yok", hatalar.length === 0, JSON.stringify(hatalar.slice(0, 5)));
console.log(`\n${gecen} geçti, ${kalan} kaldı. Ekran görüntüleri: ${CIKTI}`);
await tarayici.close();
process.exit(kalan ? 1 : 0);
