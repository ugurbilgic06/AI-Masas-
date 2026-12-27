// Sofrato Acil şef: ana sayfadaki "Yemek mi bozuluyor?" kartından tek dokunuşla tarifsiz kurtarma oturumu.
// Denetlenen: kart ve beş sorun düğmesi, dokununca hazırlık ekranı olmadan şefin bağlanması, şefe giden sorun ve
// kurtarma bilgisi, pişirme ekranındaki yazılar, "kaldığın yerden devam" kartının bozulmaması, deftere ve paylaşıma
// düşmemesi, bitişte "Şefle pişirmeye devam et" ile serbest pişirmeye geçiş, koyu tema ve Arapça (sağdan sola) taşma.
// ACIL_SURE_SN verilirse (yerel sunucuda ACIL_MAX_SN o değere çekilmişken) son 30 saniye uyarısı ve süre bitişi de denenir.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/acil.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/acil`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";
const SURE_SN = Number(process.env.ACIL_SURE_SN || 0);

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

async function sayfaAc({ dil = "tr", koyu = false } = {}) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: dil === "ar" ? "ar-EG" : "tr-TR",
    timezoneId: "Europe/Istanbul",
    colorScheme: koyu ? "dark" : "light",
    permissions: ["microphone", "camera"],
  });
  const simdi = Date.now();
  // Yarım kalmış bir menemen: acil şef "kaldığın yerden devam" kartını ve son tarifi bozmamalı.
  await ctx.addInitScript(
    ([t, c, dil]) => {
      if (!localStorage.getItem("sofrato"))
        localStorage.setItem(
          "sofrato",
          JSON.stringify({
            cihaz: c,
            ilerleme: { menemen: { adim: 2, tamam: [0, 1], son: t - 3600e3 } },
            son_tarif: "menemen",
            ayar: dil === "tr" ? {} : { dil },
            onay: { t, surum: 2, yazi: 1 },
            profil: { diyet: "", kacin: [] },
          }),
        );
    },
    [simdi, `acil-deneme-${simdi.toString(36)}-${dil}${koyu ? "k" : ""}-abcdef`, dil],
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
  await bekle(350);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  await page.screenshot({ path: yol, fullPage: tam });
  console.log("  çekildi", yol);
}
const durum = (page) =>
  page.evaluate(() => {
    const x = window.__sofrato;
    const e = x.ders.etkin;
    return { ekran: x.ui.ekran, hal: e?.hal ?? null, tarif: e?.tarif?.id ?? null, sorun: e?.tarif?.acil ?? null, uyari: e?.uyari ?? null, sonuc: x.ders.sonuc ? { kod: x.ders.sonuc.kod, neden: x.ders.sonuc.neden } : null, defter: !!x.ders.defter };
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
const kayitli = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")));
const tasma = (page, secici) =>
  page.evaluate((secici) => {
    const kok = document.querySelector(secici);
    if (!kok) return ["kök yok"];
    const r = kok.getBoundingClientRect();
    const sorun = [];
    for (const el of kok.querySelectorAll("*")) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.left < r.left - 1 || b.right > r.right + 1)) sorun.push(el.className?.baseVal ?? el.className);
      // Yalnız yazı taşıyan öğeler (şefin konuşurken büyüyen yüzü gibi süslerde taşma sayılmaz).
      const metinli = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (metinli && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === "visible" && el.clientWidth) sorun.push("yatay " + el.className);
    }
    return sorun;
  }, secici);

// Sahte şef zamanlayıcı kurup beklemeye almasın (süre sınırı denemesi kesintisiz sürsün), not almasın.
await fetch(`${MODEL}/ayar?bekle=0&hatirla=`);

