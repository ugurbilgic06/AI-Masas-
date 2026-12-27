// Sofrato Sofra kur: 2-4 yemek, servis günü ve saati, kişi sayısı; tek zaman çizelgesi, birleşik alışveriş listesi ve
// "Şefle sofrayı yönet". Denetlenen: ana sayfa kartı, boş sofra ve öneriler, yemek seçme paneli (sofra kipinde çoklu
// seçim), çizelgenin sırası ve servis saatine göre kayması, gün ve kişi seçimi, listenin işaretlenmesi ve paylaşımı,
// tariften geri dönüş, şefe giden plan (sahte model günlüğünde sofra-notu), pişirme ekranında yemeğin adı ve planlanan
// saat, koyu tema ve Arapça (sağdan sola) taşma.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/sofra.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/sofra`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";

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

/** sofra verilirse ana sayfa yerine doğrudan hazır bir sofrayla açılır (görünüm denemeleri). */
async function sayfaAc({ dil = "tr", koyu = false, sofra = null } = {}) {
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
    ([t, c, dil, sofra]) => {
      if (!localStorage.getItem("sofrato"))
        localStorage.setItem(
          "sofrato",
          JSON.stringify({
            cihaz: c,
            ayar: dil === "tr" ? {} : { dil },
            onay: { t, surum: 2, yazi: 1 },
            profil: { diyet: "", kacin: [] },
            ...(sofra ? { sofra } : {}),
          }),
        );
    },
    [simdi, `sofra-deneme-${simdi.toString(36)}-${dil}${koyu ? "k" : ""}-abcdef`, dil, sofra],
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
  if (tam) {
    // Ekran kendi içinde kayar: tam boy çekim için kabı açıp geri kapatır.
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
    return { ekran: x.ui.ekran, panel: x.ui.panel, bildirim: x.ui.bildirim, hal: e?.hal ?? null, tarif: e?.tarif?.id ?? null, adim: e?.adim ?? null, sonuc: x.ders.sonuc ? { kod: x.ders.sonuc.kod } : null };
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
      if (el.closest(".gunler")) continue; // gün seçici yatay kayar
      const b = el.getBoundingClientRect();
      if (b.width && (b.left < r.left - 1 || b.right > r.right + 1)) sorun.push(el.className?.baseVal ?? el.className);
      const metinli = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (metinli && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === "visible" && el.clientWidth) sorun.push("yatay " + el.className);
    }
    return sorun;
  }, secici);
const metin = async (loc) => ((await loc.textContent()) || "").replace(/\s+/g, " ").trim();
const dk = (s) => {
  const m = /(\d{1,2})[.:](\d{2})/.exec(s || "");
  return m ? +m[1] * 60 + +m[2] : NaN;
};

// Sahte şef zamanlayıcıda beklemeye geçmesin, not almasın.
await fetch(`${MODEL}/ayar?bekle=0&hatirla=`);

// 1) Ana sayfa kartı
console.log("Ana sayfa kartı");
let { ctx, page, hatalar } = await sayfaAc();
const kart = page.locator("button.sofra-kart");
kontrol("Sofra kur kartı ana sayfada", (await kart.count()) === 1);
kontrol("kart yazısı (boş sofra)", /Misafir, yılbaşı, bayram: 2-4 yemek tek planda\./.test(await metin(kart)), await metin(kart));
await kart.click();
let d = await bekleDurum(page, (x) => x.ekran === "sofra", 5000, "sofra");
kontrol("Sofra ekranı açıldı", d.ekran === "sofra", JSON.stringify(d));

