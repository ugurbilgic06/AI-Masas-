// Kaldığı yerden devam ve şefin hafızası (yerel düzen, sahte model ve sahte kamera/mikrofon).
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/devam.mjs [çıktı]
//
// Denenen: şefin sözleri telefonda iz olarak tutulur; şef hatirla ile not alır ve not ekranda görünür;
// arka plana geçince şef hemen bekler ve dönünce kendiliğinden, konuşulanı bilerek gelir; 45 sn'de
// pişirme duraklar, "Kaldığın yerden devam et" tek dokunuşla şefi "tekrar hoş geldin" ile getirir;
// uygulama yeniden açılınca da aynı tarifte şef kaldığı yeri hatırlar; Hesap'ta notlar görünür, silinir,
// hafıza kapatılınca şefe gitmez; "Şefin hafızasını sil" notları ve izleri temizler.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/devam`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";
const TARIF = "menemen";
const NOT = "Acıyı az seviyor.";

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}
const gunluk = async () => (await (await fetch(MODEL + "/gunluk")).text()).split("\n");
let gunlukBas = 0;
const gunlukIsaretle = async () => (gunlukBas = (await gunluk()).length);
const yeniGunluk = async () => (await gunluk()).slice(gunlukBas - 1);

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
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
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: 1 } }));
  },
  [simdi, "devam-deneme-" + simdi.toString(36) + "-abcdef"],
);
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource|WebSocket|ERR_/.test(m.text()) && hatalar.push(m.text()));

let no = 0;
async function cek(ad) {
  await bekle(400);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  await page.screenshot({ path: yol });
  console.log("  çekildi", yol);
}
const s = (kod, arg) => page.evaluate(kod, arg);
const hal = () => s(() => window.__sofrato?.ders?.etkin?.hal ?? null);
const mola = () => s(() => window.__sofrato?.ders?.etkin?.mola ?? null);
const kayitli = () => s(() => JSON.parse(localStorage.getItem("sofrato")));
const canliBekle = (ms = 20000) => page.waitForFunction(() => window.__sofrato?.ders?.etkin?.hal === "canli", null, { timeout: ms });
const gizle = (g) =>
  s((g) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => g });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (g ? "hidden" : "visible") });
    document.dispatchEvent(new Event("visibilitychange"));
  }, g);
async function pisirmeyeGir(id) {
  await s((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), id);
  await page.locator(".tarif .dugme.pisir").click();
  await page.waitForFunction(() => { const x = window.__sofrato; return x?.ui?.ekran === "hazirlik" || !!x?.ders?.etkin; }, null, { timeout: 10000 });
  if ((await s(() => window.__sofrato.ui.ekran)) === "hazirlik") await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
  await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).waitFor();
  await bekle(1200);
}
async function bitir() {
  await page.locator(".kamera-dugmeleri").getByRole("button", { name: "Pişirmeyi bitir" }).click();
  await page.waitForFunction(() => window.__sofrato.ui.ekran === "son", null, { timeout: 10000 });
}

await fetch(`${MODEL}/ayar?bekle=0&hatirla=`);
await page.goto(ADRES);
await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();