// 1) Ana sayfa kartı
console.log("Ana sayfa kartı");
let { ctx, page, hatalar } = await sayfaAc();
const kart = page.locator("section.acil-sef");
kontrol("Acil şef kartı ana sayfada", (await kart.count()) === 1);
kontrol("başlık: Yemek mi bozuluyor?", (await kart.getByRole("heading", { name: "Yemek mi bozuluyor?" }).count()) === 1);
const SORUNLAR = ["Tuzu kaçtı", "Dibi tuttu", "Sos kesildi", "Kıvam tutmadı", "Başka bir şey"];
const dugmeler = await kart.getByRole("button").allTextContents();
kontrol("beş sorun düğmesi, sırayla", JSON.stringify(dugmeler.map((x) => x.trim())) === JSON.stringify(SORUNLAR), JSON.stringify(dugmeler));
const boy = await kart.getByRole("button").evaluateAll((l) => l.map((b) => Math.round(b.getBoundingClientRect().height)));
kontrol("dokunma alanları en az 44 px", boy.every((h) => h >= 44), JSON.stringify(boy));
kontrol("kaldığın yerden devam kartı duruyor (menemen)", (await page.locator("section.devam").count()) === 1);
const sira = await page.evaluate(() => {
  const yol = ["section.sef-sahnesi", "nav.alt-menu", ".yemek-ara", "section.devam", "section.acil-sef"].map((s) => document.querySelector(s));
  return yol.every((el, i) => el && (!i || (yol[i - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
});
kontrol("acil kartı şef, menü, arama ve devam kartından sonra", sira === true, String(sira));
kontrol("kart taşmıyor", (await tasma(page, "section.acil-sef")).length === 0, JSON.stringify(await tasma(page, "section.acil-sef")));
await kart.scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -120));
await cek(page, "ana-sayfa-acil");

// 2) Tek dokunuşla kurtarma
console.log("Tuzu kaçtı");
await gunlukIsaretle();
await kart.getByRole("button", { name: "Tuzu kaçtı" }).click();
let d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "canli");
kontrol("hazırlık ekranı olmadan şef bağlandı", d.ekran === "ders" && d.hal === "canli", JSON.stringify(d));
kontrol("oturum tarifsiz acil şef, sorun: tuz", d.tarif === "acil" && d.sorun === "tuz", JSON.stringify(d));
kontrol("plaka: Acil şef", (await page.locator(".serbest-plakasi").textContent())?.trim() === "Acil şef");
kontrol("başlık: Tuzu kaçtı", (await page.locator("h1.ders-baslik").textContent())?.trim() === "Tuzu kaçtı");
kontrol("yönerge: tencereni göster", /Tencereni kameraya göster/.test((await page.locator(".anlatim").textContent()) || ""));
kontrol("adım halkası yok", (await page.locator(".adim-halkasi").count()) === 0);
const sayac = ((await page.locator(".plaka.sure").textContent()) || "").trim();
const [dk, sn] = sayac.split(":").map(Number);
kontrol("sayaç 3 dakikalık kurtarmayı gösteriyor", dk * 60 + sn <= 180 && dk * 60 + sn > 150, sayac);
await bekle(1500);
let g = (await yeniGunluk()).join("\n");
const not = g.split("\n").find((l) => l.includes("acil-notu")) || "";
kontrol("şefe sorun ve kurtarma bilgisi gitti", /tuzu fazla kaçtı/.test(not) && /bilgi=true/.test(not), not);
kontrol("şef kameradan bakıyor (kare gidiyor)", / kare \d/.test(g));
const k1 = await kayitli(page);
kontrol("son tarif ve menemen ilerlemesi değişmedi", k1.son_tarif === "menemen" && k1.ilerleme.menemen?.adim === 2, JSON.stringify({ son: k1.son_tarif, m: k1.ilerleme.menemen }));
await cek(page, "acil-canli");

if (SURE_SN) {
  console.log(`Süre sınırı (${SURE_SN} sn)`);
  d = await bekleDurum(page, (x) => !!x.uyari, (SURE_SN - 20) * 1000, "uyari");
  kontrol("son 30 saniye uyarısı", d.uyari === "Acil şefin son 30 saniyesi.", JSON.stringify(d));
  await bekle(800);
  g = (await yeniGunluk()).join("\n");
  kontrol("şefe toparlama notu gitti", /Acil şef süresinin son 30 saniyesi/.test(g));
  await cek(page, "acil-son-30-sn");
  d = await bekleDurum(page, (x) => x.ekran === "son", 45000, "sure-bitti");
  kontrol("3 dakika dolunca oturum bitti (yeniden bağlanmadı)", d.ekran === "son" && d.sonuc?.kod === "acil_sure", JSON.stringify(d));
  kontrol(
    "bitişte açıklama",
    ((await page.locator(".aciklama").textContent()) || "").includes("Acil şefin 3 dakikası doldu."),
    (await page.locator(".aciklama").textContent()) || "",
  );
} else {
  await page.getByRole("button", { name: "Pişirmeyi bitir" }).first().click();
  d = await bekleDurum(page, (x) => x.ekran === "son", 10000, "son");
}

// 3) Bitiş ekranı
console.log("Bitiş");
kontrol("bitiş ekranı açıldı", d.ekran === "son", JSON.stringify(d));
kontrol("başlık: Umarım yemeğin kurtuldu.", ((await page.locator("h1").first().textContent()) || "").trim() === "Umarım yemeğin kurtuldu.");
kontrol("deftere kayıt düşmedi", !d.defter && (await page.locator("section.defter").count()) === 0);
kontrol("paylaşım düğmesi yok", (await page.locator("button.paylas").count()) === 0);
kontrol("hatırlatma sorulmadı", (await page.locator("section.hatirlat").count()) === 0);
const devamDugme = page.getByRole("button", { name: /Şefle pişirmeye devam et/ });
kontrol("Şefle pişirmeye devam et düğmesi", (await devamDugme.count()) === 1);
await cek(page, "acil-bitti");
const k2 = await kayitli(page);
kontrol("bitişten sonra da son tarif menemen", k2.son_tarif === "menemen", JSON.stringify({ son: k2.son_tarif }));
kontrol("deftere acil kaydı yok", !(k2.defter ?? []).some((x) => x.tarif === "acil"), JSON.stringify((k2.defter ?? []).map((x) => x.tarif)));

console.log("Serbest pişirmeye geçiş");
await gunlukIsaretle();
await devamDugme.click();
d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "serbest");
kontrol("şefle serbest pişirme başladı", d.tarif === "serbest" && d.sorun === null && d.hal === "canli", JSON.stringify(d));
g = (await yeniGunluk()).join("\n");
kontrol("serbest oturumda acil notu yok", !g.includes("acil-notu"));
kontrol("plaka: Serbest pişirme", (await page.locator(".serbest-plakasi").textContent())?.trim() === "Serbest pişirme");
await page.getByRole("button", { name: "Pişirmeyi bitir" }).first().click();
await bekleDurum(page, (x) => x.ekran === "son", 10000, "serbest-son");
await page.getByRole("button", { name: "Mutfağa dön" }).first().click();
await bekle(800);
kontrol("mutfağa dönüldü, acil kartı yerinde", (await page.evaluate(() => window.__sofrato.ui.ekran)) === "mutfak" && (await page.locator("section.acil-sef").count()) === 1);
kontrol("sayfa hatası yok (TR)", hatalar.length === 0, hatalar.join(" | "));
await ctx.close();

