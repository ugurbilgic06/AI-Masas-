// Koça bağlanamama ve erken kapanma denemesi (0.3.10): yerel wrangler dev + sahte model.
// NODE_PATH=<ws ve playwright> WRANGLER=<wrangler> node yogun-deneme.cjs
// Kural: 429 ve geçici hatada sunucu kendisi yeniden dener; olmazsa neden kullanıcının dilinde söylenir, dakika işlemez.
// Telefon bağlantı kurulurken kapanırsa koçta açık oturum, kayıt ve kilit kalmaz.
const WebSocket = require("ws");
const { execFileSync } = require("child_process");
const TABAN = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const WRANGLER = process.env.WRANGLER || "wrangler";
let kalan = 0;
const yaz = (ad, ok, ek = "") => {
  if (!ok) kalan++;
  console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`);
};
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const rast = () => "yg" + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
let ipSay = 0;
const yeniIp = () => `10.77.${Math.floor(Math.random() * 250)}.${++ipSay}`;
const d1 = (sql) => {
  const cikti = execFileSync(WRANGLER, ["d1", "execute", "DB", "--local", "--json", "--command", sql], { cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const j = JSON.parse(cikti.slice(cikti.indexOf("[")));
  return (j[j.length - 1] || {}).results || [];
};
const ayar = async (alanlar) => (await fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" })).status;
const model = async (durum, n, gecikme = 0) => (await fetch(`${MODEL}/yogun?durum=${durum}&n=${n}&gecikme=${gecikme}`)).json();
const acik = async () => (await fetch(`${MODEL}/acik`)).json();
const hak = async (cihaz, ip) => (await fetch(`${TABAN}/api/hak?cihaz=${cihaz}&platform=ios&dil=tr`, { headers: { "CF-Connecting-IP": ip } })).json();
function baglan({ cihaz = rast(), dil = "tr", ip = yeniIp(), uye = "" } = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?uye=${uye}&dil=${dil}&senaryo=gorusme&cihaz=${cihaz}&platform=ios&surum=yogun-deneme&izin=3`, { headers: { "CF-Connecting-IP": ip } });
  const b = { ws, cihaz, ip, olaylar: [], kapandi: false, t: Date.now(), son: 0 };
  ws.on("message", (d) => {
    try { b.olaylar.push(JSON.parse(d.toString())); b.son = Date.now(); } catch {}
  });
  ws.on("close", () => (b.kapandi = true));
  ws.on("error", () => (b.kapandi = true));
  return b;
}
const bul = (b, tur) => b.olaylar.find((o) => o.type === tur);
const sonuclan = async (b, ms = 25000) => {
  while (Date.now() - b.t < ms && !bul(b, "io.hazir") && !bul(b, "io.durdu")) await bekle(50);
  return bul(b, "io.hazir") ? "hazır" : (bul(b, "io.durdu") || {}).kod || "yanıt yok";
};
const satir = (b) => d1(`SELECT sure_sn, kapanis, olay FROM oturum WHERE cihaz = '${b.cihaz.slice(0, 12)}'`);
const bitir = async (b) => {
  if (b.ws.readyState === 1) b.ws.send(JSON.stringify({ type: "bitir" }));
  for (let i = 0; i < 80 && !b.kapandi; i++) await bekle(50);
  await bekle(400);
};

