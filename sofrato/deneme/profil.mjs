// Sofrato "Mutfak profilim": Hesap'ta seçim, vitrin ve Keşfet süzgeci, tarif uyarısı, canlı şef talimatı ve
// Dolap isteği. Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/profil.mjs <çıktı>
// Beklenen sonuçlar katalogdan (web/tarifler.json) uygulamayla aynı kuralla hesaplanır.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/profil`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";

// Deneme profili: vegan, glutensiz, Çırak.
const katalog = JSON.parse(readFileSync(new URL("../web/tarifler.json", import.meta.url), "utf8"));
const tarifler = katalog.tarifler.filter((p) => p.id !== "serbest");
const uyar = (p) => (p.diyet || []).includes("vegan") && !(p.alerjen || []).includes("gluten");
const uymayanAd = new Set(tarifler.filter((p) => !uyar(p)).map((p) => p.baslik));
const uyanTarif = tarifler.find(uyar);

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const ctx = await tarayici.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
  permissions: ["camera", "microphone"],
});
const simdi = Date.now();
await ctx.addInitScript(
  ([t, c]) => {
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: t } }));
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  },
  [simdi, "profil-deneme-" + simdi.toString(36) + "-abcdef"],
);
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
// Yeni pişirmede önce hazırlık ekranı açılır; "Pişirmeye başla" canlı şef ekranına geçirir. Yarım kalan pişirme doğrudan açılır.
async function hazirliktanGec(page) {
  await page.waitForFunction(() => { const s = window.__sofrato; return s?.ui?.ekran === "hazirlik" || s?.ui?.ekran === "son" || !!s?.ders?.etkin; }, null, { timeout: 10000 });
  if ((await page.evaluate(() => window.__sofrato.ui.ekran)) === "hazirlik") await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
}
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
const s = (kod, arg) => page.evaluate(kod, arg);
const menu = page.locator("nav.alt-menu");
const sekme = (ad) => menu.getByRole("button", { name: new RegExp("^" + ad) });
const goster = (secici, pay = 110) =>
  s(
    ([q, p]) => {
      const e = document.querySelector(q);
      const k = document.querySelector(".ekran");
      if (e && k) k.scrollTo(0, Math.max(0, k.scrollTop + e.getBoundingClientRect().top - p));
    },
    [secici, pay],
  );
const gunluk = async () => (await (await fetch(MODEL + "/gunluk")).text()).split("\n");
const kayitliProfil = () => s(() => JSON.parse(localStorage.getItem("sofrato")).profil ?? null);
const vitrinAdlari = async () => new Set(await page.locator(".serit .kart-isim").allTextContents());

await page.goto(ADRES);
await page.locator(".serit .kart").first().waitFor();
await bekle(800);
const vitrinOnce = await vitrinAdlari();

console.log("Hesap: mutfak profilim");
await sekme("Hesap").click();
await bekle(500);
const profil = page.locator("section.profil");
await goster("section.profil", 120);
await bekle(300);
kontrol("profil bölümü var, boş başlar", (await profil.count()) === 1 && (await kayitliProfil()) === null);
kontrol("beslenmede Hepsi seçili", (await profil.getByRole("radio", { name: "Hepsi" }).getAttribute("aria-checked")) === "true");
await cek("hesap-profil-bos");
await profil.getByRole("radio", { name: "Vegan" }).click();
await profil.getByRole("radio", { name: "Çırak" }).click();
await profil.getByRole("button", { name: "Gluten" }).click();
await bekle(300);
const kayit = await kayitliProfil();
kontrol("profil telefona yazıldı", kayit?.diyet === "vegan" && kayit?.seviye === "Çırak" && JSON.stringify(kayit?.kacin) === '["gluten"]', JSON.stringify(kayit));
kontrol(
  "seçimler işaretli",
  (await profil.getByRole("radio", { name: "Vegan" }).getAttribute("aria-checked")) === "true" &&
    (await profil.getByRole("radio", { name: "Hepsi" }).getAttribute("aria-checked")) === "false" &&
    (await profil.getByRole("button", { name: "Gluten" }).getAttribute("aria-pressed")) === "true",
);
await profil.getByRole("radio", { name: "Çırak" }).click();
await bekle(200);
kontrol("seçili seviyeye yeniden dokununca kalkar", (await kayitliProfil())?.seviye === undefined);
await profil.getByRole("radio", { name: "Çırak" }).click();
await bekle(300);
await cek("hesap-profil-secili");

