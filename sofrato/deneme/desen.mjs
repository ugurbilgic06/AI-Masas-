// "Gördüğünü pişir > Tarif sayfası" denemesi: kitaptaki tarifin fotoğrafı (en çok 3), açık rıza, tarif olmayan
// fotoğraf (hak düşmez), okuma, ana sayfadaki "Tariflerim" bölümü (uygulama yeniden açılınca da), okunan tarifle
// canlı şef (talimatta "elindeki tarife güven" notu), deneme hakkının bitmesi, günlük tavanlı plan, iki dokunuşla
// silme (sunucuda veri NULL, canlı şef açılmaz), sunucu sınırları ve ayar kapalıyken kartın gizlenmesi.
// Ekranlar $D/desen'e yazılır; yerel ayarlar başta okunur, sonunda geri konur.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/desen.mjs
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/desen`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const SUNUCU = "http://127.0.0.1:8787";
const YONETIM = `${SUNUCU}/yonetim/ayar?kod=yerel-test-kodu-1234`;
const MODEL = "http://127.0.0.1:8790";
const AD = "Annemin mercimek köftesi";
const gorsel = (ad) => fileURLToPath(new URL(`../web/tarifler/${ad}`, import.meta.url));
const SAYFA1 = gorsel("menemen.jpg");
const SAYFA2 = gorsel("brokoli-corbasi.jpg");
// 1×1 piksel: sahte model küçük görseli "burada tarif yok" diye yanıtlar.
const KUCUK = `${CIKTI}/kucuk.png`;
writeFileSync(KUCUK, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
async function ayar(alanlar) {
  const r = await fetch(YONETIM, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
function sql(komut) {
  const cikti = execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--json", "--command", komut], { cwd: `${D}/sunucu`, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(cikti)[0].results;
}

const form = await (await fetch(YONETIM)).text();
const onceki = Object.fromEntries([...form.matchAll(/name="(desen_(?:acik|deneme|plan|gunluk|cihaz_gunluk|ag_gunluk|toplam_gunluk))" value="([^"]*)"/g)].map((m) => [m[1], m[2]]));
// Ağ ve toplam sayaçları gün boyu birikir (bütün denemeler 127.0.0.1'den): denemede yüksek tutulur.
await ayar({ desen_acik: "1", desen_deneme: "1", desen_plan: "bassef", desen_gunluk: "5", desen_cihaz_gunluk: "10", desen_ag_gunluk: "1000", desen_toplam_gunluk: "100000" });

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
const cihaz = "desen-deneme-" + Date.now().toString(36) + "-abcdef";
await ctx.addInitScript(
  ([t, c]) => {
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({ cihaz: c, ilerleme: {}, ayar: {}, onay: { t, surum: 2, yazi: 1 } }));
  },
  [Date.now(), cihaz],
);
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));

const sonuclar = [];
async function dene(ad, f) {
  try {
    await f();
    sonuclar.push([ad, true]);
    console.log("GEÇTİ", ad);
  } catch (e) {
    sonuclar.push([ad, false]);
    console.log("KALDI", ad, "-", String(e.message || e).split("\n")[0]);
    await page.screenshot({ path: `${CIKTI}/hata-${ad}.png` }).catch(() => {});
  }
}
function esit(ne, bulunan, beklenen) {
  if (JSON.stringify(bulunan) !== JSON.stringify(beklenen)) throw new Error(`${ne}: ${JSON.stringify(bulunan)}, beklenen ${JSON.stringify(beklenen)}`);
}
async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
}
const yazi = (s) => page.getByText(s, { exact: false }).first().waitFor({ timeout: 20000 });
const kayit = () => page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")));
const durum = async () => (await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json()).desen;
const galeri = () => page.locator("input[type=file][multiple]");
const oku = () => page.locator(".alt-alan .dugme").first();
const raf = () => page.locator('section[aria-labelledby="raf-tariflerim"]');
const gonder = async (govde) => {
  const r = await fetch(`${SUNUCU}/api/desen`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
  return [r.status, (await r.json()).kod];
};
async function anaSayfa() {
  await page.goto(ADRES);
  await page.waitForSelector(".gor-kart", { timeout: 20000 });
}
async function tarifSayfasi() {
  await anaSayfa();
  await page.locator(".gor-kart").click();
  await page.locator(".kipler button", { hasText: "Tarif sayfası" }).click();
}
let id = "";

await dene("tarif-sayfasi-kipi", async () => {
  await anaSayfa();
  esit("okunan tarif yokken bölüm", await raf().count(), 0);
  await tarifSayfasi();
  await yazi("Yemek kitabındaki, defterindeki");
  await yazi("Deneme hakkın: 1 tarif.");
  await cek("1-bos");
});

await dene("en-cok-3-fotograf", async () => {
  await galeri().setInputFiles([SAYFA1, SAYFA2, SAYFA1, SAYFA2]);
  await page.getByRole("alert").filter({ hasText: "En çok 3 fotoğraf ekleyebilirsin." }).waitFor();
  esit("küçük resim", await page.locator(".fotolar .foto img").count(), 3);
  await cek("2-uc-fotograf");
  for (let i = 0; i < 3; i++) await page.locator(".foto .cikar").first().click();
  esit("çıkarılınca", await page.locator(".fotolar .foto img").count(), 0);
});

await dene("acik-riza", async () => {
  await galeri().setInputFiles(KUCUK);
  esit("rızasız düğme kapalı", await oku().isDisabled(), true);
  await cek("3-riza");
  await page.locator(".alt-alan .kutu input").check({ force: true });
  esit("rızayla düğme açık", await oku().isEnabled(), true);
});

await dene("tarif-yok-hak-dusmez", async () => {
  await oku().click();
  await page.locator(".hata").waitFor({ timeout: 20000 });
  await yazi("Deneme hakkın: 1 tarif.");
  esit("sunucuda kalan hak", (await durum())?.kalan, 1);
  await cek("4-tarif-yok");
  await page.locator(".foto .cikar").first().click();
});

await dene("okuma", async () => {
  const once = (await gunluk()).length;
  await galeri().setInputFiles([SAYFA1, SAYFA2]);
  esit("rıza ikinci kez sorulmaz", await page.locator(".alt-alan .kutu").count(), 0);
  await oku().click();
  await yazi("Tarifin okunuyor");
  await cek("5-okunuyor");
  await page.getByRole("heading", { name: AD }).waitFor({ timeout: 30000 });
  await yazi("Okundu · 4 adım · Çırak");
  await yazi("Emin olmadığım yerler");
  await yazi('Tarifin "Tariflerim" bölümüne kaydedildi.');
  await cek("6-okundu");
  const satir = (await gunluk()).slice(once).find((s) => s.includes(" desen model="));
  if (!satir?.includes("model=google/gemini-4-neon") || !satir.includes("sema=desen")) throw new Error("modele giden istek: " + satir);
  const kb = (satir.match(/resim=([\d,KB]+)/)?.[1] || "").split(",").map((x) => parseInt(x));
  if (kb.length !== 2 || kb.some((x) => !(x > 20 && x < 900))) throw new Error("modele giden görseller: " + satir);
  const k = await kayit();
  const p = k.desenler?.[0];
  if (!(k.gor_onay > 0)) throw new Error("rıza kaydedilmedi");
  if (!p?.id.startsWith("desen-") || p.adimlar.length !== 4 || !p.desen) throw new Error("tarif telefona kaydedilmedi");
  id = p.id;
  const kapak = await page.evaluate((x) => localStorage.getItem("sofrato-kare:" + x), id);
  if (!kapak?.startsWith("data:image/jpeg")) throw new Error("kapak kaydedilmedi");
  esit("okumadan sonra kalan hak", (await durum())?.kalan, 0);
});

await dene("tariflerim-bolumu", async () => {
  await anaSayfa(); // sayfa baştan yüklenir: uygulamanın yeniden açılması
  await raf().getByRole("heading", { name: "Tariflerim" }).waitFor();
  const kart = raf().getByRole("button", { name: AD });
  await kart.scrollIntoViewIfNeeded();
  const kapak = await kart.locator("img").first().getAttribute("src");
  if (!kapak?.startsWith("data:image/jpeg")) throw new Error("kartta kapak yok: " + String(kapak).slice(0, 60));
  await cek("7-tariflerim");
  await kart.click();
  await page.locator(".tarif h1", { hasText: AD }).waitFor();
  esit("favori düğmesi yok", await page.locator(".hap.favori").count(), 0);
  await cek("8-tarif");
});

await dene("canli-sef", async () => {
  await tarifSayfasi().catch(() => {});
  await yazi("Deneme tarif okuma hakkını kullandın.");
  await anaSayfa();
  await raf().getByRole("button", { name: AD }).click();
  const once = (await gunluk()).length;
  await page.getByRole("button", { name: /Şefle pişir/ }).click();
  await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
  await page.getByRole("button", { name: /Şefi çağır/ }).first().click();
  await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 20000 });
  await bekle(2500);
  const g = (await gunluk()).slice(once);
  if (!g.some((s) => s.includes(`tarif Tarif: ${AD}`))) throw new Error("şefin talimatında tarif yok: " + g.filter((s) => s.includes("tarif")).join(" / "));
  if (!g.some((s) => s.includes("desen-notu"))) throw new Error("talimatta 'elindeki tarife güven' notu yok");
  await cek("9-canli");
  await page.evaluate(() => window.__sofrato.ders.etkin?.bitir(null, "kullanici"));
  await bekle(800);
});

await dene("hak-bitti", async () => {
  await tarifSayfasi();
  await yazi("Deneme tarif okuma hakkını kullandın.");
  await yazi("Tarif okuma Baş Şef planında her gün açık.");
  esit("fotoğraf seçimi kapalı", await page.getByRole("button", { name: "Galeriden seç" }).count(), 0);
  await cek("10-hak-bitti");
  esit("sunucu", await gonder({ cihaz, gorseller: ["data:image/jpeg;base64,/9j/4AAQ"] }), [402, "hak"]);
});

await dene("gunluk-tavanli-plan", async () => {
  await ayar({ desen_plan: "hepsi" });
  await tarifSayfasi();
  await yazi("Bugün 4 tarif daha okutabilirsin.");
  await ayar({ desen_plan: "bassef" });
});

await dene("sunucu-dogrulama", async () => {
  const jpg = "data:image/jpeg;base64,/9j/";
  esit("kısa cihaz", await gonder({ cihaz: "kisa", gorseller: [] }), [400, "cihaz"]);
  esit("gif", await gonder({ cihaz, gorseller: ["data:image/gif;base64,R0lGOD"] }), [400, "gorsel"]);
  esit("dört görsel", await gonder({ cihaz, gorseller: [jpg, jpg, jpg, jpg] }), [400, "gorsel"]);
});

await dene("silme", async () => {
  await anaSayfa();
  await raf().getByRole("button", { name: AD }).click();
  await page.getByRole("button", { name: `${AD} sil` }).click();
  const onay = page.getByRole("button", { name: `${AD} silmeyi onayla` });
  await onay.waitFor();
  await cek("11-silme-onayi");
  await bekle(4300);
  esit("dokunulmazsa onay kapanır", await onay.count(), 0);
  esit("tarif duruyor", (await kayit()).desenler?.length, 1);
  await page.getByRole("button", { name: `${AD} sil` }).click();
  await onay.click();
  await yazi("Tarif silindi.");
  esit("ana sayfada bölüm kalktı", await raf().count(), 0);
  await bekle(800);
  const k = await kayit();
  if (k.desenler?.length || k.ilerleme?.[id] || k.son_tarif === id) throw new Error("telefonda tarif ya da ilerleme kaldı");
  esit("kapak", await page.evaluate((x) => localStorage.getItem("sofrato-kare:" + x), id), null);
  esit("sunucudaki tarif", sql(`SELECT veri IS NULL AS bos FROM desen WHERE id = '${id.slice(6).replace(/[^a-z0-9]/g, "")}'`), [{ bos: 1 }]);
});

await dene("silinen-tarifle-canli-acilmaz", async () => {
  const q = new URLSearchParams({ cihaz, tarif: id, adim: "0", devam: "0", platform: "web", surum: "deneme" });
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${q}`);
  const sonuc = await new Promise((ok, red) => {
    const z = setTimeout(() => red(new Error("yanıt gelmedi")), 15000);
    let kod = null;
    ws.onmessage = (e) => {
      try {
        const x = JSON.parse(e.data);
        if (x.type === "sofrato.durdu") kod = x.kod;
      } catch {}
    };
    ws.onclose = (e) => {
      clearTimeout(z);
      ok([e.code, kod]);
    };
  });
  esit("kapanış", sonuc, [4004, "desen_yok"]);
});

