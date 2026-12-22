// Sofrato uç durum denemeleri (yerel düzen): izin reddi, bağlantı kopması, arka plan, süre bitişi, geri tuşu, telefon görüşmesi, uygulamanın kapatılması.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/uc.mjs [izin,kopma,arka,kota,geri,arama,kapatma]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const ADRES = "http://127.0.0.1:5173/";
const YEREL = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const MODEL = "http://127.0.0.1:8790";
const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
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
async function gir(page) {
  await page.goto(ADRES);
  await page.getByRole("button", { name: /Başlayalım/ }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  // İlk açılışın 3. ve 4. adımı: şef seçimi ve mutfak profili (rıza en sonda kaydedilir).
  await page.getByRole("button", { name: /^Devam et$/ }).click();
  await page.getByRole("button", { name: /^Mutfağa geç$/ }).click();
  await page.getByText("Dolabında ne var?").waitFor();
}
const PISIR = /Şefle pişir|adımdan devam et|Yeniden/;
/** Mutfak'taki ilk tarif kartını açar (tarif ekranı). */
async function tarifAc(page) {
  await page.locator("button.kart").first().click();
  await page.getByRole("button", { name: PISIR }).first().waitFor();
}
// Yeni pişirmede önce hazırlık ekranı açılır; "Pişirmeye başla" canlı şef ekranına geçirir. Yarım kalan pişirme doğrudan açılır.
async function hazirliktanGec(page) {
  await page.waitForFunction(() => { const s = window.__sofrato; return s?.ui?.ekran === "hazirlik" || s?.ui?.ekran === "son" || !!s?.ders?.etkin; }, null, { timeout: 10000 });
  if ((await page.evaluate(() => window.__sofrato.ui.ekran)) === "hazirlik") await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
}
async function derseGir(page) {
  await tarifAc(page);
  await page.getByRole("button", { name: PISIR }).first().click();
  await hazirliktanGec(page);
}
const ekranAdi = (page) => page.evaluate(() => window.__sofrato?.ui?.ekran);
const hal = (page) => page.evaluate(() => window.__sofrato?.ders?.etkin?.hal ?? null);
const canliBekle = (page, ms) => page.waitForFunction(() => window.__sofrato?.ders?.etkin?.hal === "canli", null, { timeout: ms });
async function sefiCagir(page) {
  await page.getByRole("button", { name: /Şefi çağır/ }).waitFor();
  await bekle(1200);
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await canliBekle(page, 15000);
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
    await derseGir(page);
    await page.getByText("Kamera izni gerekli.").waitFor({ timeout: 15000 });
    const dugme = await page.getByRole("button", { name: "Tekrar dene" }).isVisible();
    not("izin reddi → açıklamalı bitiş ekranı", dugme);
  } catch (e) {
    not("izin reddi → açıklamalı bitiş ekranı", false, e.message.split("\n")[0]);
  }
  await ekran(page, "1-izin");
  await ctx.close();
  await t.close();
}

