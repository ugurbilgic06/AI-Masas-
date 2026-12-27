// Atölyem uç durum denemeleri (yerel düzen): ilk ders, izin reddi, bağlantı kopması, arka plan, süre bitişi, geri tuşu, ses kesintisi.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/uc.mjs [ilk,izin,kopma,arka,cikis,kapatma,kota,geri,kesinti]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const ADRES = "http://127.0.0.1:5173/";
const YEREL = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const CIKTI = `${D}/uc`;
mkdirSync(CIKTI, { recursive: true });
const sadece = process.argv[2] ? process.argv[2].split(",") : null;
const calis = (ad) => !sadece || sadece.includes(ad);

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const cihaz = devices["iPhone 13"];
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok, ek });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};

async function tarayiciAc(izinli) {
  const args = ["--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"];
  if (izinli) args.unshift("--use-fake-ui-for-media-stream");
  return chromium.launch({ args });
}
async function sayfa(tarayici, izinli, onceki) {
  const ctx = await tarayici.newContext({
    ...cihaz,
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    permissions: izinli ? ["camera", "microphone"] : [],
  });
  if (onceki) await ctx.addInitScript(onceki);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|ERR_|404/.test(m.text()) && console.log("  KONSOL:", m.text()));
  return { ctx, page };
}
// 3.0: uygulama Keşfet'le açılır; onay ilk ders istenince gelir ve kabulden sonra hazırlık açılır.
const ilkKart = (page) => page.getByRole("button", { name: /Tığ işine ilk adım/ }).first();
async function gir(page) {
  await page.goto(ADRES);
  await derseGir(page);
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
}
async function derseGir(page) {
  await ilkKart(page).click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
}
async function hocayiCagir(page) {
  await page.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(1200);
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
}
const gizle = (page, g) =>
  page.evaluate((g) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => g });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (g ? "hidden" : "visible") });
    document.dispatchEvent(new Event("visibilitychange"));
  }, g);
const ekran = (page, ad) => page.screenshot({ path: `${CIKTI}/${ad}.png` });
async function ayar(alanlar) {
  const f = new URLSearchParams(alanlar);
  const r = await fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: f, redirect: "manual" });
  return r.status;
}

// 1) Kamera izni verilmezse
if (calis("izin")) {
  const t = await tarayiciAc(false);
  const { ctx, page } = await sayfa(t, false);
  try {
    await gir(page);
    await page.getByText("Kamera ve mikrofon izni gerekli.").waitFor({ timeout: 15000 });
    await page.getByText(/Kamera ve mikrofon izni olmadan canlı ders başlamaz/).waitFor();
    const dugme = await page.getByRole("button", { name: "Tekrar dene" }).isVisible();
    not("izin reddi → açıklamalı bitiş ekranı", dugme);
  } catch (e) {
    not("izin reddi → açıklamalı bitiş ekranı", false, e.message.split("\n")[0]);
  }
  await ekran(page, "1-izin");
  await ctx.close();
  await t.close();
}

const t = await tarayiciAc(true);

