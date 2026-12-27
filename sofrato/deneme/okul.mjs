// Sofrato Şef okulu: ana sayfadaki okul şeridi, Şef okulu ekranı (karne, sıradaki ders, üç bölüm), tarif sayfasındaki
// ders etiketi ve "Derse başla", Keşfet'teki okul kutusu, yarım dersin bitirilmesi (sahte şef son adımı onaylar), ders
// sonu karnesi, İlk ders rozeti, "Sıradaki ders" ve geri dönüş, mezuniyet görünümü, şefe giden ders kipi
// (sahte model günlüğünde okul-notu), koyu tema ve Arapça (sağdan sola) taşma.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/okul.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/okul`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";
const DERSLER = ["bicak-tutusu", "sogan-dograma", "julyen-dograma", "yumurta-haslama", "fransiz-omleti", "pirinc-pilavi", "besamel-sos", "hamur-yogurma", "tabaga-sunum"];

const gunluk = async () => (await (await fetch(MODEL + "/gunluk")).text()).split("\n");
let gunlukBas = 0;
const gunlukIsaretle = async () => (gunlukBas = (await gunluk()).length);
const yeniGunluk = async () => (await gunluk()).slice(Math.max(0, gunlukBas - 1));

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});

async function sayfaAc({ dil = "tr", koyu = false, ek = {} } = {}) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: dil === "ar" ? "ar-EG" : "tr-TR",
    timezoneId: "Europe/Istanbul",
    colorScheme: koyu ? "dark" : "light",
    permissions: ["microphone", "camera", "clipboard-read", "clipboard-write"],
  });
  const simdi = Date.now();
  await ctx.addInitScript(
    ([t, c, dil, ek]) => {
      if (!localStorage.getItem("sofrato"))
        localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ayar: dil === "tr" ? {} : { dil }, onay: { t, surum: 2, yazi: 1 }, profil: { diyet: "", kacin: [] }, ...ek }));
    },
    [simdi, `okul-deneme-${simdi.toString(36)}-${dil}${koyu ? "k" : ""}-abcdef`, dil, ek],
  );
  const page = await ctx.newPage();
  const hatalar = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|WebSocket|ERR_/.test(m.text()) && hatalar.push(m.text()));
  await page.goto(ADRES);
  await page.locator(".serit .kart").first().waitFor();
  await bekle(600);
  return { ctx, page, hatalar };
}

let no = 0;
async function cek(page, ad, tam = false) {
  await page.evaluate(() => document.fonts.ready);
  // Tam boy çekimde ekran dışındaki (tembel yüklenen) fotoğraflar da gelsin.
  await page.evaluate(async () => {
    const resimler = [...document.querySelectorAll("img")];
    for (const i of resimler) i.loading = "eager";
    await Promise.all(resimler.map((i) => (i.complete ? null : new Promise((c) => { i.onload = i.onerror = c; setTimeout(c, 4000); }))));
  });
  await bekle(350);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  if (tam) {
    await page.evaluate(() => {
      const e = document.querySelector(".ekran");
      document.documentElement.style.height = e.scrollHeight + "px";
      e.style.height = e.scrollHeight + "px";
    });
    await page.screenshot({ path: yol, fullPage: true });
    await page.evaluate(() => {
      document.documentElement.style.height = "";
      document.querySelector(".ekran").style.height = "";
    });
  } else await page.screenshot({ path: yol });
  console.log("  çekildi", yol);
}
const durum = (page) =>
  page.evaluate(() => {
    const x = window.__sofrato;
    const e = x.ders.etkin;
    return { ekran: x.ui.ekran, panel: x.ui.panel, tarif: x.ui.tarif?.id ?? null, hal: e?.hal ?? null, adim: e?.ilerleme.adim ?? null, sonuc: x.ders.sonuc ? { kod: x.ders.sonuc.kod, bitti: x.ders.sonuc.tarifBitti } : null };
  });
