// Hoca bağlanamayınca denemesi (sunucu 0.13.10, uygulama 2.0.3; yerel düzen).
// OpenRouter aynı anda açık canlı ders sınırı dolunca bağlantıyı 429 ile, bakiye bitince 402 ile geri çevirir. Geçici retlerde
// sunucu birkaç saniye yeniden dener; olmazsa nedenini söyler, süre işlemez. Uygulama telefonun internetini suçlamaz.
// Kopan dersin yeniden bağlanmasında kod "yukari_" olur: 2.0.3 uygulaması 40 saniye kendisi dener.
// Ayrıca: bağlanır bağlanmaz kapanan telefonun dersi açık kalmaz.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/mesgul.mjs (yaklaşık 50 saniye).
// Sahte modelin bağlantı kabulünü değiştirir: öteki denemelerle aynı anda koşmaz.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const CIKTI = `${D}/mesgul`;
mkdirSync(CIKTI, { recursive: true });

const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const olana = async (f, sn) => {
  for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(50)) if (await f()) return true;
  return false;
};
const ret = (kac, durum, kaynak = "") => fetch(`${MODEL}/ret/${kac}/${durum}/${kaynak}`);
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
const cihaz = () => "deneme-mg-" + randomBytes(8).toString("hex");
const kalan = async (c) => (await (await fetch(`${S}/api/durum?cihaz=${c}`)).json()).kalan_sn;