// İlk onay doğrudan hazırlığı açar. Derse girme ve hazırlıktan vazgeçme ayrı kurulumlarda denenir.
if (calis("ilk")) {
  const { ctx, page } = await sayfa(t, true);
  const adimlar = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname === "/api/adim") adimlar.push(u.searchParams.get("ad"));
  });
  try {
    await gir(page);
    const satir = page.locator(".kontrol-listesi li").first();
    await satir.getByText("Elinde olsun").waitFor({ timeout: 8000 });
    const p = (await (await fetch(`${YEREL}/api/projeler?k=2`)).json()).projeler.find((p) => p.id !== "serbest");
    not("onay → ilk projenin hazırlığı, ilk satırda malzemeler", (await page.locator(".hoca .proje-adi").textContent()) === p.baslik && (await satir.locator("small").allInnerTexts()).join() === p.malzemeler.slice(0, 3).join());
    await hocayiCagir(page);
    not("Hocayı çağır → canlı ders", await page.locator(".kontroller").isVisible());
    not("kısa yolun adımları birer kez gitti", adimlar.sort().join() === "basla,cagir,hazirlik,izin,onay,proje", adimlar.join());
  } catch (e) {
    not("ilk ders", false, e.message.split("\n")[0]);
  }
  await ctx.close();
}
if (calis("ilk")) {
  const { ctx, page } = await sayfa(t, true);
  try {
    await gir(page);
    await page.waitForFunction(() => document.querySelector(".canli video")?.videoWidth > 0);
    const izler = await page.locator(".canli video").evaluateHandle((v) => v.srcObject.getTracks());
    await page.getByRole("button", { name: "Başka bir proje seç" }).click();
    await page.getByText("İLK DERS İÇİN").waitFor({ timeout: 8000 });
    not("başka proje → ders sonu olmadan Keşfet", !(await page.locator(".ekran.son").count()));
    not("kamera ve mikrofon kapandı", await izler.evaluate((l) => l.map((i) => i.kind).sort().join() === "audio,video" && l.every((i) => i.readyState === "ended")));
    await page.reload();
    await page.getByText("İLK DERS İÇİN").waitFor({ timeout: 8000 });
    not("ikinci açılışta ders kendiliğinden açılmadı", !(await page.locator(".canli").count()));
    await derseGir(page);
    await page.getByRole("button", { name: "Hocayı çağır" }).waitFor();
    not("hiç ders yapmadan yeniden girince hazırlık yine malzemeleri gösterir", (await page.getByText("Elinde olsun").count()) === 1);
  } catch (e) {
    not("ilk dersten vazgeçme", false, e.message.split("\n")[0]);
  }
  await ctx.close();
}

// 2) Bağlantı kopması
if (calis("kopma")) {
  const { ctx, page } = await sayfa(t, true, () => {
    // __ileri(ms) saati ilerletir: 40 saniyelik deneme süresinin dolması beklenmez.
    let kayma = 0;
    const simdi = Date.now.bind(Date);
    Date.now = () => simdi() + kayma;
    window.__ileri = (ms) => void (kayma += ms);
  });
  const kanallar = [];
  let reddet = false;
  await page.routeWebSocket(/\/api\/canli/, (ws) => {
    if (reddet) {
      kanallar.push({ ws, red: true });
      ws.close();
      return;
    }
    const server = ws.connectToServer();
    kanallar.push({ ws, server, donus: new URL(ws.url()).searchParams.get("donus") });
  });
  const redler = () => kanallar.filter((k) => k.red).length;
  const kopar = async () => {
    const k = kanallar.at(-1);
    await k.ws.close();
    k.server?.close();
  };
  try {
    await gir(page);
    await hocayiCagir(page);
    await page.locator(".altyazi").waitFor({ timeout: 30000 });
    // 2a: tek kopma
    const once = kanallar.length;
    await kopar();
    const t0 = Date.now();
    let goruldu = false;
    try {
      await page.getByText("Bağlantı tazeleniyor").waitFor({ timeout: 3000 });
      goruldu = true;
      await ekran(page, "2-tazeleniyor");
    } catch {}
    await page.waitForFunction(() => !document.body.innerText.includes("Bağlantı tazeleniyor"), null, { timeout: 20000 });
    const sure = Date.now() - t0;
    const surdu = await page.locator(".kontroller").isVisible();
    not("tek kopma → kendiliğinden yeniden bağlandı", surdu && kanallar.length > once, `${sure} ms, ${kanallar.length - once} yeni kanal, "tazeleniyor" görüldü: ${goruldu}`);
    // hoca yeniden konuşuyor mu?
    try {
      await page.getByText("Hoca konuşuyor").waitFor({ timeout: 20000 });
      not("yeniden bağlanınca hoca konuşmaya devam ediyor", true);
    } catch {
      not("yeniden bağlanınca hoca konuşmaya devam ediyor", false);
    }
    // 2b: internet 9 saniye yok (asansör)
    await page.waitForFunction(() => !document.body.innerText.includes("Hoca konuşuyor"), null, { timeout: 15000 });
    reddet = true;
    await kopar();
    await page.getByText("Bağlantı koptu, yeniden kuruyorum").waitFor({ timeout: 12000 });
    await ekran(page, "3-internetsiz");
    await bekle(1500);
    reddet = false;
    await page.getByText("Hoca konuşuyor").waitFor({ timeout: 12000 });
    // Deneme mikrofonu bipler: söylenmiş söz sayılır, hoca ona yanıt verir. Sessiz bekleyen kullanıcı: donus.mjs.
    not("internet 9 saniye gidince ders sürüyor, hoca yanıt veriyor", redler() === 3 && kanallar.at(-1).donus === "ses", `${redler()} başarısız deneme`);
    // 2c: internet hiç gelmiyor
    await page.waitForFunction(() => !document.body.innerText.includes("Hoca konuşuyor"), null, { timeout: 15000 });
    reddet = true;
    const once2 = redler();
    await kopar();
    await bekle(8500);
    const surduruyor = await page.getByText("Bağlantı tazeleniyor").isVisible();
    await page.evaluate(() => window.__ileri(40_000));
    await page.getByText("Bağlantı koptu.", { exact: true }).waitFor({ timeout: 6000 });
    not("internet hiç gelmezse ders 40 saniye sonra bitiyor", surduruyor && redler() - once2 >= 4, `${redler() - once2} deneme`);
    await ekran(page, "3-kopma-bitis");
    // 2d: "Tekrar bağlan"
    reddet = false;
    const once3 = kanallar.length;
    await page.getByRole("button", { name: "Tekrar bağlan" }).click();
    await bekle(2500);
    const hazirlik = await page.getByRole("button", { name: /Hocayı çağır|Hoca bağlanıyor/ }).isVisible().catch(() => false);
    const canli = await page.locator(".kontroller").isVisible().catch(() => false);
    not("\"Tekrar bağlan\" derse geri döndürüyor", hazirlik || canli, `hazırlık: ${hazirlik}, canlı: ${canli}, yeni kanal: ${kanallar.length - once3}`);
    await ekran(page, "4-tekrar-baglan");
  } catch (e) {
    not("bağlantı kopması akışı", false, e.message.split("\n")[0]);
    await ekran(page, "2-hata");
  }
  await ctx.close();
}

