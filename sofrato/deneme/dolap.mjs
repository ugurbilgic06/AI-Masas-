// Sofrato ana menü, Keşfet ve Dolap: uçtan uca deneme ve ekran görüntüleri (2x, 390x844).
// Önce: sofrato/deneme/baslat.sh (sahte model Dolap önerisini ve tarifini döndürür).
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/dolap.mjs <çıktı klasörü>
// Seçiciler sınıf adları ve window.__sofrato kancasıdır; görünen yazılardan yalnız düğme adları kullanılır.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/dolap`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";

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
const cihaz = "dolap-deneme-" + simdi.toString(36) + "-abcdef";
await ctx.addInitScript(
  ([t, c]) => {
    if (!localStorage.getItem("sofrato"))
      localStorage.setItem(
        "sofrato",
        JSON.stringify({
          cihaz: c,
          ilerleme: { "mercimek-corbasi": { adim: 4, tamam: [0, 1, 2, 3], son: t - 2 * 3600e3 } },
          son_tarif: "mercimek-corbasi",
          ayar: {},
          onay: { t, surum: 2, yazi: t },
        }),
      );
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  },
  [simdi, cihaz],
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
const katalog = JSON.parse(readFileSync(new URL("../web/tarifler.json", import.meta.url), "utf8"));
const tatliSayisi = katalog.tarifler.filter((p) => p.raf === "tatli" || (p.raflar || []).includes("tatli")).length;
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}
const s = (kod, arg) => page.evaluate(kod, arg);
const ekran = () => s(() => window.__sofrato.ui.ekran);
const menu = page.locator("nav.alt-menu");
const sekme = (ad) => menu.getByRole("button", { name: new RegExp("^" + ad) });
/** .ekran'ı öğe görünene kadar kaydırır (üstte sabit başlık payı bırakır). */
const goster = (secici, pay = 110) =>
  s(
    ([q, p]) => {
      const e = document.querySelector(q);
      const k = document.querySelector(".ekran");
      if (e && k) k.scrollTo(0, Math.max(0, k.scrollTop + e.getBoundingClientRect().top - p));
    },
    [secici, pay],
  );
/** Fare tekerleği .ekran'ı kaydırıyor mu. */
async function kayiyor() {
  await s(() => document.querySelector(".ekran")?.scrollTo(0, 0));
  await page.mouse.move(195, 500);
  await page.mouse.wheel(0, 600);
  await bekle(500);
  return s(() => document.querySelector(".ekran")?.scrollTop ?? 0);
}
const gunluk = async () => (await fetch(MODEL + "/gunluk")).text();

await page.goto(ADRES);
await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
await bekle(900);

console.log("Ana menü ve ana sayfa");
kontrol("ana menüde 5 sekme", (await menu.getByRole("button").count()) === 5);
const sekmeler = await menu.locator(".sekme-adi").allTextContents();
kontrol("Mutfak ortada, sekmeler sırayla", sekmeler.join("|") === "Keşfet|Plan|Mutfak|Dolap|Hesap", sekmeler.join(", "));
const portre = await page.locator(".sef-sahnesi .sef-secici .yuz.kemer img").getAttribute("src");
kontrol("Mutfak sekmesi etkin", (await sekme("Mutfak").getAttribute("aria-current")) === "page");
await cek("mutfak");
kontrol("ana sayfa kayıyor", (await kayiyor()) > 100);
await goster(".kategori-izgara", 160);
await bekle(300);
await cek("mutfak-kategoriler");
const kutular = await page.locator(".kategori-izgara .kategori").count();
kontrol("ana sayfada kategori kutuları", kutular >= 4, `${kutular} kutu`);

