// Mantia canlı okuma uç durumları (yerel düzen): kamera izni yok, bağlantı kopması, telefon görüşmesi, arka plana geçiş ve kaldığın yerden devam, ücretsiz süre
// bitişi, Android geri tuşu, iPhone'da satın alma, mağazanın yaş sinyali. Kahve okumasıyla, sahte kamera ve mikrofonla, sahte modelle.
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/uc.mjs [izin,kopma,sessiz,kesinti,arka,uyku,kota,geri,satis,yas]
// Yerel sunucuda deneme boyunca ağ başına günlük sınır kaldırılır, ücretsiz süre 10 dk olur; sonunda varsayılana döner.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire("/opt/");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }

const ADRES = process.env.EKRAN_ADRES || "http://127.0.0.1:5173/";
const YEREL = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const MODEL = "http://127.0.0.1:8790";
const D = process.env.MANTIA_DENEME || "/tmp/mantia-deneme"; // baslat.sh ile aynı klasör
const CIKTI = `${D}/uc`;
mkdirSync(CIKTI, { recursive: true });
const sadece = process.argv[2] ? process.argv[2].split(",") : null;
const calis = (ad) => !sadece || sadece.includes(ad);
const VARSAYILAN = { ucretsiz_sn: "180", ip_gunluk_sn: "900" }; // sunucu/worker.js AYAR_VARSAYILAN ile aynı

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok, ek });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};

async function ayar(alanlar) {
  const r = await fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  return r.status;
}
async function tarayiciAc(izinli) {
  const args = ["--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"];
  if (izinli) args.unshift("--use-fake-ui-for-media-stream");
  return chromium.launch({ args });
}
/** Her senaryo yeni bir cihazdır (kendi ücretsiz süresi); ilk açılış ve profil hazır gelir. */
async function sayfa(tarayici, izinli, onceki) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "en-US",
    timezoneId: "Europe/London",
    permissions: izinli ? ["camera", "microphone"] : [],
  });
  await ctx.addInitScript((t) => {
    if (localStorage.getItem("mantia")) return;
    localStorage.setItem("mantia", JSON.stringify({
      cihaz: "uc-deneme-" + t + "-" + Math.random().toString(36).slice(2, 8),
      ayar: { kamera: "environment", kulaklik: false, rehber: "selene" },
      onay: { t, surum: 1 },
      profil: { ad: "Ava", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } },
    }));
  }, Date.now());
  if (onceki) await ctx.addInitScript(onceki);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|ERR_|404|NotAllowedError|Permission/.test(m.text()) && console.log("  KONSOL:", m.text().slice(0, 200)));
  await page.goto(ADRES);
  await page.locator(".oku .gok").waitFor({ timeout: 15000 });
  return { ctx, page };
}
const ekranAdi = (page) => page.evaluate(() => window.__mantia?.ui?.ekran);
const hal = (page) => page.evaluate(() => window.__mantia?.okuma?.etkin?.hal ?? null);
const canliBekle = (page, ms) => page.waitForFunction(() => window.__mantia?.okuma?.etkin?.hal === "canli", null, { timeout: ms });
const ekran = (page, ad) => page.screenshot({ path: `${CIKTI}/${ad}.png` });

/** Oku → Kahve fincanı kartı → hazırlık ekranı. */
async function kahveHazirlik(page) {
  await page.locator(".turler").getByRole("button", { name: /Coffee cup/ }).click();
  await page.waitForFunction(() => window.__mantia?.ui?.ekran === "hazirlik", null, { timeout: 8000 });
}
/** Hazırlıktan canlı ekrana geçer (kamera açılır, rehber henüz çağrılmadı). */
async function okumayaGir(page) {
  await kahveHazirlik(page);
  await page.locator(".hazirlik button.baslat").click();
  await page.waitForFunction(() => window.__mantia?.ui?.ekran === "okuma" || window.__mantia?.ui?.ekran === "son", null, { timeout: 10000 });
}
async function yarimaDon(page) {
  const kimlik = await page.evaluate(() => window.__mantia.kayit.devam?.kimlik);
  await page.getByRole("button", { name: "Continue your reading Camera and voice", exact: true }).click();
  const baslat = page.locator(".hazirlik").getByRole("button", { name: "Continue with Selene", exact: true });
  await baslat.waitFor({ timeout: 5000 });
  not("devam: hazırlıkta aynı kayıt, canlı oturum henüz yok", !!kimlik && await page.evaluate((id) => {
    const m = window.__mantia;
    return m.ui.ekran === "hazirlik" && m.ui.hazirlik.devam?.kimlik === id && !m.okuma.etkin;
  }, kimlik));
  await baslat.click();
  await page.waitForSelector(".canli .ana-dugme", { timeout: 20000 });
  not("devam: canlı ekrana aynı kimlikle geçti", await page.evaluate((id) => window.__mantia.okuma.kimlik === id, kimlik));
}
async function rehberiCagir(page) {
  const d = page.getByRole("button", { name: "Call Selene" });
  await d.waitFor({ timeout: 20000 });
  await bekle(1200);
  await d.click();
  await canliBekle(page, 20000);
}
const gizle = (page, g) =>
  page.evaluate((g) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => g });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (g ? "hidden" : "visible") });
    document.dispatchEvent(new Event("visibilitychange"));
  }, g);

