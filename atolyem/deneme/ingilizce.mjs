// My Workshop (İngilizce arayüz) denemesi: yerel düzen (vite 5173 → wrangler 8787 → sahte model 8790).
// Cihaz dili İngilizce olunca arayüz, katalog, hoca ve durma metinleri İngilizce; Türkçe harf görünmez (dil seçimi hariç).
// ABD ve İngiltere terimleri, Hesap'tan dil ve terim değişimi, derste sunucuya giden dil de denenir. Ekranlar 3x çekilir.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/ingilizce.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/ingilizce`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790/gunluk";
const kareVeri = "data:image/jpeg;base64," + readFileSync(`${D}/kendi-is.jpg`).toString("base64");

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuclar = [];
function sonuc(ad, ok, ek = "") {
  sonuclar.push(ok);
  console.log(`${ok ? "GEÇTİ" : "KALDI"} · ${ad}${ek ? " · " + ek : ""}`);
}

async function yeniSayfa(locale, timezoneId) {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale, timezoneId, permissions: ["camera", "microphone"] });
  await ctx.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  });
  const page = await ctx.newPage();
  const ws = [];
  page.on("websocket", (w) => ws.push(w.url()));
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|ERR_/.test(m.text()) && console.log("KONSOL:", m.text()));
  return { ctx, page, ws };
}
let no = 0;
async function cek(page, ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(350);
  await page.screenshot({ path: `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png` });
}
// Ekrandaki metinde Türkçe harf: dil seçimindeki "Türkçe" düğmesi dışında olmamalı.
async function turkceYok(page, ad) {
  const metin = await page.evaluate(() => document.body.innerText);
  const bulunan = metin.replace(/Türkçe/g, "").match(/[^\n]{0,30}[çğışöüÇĞİŞÖÜ][^\n]{0,30}/g);
  sonuc(`${ad}: Türkçe metin yok`, !bulunan, bulunan ? bulunan.slice(0, 3).join(" | ") : "");
}
async function modelGunlugu() {
  return (await fetch(MODEL).then((r) => r.text()).catch(() => "")).split("\n");
}