console.log("Keşfet");
await page.locator(".kategori-izgara .kategori").filter({ hasText: "Tatlı" }).first().click();
await bekle(600);
kontrol("kategori kutusu Keşfet'i o rafla açar", (await ekran()) === "kesfet" && (await s(() => window.__sofrato.kesfet.raf)) === "tatli");
kontrol("Keşfet sekmesi etkin", (await sekme("Keşfet").getAttribute("aria-current")) === "page");
kontrol("Mutfak sekmesinde seçilen şef", !!portre && (await sekme("Mutfak").locator(".yuz.kemer img").getAttribute("src")) === portre);
const tatlilar = await page.locator(".tarif-satiri").count();
kontrol(`Tatlı rafında ${tatliSayisi} tarif`, tatlilar === tatliSayisi, `${tatlilar}`);
await cek("kesfet-raf");
await page.locator(".suzgecler .suzgec.etkin").first().click();
await bekle(500);
kontrol("raf seçimi kaldırılınca kategoriler görünür", (await page.locator(".kategoriler .kategori").count()) >= 10);
await cek("kesfet");
await goster(".kategori.bos", 380);
await bekle(300);
await cek("kesfet-alt");
kontrol("Keşfet kayıyor", (await kayiyor()) > 100);
await s(() => document.querySelector(".ekran")?.scrollTo(0, 0));
await page.getByRole("searchbox").fill("domates");
await bekle(500);
const domates = await page.locator(".tarif-satiri .tarif-adi").allTextContents();
kontrol("'domates' araması Menemen'i bulur", domates.includes("Menemen"), domates.join(", "));
await page.getByRole("button", { name: "20 dk ve altı" }).click();
await bekle(400);
await cek("kesfet-arama");
await page.getByRole("searchbox").fill("çikolatalı sufle");
await bekle(400);
kontrol("sonuç yoksa boş ekran", (await page.locator(".bos-sonuc").count()) === 1);
const bos = page.locator(".bos-sonuc");
kontrol("boş sonuçta ilk düğme şefe yazdırır", (await bos.getByRole("button").first().innerText()).includes("tarifini şefe yazdır"));
await bos.getByRole("button", { name: "Süzgeçleri temizle" }).click();
await bekle(400);
kontrol("temizle seçimi sıfırlar", (await s(() => window.__sofrato.kesfet.sorgu)) === "" && (await s(() => window.__sofrato.kesfet.sure)) === null);

console.log("Dolap");
await sekme("Dolap").click();
await bekle(600);
kontrol("Dolap sekmesi açılır", (await ekran()) === "dolap");
await cek("dolap-bos");
const giris = page.getByRole("textbox", { name: "Malzeme ekle" });
for (const m of ["Yumurtalar", "domates", "sivri biber"]) {
  await giris.fill(m);
  await giris.press("Enter");
  await bekle(150);
}
await page.locator(".gruplar .grup").filter({ hasText: "Süt ve yumurta" }).click();
await bekle(200);
await page.locator(".hizli-cipler .cip").filter({ hasText: /^\s*tereyağı\s*$/ }).first().click();
await bekle(300);
const elde = await s(() => [...(window.__sofrato.kayit.dolap?.malzemeler ?? [])]);
kontrol("4 malzeme eklendi (yazım düzeltilir)", elde.length === 4 && elde.includes("yumurta"), elde.join(", "));
await giris.fill("domatesler");
await giris.press("Enter");
await bekle(200);
kontrol("aynı malzeme ikinci kez eklenmez", (await s(() => window.__sofrato.kayit.dolap.malzemeler.length)) === 4);
kontrol("menüde malzeme sayacı", (await menu.locator(".sayac").textContent())?.trim() === "4");
await s(() => document.querySelector(".ekran")?.scrollTo(0, 0));
await cek("dolap-malzemeler");
const eslesen = await page.locator(".eslesme .tarif-adi").allTextContents();
kontrol("Menemen eşleşir", eslesen.includes("Menemen"), eslesen.join(", "));
const menemenTam = await page.locator(".eslesme").filter({ hasText: "Menemen" }).locator(".durum.tamam").count();
kontrol("Menemen için hepsi var", menemenTam === 1);
await goster(".eslesmeler");
await bekle(300);
await cek("dolap-eslesme");
kontrol("Dolap kayıyor", (await kayiyor()) > 100);

