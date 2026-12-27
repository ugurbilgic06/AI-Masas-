// Sofrato Şefe sor: ana sayfadaki şef kartından sesli sohbet, şefin önerileri ekranda, tarifi açma, yeni tarif yazdırma,
// öneriye dokunma, Bitir. Sahte model konuşmaya önce tarifleri_goster, sonra tarifi_ac (ya da /ayar?sor=yeni ile
// yeni_tarif) ile yanıt verir. Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/sor.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/sor`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";
const SUNUCU = "http://127.0.0.1:8787";

const katalog = JSON.parse(readFileSync(new URL("../web/tarifler.json", import.meta.url), "utf8"));
const baslik = (id) => katalog.tarifler.find((p) => p.id === id).baslik;
const gunluk = async () => (await (await fetch(MODEL + "/gunluk")).text()).split("\n");
let gunlukBas = 0;
const gunlukIsaretle = async () => (gunlukBas = (await gunluk()).length);
const yeniGunluk = async () => (await gunluk()).slice(Math.max(0, gunlukBas - 1));
const ayarla = (q) => fetch(`${MODEL}/ayar?${q}`);

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});
const ctx = await tarayici.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
  permissions: ["microphone"],
});
const simdi = Date.now();
await ctx.addInitScript(
  ([t, c]) => {
    if (!localStorage.getItem("sofrato"))
      localStorage.setItem(
        "sofrato",
        JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: t }, dolap: { malzemeler: ["yumurta", "domates", "sivri biber"], temel: true }, profil: { diyet: "vejetaryen", kacin: [] } }),
      );
  },
  [simdi, "sor-deneme-" + simdi.toString(36) + "-abcdef"],
);
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource|WebSocket|ERR_/.test(m.text()) && hatalar.push(m.text()));
let no = 0;
async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(300);
  const yol = `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`;
  await page.screenshot({ path: yol });
  console.log("çekildi", yol);
}
const durum = () => page.evaluate(() => {
  const s = window.__sofrato.sohbet;
  return { etkin: !!s.etkin, hal: s.etkin?.hal ?? null, alt: s.etkin?.alt ?? null, oneriler: s.etkin ? [...s.etkin.oneriler] : [...s.oneriler], yaziyor: s.yaziyor, son: s.son, ekran: window.__sofrato.ui.ekran, tarif: window.__sofrato.ui.tarif?.id ?? null };
});
const bekleDurum = async (kosul, ms = 30000, ad = "") => {
  const son = Date.now() + ms;
  let d;
  while (Date.now() < son) {
    d = await durum();
    if (kosul(d)) return d;
    await bekle(250);
  }
  console.log("    zaman aşımı", ad, JSON.stringify(d));
  return d;
};
const sefeSor = page.locator(".sef-sahnesi").getByRole("button", { name: "Şefe sor", exact: true });

await page.goto(ADRES);
await page.getByRole("button", { name: "Yemek ara", exact: true }).waitFor();
await bekle(600);

console.log("Ana sayfa");
kontrol("şef kartında Şefe sor düğmesi", (await sefeSor.count()) === 1);
kontrol("kendi yemeğini pişirme yolu duruyor", (await page.getByRole("button", { name: /Kendi yemeğimi pişireceğim/ }).count()) === 1);
await cek("ana-sayfa-sef");