// 2) Boş sofra
console.log("Boş sofra");
const ekran = page.locator(".sofra-ekrani");
kontrol("başlık: Sofra kur", (await metin(ekran.locator("h1"))) === "Sofra kur");
kontrol("sayaç 0/4", (await metin(ekran.locator(".sayac"))) === "0/4", await metin(ekran.locator(".sayac")));
kontrol("Yemek ekle düğmesi", (await ekran.getByRole("button", { name: "Yemek ekle" }).count()) === 1);
kontrol("En az 2 yemek seç uyarısı", (await ekran.getByText("En az 2 yemek seç.").count()) === 1);
const oneriSayisi = await ekran.locator(".oneri").count();
kontrol("öneriler var (1-6)", oneriSayisi >= 1 && oneriSayisi <= 6, String(oneriSayisi));
const baslat = page.getByRole("button", { name: "Şefle sofrayı yönet" });
kontrol("Şefle sofrayı yönet kapalı", await baslat.isDisabled());
kontrol("zaman çizelgesi henüz yok", (await ekran.locator(".cizelge").count()) === 0);
const altKutu = await page.locator(".sofra-alt").boundingBox();
kontrol("alt düğme ekranın altında duruyor", !!altKutu && Math.abs(altKutu.y + altKutu.height - 844) <= 2, JSON.stringify(altKutu));
await cek(page, "bos-sofra");

// 3) Öneriden ve panelden yemek ekleme
console.log("Yemek ekleme");
const ilkOneri = await metin(ekran.locator(".oneri .oneri-adi").first());
await ekran.locator(".oneri").first().click();
await bekle(300);
kontrol("öneri eklendi, sayaç 1/4", (await metin(ekran.locator(".sayac"))) === "1/4" && (await metin(ekran.locator(".yemek").first())).includes(ilkOneri), ilkOneri);
await ekran.getByRole("button", { name: "Bir yemek daha" }).click();
d = await bekleDurum(page, (x) => x.panel === "tarifSec", 3000, "panel");
const panel = page.locator(".yaprak, [role=dialog]").filter({ hasText: "Sofraya yemek ekle" }).first();
kontrol("panel sofra kipinde açıldı", d.panel === "tarifSec" && (await page.getByText("Sofraya yemek ekle").count()) >= 1);
kontrol("panelde 1/4 yemek seçildi", (await page.getByText("1/4 yemek seçildi").count()) === 1);
kontrol("panelde Özel gün sofrası ve Tatlılar", (await page.getByText("Özel gün sofrası").count()) >= 1 && (await page.getByText("Tatlılar").count()) >= 1);
const anaBaslik = page.locator("h3", { hasText: "Ana yemekler" });
const anaListe = anaBaslik.locator("xpath=following-sibling::ul[1]");
const anaAd = await metin(anaListe.locator("li .ac").first());
await anaListe.locator("li button.ac").first().click();
await bekle(300);
const tatliListe = page.locator("h3", { hasText: "Tatlılar" }).locator("xpath=following-sibling::ul[1]");
const tatliAd = await metin(tatliListe.locator("li .ac").first());
await tatliListe.locator("li button.ac").first().click();
await bekle(300);
kontrol("panel açık kaldı, 3/4 yemek seçildi", (await page.getByText("3/4 yemek seçildi").count()) === 1);
await cek(page, "panel-sofra");
await page.getByRole("button", { name: "Kapat" }).last().click();
d = await bekleDurum(page, (x) => !x.panel, 3000, "panel-kapandi");
kontrol("panel kapandı, sayaç 3/4", !d.panel && (await metin(ekran.locator(".sayac"))) === "3/4", await metin(ekran.locator(".sayac")));
kontrol("öneriler 2 yemekten sonra gizlendi", (await ekran.locator(".oneri").count()) === 0);
kontrol("Şefle sofrayı yönet açıldı", !(await baslat.isDisabled()));
const k1 = await kayitli(page);
const ids = k1.sofra?.tarifler ?? [];
kontrol("kayıtta 3 yemek", ids.length === 3, JSON.stringify(ids));
console.log("    yemekler:", ilkOneri, "|", anaAd.slice(0, 40), "|", tatliAd.slice(0, 40));