const once = (await gunluk()).split("\n").length;
await page.getByRole("button", { name: "Şef önersin" }).click();
await page.locator(".oneri-karti").first().waitFor({ timeout: 15000 });
await bekle(400);
const oneriSayisi = await page.locator(".oneri-karti").count();
kontrol("şef 4 yemek önerir", oneriSayisi === 4, `${oneriSayisi}`);
kontrol("öneri isteği modele gitti", (await gunluk()).split("\n").slice(once - 1).some((l) => l.includes("dolap-istek")));
await goster(".sef-alani", 90);
await bekle(300);
await cek("dolap-sef");
await goster(".oneri-listesi", 90);
await bekle(300);
await cek("dolap-oneriler");

await page.locator(".oneri-karti .pisir").first().click();
await s(() => new Promise((c) => { const t = setInterval(() => { if (window.__sofrato.ui.ekran === "tarif") { clearInterval(t); c(); } }, 100); setTimeout(c, 15000); }));
await bekle(700);
const dolapTarifi = await s(() => ({ id: window.__sofrato.ui.tarif?.id, dolap: window.__sofrato.ui.tarif?.dolap, adim: window.__sofrato.ui.tarif?.adimlar?.length }));
kontrol("öneri tarife çevrilip açılır", dolapTarifi.dolap === true && /^desen-/.test(dolapTarifi.id || "") && dolapTarifi.adim >= 3, JSON.stringify(dolapTarifi));
kontrol("tarif ekranında alt menü yok", (await menu.count()) === 0);
await cek("dolap-tarif");

await page.locator(".tarif .dugme.pisir").click();
await hazirliktanGec(page);
await page.getByRole("button", { name: /Şefi çağır/ }).first().waitFor();
await bekle(600);
const once2 = (await gunluk()).split("\n").length;
await page.getByRole("button", { name: /Şefi çağır/ }).first().click();
await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 15000 }).catch(() => {});
await bekle(1500);
kontrol("dolap tarifiyle canlı şef açılır", (await s(() => window.__sofrato.ders.etkin?.hal)) === "canli");
const yeni = (await gunluk()).split("\n").slice(once2 - 1);
kontrol("şefe dolap notu gider", yeni.some((l) => l.includes("dolap-notu")), yeni.filter((l) => /tarif|not/.test(l)).join(" / ").slice(0, 200));
await cek("dolap-canli");
await s(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
await bekle(1200);

await s(() => window.__sofrato.git("dolap", null));
await bekle(600);
kontrol("öneri kartı artık 'Tarifi aç' der", (await page.locator(".oneri-karti .pisir").first().textContent())?.includes("Tarifi aç"));
await page.locator(".oneri-karti .pisir").first().click();
await bekle(500);
kontrol("hazır tarif yeniden istenmeden açılır", (await ekran()) === "tarif" && (await s(() => window.__sofrato.ui.tarif?.id)) === dolapTarifi.id);
await s(() => window.__sofrato.git("dolap", null));
await bekle(500);
await goster(".kayitlar");
await bekle(300);
await cek("dolap-kayitlar");
const sil = page.locator(".kayit-satiri .sil").first();
await sil.click();
await bekle(200);
kontrol("ilk dokunuşta silmez, onay ister", (await page.locator(".kayit-satiri").count()) === 1 && (await sil.textContent())?.includes("Sil?"));
await sil.click();
await bekle(500);
kontrol("ikinci dokunuşta siler", (await page.locator(".kayit-satiri").count()) === 0);

console.log("Hesap");
await sekme("Hesap").click();
await bekle(600);
kontrol("Hesap sekmesi açılır", (await ekran()) === "hesap");
await page.locator(".bildirim").waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
await cek("hesap");
kontrol("Hesap kayıyor", (await kayiyor()) > 50);

console.log("Sekmeye ikinci dokunuş başa kaydırır");
await sekme("Mutfak").click();
await bekle(500);
await s(() => document.querySelector(".ekran")?.scrollTo(0, 600));
await bekle(200);
await sekme("Mutfak").click();
await bekle(900);
kontrol("Mutfak başa kayar", (await s(() => document.querySelector(".ekran")?.scrollTop ?? -1)) < 10);

kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.slice(0, 3).join(" | "));
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti`);
if (kalan.length) console.log("Kalan:\n- " + kalan.join("\n- "));
await tarayici.close();
process.exit(kalan.length ? 1 : 0);