// 3) Arka plana geçiş
if (calis("arka")) {
  const { ctx, page } = await sayfa(t, true);
  try {
    await gir(page);
    await hocayiCagir(page);
    await bekle(2000);
    await gizle(page, true);
    await bekle(5000);
    await gizle(page, false);
    await bekle(46000);
    const surdu = (await page.locator(".kontroller").isVisible()) && !(await page.getByText("Ders duraklatıldı.").isVisible());
    not("kısa süre arka planda kalınca ders sürüyor", surdu);
    await gizle(page, true);
    const t0 = Date.now();
    await page.getByText("Ders duraklatıldı.").waitFor({ timeout: 55000 });
    not("45 sn arka planda kalınca ders duruyor", true, `${Math.round((Date.now() - t0) / 1000)} sn`);
    await gizle(page, false);
    await ekran(page, "5-arka-plan");
  } catch (e) {
    not("arka plan akışı", false, e.message.split("\n")[0]);
    await ekran(page, "5-hata");
  }
  await ctx.close();
}

// 3b) Telefon arka plandaki uygulamayı uyutursa sayaçlar durur: 45 saniyeden uzun çıkışta dönünce kamera ve hoca kendiliğinden
// açılmamalı. Saat ileri alınır, sayaçlar işlemez. "zamanında": çıkış anında haber gelir; "geç": iOS çıkışı ve dönüşü ancak
// dönüşte haber verir (document.hidden false kalır); "sayaç": önce saniye sayacı işler, haber sonra gelir.
async function uzunCikis(sira, sn) {
  const ad = `uzun çıkış, ${sira}, ${sn} sn`;
  const { ctx, page } = await sayfa(t, true, () => {
    window.__ileri = 0;
    const asil = Date.now;
    Date.now = () => asil() + window.__ileri;
    window.__baglanti = [];
    window.__izler = [];
    const WS = window.WebSocket;
    window.WebSocket = class extends WS {
      constructor(u, ...x) {
        super(u, ...x);
        if (String(u).includes("/api/canli")) window.__baglanti.push(String(u));
      }
    };
    const m = navigator.mediaDevices;
    const al = m.getUserMedia.bind(m);
    m.getUserMedia = async (i) => {
      const a = await al(i);
      window.__izler.push(...a.getTracks());
      return a;
    };
  });
  const olay = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const ileri = () => page.evaluate((ms) => void (window.__ileri += ms), sn * 1000);
  try {
    await gir(page);
    await hocayiCagir(page);
    await bekle(4000);
    if (sira === "zamanında") {
      await gizle(page, true);
      await bekle(600);
      // Saatin ilerlemesi ile dönüş haberi aynı anda: arada sayaç işlemez.
      await page.evaluate((ms) => {
        window.__ileri += ms;
        Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
        document.dispatchEvent(new Event("visibilitychange"));
      }, sn * 1000);
    } else if (sira === "geç") {
      await page.evaluate((ms) => {
        window.__ileri += ms;
        document.dispatchEvent(new Event("visibilitychange"));
        document.dispatchEvent(new Event("visibilitychange"));
      }, sn * 1000);
    } else {
      await ileri();
      await bekle(1500);
      await olay();
    }
    await bekle(3500);
    const d = await page.evaluate(() => ({ baglanti: window.__baglanti.length, acik: window.__izler.filter((i) => i.readyState === "live").length, toplam: window.__izler.length }));
    const durdu = await page.getByText("Ders duraklatıldı.").isVisible();
    if (sn < 45) {
      not(`${ad}: ders sürüyor`, !durdu && (await page.locator(".kontroller").isVisible()) && d.acik >= 2, `${d.baglanti} bağlantı, ${d.acik}/${d.toplam} iz açık`);
    } else {
      not(`${ad}: ders duraklatıldı, hoca kendiliğinden bağlanmadı`, durdu && d.baglanti === 1, `${d.baglanti} bağlantı`);
      not(`${ad}: kamera ve mikrofon kapandı`, d.toplam > 0 && d.acik === 0, `${d.acik}/${d.toplam} iz açık`);
      const yazi = (await page.locator(".ekran.son").innerText()).match(/(\d+) DK/)?.[1];
      not(`${ad}: ara derse yazılmadı`, yazi === "1", `${yazi} dk`);
      await ekran(page, `5b-${sira}`);
      await page.getByRole("button", { name: "Kaldığın yerden devam et" }).first().click();
      await page.getByRole("button", { name: /Hocayı çağır|Derse devam/ }).first().waitFor({ timeout: 8000 }).catch(() => {});
      await bekle(1200);
      await page.getByRole("button", { name: /Hocayı çağır|Derse devam/ }).first().click();
      await page.locator(".kontroller").waitFor({ timeout: 15000 });
      const son = new URL((await page.evaluate(() => window.__baglanti)).at(-1)).searchParams;
      const ara = +son.get("dondu");
      not(`${ad}: dokununca sürdü, hoca arayı biliyor`, Math.abs(ara - sn) < 20, `dondu=${ara}`);
    }
  } catch (e) {
    not(ad, false, e.message.split("\n")[0]);
    await ekran(page, `5b-hata-${sira}`).catch(() => {});
  }
  await ctx.close();
}
// 3c) Android 15'ten beri sistem arka plandaki uygulamanın ağını kesiyor: orada kopan ders "internetini kontrol et" diye bitmemeli.
// Kısa çıkışta dönünce hemen bağlanır, 45 saniyeden uzun çıkışta "Ders duraklatıldı" yazar. Süreler gerçektir.
async function agsizCikis(sn) {
  const ad = `arka planda ağ kesik, ${sn} sn`;
  const { ctx, page } = await sayfa(t, true, () => {
    window.__agYok = false;
    window.__kanallar = [];
    const WS = window.WebSocket;
    window.WebSocket = class extends WS {
      constructor(u, ...x) {
        const canli = String(u).includes("/api/canli");
        super(canli && window.__agYok ? "ws://127.0.0.1:9/" : u, ...x);
        if (canli) window.__kanallar.push({ t: Date.now(), ws: this, agYok: window.__agYok });
      }
    };
  });
  try {
    await gir(page);
    await hocayiCagir(page);
    await bekle(4000);
    await gizle(page, true);
    await bekle(1000);
    await page.evaluate(() => {
      window.__agYok = true;
      window.__kanallar.forEach((k) => k.ws.close());
    });
    await bekle(sn * 1000);
    await page.evaluate(() => (window.__agYok = false));
    const donus = await page.evaluate(() => Date.now());
    await gizle(page, false);
    await bekle(3000);
    const k = await page.evaluate(() => window.__kanallar.map((k) => ({ t: k.t, agYok: k.agYok })));
    const bosuna = k.filter((x) => x.agYok).length;
    const yazi = await page.locator(".ekran.son").innerText().catch(() => "");
    if (sn < 45) {
      const ara = (k.find((x) => x.t >= donus)?.t ?? Infinity) - donus;
      not(`${ad}: dönünce hemen bağlandı, ders sürüyor`, !yazi && ara < 300 && (await page.locator(".kontroller").isVisible()), `${ara} ms sonra, arka planda ${bosuna} deneme`);
    } else not(`${ad}: ders duraklatıldı, internet suçlanmadı`, /Ders duraklatıldı\./.test(yazi) && !/[İi]nternet/.test(yazi) && !k.some((x) => x.t >= donus), `arka planda ${bosuna} deneme, ${yazi.replace(/\s+/g, " ").slice(0, 90)}`);
    await ekran(page, `5c-agsiz-${sn}`);
  } catch (e) {
    not(ad, false, e.message.split("\n")[0]);
    await ekran(page, `5c-hata-${sn}`).catch(() => {});
  }
  await ctx.close();
}
// 3d) Telefon arkadaki uygulamayı haber vermeden kapatabilir (Android uyuttuğu uygulamayı, iPhone belleği dolunca). Daha ilk
// adımdayken de kaldığı yer telefonda olmalı: ana ekranda kart çıkar, hoca karttan kaldığı yerden sürdürür.
async function kapatma() {
  const { ctx, page } = await sayfa(t, true);
  let kayit = "";
  try {
    await gir(page);
    await hocayiCagir(page);
    await page.locator(".altyazi").waitFor({ timeout: 30000 });
    await page.waitForFunction(() => !document.body.innerText.includes("Hoca konuşuyor"), null, { timeout: 20000 });
    await bekle(600);
    kayit = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  } catch (e) {
    not("kapatma: ders açıldı", false, e.message.split("\n")[0]);
  }
  await ctx.close();
  if (!kayit) return;
  const y = await sayfa(t, true, `if (!sessionStorage.getItem("k")) { sessionStorage.setItem("k", "1"); for (const [a, d] of ${kayit}) localStorage.setItem(a, d); }`);
  const baglanti = [];
  y.page.on("websocket", (w) => w.url().includes("/api/canli") && baglanti.push(new URL(w.url()).searchParams));
  try {
    await y.page.goto(ADRES);
    const kart = y.page.locator("section.devam");
    await kart.waitFor({ timeout: 15000 });
    const yazi = (await kart.innerText()).replace(/\s+/g, " ");
    const sayim = (await kart.locator(".devam-foto").first().getAttribute("title")) ?? "";
    not("kapatma: ilk adımda kapanan ders ana ekranda duruyor", /Kaldığın yer/i.test(yazi) && /0\/\d+ adım/i.test(sayim), `${yazi.slice(0, 80)} (${sayim})`);
    await ekran(y.page, "5d-kapatma");
    await y.page.getByRole("button", { name: "Derse devam et" }).first().click();
    await y.page.getByRole("button", { name: /Hocayı çağır|Derse devam/ }).first().waitFor({ timeout: 8000 });
    await bekle(1200);
    await y.page.getByRole("button", { name: /Hocayı çağır|Derse devam/ }).first().click();
    await y.page.locator(".kontroller").waitFor({ timeout: 15000 });
    not("kapatma: hoca arayı biliyor, kaldığı yerden sürdürüyor", baglanti.length === 1 && +baglanti[0].get("dondu") > 0 && baglanti[0].has("ders"), `dondu=${baglanti[0]?.get("dondu")}, ders=${baglanti[0]?.get("ders")}`);
  } catch (e) {
    not("kapatma: baştan açılınca derse dönülüyor", false, e.message.split("\n")[0]);
    await ekran(y.page, "5d-hata").catch(() => {});
  }
  await y.ctx.close();
}
if (calis("cikis")) await Promise.all([uzunCikis("zamanında", 35), uzunCikis("zamanında", 3 * 3600), uzunCikis("geç", 62), uzunCikis("sayaç", 62), agsizCikis(9), agsizCikis(52)]);
if (calis("kapatma")) await kapatma();

