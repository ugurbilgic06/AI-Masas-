// Provanın yarıda kesilmesi (web 0.4.1): uygulamadan çıkış, uyuyan telefon, sesi kesen arama, kısa internet kopması. Ekran kilidi (0.4.2).
// NODE_PATH=<ws ve playwright> WRANGLER=<wrangler> node kesinti-deneme.cjs   (sunucu, sahte model ve sahte-rc açıkken)
const net = require("net");
const { chromium } = require("playwright");
const TABAN = "http://127.0.0.1:8787";
const DELIK = 8799; // bağlantıyı alıp hiç yanıt vermeyen kapı
let kalan = 0;
const yaz = (ad, ok, ek = "") => {
  if (!ok) kalan++;
  console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`);
};
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const AYAR = { uygulama_acik: 1, satis_acik: 1, acik: 1, rc_ios: "appl_yerel", ucretsiz_sn: 300, ag_ucretsiz_sn: 9000, ucretsiz_gunluk_sn: 72000, gunluk_tavan_sn: 108000, harcama_tavan_usd: 100, web_surum: "-" };

let tarayici;
async function ac({ dil = "tr", telefon = true, ag = "", basla = true, hafiza = "hayir", kilitRet = 0, kilitMs = 0 } = {}) {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, permissions: ["camera", "microphone"], hasTouch: telefon, isMobile: telefon, bypassCSP: true }); // sahte ağ kapıları sayfanın kökeni dışında
  await ctx.addInitScript(([ilkAg, delik, kilitRet, kilitMs]) => {
    window.Capacitor = { getPlatform: () => "ios" };
    window.__ag = ilkAg; // "" açık, "yok": bağlantı hemen düşer, "delik": yanıt gelmez
    window.__kapilar = [];
    window.__medya = 0;
    window.__kilitler = []; // ekran kilidi istekleri: o an kamera istenmiş miydi, dokunuş taze miydi, sonra bırakıldı mı
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async () => {
      const k = { medya: window.__medya, dokunus: navigator.userActivation.isActive, ret: window.__kilitler.length < kilitRet, birakildi: false };
      window.__kilitler.push(k);
      if (kilitMs) await new Promise((r) => setTimeout(r, kilitMs));
      if (k.ret) throw new DOMException("ret", "NotAllowedError");
      return { release: async () => { k.birakildi = true; } };
    } } });
    const Asil = window.WebSocket;
    window.WebSocket = function (u) {
      const w = new Asil(window.__ag === "yok" ? "ws://127.0.0.1:8798/" : window.__ag === "delik" ? `ws://127.0.0.1:${delik}/` : u);
      window.__kapilar.push({ w, u, t: Date.now() });
      return w;
    };
    const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (o) => {
      window.__medya++;
      return (window.__akis = await gum(o));
    };
    window.__durum = () => (document.querySelector("section:not([hidden]) #durum") || document.querySelector("#durum")).dataset.durum;
    window.__dinler = () => ["dinliyor", "konusuyor", "dusunuyor"].includes(window.__durum());
  }, [ag, DELIK, kilitRet, kilitMs]);
  const page = await ctx.newPage();
  await page.goto(`${TABAN}/?uygulama=1&dil=${dil}`);
  await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
  await page.click("#basla");
  await page.waitForSelector("#ekran-izin:not([hidden])");
  await page.check("#onay-yas");
  await page.check("#onay-riza");
  await page.check(`input[name=hafiza][value=${hafiza}]`);
  await page.click("#izin-kabul");
  if (basla) {
    await page.waitForFunction(() => window.__dinler(), null, { timeout: 15000 });
    await bekle(2500);
  }
  return page;
}
const gor = (page) => page.evaluate(() => ({
  ekran: (document.querySelector("[id^=ekran-]:not([hidden])") || {}).id,
  metin: document.querySelector("#mesaj-metin").textContent,
  devam: !document.querySelector("#mesaj-devam").hidden,
  baglanti: window.__kapilar.length,
  medya: window.__medya,
  izler: window.__akis ? window.__akis.getTracks().map((x) => x.readyState).join() : "",
  durum: window.__durum(),
}));
// Prova kapanmış, kamera ve mikrofon bırakılmış, kimse dokunmadan yeni bağlantı ya da kamera açılmamış olmalı.
async function kapandi(page, ad, desen, { baglanti = 1, ek = "" } = {}) {
  await bekle(3500);
  const g = await gor(page);
  yaz(ad, g.ekran === "ekran-mesaj" && desen.test(g.metin) && g.izler === "ended,ended" && g.baglanti === baglanti && g.medya === 1, `${g.metin.slice(0, 90)} | izler ${g.izler}, ${g.baglanti} bağlantı${ek}`);
  await page.context().close();
}
async function suruyor(page, ad, ek = "") {
  const g = await gor(page);
  yaz(ad, g.ekran === "ekran-canli" && g.izler === "live,live" && (await page.evaluate(() => window.__dinler())), `${g.ekran}, durum ${g.durum}, ${g.baglanti} bağlantı${ek}`);
}
const kes = (page, ag) => page.evaluate((a) => {
  window.__ag = a;
  window.__kapilar[window.__kapilar.length - 1].w.close();
}, ag);
const AYRILDI = /^Sayfadan ayrıldın/;
const KESIK = /^Ses ya da kamera kesildi/;

