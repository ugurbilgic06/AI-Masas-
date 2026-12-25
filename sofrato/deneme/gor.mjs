// Sofrato "Gördüğünü pişir" ve "Dolabı fotoğrafla": Mutfak kartı, bağlantı okunamayınca açıklama kutusu,
// açıklamadan tarif ve kaynak kartı, tarif sayfasında kaynak, yemek fotoğrafından tahmin, tarif yok yanıtı,
// dolap fotoğrafından malzemeler ve emin olunamayan öneriler. Yerel sunucunun interneti olmadığı için
// TikTok gönderisi okunamaz; bu, açıklama yapıştırma yolunu da sınar.
// Önce: sofrato/deneme/baslat.sh. Gereken yerel ayarları (tarif okuma ve dolap açık, birkaç deneme hakkı) kendisi açar, sonda geri verir.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/gor.mjs <çıktı>
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/gor`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const FOTO = fileURLToPath(new URL("../web/tarifler/menemen.jpg", import.meta.url));
const DOLAP_FOTO = fileURLToPath(new URL("../web/tarifler/brokoli-corbasi.jpg", import.meta.url));

const YONETIM = "http://127.0.0.1:8787/yonetim", KOD = "yerel-test-kodu-1234";
const ayar = (a) => fetch(`${YONETIM}/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
const sayfaHtml = await (await fetch(`${YONETIM}?kod=${KOD}`)).text();
const onceki = Object.fromEntries(["desen_acik", "desen_deneme", "desen_cihaz_gunluk", "desen_ag_gunluk", "dolap_acik"].map((k) => [k, (sayfaHtml.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]).filter(([, v]) => v !== undefined));
process.on("exit", () => Object.keys(onceki).length && spawnSync("curl", ["-s", "--noproxy", "*", "-o", "/dev/null", "-d", new URLSearchParams(onceki).toString(), `${YONETIM}/ayar?kod=${KOD}`]));
await ayar({ desen_acik: "1", desen_deneme: "5", desen_cihaz_gunluk: "50", desen_ag_gunluk: "100", dolap_acik: "1" });

const tarayici = await chromium.launch();
const ctx = await tarayici.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
});
const simdi = Date.now();
await ctx.addInitScript(
  ([t, c]) => {
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: 1 } }));
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  },
  [simdi, "gor-deneme-" + simdi.toString(36) + "-abcdef"],
);
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let no = 0;
async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(350);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  await page.screenshot({ path: yol });
  console.log("çekildi", yol);
}
let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}
const yazi = (sec) => page.locator(sec).first().innerText().catch(() => "");
/** Ana sayfadaki "Tariflerim" bölümünde duran tarif sayısı. */
const tariflerim = () => page.locator('section[aria-labelledby="raf-tariflerim"] button').count();
/** Ana sayfaya dön: yeniden yükle, gerekirse alt menüden Mutfak. */
async function anaSayfa() {
  await page.goto(ADRES);
  await page.reload();
  await page.waitForSelector("nav.alt-menu, .gor-kart", { timeout: 15000 });
  if (!(await page.locator(".gor-kart").count())) await page.locator("nav.alt-menu button", { hasText: "Mutfak" }).click();
  await page.waitForSelector(".gor-kart", { timeout: 15000 });
}

await page.goto(ADRES);
await page.waitForSelector(".gor-kart", { timeout: 15000 }).catch(() => {});
kontrol("Mutfak'ta Gördüğünü pişir kartı", await page.locator(".gor-kart").isVisible());
await page.locator(".gor-kart").scrollIntoViewIfNeeded();
await cek("mutfak-kart");

// 1) Bağlantı: platform ipucu, rıza, okunamayınca açıklama kutusu
await page.locator(".gor-kart").click();
await page.waitForSelector(".desen .kipler");
kontrol("Gördüğünü pişir ekranı açıldı", (await yazi(".desen .h1")).includes("Gördüğünü pişir"));
kontrol("Bağlantı kipi seçili", (await page.locator('.kipler button[aria-selected="true"]').innerText()) === "Bağlantı");
kontrol("Yapıştır düğmesi var", await page.locator(".yapistir").isVisible());
await page.fill("#gor-baglanti", "https://www.tiktok.com/@mariannas_pantry/video/7272773198771506475");
kontrol("TikTok bağlantısı tanındı", (await yazi(".bulunan")).includes("TikTok bağlantısı"));
kontrol("Rıza işaretlenmeden okunmaz", await page.locator(".alt-alan .dugme").first().isDisabled());
await cek("baglanti");
await page.locator(".alt-alan .kutu input").check({ force: true });
await page.locator(".alt-alan .dugme").first().click();
await page.waitForSelector(".hata", { timeout: 20000 });
kontrol("Okunamayan gönderide yol gösteren hata", (await yazi(".hata")).includes("açıklamasını kopyalayıp"));
kontrol("Açıklama kutusu kendiliğinden açıldı", await page.locator("#gor-metin").isVisible());
await cek("okunamadi");