console.log("Sohbet ve öneriler");
await ayarla("sor=ac");
await gunlukIsaretle();
await sefeSor.click();
let d = await bekleDurum((x) => x.ekran === "sor" && x.hal === "canli", 15000, "canli");
kontrol("Şefe sor ekranı açıldı, şef bağlandı", d.ekran === "sor" && d.hal === "canli", JSON.stringify(d));
await cek("sor-baglandi");
d = await bekleDurum((x) => x.oneriler.length > 0, 30000, "oneriler");
kontrol("şefin önerileri geldi (geçersiz kimlik ayıklandı)", JSON.stringify(d.oneriler) === JSON.stringify(["menemen", "mercimek-corbasi", "sutlac"]), JSON.stringify(d.oneriler));
await bekle(700);
for (const id of ["menemen", "mercimek-corbasi", "sutlac"]) kontrol(`öneri kartı: ${baslik(id)}`, (await page.locator(".sor .oneriler").getByRole("button", { name: new RegExp(baslik(id)) }).count()) >= 1);
await cek("sor-oneriler");
let g = (await yeniGunluk()).join("\n");
const sorNotu = g.split("\n").find((l) => l.includes("sor-notu")) || "";
const tarifSayisi = katalog.tarifler.filter((p) => p.id !== "serbest").length;
kontrol(`şefe katalog gitti (${tarifSayisi} tarif)`, sorNotu.includes(`katalog=${tarifSayisi} `), sorNotu);
kontrol("şefe dolap gitti", /dolap="yumurta, domates, sivri biber"/.test(sorNotu), sorNotu);
kontrol("şefe saat ve profil gitti", /saat=\d+/.test(sorNotu) && /profil=true/.test(sorNotu), sorNotu);
kontrol("Şefe sor araçları", /araclar=tarifleri_goster,tarifi_ac,yeni_tarif,hatirla/.test(g), (g.match(/araclar=[^ ]*/) || [""])[0]);
kontrol("kamera karesi gitmedi", !/ kare \d/.test(g));

console.log("Tarifi açma");
d = await bekleDurum((x) => x.ekran === "tarif", 30000, "tarif");
kontrol("şef menemeni açtı", d.ekran === "tarif" && d.tarif === "menemen" && !d.etkin, JSON.stringify(d));
await bekle(800);
g = (await yeniGunluk()).join("\n");
kontrol("bağlantı kapandı", /kapandi/.test(g));
kontrol("açma aracına çıktı döndü", /arac_cikti[^\n]*açılıyor/.test(g), (g.match(/arac_cikti[^\n]*/g) || []).join(" | "));
await cek("sor-tarif-acildi");

console.log("Öneriye dokunma");
await page.evaluate(() => window.__sofrato.git("mutfak", null));
await bekle(600);
await gunlukIsaretle();
await sefeSor.click();
d = await bekleDurum((x) => x.oneriler.length > 0, 30000, "oneriler-2");
await bekle(500);
await page.locator(".sor .oneriler").getByRole("button", { name: new RegExp(baslik("sutlac")) }).first().click();
d = await bekleDurum((x) => x.ekran === "tarif", 8000, "dokunma");
kontrol("dokunulan öneri açıldı, sohbet bitti", d.ekran === "tarif" && d.tarif === "sutlac" && !d.etkin, JSON.stringify(d));

console.log("Yeni tarif");
await ayarla("sor=yeni");
await page.evaluate(() => window.__sofrato.git("mutfak", null));
await bekle(600);
await gunlukIsaretle();
await sefeSor.click();
d = await bekleDurum((x) => x.yaziyor !== null || x.ekran === "tarif", 45000, "yaziyor");
kontrol("şef yeni tarifi yazıyor", d.yaziyor === "Fırında somon" || d.ekran === "tarif", JSON.stringify(d));
if (d.yaziyor) await cek("sor-yaziyor");
d = await bekleDurum((x) => x.ekran === "tarif", 20000, "yeni-tarif");
const yeni = await page.evaluate(() => window.__sofrato.ui.tarif);
kontrol("yazılan tarif açıldı", d.ekran === "tarif" && !!yeni?.dolap && /^desen-/.test(yeni?.id || ""), JSON.stringify({ id: yeni?.id, baslik: yeni?.baslik }));
g = (await yeniGunluk()).join("\n");
kontrol("tarif şefe sor kaynağıyla istendi", /dolap-istek[^\n]*"kaynak":"sohbet"/.test(g) && /dolap-istek[^\n]*Fırında somon/.test(g), (g.match(/dolap-istek[^\n]*/) || [""])[0].slice(0, 200));
await cek("sor-yeni-tarif");

