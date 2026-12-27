// İlk açılış (tasarım turu 5): karşılama → rıza → şefle tanışma → mutfak profili.
// Rıza yalnız en sonda (Mutfağa geç ya da Şimdilik atla) kaydedilir; şef ve profil seçimi anında yazılır.
// Kullanım: node deneme/ilk.mjs [çıktı klasörü]   (vite :5173 ve yerel sunucu açık olmalı; deneme/baslat.sh)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.argv[2] || "/tmp/sofrato-deneme/ilk";
mkdirSync(CIKTI, { recursive: true });

let gecti = 0;
let kaldi = 0;
function dogrula(kosul, ad) {
  if (kosul) { gecti++; console.log("  ✓", ad); } else { kaldi++; console.log("  ✗", ad); }
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const tarayici = await chromium.launch();

async function ac({ locale = "tr-TR", koyu = false } = {}) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale,
    colorScheme: koyu ? "dark" : "light",
    timezoneId: "Europe/Istanbul",
  });
  // Ses dosyasını çalmayı izle: tarayıcıda gerçek çalma yerine kayıt tutulur.
  await ctx.addInitScript(() => {
    window.__calinan = [];
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) window.__calinan.push(this.src.split("/").pop());
      return Promise.resolve();
    };
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { kaldi++; console.log("  SAYFA HATASI:", e.message); });
  await page.goto(ADRES);
  return { ctx, page };
}
const kayit = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__sofrato.kayit)));

// 1. Türkçe, açık tema: dört adım, seçimler, geri dönüş, en sonda rıza.
{
  console.log("Türkçe: dört adım");
  const { ctx, page } = await ac();
  await page.getByRole("button", { name: /Başlayalım/ }).waitFor();
  await bekle(800);
  await page.screenshot({ path: `${CIKTI}/01-giris.png` });
  dogrula(await page.locator(".dil-yeri").isVisible(), "dil düğmesi ilk ekranda");

  await page.getByRole("button", { name: /Başlayalım/ }).click();
  const kabul = page.getByRole("button", { name: "Kabul ediyorum" });
  await kabul.waitFor();
  dogrula(await kabul.isDisabled(), "kutular işaretlenmeden Kabul kapalı");
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  dogrula(await kabul.isEnabled(), "iki kutu işaretlenince Kabul açık");
  await bekle(300);
  await page.screenshot({ path: `${CIKTI}/02-riza.png` });
  await kabul.click();

  await page.getByRole("heading", { name: "Şefini seç" }).waitFor();
  dogrula(!(await kayit(page)).onay, "Kabul sonrası rıza henüz kaydedilmedi (en sonda kaydedilir)");
  await bekle(400);
  dogrula((await page.evaluate(() => window.__calinan)).some((s) => /ada-tr/.test(s)), "Türkçede şefin tanışma sesi kendiliğinden çaldı");
  const kartlar = page.locator('[role="radiogroup"] [role="radio"]');
  dogrula((await kartlar.count()) === 3, "üç şef kartı");
  await kartlar.nth(1).click();
  await bekle(300);
  dogrula((await kayit(page)).ayar.sef === "selim", "Selim seçilince ayar.sef selim");
  dogrula((await kartlar.nth(1).getAttribute("aria-checked")) === "true", "Selim kartı seçili görünür");
  dogrula(await page.getByText("Merhaba, ben Selim. Birlikte pişirelim.").isVisible(), "selam şefin adıyla değişir");
  await bekle(500);
  await page.screenshot({ path: `${CIKTI}/03-sef.png` });

  // Geri: rıza adımına döner, kutular işaretli kalır.
  await page.getByRole("button", { name: "Geri" }).click();
  await kabul.waitFor();
  dogrula(await kabul.isEnabled(), "geri dönünce kutular işaretli kalır");
  await kabul.click();
  await page.getByRole("button", { name: /^Devam et$/ }).click();

  await page.getByRole("heading", { name: "Mutfak profili" }).waitFor();
  await page.getByRole("radio", { name: "Vejetaryen" }).click();
  await page.getByRole("radio", { name: "Kalfa" }).click();
  await page.getByRole("button", { name: /Gluten/i }).click();
  await bekle(300);
  const k = await kayit(page);
  dogrula(k.profil?.diyet === "vejetaryen", "diyet anında kaydedildi");
  dogrula(k.profil?.seviye === "Kalfa", "seviye anında kaydedildi");
  dogrula((k.profil?.kacin ?? []).includes("gluten"), "kaçınılan malzeme anında kaydedildi");
  dogrula(!k.onay, "profil adımında rıza hâlâ kaydedilmedi");
  await page.screenshot({ path: `${CIKTI}/04-profil.png` });

  await page.getByRole("button", { name: /^Mutfağa geç$/ }).click();
  await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
  dogrula(!!(await kayit(page)).onay?.t, "Mutfağa geç rızayı kaydeder ve mutfağı açar");
  await page.reload();
  await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
  dogrula(!(await page.getByRole("button", { name: /Başlayalım/ }).isVisible()), "yeniden açılınca ilk açılış gelmez");
  await ctx.close();
}

