// Sofrato favorileri: tarifte "Favorilere ekle", Mutfak'ta Favorilerim rafı, Keşfet süzgeci, haftalık menüde
// favoriler önce, yeniden açılışta kalıcılık. Önce: sofrato/deneme/baslat.sh.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/favori.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/favori`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";

const katalog = JSON.parse(readFileSync(new URL("../web/tarifler.json", import.meta.url), "utf8"));
const baslik = (id) => katalog.tarifler.find((p) => p.id === id).baslik;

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
  [simdi, "favori-deneme-" + simdi.toString(36) + "-abcdef"],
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
const s = (kod, arg) => page.evaluate(kod, arg);
const menu = page.locator("nav.alt-menu");
const sekme = (ad) => menu.getByRole("button", { name: new RegExp("^" + ad) });
// Tarif sayfasında alt menü yok (geri düğmesi var); oradan sekmeye uygulamanın kendi gezinmesiyle dönülür.
async function sekmeyeGec(ad, ekran) {
  if (await menu.count()) await sekme(ad).click();
  else await s((e) => window.__sofrato.git(e, null), ekran);
  await bekle(600);
}
const kayitliFavoriler = () => s(() => JSON.parse(localStorage.getItem("sofrato")).favoriler ?? []);
const tarifAc = async (id) => {
  await s((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), id);
  await page.locator(".hizli").first().waitFor();
  await bekle(400);
};
const favoriDugme = () => page.locator(".hizli .hap.favori");
const rafKartlari = () => page.locator("section.favoriler .serit .kart-isim").allTextContents();

await page.goto(ADRES);
await page.locator(".serit .kart").first().waitFor();
await bekle(700);
kontrol("başta Favorilerim rafı yok", (await page.locator("section.favoriler").count()) === 0);

console.log("Tarif sayfası");
await tarifAc("menemen");
kontrol("tarifte Favorilere ekle düğmesi", (await favoriDugme().count()) === 1 && /Favorilere ekle/.test(await favoriDugme().textContent()));
kontrol("düğme basılmamış başlar", (await favoriDugme().getAttribute("aria-pressed")) === "false");
await favoriDugme().click();
await bekle(400);
kontrol("dokununca Favorilerde olur", (await favoriDugme().getAttribute("aria-pressed")) === "true" && /Favorilerde/.test(await favoriDugme().textContent()));
kontrol("bildirim çıkar", /Favorilerine eklendi/.test(await page.locator("body").textContent()));
kontrol("telefona yazıldı", JSON.stringify(await kayitliFavoriler()) === '["menemen"]', JSON.stringify(await kayitliFavoriler()));
await cek("tarif-favoride");
for (const id of ["sutlac", "carbonara"]) {
  await tarifAc(id);
  await favoriDugme().click();
  await bekle(250);
}
kontrol("en son eklenen başta", JSON.stringify(await kayitliFavoriler()) === '["carbonara","sutlac","menemen"]', JSON.stringify(await kayitliFavoriler()));

console.log("Serbest pişirme");
await s(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("serbest")));
await bekle(500);
kontrol("serbest pişirmede favori düğmesi yok", (await favoriDugme().count()) === 0);

console.log("Mutfak rafı");
await sekmeyeGec("Mutfak", "mutfak");
const raf = page.locator("section.favoriler");
kontrol("Favorilerim rafı çıktı", (await raf.count()) === 1);
const kartlar = await rafKartlari();
kontrol("rafta üç tarif, sırasıyla", JSON.stringify(kartlar) === JSON.stringify(["carbonara", "sutlac", "menemen"].map(baslik)), JSON.stringify(kartlar));
await raf.scrollIntoViewIfNeeded();
await s(() => { const k = document.querySelector(".ekran"); const r = document.querySelector("section.favoriler"); if (k && r) k.scrollTo(0, Math.max(0, k.scrollTop + r.getBoundingClientRect().top - 160)); });
await cek("mutfak-favoriler");