// 4) Koyu tema ve Arapça
for (const [dil, koyu, ad] of [["tr", true, "koyu"], ["ar", false, "arapca"], ["ar", true, "arapca-koyu"]]) {
  console.log(`Görünüm: ${ad}`);
  ({ ctx, page, hatalar } = await sayfaAc({ dil, koyu }));
  const k = page.locator("section.acil-sef");
  kontrol(`${ad}: kart var`, (await k.count()) === 1);
  kontrol(`${ad}: kart taşmıyor`, (await tasma(page, "section.acil-sef")).length === 0, JSON.stringify(await tasma(page, "section.acil-sef")));
  if (dil === "ar") kontrol(`${ad}: sayfa sağdan sola`, (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  await k.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -120));
  await cek(page, `ana-sayfa-${ad}`);
  if (ad === "arapca") {
    await k.getByRole("button").nth(2).click();
    d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "ar-canli");
    kontrol(`${ad}: sorun kesildi, şef bağlandı`, d.sorun === "kesildi" && d.hal === "canli", JSON.stringify(d));
    kontrol(`${ad}: pişirme ekranı taşmıyor`, (await tasma(page, ".canli .sayfa-icerik.ders")).length === 0, JSON.stringify(await tasma(page, ".canli .sayfa-icerik.ders")));
    await cek(page, `canli-${ad}`);
    await page.evaluate(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
    await bekleDurum(page, (x) => x.ekran === "son", 10000, "ar-son");
    kontrol(`${ad}: bitiş ekranı taşmıyor`, (await tasma(page, ".ekran")).length === 0, JSON.stringify(await tasma(page, ".ekran")));
    await cek(page, `bitti-${ad}`);
  }
  kontrol(`${ad}: sayfa hatası yok`, hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

await tarayici.close();
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti`);
if (kalan.length) console.log("Kalan:\n- " + kalan.join("\n- "));
process.exit(kalan.length ? 1 : 0);
