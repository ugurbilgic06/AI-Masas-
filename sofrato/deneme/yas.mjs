// Mağazanın yaş sinyali denemesi (Google Gemini 18 yaş şartı ve ABD eyalet yaş yasaları): sayfaya sahte bir YasSinyali
// eklentisi konur (uygulamada iOS Declared Age Range / Play Age Signals). 18 yaş altında ve yaş paylaşılmadığında canlı şef
// açılmaz, sunucuya bağlanılmaz, modele hiçbir istek gitmez; 18 ve üstünde, eklenti yokken ve mağaza zorunlu demezken şef
// olağan başlar. Karar bir gün saklanır.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/yas.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const CIKTI = process.argv[2] || `${D}/yas`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const TARIF = "mercimek-corbasi";

const sonuclar = [];
const not = (ad, ok, ek = "") => {
  sonuclar.push(ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});

/** cevap: eklentinin döneceği yanıt (null: eklenti yok, web). Mağazaya sorulma sayısı window.__yasSay'da. */
async function yeniSayfa(cevap) {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  await ctx.addInitScript(
    ({ cevap, cihaz }) => {
      window.__yasSay = 0;
      if (cevap) window.Capacitor = { Plugins: { YasSinyali: { kontrol: async () => (window.__yasSay++, cevap) } } };
      if (!localStorage.getItem("sofrato"))
        localStorage.setItem("sofrato", JSON.stringify({ cihaz, ilerleme: {}, ayar: { dil: "tr" }, onay: { t: Date.now(), surum: 2, yazi: Date.now() }, dolap: { malzemeler: ["yumurta", "domates", "biber"], temel: true } }));
    },
    { cevap, cihaz: "yas-" + randomUUID() },
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(10_000);
  const giden = [];
  page.on("websocket", (w) => giden.push(w.url()));
  page.on("request", (r) => r.method() === "POST" && giden.push(r.url()));
  page.on("pageerror", (e) => not("sayfa hatasız", false, e.message));
  await page.goto(ADRES);
  await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
  return { ctx, page, canli: () => giden.filter((u) => /\/api\/(canli|sohbet|dolap|gor|desen)/.test(u)) };
}
const ekran = (page) => page.evaluate(() => window.__sofrato.ui.ekran);
async function sefiCagir(page) {
  await page.evaluate((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), TARIF);
  await page.locator("button.pisir").click();
  await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
}

// 1) 16-17 yaş: şef, Şefe sor ve modele giden istekler kapalı; tarifler açık
{
  const { ctx, page, canli } = await yeniSayfa({ uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 });
  await sefiCagir(page);
  await page.getByText("Şef 18 yaş ve üstü için.").waitFor();
  not("18 yaş altı: açıklama görünür", await page.getByText(/tarifleri yine inceleyebilirsin/).isVisible());
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${CIKTI}/01-kucuk.png` });
  const dugmeler = await page.locator("button:visible").allInnerTexts();
  not("18 yaş altı: pişirmeye dönme düğmesi yok", !dugmeler.some((d) => /Pişirmeye dön|devam et|Tekrar/.test(d)), dugmeler.map((d) => d.trim()).filter(Boolean).join(" | "));
  not("18 yaş altı: karar saklandı", /"k":"kucuk"/.test(await page.evaluate(() => localStorage.getItem("sofrato-yas") || "")));
  await page.evaluate(() => window.__sofrato.git("mutfak"));
  await page.getByRole("button", { name: /Şefe sor/ }).first().click();
  await page.getByText(/18 yaş ve üstü için/).first().waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${CIKTI}/02-sor-kucuk.png` });
  not("18 yaş altı: Şefe sor'da yeniden sorma düğmesi yok", (await page.getByRole("button", { name: "Yeniden sor" }).count()) === 0);
  not("18 yaş altı: sunucuya bağlanılmadı", canli().length === 0, canli().join(" "));
  not("18 yaş altı: mağazaya bir kez soruldu", (await page.evaluate(() => window.__yasSay)) === 1);
  await ctx.close();
}

// 2) Yaş paylaşılmadı (zorunlu bölge): doğrulama istenir, karar saklanmaz, "Tekrar dene" mağazaya yeniden sorar
{
  const { ctx, page, canli } = await yeniSayfa({ uygulanir: true, durum: "reddetti" });
  await sefiCagir(page);
  await page.getByText("Yaş aralığın gerekli.").waitFor();
  not("paylaşılmadı: açıklama görünür", await page.getByText(/yaş aralığını paylaşması gerekiyor/).isVisible());
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${CIKTI}/03-dogrulama.png` });
  not("paylaşılmadı: sunucuya bağlanılmadı", canli().length === 0);
  not("paylaşılmadı: karar saklanmadı", (await page.evaluate(() => localStorage.getItem("sofrato-yas"))) === null);
  await page.getByRole("button", { name: "Tekrar dene" }).click();
  await page.waitForFunction(() => window.__yasSay >= 2 || [...document.querySelectorAll("button")].some((b) => /Şefi çağır/.test(b.textContent)));
  if ((await page.evaluate(() => window.__yasSay)) < 2) await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.waitForFunction(() => window.__yasSay >= 2);
  not("paylaşılmadı: Tekrar dene mağazaya yeniden sorar", true);
  await ctx.close();
}

// 3) 18 ve üstü: şef olağan başlar, karar saklanır
{
  const { ctx, page, canli } = await yeniSayfa({ uygulanir: true, durum: "paylasildi", alt: 18 });
  await sefiCagir(page);
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli");
  not("18 ve üstü: şef başladı", canli().some((u) => u.includes("/api/canli")), await ekran(page));
  not("18 ve üstü: karar saklandı", /"k":"serbest"/.test(await page.evaluate(() => localStorage.getItem("sofrato-yas") || "")));
  await ctx.close();
}

// 4) Türkiye (mağaza zorunlu demiyor) ve web (eklenti yok): şef olağan başlar
for (const [ad, cevap] of [["mağaza zorunlu demiyor", { uygulanir: false, durum: "yok" }], ["eklenti yok", null]]) {
  const { ctx, page, canli } = await yeniSayfa(cevap);
  await sefiCagir(page);
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli");
  not(`${ad}: şef başladı`, canli().some((u) => u.includes("/api/canli")));
  await ctx.close();
}

await tarayici.close();
const gecen = sonuclar.filter(Boolean).length;
console.log(`ÖZET: ${gecen}/${sonuclar.length} geçti · ekranlar: ${CIKTI}`);
process.exit(gecen === sonuclar.length ? 0 : 1);