async function bekleDurum(page, kosul, ms = 20000, ad = "") {
  const son = Date.now() + ms;
  let d;
  while (Date.now() < son) {
    d = await durum(page);
    if (kosul(d)) return d;
    await bekle(250);
  }
  console.log("    zaman aşımı", ad, JSON.stringify(d));
  return d;
}
const tasma = (page, secici) =>
  page.evaluate((secici) => {
    const kok = document.querySelector(secici);
    if (!kok) return ["kök yok"];
    const r = kok.getBoundingClientRect();
    const sorun = [];
    for (const el of kok.querySelectorAll("*")) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.left < r.left - 1 || b.right > r.right + 1)) sorun.push(el.className?.baseVal ?? el.className);
      const metinli = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (metinli && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === "visible" && el.clientWidth) sorun.push("yatay " + el.className);
    }
    return sorun;
  }, secici);
const metin = async (loc) => ((await loc.textContent()) || "").replace(/\s+/g, " ").trim();

await fetch(`${MODEL}/ayar?bekle=0&hatirla=`);

// 1) Ana sayfadaki okul şeridi
console.log("Ana sayfa okul şeridi");
let { ctx, page, hatalar } = await sayfaAc();
const serit = page.locator("section.raf.okul");
kontrol("okul şeridi ana sayfada", (await serit.count()) === 1);
const numaralar = (await serit.locator(".ders-no").allTextContents()).map((s) => s.trim());
kontrol("dersler okul sırasıyla: Ders 01-03", numaralar.join(",") === DERSLER.slice(0, 3).map((_, i) => `Ders ${String(i + 1).padStart(2, "0")}`).join(","), numaralar.join(","));
kontrol("ilk kart Bıçak tutuşu", (await metin(serit.locator(".kart-isim").first())) === "Bıçak tutuşu", await metin(serit.locator(".kart-isim").first()));
kontrol("son kart Tüm dersler", (await metin(serit.locator(".serit button").last())) === "Tüm dersler");
await serit.getByRole("button", { name: /Şef okulu/ }).click();
let d = await bekleDurum(page, (x) => x.ekran === "okul", 4000, "okul");
kontrol("Başlık → Şef okulu ekranı", d.ekran === "okul", JSON.stringify(d));

// 2) Şef okulu ekranı
console.log("Şef okulu ekranı");
let okul = page.locator(".okul-ekrani");
kontrol("başlık Şef okulu", (await metin(okul.locator("h1"))) === "Şef okulu");
kontrol("ilerleme başlığın altında", (await metin(okul.locator(".giris .ilerleme"))) === "0/9 ders");
kontrol("karne 0/9 ders", (await metin(okul.locator(".karne .ders-sayisi"))) === "0/9 ders", await metin(okul.locator(".karne .ders-sayisi")));
kontrol("karnede 9 damga", (await okul.locator(".karne .damgalar > li").count()) === 9);
kontrol("mezuniyete 9 ders kaldı", (await okul.getByText("Mezuniyete 9 ders kaldı").count()) === 1);
kontrol("sıradaki ders Bıçak tutuşu", (await metin(okul.locator("section.siradaki h2"))) === "Bıçak tutuşu", await metin(okul.locator("section.siradaki h2")));
kontrol("sıradaki derste Ders 01 ve Derse başla", (await metin(okul.locator("section.siradaki .ders-no"))) === "Ders 01" && (await okul.locator("section.siradaki").getByRole("button", { name: "Derse başla" }).count()) === 1);
const bolumler = await okul.locator(".bolum h2").allTextContents();
kontrol("üç bölüm", bolumler.map((s) => s.trim()).join("|") === "Bıçak işleri|Ocak başı|Hamur ve tabak", bolumler.join("|"));
const satirSayilari = await okul.locator(".bolum").evaluateAll((b) => b.map((x) => x.querySelectorAll(".ders-satiri").length));
kontrol("bölümlerde 3, 4, 2 ders", satirSayilari.join(",") === "3,4,2", satirSayilari.join(","));
kontrol("güncel satır işaretli (aria-current)", (await okul.locator('.ders-satiri[aria-current="step"]').count()) === 1);
kontrol("telefon notu", (await okul.getByText(/telefonu tezgâhın karşısına yasla/).count()) === 1);
kontrol("taşma yok (açık tema)", (await tasma(page, ".okul-ekrani")).length === 0, (await tasma(page, ".okul-ekrani")).join(", "));
await cek(page, "okul-ekrani", true);

