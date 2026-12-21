// Uygulama modu uçtan uca deneme (yerel wrangler dev + sahte model + sahte RevenueCat).
const { chromium } = require("playwright");
const TABAN = "http://127.0.0.1:8787";
const sonuc = [];
const yaz = (ad, ok, ek = "") => { sonuc.push(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`); };
const ayar = async (alanlar) => {
  const r = await fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  return r.status;
};
const hak = async (q) => (await fetch(`${TABAN}/api/hak?${q}&dil=tr`)).json();

(async () => {
  const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const yeniSayfa = async (init) => {
    const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, permissions: ["camera", "microphone"], locale: "tr-TR" });
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage();
    page.hatalar = [];
    page.on("console", (m) => { if (m.type() === "error") page.hatalar.push(m.text()); });
    page.on("pageerror", (e) => page.hatalar.push("pageerror: " + e.message));
    return { ctx, page };
  };

  // 1) Sitede uygulama modu, ek paketli üye: kodsuz giriş, rozet, prova, düşüm
  await ayar({ uygulama_acik: "1", satis_acik: "1", ucretsiz_sn: "40", rc_ios: "appl_yerel", kodlar: "TEST01:120:Yerel" });
  {
    const { ctx, page } = await yeniSayfa();
    const wsUrl = [];
    page.on("websocket", (w) => wsUrl.push(w.url()));
    await page.goto(`${TABAN}/?uygulama=1&uye=test-ek-0001&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    const url = new URL(page.url());
    yaz("adres çubuğunda üyelik kimliği kalmıyor", url.search === "?uygulama=1", url.search);
    const rozet = await page.textContent("#giris-rozet");
    const kalan = await page.textContent("#kalan-hak");
    yaz("rozet ve kalan dakika", /ek/i.test(rozet) && /\d/.test(kalan), `${rozet} · ${kalan}`);
    yaz("sitede dönüş düğmesi gizli", await page.isHidden("#ekran-giris [data-donus]"));
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u1-giris.png" });
    const cihaz = await page.evaluate(() => JSON.parse(localStorage.getItem("io-canli")).cihaz);
    const once = await hak(`cihaz=${cihaz}&uye=test-ek-0001&platform=web`);
    await page.click("#basla");
    await page.waitForSelector("#ekran-izin:not([hidden])");
    await page.check("#onay-yas"); await page.check("#onay-riza"); await page.check("input[name=hafiza][value=evet]");
    await page.click("#izin-kabul");
    await page.waitForSelector("#ekran-canli:not([hidden])");
    await page.waitForFunction(() => ["dinliyor", "konusuyor"].includes(document.querySelector("#durum").dataset.durum), null, { timeout: 15000 });
    const w = wsUrl.find((u) => u.includes("/api/canli")) || "";
    yaz("WebSocket kodsuz, üyelikle açılıyor", w.includes("uye=test-ek-0001") && !/[?&]k=/.test(w), w.replace(/cihaz=[^&]+/, "cihaz=…"));
    const tBas = Date.now();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u2-canli.png" });
    await page.waitForTimeout(Math.max(0, 21500 - (Date.now() - tBas)));
    await page.click("#bitir");
    await page.waitForSelector("#ekran-karne:not([hidden])", { timeout: 20000 });
    await page.waitForTimeout(2500);
    const sonra = await hak(`cihaz=${cihaz}&uye=test-ek-0001&platform=web`);
    const dusen = once.ucretsiz_kalan_sn - sonra.ucretsiz_kalan_sn; // sahte RC aynı ek paketi iki üyeye de döndürdüğü için toplam değil ücretsiz havuz ölçülür
    yaz("prova süresi önce ücretsizden düşüldü", sonra.ucretsiz_kalan_sn < once.ucretsiz_kalan_sn && dusen >= 15 && dusen <= 40, `düşen ${dusen} sn, ücretsiz ${once.ucretsiz_kalan_sn}→${sonra.ucretsiz_kalan_sn}`);
    // karneden "yeni prova" → giriş, kalan dakika tazelenir
    await page.click("#ekran-karne [data-yeni]");
    await page.waitForSelector("#ekran-giris:not([hidden])");
    yaz("karneden girişe dönüş", true, await page.textContent("#kalan-hak"));
    yaz("1. sayfada konsol hatası yok", page.hatalar.length === 0, page.hatalar.join(" / "));
    await ctx.close();
  }

  // 2) Dakikası olmayan yeni cihaz (ücretsiz 0), köprüsüz site: ek paket ekranı ve ana sayfaya yönlendirme
  await ayar({ ucretsiz_sn: "0", ek_gun: "0" });
  {
    const { ctx, page } = await yeniSayfa();
    await page.goto(`${TABAN}/?uygulama=1&dil=tr`);
    await page.waitForSelector("#ekran-hak:not([hidden])", { timeout: 8000 });
    const paketler = await page.$$eval("#ek-paketler strong", (e) => e.map((x) => x.textContent));
    yaz("dakika bitince ek paket ekranı", paketler.length === 2, paketler.join(" | "));
    const aciklama = await page.textContent("#ek-paketler li span");
    yaz("ek_gun=0: paket açıklamasında süresiz", aciklama.includes("Süresi dolmaz"), aciklama);
    yaz("köprü yokken üyelik düğmesi gizli", await page.isHidden("#uyelik-ac"));
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u3-hak.png" });
    await Promise.all([page.waitForURL(/canli-ek=/, { timeout: 5000 }), page.click("#ek-paketler button >> nth=0")]);
    yaz("ek paket düğmesi ana sayfaya yönlendiriyor", page.url().endsWith("/index.html#canli-ek=com.insanoku.app.canli10"), page.url());
    await ctx.close();
  }

  // 3) Uygulama köprüsüyle (window.IOCanli): vazgeçme, alım, yeniden okuma
  await ayar({ ek_gun: "365" });
  {
    const { ctx, page } = await yeniSayfa(() => {
      window.IOCanli = {
        ekPaketAl: async (u) => { window.__alinan = u; return { uye: "test-ek-0002" }; },
        uyelikAc: async () => { window.__uyelik = (window.__uyelik || 0) + 1; return { iptal: true }; },
        fiyatlar: async (u) => Object.fromEntries(u.map((x) => [x, x.endsWith("10") ? "$1.99" : "$4.99"])),
      };
    });
    await page.goto(`${TABAN}/?uygulama=1&dil=en`);
    await page.waitForSelector("#ekran-hak:not([hidden])", { timeout: 8000 });
    yaz("köprüyle üyelik ve dönüş düğmeleri görünür", (await page.isVisible("#uyelik-ac")) && (await page.isVisible("#ekran-hak footer [data-donus]")));
    await page.waitForTimeout(300);
    const fiyatli = await page.$$eval("#ek-paketler strong", (e) => e.map((x) => x.textContent));
    yaz("köprüden mağaza fiyatı", fiyatli.every((x) => x.includes("$")), fiyatli.join(" | "));
    yaz("İngilizce metin", /minute|plan/i.test(await page.textContent("#ekran-hak")), (await page.textContent("#ekran-hak h1")).trim());
    const aciklamaEn = await page.textContent("#ek-paketler li span");
    yaz("ek_gun=365: paket açıklamasında 12 ay", aciklamaEn.includes("Valid for 12 months"), aciklamaEn);
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u4-hak-en.png" });
    await page.click("#uyelik-ac");
    await page.waitForTimeout(800);
    yaz("üyelikten vazgeçince ekran yerinde", (await page.evaluate(() => window.__uyelik)) === 1 && (await page.isVisible("#ekran-hak")));
    const t0 = Date.now();
    await page.click("#ek-paketler button >> nth=1");
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 12000 });
    const uye = await page.evaluate(() => JSON.parse(localStorage.getItem("io-canli")).uye);
    yaz("köprüyle alım: ürün, üyelik ve dakika", (await page.evaluate(() => window.__alinan)) === "com.insanoku.app.canli30" && uye === "test-ek-0002", `${await page.textContent("#giris-rozet")} · ${await page.textContent("#kalan-hak")} · ${Date.now() - t0} ms`);
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u5-alim-sonrasi.png" });
    yaz("3. sayfada konsol hatası yok", page.hatalar.length === 0, page.hatalar.join(" / "));
    await ctx.close();
  }

  // 3b) Satışı kapalı bölüm (köprüde satis: false) ve sorgulu dönüş adresi
  {
    const { ctx, page } = await yeniSayfa(() => {
      window.IOCanli = { satis: false, ekPaketAl: async () => ({ iptal: true }), uyelikAc: async () => ({ iptal: true }) };
    });
    await page.goto(`${TABAN}/?uygulama=1&dil=en&donus=..%2Findex.html%3Facilis%3D0`);
    await page.waitForSelector("#ekran-hak:not([hidden])", { timeout: 8000 });
    const metin = await page.textContent("#hak-metin");
    const paket = await page.$$eval("#ek-paketler li", (e) => e.length);
    yaz("satış kapalı: paket ve üyelik düğmesi yok, satışsız metin", paket === 0 && (await page.isHidden("#uyelik-ac")) && (await page.isHidden("#ek-yakinda")) && /aren't available here yet/.test(metin), metin);
    yaz("mesaj ekranında da dönüş düğmesi var", (await page.$eval("#ekran-mesaj [data-donus]", (b) => !b.hidden)));
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u7-satissiz.png" });
    await Promise.all([page.waitForURL(/acilis=0/, { timeout: 5000 }), page.click("#ekran-hak footer [data-donus]")]);
    yaz("dönüş adresi sorguyla", page.url().endsWith("/index.html?acilis=0"), page.url());
    await ctx.close();
  }

  // 3c) Köprüsüz, satis=0 adreste; başka siteye dönüş adresi kabul edilmez
  {
    const { ctx, page } = await yeniSayfa();
    await page.goto(`${TABAN}/?uygulama=1&dil=tr&satis=0&donus=%2F%2Fornek.example%2Fx`);
    await page.waitForSelector("#ekran-hak:not([hidden])", { timeout: 8000 });
    const metin = await page.textContent("#hak-metin");
    yaz("satis=0: satışsız Türkçe metin, paket yok", /Bu bölümde ek dakika henüz yok/.test(metin) && (await page.$$eval("#ek-paketler li", (e) => e.length)) === 0, metin);
    const donus = await page.evaluate(() => DONUS);
    yaz("//alan dönüş adresi reddedilir", donus === "../index.html", donus);
    await ctx.close();
  }

  // 3d) Köprü hata iletisi döndürür: ileti dakika bitti ekranında görünür
  {
    const { ctx, page } = await yeniSayfa(() => {
      window.IOCanli = { ekPaketAl: async () => ({ iptal: true, ileti: "Mağaza şu an yanıt vermiyor. Biraz sonra tekrar dene." }) };
    });
    await page.goto(`${TABAN}/?uygulama=1&dil=tr`);
    await page.waitForSelector("#ekran-hak:not([hidden])", { timeout: 8000 });
    await page.click("#ek-paketler button >> nth=0");
    await page.waitForSelector("#hak-ileti:not([hidden])", { timeout: 5000 });
    yaz("köprü iletisi gösteriliyor", (await page.textContent("#hak-ileti")).startsWith("Mağaza şu an yanıt vermiyor"), await page.textContent("#hak-ileti"));
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u8-ileti.png" });
    yaz("3b-3d sayfalarında konsol hatası yok", page.hatalar.length === 0, page.hatalar.join(" / "));
    await ctx.close();
  }

  // 4) Uygulama kabuğu taklidi (Capacitor): sunucu adresi, dil düğmesi gizli, gizlilik bağlantısı sunucuda
  {
    const { ctx, page } = await yeniSayfa(() => {
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios" };
    });
    const istekler = [];
    await page.route("https://canli.insanoku.com/**", async (route) => {
      const u = route.request().url();
      istekler.push(u.replace(/cihaz=[^&]+/, "cihaz=…"));
      const r = await route.fetch({ url: u.replace("https://canli.insanoku.com", TABAN) });
      await route.fulfill({ response: r, headers: { ...r.headers(), "access-control-allow-origin": "*" } });
    });
    // Paketli uygulamada sayfa capacitor://localhost'tan gelir, sunucunun CSP başlığı olmaz: denemede de kaldırılır.
    await page.route(`${TABAN}/**`, async (route) => {
      if (route.request().resourceType() !== "document") return route.continue();
      const r = await route.fetch();
      const h = { ...r.headers() };
      delete h["content-security-policy"];
      await route.fulfill({ response: r, headers: h });
    });
    await page.goto(`${TABAN}/?uye=test-pro-aylik-0001&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    yaz("kabukta istekler canli.insanoku.com'a", istekler.some((u) => u.includes("/api/hak") && u.includes("platform=ios")), istekler[0] || "");
    yaz("kabukta dil düğmesi gizli, dönüş görünür", (await page.isHidden("#ekran-giris [data-dil-degis]")) && (await page.isVisible("#ekran-giris [data-donus]")));
    const giz = await page.getAttribute("#ekran-giris [data-gizlilik]", "href");
    yaz("gizlilik bağlantısı sunucuda", giz === "https://canli.insanoku.com/gizlilik", giz);
    // İngilizce bölüm: gizlilik sayfası İngilizce kısmından açılır (web 0.3.3).
    await page.goto(`${TABAN}/?uye=test-pro-aylik-0001&dil=en`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    const gizEn = await page.getAttribute("#ekran-giris [data-gizlilik]", "href");
    yaz("İngilizcede gizlilik İngilizce bölümden", gizEn === "https://canli.insanoku.com/gizlilik#en", gizEn);
    await page.goto(`${TABAN}/?uye=test-pro-aylik-0001&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    yaz("Pro rozeti ve 15 dk", /pro/i.test(await page.textContent("#giris-rozet")), `${await page.textContent("#giris-rozet")} · ${await page.textContent("#kalan-hak")}`);
    yaz("adres çubuğu temiz", new URL(page.url()).search === "", page.url());
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u6-kabuk.png" });
    await ctx.close();
  }

  // 5) Kod modu bozulmadı
  await ayar({ ucretsiz_sn: "40" });
  {
    const { ctx, page } = await yeniSayfa();
    await page.goto(`${TABAN}/?k=TEST01&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    yaz("kod modu: giriş ve kalan hak", /\d/.test(await page.textContent("#kalan-hak")), `${await page.textContent("#giris-rozet")} · ${await page.textContent("#kalan-hak")} · ${page.url()}`);
    await page.goto(`${TABAN}/`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    yaz("kod hatırlanıyor", true);
    yaz("5. sayfada konsol hatası yok", page.hatalar.length === 0, page.hatalar.join(" / "));
    await ctx.close();
  }

  // 6) Uygulama kapalıyken neden, başlat düğmesinin hemen üstünde ve ekranda görünür
  await ayar({ uygulama_acik: "0" });
  {
    const { ctx, page } = await yeniSayfa();
    await page.goto(`${TABAN}/?uygulama=1&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    await page.waitForSelector("#servis-hata:not([hidden])", { timeout: 5000 });
    const kutu = await page.locator("#servis-hata").boundingBox();
    const dugme = await page.locator("#basla").boundingBox();
    yaz("kapalıyken neden ilk bakışta görünür", kutu && dugme && kutu.y + kutu.height <= 844 && kutu.y < dugme.y && (await page.isDisabled("#basla")), `${(await page.textContent("#servis-hata")).trim()} · y=${kutu && Math.round(kutu.y)}`);
    await page.screenshot({ path: (process.env.CIKTI || "/tmp") + "/u9-kapali.png" });
    await ctx.close();
  }
  await ayar({ uygulama_acik: "1" });

  // 7) Prova sürerken sayfa arka plana geçerse prova hemen kapanır (telefonda dakika boşa gitmesin)
  {
    const { ctx, page } = await yeniSayfa();
    let wsKapandi = false;
    page.on("websocket", (w) => { if (w.url().includes("/api/canli")) w.on("close", () => (wsKapandi = true)); });
    await page.goto(`${TABAN}/?uygulama=1&uye=test-ek-0001&dil=tr`);
    await page.waitForSelector("#ekran-giris:not([hidden])", { timeout: 8000 });
    await page.click("#basla");
    await page.waitForSelector("#ekran-izin:not([hidden])");
    await page.check("#onay-yas"); await page.check("#onay-riza"); await page.check("input[name=hafiza][value=evet]");
    await page.click("#izin-kabul");
    await page.waitForFunction(() => ["dinliyor", "konusuyor"].includes(document.querySelector("#durum").dataset.durum), null, { timeout: 15000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { value: true, configurable: true });
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForSelector("#ekran-mesaj:not([hidden])", { timeout: 5000 });
    await page.waitForTimeout(800);
    const metin = await page.textContent("#mesaj-metin");
    yaz("arka planda prova kapanır, bağlantı kesilir", metin.startsWith("Sayfadan ayrıldın") && wsKapandi, metin);
    yaz("7. sayfada konsol hatası yok", page.hatalar.length === 0, page.hatalar.join(" / "));
    await ctx.close();
  }

  await tarayici.close();
  console.log(sonuc.join("\n"));
  console.log(sonuc.some((s) => s.startsWith("KALDI")) ? "SONUÇ: KALAN VAR" : "SONUÇ: HEPSİ GEÇTİ");
})().catch((e) => { console.log(sonuc.join("\n")); console.error("TEST HATASI", e); process.exit(1); });
