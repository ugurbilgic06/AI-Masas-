// Sofrato tasarım turu 4: pişirme öncesi hazırlık ekranı, şef seçimi ve gece modu.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/hazirlik.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/hazirlik`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";

const katalog = JSON.parse(readFileSync(new URL("../web/tarifler.json", import.meta.url), "utf8"));
const menemen = katalog.tarifler.find((p) => p.id === "menemen");
const toplam = menemen.malzemeler.length + (menemen.ekipman || []).length;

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
    if (!localStorage.getItem("sofrato"))
      localStorage.setItem(
        "sofrato",
        JSON.stringify({
          cihaz: c,
          // Mercimek çorbası yarım: devam edince hazırlık ekranı açılmaz.
          ilerleme: { "mercimek-corbasi": { adim: 2, tamam: [0, 1], son: t - 3600e3 } },
          ayar: {},
          onay: { t, surum: 2, yazi: 1 },
        }),
      );
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  },
  [simdi, "hazirlik-deneme-" + simdi.toString(36) + "-abcdef"],
);
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));
const baglantilar = [];
page.on("websocket", (ws) => baglantilar.push(ws.url()));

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
const ekran = () => s(() => window.__sofrato.ui.ekran);
const tarifeGit = (id) => s((id) => { const x = window.__sofrato; x.git("tarif", x.tarifBul(id)); }, id);
const durumYazisi = () => page.locator(".durum-yazi").innerText();
const sefGorunuyor = async (ad) =>
  (await page.locator(".sef-karti .okuyucu").textContent()).trim() === "Seninle pişirecek" &&
  (await page.locator(".sef-karti .kimlik b:visible").innerText()).trim() === ad;

await page.goto(ADRES);
await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
await bekle(800);

console.log("Yeni pişirme: önce hazırlık");
await tarifeGit("menemen");
await bekle(500);
await page.locator("#adim-baslik").click();
kontrol("dokunmadan her adım okunur", (await page.locator(".adim-listesi .adim-anlatim:visible").count()) === menemen.adimlar.length);
await page.locator(".tarif .dugme.pisir").click();
await bekle(400);
kontrol("hazırlık ekranı açılır", (await ekran()) === "hazirlik");
kontrol("canlı şef başlamaz", (await s(() => !!window.__sofrato.ders.etkin)) === false);
kontrol("başlıkta tarif adı", (await page.locator(".giris h1").innerText()) === menemen.baslik);
kontrol("varsayılan şef Ada", await sefGorunuyor("Ada"));
kontrol("bütün malzemeler listede", (await page.getByRole("checkbox").count()) === toplam, String(await page.getByRole("checkbox").count()));
kontrol("sayaç 0 ile başlar", (await durumYazisi()).includes(`0/${toplam}`), await durumYazisi());
await cek("hazirlik-bos");

const ilk = page.locator(".liste .isaret").first();
await ilk.click();
await page.locator(".liste .isaret").nth(2).click();
await bekle(200);
kontrol("işaretlenen malzeme seçili görünür", (await ilk.getAttribute("aria-checked")) === "true");
kontrol("sayaç ilerler", (await durumYazisi()).includes(`2/${toplam}`), await durumYazisi());
await ilk.click();
await bekle(150);
kontrol("ikinci dokunuş işareti kaldırır", (await ilk.getAttribute("aria-checked")) === "false" && (await durumYazisi()).includes(`1/${toplam}`));
await ilk.click();
const ekipmanSayisi = (menemen.ekipman || []).length;
if (ekipmanSayisi) {
  await page.locator(".ekipmanlar button").first().click();
  await bekle(150);
  kontrol("ekipman da işaretlenir", (await page.locator(".ekipmanlar button").first().getAttribute("aria-checked")) === "true");
}
await cek("hazirlik-yarim");

console.log("Şef seçimi");
await page.locator(".sef-karti").getByRole("button", { name: "Değiştir" }).click();
await bekle(500);
kontrol("şef seçme paneli açılır", (await s(() => window.__sofrato.ui.panel)) === "sefSec");
await cek("sef-sec");
const dinle = page.getByRole("button", { name: /Selim: sesini dinle/ });
kontrol("her şefte ses örneği düğmesi", (await page.getByRole("button", { name: /sesini dinle/ }).count()) === 3);
await dinle.click();
await bekle(1800); // örnek 7-8 sn sürer: 1,8 sn sonra hâlâ çalıyorsa ses gerçekten açılmıştır (hata hemen sıfırlar)
const calma = await s(() => [...document.querySelectorAll(".dinle")].map((b) => b.getAttribute("aria-pressed")));
kontrol("dinle: yalnız Selim çalıyor", calma.join(",") === "false,true,false", calma.join(","));
await cek("sef-sec-dinle");
await page.getByRole("button", { name: /Selim: sesi durdur/ }).click();
await bekle(200);
kontrol("ikinci dokunuş sesi durdurur", (await page.locator('.dinle[aria-pressed="true"]').count()) === 0);
await page.getByRole("button", { name: /Ada: sesini dinle/ }).click();
await page.waitForFunction(() => !document.querySelector('.dinle[aria-pressed="true"]'), null, { timeout: 15000 }).catch(() => {});
kontrol("ses örneği bitince düğme eski hâline döner", (await page.locator('.dinle[aria-pressed="true"]').count()) === 0);
kontrol("dinlemek seçimi değiştirmez", (await s(() => JSON.parse(localStorage.getItem("sofrato")).ayar.sef ?? "ada")) === "ada");
await page.getByRole("radio", { name: /Selim/ }).click();
await bekle(200);
await page.getByRole("button", { name: "Tamam" }).click();
await bekle(400);
kontrol("seçilen şef kartta görünür", await sefGorunuyor("Selim"));
kontrol("seçim kayda yazılır", (await s(() => JSON.parse(localStorage.getItem("sofrato")).ayar.sef)) === "selim");
kontrol("işaretler panelden sonra durur", (await durumYazisi()).includes(`${ekipmanSayisi ? 3 : 2}/${toplam}`), await durumYazisi());