(async () => {
  await ayar({ uygulama_acik: 1, satis_acik: 1, acik: 1, rc_ios: "appl_yerel", ucretsiz_sn: 300, ag_ucretsiz_sn: 9000, ucretsiz_gunluk_sn: 72000, gunluk_tavan_sn: 108000, harcama_tavan_usd: 100, web_surum: "-" });

  // 1. İki kez 429, sonra açılıyor: kullanıcı yalnız bekler, dakikası bekleme süresince işlemez
  await model(429, 2);
  let b = baglan();
  let r = await sonuclan(b);
  const bekledi = Date.now() - b.t;
  yaz("iki 429'dan sonra prova açılıyor", r === "hazır" && bekledi > 5000 && bekledi < 9000, `${r}, ${bekledi} ms, ${(await acik()).denenen} deneme`);
  yaz("açılan prova tam süreyle başlıyor", bul(b, "io.hazir")?.kalan_sn === 300, String(bul(b, "io.hazir")?.kalan_sn));
  await bekle(2000);
  await bitir(b);
  let s = satir(b)[0] || {};
  yaz("bekleme süresi dakikadan düşmüyor", s.sure_sn <= 4 && (await hak(b.cihaz, b.ip)).ucretsiz_kalan_sn >= 296, `kayıt ${s.sure_sn} sn, kalan ${(await hak(b.cihaz, b.ip)).ucretsiz_kalan_sn}`);
  yaz("yeniden deneme kayda geçiyor", /"yeniden":2/.test(s.olay || ""), (s.olay || "").slice(0, 90));

  // 2. Hep 429: neden kullanıcının dilinde, dakika ve kayıt yok, kilit yok
  for (const [dil, desen] of [["tr", /çok yoğun\. Dakikaların duruyor/], ["en", /very busy right now\. Your minutes are safe/]]) {
    await model(429, 99);
    b = baglan({ dil });
    r = await sonuclan(b);
    const d = bul(b, "io.durdu") || {};
    yaz(`hep 429 (${dil}): "yogun" ve doğru neden`, r === "yogun" && desen.test(d.neden || "") && !/^yukari/.test(r), `${r} | ${d.neden} | ${Date.now() - b.t} ms, ${(await acik()).denenen} deneme`);
    await bekle(400);
    yaz(`hep 429 (${dil}): kayıt ve dakika yok`, satir(b).length === 0 && (await hak(b.cihaz, b.ip)).ucretsiz_kalan_sn === 300);
  }
  await model(0, 0);
  const ikinci = baglan({ cihaz: b.cihaz, ip: b.ip });
  yaz("yoğunluk geçince aynı telefon hemen girebiliyor", (await sonuclan(ikinci)) === "hazır");
  await bitir(ikinci);

  // 3. Kredi ya da anahtar sınırı: beklemeden, dakikası durduğu söylenir
  for (const durum of [402, 403]) {
    await model(durum, 99);
    b = baglan();
    r = await sonuclan(b);
    yaz(`${durum}: hemen "kredi_bitti"`, r === "kredi_bitti" && /Dakikaların duruyor/.test(bul(b, "io.durdu").neden) && Date.now() - b.t < 2500 && (await acik()).denenen === 1, `${r}, ${Date.now() - b.t} ms`);
  }

  // 4. Geçici sunucu hatası: dener, olmazsa "biraz sonra" der
  await model(503, 1);
  b = baglan();
  yaz("bir 503'ten sonra açılıyor", (await sonuclan(b)) === "hazır");
  await bitir(b);
  await model(503, 99);
  b = baglan();
  r = await sonuclan(b);
  yaz("hep 503: koç bağlanamıyor", r === "koc_yok" && /Biraz sonra tekrar dene/.test(bul(b, "io.durdu").neden), `${r}, ${Date.now() - b.t} ms`);
  await model(401, 99);
  b = baglan();
  r = await sonuclan(b);
  yaz("401: yeniden denemeden biter", r === "koc_yok" && (await acik()).denenen === 1, r);

  // 5. Hak okunurken kapanan telefon: üyelik yanıtı 900 ms gecikiyor, telefon 200. ms'de kapanıyor
  await model(0, 0);
  b = baglan({ uye: "test-yavas-" + rast() });
  await new Promise((c) => b.ws.once("open", c));
  await bekle(200);
  b.ws.close();
  await bekle(3500);
  const a4 = await acik();
  yaz("hak okunurken kapanan telefon için koça hiç bağlanılmıyor", a4.denenen === 0 && a4.acik === 0, JSON.stringify(a4));
  yaz("hak okunurken kapanan telefonun kaydı ve dakikası yok", satir(b).length === 0 && (await hak(b.cihaz, b.ip)).ucretsiz_kalan_sn === 300);

  // Telefon rastgele anlarda erken kapanıyor: koçta oturum, kayıt ve kilit kalmıyor
  await model(0, 0);
  await bekle(600);
  const erkenler = [];
  for (const ms of [0, 5, 15, 30, 60, 120, 250, 400]) {
    const e = baglan();
    await new Promise((c) => e.ws.once("open", c));
    if (ms) await bekle(ms);
    e.ws.close();
    e.ms = ms;
    erkenler.push(e);
  }
  await bekle(4000);
  const a5 = await acik();
  yaz("erken kapanan 8 telefondan koçta açık oturum kalmıyor", a5.acik === 0, JSON.stringify(a5));
  const uzunlar = erkenler.map((e) => satir(e)[0]).filter((x) => x && x.sure_sn > 2);
  yaz("erken kapananların dakikası işlemiyor", uzunlar.length === 0, JSON.stringify(uzunlar));
  const e0 = erkenler[0];
  const yine = baglan({ cihaz: e0.cihaz, ip: e0.ip });
  yaz("erken kapanan telefon hemen yeniden girebiliyor", (await sonuclan(yine)) === "hazır");
  await bitir(yine);

  // 6. Koça bağlantı 1,5 sn sürerken telefon kapanıyor: sonradan kurulan bağlantı bırakılıyor
  await model(0, 0, 1500);
  b = baglan();
  await new Promise((c) => b.ws.once("open", c));
  await bekle(700);
  b.ws.close();
  await bekle(2600);
  let a6 = await acik();
  yaz("bağlantı kurulurken kapanan telefon: koçtaki oturum bırakılıyor", a6.denenen === 1 && a6.acik === 0, JSON.stringify(a6));
  yaz("bağlantı kurulurken kapanan telefon: kayıt yok", satir(b).length === 0);

  // 7. Yeniden deneme beklenirken telefon kapanıyor: yeni deneme yapılmıyor
  await model(429, 99);
  b = baglan();
  await new Promise((c) => b.ws.once("open", c));
  await bekle(1000);
  b.ws.close();
  await bekle(5000);
  a6 = await acik();
  yaz("beklerken kapanan telefon için yeniden denenmiyor", a6.denenen === 1, JSON.stringify(a6));
  await model(0, 0);

  // 8. Ekran: 1.2.0 ve sonrası uygulamalar "internetini kontrol et" demiyor, nedeni gösteriyor
  const { chromium } = require("playwright");
  const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  for (const dil of ["tr", "en"]) {
    const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, permissions: ["camera", "microphone"] });
    const page = await ctx.newPage();
    await model(429, 99);
    await page.goto(`${TABAN}/?uygulama=1&dil=${dil}`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    await page.click("#basla");
    await page.waitForSelector("#ekran-izin:not([hidden])");
    await page.check("#onay-yas"); await page.check("#onay-riza"); await page.check("input[name=hafiza][value=hayir]");
    await page.click("#izin-kabul");
    await page.waitForSelector("#ekran-mesaj:not([hidden])", { timeout: 25000 }).catch(() => {});
    const metin = (await page.locator("section:not([hidden]), main > div:not([hidden])").allTextContents().catch(() => [])).join(" ").replace(/\s+/g, " ");
    yaz(`ekranda neden (${dil})`, (dil === "tr" ? /çok yoğun/ : /very busy/).test(metin) && !/İnternetini kontrol|Check your internet/.test(metin), metin.slice(0, 160));
    if (process.env.CIKTI) await page.screenshot({ path: `${process.env.CIKTI}/yogun-${dil}.png` });
    await ctx.close();
  }
  await tarayici.close();
  await model(0, 0);
  console.log(kalan ? `KALDI: ${kalan}` : "HEPSİ GEÇTİ");
  process.exit(kalan ? 1 : 0);
})().catch((e) => { console.error("KALDI  hata", e); process.exit(1); });