// 4) Ücretsiz süre biterse (yerel sunucuda süre 45 sn'ye iner, sonra geri alınır)
if (calis("kota")) {
  console.log("  ayar:", await ayar({ ucretsiz_sn: "45" }));
  const { ctx, page } = await sayfa(t, true);
  try {
    await gir(page);
    await hocayiCagir(page);
    const t0 = Date.now();
    let uyari = null;
    page
      .locator(".uyari")
      .first()
      .waitFor({ timeout: 60000 })
      .then(async () => {
        uyari = await page.locator(".uyari").first().innerText();
        await ekran(page, "6-kota-uyari");
      })
      .catch(() => {});
    await page.getByText("Deneme süren bitti.").waitFor({ timeout: 90000 });
    not("süre bitince bitiş ekranı", true, `${Math.round((Date.now() - t0) / 1000)} sn, uyarı: ${uyari ? JSON.stringify(uyari.slice(0, 90)) : "yok"}`);
    await ekran(page, "7-kota-bitis");
    await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
    await bekle(300);
    await ekran(page, "8-kota-masa");
    const hemen = await page.getByText("Deneme bitti", { exact: true }).isVisible();
    await bekle(2500);
    const sonra = await page.getByText("Deneme bitti", { exact: true }).isVisible();
    not("masada hemen \"Deneme bitti\" yazıyor", hemen && sonra, `hemen: ${hemen}, 2,5 sn sonra: ${sonra}`);
  } catch (e) {
    not("süre bitişi akışı", false, e.message.split("\n")[0]);
    await ekran(page, "7-hata");
  }
  console.log("  ayar geri:", await ayar({ ucretsiz_sn: "600" }));
  await ctx.close();
}

