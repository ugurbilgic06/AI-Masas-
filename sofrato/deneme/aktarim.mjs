// Yapay zekâ onayı isteğe bağlı: ilk açılışta 18 yaş kutusu yeter, onaysız geçilir; canlı şef ve "Şef önersin" ilk
// dokunuşta kendi paneliyle sorar, kabul edilmeden sunucuya bir şey gitmez; Hesap'tan geri alınır.
// Kullanım: node deneme/aktarim.mjs [çıktı klasörü]   (vite :5173 ve yerel sunucu açık olmalı; deneme/baslat.sh)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.argv[2] || "/tmp/sofrato-deneme/aktarim";
mkdirSync(CIKTI, { recursive: true });
let gecti = 0, kaldi = 0;
const dogrula = (kosul, ad) => { kosul ? gecti++ : kaldi++; console.log(kosul ? "  ✓" : "  ✗", ad); };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
for (const [locale, genislik] of [["tr-TR", 390], ["de-DE", 320]]) {
  console.log(locale);
  const tr = locale === "tr-TR";
  const ctx = await tarayici.newContext({ viewport: { width: genislik, height: 740 }, locale, permissions: ["camera", "microphone"] });
  await ctx.addInitScript(() => {
    window.__ws = 0;
    const Asil = window.WebSocket;
    window.WebSocket = class extends Asil { constructor(u, p) { super(u, p); if (/\/api\//.test(String(u))) window.__ws++; } };
  });
  const page = await ctx.newPage();
  const istek = [];
  page.on("request", (r) => { if (/\/api\/(dolap|gor|desen)/.test(r.url())) istek.push(r.url()); });
  page.on("pageerror", (e) => { kaldi++; console.log("  SAYFA HATASI:", e.message); });
  await page.goto(ADRES);
  await page.locator(".alt-alan .dugme").click();
  const atla = page.locator(".alt-alan .atla");
  dogrula(await atla.isDisabled(), "18 yaş kutusu işaretlenmeden atlanamaz");
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  dogrula((await atla.isEnabled()) && (await page.locator(".alt-alan .dugme").isDisabled()), "yalnız 18 yaşla atlanır, Kabul kapalı");
  await bekle(300);
  await page.screenshot({ path: `${CIKTI}/${locale}-1-izin.png` });
  await atla.click();
  await page.locator(".alt-alan .dugme").click();
  await page.locator(".alt-alan .dugme").click();
  await page.waitForFunction(() => window.__sofrato.kayit.onay?.aktarim === false);
  dogrula(true, "mutfak onaysız açıldı");

  // Canlı şef: panel sorar, kapatılınca bağlanmaz, kabulde aynı dokunuşla başlar.
  await page.waitForFunction(() => window.__sofrato.tarifBul("menemen"));
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("menemen")));
  await page.evaluate(() => window.__sofrato.ui.panel = null);
  await bekle(400);
  const pisir = page.getByRole("button", { name: tr ? /Şefle pişir/ : /Mit dem Chef kochen/ }).first();
  await pisir.click();
  await bekle(400);
  // Hazırlık ekranı açıldıysa oradan başlatılır.
  if (!(await page.locator("dialog .dugmeler").count())) await page.locator(".alt-alan .dugme, .hazirlik .dugme").last().click();
  await page.locator("dialog .dugmeler").waitFor({ timeout: 5000 });
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${locale}-2-canli.png` });
  dogrula((await page.evaluate(() => window.__ws)) === 0 && !(await page.evaluate(() => !!window.__sofrato.ders.etkin)), "kabulden önce şefe bağlanılmadı");
  await page.locator("dialog .dugmeler .dugme.ince").click();
  await bekle(400);
  dogrula((await page.locator("dialog[open]").count()) === 0 && !(await page.evaluate(() => !!window.__sofrato.ders.etkin)), "Şimdilik atla: ders açılmadı");
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("menemen")));
  await pisir.click();
  await bekle(400);
  if (!(await page.locator("dialog .dugmeler").count())) await page.locator(".alt-alan .dugme, .hazirlik .dugme").last().click();
  await page.locator("dialog .dugmeler .dugme").first().click();
  await page.waitForFunction(() => !!window.__sofrato.ders.etkin, null, { timeout: 5000 }).catch(() => {});
  dogrula(await page.evaluate(() => !!window.__sofrato.ders.etkin && window.__sofrato.kayit.onay.aktarim === undefined), "kabulde ders aynı dokunuşla açıldı");
  await page.evaluate(() => window.__sofrato.geri());
  await bekle(500);

  // Mutfak profili doluysa şefle pişirirken yazı onayı da istenir (profil ve notlar şefe gider).
  await page.evaluate(() => { const s = window.__sofrato; s.kayit.profil = { diyet: "vegan" }; window.__ws = 0; s.git("tarif", s.tarifBul("menemen")); });
  await bekle(400);
  await pisir.click();
  await bekle(400);
  if (!(await page.locator("dialog .dugmeler").count())) await page.locator(".alt-alan .dugme, .hazirlik .dugme").last().click();
  await page.locator("dialog .dugmeler").waitFor({ timeout: 5000 });
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${locale}-3-profil.png` });
  dogrula((await page.evaluate(() => window.__ws)) === 0 && (await page.locator("dialog .riza").count()) === 0 && /Gemini/.test(await page.locator("dialog").innerText()), "profil gitmeden önce yalnız yazı onayı soruldu");
  await page.locator("dialog .dugmeler .dugme.ince").click();
  await bekle(400);
  // İki onay da eksikse (Şefe sor) tek panel ikisini birden anlatır.
  await page.evaluate(() => { const s = window.__sofrato; s.kayit.onay.aktarim = false; s.sorBaslat(); });
  await page.locator("dialog .riza").waitFor({ timeout: 5000 });
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${locale}-3-ikisi.png` });
  dogrula((await page.locator("dialog p").count()) === 4 && !(await page.evaluate(() => !!window.__sofrato.sohbet.etkin)), "iki onay tek panelde soruldu, kabulden önce sohbet açılmadı");
  const dugme = page.locator("dialog .dugmeler .dugme.ince");
  await dugme.scrollIntoViewIfNeeded();
  await dugme.click();
  await page.evaluate(() => { delete window.__sofrato.kayit.onay.aktarim; delete window.__sofrato.kayit.profil; });
  await bekle(300);

  // Dolap: şef önerisi yazı onayını ayrıca sorar.
  await page.evaluate(() => { window.__sofrato.kayit.dolap = { malzemeler: ["yumurta", "domates", "biber"], temel: true }; window.__sofrato.git("dolap", null); });
  await bekle(500);
  await page.getByRole("button", { name: tr ? /Şef önersin|Ne pişirebilirim|önersin/ : /Chef.*(vorschl|empfehl)|vorschl/i }).first().click();
  await page.locator("dialog .dugmeler").waitFor({ timeout: 5000 });
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${locale}-3-yazi.png` });
  dogrula(istek.length === 0, "kabulden önce dolap gönderilmedi");
  await page.locator("dialog .dugmeler .dugme").first().click();
  await bekle(1500);
  dogrula(istek.some((u) => /dolap\/oneri/.test(u)), "kabulde öneri istendi");

  // Geri alma.
  await page.evaluate(() => window.__sofrato.git("hesap", null));
  const geri = page.getByRole("button", { name: tr ? /Yapay zekâ onayını geri al/ : /KI-Einwilligung widerrufen/ });
  await geri.scrollIntoViewIfNeeded();
  await bekle(300);
  await page.screenshot({ path: `${CIKTI}/${locale}-4-hesap.png` });
  await geri.click();
  await bekle(200);
  const k = await page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")).onay);
  dogrula(k.aktarim === false && !k.yazi && k.surum === 2 && (await geri.count()) === 0, "onay geri alındı, satır kalktı, uygulama açık");
  await ctx.close();
}
await tarayici.close();
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