// Sahte model her 3. konuşmada 20 dk'lık bekleme zamanlayıcısı kurar; bekleme modunda süre işlemez,
// bu denemeler canlı hâli ölçtüğü için bekleme kapatılır (bekleme modu dolap.mjs ve yenileme.mjs'de denenir).
await fetch(`${MODEL}/ayar?bekle=0`);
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
    const server = ws.connectToServer();
    kanallar.push({ ws, server });
  });
  try {
    await gir(page);
    await derseGir(page);
    await sefiCagir(page);
    await page.locator(".altyazi").waitFor({ timeout: 30000 });
    // 2a: tek kopma
    const once = kanallar.length;
    const son = kanallar.at(-1);
    await son.ws.close();
    son.server?.close();
    const t0 = Date.now();
    let goruldu = false;
    try {
      await page.getByText("Bağlantı tazeleniyor").waitFor({ timeout: 3000 });
      goruldu = true;
      await ekran(page, "2-tazeleniyor");
    } catch {}
    await canliBekle(page, 20000).catch(() => {});
    const sure = Date.now() - t0;
    const surdu = (await hal(page)) === "canli";
    not("tek kopma → kendiliğinden yeniden bağlandı", surdu && kanallar.length > once, `${sure} ms, ${kanallar.length - once} yeni kanal, "tazeleniyor" görüldü: ${goruldu}`);
    // şef yeniden konuşuyor mu?
    try {
      // Durum yazısı şefin adını taşır: "Ada konuşuyor" gibi.
      await page.getByText(/^(Ada|Selim|Deniz|Şef) konuşuyor$/).first().waitFor({ timeout: 20000 });
      not("yeniden bağlanınca şef konuşmaya devam ediyor", true);
    } catch {
      not("yeniden bağlanınca şef konuşmaya devam ediyor", false);
    }
    // 2b: kalıcı kopma
    reddet = true;
    const son2 = kanallar.at(-1);
    const t1 = Date.now();
    await son2.ws.close();
    son2.server?.close();
    await page.getByText("Bağlantı koptu.").waitFor({ timeout: 60000 });
    const redler = kanallar.filter((k) => k.red).length;
    not("kalıcı kopma → 40 saniye boyunca 8 denemeden sonra bitiş ekranı", redler === 8, `${redler} deneme, ${Date.now() - t1} ms`);
    await ekran(page, "3-kopma-bitis");
    // 2c: "Tekrar bağlan"
    reddet = false;
    const once3 = kanallar.length;
    await page.getByRole("button", { name: "Tekrar bağlan" }).click();
    await bekle(2500);
    const hazirlik = await page.getByRole("button", { name: /Şefi çağır|Şef bağlanıyor/ }).isVisible().catch(() => false);
    const canli = (await hal(page)) === "canli";
    not("\"Tekrar bağlan\" pişirmeye geri döndürüyor", hazirlik || canli, `hazırlık: ${hazirlik}, canlı: ${canli}, yeni kanal: ${kanallar.length - once3}`);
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
    await derseGir(page);
    await sefiCagir(page);
    await bekle(2000);
    await gizle(page, true);
    await bekle(5000);
    await gizle(page, false);
    await bekle(46000);
    const h = await hal(page);
    const surdu = h === "canli" && !(await page.getByText("Pişirme duraklatıldı.").isVisible());
    not("kısa süre arka planda kalınca pişirme sürüyor", surdu, `hâl: ${h}`);
    await gizle(page, true);
    const t0 = Date.now();
    await page.getByText("Pişirme duraklatıldı.").waitFor({ timeout: 55000 });
    not("45 sn arka planda kalınca pişirme duruyor", true, `${Math.round((Date.now() - t0) / 1000)} sn`);
    await gizle(page, false);
    await ekran(page, "5-arka-plan");
  } catch (e) {
    not("arka plan akışı", false, e.message.split("\n")[0]);
    await ekran(page, "5-hata");
  }
  await ctx.close();
}

// 4) Ücretsiz süre biterse (yerel sunucuda süre 45 sn'ye iner, sonra geri alınır)
if (calis("kota")) {
  console.log("  ayar:", await ayar({ ucretsiz_sn: "45" }));
  const { ctx, page } = await sayfa(t, true);
  try {
    await gir(page);
    await derseGir(page);
    await sefiCagir(page);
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
    await page.getByRole("button", { name: "Mutfağa dön" }).first().click();
    await bekle(300);
    await ekran(page, "8-kota-mutfak");
    // Süre düğmesinde yazının görünmez bir ölçü kopyası da var: görünen yazı .sure içinde.
    const bitti = async () => (await page.locator(".dakika .sure").innerText().catch(() => "")) === "Deneme bitti";
    const hemen = await bitti();
    await bekle(2500);
    const sonra = await bitti();
    not("Mutfak'ta hemen \"Deneme bitti\" yazıyor", hemen && sonra, `hemen: ${hemen}, 2,5 sn sonra: ${sonra}`);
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
        LocalNotifications: {
          addListener: (ad, f) => {
            if (ad === "localNotificationActionPerformed") window.__bildirimAc = f;
            return Promise.resolve({ remove() {} });
          },
          checkPermissions: async () => ({ display: "denied" }),
        },
      },
    };
  });
  const bas = () => page.evaluate(() => window.__geri.forEach((f) => f()));
  try {
    await gir(page);
    await tarifAc(page);
    await bas();
    await bekle(500);
    not("geri tuşu: tarif → Mutfak", (await ekranAdi(page)) === "mutfak");
    await page.locator("nav").getByRole("button", { name: /Hesap/ }).click();
    await page.getByRole("button", { name: /sorun bildir/ }).click();
    await page.getByRole("dialog").waitFor();
    await bas();
    await bekle(600);
    not("geri tuşu: panel kapanır", !(await page.getByRole("dialog").isVisible().catch(() => false)));
    await bas();
    await bekle(500);
    not("geri tuşu: Hesap → Mutfak", (await ekranAdi(page)) === "mutfak");
    await derseGir(page);
    await sefiCagir(page);
    await page.evaluate(() => window.__bildirimAc({ notification: { extra: { ekran: "plan" } } }));
    await bekle(400);
    not("bildirime dokunma: süren pişirmenin ekranından çıkılmaz", (await ekranAdi(page)) === "ders" && (await hal(page)) === "canli");
    await bas();
    await page.getByText(/Pişirme bitti|adım ilerledin|dakika pişirdin/).first().waitFor({ timeout: 8000 });
    not("geri tuşu: pişirmede → pişirme sonu", true);
    await ekran(page, "9-geri-pisirme-sonu");
    await bas();
    await bekle(500);
    await bas();
    await bekle(500);
    const kucuk = await page.evaluate(() => window.__kucuk);
    not("geri tuşu: Mutfak'ta uygulamayı küçültür", kucuk === 1, `küçültme: ${kucuk}`);
  } catch (e) {
    not("geri tuşu akışı", false, e.message.split("\n")[0]);
    await ekran(page, "9-hata");
  }
  await ctx.close();
}