console.log("Geri ve yeniden giriş");
await s(() => window.__sofrato.geri());
await bekle(400);
kontrol("geri tarif ekranına döner", (await ekran()) === "tarif");
await page.locator(".tarif .dugme.pisir").click();
await bekle(400);
kontrol("işaretler korunur", (await ekran()) === "hazirlik" && (await durumYazisi()).includes(`${ekipmanSayisi ? 3 : 2}/${toplam}`));

await page.getByRole("button", { name: "Hepsi hazır" }).click();
await bekle(300);
kontrol("hepsi hazır: hepsi işaretli", (await page.locator('[role="checkbox"][aria-checked="true"]').count()) === toplam);
kontrol("hepsi hazır yazısı", /Her şey tezgâhta/.test(await durumYazisi()));
kontrol("alt not şefi anar", /Selim seni bekliyor/.test(await page.locator(".eylemler .not").innerText()));
await cek("hazirlik-tamam");

console.log("Pişirmeye başla");
await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
await page.getByRole("button", { name: /Şefi çağır/ }).first().waitFor({ timeout: 10000 });
kontrol("canlı şef ekranı açılır", (await ekran()) === "ders" && (await s(() => !!window.__sofrato.ders.etkin)));
await bekle(1200);
await cek("canli-oncesi-selim");
await page.getByRole("button", { name: /Şefi çağır/ }).first().click();
await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 15000 }).catch(() => {});
await bekle(1200);
const sefli = baglantilar.find((u) => u.includes("/api/canli"));
kontrol("bağlantı seçilen şefle açılır", !!sefli && new URL(sefli).searchParams.get("sef") === "selim", sefli || "bağlantı yok");
kontrol("canlı ekranda şefin adı", /Selim/.test(await s(() => document.body.innerText)));
await cek("canli-selim");
await s(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
await bekle(1200);

console.log("Yarım kalan pişirme ve serbest pişirme");
await tarifeGit("mercimek-corbasi");
await bekle(500);
await page.getByRole("button", { name: /adımdan devam et/ }).click();
await bekle(600);
kontrol("yarım tarif doğrudan canlı şefe geçer", (await ekran()) === "ders");
await s(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
await bekle(1200);
await s(() => { const x = window.__sofrato; x.git("tarif", x.tarifBul("serbest")); });
await bekle(500);
if ((await s(() => window.__sofrato.ui.tarif?.id)) === "serbest") {
  await page.locator(".tarif .dugme.pisir").click();
  await bekle(600);
  kontrol("serbest pişirmede hazırlık yok", (await ekran()) === "ders");
  await s(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
  await bekle(1200);
}

console.log("Gece modu");
await s(() => { window.__sofrato.kayit.ayar.gorunum = "koyu"; });
await bekle(300);
kontrol("koyu görünüm kökte", (await s(() => document.documentElement.dataset.gorunum)) === "koyu");
const zemin = await s(() => getComputedStyle(document.querySelector(".ekran")).backgroundColor);
kontrol("koyu zemin", zemin === "rgb(33, 24, 21)", zemin);
await tarifeGit("karniyarik");
await bekle(500);
await page.locator(".tarif .dugme.pisir").click();
await bekle(500);
await page.locator(".liste .isaret").nth(1).click();
await bekle(200);
await cek("hazirlik-gece");
await s(() => { window.__sofrato.kayit.ayar.gorunum = "acik"; });
await bekle(300);
kontrol("açık görünüme döner", (await s(() => document.documentElement.dataset.gorunum)) === "acik");

kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.slice(0, 3).join(" | "));
console.log(`\n${gecen}/${gecen + kalan.length} geçti`);
if (kalan.length) console.log("KALAN:\n- " + kalan.join("\n- "));
await tarayici.close();
process.exit(kalan.length ? 1 : 0);