// 4) Zaman çizelgesi
console.log("Zaman çizelgesi");
const satirlar = ekran.locator(".cizelge .adim:not(.servis-isareti)");
const adimSayisi = await satirlar.count();
const beklenen = await page.evaluate((ids) => ids.reduce((n, id) => n + window.__sofrato.tarifBul(id).adimlar.length, 0), ids);
kontrol("çizelgede bütün adımlar", adimSayisi === beklenen, `${adimSayisi}/${beklenen}`);
const saatler = (await satirlar.locator(".adim-saati").allTextContents()).map(dk);
const servisYazi = await metin(ekran.locator(".servis-saati"));
const servisDk = dk(servisYazi);
kontrol("saatler sıralı ve servisten önce", saatler.every((s, i) => i === 0 || s >= saatler[i - 1] || s < 360) && saatler.every((s) => !Number.isNaN(s)), JSON.stringify(saatler));
kontrol("son satır Servis, servis saatinde", (await metin(ekran.locator(".servis-isareti h3"))) === "Servis" && dk(await metin(ekran.locator(".servis-isareti .adim-saati"))) === servisDk);
const basYazi = await metin(ekran.locator(".baslangic-saati"));
kontrol("Hazırlığa başla ilk adımın saati", dk(basYazi) === saatler[0], `${basYazi} / ${saatler[0]}`);
kontrol("Toplam süre yazıyor", /Toplam \d/.test(await metin(ekran.locator(".toplam-sure"))), await metin(ekran.locator(".toplam-sure")));
// Her yemeğin adımları kendi sırasında.
const sira = await page.evaluate(() => [...document.querySelectorAll(".cizelge .adim:not(.servis-isareti)")].map((li) => [li.querySelector(".adim-tarifi").textContent.trim(), li.querySelector(".adim-basligi").textContent.trim()]));
const dogruSira = await page.evaluate((sira) => {
  const tarifler = window.__sofrato.kayit.sofra.tarifler.map((id) => window.__sofrato.tarifBul(id));
  const son = new Map();
  for (const [ad, baslik] of sira) {
    const p = tarifler.find((q) => q.baslik === ad);
    const i = p ? p.adimlar.findIndex((a, j) => a.baslik === baslik && j > (son.get(ad) ?? -1)) : -1;
    if (i < 0 || i !== (son.get(ad) ?? -1) + 1) return false;
    son.set(ad, i);
  }
  return true;
}, sira);
kontrol("her yemeğin adımları kendi sırasıyla", dogruSira);
await cek(page, "sofra-cizelge", true);

// 5) Servis saati, gün ve kişi
console.log("Servis ve kişi");
await page.getByRole("button", { name: "15 dakika geç" }).click();
await bekle(200);
kontrol("servis 15 dk ileri", dk(await metin(ekran.locator(".servis-saati"))) === (servisDk + 15) % 1440, await metin(ekran.locator(".servis-saati")));
kontrol("hazırlık da 15 dk kaydı", dk(await metin(ekran.locator(".baslangic-saati"))) === (dk(basYazi) + 15) % 1440, await metin(ekran.locator(".baslangic-saati")));
await page.getByRole("button", { name: "15 dakika erken" }).click();
await page.locator(".gun", { hasText: "Yarın" }).click();
await bekle(200);
const k2 = await kayitli(page);
const yarin = new Date();
yarin.setDate(yarin.getDate() + 1);
kontrol("servis günü yarın", new Date(k2.sofra.servis).toDateString() === yarin.toDateString(), new Date(k2.sofra.servis).toString());
kontrol("Yarın seçili", (await page.locator(".gun.secili").textContent())?.trim() === "Yarın");
kontrol("yarın için uyarı yok", (await ekran.locator(".uyari").count()) === 0);
const listeOnce = await ekran.locator(".kalem .miktar").allTextContents();
await page.getByRole("button", { name: "Kişi sayısını artır" }).click();
await page.getByRole("button", { name: "Kişi sayısını artır" }).click();
await bekle(200);
kontrol("6 kişi", (await metin(ekran.locator(".kisi-degeri"))) === "6 kişi", await metin(ekran.locator(".kisi-degeri")));
const listeSonra = await ekran.locator(".kalem .miktar").allTextContents();
kontrol("miktarlar kişi sayısına göre değişti", JSON.stringify(listeOnce) !== JSON.stringify(listeSonra), listeSonra.slice(0, 3).join(" "));