/** Telefon gibi bağlanır; hoca hazır olana ya da ders durana kadar bekler. */
async function baglan(ek = "") {
  const c = cihaz(), t0 = Date.now();
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&proje=tig-ilk-adim&adim=1&cihaz=${c}${ek}`);
  const b = { c, ws, olay: [], kapandi: false };
  ws.onmessage = (m) => b.olay.push(JSON.parse(m.data));
  ws.onclose = () => (b.kapandi = true);
  await olana(() => b.olay.some((x) => x.type === "atolyem.hazir" || x.type === "atolyem.durdu") || b.kapandi, 14);
  b.ms = Date.now() - t0;
  b.hazir = b.olay.some((x) => x.type === "atolyem.hazir");
  b.durdu = b.olay.find((x) => x.type === "atolyem.durdu");
  return b;
}

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"] });
/** Uygulamada masa kontrolüne kadar gelir. */
async function uygulama() {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => not("sayfada hata yok", false, e.message));
  await page.goto("http://127.0.0.1:5173/");
  await page.getByRole("button", { name: "Başlayalım" }).click();
  for (const i of [0, 1]) await page.locator("label.kutu").nth(i).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await page.getByRole("button", { name: /Derse başla/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(1200);
  return page;
}
const cagir = (page) => page.getByRole("button", { name: /Hocayı çağır/ }).click();
const bitis = async (page, ad) => {
  await page.locator(".ekran.son").waitFor({ timeout: 20000 });
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
  return (await page.locator(".ekran.son").innerText()).replace(/\s+/g, " ");
};

try {
  const [s1, s2] = await Promise.all([uygulama(), uygulama()]);

  await ret(2, 429);
  const a = await baglan();
  not("model iki kez dolu derse sunucu yeniden deniyor, ders açılıyor", a.hazir && a.ms > 4500, `${(a.ms / 1000).toFixed(1)} sn`);
  a.ws.send(JSON.stringify({ type: "bitir" }));
  await olana(() => a.kapandi, 4);
  await bekle(400);
  not("beklenen süre dersten düşmüyor", (await kalan(a.c)) >= 599, `600 saniyeden ${await kalan(a.c)} kaldı`);

  await ret(99, 429);
  void cagir(s1);
  const [tr, en] = await Promise.all([baglan(), baglan("&dil=en-US")]);
  not("model dolu kalırsa neden söyleniyor", tr.durdu?.kod === "yogun" && /çok yoğun/.test(tr.durdu.neden) && en.durdu?.kod === "yogun" && /very busy/.test(en.durdu.neden), `${(tr.ms / 1000).toFixed(1)} sn, ${tr.durdu?.neden} / ${en.durdu?.neden}`);
  await bekle(400);
  not("süre işlemiyor", (await kalan(tr.c)) === 600, `600 saniyeden ${await kalan(tr.c)} kaldı`);
  let y = await bitis(s1, "1-yogun");
  not("uygulama: çok yoğun yazıyor, internet demiyor", /Hocaya ulaşılamadı\./.test(y) && /çok yoğun/.test(y) && !/[İi]nternet/.test(y), y.slice(0, 150));
  await ret(0, 429);
  await s1.getByRole("button", { name: "Tekrar dene" }).first().click();
  await s1.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(1000);
  await cagir(s1);
  await s1.locator(".kontroller").waitFor({ timeout: 15000 });
  not("uygulama: yer açılınca \"Tekrar dene\" ile ders başlıyor", true);

  await ret(1, 402, "openrouter_in_flight_budget");
  const u = await baglan();
  not("ayrılmış harcama yüzünden gelen 402 geçici: ders açılıyor", u.hazir, `${(u.ms / 1000).toFixed(1)} sn`);
  u.ws.close();
  await ret(1, 503);
  const v = await baglan();
  not("model bir kez hata verirse ders yine açılıyor", v.hazir, `${(v.ms / 1000).toFixed(1)} sn`);
  v.ws.close();
  for (const [ad, durum, kaynak] of [["bakiye bitince", 402, "openrouter_credits"], ["anahtar sınırı dolunca", 403, "openrouter_key_limit"]]) {
    await ret(99, durum, kaynak);
    const p = await baglan();
    not(`${ad} yeniden denenmiyor`, p.durdu?.kod === "hoca_yok" && p.ms < 2000, `${p.ms} ms, ${p.durdu?.neden}`);
  }
  await ret(99, 429);
  const [yeni, eski] = await Promise.all([baglan("&devam=1&donus=ses"), baglan("&devam=1")]);
  not("kopan ders: 2.0.3 denemeyi sürdürüyor, eski uygulama nedeni görüyor", yeni.durdu?.kod === "yukari_429" && eski.durdu?.kod === "yogun", `${yeni.durdu?.kod}, ${eski.durdu?.kod}`);

  await ret(99, 503);
  await cagir(s2);
  y = await bitis(s2, "2-hoca-yok");
  not("uygulama: model kapalıysa internet demiyor", /Hocaya ulaşılamadı\./.test(y) && /Hoca şu an bağlanamıyor/.test(y) && !/[İi]nternet/.test(y), y.slice(0, 150));
  await ret(0, 429);
  await Promise.all([s1, s2].map((s) => s.context().close()));
  await bekle(800);

  // Bağlanır bağlanmaz kapanan telefon: sunucu dinleyicilerini bağlamadan gelen kapanışın haberi olmaz.
  const n = (await gunluk()).length;
  const hemen = Array.from({ length: 5 }, cihaz);
  for (const c of hemen) {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&proje=tig-ilk-adim&adim=1&cihaz=${c}`);
    ws.onopen = () => ws.close();
  }
  await bekle(4000);
  const g = (await gunluk()).slice(n);
  const konusan = g.filter((x) => / yanit /.test(x)).length;
  const kalanlar = await Promise.all(hemen.map(kalan));
  not("hemen kapanan telefona hoca konuşmuyor, süre işlemiyor", konusan === 0 && kalanlar.every((k) => k >= 599), `${konusan} yanıt, kalan ${kalanlar.join(", ")}`);
} catch (e) {
  not("beklenmeyen hata", false, String((e && e.stack) || e).slice(0, 400));
} finally {
  await ret(0, 429);
}
await tarayici.close();
console.log("\nÖZET:", sonuc.filter(Boolean).length, "/", sonuc.length, "geçti");
process.exit(sonuc.every(Boolean) ? 0 : 1);