// 2. Şimdilik atla: profil boş kalır, rıza kaydedilir.
{
  console.log("Şimdilik atla");
  const { ctx, page } = await ac();
  await page.getByRole("button", { name: /Başlayalım/ }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: /^Devam et$/ }).click();
  await page.getByRole("button", { name: /^Şimdilik atla$/ }).click();
  await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
  const k = await kayit(page);
  dogrula(!!k.onay?.t && !k.profil?.diyet && !k.profil?.seviye, "atla: rıza kaydedildi, profil boş");
  dogrula((k.ayar.sef ?? "ada") === "ada", "atla: şef varsayılan Ada");
  await ctx.close();
}

// 3. Almanca: şef sesi kendiliğinden çalmaz (yalnız Türkçe ve İngilizce kayıt var), düğmeyle çalar.
{
  console.log("Almanca: ses yalnız istenince");
  const { ctx, page } = await ac({ locale: "de-DE" });
  await page.locator(".alt-alan .dugme").click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.locator(".alt-alan .dugme").click();
  await page.locator(".sefler").waitFor();
  await bekle(400);
  dogrula((await page.evaluate(() => window.__calinan)).length === 0, "Almancada tanışma sesi kendiliğinden çalmadı");
  await page.locator('[role="radiogroup"] [role="radio"]').nth(2).click();
  await bekle(200);
  dogrula((await page.evaluate(() => window.__calinan)).length === 0, "Almancada kart seçimi ses çalmadı");
  await page.locator(".sef-karti").nth(2).locator("button.ses").click();
  await bekle(200);
  dogrula((await page.evaluate(() => window.__calinan)).some((s) => /deniz-en/.test(s)), "Sesini dinle düğmesi İngilizce örneği çaldı");
  await ctx.close();
}

// 4. Arapça (sağdan sola) ve koyu tema görüntüleri.
for (const [locale, koyu, ek] of [["ar", false, "ar"], ["tr-TR", true, "koyu"]]) {
  console.log(`Görüntü: ${ek}`);
  const { ctx, page } = await ac({ locale, koyu });
  await page.locator(".alt-alan .dugme").click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.locator(".alt-alan .dugme").click();
  await page.locator(".sefler").waitFor();
  await bekle(600);
  await page.screenshot({ path: `${CIKTI}/03-sef-${ek}.png` });
  await page.locator(".alt-alan .dugme").click();
  await page.locator(".sorular").waitFor();
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/04-profil-${ek}.png` });
  const tasma = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    return [...document.querySelectorAll(".ekran *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1); }).length;
  });
  dogrula(tasma === 0, `${ek}: ekran dışına taşan öğe yok`);
  await ctx.close();
}

await tarayici.close();
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