// 6) Alışveriş listesi
console.log("Alışveriş listesi");
const kalemSayisi = await ekran.locator(".kalem").count();
kontrol("kalem sayısı başlıkta", (await metin(ekran.locator(".kalem-sayisi"))) === `${kalemSayisi} kalem`, `${await metin(ekran.locator(".kalem-sayisi"))} / ${kalemSayisi}`);
kontrol("reyon başlıkları var", (await ekran.locator(".reyon").count()) >= 1);
const ilkKalem = ekran.locator(".kalem button.isaret").first();
await ilkKalem.click();
await bekle(200);
kontrol("işaretlendi", (await ilkKalem.getAttribute("aria-checked")) === "true");
kontrol("işaret kayıtta", ((await kayitli(page)).sofra.alinan ?? []).length === 1);
await ekran.getByRole("button", { name: "Listeyi paylaş" }).click();
d = await bekleDurum(page, (x) => !!x.bildirim, 4000, "paylas");
kontrol("liste paylaşıldı (kopyalandı)", d.bildirim === "Liste kopyalandı.", d.bildirim);
const pano = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
kontrol("panodaki liste başlıklı, işaretli kalem yok", /Sofrato sofra listesi/.test(pano) && pano.split("\n").filter((l) => /^\s*[-•☐]/.test(l)).length === kalemSayisi - 1, pano.slice(0, 120));

// 7) Tariften geri dönüş
console.log("Tariften geri");
await ekran.locator(".yemek button.ac").first().click();
d = await bekleDurum(page, (x) => x.ekran === "tarif", 3000, "tarif");
kontrol("yemeğin tarifi açıldı", d.ekran === "tarif");
await page.evaluate(() => window.__sofrato.geri());
d = await bekleDurum(page, (x) => x.ekran === "sofra", 3000, "geri-sofra");
kontrol("geri: sofraya dönüldü", d.ekran === "sofra", JSON.stringify(d));
await page.evaluate(() => window.__sofrato.geri());
d = await bekleDurum(page, (x) => x.ekran === "mutfak", 3000, "geri-mutfak");
kontrol("geri: mutfağa dönüldü", d.ekran === "mutfak");
kontrol("ana sayfa kartı sofrayı özetliyor", /3 yemek, servis yarın \d{2}[.:]\d{2}/.test(await metin(kart)), await metin(kart));
await kart.click();
await bekleDurum(page, (x) => x.ekran === "sofra", 3000, "sofra-yine");

