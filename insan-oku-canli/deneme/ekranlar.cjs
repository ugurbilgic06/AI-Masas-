// Koç ekranlarının görüntüleri (tasarım karşılaştırması için). Yerel wrangler dev + sahte model + sahte RevenueCat açık olmalı.
// CIKTI=klasör OLCEK=2 KAMERA=/yol/kamera.y4m node ekranlar.cjs
const { chromium } = require("playwright");
const fs = require("fs");
const TABAN = "http://127.0.0.1:8787";
const CIKTI = process.env.CIKTI || "/tmp/ekranlar";
const OLCEK = +(process.env.OLCEK || 2);
const EN = +(process.env.EN || 390), BOY = +(process.env.BOY || 844);
const tasma = [];
fs.mkdirSync(CIKTI, { recursive: true });
const ayar = (alanlar) => fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
const kopru = () => {
  window.IOCanli = {
    ekPaketAl: async () => ({ iptal: true }),
    uyelikAc: async () => ({ iptal: true }),
    fiyatlar: async (u) => Object.fromEntries(u.map((x) => [x, x.endsWith("10") ? "99,99 ₺" : "249,99 ₺"])),
  };
};

(async () => {
  const args = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"];
  if (process.env.KAMERA) args.push(`--use-file-for-fake-video-capture=${process.env.KAMERA}`);
  const tarayici = await chromium.launch({ args });
  const hatalar = [];
  const yeni = async (init, dil = "tr-TR") => {
    const ctx = await tarayici.newContext({ viewport: { width: EN, height: BOY }, deviceScaleFactor: OLCEK, isMobile: true, hasTouch: true, permissions: ["camera", "microphone"], locale: dil });
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => hatalar.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
    return { ctx, page };
  };
  const cek = async (page, ad, tam = false) => {
    // Sonlu CSS animasyonları (giriş, belirme) bitince çek; sonsuz döngüler beklenmez.
    await page.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 2500)),
    ]));
    const g = await page.evaluate(() => document.documentElement.scrollWidth);
    if (g > EN) tasma.push(`${ad}: ${g}px`);
    return page.screenshot({ path: `${CIKTI}/${ad}.png`, fullPage: tam });
  };
  const prova = async (page) => {
    await page.click("#basla");
    await page.waitForSelector("#ekran-izin:not([hidden])");
    await page.check("#onay-yas"); await page.check("#onay-riza"); await page.check("input[name=hafiza][value=evet]");
    await page.click("#izin-kabul");
    await page.waitForFunction(() => ["dinliyor", "konusuyor"].includes(document.querySelector("#durum").dataset.durum), null, { timeout: 15000 });
  };

  await ayar({ uygulama_acik: "1", satis_acik: "1", ucretsiz_sn: "300", ek_gun: "0" });

  // Uygulama içinden açılış: giriş, izin, canlı prova, ipucu, karne, bildir
  {
    const { ctx, page } = await yeni(kopru);
    await page.goto(`${TABAN}/?uygulama=1&uye=test-ek-0001&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    await page.waitForTimeout(400);
    await cek(page, "01-giris");
    await cek(page, "01b-giris-tam", true);
    await page.click("#basla");
    await page.waitForSelector("#ekran-izin:not([hidden])");
    await cek(page, "02-izin");
    await page.check("#onay-yas"); await page.check("#onay-riza"); await page.check("input[name=hafiza][value=evet]");
    await page.waitForTimeout(400);
    await cek(page, "03-izin-onay");
    const t0 = Date.now();
    await page.click("#izin-kabul");
    await page.waitForFunction(() => ["dinliyor", "konusuyor"].includes(document.querySelector("#durum").dataset.durum), null, { timeout: 15000 });
    await page.waitForTimeout(3000);
    await cek(page, "04-canli");
    await page.click("#kontrol");
    await page.waitForSelector("#ipucu:not([hidden])", { timeout: 10000 });
    await page.waitForTimeout(600);
    await cek(page, "05-ipucu");
    await page.waitForTimeout(Math.max(0, 21500 - (Date.now() - t0)));
    await page.click("#bitir");
    await page.waitForTimeout(300);
    await cek(page, "06-karne-bekle");
    await page.waitForSelector("#ekran-karne:not([hidden])", { timeout: 20000 });
    await page.waitForTimeout(500);
    await cek(page, "07-karne");
    await cek(page, "07b-karne-tam", true);
    // Telefonda en alta kaydırılmış karne: alıştırma bloğu yapışkan alt çubuğun üstünde görünmeli.
    await page.evaluate(() => {
      const e = document.querySelector("#ekran-karne");
      for (const x of [e, ...e.querySelectorAll("*"), document.scrollingElement]) if (x && x.scrollHeight > x.clientHeight + 4) x.scrollTop = x.scrollHeight;
    });
    await page.waitForTimeout(300);
    await cek(page, "07c-karne-alt");
    await page.click("#ekran-karne [data-bildir]");
    await page.waitForSelector("#bildir-pencere[open]");
    await page.waitForTimeout(300);
    await cek(page, "08-bildir");
    await ctx.close();
  }

  // Dakika bitince: ek paket ekranı (mağaza fiyatı köprüden)
  await ayar({ ucretsiz_sn: "0" });
  {
    const { ctx, page } = await yeni(kopru);
    await page.goto(`${TABAN}/?uygulama=1&dil=tr`);
    await page.waitForSelector("#ekran-hak:not([hidden])", { timeout: 8000 });
    await page.waitForTimeout(500);
    await cek(page, "09-hak");
    await ctx.close();
  }
  await ayar({ ucretsiz_sn: "300" });

  // Prova sırasında uygulamadan çıkınca mesaj ekranı
  {
    const { ctx, page } = await yeni(kopru);
    await page.goto(`${TABAN}/?uygulama=1&uye=test-ek-0001&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    await prova(page);
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { value: true, configurable: true });
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForSelector("#ekran-mesaj:not([hidden])", { timeout: 5000 });
    await page.waitForTimeout(500);
    await cek(page, "10-mesaj");
    await ctx.close();
  }

  // Sitede erişim kodu ekranı ve İngilizce giriş
  {
    const { ctx, page } = await yeni(null, "en-US");
    await page.goto(`${TABAN}/?dil=tr`);
    await page.waitForSelector(".ekran:not([hidden])", { timeout: 8000 });
    await page.waitForTimeout(300);
    await cek(page, "11-kod");
    await ctx.close();
  }
  {
    const { ctx, page } = await yeni(kopru, "en-US");
    await page.goto(`${TABAN}/?uygulama=1&uye=test-ek-0001&dil=en`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    await page.waitForTimeout(400);
    await cek(page, "12-giris-en");
    await ctx.close();
  }

  await tarayici.close();
  console.log(fs.readdirSync(CIKTI).filter((x) => x.endsWith(".png")).join(" "));
  console.log("HATALAR:", hatalar.length ? hatalar.join(" / ") : "yok");
  console.log("YATAY TAŞMA:", tasma.length ? tasma.join(", ") : "yok");
})().catch((e) => { console.error("EKRAN HATASI", e); process.exit(1); });