console.log("Vitrin");
await sekme("Mutfak").click();
await bekle(700);
const vitrin = await vitrinAdlari();
const sizan = [...vitrin].filter((b) => uymayanAd.has(b));
kontrol("vitrinde profile uymayan tarif yok", vitrin.size > 0 && sizan.length === 0, `${vitrin.size} kart; uymayan: ${sizan.join(", ")}`);
kontrol("vitrin profilden önce daha kalabalıktı", vitrinOnce.size > vitrin.size, `${vitrinOnce.size} → ${vitrin.size}`);
await cek("mutfak-vegan");

console.log("Keşfet");
await sekme("Keşfet").click();
await bekle(600);
const cip = page.locator(".suzgecler .suzgec").filter({ hasText: "Profilime uygun" });
kontrol("Profilime uygun süzgeci açık gelir", (await cip.count()) === 1 && (await cip.getAttribute("aria-pressed")) === "true");
kontrol("süzgeç gizlenen sayıyı söyler", /tarif gizli/.test((await cip.getAttribute("aria-label")) || ""), await cip.getAttribute("aria-label"));
await page.getByRole("searchbox").fill("sütlaç");
await bekle(500);
kontrol("profile uymayan tarif süzgeç açıkken çıkmaz", (await page.locator(".tarif-satiri").count()) === 0);
await cip.click();
await bekle(400);
kontrol("süzgeç kapanınca çıkar", (await page.locator(".tarif-satiri").count()) >= 1);
await cek("kesfet-suzgec-kapali");

console.log("Tarif uyarısı");
await page.locator(".tarif-satiri").first().click();
await bekle(700);
const uyari = (await page.locator(".profil-uyari").textContent().catch(() => "")) || "";
kontrol("tarifte uyarı görünür", /vegan değil/.test(uyari) && /ikame/.test(uyari), uyari.trim());
await cek("tarif-uyari");
await s((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), uyanTarif.id);
await bekle(600);
kontrol("profile uyan tarifte uyarı yok", (await page.locator(".profil-uyari").count()) === 0, uyanTarif.id);

console.log("Canlı şef talimatı");
await page.getByRole("button", { name: /Şefle pişir|adımdan devam et|Yeniden/ }).first().click();
await hazirliktanGec(page);
await page.getByRole("button", { name: /Şefi çağır/ }).first().waitFor();
await bekle(600);
const once = (await gunluk()).length;
await page.getByRole("button", { name: /Şefi çağır/ }).first().click();
await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 15000 }).catch(() => {});
await bekle(1500);
kontrol("canlı şef açılır", (await s(() => window.__sofrato.ders.etkin?.hal)) === "canli");
const profilNotu = (await gunluk()).slice(once - 1).find((l) => l.includes("profil-notu")) || "";
kontrol("şef talimatında profil var", /vegan/.test(profilNotu) && /gluten/.test(profilNotu) && /Çırak/.test(profilNotu), profilNotu.slice(0, 240));
await cek("canli");
await s(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
await bekle(1200);

console.log("Dolap");
await s(() => window.__sofrato.git("dolap"));
await bekle(700);
const giris = page.getByRole("textbox", { name: "Malzeme ekle" });
for (const m of ["nohut", "domates", "soğan", "makarna"]) {
  await giris.fill(m);
  await giris.press("Enter");
  await bekle(150);
}
await bekle(400);
const eslesen = await page.locator(".eslesme .tarif-adi").allTextContents();
const uymayanEslesen = eslesen.filter((b) => uymayanAd.has(b));
kontrol("dolap eşleşmelerinde profile uymayan yok", uymayanEslesen.length === 0, uymayanEslesen.join(", "));
const onceD = (await gunluk()).length;
await page.getByRole("button", { name: "Şef önersin" }).click();
await page.locator(".oneri-karti").first().waitFor({ timeout: 15000 }).catch(() => {});
const dolapSatiri = (await gunluk()).slice(onceD - 1).find((l) => l.includes("dolap-istek")) || "";
const profilParcasi = (dolapSatiri.match(/"profil":\{[^}]*\}/) || [""])[0];
kontrol("dolap isteğinde profil var", /vegan/.test(profilParcasi) && /gluten/.test(profilParcasi) && /Çırak/.test(profilParcasi), dolapSatiri.slice(0, 260));
await goster(".sef-alani", 90);
await cek("dolap");

kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.slice(0, 3).join(" | "));
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti${kalan.length ? "; kalan: " + kalan.join("; ") : ""}`);
await tarayici.close();
process.exit(kalan.length ? 1 : 0);
