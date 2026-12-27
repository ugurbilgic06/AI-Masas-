// Sofrato tek dokunuşla alışveriş: menü listesinde ve sofrada market düğmesi, "Markette al" paneli (market seçimi,
// malzeme malzeme arama, sıradaki, açılanları alındı sayma), tarifte "Eksikleri al" ve alışveriş listesine ekleme,
// alınanların dolaba girmesi (Türkçe ve İngilizce; alınmayan çeşit listede kalır, tarif menüye girince satır yinelenmez),
// ABD'de Instacart (anahtarsız tek tek arama; yönetimden anahtar girilince bütün liste tek sayfada, aynı liste için
// saklanan bağlantı, geçersiz anahtar, silme), marketi olmayan ülke, koyu tema ve Arapça (sağdan sola) taşma.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/market.mjs <çıktı>
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/market`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const SUNUCU = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = process.env.YONETIM_KODU || "yerel-test-kodu-1234";

const gunluk = async () => (await (await fetch(MODEL + "/gunluk")).text()).split("\n");
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}

async function instacartYonetim(govde) {
  const r = await fetch(`${SUNUCU}/yonetim/instacart?kod=${KOD}`, { method: "POST", body: new URLSearchParams(govde), redirect: "manual" });
  return await r.text();
}

const tarayici = await chromium.launch();
const bugun = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
})();

async function sayfaAc({ yerel = "tr-TR", dil = "tr", koyu = false, plan = { [bugun]: ["menemen"] }, dolap = null } = {}) {
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: yerel,
    timezoneId: "Europe/Istanbul",
    colorScheme: koyu ? "dark" : "light",
  });
  const simdi = Date.now();
  await ctx.addInitScript(
    ([t, c, dil, plan, dolap]) => {
      // Dış bağlantılar açılmaz, adresleri sırayla saklanır.
      window.__acilan = [];
      window.open = (u) => (window.__acilan.push(String(u)), null);
      if (!localStorage.getItem("sofrato"))
        localStorage.setItem(
          "sofrato",
          JSON.stringify({
            cihaz: c,
            ayar: dil === "tr" ? {} : { dil },
            onay: { t, surum: 2, yazi: 1 },
            profil: { diyet: "", kacin: [] },
            plan,
            ...(dolap ? { dolap } : {}),
          }),
        );
    },
    [simdi, `market-deneme-${simdi.toString(36)}-${dil}${koyu ? "k" : ""}-abcdef`, dil, plan, dolap],
  );
  const page = await ctx.newPage();
  const hatalar = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|WebSocket|ERR_/.test(m.text()) && hatalar.push(m.text()));
  await page.goto(ADRES);
  await page.locator(".serit .kart").first().waitFor();
  await bekle(500);
  return { ctx, page, hatalar };
}

let no = 0;
async function cek(page, ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(350);
  await page.screenshot({ path: `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png` });
}
const kayitli = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")));
const acilan = (page) => page.evaluate(() => window.__acilan.slice());
const ekran = (page) => page.evaluate(() => ({ ekran: window.__sofrato.ui.ekran, panel: window.__sofrato.ui.panel, bildirim: window.__sofrato.ui.bildirim }));
async function listeyeGit(page) {
  await page.evaluate(() => window.__sofrato.git("plan", null));
  await page.locator('[role="tab"]').nth(1).click();
  await page.locator(".liste .kalem").first().waitFor();
  await bekle(300);
}
async function durumYenile(page) {
  // Uygulama durumu açılışta ve öne gelince sorar; deneme yeniden yükleyerek sorar.
  await page.reload();
  await page.locator(".serit .kart").first().waitFor();
  await bekle(500);
}
const tasma = (page, secici) =>
  page.evaluate((secici) => {
    const kok = document.querySelector(secici);
    if (!kok) return ["kök yok"];
    const r = kok.getBoundingClientRect();
    const sorun = [];
    for (const el of kok.querySelectorAll("*")) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.left < r.left - 1 || b.right > r.right + 1)) sorun.push(el.className?.baseVal ?? el.className);
    }
    return sorun;
  }, secici);

// Instacart anahtarı ve saklanan liste bağlantıları yok (önceki denemeden kalmış olabilir).
await instacartYonetim({ sil: "1" });
execSync(`npx wrangler d1 execute sofrato-db --local --command "DELETE FROM sepet"`, { cwd: `${D}/sunucu`, stdio: "ignore" });

// ---------- 1. Türkiye: menü listesi, Migros, A101, alındı sayma ----------
console.log("Türkiye: menü listesi");
{
  const { ctx, page, hatalar } = await sayfaAc();
  await listeyeGit(page);
  const marketDugmesi = page.locator(".liste-eylemleri .dugme", { hasText: "Migros" });
  kontrol("listede 'Migros ile al' birincil düğme", (await marketDugmesi.count()) === 1 && !(await marketDugmesi.getAttribute("class")).includes("ikincil"));
  kontrol("'Listeyi paylaş' ikincil oldu", (await page.locator(".liste-eylemleri .dugme.ikincil", { hasText: "paylaş" }).count()) === 1);
  const kalemSayisi = await page.locator(".liste .kalem:not(.alindi)").count();
  await cek(page, "tr-liste");

  await marketDugmesi.click();
  await page.locator("dialog .kalemler .kalem").first().waitFor();
  kontrol("panel açıldı", (await ekran(page)).panel === "market");
  const chipler = await page.locator("dialog .market").allInnerTexts();
  kontrol("beş Türk marketi, Migros seçili", chipler.join("|") === "Migros|Migros Hemen|CarrefourSA|Cepte Şok|A101" && (await page.locator('dialog .market[aria-pressed="true"]').innerText()) === "Migros", chipler.join("|"));
  const panelKalem = await page.locator("dialog .kalemler .kalem").count();
  kontrol("paneldeki kalemler listedeki alınmamışlar kadar", panelKalem === kalemSayisi, `${panelKalem} / ${kalemSayisi}`);
  kontrol("ilk kalem sıradaki", (await page.locator("dialog .kalem").first().getAttribute("class")).includes("siradaki"));
  kontrol("Getir yok", !(chipler.join(" ").includes("Getir")));

  const ilkAd = (await page.locator("dialog .kalem .ad").first().innerText()).trim();
  await page.locator("dialog .kalem").first().click();
  await bekle(250);
  let a = await acilan(page);
  kontrol("ilk kalem Migros aramasında açıldı", a.length === 1 && a[0].startsWith("https://www.migros.com.tr/arama?q="), a.join(" "));
  const sorgu = decodeURIComponent(new URL(a[0]).searchParams.get("q") || "");
  kontrol("Türkçe kısa ad aranır (seçeneksiz, parantezsiz)", sorgu.length > 1 && !/ ya da |\(|,/.test(sorgu), sorgu + " / " + ilkAd);
  kontrol("ilk kalem açıldı işaretli, ikinci sıradaki", (await page.locator("dialog .kalem").first().getAttribute("class")).includes("acik") && (await page.locator("dialog .kalem").nth(1).getAttribute("class")).includes("siradaki"));
  await cek(page, "tr-panel-migros");

  await page.locator("dialog .market", { hasText: "A101" }).click();
  await bekle(200);
  kontrol("A101 seçildi ve saklandı", (await kayitli(page)).market === "a101");
  await page.locator("dialog .kalem").nth(1).click();
  await bekle(250);
  a = await acilan(page);
  kontrol("ikinci kalem A101 aramasında açıldı", a.length === 2 && a[1].startsWith("https://www.a101.com.tr/arama?k="), a[1]);
  const alindiDugmesi = page.locator("dialog .eylemler .dugme");
  kontrol("'Açtıklarımı alındı say (2)'", (await alindiDugmesi.innerText()).includes("2"));
  await alindiDugmesi.click();
  await bekle(400);
  const e = await ekran(page);
  kontrol("panel kapandı, bildirim", e.panel === null && /2/.test(e.bildirim?.metin ?? e.bildirim ?? ""), JSON.stringify(e));
  kontrol("listede iki kalem alındı", (await page.locator(".liste .kalem.alindi").count()) === 2);
  kontrol("market düğmesi A101 ile", (await page.locator(".liste-eylemleri .dugme", { hasText: "A101" }).count()) === 1);
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

// ---------- 2. Tarifte "Eksikleri al" ----------
console.log("Tarif: eksikleri al");
{
  const { ctx, page, hatalar } = await sayfaAc({ plan: {}, dolap: { malzemeler: ["yumurta", "domates"], temel: true } });
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("menemen")));
  const dugme = page.locator(".eksik-al");
  await dugme.waitFor();
  const metin = await dugme.innerText();
  const n = Number(/\((\d+)\)/.exec(metin)?.[1] ?? 0);
  kontrol("menemende dolaptakiler düşülmüş eksik sayısı", n > 0, metin);
  await dugme.scrollIntoViewIfNeeded();
  await cek(page, "tarif-eksikleri-al");
  await dugme.click();
  await page.locator("dialog .kalemler .kalem").first().waitFor();
  const adlar = (await page.locator("dialog .kalem .ad").allInnerTexts()).map((x) => x.toLocaleLowerCase("tr"));
  kontrol("panelde tarifin adı ve eksikler", (await page.locator("dialog .alt-baslik").innerText()).includes("Menemen") && adlar.length === n, adlar.join(", "));
  kontrol("dolaptakiler panelde yok", !adlar.some((x) => /yumurta|domates/.test(x)), adlar.join(", "));
  await cek(page, "tarif-panel");
  await page.locator("dialog .eylemler .dugme", { hasText: "listeme" }).click();
  await bekle(400);
  const k = await kayitli(page);
  kontrol("eksikler alışveriş listesine elle kalem olarak eklendi", (k.alisveris?.elle ?? []).length === n, JSON.stringify(k.alisveris));
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("menemen")));
  await page.locator(".eksik-al").click();
  await page.locator("dialog .eylemler .dugme", { hasText: "listeme" }).click();
  await bekle(400);
  kontrol("ikinci kez eklenmez", ((await kayitli(page)).alisveris?.elle ?? []).length === n);
  await listeyeGit(page);
  kontrol("eklenenler menü listesinde", (await page.locator(".liste .kalem").count()) >= n);
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

// ---------- 2b. Alınanlar dolaba ----------
console.log("Alınanlar dolaba");
const kalemAdlari = (page) => page.locator(".liste .kalem .kalem-adi").evaluateAll((l) => l.map((e) => e.firstChild.textContent.trim().toLocaleLowerCase()));
async function alVeKoy(page, adlar) {
  for (const ad of adlar) await page.locator(".liste .kalem", { has: page.locator(".kalem-adi", { hasText: new RegExp(`^${ad}`, "i") }) }).locator(".isaret").first().click();
  await page.locator(".liste-eylemleri .dugme", { hasText: /dolaba koy|to fridge/ }).click();
  await bekle(350);
}
{
  const { ctx, page, hatalar } = await sayfaAc({ plan: { [bugun]: ["tavuk-sote", "firinda-tavuk-patates"] }, dolap: { malzemeler: [], temel: true } });
  await listeyeGit(page);
  const once = await kalemAdlari(page);
  const varMi = (l, ad) => l.some((x) => x.includes(ad));
  kontrol("çeşitler ayrı satırda", ["tavuk göğsü", "tavuk baget", "kapya biber", "sivri biber"].every((x) => varMi(once, x)), once.join(", "));
  await alVeKoy(page, ["tavuk göğsü", "kapya biber"]);
  const sonra = await kalemAdlari(page);
  kontrol("alınanlar gitti, alınmayan çeşitler listede", !varMi(sonra, "tavuk göğsü") && !varMi(sonra, "kapya") && varMi(sonra, "tavuk baget") && varMi(sonra, "sivri biber") && sonra.length === once.length - 2, sonra.join(", "));
  const k = await kayitli(page);
  kontrol("dolapta genel adları var", ["tavuk", "biber"].every((x) => k.dolap.malzemeler.includes(x)), JSON.stringify(k.dolap));
  await cek(page, "alinan-dolapta");
  await alVeKoy(page, ["tavuk baget"]);
  kontrol("ikinci çeşit de alınınca düştü", !varMi(await kalemAdlari(page), "tavuk") && (await kayitli(page)).dolap.malzemeler.filter((x) => x.includes("tavuk")).length === 1);
  await page.evaluate(() => window.__sofrato.git("dolap", null));
  await page.locator(".ekran.dolap").waitFor();
  await bekle(300);
  await cek(page, "dolap");
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}
{
  const { ctx, page, hatalar } = await sayfaAc({ yerel: "en-GB", dil: "en", plan: {}, dolap: { malzemeler: [], temel: true } });
  const tarif = "tavuklu-pad-thai";
  const eksikEkle = async () => {
    await page.evaluate((id) => window.__sofrato.git("tarif", window.__sofrato.tarifBul(id)), tarif);
    await page.locator(".eksik-al").click();
    const n = await page.locator("dialog .kalemler .kalem").count();
    await page.locator("dialog .eylemler .dugme").first().click();
    await bekle(400);
    return n;
  };
  const n = await eksikEkle();
  const elle = async () => (await kayitli(page)).alisveris?.elle ?? [];
  await listeyeGit(page);
  const once = await kalemAdlari(page);
  kontrol("İngilizce eksikler listede: adı, miktarı ayrı, tarifin adıyla", n > 5 && once.length === n && !once.some((x) => /\(\d/.test(x)) && (await page.locator(".liste .kalem small", { hasText: "Pad Thai" }).count()) === n, once.join(", "));
  await cek(page, "ingilizce-eksikler");
  await alVeKoy(page, ["fish sauce", "flat rice noodles", "chicken"]);
  const k = await kayitli(page);
  kontrol("dolaba doğru adla girdi (balık sosu balık, erişte pirinç olmadı)", [...k.dolap.malzemeler].sort().join() === "fish sauce,flat rice noodles,tavuk", JSON.stringify(k.dolap));
  kontrol("alınmayanlar listede", (await kalemAdlari(page)).length === n - 3);
  kontrol("tarif alınanları artık istemiyor", (await eksikEkle()) === n - 3 && (await elle()).length === n - 3, String((await elle()).length));
  await page.evaluate(() => window.__sofrato.git("dolap", null));
  await page.locator(".ekran.dolap").waitFor();
  await bekle(300);
  const dolapYazisi = (await page.locator(".ekran.dolap").innerText()).toLowerCase();
  kontrol("Dolap'ta İngilizce adlar", ["chicken", "fish sauce", "flat rice noodles"].every((x) => dolapYazisi.includes(x)));
  await cek(page, "ingilizce-dolap");
  // Tarif menüye girince malzemeleri menüden gelir.
  await page.evaluate(([g, id]) => {
    const k = JSON.parse(localStorage.getItem("sofrato"));
    k.plan = { [g]: [id] };
    localStorage.setItem("sofrato", JSON.stringify(k));
  }, [bugun, tarif]);
  await durumYenile(page);
  await listeyeGit(page);
  const menude = await kalemAdlari(page);
  kontrol("tarif menüye girince malzemeler iki kez yazılmıyor", new Set(menude).size === menude.length && menude.length >= n - 3 && (await page.locator(".liste .kalem .ikon-dugme").count()) === 0, menude.join(", "));
  await alVeKoy(page, menude.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  kontrol("hepsi alınınca liste ve elle eklenenler boşaldı", (await page.locator(".liste .kalem").count()) === 0 && (await elle()).length === 0, JSON.stringify(await elle()).slice(0, 200));
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

// ---------- 3. ABD: Instacart ----------
console.log("ABD: Instacart");
{
  const { ctx, page, hatalar } = await sayfaAc({ yerel: "en-US", dil: "en" });
  await listeyeGit(page);
  const dugme = page.locator(".liste-eylemleri .dugme", { hasText: "Instacart" });
  kontrol("listede Instacart düğmesi", (await dugme.count()) === 1);
  await dugme.click();
  await page.locator("dialog .kalemler .kalem").first().waitFor();
  kontrol("anahtar yokken tek sayfa düğmesi yok", (await page.locator("dialog .tek-sayfa").count()) === 0);
  kontrol("tek market: seçim düğmeleri yok", (await page.locator("dialog .market").count()) === 0);
  await page.locator("dialog .kalem").first().click();
  await bekle(250);
  let a = await acilan(page);
  kontrol("Instacart aramasında İngilizce adla açıldı", a.length === 1 && a[0].startsWith("https://www.instacart.com/store/s?k=") && /^[\x20-\x7e]+$/.test(decodeURIComponent(new URL(a[0]).searchParams.get("k") || "")), a.join(" "));
  await page.keyboard.press("Escape");
  await bekle(300);

  const kotu = await instacartYonetim({ ortam: "gelistirme", anahtar: "gecersiz-anahtar-abcdefghijklmnop" });
  kontrol("geçersiz anahtar kaydedilmez", kotu.includes("kabul etmedi") && kotu.includes("401") && kotu.includes("Kayıtlı anahtar yok"));
  const iyi = await instacartYonetim({ ortam: "gelistirme", anahtar: "deneme-instacart-anahtari-1234567890" });
  kontrol("anahtar kaydedildi ve denendi", iyi.includes("Kaydedildi ve denendi") && iyi.includes("…7890") && !iyi.includes("deneme-instacart-anahtari"), iyi.slice(0, 300));

  await durumYenile(page);
  kontrol("durumda sepet: instacart", (await page.evaluate(() => window.__sofrato.durum.sepet)).includes("instacart"));
  await listeyeGit(page);
  await page.locator(".liste-eylemleri .dugme", { hasText: "Instacart" }).click();
  await page.locator("dialog .tek-sayfa").waitFor();
  await cek(page, "abd-instacart-panel");
  const once = (await gunluk()).filter((x) => x.includes(" instacart ")).length;
  await page.locator("dialog .tek-sayfa").click();
  await bekle(1200);
  a = await acilan(page);
  // Yeniden yüklemeden sonra açılanlar sıfırdan sayılır.
  kontrol("bütün liste tek Instacart sayfasında açıldı", a.length === 1 && a[0].startsWith("https://customers.dev.instacart.tools/store/shopping_lists/"), a.join(" "));
  const satir = (await gunluk()).filter((x) => x.includes(" instacart ")).slice(once);
  kontrol("Instacart'a satırlar ölçüleriyle gitti", satir.length === 1 && /"link_type":"shopping_list"/.test(satir[0]) && /\d+ each|\d+ gram|\d+ (cup|tablespoon|teaspoon)/.test(satir[0]), satir.join(" "));
  kontrol("bütün kalemler açıldı işaretli", (await page.locator("dialog .kalem.acik").count()) === (await page.locator("dialog .kalem").count()));
  await page.locator("dialog .tek-sayfa").click();
  await bekle(1000);
  a = await acilan(page);
  const satir2 = (await gunluk()).filter((x) => x.includes(" instacart ")).slice(once);
  kontrol("aynı liste için saklanan bağlantı (Instacart'a ikinci istek yok)", a.length === 2 && a[1] === a[0] && satir2.length === 1, `${a.length} ${satir2.length}`);
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));

  const sil = await instacartYonetim({ sil: "1" });
  kontrol("anahtar silindi", sil.includes("Anahtar silindi"));
  await durumYenile(page);
  kontrol("silince sepet boş", ((await page.evaluate(() => window.__sofrato.durum.sepet)) ?? []).length === 0);
  await ctx.close();
}

// ---------- 4. Marketi olmayan ülke ----------
console.log("Almanya: market yok");
{
  const { ctx, page, hatalar } = await sayfaAc({ yerel: "de-DE", dil: "de" });
  await listeyeGit(page);
  kontrol("market düğmesi yok, paylaş birincil", (await page.locator(".liste-eylemleri .dugme", { hasText: /Migros|Instacart|Tesco/ }).count()) === 0 && (await page.locator(".liste-eylemleri .dugme:not(.ikincil)").count()) >= 1);
  await page.evaluate(() => window.__sofrato.git("tarif", window.__sofrato.tarifBul("karniyarik")));
  await page.locator(".eksik-al").click();
  await page.locator("dialog .duz li").first().waitFor();
  kontrol("panel market yerine liste gösterir, ara düğmesi yok", (await page.locator("dialog .ara").count()) === 0 && (await page.locator("dialog .eylemler .dugme").count()) === 1);
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

// ---------- 5. Sofra ve Arapça koyu taşma ----------
console.log("Sofra ve Arapça koyu");
{
  const sofra = { tarifler: ["menemen", "mercimek-corbasi"], servis: Date.now() + 3 * 3600e3, kisi: 4, alinan: [] };
  const { ctx, page, hatalar } = await sayfaAc({ yerel: "ar-TR", dil: "ar", koyu: true, plan: {} });
  await page.evaluate((s) => {
    window.__sofrato.kayit.sofra = s;
    window.__sofrato.git("sofra", null);
  }, sofra);
  const dugme = page.locator(".market-al");
  await dugme.waitFor();
  kontrol("sofra listesinde market düğmesi (Türkiye bölgesi, Arapça arayüz)", (await dugme.innerText()).includes("Migros"));
  await dugme.click();
  await page.locator("dialog .kalemler .kalem").first().waitFor();
  await page.locator("dialog .kalem").first().click();
  await bekle(250);
  const a = await acilan(page);
  kontrol("Arapça arayüzde Türk marketinde Türkçe ad aranır", a.length === 1 && /^[\p{Script=Latin}\s]+$/u.test(decodeURIComponent(new URL(a[0]).searchParams.get("q") || "")), a.join(" "));
  const t = await tasma(page, "dialog .yaprak");
  kontrol("Arapça koyu panelde taşma yok", t.length === 0, t.slice(0, 5).join(", "));
  await cek(page, "ar-koyu-sofra-panel");
  await page.locator("dialog .eylemler .dugme").click();
  await bekle(400);
  kontrol("sofrada açılan alındı işaretlendi", ((await kayitli(page)).sofra?.alinan ?? []).length === 1);
  kontrol("sayfa hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await ctx.close();
}

await tarayici.close();
console.log(`\n${gecen} / ${gecen + kalan.length} geçti`);
if (kalan.length) {
  console.log("Kalanlar:\n- " + kalan.join("\n- "));
  process.exit(1);
}