// 2) Açıklamayı yapıştır: tarif ve kaynak kartı
await page.fill(
  "#gor-metin",
  "BAKED FETA PASTA Ingredients: 2 pints cherry tomatoes, 1 block feta, 2 tbsp olive oil, 2 cloves garlic, basil, pasta. Bake at 400F for 30 minutes, mix with pasta.",
);
await page.locator(".alt-alan .dugme").first().click();
await page.waitForSelector(".desen .kaynak", { timeout: 20000 });
kontrol("Açıklamadan tarif okundu", (await yazi(".desen .bas .etiket")).startsWith("Okundu"));
kontrol("Kaynak kartı TikTok'u gösteriyor", /tiktok/i.test(await yazi(".desen .kaynak .ust")), await yazi(".desen .kaynak .ust"));
kontrol("Kaynak kartında gönderiye gitme", (await yazi(".desen .kaynak .eylem")).includes("Gönderiyi aç"));
await cek("sonuc-kaynak");
await page.locator(".alt-alan .dugme.ince").click();
await page.waitForSelector(".tarif .kaynak", { timeout: 10000 });
kontrol("Tarif sayfasında kaynak kartı", /tiktok/i.test(await yazi(".tarif .kaynak .ust")), await yazi(".tarif .kaynak .ust"));
await cek("tarif-kaynak");
const kayitli = await page.evaluate(() => JSON.parse(localStorage.getItem("sofrato") || "{}"));
const okunan = (kayitli.desenler || [])[0];
kontrol("Tarif Tariflerim'e kaynağıyla kaydedildi", !!okunan && okunan.gor && okunan.kaynak?.tur === "tiktok", JSON.stringify(okunan?.kaynak));
kontrol("Rıza kaydedildi", !!kayitli.gor_onay);

// 3) Yemek fotoğrafı: tahmin notu
await anaSayfa();
kontrol("Okunan tarif ana sayfada Tariflerim'de", (await tariflerim()) === 1, String(await tariflerim()));
await page.locator(".gor-kart").click();
await page.waitForSelector(".desen .kipler");
await page.locator(".kipler button", { hasText: "Yemek" }).click();
kontrol("Yemek kipinde açıklama", (await yazi(".desen .aciklama")).includes("Restoranda"));
const [secici] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".alt-alan .dugme.ince").click()]);
await secici.setFiles(FOTO);
await page.waitForSelector(".foto img");
kontrol("Rıza bir kez verildiği için yeniden sorulmadı", (await page.locator(".alt-alan .kutu").count()) === 0);
kontrol("Yemeğin adı kutusu", await page.locator("#gor-not").isVisible());
await page.fill("#gor-not", "Kahvaltıda yediğim menemen");
await cek("yemek-foto");
await page.locator(".alt-alan .dugme").first().click();
await page.waitForSelector(".not.bilgi", { timeout: 20000 });
kontrol("Fotoğraftan tahmin notu", (await yazi(".not.bilgi")).includes("Fotoğraftan tahmin"));
kontrol("Yemek tarifinde kaynak kartı yok", (await page.locator(".desen .kaynak").count()) === 0);
await cek("yemek-sonuc");

// 4) Tarif olmayan yazı: anlaşılır yanıt
await anaSayfa();
kontrol("İkinci okunan tarif de Tariflerim'de", (await tariflerim()) === 2, String(await tariflerim()));
await page.locator(".gor-kart").click();
await page.waitForSelector(".desen .kipler");
await page.locator(".ekle-yazi").click();
await page.fill("#gor-metin", "TARIFYOK bugün hava çok güzeldi, parka gittik ve çok eğlendik.");
await page.locator(".alt-alan .dugme").first().click();
await page.waitForSelector(".hata", { timeout: 20000 });
kontrol("Tarif yok yanıtı", (await yazi(".hata")).length > 5, await yazi(".hata"));
await cek("tarif-yok");

// 5) Dolabı fotoğrafla: emin olunanlar eklenir, olunamayan öneri olur
await anaSayfa();
await page.locator("nav.alt-menu button", { hasText: "Dolap" }).click();
await page.waitForSelector(".foto-dugme");
kontrol("Dolap'ta Dolabı fotoğrafla", (await yazi(".foto-dugme")).includes("Dolabı fotoğrafla"));
await cek("dolap-oncesi");
const [secici2] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".foto-dugme").click()]);
await secici2.setFiles(DOLAP_FOTO);
await page.waitForSelector(".foto-not", { timeout: 20000 });
const eklenenler = await page.locator(".mevcut-cip").allInnerTexts();
kontrol("Fotoğraftan 4 malzeme eklendi", eklenenler.length === 4, eklenenler.join(","));
kontrol("Not: kaç malzeme eklendi", (await yazi(".foto-not")).includes("4 malzeme"));
const oneri = await page.locator(".tamamlama-cip").allInnerTexts();
kontrol("Emin olunamayan maydanoz öneri", oneri.some((x) => x.includes("Maydanoz") || x.includes("maydanoz")), oneri.join(","));
await cek("dolap-foto");
await page.locator(".tamamlama-cip").first().click();
kontrol("Öneriye dokununca eklendi", (await page.locator(".mevcut-cip").count()) === 5);
await cek("dolap-oneri-eklendi");

kontrol("Sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
console.log(`\n${gecen}/${gecen + kalan.length} geçti`);
if (kalan.length) console.log("Kalan:", kalan.join("; "));
await tarayici.close();
process.exit(kalan.length ? 1 : 0);