await dene("gunluk-deneme-sinirlari", async () => {
  const yeni = () => gonder({ cihaz: "deneme-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12), gorseller: ["data:image/jpeg;base64,/9j/4AAQ"] });
  await ayar({ desen_cihaz_gunluk: "0" });
  esit("cihaz", await yeni(), [429, "cihaz_tavan"]);
  await ayar({ desen_cihaz_gunluk: "10", desen_ag_gunluk: "0" });
  esit("ağ", await yeni(), [429, "ag_tavan"]);
  await ayar({ desen_ag_gunluk: "1000", desen_toplam_gunluk: "0" });
  esit("toplam", await yeni(), [429, "yogun"]);
  await ayar({ desen_toplam_gunluk: "100000" });
});

await dene("kayit-ve-maliyet", async () => {
  const v = sql("SELECT veri FROM kayit WHERE tur = 'desen' ORDER BY zaman").map((x) => JSON.parse(x.veri)).filter((x) => x.cihaz === cihaz.slice(0, 8));
  if (!v.some((x) => x.ok && x.adim === 4 && x.maliyet === 0.0213 && x.model === "google/gemini-4-neon")) throw new Error("başarılı okumanın kaydı yok: " + JSON.stringify(v.slice(-3)));
  if (!v.some((x) => !x.ok)) throw new Error("tarif olmayan fotoğrafın kaydı yok");
});

await dene("ayar-kapaliyken-gizli", async () => {
  await ayar({ desen_acik: "0" });
  await page.goto(ADRES);
  await page.waitForSelector("nav.alt-menu", { timeout: 20000 });
  await bekle(1500);
  esit("kart", await page.locator(".gor-kart").count(), 0);
  esit("sunucu", await gonder({ cihaz, gorseller: ["data:image/jpeg;base64,/9j/4AAQ"] }), [403, "kapali"]);
});

await ayar(onceki);
await tarayici.close();
if (hatalar.length) console.log("SAYFA HATALARI:", hatalar.slice(0, 5).join(" | "));
const kalan = sonuclar.filter(([, ok]) => !ok).length;
console.log(`ÖZET: ${sonuclar.length - kalan}/${sonuclar.length} geçti${hatalar.length ? `, ${hatalar.length} sayfa hatası` : ""}. Ekranlar: ${CIKTI}`);
process.exit(kalan || hatalar.length ? 1 : 0);
