// Sofrato haftalık menü, alışveriş listesi ve pişirme defteri: Plan sekmesi, "Haftayı doldur", liste, tarifte
// "Menüye ekle" ve "Pişirdim", rozet kutlaması, defter ekranı, Hesap kartı, ana sayfadaki "Bugün menüde" kartı.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/defter-plan.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/defter-plan`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";

const katalog = JSON.parse(readFileSync(new URL("../web/tarifler.json", import.meta.url), "utf8"));
const menemen = katalog.tarifler.find((p) => p.id === "menemen");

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
    if (!localStorage.getItem("sofrato"))
      localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: 1 }, dolap: { malzemeler: ["yumurta", "domates", "soğan", "zeytinyağı"], temel: true } }));
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:47px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  },
  [simdi, "defter-deneme-" + simdi.toString(36) + "-abcdef"],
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
const kayit = () => s(() => JSON.parse(localStorage.getItem("sofrato")));
const goster = (secici, pay = 110) =>
  s(
    ([q, p]) => {
      const e = document.querySelector(q);
      const k = document.querySelector(".ekran");
      if (e && k) k.scrollTo(0, Math.max(0, k.scrollTop + e.getBoundingClientRect().top - p));
    },
    [secici, pay],
  );
const bugunAnahtari = await page.evaluate(() => "");
const yerelGun = (z) => {
  const d = new Date(z);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
void bugunAnahtari;

await page.goto(ADRES);
await page.locator(".serit .kart").first().waitFor();
await bekle(800);

console.log("Ana sayfa: plan kartı");
kontrol("alt menüde 5 sekme, Plan var", (await menu.getByRole("button").count()) === 5 && (await sekme("Plan").count()) === 1);
kontrol("plan boşken 'Haftanı planla' kartı", (await page.getByText("Haftanı planla").count()) === 1);
await cek("mutfak-plan-bos");

console.log("Plan: haftayı doldur");
await sekme("Plan").click();
await bekle(500);
kontrol("Plan ekranı açıldı", (await page.locator(".ekran.plan h1").textContent())?.includes("Haftalık menü"));
kontrol("7 gün listeleniyor", (await page.locator("ol.gunler li.gun").count()) === 7);
await cek("plan-bos");
await page.getByRole("button", { name: "Haftayı doldur" }).click();
await bekle(500);
const plan1 = (await kayit()).plan || {};
const gunSayisi = Object.keys(plan1).length;
const tumYemekler = Object.values(plan1).flat();
kontrol("kalan günler dolduruldu", gunSayisi >= 1 && gunSayisi <= 7, JSON.stringify(plan1));
kontrol("aynı yemek tekrar etmiyor", new Set(tumYemekler).size === tumYemekler.length);
kontrol("serbest ve tatlı menüye girmedi", !tumYemekler.includes("serbest") && tumYemekler.every((id) => !(katalog.tarifler.find((p) => p.id === id)?.raflar || []).includes("tatli")));
kontrol("bugün dolu", (plan1[yerelGun(Date.now())] || []).length === 1, JSON.stringify(Object.keys(plan1)));
await cek("plan-dolu");

console.log("Plan: yemek ekle ve çıkar");
const bugunLi = page.locator("li.gun.bugun");
await bugunLi.getByRole("button", { name: /Bir yemek daha|Yemek ekle/ }).click();
await page.locator(".yaprak").waitFor();
await bekle(400);
await cek("tarif-sec");
// iPhone'da klavye sayfayı kısaltmaz, altını örter (visualViewport küçülür): arama kutusu yerinde kalmalı, son satır klavyenin
// üstüne kadar kaymalı.
{
  const KLAVYE = 336;
  const yer = () =>
    s((klavye) => {
      const y = document.querySelector(".yaprak");
      const satirlar = [...y.querySelectorAll("li")];
      return {
        ust: Math.round(y.getBoundingClientRect().top),
        kutu: Math.round(y.querySelector("input").getBoundingClientRect().bottom),
        ilk: Math.round(satirlar[0]?.getBoundingClientRect().bottom ?? 0),
        son: Math.round(satirlar.at(-1)?.getBoundingClientRect().bottom ?? 0),
        gorunen: innerHeight - klavye,
      };
    }, KLAVYE);
  await page.locator(".yaprak input[type=search]").tap();
  await s((klavye) => {
    Object.defineProperty(visualViewport, "height", { configurable: true, get: () => innerHeight - klavye });
    visualViewport.dispatchEvent(new Event("resize"));
  }, KLAVYE);
  const once = await yer();
  await s(() => document.querySelector(".yaprak .govde").scrollTo(0, 1e6));
  const dipte = await yer();
  kontrol("klavye açıkken listenin son satırına kaydırılabiliyor", dipte.son <= dipte.gorunen, JSON.stringify(dipte));
  await s(() => document.querySelector(".yaprak .govde").scrollTo(0, 0));
  await page.locator(".yaprak input[type=search]").fill("baget");
  const aramada = await yer();
  kontrol("aramada tek sonuç kalınca sayfa yerinde duruyor", aramada.ust === once.ust && aramada.kutu === once.kutu, JSON.stringify([once, aramada]));
  kontrol("arama kutusu ve sonuç klavyenin üstünde", aramada.kutu < aramada.gorunen && aramada.ilk > 0 && aramada.ilk <= aramada.gorunen, JSON.stringify(aramada));
  await cek("yemek-sec-klavyede");
  await page.locator(".yaprak input[type=search]").press("Enter");
  kontrol("Ara tuşu klavyeyi kapatıyor", await s(() => document.activeElement?.tagName !== "INPUT"));
  await s(() => {
    delete visualViewport.height;
    visualViewport.dispatchEvent(new Event("resize"));
  });
  kontrol("klavye kapanınca alttaki boşluk kalkıyor", (await s(() => getComputedStyle(document.querySelector("dialog")).getPropertyValue("--klavye").trim())) === "0px");
}
await page.locator(".yaprak input[type=search]").fill("menemen");
await bekle(300);
await page.locator(".yaprak").getByRole("button", { name: /Menemen/ }).first().click();
await bekle(400);
const plan2 = (await kayit()).plan || {};
kontrol("menemen bugüne eklendi", (plan2[yerelGun(Date.now())] || []).includes("menemen"), JSON.stringify(plan2[yerelGun(Date.now())]));
await bugunLi.getByRole("button", { name: "Menüden çıkar: Menemen" }).click();
await bekle(300);
kontrol("menemen çıkarıldı", !((await kayit()).plan?.[yerelGun(Date.now())] || []).includes("menemen"));

console.log("Alışveriş listesi");
await page.getByRole("tab", { name: /Alışveriş/ }).click();
await bekle(400);
const kalemSayisi = await page.locator("li.kalem").count();
kontrol("listede kalemler var", kalemSayisi > 0, String(kalemSayisi));
const dolaptakiler = (await page.locator("li.kalem .kalem-adi").allTextContents()).filter((a) => /^(Yumurta|Domates|Soğan|Zeytinyağı)\b/i.test(a));
kontrol("dolaptakiler listede yok", dolaptakiler.length === 0, dolaptakiler.join(", "));
await page.locator("li.kalem .isaret").first().click();
await bekle(200);
kontrol("işaretlenen kalem kaydedildi", ((await kayit()).alisveris?.alinan || []).length === 1);
await page.locator("form.elle input").fill("limon");
await page.locator("form.elle input").press("Enter");
await bekle(300);
const elleVar = ((await kayit()).alisveris?.elle || []).some((k) => k.ad === "limon");
const limonTarifte = (await page.locator("li.kalem .kalem-adi", { hasText: /^limon/i }).count()) >= 1;
kontrol("elle yazılan kalem listede (menüde varsa ikinci kez eklenmez)", limonTarifte && (elleVar || (await page.locator("li.kalem .kalem-adi", { hasText: /^limon/i }).count()) === 1));
await page.locator("form.elle input").fill("çöp poşeti");
await page.locator("form.elle input").press("Enter");
await bekle(300);
kontrol("elle eklenen yeni kalem listede ve kayıtta", (await page.locator("li.kalem .kalem-adi", { hasText: "çöp poşeti" }).count()) === 1 && ((await kayit()).alisveris?.elle || []).some((k) => k.ad === "çöp poşeti"));
kontrol("miktar ayracı boşluklu", /\S · \S/.test((await page.locator("li.kalem .kalem-adi").first().textContent()) || ""), await page.locator("li.kalem .kalem-adi").first().textContent());
await cek("alisveris");
await goster(".liste-eylemleri", 300);
await cek("alisveris-alt");
const dolapOnce = ((await kayit()).dolap?.malzemeler || []).length;
await page.getByRole("button", { name: /Alınanları dolaba koy/ }).click();
await bekle(300);
kontrol("alınan dolaba kondu", ((await kayit()).dolap?.malzemeler || []).length === dolapOnce + 1, JSON.stringify((await kayit()).dolap?.malzemeler));
kontrol("işaretler temizlendi", ((await kayit()).alisveris?.alinan || []).length === 0);

console.log("Tarif: menüye ekle ve pişirdim");
await s((id) => { const x = window.__sofrato; x.git("tarif", x.tarifBul(id)); }, "menemen");
await bekle(500);
const hizli = page.locator(".hizli");
kontrol("tarifte hızlı düğmeler var (favori, menüye ekle, pişirdim)", (await hizli.getByRole("button").count()) === 3);
await hizli.getByRole("button", { name: "Menüye ekle" }).click();
await page.locator(".yaprak").waitFor();
await bekle(300);
await cek("gun-sec");
await page.locator(".yaprak button.gun").nth(1).click();
await bekle(500);
const yarin = new Date(); yarin.setDate(yarin.getDate() + 1);
kontrol("menemen yarına eklendi", ((await kayit()).plan?.[yerelGun(yarin)] || []).includes("menemen"));
kontrol("düğme 'Menüde: Yarın' oldu", (await hizli.getByRole("button", { name: "Menüde: Yarın" }).count()) === 1);
await hizli.getByRole("button", { name: "Pişirdim" }).click();
await page.locator(".yaprak").waitFor();
await bekle(400);
kontrol("deftere kayıt düştü", ((await kayit()).defter || []).length === 1 && (await kayit()).defter[0].tarif === "menemen");
kontrol("ilk tabak rozeti kutlandı", (await page.locator(".yaprak .kutlama").count()) === 1);
await cek("defter-kaydi");
await page.locator(".yaprak .yildizlar button").nth(3).click();
await page.locator(".yaprak textarea").fill("Biberi az acı seçtim, çok güzel oldu.");
await bekle(200);
await page.locator(".yaprak").getByRole("button", { name: "Kapat" }).first().click();
await bekle(500);
const kayit1 = (await kayit()).defter?.[0] || {};
kontrol("puan ve not kaydedildi", kayit1.puan === 4 && kayit1.not === "Biberi az acı seçtim, çok güzel oldu.", JSON.stringify(kayit1));
kontrol("kutlama bir kez: rozet görüldü işaretli", ((await kayit()).rozet_gorulen || []).includes("ilk"), JSON.stringify((await kayit()).rozet_gorulen));

console.log("Hesap ve defter ekranı");
await s(() => window.__sofrato.git("hesap", null));
await bekle(400);
const kart = page.locator(".defter-kart");
kontrol("Hesap'ta defter kartı: Çırak · 1 tabak", (await kart.textContent())?.includes("Çırak · 1 tabak"), await kart.textContent());
await cek("hesap-defter-karti");
await kart.click();
await bekle(500);
kontrol("defter ekranı: unvan Çırak", (await page.locator(".ekran.defter h1").textContent()) === "Çırak");
// Rozetler: 14 + Şef okulu'nun ilk ders ve mezun rozetleri.
kontrol("rozet sayacı 1/16", (await page.locator(".ekran.defter .bolum-basi .etiket").first().textContent())?.trim() === "1/16");
kontrol("kayıtta not ve 4 yıldız", (await page.locator(".kayitlar .kayit .not").first().textContent())?.includes("Biberi"));
await cek("defter");
await goster(".kayitlar", 160);
await cek("defter-kayitlar");

console.log("Ana sayfa: bugün menüde");
kontrol("defterde alt menü yok, geri düğmesi var", (await menu.count()) === 0 && (await page.locator(".ekran.defter .geri").count()) === 1);
await page.locator(".ekran.defter .geri").click();
await bekle(300);
kontrol("geri Hesap'a döndü", (await page.locator(".defter-kart").count()) === 1);
await sekme("Mutfak").click();
await bekle(500);
const menuKart = page.locator(".menu-kart");
const bugunku = (await kayit()).plan?.[yerelGun(Date.now())]?.[0];
const bugunkuAd = katalog.tarifler.find((p) => p.id === bugunku)?.baslik;
kontrol("'Bugün menüde' kartında bugünün yemeği", (await menuKart.count()) === 1 && (await menuKart.textContent())?.includes(bugunkuAd || "—"), bugunkuAd);
await goster(".menu-kart", 200);
await cek("mutfak-bugun-menude");
await menuKart.locator(".menu-alt").click();
await bekle(400);
kontrol("karttan Plan açıldı", (await page.locator(".ekran.plan").count()) === 1);

console.log("Verilerimi sil");
await sekme("Hesap").click();
await bekle(300);
await goster(".tehlike", 300);
await page.locator(".tehlike").click();
await page.locator(".tehlike").click();
await bekle(800);
const sonra = await kayit().catch(() => null);
kontrol("silince defter, plan ve liste gitti", !sonra?.defter?.length && !Object.keys(sonra?.plan || {}).length && !sonra?.alisveris, JSON.stringify(sonra)?.slice(0, 200));

void menemen;
kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.slice(0, 3).join(" | "));
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti${kalan.length ? "; kalan: " + kalan.join("; ") : ""}`);
await tarayici.close();
process.exit(kalan.length ? 1 : 0);