// 1) İlk pişirme: iz tutulur, şef not alır
await pisirmeyeGir(TARIF);
kontrol("ilk pişirmede dönüş notu yok, düğme 'Şefi çağır'", (await page.locator(".donus-notu").count()) === 0 && (await page.getByRole("button", { name: /Şefi çağır/ }).count()) === 1);
await gunlukIsaretle();
await page.getByRole("button", { name: /Şefi çağır/ }).click();
await canliBekle();
let g = await yeniGunluk();
const ilkAyar = g.find((l) => l.includes(" session.update "));
kontrol("şefe not alma aracı ve kuralı gitti", !!ilkAyar && /araclar=[^ ]*hatirla/.test(ilkAyar) && g.some((l) => l.includes("hatirla-kurali")), ilkAyar);
kontrol("ilk pişirmede hafıza ve özet yok", !g.some((l) => l.includes("hafiza-notu") || l.includes("ozet-notu") || l.includes("donus-notu")));
try {
  await page.waitForFunction((id) => (window.__sofrato.kayit.ilerleme[id]?.iz?.length ?? 0) >= 2, TARIF, { timeout: 30000 });
  kontrol("şefin sözleri telefonda iz olarak tutuluyor", true);
} catch {
  kontrol("şefin sözleri telefonda iz olarak tutuluyor", false, JSON.stringify(await s((id) => window.__sofrato.kayit.ilerleme[id], TARIF)));
}
await fetch(`${MODEL}/ayar?hatirla=${encodeURIComponent(NOT)}`);
try {
  await page.locator(".hatirlandi").waitFor({ timeout: 40000 });
  const yazi = await page.locator(".hatirlandi").innerText();
  kontrol("şefin notu ekranda görünüyor", yazi.includes("Şef not aldı: " + NOT), yazi);
  await cek("sef-not-aldi");
} catch {
  kontrol("şefin notu ekranda görünüyor", false, "gelmedi");
}
const h1 = await s(() => window.__sofrato.kayit.hafiza ?? []);
kontrol("not hafızaya yazıldı", h1.length === 1 && h1[0].metin === NOT && h1[0].tarif === TARIF, JSON.stringify(h1));

// 2) Kısa arka plan: şef hemen bekler, dönünce kendiliğinden ve konuşulanı bilerek gelir
await gunlukIsaretle();
await gizle(true);
await bekle(500);
kontrol("arka plana geçince şef hemen bekliyor (süre işlemiyor)", (await hal()) === "bekliyor" && (await mola()) === "arka_plan", `${await hal()} / ${await mola()}`);
await bekle(2500);
await gizle(false);
try {
  await canliBekle(15000);
  kontrol("dönünce şef kendiliğinden geri geldi", true);
} catch {
  kontrol("dönünce şef kendiliğinden geri geldi", false, String(await hal()));
}
await bekle(1500);
g = await yeniGunluk();
kontrol("yeni bağlantıya konuşma özeti gitti", g.some((l) => l.includes("ozet-notu")), g.filter((l) => /notu|session.update/.test(l)).join(" || ").slice(0, 400));
kontrol("yeni bağlantıya şefin hafızası gitti", g.some((l) => l.includes("hafiza-notu") && l.includes(NOT.slice(0, 10))));
kontrol("kısa arada 'tekrar hoş geldin' yok", !g.some((l) => l.includes("donus-notu")));

// 3) 45 sn arka plan: pişirme duraklar, tek dokunuşla şef kaldığı yerden döner
await gizle(true);
try {
  await page.getByText("Pişirme duraklatıldı.").waitFor({ timeout: 60000 });
  kontrol("45 sn arka planda kalınca pişirme duraklıyor", true);
} catch {
  kontrol("45 sn arka planda kalınca pişirme duraklıyor", false, String(await s(() => window.__sofrato.ui.ekran)));
}
await gizle(false);
const k1 = await kayitli();
kontrol("iz kayda yazıldı", (k1.ilerleme[TARIF]?.iz?.length ?? 0) >= 2 && !!k1.ilerleme[TARIF]?.izT, JSON.stringify(k1.ilerleme[TARIF]).slice(0, 200));
kontrol("duraklatılan tarif deftere düşmedi", !(k1.defter ?? []).length);
await cek("duraklatildi");
await gunlukIsaretle();
await page.getByRole("button", { name: "Kaldığın yerden devam et" }).click();
try {
  await canliBekle(20000);
  kontrol("tek dokunuşla döndü, masa kontrolü beklenmedi", true);
} catch {
  kontrol("tek dokunuşla döndü, masa kontrolü beklenmedi", false, String(await hal()));
}
await bekle(2000);
g = await yeniGunluk();
kontrol("şefe dönüş notu ve özet gitti", g.some((l) => l.includes("donus-notu")) && g.some((l) => l.includes("ozet-notu")));
// Sahte modelin günlüğü isteğin ilk 90 karakterini yazar: "Kullanıcı … ara verip geri döndü. … tekrar hoş geldin de".
kontrol("şef 'tekrar hoş geldin' ile açtı", g.some((l) => l.includes("response.create") && /ara verip geri döndü/.test(l)), g.filter((l) => l.includes("response.create")).join(" | ").slice(0, 300));
kontrol("dönüşte selamlama ve tanıtma yok", !g.some((l) => l.includes("response.create") && /selamla/.test(l)));
await bitir();

