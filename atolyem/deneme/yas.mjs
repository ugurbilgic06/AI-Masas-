// Mağazanın yaş sinyali denemesi (ABD eyalet yaş yasaları): yerel düzen (vite 5173 → wrangler 8787 → sahte model 8790).
// Sayfaya sahte bir YasSinyali eklentisi konur (uygulamada iOS DeclaredAgeRange / Play Age Signals). 18 yaş altında ve
// yaş paylaşılmadığında canlı ders açılmaz, sunucuya bağlanılmaz; 18 ve üstünde, eklenti yokken ve mağaza zorunlu demezken
// ders olağan başlar. Karar bir gün saklanır. Önce: atolyem/deneme/baslat.sh.
// Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/yas.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/yas`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
const sonuclar = [];
function sonuc(ad, ok, ek = "") {
  sonuclar.push(ok);
  console.log(`${ok ? "GEÇTİ" : "KALDI"} · ${ad}${ek ? " · " + ek : ""}`);
}

/** cevap: eklentinin döneceği yanıt (null: eklenti yok, web). Sayfadaki çağrı sayısı window.__yasSay'da. */
async function yeniSayfa(locale, cevap) {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale, permissions: ["camera", "microphone"] });
  await ctx.addInitScript((c) => {
    window.__yasSay = 0;
    if (c) {
      window.Capacitor = {
        Plugins: {
          YasSinyali: {
            kontrol: () => {
              window.__yasSay++;
              return Promise.resolve(c);
            },
          },
        },
      };
    }
  }, cevap);
  const page = await ctx.newPage();
  const ws = [];
  page.on("websocket", (w) => ws.push(w.url()));
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  return { ctx, page, ws };
}

async function ilkDers(page, ing) {
  await page.goto(ADRES);
  await page.getByRole("button", { name: ing ? "Let's begin" : "Başlayalım" }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: ing ? "I agree" : "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: ing ? "Start" : "Başla", exact: true }).click();
  await page.getByRole("button", { name: ing ? /Start the lesson|Start lesson|Continue from step/ : /Derse başla|Dersi başlat|adımdan devam/ }).first().click();
  const cagir = page.getByRole("button", { name: ing ? /Call the teacher/ : /Hocayı çağır/ });
  await cagir.waitFor();
  await cagir.click();
}

const canliVar = (ws) => ws.some((u) => u.includes("/api/canli"));

// 1) ABD, 16-17 yaş (18 altı, Google Gemini şartı): ders açılmaz, sunucuya bağlanılmaz
{
  const { ctx, page, ws } = await yeniSayfa("en-US", { uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 });
  await ilkDers(page, true);
  await page.getByText("Live lessons are for ages 18 and up.").waitFor({ timeout: 15000 });
  sonuc("18 yaş altı: ders kapalı, İngilizce açıklama", await page.getByText(/you can't join live lessons/).isVisible());
  sonuc("18 yaş altı: sunucuya bağlanılmadı", !canliVar(ws));
  sonuc("18 yaş altı: derse dön düğmesi yok", (await page.getByRole("button", { name: "Back to lesson" }).count()) === 0);
  await page.screenshot({ path: `${CIKTI}/01-kucuk-en.png` });
  const sakli = await page.evaluate(() => localStorage.getItem("atolyem.yas"));
  sonuc("18 yaş altı kararı saklandı", /"k":"kucuk"/.test(sakli || ""), sakli || "");
  await ctx.close();
}

// 2) Türkçe arayüz, yaş paylaşılmadı (zorunlu bölge): doğrulama istenir
{
  const { ctx, page, ws } = await yeniSayfa("tr-TR", { uygulanir: true, durum: "reddetti" });
  await ilkDers(page, false);
  await page.getByText("Yaş aralığın gerekli.").waitFor({ timeout: 15000 });
  sonuc("paylaşılmadı: Türkçe açıklama", await page.getByText(/yaş aralığını paylaşması gerekiyor/).isVisible());
  sonuc("paylaşılmadı: sunucuya bağlanılmadı", !canliVar(ws));
  await page.screenshot({ path: `${CIKTI}/02-dogrulama-tr.png` });
  sonuc("paylaşılmadı: karar saklanmadı", (await page.evaluate(() => localStorage.getItem("atolyem.yas"))) === null);
  await ctx.close();
}

// 3) ABD, 18 ve üstü: ders olağan başlar; ikinci derste mağazaya yeniden sorulmaz
{
  const { ctx, page, ws } = await yeniSayfa("en-US", { uygulanir: true, durum: "paylasildi", alt: 18 });
  await ilkDers(page, true);
  await page.waitForFunction(() => document.body.innerText.includes("Teacher"), null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  sonuc("18 ve üstü: ders başladı", canliVar(ws), ws.find((u) => u.includes("/api/canli"))?.slice(0, 60) || "bağlantı yok");
  await page.getByRole("button", { name: "End lesson" }).click();
  await page.getByText(/Lesson ended/).first().waitFor();
  await page.getByRole("button", { name: "Back to lesson" }).first().click();
  await page.getByRole("button", { name: /Call the teacher/ }).click();
  await page.waitForTimeout(2500);
  sonuc("karar saklı: mağazaya bir kez soruldu", (await page.evaluate(() => window.__yasSay)) === 1, `çağrı: ${await page.evaluate(() => window.__yasSay)}`);
  await ctx.close();
}

// 4) Türkiye (mağaza zorunlu demiyor) ve web (eklenti yok): ders olağan başlar
for (const [ad, cevap] of [["zorunlu değil", { uygulanir: false, durum: "yok" }], ["eklenti yok", null]]) {
  const { ctx, page, ws } = await yeniSayfa("tr-TR", cevap);
  await ilkDers(page, false);
  await page.waitForTimeout(4000);
  sonuc(`${ad}: ders başladı`, canliVar(ws));
  await ctx.close();
}

await tarayici.close();
const gecen = sonuclar.filter(Boolean).length;
console.log(`\nÖZET: ${gecen} / ${sonuclar.length} geçti · ekranlar: ${CIKTI}`);
process.exit(gecen === sonuclar.length ? 0 : 1);