// 3) Ders tarif sayfası ve geri dönüş
console.log("Ders sayfası");
await okul.locator("section.siradaki").getByRole("button", { name: "Derse başla" }).click();
d = await bekleDurum(page, (x) => x.ekran === "tarif", 4000, "tarif");
kontrol("Derse başla → Bıçak tutuşu tarif sayfası", d.ekran === "tarif" && d.tarif === "bicak-tutusu", JSON.stringify(d));
kontrol("ders etiketi: Şef okulu · Ders 01", (await metin(page.locator(".ders-etiketi"))) === "Şef okulu · Ders 01", await metin(page.locator(".ders-etiketi")));
kontrol("düğme Derse başla", (await page.getByRole("button", { name: "Derse başla" }).count()) >= 1);
await cek(page, "ders-sayfasi");
await page.getByRole("button", { name: "Geri" }).first().click();
d = await bekleDurum(page, (x) => x.ekran === "okul", 4000, "geri-okul");
kontrol("geri → Şef okulu", d.ekran === "okul", JSON.stringify(d));
await okul.getByRole("button", { name: "Geri" }).first().click();
d = await bekleDurum(page, (x) => x.ekran === "mutfak", 4000, "geri-mutfak");
kontrol("Şef okulundan geri → Mutfak", d.ekran === "mutfak", JSON.stringify(d));

// 4) Keşfet'teki okul kutusu
console.log("Keşfet");
await page.evaluate(() => window.__sofrato.git("kesfet", null));
await bekle(500);
const kutu = page.locator("button.kategori", { hasText: "Şef okulu" }).first();
kontrol("Keşfet'te Şef okulu kutusu", (await kutu.count()) === 1);
await kutu.click();
d = await bekleDurum(page, (x) => x.ekran === "okul", 4000, "kesfet-okul");
kontrol("kutu → Şef okulu ekranı", d.ekran === "okul", JSON.stringify(d));
kontrol("sayfa hatası yok (1)", hatalar.length === 0, hatalar.join(" | "));
await ctx.close();

// 5) Yarım dersi bitirme, ders sonu karnesi, rozet ve sıradaki ders
console.log("Ders bitirme");
const t0 = Date.now();
({ ctx, page, hatalar } = await sayfaAc({ ek: { ilerleme: { "bicak-tutusu": { adim: 5, tamam: [0, 1, 2, 3, 4], son: t0 - 3600e3 } } } }));
await page.evaluate(() => window.__sofrato.git("okul", null));
okul = page.locator(".okul-ekrani");
await bekle(400);
kontrol("yarım ders: Derse devam et", (await okul.locator("section.siradaki").getByRole("button", { name: "Derse devam et" }).count()) === 1);
kontrol("yarım ders: 5/6 adım", (await metin(okul.locator("section.siradaki .adim-sayisi"))) === "5/6 adım", await metin(okul.locator("section.siradaki .adim-sayisi")));
kontrol("satırda 5/6 adım", (await metin(okul.locator(".ders-satiri .durum.yarim").first())) === "5/6 adım");
await okul.locator("section.siradaki").getByRole("button", { name: "Derse devam et" }).click();
await bekleDurum(page, (x) => x.ekran === "tarif", 4000, "tarif2");
await page.getByRole("button", { name: /6\. adımdan devam et/ }).first().click();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).waitFor({ timeout: 10000 });
await bekle(800);
await gunlukIsaretle();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).first().click();
d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "canli");
kontrol("şef bağlandı", d.hal === "canli", JSON.stringify(d));
// Sahte şef konuşmayı duyunca sırayla adımı onaylar; son adım onaylanınca ders biter.
const bitti = await page
  .waitForFunction(() => (window.__sofrato.kayit.ilerleme["bicak-tutusu"]?.tamam ?? []).length >= 6, null, { timeout: 45000 })
  .then(() => true)
  .catch(() => false);