async function cikis() {
  let p = await ac();
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await kapandi(p, "çıkış haberi zamanında gelince prova kapanıyor", AYRILDI);

  p = await ac();
  await p.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await kapandi(p, "çıkış haberi ancak dönüşte gelince koç yeniden başlamıyor", AYRILDI);

  p = await ac();
  await p.evaluate(() => document.dispatchEvent(new Event("pause")));
  await kapandi(p, "kabuğun \"pause\" olayı provayı kapatıyor", AYRILDI);

  p = await ac();
  await p.evaluate(() => {
    const asil = Date.now.bind(Date);
    Date.now = () => asil() + 60000;
  });
  await kapandi(p, "hiç haber gelmeden 60 sn uyuyan telefonda koç yeniden başlamıyor", AYRILDI);

  p = await ac();
  await p.evaluate(() => {
    const son = performance.now() + 5000;
    while (performance.now() < son);
  });
  await bekle(3000);
  await suruyor(p, "5 sn takılan telefonda prova sürüyor");
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.querySelector("#mikrofon").click();
  });
  await bekle(12000);
  const g = await gor(p);
  yaz("mikrofonu kapalı kullanıcının provası kapanmıyor", g.ekran === "ekran-canli" && g.durum === "sessiz" && g.izler === "live,live", `${g.ekran}, ${g.durum}`);
  await p.context().close();

  p = await ac({ telefon: false });
  await p.evaluate(() => {
    const asil = Date.now.bind(Date);
    Date.now = () => asil() + 20000;
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await bekle(3000);
  await suruyor(p, "masaüstünde sekme değiştirmek provayı kapatmıyor");
  await p.context().close();
}

// Provada ekrana dokunulmaz: ekran kilidi alınmazsa telefon ekranı kapatır, prova da kapanır.
async function ekranKilidi() {
  const oku = (page) => page.evaluate(() => window.__kilitler);
  const bitir = async (page) => {
    await page.evaluate(() => PROVA.bitir(null, "kullanici"));
    await bekle(300);
  };
  let p = await ac();
  let k = await oku(p);
  yaz("ekran kilidi dokunuşla birlikte, izin penceresinden önce isteniyor", k.length === 1 && k[0].medya === 0 && k[0].dokunus && !k[0].birakildi, JSON.stringify(k));
  await bitir(p);
  yaz("prova bitince ekran kilidi bırakılıyor", (await oku(p))[0].birakildi);
  await p.context().close();

  p = await ac({ kilitRet: 1 });
  k = await oku(p);
  yaz("ilk istek reddedilirse kamera açılınca bir kez daha isteniyor", k.length === 2 && k[0].ret && k[1].medya === 1 && !k[1].ret && !k[1].birakildi, JSON.stringify(k));
  await bitir(p);
  yaz("ikinci kilit de prova bitince bırakılıyor", (await oku(p))[1].birakildi);
  await p.context().close();

  p = await ac({ kilitMs: 6000, basla: false });
  await p.waitForFunction(() => window.__medya === 1 && window.__kapilar.length === 1, null, { timeout: 5000 });
  await bitir(p);
  await bekle(6500);
  k = await oku(p);
  yaz("kilit gelmeden biten provada geç gelen kilit tutulmuyor", k.length >= 1 && k.every((x) => x.birakildi), JSON.stringify(k));
  await p.context().close();
}

async function sesKesintisi() {
  let p = await ac();
  await p.evaluate(() => PROVA.ctx.suspend());
  await bekle(3500);
  await suruyor(p, "duran ses hattı kendiliğinden açılıyor", `, hat ${await p.evaluate(() => PROVA.ctx.state)}`);
  // 4 sn süren kesinti: hat açılamıyor, sonra düzeliyor
  await p.evaluate(() => {
    const asil = PROVA.ctx.resume.bind(PROVA.ctx);
    PROVA.ctx.resume = () => Promise.reject(new Error("kesik"));
    PROVA.ctx.suspend();
    setTimeout(() => ((PROVA.ctx.resume = asil), PROVA.ctx.resume()), 4000);
  });
  await bekle(12000);
  await suruyor(p, "4 sn'lik kesintiden sonra prova sürüyor");
  await p.context().close();

  p = await ac();
  await p.evaluate(() => {
    PROVA.ctx.resume = () => Promise.reject(new Error("kesik"));
    PROVA.ctx.suspend();
  });
  await bekle(6000);
  await suruyor(p, "ses hattı 6 sn kesikken prova henüz açık");
  await bekle(3000);
  await kapandi(p, "ses hattı açılmazsa prova neden yazarak kapanıyor", KESIK);

  // WebKit kusuru: durum "running" ama saat ilerlemiyor
  p = await ac({ dil: "en" });
  await p.evaluate(() => {
    const an = PROVA.ctx.currentTime;
    Object.defineProperty(PROVA.ctx, "currentTime", { get: () => an });
  });
  await bekle(8000);
  await kapandi(p, "saati donan ses hattı (İngilizce)", /^The sound or camera was cut off/);

  for (const tur of ["getAudioTracks", "getVideoTracks"]) {
    p = await ac();
    await p.evaluate((x) => window.__akis[x]()[0].stop(), tur);
    await bekle(1500);
    await kapandi(p, tur === "getAudioTracks" ? "mikrofonu kapanan prova kapanıyor" : "kamerası kapanan prova kapanıyor", KESIK);
  }

  p = await ac({ hafiza: "evet" }); // yarım kalan prova yalnız hafızası açık kullanıcıya önerilir
  await bekle(22000);
  await p.evaluate(() => window.__akis.getAudioTracks()[0].stop());
  await bekle(5000);
  let g = await gor(p);
  yaz("kesilen prova kaldığı yerden sürdürülebiliyor", g.ekran === "ekran-mesaj" && g.devam && /kaldığın yerden/.test(g.metin), g.metin);
  await p.click("#mesaj-devam");
  await p.waitForFunction(() => window.__dinler(), null, { timeout: 15000 }).catch(() => {});
  await bekle(1500);
  await suruyor(p, "\"kaldığın yerden devam et\" ses hattını yeniden kuruyor");
  await p.context().close();
}

async function internet() {
  // Başlamış provada 25 sn internet yok
  let p = await ac({ hafiza: "evet" });
  await kes(p, "yok");
  await bekle(12000);
  let g = await gor(p);
  yaz("12 sn internetsiz: prova bekliyor", g.ekran === "ekran-canli" && g.durum === "baglaniyor", `${g.baglanti - 1} deneme`);
  await bekle(13000);
  await p.evaluate(() => (window.__ag = ""));
  await p.waitForFunction(() => window.__dinler(), null, { timeout: 20000 }).catch(() => {});
  await bekle(1500);
  await suruyor(p, "25 sn internetsiz kalan prova kendiliğinden sürüyor");
  const son = await p.evaluate(() => window.__kapilar[window.__kapilar.length - 1].u);
  yaz("yeniden bağlantı kaldığı yerden sürdürüyor", /devam=1/.test(son));
  // İkinci kopmada hak baştan sayılıyor, internet hiç gelmiyor
  await kes(p, "yok");
  const t0 = Date.now();
  const n0 = (await gor(p)).baglanti;
  await p.waitForSelector("#ekran-mesaj:not([hidden])", { timeout: 60000 }).catch(() => {});
  g = await gor(p);
  const sn = Math.round((Date.now() - t0) / 1000);
  yaz("internet hiç gelmezse altı denemeden sonra neden yazıyor", g.ekran === "ekran-mesaj" && /İnternetini kontrol/.test(g.metin) && g.baglanti - n0 === 6 && sn >= 36 && sn <= 42 && g.devam, `${sn} sn, ${g.baglanti - n0} deneme, ${g.metin.slice(0, 60)}`);
  await p.context().close();

  // Hiç açılmayan prova eskisi gibi 7 sn'de söylüyor
  p = await ac({ ag: "yok", basla: false });
  const t1 = Date.now();
  await p.waitForSelector("#ekran-mesaj:not([hidden])", { timeout: 60000 }).catch(() => {});
  g = await gor(p);
  yaz("baştan internet yoksa üç denemede söylüyor", /İnternetini kontrol/.test(g.metin) && g.baglanti === 4 && Date.now() - t1 < 11000, `${Math.round((Date.now() - t1) / 1000)} sn, ${g.baglanti} bağlantı`);
  await p.context().close();

  // Yanıt vermeyen ağ: bağlantı 10 sn'de bırakılıp yeniden deneniyor
  p = await ac();
  await kes(p, "delik");
  await bekle(4000);
  await p.evaluate(() => (window.__ag = ""));
  const t2 = Date.now();
  await p.waitForFunction(() => window.__dinler(), null, { timeout: 25000 }).catch(() => {});
  await bekle(1000);
  await suruyor(p, "yanıt vermeyen ağda takılıp kalmıyor", `, ${Math.round((Date.now() - t2) / 1000) + 4} sn`);
  await p.context().close();
}

(async () => {
  const delik = net.createServer((s) => s.on("error", () => {})).listen(DELIK, "127.0.0.1");
  await fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(AYAR), redirect: "manual" });
  tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  for (const [ad, is] of [["ekran", ekranKilidi], ["cikis", cikis], ["ses", sesKesintisi], ["internet", internet]]) if (!process.env.YALNIZ || process.env.YALNIZ === ad) await is();
  await tarayici.close();
  delik.close();
  console.log(kalan ? `KALDI: ${kalan}` : "HEPSİ GEÇTİ");
  process.exit(kalan ? 1 : 0);
})().catch((e) => { console.error("KALDI  hata", e); process.exit(1); });