// 5) Android geri tuşu (Capacitor App eklentisi taklidi)
if (calis("geri")) {
  const { ctx, page } = await sayfa(t, true, () => {
    window.__geri = [];
    window.__kucuk = 0;
    window.Capacitor = {
      getPlatform: () => "android",
      Plugins: {
        App: {
          addListener: (ad, f) => {
            if (ad === "backButton") window.__geri.push(f);
            return Promise.resolve({ remove() {} });
          },
          minimizeApp: async () => {
            window.__kucuk++;
          },
        },
      },
    };
  });
  const bas = () => page.evaluate(() => window.__geri.forEach((f) => f()));
  try {
    await gir(page);
    await page.getByText("Elinde olsun").waitFor();
    await bas();
    await bekle(800);
    await page.locator(".ekran.proje").waitFor();
    not("geri tuşu: ilk hazırlık → proje sayfası", !(await page.locator(".ekran.son").count()));
    await bas();
    await bekle(500);
    not("geri tuşu: proje → Keşfet (ilk ders kartı)", await page.getByText("İLK DERS İÇİN").isVisible());
    await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
    await page.getByRole("dialog").waitFor();
    await bas();
    await bekle(600);
    not("geri tuşu: panel kapanır", !(await page.getByRole("dialog").isVisible().catch(() => false)));
    await derseGir(page);
    await hocayiCagir(page);
    await bas();
    await page.getByText(/Ders bitti|adım ilerledin|Hazır olduğunda/i).first().waitFor({ timeout: 8000 });
    not("geri tuşu: derste → ders sonu", true);
    await ekran(page, "9-geri-ders-sonu");
    // 2.0 yığını: ders sonu → dersin açıldığı proje → Keşfet → uygulama küçülür.
    await bas();
    await bekle(500);
    not("geri tuşu: ders sonu → proje", await page.getByText("Malzemeler").first().isVisible());
    await bas();
    await bekle(500);
    not("geri tuşu: proje → Keşfet", await page.getByText("Şu an öne çıkanlar").isVisible());
    await bas();
    await bekle(500);
    const kucuk = await page.evaluate(() => window.__kucuk);
    not("geri tuşu: Keşfet'te uygulamayı küçültür", kucuk === 1, `küçültme: ${kucuk}`);
  } catch (e) {
    not("geri tuşu akışı", false, e.message.split("\n")[0]);
    await ekran(page, "9-hata");
  }
  await ctx.close();
}