kontrol("şef son adımı onayladı, ders tamam", bitti);
const g = await yeniGunluk();
kontrol("şefe ders kipi gitti (okul-notu)", g.some((s) => /okul-notu "Bıçak tutuşu"/.test(s)), g.filter((s) => /okul|tarif/.test(s)).slice(0, 3).join(" | "));
kontrol("ilk söz dersi tanıtıyor (okul-ilk)", g.some((s) => /okul-ilk/.test(s)));
await page.locator(".kamera-dugmeleri").getByRole("button", { name: "Pişirmeyi bitir" }).click();
d = await bekleDurum(page, (x) => x.ekran === "son", 10000, "son");
kontrol("ders sonu ekranı, tarif bitti", d.ekran === "son" && d.sonuc?.bitti === true, JSON.stringify(d));
const sonEkran = page.locator(".son");
kontrol("başlık: Dersi bitirdin!", (await sonEkran.getByText("Dersi bitirdin!").count()) === 1);
kontrol("ders sonunda küçük karne 1/9", (await metin(sonEkran.locator(".karne.kucuk .ders-sayisi"))) === "1/9 ders", await metin(sonEkran.locator(".karne .ders-sayisi")));
kontrol("yeni damga basıldı", (await sonEkran.locator(".karne .damga.yeni").count()) === 1);
kontrol("Yeni rozet: İlk ders", (await sonEkran.getByText("Yeni rozet: İlk ders").count()) === 1);
kontrol("Sıradaki ders ve Şef okuluna dön düğmeleri", (await page.getByRole("button", { name: "Sıradaki ders" }).count()) === 1 && (await page.getByRole("button", { name: "Şef okuluna dön" }).count()) === 1);
kontrol("okul dersinde Tabağını paylaş yok", (await page.getByRole("button", { name: /Tabağını paylaş/ }).count()) === 0);
await cek(page, "ders-sonu", true);
await page.getByRole("button", { name: "Sıradaki ders" }).click();
d = await bekleDurum(page, (x) => x.ekran === "tarif", 4000, "siradaki");
kontrol("Sıradaki ders → Soğan doğrama, Ders 02", d.tarif === "sogan-dograma" && (await metin(page.locator(".ders-etiketi"))) === "Şef okulu · Ders 02", JSON.stringify(d));
await page.getByRole("button", { name: "Geri" }).first().click();
d = await bekleDurum(page, (x) => x.ekran === "okul", 4000, "siradaki-geri");
kontrol("sıradaki dersten geri → Şef okulu", d.ekran === "okul", JSON.stringify(d));
kontrol("karne 1/9, ilk damga bitti", (await metin(okul.locator(".karne .ders-sayisi"))) === "1/9 ders" && (await okul.locator(".karne .damgalar > li").first().getAttribute("class")).includes("bitti"));
kontrol("sıradaki ders artık Soğan doğrama", (await metin(okul.locator("section.siradaki h2"))) === "Soğan doğrama", await metin(okul.locator("section.siradaki h2")));
kontrol("bitti satırı", (await metin(okul.locator(".ders-satiri").first().locator(".durum.bitti"))) === "Bitti");
await cek(page, "okul-bir-ders", true);
await okul.getByRole("button", { name: "Geri" }).click();
const kalanDersler = page.locator("section.raf.okul .ders-no");
await kalanDersler.first().waitFor();
kontrol("biten ders şeritten çıkar", (await kalanDersler.allTextContents()).map((s) => s.trim()).join(",") === "Ders 02,Ders 03,Ders 04");
await page.evaluate(() => window.__sofrato.git("defter", null));
await bekle(500);
const rozet = page.locator(".rozet", { hasText: "İlk ders" });
kontrol("defterde İlk ders rozeti kazanıldı", (await rozet.count()) === 1 && (await rozet.getAttribute("class")).includes("kazanildi"));
kontrol("defterde Şef okulu mezunu 1/9", /1\/9/.test(await metin(page.locator(".rozet", { hasText: "Şef okulu mezunu" }))), await metin(page.locator(".rozet", { hasText: "Şef okulu mezunu" })));
kontrol("sayfa hatası yok (2)", hatalar.length === 0, hatalar.join(" | "));
await ctx.close();

