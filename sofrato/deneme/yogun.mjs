// Yerel deneme: OpenRouter bağlantıyı geri çevirirse ve telefon hemen kapanırsa (önce sofrato/deneme/baslat.sh).
// Hesapta aynı anda en çok 30 canlı oturum açılır, anahtarın bütçesi de bitebilir. Beklenen: geçici retleri sunucu kendisi
// yeniden dener; olmazsa uygulama "internetini kontrol et" demez, süre işlemez; pişirirken kopan bağlantıda uygulama denemeyi
// sürdürür. Sahte modelin ret ayarı ortaktır: canlı şefi kullanan başka denemeyle aynı anda çalıştırılmaz (yaklaşık 50 sn).
// Kullanım: NODE_PATH=$(npm root -g) node sofrato/deneme/yogun.mjs
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const WebSocket = createRequire(`${D}/package.json`)("ws");
const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const SUNUCU = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KAPALI = "Canlı şef şu an kapalı. Biraz sonra tekrar dene.";
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

let gecen = 0;
let kalan = 0;
const sonuc = (ad, ok, ek = "") => {
  if (ok) gecen++;
  else kalan++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const yeniCihaz = () => `yogun-${Math.random().toString(36).slice(2, 14).padEnd(12, "0")}`;
const red = (durum, kac, kaynak = "") => fetch(`${MODEL}/red?durum=${durum}&kac=${kac}&govde=${encodeURIComponent(kaynak && JSON.stringify({ error: { code: durum, metadata: { limit_source: kaynak } } }))}`);
const kalanSn = async (cihaz) => (await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json()).kalan_sn;
const d1 = (sorgu) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--json", "--command", sorgu], { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;

/** Uygulamasız istemci: şef hazır olana ya da sunucu bitirene dek bekler. */
async function gir(ek = {}) {
  const cihaz = yeniCihaz();
  const once = await kalanSn(cihaz);
  const t0 = Date.now();
  const ws = new WebSocket(`${SUNUCU.replace("http", "ws")}/api/canli?${new URLSearchParams({ cihaz, tarif: "menemen", adim: "0", devam: "0", platform: "ios", dil: "tr", ...ek })}`, { headers: { Origin: "capacitor://localhost" } });
  const x = await new Promise((c) => {
    ws.on("message", (v) => {
      const o = JSON.parse(v.toString());
      if (o.type === "sofrato.hazir" || o.type === "sofrato.durdu") c(o);
    });
    ws.on("error", () => {});
    setTimeout(() => c({ type: "yok" }), 15000);
  });
  const sn = (Date.now() - t0) / 1000;
  ws.close();
  await bekle(600);
  return { tip: x.type.replace("sofrato.", ""), kod: x.kod, neden: x.neden, sn, harcanan: once - (await kalanSn(cihaz)) };
}
const yaz = (r) => `${r.tip} ${r.kod ?? ""}, ${r.sn.toFixed(1)} sn, süreden ${r.harcanan} sn`;

await fetch(`${MODEL}/ayar?bekle=0`);
await red(429, 1);
let r = await gir();
sonuc("model bir kez meşgul: sunucu yeniden dener, şef bağlanır", r.tip === "hazir" && r.sn >= 2 && r.sn < 7, yaz(r));
await red(402, 1, "openrouter_in_flight_budget");
r = await gir();
sonuc("henüz düşmemiş harcama geçicidir", r.tip === "hazir", yaz(r));
await red(402, 99, "openrouter_key_limit");
r = await gir();
sonuc("anahtarın bütçesi bitti: beklemeden söylenir, süre işlemez", r.kod === "yogun" && r.neden === KAPALI && r.sn < 2 && r.harcanan === 0, yaz(r));
await red(503, 99);
const [ilk, kopan, donen] = await Promise.all([gir(), gir({ devam: "1" }), gir({ devam: "1", dondu: "12" })]);
sonuc("arıza geçmezse yeni pişirmede söylenir, süre işlemez", ilk.kod === "yogun" && ilk.neden === KAPALI && ilk.sn > 5 && ilk.sn < 10 && ilk.harcanan === 0, yaz(ilk));
sonuc("arıza geçmezse pişirirken kopan bağlantıda telefon denemeyi sürdürür", kopan.kod === "yukari_503" && kopan.harcanan === 0, yaz(kopan));
sonuc("arıza geçmezse sonradan dönülen pişirmede de söylenir", donen.kod === "yogun" && donen.harcanan === 0, yaz(donen));
await red(503, 0);

// Telefon bağlanır bağlanmaz kapanırsa oturum açık kalmaz.
const erken = Array.from({ length: 4 }, yeniCihaz);
erken.forEach((cihaz, i) => {
  const ws = new WebSocket(`${SUNUCU.replace("http", "ws")}/api/canli?${new URLSearchParams({ cihaz, tarif: "menemen", adim: "0", devam: "0", platform: "ios", dil: "en" })}`, { headers: { Origin: "capacitor://localhost" } });
  ws.on("open", () => setTimeout(() => ws.close(), i * 15));
  ws.on("error", () => {});
});
await bekle(5000);
const satir = d1(`SELECT cihaz, kapanis, sure_sn FROM oturum WHERE cihaz IN (${erken.map((c) => `'${c}'`).join(",")})`);
sonuc("hemen kapanan telefonların oturumu açık kalmaz", satir.length === 4 && satir.every((x) => x.kapanis === "istemci_kapatti" && x.sure_sn <= 1), JSON.stringify(satir.map((x) => [x.kapanis, x.sure_sn])));

// Uygulamada: ilk bağlantı geri çevrilir; sonra pişirirken bağlantı kopar ve model bir süre meşgul kalır.
const t = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"] });
const ctx = await t.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ["camera", "microphone"], locale: "tr-TR" });
const page = await ctx.newPage();
await page.addInitScript(() => {
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    constructor(u, p) {
      super(u, p);
      if (String(u).includes("/api/canli")) window.__kanal = this;
    }
  };
});
try {
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Başlayalım" }).click({ timeout: 25000 });
  for (const kutu of await page.locator(".riza input").all()) await kutu.check({ force: true });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  for (const ad of ["Devam et", "Mutfağa geç"]) await page.getByRole("button", { name: ad }).click({ timeout: 8000 }).catch(() => {});
  await page.locator(".mutfak .kart").first().click();
  await page.locator(".pisir").first().click();
  await page.locator(".dugme.basla").click();
  await red(503, 99);
  await page.locator(".canli .ana-dugme:not([disabled])").first().click({ timeout: 20000 });
  await page.getByText(KAPALI).waitFor({ timeout: 25000 });
  sonuc("uygulama: ilk bağlantıda internet suçlanmıyor", !(await page.getByText("İnternetini kontrol").count()), (await page.locator("h1").first().innerText()).trim());
  await red(503, 0);
  await page.getByRole("button", { name: "Tekrar dene" }).click();
  await page.locator(".canli .ana-dugme:not([disabled])").first().click({ timeout: 20000 });
  const canli = () => page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 45000 });
  await canli();
  // Şef ilk sözünü söylesin: karşılaması bile başlamadan kopan bağlantı yeni pişirme sayılır, yoğunluk kullanıcıya söylenir.
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.konustu, null, { timeout: 20000 });
  await red(503, 4);
  await page.evaluate(() => window.__kanal.close());
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "baglaniyor", null, { timeout: 5000 });
  const t0 = Date.now();
  await canli();
  sonuc("uygulama: pişirirken model bir süre meşgulse şef kendiliğinden döner", true, `${Math.round((Date.now() - t0) / 1000)} sn`);
} catch (e) {
  sonuc("uygulama akışı", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${D}/yogun-hata.png` });
}
await red(503, 0);
await t.close();
if (!process.env.KOSUT) await fetch(`${MODEL}/ayar?bekle=1`);
console.log(`\nÖZET: ${gecen} / ${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