// 7) Telefon arkadaki uygulamayı haber vermeden kapatırsa: kayıt o ankine göre yeni bir sayfada açılır (uygulamanın baştan
//    açılması). Pişirme daha ilk adımdayken de ana ekrandaki karttan, zamanlayıcısıyla sürmelidir.
if (calis("kapatma")) {
  const { ctx, page } = await sayfa(t, true);
  const kayit = () => page.evaluate(() => localStorage.getItem("sofrato"));
  /** Kayıttaki uygulamayı baştan açar, ana ekrandaki karta bakar; surdur: karttan pişirmeye döner. */
  const bastanAc = async (ad, metin, surdur) => {
    const y = await sayfa(t, true, `if (!sessionStorage.getItem("k")) { sessionStorage.setItem("k", "1"); localStorage.setItem("sofrato", ${JSON.stringify(metin)}); }`);
    try {
      await y.page.goto(ADRES);
      const kart = y.page.locator("section.devam");
      await kart.waitFor({ timeout: 15000 });
      const yazi = (await kart.innerText()).replace(/\s+/g, " ");
      const kapali = await y.page.evaluate(() => !window.__sofrato.ders.etkin && ![...document.querySelectorAll("video")].some((v) => v.srcObject));
      not(`kapatma, ${ad}: ana ekranda kaldığı yer kartı var, kamera kapalı`, /Adım 1\//.test(yazi) && kapali, yazi.slice(0, 90));
      await ekran(y.page, `7-kapatma-${surdur ? "cikinca" : "pisirirken"}`);
      if (!surdur) return;
      await y.page.getByRole("button", { name: "Pişirmeye devam et" }).click();
      await y.page.getByRole("button", { name: "Kaldığın yerden devam et" }).waitFor({ timeout: 15000 });
      await bekle(1200);
      const kalan = await y.page.evaluate(() => window.__sofrato.ders.etkin.zamanlayicilar.map((z) => `${z.etiket} ${Math.round((z.bitis - Date.now()) / 1000)}`));
      not("kapatma: çalışan zamanlayıcı kalan süresiyle geri geldi", kalan.length === 1 && /^Fırın 5[0-9][0-9]$/.test(kalan[0]), kalan.join(", "));
      await y.page.getByRole("button", { name: "Kaldığın yerden devam et" }).click();
      await canliBekle(y.page, 15000);
      not("kapatma: şef kaldığı yerden bağlandı", true);
    } catch (e) {
      not(`kapatma, ${ad}`, false, e.message.split("\n")[0]);
      await ekran(y.page, "7-kapatma-hata");
    } finally {
      await y.ctx.close();
    }
  };
  try {
    await gir(page);
    await derseGir(page);
    await sefiCagir(page);
    await page.waitForFunction(() => Object.values(window.__sofrato.kayit.ilerleme).some((i) => i.iz?.length), null, { timeout: 30000 });
    await page.evaluate(() => window.__sofrato.ders.etkin.zamanlayiciKur(10, "Fırın", false));
    const hemen = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("sofrato")).ilerleme).flatMap((i) => i.zaman ?? []).map((z) => z.etiket));
    not("kapatma: kurulan zamanlayıcı hemen yazılıyor", hemen.join() === "Fırın", hemen.join());
    // Pişirme sürerken kapanırsa (kayıt en çok 8 sn'de bir yazılır)
    const yazildi = await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem("sofrato")).ilerleme).some((i) => i.son && i.iz?.length), null, { timeout: 30000 }).then(() => true, () => false);
    not("kapatma: pişirme sürerken kaldığı yer telefona yazılıyor", yazildi);
    await bastanAc("pişirirken", await kayit(), false);
    // Uygulamadan çıkınca hemen
    await gizle(page, true);
    await bastanAc("çıkınca", await kayit(), true);
  } catch (e) {
    not("kapatma: deneme yürüdü", false, e.message.split("\n")[0]);
  }
  await ctx.close();
}