// 5b) Önce göster: şef adımın gösterim fotoğrafını büyük açar, kullanıcı dokunmazsa 15 sn sonra kendiliğinden kapanır
console.log("Önce göster");
await fetch(`${MODEL}/ayar?goster=1`);
({ ctx, page, hatalar } = await sayfaAc());
await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("sogan-dograma")));
await page.getByRole("button", { name: /Derse başla|Şefle pişir|adımdan devam et/ }).first().click();
await page.waitForFunction(() => { const x = window.__sofrato; return x?.ui?.ekran === "hazirlik" || !!x?.ders?.etkin; }, null, { timeout: 10000 });
if ((await page.evaluate(() => window.__sofrato.ui.ekran)) === "hazirlik") await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).waitFor({ timeout: 10000 });
await bekle(800);
await gunlukIsaretle();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).first().click();
d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "canli-goster");
kontrol("şef bağlandı (göster)", d.hal === "canli", JSON.stringify(d));
kontrol("adımın küçük gösterim fotoğrafı ekranda", (await page.locator(".ders-foto .foto").count()) === 1);
const pencere = page.locator("dialog[data-foto-pencere]");
const acildi = await pencere.waitFor({ state: "visible", timeout: 30000 }).then(() => true).catch(() => false);
const acilisT = Date.now();
kontrol("şef gösterim fotoğrafını büyük açtı", acildi);
kontrol("başlıkta Şef gösteriyor", acildi && (await pencere.getByText("Şef gösteriyor").count()) === 1);
kontrol("büyük fotoğraf bu adımınki (sogan-dograma-1)", acildi && /sogan-dograma-1\.jpg/.test((await pencere.locator("img").getAttribute("src")) || ""));
await bekle(700);
await cek(page, "sef-gosteriyor");
const gg = await yeniGunluk();
kontrol("şefe 'gösterildi' sonucu gitti", gg.some((s) => /arac_cikti.*gösterildi/.test(s)), gg.filter((s) => /arac/.test(s)).join(" | "));
const kapandi = await pencere.waitFor({ state: "detached", timeout: 20000 }).then(() => true).catch(() => false);
const acikSn = (Date.now() - acilisT) / 1000;
kontrol("kendiliğinden kapandı (~15 sn)", kapandi && acikSn > 13 && acikSn < 18, acikSn.toFixed(1) + " sn");
kontrol("sayfa hatası yok (göster)", hatalar.length === 0, hatalar.join(" | "));
await page.locator(".kamera-dugmeleri").getByRole("button", { name: "Pişirmeyi bitir" }).click();
await bekle(500);
await ctx.close();

