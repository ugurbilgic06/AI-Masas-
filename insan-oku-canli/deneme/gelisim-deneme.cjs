// Gelişimin ekranı, izin ekranındaki hafıza sorusu ve yarım kalan provaya dönüş (web 0.4.0, dil ayrımı 0.4.2).
// Yerel wrangler dev + sahte model + sahte RevenueCat açık olmalı. CIKTI=klasör verilirse ekran görüntüleri yazılır.
// Bölümler ayrı cihazlardır ve yan yana çalışır.
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const TABAN = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const CIKTI = process.env.CIKTI || "";
const WRANGLER = process.env.WRANGLER || "wrangler";
if (CIKTI) fs.mkdirSync(CIKTI, { recursive: true });
const sonuc = [];
const yaz = (ad, ok, ek = "") => {
  const s = `${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`;
  sonuc.push(s);
  console.log(s);
};
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const kim = (cihaz) => crypto.createHash("sha256").update("hafiza|" + cihaz).digest().subarray(0, 8).toString("hex");
const d1 = (sql) => {
  const c = execFileSync(WRANGLER, ["d1", "execute", "DB", "--local", "--json", "--command", sql], { cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results || [];
};
const ayar = (a) => fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
const sunucu = async (cihaz) => (await fetch(`${TABAN}/api/hafiza?cihaz=${cihaz}`)).json();
const modelKaydi = async () => (await (await fetch(`${MODEL}/kayit?bas=0`)).json()).satirlar;
const kopru = () => { window.IOCanli = { ekPaketAl: async () => ({ iptal: true }), uyelikAc: async () => ({ iptal: true }), fiyatlar: async () => ({}) }; };

(async () => {
  await ayar({ uygulama_acik: "1", satis_acik: "1", ucretsiz_sn: "300", ucretsiz_gunluk_sn: "36000", ag_ucretsiz_sn: "36000", kodlar: "" });
  const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const ortam = async ({ init, dil = "tr-TR", en = 390, boy = 844, depo = null, olcek = CIKTI ? 2 : 1 } = {}) => {
    const ctx = await tarayici.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: olcek, isMobile: true, hasTouch: true, permissions: ["camera", "microphone"], locale: dil });
    if (init) await ctx.addInitScript(init);
    if (depo) await ctx.addInitScript((d) => { if (!localStorage.getItem("io-canli")) localStorage.setItem("io-canli", JSON.stringify(d)); }, depo);
    const hatalar = [];
    const sayfa = async (soru = "?uygulama=1&dil=tr") => {
      const page = await ctx.newPage();
      page.ws = [];
      page.on("websocket", (w) => page.ws.push(w.url()));
      page.on("pageerror", (e) => hatalar.push("pageerror: " + e.message));
      page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
      await page.goto(`${TABAN}/${soru}`);
      return page;
    };
    return { ctx, sayfa, hatalar };
  };
  const cek = async (page, ad, tam = false) => {
    const g = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    if (g[0] > g[1]) yaz(`yatay taşma yok (${ad})`, false, g.join(" > "));
    if (!CIKTI) return;
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]));
    await page.screenshot({ path: `${CIKTI}/${ad}.png`, fullPage: tam });
  };
  const depoOku = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("io-canli") || "{}"));
  const ekran = (page, ad, ms = 10000) => page.waitForSelector(`#ekran-${ad}:not([hidden])`, { timeout: ms });
  const izinVer = async (page, secim) => {
    await ekran(page, "izin");
    await page.check("#onay-yas");
    await page.check("#onay-riza");
    if (secim) await page.check(`input[name=hafiza][value=${secim}]`);
  };
  const canli = (page) => page.waitForFunction(() => ["dinliyor", "konusuyor"].includes(document.querySelector("#durum").dataset.durum), null, { timeout: 15000 });
  const bitirKarne = async (page, t0) => {
    await page.waitForTimeout(Math.max(0, 21500 - (Date.now() - t0)));
    await page.click("#bitir");
    await ekran(page, "karne", 25000);
  };
  const arkaPlan = (page) => page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
  });
  const yazi = (page, s) => page.textContent(s).then((x) => (x || "").trim());

  // A) Yeni kullanıcı: soru zorunlu ve boş gelir, "evet" kabul kaydı yazar, koç yeniden sormaz; karne Gelişimin'de.
  //    Sonra yarım kalan prova: mesaj ekranından ve kapanıp açılan uygulamadan dönüş; silme ve kapatma.
  const A = async () => {
    const o = await ortam({ init: kopru });
    let page = await o.sayfa();
    await ekran(page, "giris");
    await page.waitForTimeout(500);
    yaz("A yeni kullanıcıda Gelişimin kartı ve yarım not yok, küre büyük", (await page.isHidden("#gelisim-ac")) && (await page.isHidden("#yarim-not")) && !(await page.$eval("#ekran-giris", (e) => e.classList.contains("dolu"))));
    yaz("A düğme: Provayı başlat", (await yazi(page, "#basla")) === "Provayı başlat");
    await page.click("#basla");
    await izinVer(page, null);
    yaz("A hafıza sorusu boş geliyor, yanıtsız başlanmıyor, eksik olan söyleniyor", (await page.isDisabled("#izin-kabul")) && (await page.$$eval("input[name=hafiza]", (r) => r.every((x) => !x.checked))) && (await page.isVisible("#izin-kalan")));
    yaz("A iki yanıt aynı görünüyor", await page.$$eval(".hafiza-soru .onay", (x) => { const s = x.map((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.borderColor, c.fontWeight, c.fontSize, e.offsetHeight].join(); }); return s.length === 2 && s[0] === s[1]; }));
    await cek(page, "g01-izin", true);
    await page.check("input[name=hafiza][value=evet]");
    yaz("A yanıt verilince başlanabiliyor", (await page.isEnabled("#izin-kabul")) && (await page.isHidden("#izin-kalan")));
    await page.click("#izin-kabul");
    let t0 = Date.now();
    await canli(page);
    const cihaz = (await depoOku(page)).cihaz;
    let s = await sunucu(cihaz);
    yaz("A evet: kabul kaydı sunucuda", s.izin > 0 && !s.kapali);
    yaz("A bağlantı izin=3 taşıyor", /[?&]izin=3(&|$)/.test(page.ws.find((u) => u.includes("/api/canli")) || ""));
    await bitirKarne(page, t0);
    await page.waitForSelector("#ekran-karne [data-gelisim]:not([hidden])", { timeout: 8000 });
    await cek(page, "g02-karne");
    yaz("A karne çıkınca yarım prova işareti yok", !(await depoOku(page)).yarim);
    await page.click("#ekran-karne [data-gelisim]");
    await ekran(page, "gelisim");
    yaz("A Gelişimin: bir karne, hedef ve sıradaki alıştırma", (await page.$$eval(".kayit", (x) => x.length)) === 1 && (await yazi(page, "#gelisim-hedef")).length > 5 && (await yazi(page, "#gelisim-alistirma")).length > 5, `${await yazi(page, "#gelisim-meta")} | ${await yazi(page, "#gelisim-hedef")}`);
    yaz("A tek provada ritim çizilmiyor, alıştırma kartta yinelenmiyor", (await page.isHidden("#gelisim-ritim")) && (await page.$$eval(".kayit-alistirma", (x) => x.length)) === 0);
    yaz("A hafıza anahtarı açık", (await page.getAttribute("#hafiza-anahtar", "aria-checked")) === "true");
    await page.click("[data-gelisim-geri]");
    yaz("A geri: karneye dönüyor", await page.isVisible("#ekran-karne"));
    await page.click("#ekran-karne [data-yeni]");
    await ekran(page, "giris");
    yaz("A girişte Gelişimin kartı sıradaki alıştırmayı yazıyor", /^Sıradaki alıştırman: .{5}/.test(await yazi(page, "#gk-metin")), (await yazi(page, "#gk-metin")).slice(0, 70));
    await cek(page, "g03-giris");

    // Yarım kalan prova: uygulamadan çıkış
    await page.click("#basla");
    t0 = Date.now();
    await canli(page);
    yaz("A izin yeniden sorulmuyor", true);
    await page.waitForTimeout(Math.max(0, 22500 - (Date.now() - t0)));
    await arkaPlan(page);
    await ekran(page, "mesaj");
    yaz("A mesaj ekranında kaldığın yerden devam", (await page.isVisible("#mesaj-devam")) && (await yazi(page, "#mesaj-devam")) === "Kaldığın yerden devam et" && (await page.isVisible("#mesaj-basa")) && /kaldığın yerden devam edebilirsin\.$/.test(await yazi(page, "#mesaj-metin")) && (await page.$eval("#ekran-mesaj", (e) => e.classList.contains("duraklatildi"))), await yazi(page, "#mesaj-metin"));
    await cek(page, "g04-mesaj");
    await page.waitForTimeout(1800);
    await page.click("#mesaj-devam");
    await canli(page);
    await page.waitForTimeout(1500);
    yaz("A koç yarım kalan provaya dönüyor", (await modelKaydi()).some((x) => x.startsWith("metin ") && /yarıda kalan bu provaya geri döndü/.test(x)));
    // Uygulama prova sırasında kapanırsa: açılışta not ve düğme
    await page.waitForTimeout(21500);
    await page.close({ runBeforeUnload: false });
    page = await o.sayfa();
    await ekran(page, "giris");
    await page.waitForTimeout(500);
    yaz("A kapanıp açılınca yarım prova notu ve düğmesi", (await page.isVisible("#yarim-not")) && (await yazi(page, "#basla")) === "Kaldığın yerden devam et", await yazi(page, "#yarim-metin"));
    await cek(page, "g05-giris-yarim");
    await page.click('.senaryo[data-senaryo="sunum"]');
    const baska = await yazi(page, "#basla");
    await page.click('.senaryo[data-senaryo="gorusme"]');
    yaz("A başka senaryoda düğme olağan", baska === "Provayı başlat" && (await yazi(page, "#basla")) === "Kaldığın yerden devam et");

    // Silme: vazgeç, sonra sil
    await page.click("#gelisim-ac");
    await ekran(page, "gelisim");
    await page.click("#hafiza-sil");
    await page.waitForSelector("#onay-pencere[open]");
    await cek(page, "g06-sil");
    await page.click("#onay-pencere .ikincil");
    await page.waitForTimeout(300);
    yaz("A silmekten vazgeçilebiliyor", (await sunucu(cihaz)).provalar.length === 1 && (await page.$$eval(".kayit", (x) => x.length)) === 1);
    await page.click("#hafiza-sil");
    await page.click("#onay-evet");
    await page.waitForSelector("#bildirim:not([hidden])");
    s = await sunucu(cihaz);
    yaz("A sil: karneler silindi, hafıza açık kaldı", s.provalar.length === 0 && !s.kapali && s.izin > 0 && (await page.$$eval(".kayit", (x) => x.length)) === 0 && (await page.isHidden("#hafiza-sil")), await yazi(page, "#bildirim"));
    yaz("A silince yarım prova işareti de gitti", !(await depoOku(page)).yarim);
    await cek(page, "g07-gelisim-bos");
    yaz("A konsol hatası yok", o.hatalar.length === 0, o.hatalar.join(" / ").slice(0, 200));
    await o.ctx.close();
  };

  // B) "Hayır": kapalı işareti, karne ekranda ama saklanmaz, yarım prova işareti tutulmaz. Sonra anahtarla açılıp kapanır.
  const B = async () => {
    const o = await ortam({ init: kopru });
    const page = await o.sayfa();
    await ekran(page, "giris");
    await page.click("#basla");
    await izinVer(page, "hayir");
    await page.click("#izin-kabul");
    const t0 = Date.now();
    await canli(page);
    const cihaz = (await depoOku(page)).cihaz;
    yaz("B hayır: sunucuda kapalı, bağlantıda izin yok", (await sunucu(cihaz)).kapali && !/[?&]izin=/.test(page.ws.find((u) => u.includes("/api/canli")) || ""));
    await bitirKarne(page, t0);
    await page.waitForTimeout(2500);
    let s = await sunucu(cihaz);
    yaz("B karne ekranda, sunucuda karne yok", s.kapali && s.provalar.length === 0 && (await yazi(page, "#karne-ozet")).length > 5);
    await page.click("#ekran-karne [data-yeni]");
    await ekran(page, "giris");
    yaz("B kart: hafıza kapalı", (await yazi(page, "#gk-metin")) === "Koçun hafızası kapalı.");
    await page.click("#gelisim-ac");
    await ekran(page, "gelisim");
    yaz("B anahtar kapalı", (await page.getAttribute("#hafiza-anahtar", "aria-checked")) === "false", await yazi(page, "#gelisim-alt"));
    await cek(page, "g08-gelisim-kapali");
    await page.click("#hafiza-anahtar");
    await page.waitForFunction(() => document.querySelector("#hafiza-anahtar").getAttribute("aria-checked") === "true");
    s = await sunucu(cihaz);
    yaz("B anahtarla açıldı (sorusuz)", !s.kapali && s.izin > 0 && (await depoOku(page)).hafiza === "evet");
    await page.click("#hafiza-anahtar");
    await page.waitForFunction(() => document.querySelector("#hafiza-anahtar").getAttribute("aria-checked") === "false");
    yaz("B karne yokken kapatma sorusuz", (await sunucu(cihaz)).kapali && (await depoOku(page)).hafiza === "hayir");
    // Uygulama sosyal verileri silerken yaptığı gibi: sunucuda sıfırla, telefonda izin ve hafıza alanlarını sil
    await fetch(`${TABAN}/api/hafiza`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz, islem: "sifirla" }) });
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem("io-canli"));
      for (const a of ["izin", "izinT", "hafiza", "hafizaBekler", "yarim"]) delete d[a];
      localStorage.setItem("io-canli", JSON.stringify(d));
    });
    const yeni = await o.sayfa();
    await ekran(yeni, "giris");
    await yeni.waitForTimeout(700);
    const kartsiz = await yeni.isHidden("#gelisim-ac");
    await yeni.click("#basla");
    await izinVer(yeni, null);
    yaz("B veriler silinince izin ve hafıza soruları boş geliyor", kartsiz && (await yeni.$$eval("input[name=hafiza]", (x) => x.every((e) => !e.checked))) && (await yeni.isDisabled("#izin-kabul")) && (await yeni.isVisible("#izin-kalan")));
    yaz("B konsol hatası yok", o.hatalar.length === 0, o.hatalar.join(" / ").slice(0, 200));
    await o.ctx.close();
  };

  // C) Dolu Gelişimin (yerel veritabanına örnek karneler), metin güvenliği, kapatma onayı, uygulamadan doğrudan açılış
  const C = async () => {
    const cihaz = "gelisim-" + crypto.randomBytes(8).toString("hex");
    const K = kim(cihaz);
    const gun = 86400e3;
    const ornek = [
      ["sunum", 0.05, 252, { ozet: "Bir dakikalık sunumunu akıcı anlattın; sonlara doğru sesin hızlandı.", iyi: ["Kameraya düzenli baktın", "Ellerin açık ve görünürdü"], gelistir: ["Son cümlende yavaşla", "Omuzlarını gevşek tut"], alistirma: "Sunumunun son cümlesini üç kez, her seferinde biraz daha yavaş söyle." }, null],
      ["gorusme", 1.1, 341, { ozet: "Sorulara net yanıt verdin <img src=x onerror=window.XSS=1> ve sakin kaldın.", iyi: ["Sakin bir hızla konuştun"], gelistir: ["Yanıt verirken bakışını ekrana indirme"], alistirma: "Kendini 30 saniyede, yalnız kameraya bakarak tanıt." }, "Ocak başında iş görüşmem var"],
      ["zor", 4, 188, { ozet: "Zam talebini ilk cümlede söyledin; duraklayınca kollarını kavuşturdun.", iyi: ["Talebini açık söyledin"], gelistir: ["Kollarını açık tut"], alistirma: "Talebini tek cümleyle söyle, sonra üç saniye sessiz kal." }, null],
      ["tanisma", 9, 126, { ozet: "Gülümsemen doğal geldi; adını biraz hızlı söyledin.", iyi: ["Doğal gülümsedin"], gelistir: ["Adını yavaş söyle"], alistirma: "Adını ve ne yaptığını iki cümlede söyle." }, null],
    ];
    const simdi = Date.now();
    d1(ornek.map(([s, g, sn, k, h]) => `INSERT INTO hafiza (kim, zaman, son, parca, dil, senaryo, sure_sn, karne, hedef) VALUES ('${K}', ${Math.round(simdi - g * gun)}, ${Math.round(simdi - g * gun)}, 0, 'tr', '${s}', ${sn}, '${JSON.stringify(k).replace(/'/g, "''")}', ${h ? `'${h}'` : "NULL"})`).join(";") + `;INSERT INTO hafiza_izin (kim, zaman, kaynak) VALUES ('${K}', ${Math.round(simdi - 9 * gun)}, 'ses')`);
    // 1.2.0'dan gelen kullanıcı: izin 2 ile verilmiş, hafızaya sesli "evet" denmiş
    const o = await ortam({ init: kopru, depo: { cihaz, dil: "tr", senaryo: "gorusme", izin: 2, yarim: { senaryo: "zor", zaman: simdi - 5 * 60000 } } });
    let page = await o.sayfa();
    await ekran(page, "giris");
    await page.waitForSelector("#gelisim-ac:not([hidden])");
    await cek(page, "g09-giris-dolu");
    yaz("C yarım prova başka senaryodaysa düğme olağan, kart onu söylüyor", (await yazi(page, "#basla")) === "Provayı başlat" && (await yazi(page, "#yarim-metin")) === "Zor konuşma · 5 dk önce", await yazi(page, "#yarim-metin"));
    await page.click("#yarim-not");
    await ekran(page, "izin");
    yaz("C yarım prova kartı o senaryoyu seçip başlatıyor", (await depoOku(page)).senaryo === "zor" && (await page.getAttribute('.senaryo[data-senaryo="zor"]', "aria-pressed")) === "true");
    yaz("C 1.2.0'dan gelene izin yeniden soruluyor, sesli evet seçili geliyor", (await page.isChecked("input[name=hafiza][value=evet]")) && (await page.isDisabled("#izin-kabul")));
    await page.click("#ekran-izin [data-geri]");
    await page.click("#gelisim-ac");
    await ekran(page, "gelisim");
    const n = await page.$$eval(".kayit", (x) => x.map((e) => [e.dataset.senaryo, e.open, e.querySelector(".kayit-ust span").textContent]));
    yaz("C dört karne, en yenisi açık", n.length === 4 && n[0][1] && !n[1][1] && n[0][0] === "sunum" && n[0][2] === "Bugün · 4 dk" && n[1][2] === "Dün · 6 dk", JSON.stringify(n));
    yaz("C hedef eski provadan da görünüyor", (await yazi(page, "#gelisim-hedef")) === "Ocak başında iş görüşmem var");
    const r = await page.$$eval(".ritim-prova", (x) => x.map((e) => [e.dataset.senaryo, Math.round(e.querySelector(".ritim-isik").offsetHeight)]));
    yaz("C ritim eskiden yeniye, sütun boyu süreyle orantılı", r.map((x) => x[0]).join() === "tanisma,zor,gorusme,sunum" && [126, 188, 341, 252].every((sn, i) => Math.abs(r[i][1] - (60 * sn) / 341) <= 1) && (await yazi(page, ".ritim-prova.son .ritim-deger")) === "4 dk", JSON.stringify(r));
    yaz("C en yeni alıştırma yalnız başta, eskiler kartlarında", (await page.$$eval(".kayit", (x) => x.map((e) => e.querySelectorAll(".kayit-alistirma").length).join())) === "0,1,1,1");
    await cek(page, "g10-gelisim");
    await page.click(".ritim-prova:nth-child(2)");
    yaz("C sütuna dokununca o karne açılıyor", await page.$eval(".kayit:nth-child(3)", (e) => e.open && e.dataset.senaryo === "zor"));
    await page.click(".kayit:nth-child(3) summary");
    await page.click(".kayit:nth-child(2) summary");
    yaz("C karne metni düz yazı (HTML çalışmıyor)", (await page.$$eval(".kayit img", (x) => x.length)) === 0 && !(await page.evaluate(() => window.XSS)) && /<img src=x/.test(await yazi(page, ".kayit:nth-child(2) .kayit-ozet")));
    await cek(page, "g11-gelisim-tam", true);
    await page.click("#hafiza-anahtar");
    await page.waitForSelector("#onay-pencere[open]");
    await cek(page, "g12-kapat");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    yaz("C kapatma Esc ile iptal", !(await sunucu(cihaz)).kapali && (await page.getAttribute("#hafiza-anahtar", "aria-checked")) === "true");
    await page.close();
    // Dilini değiştiren kullanıcı: Türkçe alıştırma İngilizce ekranın başına çıkmaz, kendi kartında durur.
    const alistirmalar = () => page.$$eval(".kayit", (x) => x.map((e) => e.querySelectorAll(".kayit-alistirma").length).join());
    page = await o.sayfa("?uygulama=1&dil=en");
    await ekran(page, "giris");
    await page.waitForSelector("#gelisim-ac:not([hidden])");
    const enGiris = await yazi(page, "#gk-metin");
    await cek(page, "g09-giris-dil-degisti");
    await page.click("#gelisim-ac");
    await ekran(page, "gelisim");
    yaz("C başka dildeki alıştırma başa çıkmıyor, kartında duruyor", enGiris === "Your reports are kept here." && !(await page.isVisible("#gelisim-alistirma-blok")) && (await alistirmalar()) === "1,1,1,1", `${enGiris} | ${await alistirmalar()}`);
    await page.close();
    const enZaman = Math.round(simdi - 2 * gun);
    d1(`INSERT INTO hafiza (kim, zaman, son, parca, dil, senaryo, sure_sn, karne, hedef) VALUES ('${K}', ${enZaman}, ${enZaman}, 0, 'en', 'tanisma', 150, '${JSON.stringify({ ozet: "You smiled early.", iyi: ["Warm smile"], gelistir: ["Slow down"], alistirma: "Say your name, then pause for two seconds." })}', NULL)`);
    page = await o.sayfa("?uygulama=1&dil=en");
    await ekran(page, "giris");
    await page.waitForSelector("#gelisim-ac:not([hidden])");
    const enSira = await yazi(page, "#gk-metin");
    await page.click("#gelisim-ac");
    await ekran(page, "gelisim");
    yaz("C ekranın dilindeki en yeni alıştırma başta, kartında yinelenmiyor", enSira === "Your next exercise: Say your name, then pause for two seconds." && (await yazi(page, "#gelisim-alistirma")) === "Say your name, then pause for two seconds." && (await alistirmalar()) === "1,1,0,1,1", `${enSira} | ${await alistirmalar()}`);
    await page.close();
    d1(`DELETE FROM hafiza WHERE kim = '${K}' AND dil = 'en'`);
    // Uygulamadan doğrudan açılış ve İnsan Oku'ya dönüş
    page = await o.sayfa("?uygulama=1&dil=tr&ekran=gelisim&donus=%3Fdeneme%3Ddonus");
    await ekran(page, "gelisim");
    yaz("C ekran=gelisim doğrudan açılıyor", (await page.$$eval(".kayit", (x) => x.length)) === 4);
    await page.click("[data-gelisim-geri]");
    await page.waitForURL(/deneme=donus/, { timeout: 5000 });
    yaz("C geri düğmesi uygulamaya dönüyor", true, new URL(page.url()).search);
    await page.close();
    page = await o.sayfa("?uygulama=1&dil=tr&ekran=gelisim");
    await ekran(page, "gelisim");
    await page.click("#hafiza-anahtar");
    await page.click("#onay-evet");
    await page.waitForFunction(() => document.querySelector("#hafiza-anahtar").getAttribute("aria-checked") === "false");
    const s = await sunucu(cihaz);
    yaz("C onaylanınca hafıza kapandı ve silindi", s.kapali && s.provalar.length === 0 && (await page.$$eval(".kayit", (x) => x.length)) === 0);
    yaz("C konsol hatası yok", o.hatalar.length === 0, o.hatalar.join(" / ").slice(0, 200));
    await o.ctx.close();
  };

  // D) Seçim sunucuya ulaşmazsa: prova yine başlar, seçim sonra yazılır. İngilizce metinler ve dar ekran.
  const E = async () => {
    const o = await ortam({ init: kopru, dil: "en-US", en: 320, boy: 568 });
    const page = await o.sayfa("?uygulama=1&dil=en");
    await ekran(page, "giris");
    await o.ctx.route("**/api/hafiza", (r) => (r.request().method() === "POST" ? r.abort() : r.continue()));
    await page.click("#basla");
    await izinVer(page, "evet");
    await cek(page, "g13-izin-en-320", true);
    await page.click("#izin-kabul");
    const t0 = Date.now();
    await canli(page);
    const d = await depoOku(page);
    yaz("D sunucuya yazılamayan seçim bekletiliyor, prova başlıyor", d.hafiza === "evet" && !!d.hafizaBekler && Date.now() - t0 < 9000, `${Date.now() - t0} ms`);
    yaz("D bağlantı yine izin=3 taşıyor", /[?&]izin=3(&|$)/.test(page.ws.find((u) => u.includes("/api/canli")) || ""));
    await o.ctx.unroute("**/api/hafiza");
    // Model aracı çağırmak yerine çağrıyı yazıya dökerse: altyazıda görünmez, ipucu ekrana düşer.
    await page.evaluate(() => {
      window.GORULEN = [];
      new MutationObserver(() => window.GORULEN.push(document.querySelector("#altyazi").textContent)).observe(document.querySelector("#altyazi"), { childList: true, characterData: true, subtree: true });
    });
    await page.waitForFunction(() => document.querySelector("#durum").dataset.durum === "dinliyor", null, { timeout: 15000 });
    await page.click("#kontrol");
    await page.waitForFunction(() => !document.querySelector("#ipucu").hidden, null, { timeout: 8000 });
    const gorulen = await page.evaluate(() => window.GORULEN);
    yaz("D yazıya dökülen araç çağrısı altyazıda görünmüyor, ipucu ekrana düşüyor", (await yazi(page, "#ipucu")) === "Keep your hands visible" && gorulen.length > 1 && gorulen.every((x) => !/[_<>]|metin|tool|\(/.test(x)) && (await yazi(page, "#altyazi")) === "Your posture is upright, nice.", JSON.stringify([await yazi(page, "#altyazi"), await yazi(page, "#ipucu")]));
    const ayikla = await page.evaluate(() => {
      const d = [
        ['Bize kendinden bahseder misin?\n    \n    (Ekrana tip yazalım)\n    ekrana_yaz(metin="Kamera göz hizasında")', "Bize kendinden bahseder misin?", "Kamera göz hizasında"],
        ["ekrana_yaz(metin='Çeneni kaldır') Şimdi yeniden dene.", "Şimdi yeniden dene.", "Çeneni kaldır"],
        ['Güzel. ```tool_code\nprint(default_api.ekrana_yaz(metin="Omuzlarını bırak"))\n```', "Güzel.", "Omuzlarını bırak"],
        ['Peki. ekrana_yaz({"metin": "Kameraya bak"})', "Peki.", "Kameraya bak"],
        ['Teşekkürler. karne(ozet="İyi geçti.", iyi=["Dik durdun"], gelistir=["Yavaşla"])', "Teşekkürler.", ""],
        ["Peki, hafiza(hatirla=false) hafızamı sildim.", "Peki, hafızamı sildim.", ""],
        ["Karne (kısa bir özet) birazdan ekranda.", "Karne (kısa bir özet) birazdan ekranda.", ""],
        ['Böylece temas daha güçlü olur.\n<tool_code>\nekrana_yaz(metin="Gözlerini kameraya odakla")\n</tool_code>', "Böylece temas daha güçlü olur.", "Gözlerini kameraya odakla"],
        ['Durmayı dene.\n\n<tool_code>\nprint(ekrana_yaz(metin="Aralarda nefes al"))\n</tool_code>\nPeki, neden bu iş?', "Durmayı dene. Peki, neden bu iş?", "Aralarda nefes al"],
        ['Güzel. <tool_code>ekrana_yaz(metin="Kameraya bak") Şimdi yeniden dene.', "Güzel. Şimdi yeniden dene.", "Kameraya bak"],
      ];
      // Her örnek harf harf de verilir: hiçbir ara adımda araç adı ya da değişkeni görünmemeli.
      return d.map(([ham, metin, ipucu]) => {
        const s = aracYazisi(ham);
        const sizinti = [...ham].map((_, i) => aracYazisi(ham.slice(0, i + 1)).metin).find((x) => /[_<>`]|metin|hatirla|ozet=|karne\(|yazalım|tool|print/.test(x) || (ham.includes("<tool_code>") && /ekran/.test(x)));
        return s.metin === metin && s.ipucu === ipucu && !sizinti ? "" : JSON.stringify([s, sizinti]);
      }).filter(Boolean);
    });
    yaz("D araç yazısı ayıklama örnekleri (harf harf)", ayikla.length === 0, ayikla.join(" ").slice(0, 300));
    await bitirKarne(page, t0);
    await page.waitForSelector("#ekran-karne [data-gelisim]:not([hidden])", { timeout: 8000 });
    const s = await sunucu(d.cihaz);
    yaz("D seçim sonra sunucuya yazıldı, karne saklandı", s.izin > 0 && s.provalar.length === 1 && !(await depoOku(page)).hafizaBekler);
    await page.click("#ekran-karne [data-gelisim]");
    await ekran(page, "gelisim");
    const tum = await page.evaluate(() => document.querySelector("#ekran-gelisim").innerText);
    yaz("D İngilizce ekranda Türkçe arayüz sözü yok", /Your progress/.test(tum) && /1 practice · \d+ min/i.test(tum) && !/Gelişimin|Hafıza|Karne|Sıradaki/.test(tum), tum.replace(/\s+/g, " ").slice(0, 120));
    await cek(page, "g14-gelisim-en-320", true);
    yaz("D konsol hatası yok (engellenen istek dışında)", o.hatalar.filter((x) => !/ERR_FAILED/.test(x)).length === 0, o.hatalar.join(" / ").slice(0, 200));
    await o.ctx.close();
  };

  const sec = process.argv.slice(2);
  const bolum = { A, B, C, D: E };
  await Promise.all(Object.entries(bolum).filter(([k]) => !sec.length || sec.includes(k)).map(([k, f]) => f().catch((e) => yaz(`${k} bölümü yarıda kaldı`, false, String(e.message || e).split("\n")[0].slice(0, 220)))));
  await tarayici.close();
  const kalan = sonuc.filter((x) => x.startsWith("KALDI"));
  console.log(kalan.length ? `\n${kalan.length} KONTROL KALDI (${sonuc.length})` : `\nHEPSİ GEÇTİ (${sonuc.length})`);
  process.exit(kalan.length ? 1 : 0);
})();