// 6) Telefon sesi ve kamerayı keserse (arama, Siri, uygulama değişimi; iPhone'da görülen hâllerin taklidi)
if (calis("arama")) {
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
  /** sn saniye içinde şefe yeni ses ve kare gitti mi. */
  const akiyor = async (sn) => {
    const o = await giden();
    let g = o;
    for (const son = Date.now() + sn * 1000; Date.now() < son && (g.ses - o.ses < 10 || g.kare <= o.kare); g = await giden()) await bekle(300);
    return { ok: g.ses - o.ses >= 10 && g.kare > o.kare, ek: `${g.ses - o.ses} ses, ${g.kare - o.kare} kare` };
  };
  const izleriBitir = () => page.evaluate(() => window.__izler.forEach((x) => x.stop()));
  try {
    await gir(page);
    await derseGir(page);
    await sefiCagir(page);
    const once = await akiyor(25);
    not("arama: pişirirken şefe ses ve kare gidiyor", once.ok, once.ek);

    await izleriBitir();
    const canliIzler = () => window.__izler.filter((x) => x.readyState === "live").map((x) => x.kind).sort().join() === "audio,video";
    not("arama: sistemin bitirdiği mikrofon ve kamera yeniden açılıyor", await page.waitForFunction(canliIzler, null, { timeout: 15000 }).then(() => true, () => false));
    const a1 = await akiyor(25);
    not("arama: yeniden açılınca şefe ses ve kare gidiyor", a1.ok, a1.ek);

    // Görüşme uzun sürüyor: ses saati durdu, şef bekletilir
    const kapanan = await page.evaluate(() => ((window.__gorusme = true), void window.__ses.suspend(), window.__kapanan));
    const t0 = Date.now();
    await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "bekliyor", null, { timeout: 40000 });
    const sn = Math.round((Date.now() - t0) / 1000);
    const mola = await page.evaluate(() => window.__sofrato.ders.etkin.mola);
    // Kapanış haberi sunucudan yanıtla gelir, birkaç yüz milisaniye sürebilir.
    const kapandi = await page.waitForFunction((n) => window.__kapanan > n, kapanan, { timeout: 5000 }).then(() => true, () => false);
    not("arama: ses 20 saniye dönmezse şef bekliyor, bağlantı kapanıyor", mola === "ses" && kapandi && sn >= 19, `${sn} sn, mola ${mola}, bağlantı ${kapandi ? "kapandı" : "açık"}`);
    const yazi = (await page.locator(".mola").innerText()).replace(/\s+/g, " ");
    not("arama: bekleme yazısı kullanıcıya sessizdin demiyor", yazi.includes("seni bekliyor") && !yazi.includes("sessizdin"), yazi);
    await ekran(page, "10-ses-kesildi");
    await page.evaluate(() => (window.__gorusme = false));
    await page.waitForFunction(() => window.__ses.state === "running", null, { timeout: 30000 });
    await bekle(2500);
    await page.getByRole("button", { name: "Devam et" }).click({ timeout: 2000 }).catch(() => {}); // sesle kendiliğinden dönmüş olabilir
    await canliBekle(page, 15000);
    const a2 = await akiyor(25);
    not("arama: görüşme bitince pişirme kaldığı yerden sürüyor", a2.ok, a2.ek);

    // Başka uygulamaya bakıp dönmek (kamera ve mikrofon arka planda bitti)
    await gizle(page, true);
    await izleriBitir();
    await bekle(6000);
    await gizle(page, false);
    const a3 = await akiyor(25);
    not("arama: uygulamaya dönünce şefe ses ve kare gidiyor", a3.ok, a3.ek);
  } catch (e) {
    not("arama akışı", false, e.message.split("\n")[0]);
    await ekran(page, "10-hata");
  }
  await ctx.close();
}

await t.close();
// Bölümler ayrı süreçlerde aynı anda çalıştırılırsa (KOSUT=1) ilk biten ötekilerin ayarını değiştirmesin.
if (!process.env.KOSUT) await fetch(`${MODEL}/ayar?bekle=1`);
console.log("\nÖZET:", sonuc.filter((s) => s.ok).length, "/", sonuc.length, "geçti");