// 5c) Eski uygulama (gosterim=1 göndermez): şef fotoğrafı açamaz, küçük fotoğrafa dokunmayı söyletir
console.log("Önce göster, eski uygulama");
await fetch(`${MODEL}/ayar?goster=1`);
({ ctx, page, hatalar } = await sayfaAc());
await page.addInitScript(() => {
  const W = window.WebSocket;
  window.WebSocket = class extends W {
    constructor(u, p) {
      super(String(u).replace("&gosterim=1", ""), p);
    }
  };
});
await page.reload();
await page.waitForFunction(() => !!window.__sofrato?.tarifBul, null, { timeout: 15000 });
await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("sogan-dograma")));
await page.getByRole("button", { name: /Derse başla|Şefle pişir|adımdan devam et/ }).first().click();
await page.waitForFunction(() => { const x = window.__sofrato; return x?.ui?.ekran === "hazirlik" || !!x?.ders?.etkin; }, null, { timeout: 10000 });
if ((await page.evaluate(() => window.__sofrato.ui.ekran)) === "hazirlik") await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).waitFor({ timeout: 10000 });
await bekle(800);
await gunlukIsaretle();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).first().click();
d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "canli-eski");
kontrol("şef bağlandı (eski uygulama)", d.hal === "canli", JSON.stringify(d));
let ge = [];
for (let i = 0; i < 60 && !ge.some((s) => /arac_cikti/.test(s)); i++) {
  await bekle(500);
  ge = await yeniGunluk();
}
kontrol("eski uygulamada şefe 'küçük' sonucu gitti", ge.some((s) => /arac_cikti.*küçük/.test(s)), ge.filter((s) => /arac/.test(s)).join(" | "));
kontrol("eski uygulamada fotoğraf kendiliğinden açılmadı", (await page.locator("dialog[data-foto-pencere]").count()) === 0);
kontrol("sayfa hatası yok (eski)", hatalar.length === 0, hatalar.join(" | "));
await page.locator(".kamera-dugmeleri").getByRole("button", { name: "Pişirmeyi bitir" }).click();
await bekle(500);
await ctx.close();

// 6) Mezuniyet
console.log("Mezuniyet");
const defter = DERSLER.map((id, i) => ({ id: `m${i}`, tarif: id, baslik: id, raflar: ["okul"], zaman: t0 - (10 - i) * 86400e3, dk: 9 }));
({ ctx, page, hatalar } = await sayfaAc({ ek: { defter } }));
kontrol("mezun olunca yalnız Tüm dersler kartı kalır", (await page.locator("section.raf.okul .serit button").count()) === 1);
await page.getByRole("button", { name: "Tüm dersler" }).click();
okul = page.locator(".okul-ekrani");
await bekle(400);
kontrol("karne 9/9", (await metin(okul.locator(".karne .ders-sayisi"))) === "9/9 ders");
kontrol("mezuniyet kartı", (await okul.locator("section.mezuniyet").count()) === 1 && (await okul.locator("section.siradaki").count()) === 0);
kontrol("karnede Şef okulu mezunu", (await okul.locator(".karne").getByText("Şef okulu mezunu").count()) === 1);
kontrol("hiçbir satır güncel değil", (await okul.locator('.ders-satiri[aria-current="step"]').count()) === 0);
await cek(page, "mezun", true);
await ctx.close();

// 7) Koyu tema ve Arapça
console.log("Koyu ve Arapça");
({ ctx, page, hatalar } = await sayfaAc({ dil: "ar", koyu: true, ek: { defter: defter.slice(0, 4) } }));
await page.evaluate(() => window.__sofrato.git("okul", null));
okul = page.locator(".okul-ekrani");
await bekle(600);
kontrol("sağdan sola", (await page.evaluate(() => document.documentElement.dir)) === "rtl");
kontrol("karne 4/9", /4/.test(await metin(okul.locator(".karne .ders-sayisi"))), await metin(okul.locator(".karne .ders-sayisi")));
const ar = await tasma(page, ".okul-ekrani");
kontrol("taşma yok (Arapça, koyu)", ar.length === 0, ar.join(", "));
await cek(page, "okul-ar-koyu", true);
kontrol("sayfa hatası yok (3)", hatalar.length === 0, hatalar.join(" | "));
await ctx.close();

await tarayici.close();
console.log(`\n${gecen} geçti, ${kalan.length} kaldı`);
for (const k of kalan) console.log("KALDI:", k);
process.exit(kalan.length ? 1 : 0);