// 6) Telefon sesi ve kamerayı keserse (arama, Siri, uygulama değişimi; iPhone'da görülen hâllerin taklidi)
if (calis("kesinti")) {
  const { ctx, page } = await sayfa(t, true, () => {
    window.__izler = [];
    window.__giden = {};
    window.__kapanan = 0;
    const md = navigator.mediaDevices;
    const al = md.getUserMedia.bind(md);
    md.getUserMedia = async (k) => {
      if (window.__gorusme) throw new DOMException("görüşme sürüyor", "NotReadableError");
      const a = await al(k);
      window.__izler.push(...a.getTracks());
      return a;
    };
    // Görüşme sürerken ses bağlamı askıdadır ve sürdürülemez.
    const AC = window.AudioContext;
    window.AudioContext = class extends AC {
      constructor(o) {
        super(o);
        window.__ses = this;
        if (window.__gorusme) void super.suspend();
      }
      async resume() {
        if (!window.__gorusme) return super.resume();
      }
    };
    const WS = window.WebSocket;
    window.WebSocket = class extends WS {
      constructor(u, p) {
        super(u, p);
        if (String(u).includes("/api/canli")) this.addEventListener("close", () => window.__kapanan++);
      }
      send(d) {
        try {
          const x = JSON.parse(d).type;
          window.__giden[x] = (window.__giden[x] || 0) + 1;
        } catch {}
        return super.send(d);
      }
    };
  });
  const giden = () => page.evaluate(() => ({ ses: window.__giden.ses || 0, kare: window.__giden.kare || 0 }));
  /** sn saniye içinde hocaya yeni ses ve kare gitti mi. */
  const akiyor = async (sn) => {
    const o = await giden();
    let g = o;
    for (const son = Date.now() + sn * 1000; Date.now() < son && (g.ses - o.ses < 10 || g.kare <= o.kare); g = await giden()) await bekle(300);
    return { ok: g.ses - o.ses >= 10 && g.kare > o.kare, ek: `${g.ses - o.ses} ses, ${g.kare - o.kare} kare` };
  };
  try {
    await gir(page);
    await hocayiCagir(page);
    const once = await akiyor(25);
    not("ders sürerken hocaya ses ve kare gidiyor", once.ok, once.ek);

    // 6a: sistem mikrofonu ve kamerayı bitirdi
    await page.evaluate(() => window.__izler.forEach((x) => x.stop()));
    const acik = await page
      .waitForFunction(() => window.__izler.filter((x) => x.readyState === "live").map((x) => x.kind).sort().join() === "audio,video", null, { timeout: 15000 }) // prettier-ignore
      .then(() => true, () => false); // prettier-ignore
    not("biten mikrofon ve kamera yeniden açılıyor", acik);
    const a1 = await akiyor(25);
    not("yeniden açılınca hocaya ses ve kare gidiyor", a1.ok, a1.ek);

    // 6b: görüşme uzun sürüyor: ses saati durdu, hoca bekletilir
    const kapanan = await page.evaluate(() => ((window.__gorusme = true), void window.__ses.suspend(), window.__kapanan));
    const t0 = Date.now();
    await page.getByText(/^Ses kesildi/).waitFor({ timeout: 40000 });
    not("ses 20 saniye dönmezse hoca bekliyor, bağlantı kapanıyor", (await page.evaluate(() => window.__kapanan)) > kapanan, `${Math.round((Date.now() - t0) / 1000)} sn`);
    await ekran(page, "10-ses-kesildi");
    // 6c: görüşme bitti
    await page.evaluate(() => (window.__gorusme = false));
    await page.waitForFunction(() => window.__ses.state === "running", null, { timeout: 30000 });
    await bekle(2500);
    await page.getByRole("button", { name: "Devam et" }).click({ timeout: 2000 }).catch(() => {}); // sesle kendiliğinden dönmüş olabilir
    await page.locator(".kontroller").waitFor({ timeout: 15000 });
    const a2 = await akiyor(25);
    not("görüşme bitince ders kaldığı yerden sürüyor", a2.ok, a2.ek);

    // 6d: başka uygulamaya bakıp dönmek (kamera ve mikrofon arka planda bitti)
    await gizle(page, true);
    await page.evaluate(() => window.__izler.forEach((x) => x.stop()));
    await bekle(6000);
    await gizle(page, false);
    const a3 = await akiyor(25);
    not("uygulamaya dönünce hocaya ses ve kare gidiyor", a3.ok, a3.ek);
  } catch (e) {
    not("ses kesintisi akışı", false, e.message.split("\n")[0]);
    await ekran(page, "10-hata");
  }
  await ctx.close();
}

await t.close();
console.log("\nÖZET:", sonuc.filter((s) => s.ok).length, "/", sonuc.length, "geçti");
