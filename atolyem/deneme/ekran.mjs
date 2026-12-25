// Atölyem ekran görüntüleri (15 ekran, 3x): yerel düzen (vite 5173 → wrangler 8787 → sahte model 8790).
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/ekran.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const CIKTI = process.argv[2] || `${D}/ekran`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const kareVeri = "data:image/jpeg;base64," + readFileSync(`${D}/kendi-is.jpg`).toString("base64");

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const cihaz = devices["iPhone 13"];
async function yeniSayfa(ek = {}) {
  const ctx = await tarayici.newContext({ ...cihaz, viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"], ...ek });
  await ctx.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  page.on("console", (m) => m.type() === "error" && console.log("KONSOL:", m.text()));
  return { ctx, page };
}
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let no = 0;
async function cek(page, ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(350);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  await page.screenshot({ path: yol });
  console.log("çekildi", yol);
}

// 1-3: ilk açılış (Keşfet), ilk ders isteyince onay, ardından hazırlık
{
  const { ctx, page } = await yeniSayfa();
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Canlı derse başla" }).waitFor();
  await cek(page, "giris");
  await page.getByRole("button", { name: "Canlı derse başla" }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await cek(page, "izin");
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: "Başka bir proje seç" }).click();
  await page.getByText("İLK DERS İÇİN").waitFor();
  await cek(page, "masa-ilk");

  // 4: dönen kullanıcı (çilekte 4. adım, ilk adım projesi bitmiş)
  await page.evaluate((kare) => {
    const k = JSON.parse(localStorage.getItem("atolyem"));
    const dun = new Date();
    dun.setDate(dun.getDate() - 1);
    dun.setHours(18, 40, 0, 0);
    k.ilerleme = {
      "amigurumi-cilek": { adim: 3, tamam: [0, 1, 2], son: dun.getTime() },
      "tig-ilk-adim": { adim: 7, tamam: [0, 1, 2, 3, 4, 5, 6, 7], son: dun.getTime() - 3 * 86400e3 },
      "tig-bardak-alti": { adim: 2, tamam: [0, 1], son: dun.getTime() - 86400e3 },
    };
    k.son_proje = "amigurumi-cilek";
    localStorage.setItem("atolyem", JSON.stringify(k));
    localStorage.setItem("atolyem-kare:amigurumi-cilek", kare);
  }, kareVeri);
  await page.reload();
  await page.getByRole("button", { name: /Derse devam et/ }).first().waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await cek(page, "masa-devam");

  // 5: proje
  await page.locator("section.devam .devam-foto").first().click();
  await page.getByText("Malzemeler").waitFor();
  await cek(page, "proje");
  await page.getByRole("button", { name: /4\. tur: 3 sık, 1 arttırma/ }).click();
  await page.getByRole("button", { name: /4\. tur: 3 sık, 1 arttırma/ }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 120));
  await cek(page, "proje-adimlar");

  // 6-: canlı ders
  await page.getByRole("button", { name: /adımdan devam et/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(2600);
  await cek(page, "hazirlik");
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  // hocanın altyazısı
  await page.locator(".altyazi").waitFor({ timeout: 30000 });
  await bekle(900);
  await cek(page, "canli-altyazi");
  // yakın çekim geri sayımı
  try {
    await page.locator(".sayim").waitFor({ timeout: 30000 });
    await cek(page, "yakin-cekim");
  } catch {
    console.log("yakın çekim gelmedi");
  }
  // sayaç (şemada sıradaki ilmek)
  try {
    await page.locator(".sayac b").first().waitFor({ timeout: 40000 });
    await bekle(600);
    await cek(page, "canli-sayac");
  } catch {
    console.log("sayaç gelmedi");
  }
  // hocanın notu
  try {
    await page.locator(".not").waitFor({ timeout: 40000 });
    await bekle(400);
    await cek(page, "canli-not");
  } catch {
    console.log("not gelmedi");
  }
  await page.getByRole("button", { name: "Adımlar" }).click();
  await page.getByRole("dialog").waitFor();
  await bekle(400);
  await cek(page, "adimlar-paneli");
  await page.getByRole("dialog").getByRole("button", { name: "Kapat", exact: true }).click();
  await bekle(400);
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
  await cek(page, "ders-sonu");
  await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await page.getByRole("dialog").waitFor();
  await bekle(400);
  await cek(page, "hesap");
  await ctx.close();
}

// Süre bitti + abonelik teklifi (mağaza uygulaması taklidi: sahte RevenueCat ve durum)
{
  const { ctx, page } = await yeniSayfa();
  await ctx.addInitScript(() => {
    const paket = (identifier, packageType, id, priceString, perMonth) => ({
      identifier,
      packageType,
      product: { identifier: id, priceString, pricePerMonthString: perMonth, subscriptionPeriod: packageType === "ANNUAL" ? "P1Y" : "P1M" },
    });
    window.Capacitor = {
      getPlatform: () => "ios",
      Plugins: {
        Purchases: {
          configure: async () => {},
          getOfferings: async () => ({
            current: {
              availablePackages: [
                paket("$rc_monthly", "MONTHLY", "atolyem_hoca_aylik", "₺349,99", "₺349,99"),
                paket("$rc_custom_usta", "CUSTOM", "atolyem_usta_aylik", "₺499,99", "₺499,99"),
                paket("$rc_annual", "ANNUAL", "atolyem_hoca_yillik", "₺2.999,99", "₺250,00"),
              ],
            },
          }),
          purchasePackage: async () => ({}),
          restorePurchases: async () => ({ customerInfo: { entitlements: { active: {} } } }),
          getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: {} } } }),
        },
      },
    };
  });
  await page.route("**/api/durum*", (r) =>
    r.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ ok: true, kalan_sn: 0, hak_sn: 600, servis: true, plan: "ucretsiz", satis: true, rc: { ios: "appl_sahte" }, planlar: { hoca_dk: 45, usta_dk: 65 } }),
    }),
  );
  await page.goto(ADRES);
  await page.evaluate((kare) => {
    const dun = Date.now() - 86400e3;
    localStorage.setItem(
      "atolyem",
      JSON.stringify({
        cihaz: "aaaaaaaa-2222-4333-8444-000000000009",
        ilerleme: { "amigurumi-cilek": { adim: 4, tamam: [0, 1, 2, 3], son: dun } },
        ayar: { kamera: "user", kulaklik: false },
        onay: { t: Date.now(), surum: 4 },
        son_proje: "amigurumi-cilek",
      }),
    );
    localStorage.setItem("atolyem-kare:amigurumi-cilek", kare);
  }, kareVeri);
  await page.reload();
  await page.getByRole("button", { name: /Derse devam et/ }).first().waitFor();
  await page.getByRole("button", { name: /Derse devam et/ }).first().click();
  await page.getByText("Deneme süren bitti.").waitFor();
  await page.getByRole("button", { name: /planla devam et/ }).waitFor();
  await cek(page, "teklif");
  await ctx.close();
}
await tarayici.close();