// 8) Şefle sofrayı yönet
console.log("Şefle sofrayı yönet");
await gunlukIsaretle();
await baslat.click();
d = await bekleDurum(page, (x) => x.ekran === "ders", 5000, "ders");
kontrol("pişirme ekranı açıldı, tarif sofra", d.ekran === "ders" && d.tarif === "sofra", JSON.stringify(d));
await page.getByRole("button", { name: "Şefi çağır" }).click();
d = await bekleDurum(page, (x) => x.hal === "canli", 20000, "canli");
kontrol("şef bağlandı", d.hal === "canli", JSON.stringify(d));
await bekle(1500);
let g = (await yeniGunluk()).join("\n");
const not = g.split("\n").find((l) => l.includes("sofra-notu")) || "";
// Saat tarayıcının saat diliminde (Europe/Istanbul) okunur.
const servisHHMM = await page.evaluate(() => {
  const d = new Date(window.__sofrato.kayit.sofra.servis);
  return `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
});
kontrol("şefe sofra planı gitti (3 yemek, servis, 6 kişi, bütün adımlar)", /yemek=3/.test(not) && not.includes(`servis=${servisHHMM}`) && /kisi=6/.test(not) && new RegExp(`plan=${beklenen}\\b`).test(not), not);
kontrol("ilk söz sofrayı anlatıyor", new RegExp(`3 yemeği saat ${servisHHMM.replace(".", "\\.")} se`).test(g), g.split("\n").find((l) => l.includes("response.create")) || "");
const ust = page.locator(".sofra-yemegi");
kontrol("adımın yemeği ve planlanan saati görünüyor", (await ust.count()) === 1 && (await metin(ust)).includes(sira[0][0]) && /Plan: \d{2}[.:]\d{2}/.test(await metin(ust)), await metin(ust));
kontrol("planlanan saat ilk satırla aynı", dk(await metin(ust.locator(".sofra-saati"))) === dk((await page.evaluate(() => window.__sofrato.ders.etkin.tarif.adimlar[0].sofra.saat))), await metin(ust.locator(".sofra-saati")));
kontrol("adım başlığı ilk satırın adımı", (await metin(page.locator("h1.ders-baslik"))) === sira[0][1], await metin(page.locator("h1.ders-baslik")));
kontrol("pişirme ekranı taşmıyor", (await tasma(page, ".canli .sayfa-icerik.ders")).length === 0, JSON.stringify(await tasma(page, ".canli .sayfa-icerik.ders")));
await cek(page, "sofra-canli");
await page.evaluate(() => window.__sofrato.ders.etkin.adimaGec(1, false));
await bekle(500);
kontrol("2. adımda yemek adı güncellendi", (await metin(ust.locator(".sofra-adi"))) === sira[1][0], await metin(ust.locator(".sofra-adi")));
await page.evaluate(() => window.__sofrato.ders.etkin.bitir(null, "kullanici"));
d = await bekleDurum(page, (x) => x.ekran === "son", 10000, "son");
kontrol("bitiş ekranı açıldı", d.ekran === "son", JSON.stringify(d));
const k3 = await kayitli(page);
kontrol("sofra ilerlemesi kayıtta (kaldığın yerden devam)", k3.ilerleme?.sofra?.adim === 1 && k3.son_tarif === "sofra", JSON.stringify({ i: k3.ilerleme?.sofra, son: k3.son_tarif }));
kontrol("bitiş ekranı taşmıyor", (await tasma(page, ".ekran")).length === 0, JSON.stringify(await tasma(page, ".ekran")));
await cek(page, "sofra-bitti");
await page.getByRole("button", { name: "Mutfağa dön" }).first().click();
await bekle(800);
const devam = page.locator("section.devam");
kontrol("ana sayfada sofra için devam kartı", (await devam.count()) === 1 && (await metin(devam)).includes("Sofra"), await metin(devam));
// Sofra değişince yarım kalan sofra pişirmesi geçersiz olur.
await kart.click();
await bekleDurum(page, (x) => x.ekran === "sofra", 3000, "sofra-degis");
await ekran.locator(".yemek .cikar").last().click();
await bekle(300);
const k4 = await kayitli(page);
kontrol("yemek çıkınca yarım sofra ilerlemesi silindi", !k4.ilerleme?.sofra && !k4.sofra.imza && k4.sofra.tarifler.length === 2, JSON.stringify({ i: k4.ilerleme?.sofra, imza: k4.sofra.imza, n: k4.sofra.tarifler.length }));
kontrol("sayfa hatası yok (TR)", hatalar.length === 0, hatalar.join(" | "));
const hazirSofra = { ...k4.sofra, tarifler: ids, alinan: [] };
await ctx.close();

// 9) Koyu tema ve Arapça
for (const [dil, koyu, ad] of [["tr", true, "koyu"], ["ar", false, "arapca"], ["ar", true, "arapca-koyu"]]) {
  console.log(`Görünüm: ${ad}`);
  ({ ctx, page, hatalar } = await sayfaAc({ dil, koyu, sofra: hazirSofra }));
  await page.evaluate(() => window.__sofrato.git("sofra", null));
  await bekleDurum(page, (x) => x.ekran === "sofra", 3000, `${ad}-sofra`);
  kontrol(`${ad}: çizelge var`, (await page.locator(".cizelge .adim").count()) > 3);
  kontrol(`${ad}: ekran taşmıyor`, (await tasma(page, ".sofra-ekrani")).length === 0, JSON.stringify(await tasma(page, ".sofra-ekrani")));
  if (dil === "ar") kontrol(`${ad}: sayfa sağdan sola`, (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  await cek(page, `sofra-${ad}`);
  if (ad === "arapca") await cek(page, `sofra-${ad}-tam`, true);
  kontrol(`${ad}: sayfa hatası yok`, hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

await tarayici.close();
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti`);
if (kalan.length) console.log("Kalan:\n- " + kalan.join("\n- "));
process.exit(kalan.length ? 1 : 0);