console.log("  ayar:", await ayar({ ucretsiz_sn: "600", ip_gunluk_sn: "100000" }));
// Sahte model her 3. konuşmada bekleme zamanlayıcısı kurar; bekleme hâlinde süre işlemez ve bağlantı kapanır.
// Bu denemeler canlı hâli ölçtüğü için bekleme kapatılır (bekleme hâli ekran.mjs'de çekilir).
await fetch(`${MODEL}/ayar?bekle=0`).catch(() => {});

try {
  // 1) Kamera izni verilmezse
  if (calis("izin")) {
    const t = await tarayiciAc(false);
    const { ctx, page } = await sayfa(t, false);
    try {
      await okumayaGir(page);
      await page.getByText("Mantia needs camera and microphone access.").waitFor({ timeout: 15000 });
      const tekrar = await page.getByRole("button", { name: "Try again" }).isVisible();
      const aciklama = await page.getByText(/Allow both for Mantia in your phone's settings/).isVisible();
      not("izin yok → açıklamalı bitiş ekranı, \"Try again\"", tekrar && aciklama);
      await ekran(page, "1-izin");
      await page.getByRole("button", { name: "Try again" }).click();
      await bekle(600);
      not("\"Try again\" okuma öncesine döner", (await ekranAdi(page)) === "hazirlik");
    } catch (e) {
      not("izin reddi akışı", false, e.message.split("\n")[0]);
      await ekran(page, "1-hata");
    }
    await ctx.close();
    await t.close();
  }

  const t = await tarayiciAc(true);

  // 2) Bağlantı kopması
  if (calis("kopma")) {
    const { ctx, page } = await sayfa(t, true);
    const kanallar = [];
    let reddet = false;
    await page.routeWebSocket(/\/api\/canli/, (ws) => {
      if (reddet) {
        kanallar.push({ ws, red: true });
        ws.close();
        return;
      }
      kanallar.push({ ws, server: ws.connectToServer() });
    });
    try {
      // WebSocket yönlendirmesi sayfa açılırken yerleşir: yönlendirme kurulduktan sonra sayfa yeniden yüklenir.
      await page.reload();
      await page.locator(".oku .gok").waitFor({ timeout: 15000 });
      await okumayaGir(page);
      await rehberiCagir(page);
      await page.locator(".altyazi").first().waitFor({ timeout: 30000 });
      // 2a: tek kopma
      const once = kanallar.length;
      const son = kanallar.at(-1);
      await son.ws.close();
      son.server?.close();
      const t0 = Date.now();
      let goruldu = false;
      try {
        await page.getByText("Reconnecting").first().waitFor({ timeout: 3000 });
        goruldu = true;
        await ekran(page, "2-yeniden-baglaniyor");
      } catch {}
      await canliBekle(page, 20000).catch(() => {});
      const surdu = (await hal(page)) === "canli";
      not("tek kopma → kendiliğinden yeniden bağlandı", surdu && kanallar.length > once, `${Date.now() - t0} ms, ${kanallar.length - once} yeni kanal, "Reconnecting" görüldü: ${goruldu}`);
      try {
        await page.getByText("Selene is speaking").first().waitFor({ timeout: 25000 });
        not("yeniden bağlanınca rehber konuşmaya devam ediyor", true);
      } catch {
        not("yeniden bağlanınca rehber konuşmaya devam ediyor", false);
      }
      // 2a2: internet yokken dolan zamanlayıcı; ilk iki deneme reddedilir, rehber haberi yine de alır
      reddet = true;
      await page.evaluate(() => window.__mantia.okuma.etkin.zamanlayiciKur(0.03, "Let the cup cool", false));
      const kopan = kanallar.at(-1);
      await kopan.ws.close();
      kopan.server?.close();
      await bekle(4600);
      reddet = false;
      await canliBekle(page, 20000).catch(() => {});
      const adres = new URL(kanallar.at(-1).ws.url()).searchParams;
      not("internet yokken dolan zamanlayıcıyı rehber öğrenir", !kanallar.at(-1).red && adres.get("uyandi") === "Let the cup cool", `uyandi=${adres.get("uyandi")}, ${kanallar.filter((k) => k.red).length} ret`);
      const redOnce = kanallar.filter((k) => k.red).length;
      // 2b: kalıcı kopma
      reddet = true;
      const son2 = kanallar.at(-1);
      const t1 = Date.now();
      await son2.ws.close();
      son2.server?.close();
      await page.getByText("The connection dropped.").waitFor({ timeout: 60000 });
      const redler = kanallar.filter((k) => k.red).length - redOnce;
      not("kalıcı kopma → 40 sn'de 7 denemeden sonra bitiş ekranı", redler === 7, `${redler} deneme, ${Date.now() - t1} ms`);
      await ekran(page, "3-kopma-bitis");
      // 2c: okuma başlamıştı: "Continue where you left off" ile aynı okuma, internet gelince kaldığı yerden bağlanır
      reddet = false;
      await page.getByRole("button", { name: "Continue where you left off" }).click();
      await page.getByText("Welcome back").waitFor({ timeout: 15000 });
      const surdur = page.getByRole("button", { name: "Continue with Selene" });
      await surdur.waitFor({ timeout: 20000 });
      await bekle(1200);
      await surdur.click();
      await canliBekle(page, 20000).catch(() => {});
      const canli = (await hal(page)) === "canli";
      not("kopan okuma \"Continue where you left off\" ile sürüyor", canli, `canlı: ${canli}`);
      await ekran(page, "4-tekrar");
    } catch (e) {
      not("bağlantı kopması akışı", false, e.message.split("\n")[0]);
      await ekran(page, "2-hata");
    }
    await ctx.close();
  }

  // 2d) Ağ değişti: bağlantı açık görünür ama iki yönde de hiçbir şey geçmez. Uygulama sunucunun sustuğunu fark edip
  //     yeniden bağlanır; rehberin sözü sürer.
  if (calis("sessiz")) {
    const { ctx, page } = await sayfa(t, true);
    const kanallar = [];
    let olu = false;
    await page.routeWebSocket(/\/api\/canli/, (ws) => {
      const no = kanallar.length;
      const server = ws.connectToServer();
      const k = { gelen: [], giden: [], t: Date.now() };
      kanallar.push(k);
      const oldu = () => olu && no === 0;
      ws.onMessage((m) => { k.giden.push(String(m).slice(0, 40)); if (!oldu()) server.send(m); });
      server.onMessage((m) => { if (oldu()) return; k.gelen.push(String(m).slice(0, 40)); ws.send(m); });
    });
    try {
      await page.reload();
      await page.locator(".oku .gok").waitFor({ timeout: 15000 });
      await okumayaGir(page);
      await rehberiCagir(page);
      await page.locator(".altyazi").first().waitFor({ timeout: 30000 });
      await bekle(9500);
      const ilk = kanallar[0];
      not("bağlantı 8 sn'de bir yoklanır, sunucu yanıt verir", ilk.giden.some((x) => /"ping"/.test(x)) && ilk.gelen.some((x) => /mantia\.nabiz/.test(x)), JSON.stringify([ilk.giden.filter((x) => /ping/.test(x)).length, ilk.gelen.filter((x) => /nabiz/.test(x)).length]));
      olu = true;
      const t0 = Date.now();
      while (kanallar.length < 2 && Date.now() - t0 < 40000) await bekle(200);
      const sure = Date.now() - t0;
      await canliBekle(page, 15000).catch(() => {});
      not("sessizce ölen bağlantı 20-25 sn'de yenilenir", kanallar.length === 2 && sure > 15000 && sure < 26000 && (await hal(page)) === "canli", `${sure} ms, ${kanallar.length} kanal, ${await hal(page)}`);
      await page.getByText("Selene is speaking").first().waitFor({ timeout: 25000 });
      not("yenilenen bağlantıda rehber konuşur", true);
    } catch (e) {
      not("sessiz kopma akışı", false, e.message.split("\n")[0]);
      await ekran(page, "2d-hata");
    }
    await ctx.close();
  }

  // 3) Telefon görüşmesi, Siri: sistem mikrofonu ve kamerayı bitirir, ses saatini durdurur. Uygulama ikisini yeniden açar;
  // ses gelmezken rehber bekler (dakikalar işlemez), görüşme bitince Continue ile sürer.
  if (calis("kesinti")) {
    const { ctx, page } = await sayfa(t, true, () => {
      window.__giden = {};
      const asil = WebSocket.prototype.send;
      WebSocket.prototype.send = function (d) {
        try {
          const { type } = JSON.parse(d);
          window.__giden[type] = (window.__giden[type] || 0) + 1;
        } catch {}
        return asil.call(this, d);
      };
    });
    const izler = () => page.evaluate(() => window.__mantia.okuma.etkin.kamera.akis.getTracks().filter((x) => x.readyState === "live").map((x) => x.kind).sort().join());
    /** Rehbere yeni ses ve kare gidiyor mu (rehber konuşurken mikrofon gönderilmez: sözünün bitmesi beklenir). */
    const gidiyor = async () => {
      const once = await page.evaluate(() => ({ ...window.__giden }));
      await page.waitForFunction((o) => (window.__giden.ses || 0) > (o.ses || 0) + 5 && (window.__giden.kare || 0) > (o.kare || 0), once, { timeout: 60000 }).catch(() => {});
      const s = await page.evaluate(() => ({ ...window.__giden }));
      return { ses: (s.ses || 0) - (once.ses || 0), kare: (s.kare || 0) - (once.kare || 0) };
    };
    try {
      await okumayaGir(page);
      await rehberiCagir(page);
      await page.locator(".altyazi").first().waitFor({ timeout: 30000 });
      const t0 = Date.now();
      await page.evaluate(() => window.__mantia.okuma.etkin.kamera.akis.getTracks().forEach((x) => x.stop()));
      not("mikrofon ve kamera bitti", (await izler()) === "");
      for (let i = 0; i < 40 && (await izler()) !== "audio,video"; i++) await bekle(250);
      not("biten mikrofon ve kamera kendiliğinden yeniden açıldı", (await izler()) === "audio,video", `${Date.now() - t0} ms, hâl: ${await hal(page)}`);
      const g = await gidiyor();
      not("yeniden açılan mikrofondan ses, kameradan kare gidiyor", g.ses > 5 && g.kare > 0, JSON.stringify(g));

      // Görüşme sürüyor: ses bağlamı duruyor, sürdürme isteği dönmüyor.
      await page.evaluate(() => {
        const { ctx } = window.__mantia.okuma.etkin.ses;
        window.__eskiCtx = ctx;
        void ctx.suspend();
        ctx.resume = () => new Promise(() => {});
      });
      const t1 = Date.now();
      await page.waitForFunction(() => window.__mantia.okuma.etkin?.hal === "bekliyor", null, { timeout: 15000 });
      not("ses kesilince rehber bekliyor (dakikalar durur)", await page.getByText("You left the app, so I paused your guide").isVisible(), `${Date.now() - t1} ms`);
      await ekran(page, "3b-gorusme-mola");
      await page.waitForFunction(() => { const c = window.__mantia.okuma.etkin.ses.ctx; return c !== window.__eskiCtx && c.state === "running"; }, null, { timeout: 20000 });
      not("ses bağlamı yenilendi", true, `${Date.now() - t1} ms`);
      const sesOnce = await page.evaluate(() => window.__giden.ses || 0);
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await canliBekle(page, 20000);
      await page.waitForFunction(() => window.__mantia.okuma.etkin.ses.caliyor, null, { timeout: 20000 });
      not("Continue ile rehber yeniden duyuluyor", true);
      const g2 = await gidiyor();
      not("görüşmeden sonra ses ve kare gidiyor", g2.ses > 5 && g2.kare > 0, `${JSON.stringify(g2)} (önce ${sesOnce})`);
      await bekle(5000);
      not("okuma sürüyor, yeniden beklemeye geçmedi", (await hal(page)) === "canli", `hâl: ${await hal(page)}`);
    } catch (e) {
      not("telefon görüşmesi akışı", false, e.message.split("\n")[0]);
      await ekran(page, "3b-hata");
    }
    await ctx.close();
  }

  // 4) Arka plana geçiş (Uğur 21 Ara): rehber hemen bekler (dakikalar durur), kısa sürede dönülünce Continue ile sürer;
  // 45 sn'den uzun kalınca okuma kaydedilip biter ve 30 dk boyunca "Continue where you left off" ile kaldığı yerden sürer.
  if (calis("arka")) {
    const { ctx, page } = await sayfa(t, true);
    try {
      await okumayaGir(page);
      await rehberiCagir(page);
      await page.locator(".altyazi").first().waitFor({ timeout: 30000 });
      await bekle(4000);
      await gizle(page, true);
      await bekle(1500);
      const h1 = await hal(page);
      not("arka plana geçince rehber hemen bekler (dakikalar durur)", h1 === "bekliyor", `hâl: ${h1}`);
      await bekle(3500);
      await gizle(page, false);
      await page.getByText("You left the app, so I paused your guide").waitFor({ timeout: 5000 });
      await ekran(page, "5a-arka-mola");
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await canliBekle(page, 20000);
      not("kısa sürede dönünce Continue ile sürüyor", (await hal(page)) === "canli");
      await bekle(2000);
      // Yavaş telefonda iki olay da dönüşten sonra gelir: ikisinde de sayfa görünürdür.
      await page.evaluate(() => { for (let i = 0; i < 2; i++) document.dispatchEvent(new Event("visibilitychange")); });
      await bekle(500);
      const h2 = await page.evaluate(() => [window.__mantia.okuma.etkin?.hal, window.__mantia.okuma.etkin?.molaNedeni].join());
      not("çıkış olayı dönüşte gelirse de rehber bekler", h2 === "bekliyor,arka_plan", h2);
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await canliBekle(page, 20000);
      await bekle(3000);
      await gizle(page, true);
      const t0 = Date.now();
      await page.getByText("The reading ended while you were away.").waitFor({ timeout: 55000 });
      not("45 sn arka planda kalınca okuma kaydedilip biter", true, `${Math.round((Date.now() - t0) / 1000)} sn`);
      await gizle(page, false);
      const devamDugme = page.getByRole("button", { name: "Continue where you left off" });
      not("bitiş ekranında \"Continue where you left off\"", await devamDugme.isVisible());
      const kayit = await page.evaluate(() => {
        const d = JSON.parse(localStorage.getItem("mantia") || "{}").devam;
        return d ? { iz: d.iz.length, bitti: d.bitti, tur: d.tur, rehber: d.rehber } : null;
      });
      not("devam kaydı telefonda (iz, bitti, tür, rehber)", !!kayit && kayit.iz > 0 && kayit.bitti === true && kayit.tur === "kahve" && kayit.rehber === "selene", JSON.stringify(kayit));
      await ekran(page, "5b-arka-bitis");
      await page.locator(".eylemler").getByRole("button", { name: "Back to readings" }).click();
      await page.getByText("Continue your reading").waitFor({ timeout: 5000 });
      not("Oku'da devam kartı", true);
      await ekran(page, "5c-oku-devam");
      await yarimaDon(page);
      await page.getByText("Welcome back").waitFor({ timeout: 15000 });
      const d = page.getByRole("button", { name: "Continue with Selene" });
      await d.waitFor({ timeout: 20000 });
      await bekle(1200);
      await ekran(page, "5d-tekrar-hos-geldin");
      await d.click();
      await canliBekle(page, 20000);
      await bekle(1500);
      const gunluk = (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
      const donus = gunluk.filter((x) => x.includes("donus-notu")).at(-1) || "";
      const selam = gunluk.filter((x) => x.includes("response.create")).at(-1) || "";
      not("devam: rehber izi bilerek, selamlamadan döner", /ozet=[1-9]\d*satir/.test(donus) && /come back to continue/.test(selam), `${donus.slice(-80)} | ${selam.slice(-90)}`);
      await bekle(2500);
      await page.getByRole("button", { name: "End reading" }).first().click();
      await page.waitForFunction(() => window.__mantia?.ui?.ekran === "son", null, { timeout: 10000 });
      const defter = await page.evaluate(() => (JSON.parse(localStorage.getItem("mantia") || "{}").defter || []).filter((k) => k.tur === "kahve").length);
      not("devam eden okuma defterde tek kayıt", defter <= 1, `${defter} kahve kaydı`);
      await ekran(page, "5e-devam-bitis");
    } catch (e) {
      not("arka plan ve devam akışı", false, e.message.split("\n")[0]);
      await ekran(page, "5-hata");
    }
    await ctx.close();
  }

  // 4a) Android 15'ten beri sistem arkadaki uygulamanın ağını keser. Bağlanırken çıkılırsa denemeler orada tüketilip okuma
  // "internetini kontrol et" diye bitmemeli; dönünce hemen bağlanmalı.
  if (calis("arka")) {
    const { ctx, page } = await sayfa(t, true);
    let kesik = false;
    let denenen = 0;
    await page.routeWebSocket(/\/api\/canli/, (ws) => {
      denenen++;
      if (kesik) ws.close();
      else ws.connectToServer();
    });
    try {
      await page.reload(); // yönlendirme sayfa açılırken yerleşir
      await page.locator(".oku .gok").waitFor({ timeout: 15000 });
      await okumayaGir(page);
      const d = page.getByRole("button", { name: "Call Selene" });
      await d.waitFor({ timeout: 20000 });
      await bekle(1200);
      kesik = true;
      await gizle(page, true);
      await d.click();
      await bekle(9000);
      const h = await hal(page);
      not("bağlanırken çıkılınca denemeler arkada tüketilmez", h === "baglaniyor" && denenen === 1, `hâl: ${h}, ${denenen} deneme`);
      kesik = false;
      await gizle(page, false);
      await canliBekle(page, 6000);
      not("dönünce hemen bağlanır", denenen === 2, `${denenen} deneme`);
    } catch (e) {
      not("bağlanırken uygulamadan çıkış", false, e.message.split("\n")[0]);
      await ekran(page, "5g-hata");
    }
    await ctx.close();
  }

  // 4b) Telefon uygulamayı uyutunca sayaçlar işlemez, yalnız saat ilerler: 45 sn kuralına dönüşte ve saniye sayacında da
  // bakılır. Kimse dokunmadan kamera ve rehber açılmaz, ara okuma süresine yazılmaz. Rehberi bekletip kalkan kişinin
  // okuması 10 dk sonra kapanır.
  if (calis("uyku")) {
    const { ctx, page } = await sayfa(t, true);
    const uyut = (sn) => page.evaluate((sn) => { const g = (window.__saat ??= Date.now.bind(Date)); window.__ileri = (window.__ileri || 0) + sn * 1000; Date.now = () => g() + window.__ileri; }, sn);
    const olay = (gizli) => page.evaluate((gizli) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => gizli });
      document.dispatchEvent(new Event("visibilitychange"));
    }, gizli);
    const durum = () => page.evaluate(() => {
      const m = window.__mantia;
      return { ekran: m.ui.ekran, kod: m.okuma.sonuc?.kod, dk: m.okuma.sonuc?.sureDk, izler: window.__izler?.filter((x) => x.readyState === "live").length };
    });
    try {
      await page.evaluate(() => {
        const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        window.__izler = [];
        navigator.mediaDevices.getUserMedia = async (k) => { const a = await g(k); window.__izler.push(...a.getTracks()); return a; };
        window.__ekran = [];
        const request = async () => {
          const k = { released: false, release: async () => { k.released = true; window.__ekran.push("bıraktı"); } };
          window.__ekran.push("tuttu");
          return k;
        };
        Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
      });
      const ekranKilidi = () => page.evaluate(() => window.__ekran.join());
      const basla = async (devam) => {
        if (devam) {
          await page.locator(".eylemler").getByRole("button", { name: "Back to readings" }).click();
          await yarimaDon(page);
          await page.getByRole("button", { name: "Continue with Selene" }).click({ timeout: 20000 });
        } else {
          await okumayaGir(page);
          await rehberiCagir(page);
        }
        await canliBekle(page, 20000);
        await bekle(2500);
      };
      const bitti = async (ad) => {
        await page.waitForFunction(() => window.__mantia?.ui?.ekran === "son", null, { timeout: 5000 }).catch(() => {});
        await bekle(400);
        const d = await durum();
        not(ad, d.ekran === "son" && d.kod === "arka_plan" && d.dk <= 2 && d.izler === 0, JSON.stringify(d));
      };
      const once = await ekranKilidi();
      await basla(false);
      const okurken = await ekranKilidi();
      await olay(true);
      await uyut(180);
      await olay(false);
      await bitti("uyuyan telefon: dönüşte okuma kapalı, kamera ve mikrofon kapalı, ara süreye yazılmaz");
      const sonra = await ekranKilidi();
      not("ekran yalnız okumada açık tutulur", once === "" && okurken === "tuttu" && sonra === "tuttu,bıraktı", `önce "${once}", okurken "${okurken}", sonra "${sonra}"`);
      await basla(true);
      await uyut(180);
      await bitti("çıkış haberi hiç gelmezse saniye sayacı fark eder");
      await basla(true);
      await page.evaluate(() => window.__mantia.okuma.etkin.beklemeyeAl());
      await bekle(1200);
      for (let i = 0; i < 16; i++) { await uyut(40); await bekle(1050); if ((await durum()).ekran === "son") break; if (i === 12) not("9 dakikalık mola okumayı kapatmaz", (await hal(page)) === "bekliyor", await hal(page)); }
      await bitti("bekletilip bırakılan okuma 10 dakika sonra kapanır");
    } catch (e) {
      not("uyuyan telefon akışı", false, e.message.split("\n")[0]);
      await ekran(page, "5f-hata");
    }
    await ctx.close();
  }

  // 5) Ücretsiz süre biterse (yerel sunucuda süre 45 sn'ye iner)
  if (calis("kota")) {
    console.log("  ayar:", await ayar({ ucretsiz_sn: "45" }));
    const { ctx, page } = await sayfa(t, true);
    try {
      await page.reload();
      await page.locator(".oku .gok").waitFor();
      await okumayaGir(page);
      await rehberiCagir(page);
      const t0 = Date.now();
      let uyari = null;
      page.locator(".uyari").first().waitFor({ timeout: 60000 }).then(async () => {
        uyari = await page.locator(".uyari").first().innerText().catch(() => null);
        await ekran(page, "6-kota-uyari");
      }).catch(() => {});
      await page.getByText("Your free minutes are used up.").waitFor({ timeout: 90000 });
      not("süre bitince bitiş ekranı", true, `${Math.round((Date.now() - t0) / 1000)} sn, uyarı: ${uyari ? JSON.stringify(uyari.slice(0, 90)) : "yok"}`);
      await ekran(page, "7-kota-bitis");
      await page.getByRole("button", { name: "Back to readings" }).first().click();
      await bekle(300);
      const hemen = await page.locator("button.dakika").innerText();
      await bekle(2500);
      const sonra = await page.locator("button.dakika").innerText();
      not("Oku'da hemen \"Get minutes\" yazıyor", /Get minutes/.test(hemen) && /Get minutes/.test(sonra), `hemen: ${JSON.stringify(hemen.trim())}, 2,5 sn sonra: ${JSON.stringify(sonra.trim())}`);
      await ekran(page, "8-kota-oku");
    } catch (e) {
      not("süre bitişi akışı", false, e.message.split("\n")[0]);
      await ekran(page, "7-hata");
    }
    console.log("  ayar:", await ayar({ ucretsiz_sn: "600" }));
    await ctx.close();
  }

  // 6) Android geri tuşu (Capacitor App eklentisi taklidi)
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
    const bas = async () => {
      await page.evaluate(() => window.__geri.forEach((f) => f()));
      await bekle(600);
    };
    try {
      await kahveHazirlik(page);
      await page.locator(".hazirlik .izin").click();
      await page.getByRole("dialog").waitFor();
      await bas();
      not("geri tuşu: izin paneli kapanır, hazırlık kalır", !(await page.getByRole("dialog").isVisible()) && (await ekranAdi(page)) === "hazirlik");
      await bas();
      not("geri tuşu: okuma öncesi → Oku", (await ekranAdi(page)) === "oku");
      await page.evaluate(() => {
        window.__mantia.kayit.defter = [{ id: "geri", tur: "tarot", zaman: Date.now(), kartlar: [{ kart: "star", ters: true, pozisyon: "guidance" }] }];
      });
      await page.locator(".oku .tumu").click();
      const turler = page.locator("dialog .turler button");
      await turler.first().waitFor();
      not("Tümü: bölgenin izin verdiği bütün türler", (await turler.count()) === (await page.evaluate(() => window.__mantia.durum.bolge?.el_kapali ? 6 : 7)));
      await bas();
      not("geri tuşu: Tümü kapanır, Okuma kalır", !(await page.getByRole("dialog").isVisible()) && (await ekranAdi(page)) === "oku");
      await page.locator(".oku .surdur").click();
      await page.locator(".acilim button").click();
      await page.getByRole("dialog").waitFor();
      await bas();
      not("geri tuşu: kart ayrıntısından tek kartlık hazırlığa", await page.locator(".acilim.tek img.ters").isVisible() && !(await page.getByRole("dialog").isVisible()));
      await bas();
      not("geri tuşu: devam hazırlığından Okuma'ya", (await ekranAdi(page)) === "oku");
      await page.locator("nav").getByRole("button", { name: /You/ }).click();
      await page.getByRole("button", { name: /Report a problem/ }).click();
      await page.getByRole("dialog").waitFor();
      await bas();
      not("geri tuşu: panel kapanır, ekran yerinde", !(await page.getByRole("dialog").isVisible().catch(() => false)) && (await ekranAdi(page)) === "sen");
      await bas();
      not("geri tuşu: Sen → Oku", (await ekranAdi(page)) === "oku");
      await okumayaGir(page);
      await rehberiCagir(page);
      await bas();
      await page.waitForFunction(() => window.__mantia?.ui?.ekran === "son", null, { timeout: 8000 });
      not("geri tuşu: canlı okumada → okuma sonu", true);
      await ekran(page, "9-geri-okuma-sonu");
      await bas();
      const okuda = (await ekranAdi(page)) === "oku";
      await bas();
      const kucuk = await page.evaluate(() => window.__kucuk);
      not("geri tuşu: okuma sonu → Oku, Oku'da uygulamayı küçültür", okuda && kucuk === 1, `Oku: ${okuda}, küçültme: ${kucuk}`);
    } catch (e) {
      not("geri tuşu akışı", false, e.message.split("\n")[0]);
      await ekran(page, "9-hata");
    }
    await ctx.close();
  }

  // 7) iPhone'da satın alma: köprü taklidi, iPhone'un web görünümü gibi veriyi yapısal kopyayla alır (sarılı nesne geçmez).
  if (calis("satis")) {
    const { ctx, page } = await sayfa(t, true, () => {
      const paket = (id, tur, fiyat, donem) => ({ identifier: id, packageType: tur, product: { identifier: id, priceString: fiyat, subscriptionPeriod: donem } });
      const liste = [paket("mantia_plus_aylik", "MONTHLY", "$6.99", "P1M"), paket("mantia_plus_yillik", "ANNUAL", "$44.99", "P1Y"), paket("mantia_pro_aylik", "MONTHLY", "$14.99", "P1M"), paket("mantia_pro_yillik", "ANNUAL", "$89.99", "P1Y")];
      window.__alinan = [];
      // Capacitor iOS: postMessage hatası yalnız konsola yazılır, söz hiç sonuçlanmaz.
      const yerel = (f) => (veri) => new Promise((ok, hata) => { try { f(structuredClone(veri), ok, hata); } catch (e) { console.error(e); } });
      window.Capacitor = {
        getPlatform: () => "ios",
        Plugins: {
          Purchases: {
            configure: yerel((_, ok) => ok()),
            getOfferings: yerel((_, ok) => ok({ current: { availablePackages: liste }, all: { dakika: { availablePackages: [paket("mantia_dk_15", "CUSTOM", "$3.99"), paket("mantia_dk_45", "CUSTOM", "$9.99")] } } })),
            purchasePackage: yerel((v, _, hata) => { window.__alinan.push(v.aPackage.product.identifier); hata({ userCancelled: true }); }),
            restorePurchases: yerel((_, ok) => ok({})),
            getCustomerInfo: yerel((_, ok) => ok({})),
          },
        },
      };
    });
    const al = async () => {
      await page.locator(".satin-al").click();
      await page.waitForFunction(() => document.querySelector(".satin-al")?.getAttribute("aria-busy") === "false", null, { timeout: 5000 });
      return page.evaluate(() => window.__alinan.at(-1) ?? "");
    };
    try {
      await ayar({ satis_acik: "1", rc_ios: "appl_yerel_sahte" });
      await page.reload();
      await page.waitForFunction(() => !!window.__mantia);
      await page.evaluate(() => window.__mantia.git("abonelik"));
      await page.locator(".satin-al").waitFor({ timeout: 10000 });
      const plus = await al();
      await page.locator(".donem label", { hasText: "Yearly" }).click();
      await page.locator(".planlar label", { hasText: "Mantia Pro" }).click();
      const pro = await al();
      not("iPhone satın alma: seçilen plan mağazaya ulaşır", plus === "mantia_plus_aylik" && pro === "mantia_pro_yillik", `${plus}, ${pro}`);
      await page.evaluate(() => { window.__mantia.ui.panel = "dakika"; });
      const panel = page.getByRole("dialog");
      await panel.locator(".satin-al").click();
      await page.waitForFunction(() => window.__alinan.at(-1) === "mantia_dk_15", null, { timeout: 5000 });
      not("iPhone satın alma: dakika paketi mağazaya ulaşır", true);
    } catch (e) {
      not("iPhone satın alma akışı", false, e.message.split("\n")[0]);
      await ekran(page, "10-hata");
    } finally {
      await ayar({ satis_acik: "0" });
    }
    await ctx.close();
  }

  // 8) Mağazanın yaş sinyali (ABD'nin yaş yasaları): köprü taklidi. Uygulama yalnız mağaza "zorunlu" deyip 18 altını ya da
  //    paylaşılmayan yaşı bildirince kapanır.
  if (calis("yas")) {
    const { ctx, page } = await sayfa(t, true, () => {
      window.__sorulan = 0;
      window.Capacitor = { getPlatform: () => "web", Plugins: { YasSinyali: { kontrol: async () => { window.__sorulan++; return window.__yas ?? { uygulanir: false, durum: "yok" }; } } } };
    });
    const sor = (cevap) => page.evaluate((c) => { window.__yas = c; localStorage.removeItem("mantia.yas"); document.dispatchEvent(new Event("visibilitychange")); }, cevap);
    const acik = page.locator(".oku .gok");
    try {
      await bekle(600);
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await bekle(300);
      not("yaş: mağaza zorunlu demezse uygulama açık, günde bir kez sorulur", (await acik.isVisible()) && (await page.evaluate(() => window.__sorulan)) === 1);
      await sor({ uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 });
      await page.getByText("Mantia is for adults").waitFor({ timeout: 5000 });
      not("yaş: 18 altında uygulama kapalı", !(await page.locator(".alt-menu").isVisible()) && !(await acik.isVisible()));
      await ekran(page, "11-yas-kucuk");
      await sor({ uygulanir: true, durum: "reddetti" });
      await page.getByText("Please confirm your age").waitFor({ timeout: 5000 });
      await ekran(page, "12-yas-dogrulama");
      await page.evaluate(() => { window.__yas = { uygulanir: true, durum: "paylasildi", alt: 18 }; });
      await page.getByRole("button", { name: "Try again" }).click();
      await acik.waitFor({ timeout: 5000 });
      not("yaş: paylaşılmayınca doğrulama istenir, paylaşılınca açılır", true);
      await sor({ uygulanir: true, durum: "hata" });
      await bekle(600);
      not("yaş: mağaza yanıt veremezse uygulama kapanmaz", await acik.isVisible());
      await page.evaluate(() => { const k = JSON.parse(localStorage.getItem("mantia")); delete k.onay; localStorage.setItem("mantia", JSON.stringify(k)); localStorage.removeItem("mantia.yas"); });
      await page.reload();
      await page.locator(".giris").waitFor({ timeout: 10000 });
      await bekle(1200);
      not("yaş: karşılama onaylanmadan mağazaya sorulmaz", (await page.evaluate(() => window.__sorulan)) === 0);
    } catch (e) {
      not("yaş sinyali", false, e.message.split("\n")[0]);
      await ekran(page, "12-hata");
    }
    await ctx.close();
  }

  await t.close();
} finally {
  console.log("  ayar geri:", await ayar(VARSAYILAN));
  await fetch(`${MODEL}/ayar?bekle=1`).catch(() => {});
}
console.log("\nÖZET:", sonuc.filter((s) => s.ok).length, "/", sonuc.length, "geçti");
process.exit(sonuc.every((s) => s.ok) ? 0 : 1);