console.log("Yazarken kapat");
// Tarif isteği 3 sn gecikir; kullanıcı bu arada kapatırsa tarif açılmaz, Dolap'taki şef tarifleri arasında kalır.
const sayDolap = () => page.evaluate(() => window.__sofrato.kayit.desenler?.filter((p) => p.dolap).length ?? 0);
const dolapOnce = await sayDolap();
await page.route("**/api/dolap/tarif", async (r) => { await bekle(3000); await r.continue(); });
await page.evaluate(() => window.__sofrato.git("mutfak", null));
await bekle(500);
await sefeSor.click();
d = await bekleDurum((x) => x.yaziyor !== null, 45000, "yaziyor-2");
kontrol("ikinci yazma başladı", d.yaziyor === "Fırında somon", JSON.stringify(d));
await page.getByRole("button", { name: "Kapat", exact: true }).click();
await bekle(4500);
d = await durum();
kontrol("yazarken kapatınca mutfakta kalır, tarif açılmaz", d.ekran === "mutfak" && d.yaziyor === null, JSON.stringify(d));
kontrol("yazılan tarif yine de Dolap'ta saklandı", (await sayDolap()) === dolapOnce + 1, `${dolapOnce} -> ${await sayDolap()}`);
await page.unroute("**/api/dolap/tarif");
await ayarla("sor=ac");

console.log("Bitir");
await page.evaluate(() => window.__sofrato.git("mutfak", null));
await bekle(500);
await sefeSor.click();
await bekleDurum((x) => x.hal === "canli", 15000, "canli-3");
await page.getByRole("button", { name: /^Bitir/ }).click();
d = await bekleDurum((x) => !x.etkin && x.ekran === "mutfak", 5000, "bitir");
kontrol("Bitir mutfağa döner, sohbet kapanır", !d.etkin && d.ekran === "mutfak", JSON.stringify(d));

console.log("Süre bitmişken");
// Süre eklenemiyorsa (satış kapalı) cümle süre eklemeyi önermez, dönemi söyler.
// Şefe sor açılırken yapılan bakiye tazelemesi de aynı tükenmiş süreyi görsün.
const kotaYaniti = async (r) => r.fulfill({ json: { ok: true, kalan_sn: 0, satis: false } });
await page.route("**/api/durum*", kotaYaniti);
for (const [donem, metin] of [["bir", "Bu cihazdaki ücretsiz canlı şef süresi tek seferlikti."], ["ay", "Bu ayki ücretsiz canlı şef süren bitti. Yeni ayda yenilenir."], ["gun", "Bugünkü ücretsiz canlı şef süren bitti. Yarın yenilenir."]]) {
  const eski = await page.evaluate((donem) => { const { durum, sorBaslat } = window.__sofrato; const { kalan_sn } = durum; const o = durum.donem; Object.assign(durum, { kalan_sn: 0, satis: false, donem }); sorBaslat(); return { kalan_sn, donem: o }; }, donem);
  kontrol(`satış kapalı, dönem ${donem}: ${metin}`, await page.getByText(metin, { exact: true }).isVisible() && !(await durum()).etkin);
  await page.evaluate((e) => { Object.assign(window.__sofrato.durum, e); window.__sofrato.git("mutfak", null); }, eski);
  await bekle(300);
}

await page.unroute("**/api/durum*", kotaYaniti);
console.log("Sunucu: dolap tarifi");
const tarifIste = (govde) => page.evaluate(async ([u, g]) => (await fetch(u + "/api/dolap/tarif", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(g) })).status, [SUNUCU, govde]);
const cihaz = await page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")).cihaz);
kontrol("boş dolapla normal tarif istenmez", (await tarifIste({ cihaz, malzemeler: [], oneri: { baslik: "Menemen", alt: "" } })) === 400);
kontrol("Şefe sor'dan boş dolapla tarif istenir", (await tarifIste({ cihaz, malzemeler: [], oneri: { baslik: "Fırında somon", alt: "" }, kaynak: "sor" })) === 200);

kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
await tarayici.close();
console.log(`\n${gecen} geçti, ${kalan.length} kaldı`);
if (kalan.length) {
  console.log("Kalanlar:\n- " + kalan.join("\n- "));
  process.exit(1);
}