// 4) Uygulama yeniden açılınca aynı tarifte şef kaldığı yeri hatırlar
await page.reload();
await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
await pisirmeyeGir(TARIF);
const donusNotu = page.locator(".donus-notu");
kontrol("hazırlıkta 'kaldığınız yeri hatırlıyor' notu ve devam düğmesi", (await donusNotu.count()) === 1 && (await page.getByRole("button", { name: /Kaldığın yerden devam et/ }).count()) === 1, (await donusNotu.count()) ? await donusNotu.innerText() : "");
await cek("hazirlik-kaldigin-yer");
await gunlukIsaretle();
await page.getByRole("button", { name: /Kaldığın yerden devam et/ }).click();
await canliBekle();
await bekle(1500);
g = await yeniGunluk();
kontrol("yeniden açılışta da özet, dönüş notu ve hafıza gitti", ["ozet-notu", "donus-notu", "hafiza-notu"].every((n) => g.some((l) => l.includes(n))));
await bitir();

// 5) Hesap: notlar görünür, silinir; hafıza kapatılınca şefe gitmez; hepsi silinir
await s(() => window.__sofrato.git("hesap", null));
const bolum = page.locator("[data-bolum=hafiza]");
await bolum.scrollIntoViewIfNeeded();
kontrol("Hesap'ta şefin notu listeleniyor", (await bolum.locator(".notlar .not").count()) === 1 && (await bolum.locator(".notlar").innerText()).includes(NOT));
await cek("hesap-hafiza");
await bolum.getByRole("button", { name: `Notu sil: ${NOT}` }).click();
await bekle(300);
kontrol("not silindi, boş durum yazısı görünüyor", (await bolum.locator(".notlar").count()) === 0 && (await bolum.locator(".bos").count()) === 1 && !(await kayitli()).hafiza);
const anahtar = bolum.getByRole("switch", { name: /Şef beni hatırlasın/ });
await anahtar.click();
await bekle(300);
kontrol("hafıza kapatıldı", (await anahtar.getAttribute("aria-checked")) === "false" && (await kayitli()).ayar.hafiza === false);
await pisirmeyeGir("sutlac");
await gunlukIsaretle();
await page.getByRole("button", { name: /Şefi çağır|Kaldığın yerden devam et/ }).click();
await canliBekle();
await bekle(1200);
g = await yeniGunluk();
const kapaliAyar = g.find((l) => l.includes(" session.update "));
kontrol("hafıza kapalıyken şefe hafıza ve not alma gitmiyor", !!kapaliAyar && !/hatirla/.test(kapaliAyar) && !g.some((l) => l.includes("hafiza-notu") || l.includes("hatirla-kurali")), kapaliAyar);
await bitir();
await s(() => window.__sofrato.git("hesap", null));
await bolum.scrollIntoViewIfNeeded();
await anahtar.click();
await bekle(300);
const sil = bolum.getByRole("button", { name: /Şefin hafızasını sil|Emin misin/ });
kontrol("izler varken 'Şefin hafızasını sil' görünüyor", (await sil.count()) === 1);
await sil.click();
await bekle(200);
await sil.click();
await bekle(400);
const k2 = await kayitli();
const izKaldi = Object.values(k2.ilerleme).some((il) => il.iz?.length || il.izT);
kontrol("hafıza ve bütün izler silindi, defter ve ilerleme duruyor", !k2.hafiza && !izKaldi && !!k2.ilerleme[TARIF] && k2.ayar.hafiza === true, JSON.stringify(k2.ilerleme).slice(0, 200));
kontrol("silinecek bir şey kalmayınca düğme gizlendi", (await bolum.getByRole("button", { name: /Şefin hafızasını sil/ }).count()) === 0);

kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | ").slice(0, 300));
await fetch(`${MODEL}/ayar?bekle=1&hatirla=`);
await tarayici.close();
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti`);
if (kalan.length) console.log("Kalan:\n- " + kalan.join("\n- "));
process.exit(kalan.length ? 1 : 0);