// ---- ABD: ilk açılış, masa, proje, canlı ders, ders sonu, hesap ----
{
  const { ctx, page, ws } = await yeniSayfa("en-US", "America/New_York");
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Start live lesson" }).waitFor();
  sonuc("başlık İngilizce", (await page.title()).includes("My Workshop"), await page.title());
  await turkceYok(page, "giriş");
  await cek(page, "giris");
  await page.getByRole("button", { name: /Your first crochet/i }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await turkceYok(page, "izin");
  await cek(page, "izin");
  await page.getByRole("button", { name: "I agree" }).click();
  await page.getByRole("button", { name: "Choose another project" }).click();
  await page.getByText("FOR YOUR FIRST LESSON").waitFor();
  await page.getByText("Your first crochet square").first().waitFor({ timeout: 15000 });
  sonuc("katalog İngilizce", true);
  await turkceYok(page, "masa");
  await cek(page, "masa-ilk");

  // dönen kullanıcı: çilekte 4. adım
  await page.evaluate((kare) => {
    const k = JSON.parse(localStorage.getItem("atolyem"));
    const dun = new Date();
    dun.setDate(dun.getDate() - 1);
    dun.setHours(18, 40, 0, 0);
    k.ilerleme = {
      "amigurumi-cilek": { adim: 3, tamam: [0, 1, 2], son: dun.getTime() },
      "tig-ilk-adim": { adim: 7, tamam: [0, 1, 2, 3, 4, 5, 6, 7], son: dun.getTime() - 3 * 86400e3 },
    };
    k.son_proje = "amigurumi-cilek";
    localStorage.setItem("atolyem", JSON.stringify(k));
    localStorage.setItem("atolyem-kare:amigurumi-cilek", kare);
  }, kareVeri);
  await page.reload();
  await page.getByRole("button", { name: /Continue lesson/ }).waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  // 3.0: ders günü "Kaldığın yer" kartının ipucu yazısındadır.
  const tarih = (await page.locator("section.devam .devam-foto").first().getAttribute("title")) ?? "";
  sonuc("dünkü ders İngilizce yazılıyor", /yesterday/i.test(tarih), (tarih.match(/[^\n]*yesterday[^\n]*/i) || [""])[0]);
  await turkceYok(page, "masa (devam)");
  await cek(page, "masa-devam");

  await page.locator("section.devam .devam-foto").click();
  await page.getByText("Materials").waitFor();
  const proje = await page.evaluate(() => document.body.innerText);
  sonuc("proje ABD terimleriyle", /single crochet|\bsc\b/i.test(proje) && !/half treble|\bhtr\b/.test(proje));
  await turkceYok(page, "proje");
  await cek(page, "proje");

  await page.getByRole("button", { name: /Continue from step 4/ }).click();
  await page.getByRole("button", { name: /Call the teacher/ }).waitFor();
  await bekle(2600);
  await turkceYok(page, "hazırlık");
  await cek(page, "hazirlik");
  const gunlukBas = (await modelGunlugu()).length;
  await page.getByRole("button", { name: /Call the teacher/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await page.locator(".altyazi").waitFor({ timeout: 30000 });
  await bekle(900);
  const canliUrl = ws.find((u) => u.includes("/api/canli")) || "";
  sonuc("derse dil=en-US gidiyor", new URL(canliUrl).searchParams.get("dil") === "en-US", canliUrl.replace(/cihaz=[^&]+/, "cihaz=…").slice(0, 120));
  const gunluk = (await modelGunlugu()).slice(gunlukBas);
  const proj = gunluk.find((s) => s.includes(" project Project: "));
  sonuc("hoca İngilizce, ABD terimleriyle", !!proj && proj.endsWith("| US") && proj.includes("Now: Step 4"), proj ? proj.slice(13, 140) : "talimat satırı yok");
  const selam = gunluk.find((s) => s.includes("response.create"));
  sonuc("selamlama İngilizce ve yapay zekâyı söylüyor", !!selam && selam.includes("AI teacher"), selam ? selam.slice(13, 120) : "");
  await turkceYok(page, "canlı ders");
  await cek(page, "canli-altyazi");
  try {
    await page.locator(".sayac b").first().waitFor({ timeout: 40000 });
    await bekle(600);
    const sayac = await page.locator(".sayac").first().innerText();
    sonuc("sayaç İngilizce", /st(itche)?s/i.test(sayac), sayac.replace(/\n/g, " "));
    await cek(page, "canli-sayac");
  } catch {
    sonuc("sayaç İngilizce", false, "sayaç gelmedi");
  }
  const araclar = (await modelGunlugu()).slice(gunlukBas).filter((s) => s.includes("arac_cikti"));
  sonuc("araç sonuçları İngilizce", araclar.length > 0 && araclar.every((s) => s.includes('"status"') && !s.includes('"durum"')), araclar[0] ? araclar[0].slice(13, 120) : "araç yok");
  await page.getByRole("button", { name: "Steps" }).click();
  await page.getByRole("dialog").waitFor();
  await bekle(400);
  await turkceYok(page, "adımlar paneli");
  await cek(page, "adimlar-paneli");
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await bekle(400);
  await page.getByRole("button", { name: "End lesson" }).click();
  await page.getByText(/Lesson ended/).first().waitFor();
  await turkceYok(page, "ders sonu");
  await cek(page, "ders-sonu");
  await page.getByRole("button", { name: "Back to home" }).first().click();
  await page.getByRole("button", { name: "Account and settings" }).click();
  await page.getByRole("dialog").waitFor();
  await bekle(400);
  await turkceYok(page, "hesap");
  await cek(page, "hesap");

  // Dil değişimi: Türkçe → uygulama yeniden yüklenir, Türkçe görünür; sonra yine İngilizce.
  await page.getByRole("dialog").getByRole("radio", { name: "Türkçe" }).click();
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).waitFor({ timeout: 15000 });
  sonuc("Hesap'tan Türkçeye geçiş", true);
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("dialog").getByRole("radio", { name: "English" }).click();
  await page.getByRole("button", { name: "Account and settings" }).waitFor({ timeout: 15000 });
  sonuc("Hesap'tan İngilizceye dönüş", true);

  // Terim sistemi: UK seçilince adımlar İngiltere terimleriyle gelir.
  await page.getByRole("button", { name: "Account and settings" }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("radio", { name: "UK" }).click();
  await page.getByRole("button", { name: "Account and settings" }).waitFor({ timeout: 15000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("section.devam .devam-foto").click();
  await page.getByText("Materials").waitFor();
  const projeUk = await page.evaluate(() => document.body.innerText);
  sonuc("UK seçilince proje İngiltere terimleriyle", /treble|\bdc\b|double crochet/i.test(projeUk) && !/single crochet/i.test(projeUk));
  await ctx.close();
}

// ---- İngiltere cihazı: varsayılan İngiltere terimleri, derse dil=en-GB ----
{
  const { ctx, page, ws } = await yeniSayfa("en-GB", "Europe/London");
  await page.goto(ADRES);
  await page.getByRole("button", { name: /Your first crochet/i }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "I agree" }).click();
  await page.getByRole("button", { name: "Choose another project" }).click();
  await page.getByText("FOR YOUR FIRST LESSON").waitFor();
  await page.getByRole("button", { name: "Account and settings" }).click();
  await page.getByRole("dialog").waitFor();
  const uk = await page.getByRole("radio", { name: "UK" }).getAttribute("aria-checked");
  sonuc("İngiltere cihazında İngiltere terimleri varsayılan", uk === "true");
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await bekle(300);
  await page.getByRole("button", { name: /Your first crochet/i }).first().click();
  await page.getByText("Materials").waitFor();
  const btn = page.getByRole("button", { name: /Start live lesson|Continue from step/ }).first();
  await btn.click();
  await page.getByRole("button", { name: /Call the teacher/ }).waitFor();
  const gunlukBas = (await modelGunlugu()).length;
  await page.getByRole("button", { name: /Call the teacher/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(1500);
  const canliUrl = ws.find((u) => u.includes("/api/canli")) || "";
  sonuc("derse dil=en-GB gidiyor", new URL(canliUrl).searchParams.get("dil") === "en-GB");
  const proj = (await modelGunlugu()).slice(gunlukBas).find((s) => s.includes(" project Project: "));
  sonuc("hoca İngiltere terimleriyle", !!proj && proj.endsWith("| UK"), proj ? proj.slice(13, 120) : "talimat satırı yok");
  await page.getByRole("button", { name: "End lesson" }).click();
  await page.getByText(/Lesson ended/).first().waitFor();
  await ctx.close();
}

await tarayici.close();
const gecen = sonuclar.filter(Boolean).length;
console.log(`\nÖZET: ${gecen} / ${sonuclar.length} geçti · ekranlar: ${CIKTI}`);
process.exit(gecen === sonuclar.length ? 0 : 1);
