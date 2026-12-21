// Atölyem uç durum denemeleri (yerel düzen): izin reddi, bağlantı kopması, arka plan, süre bitişi, geri tuşu.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/uc.mjs [izin,kopma,arka,kota,geri]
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
async function gir(page) {
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Başlayalım" }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByText("İLK DERS İÇİN").waitFor();
}
async function derseGir(page) {
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await page.getByRole("button", { name: /Derse başla/ }).click();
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
    await hocayiCagir(page);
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
    // 2b: kalıcı kopma
    reddet = true;
    const son2 = kanallar.at(-1);
    const t1 = Date.now();
    await son2.ws.close();
    son2.server?.close();
    await page.getByText("Bağlantı koptu.").waitFor({ timeout: 25000 });
    const redler = kanallar.filter((k) => k.red).length;
    not("kalıcı kopma → 3 denemeden sonra bitiş ekranı", redler === 3, `${redler} deneme, ${Date.now() - t1} ms`);
    await ekran(page, "3-kopma-bitis");
    // 2c: "Tekrar bağlan"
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
    await derseGir(page);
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

// 4) Ücretsiz süre biterse (yerel sunucuda süre 45 sn'ye iner, sonra geri alınır)
if (calis("kota")) {
  console.log("  ayar:", await ayar({ ucretsiz_sn: "45" }));
  const { ctx, page } = await sayfa(t, true);
  try {
    await gir(page);
    await derseGir(page);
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
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await page.getByRole("button", { name: /Derse başla/ }).waitFor();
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

await t.close();
console.log("\nÖZET:", sonuc.filter((s) => s.ok).length, "/", sonuc.length, "geçti");