console.log("Keşfet süzgeci");
await raf.getByRole("button", { name: "Tümü" }).click();
await bekle(600);
const cip = page.locator(".suzgec.favori");
kontrol("Tümü Keşfet'i favori süzgeciyle açar", (await s(() => window.__sofrato.ui.ekran)) === "kesfet" && (await cip.getAttribute("class")).includes("etkin"));
const gorunen = await s(() => [...document.querySelectorAll(".ekran")].at(-1).innerText);
kontrol("üç favorinin adı da görünür", ["carbonara", "sutlac", "menemen"].every((id) => gorunen.includes(baslik(id))));
kontrol("başka tarif görünmez", !gorunen.includes(baslik("tiramisu-bardak")));
await cek("kesfet-favoriler");
await cip.click();
await bekle(500);
const gorunen2 = await s(() => [...document.querySelectorAll(".ekran")].at(-1).innerText);
kontrol("süzgeç kalkınca bütün tarifler döner", gorunen2.includes(baslik("tiramisu-bardak")) && !(await cip.getAttribute("class")).includes("etkin"));
kontrol("favori çipi favori varken görünür kalır", (await cip.count()) === 1);

console.log("Favoriden çıkarma");
await tarifAc("menemen");
await favoriDugme().click();
await bekle(300);
kontrol("çıkarınca Favorilere ekle'ye döner", (await favoriDugme().getAttribute("aria-pressed")) === "false" && /Favorilerden çıkarıldı/.test(await page.locator("body").textContent()));
kontrol("telefondan da silindi", JSON.stringify(await kayitliFavoriler()) === '["carbonara","sutlac"]');

console.log("Haftalık menü");
await sekmeyeGec("Plan", "plan");
await page.locator("button.ekle").first().click();
await bekle(600);
const basliklar = await page.locator("h3.baslik").allTextContents();
kontrol("seçicide ilk bölüm Favorilerin", basliklar[0]?.trim() === "Favorilerin", JSON.stringify(basliklar));
const bolumler = await s(() => {
  const out = {};
  let ad = null;
  for (const e of document.querySelectorAll("h3.baslik, h3.baslik + ul")) {
    if (e.tagName === "H3") ad = e.textContent.trim();
    else out[ad] = [...e.querySelectorAll("li")].map((l) => l.innerText.split("\n")[0]);
  }
  return out;
});
const fav = bolumler["Favorilerin"] || [];
kontrol("favoriler sırasıyla", JSON.stringify(fav) === JSON.stringify(["carbonara", "sutlac"].map(baslik)), JSON.stringify(fav));
const digerleri = Object.entries(bolumler).filter(([ad]) => ad !== "Favorilerin").flatMap(([, l]) => l);
kontrol("bir tarif tek bölümde", !digerleri.includes(baslik("carbonara")), JSON.stringify(bolumler));
await cek("menu-secici-favoriler");
await page.keyboard.press("Escape");
await s(() => window.__sofrato.geri());
await bekle(400);

console.log("Yeniden açılış");
await page.reload();
await page.locator(".serit .kart").first().waitFor();
await bekle(800);
kontrol("favoriler yeniden açılışta duruyor", JSON.stringify(await rafKartlari()) === JSON.stringify(["carbonara", "sutlac"].map(baslik)), JSON.stringify(await rafKartlari()));

console.log("Boş durum");
for (const id of ["carbonara", "sutlac"]) {
  await tarifAc(id);
  await favoriDugme().click();
  await bekle(250);
}
await s(() => { Object.assign(window.__sofrato.kesfet, { favori: true }); window.__sofrato.git("kesfet", null); });
await bekle(600);
const bos = await s(() => [...document.querySelectorAll(".ekran")].at(-1).innerText);
kontrol("favori yokken süzgeç boş durumu anlatır", bos.includes("Henüz favorin yok.") && bos.includes("Favorilere ekle"));
await cek("kesfet-bos-favori");
await sekmeyeGec("Mutfak", "mutfak");
kontrol("favori kalmayınca raf kaybolur", (await page.locator("section.favoriler").count()) === 0);

kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
console.log(`\n${gecen}/${gecen + kalan.length} geçti`);
if (kalan.length) console.log("KALAN:\n- " + kalan.join("\n- "));
await tarayici.close();
process.exit(kalan.length ? 1 : 0);
