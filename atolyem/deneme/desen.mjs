// "Kendi desenin" denemesi: desen fotoğrafı seçme (en çok 3), "desen değil" yanıtı (hak düşmez),
// okuma, okunan tarifle ders (hoca talimatında desen notu), "Kendi işin" satırı, deneme hakkının
// bitmesi, günlük tavanlı plan yazısı, desen silme (sunucuda veri NULL, ders açılmaz) ve ayar
// kapalıyken girişin gizlenmesi. Ekranlar $D/desen'e yazılır. Sonunda yerel ayarlar geri alınır.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/desen.mjs
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/desen`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const SUNUCU = "http://127.0.0.1:8787";
const YONETIM = `${SUNUCU}/yonetim/ayar?kod=yerel-test-kodu-1234`;
const MODEL = "http://127.0.0.1:8790";
const gorsel = (ad) => fileURLToPath(new URL(`../tasarim/gorsel/${ad}`, import.meta.url));
const SAYFA1 = gorsel("kamera-tig.jpg");
const SAYFA2 = gorsel("isin-cilek.jpg");
const KUCUK = `${CIKTI}/kucuk.png`;
// 40×40 düz renk: sahte model bunu "desen değil" diye yanıtlar (küçük görsel).
execFileSync("python3", ["-c", `from PIL import Image; Image.new("RGB", (40, 40), (200, 180, 160)).save(${JSON.stringify(KUCUK)})`]);

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
async function ayar(alanlar) {
  const r = await fetch(YONETIM, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
async function gunluk() {
  return (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
}
function sql(komut) {
  const cikti = execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--json", "--command", komut], { cwd: `${D}/sunucu`, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(cikti)[0].results;
}

// Ağ ve toplam sayaçları gün boyu birikir (bütün denemeler 127.0.0.1'den): denemede yüksek tutulur.
await ayar({ desen_acik: "1", desen_deneme: "1", desen_plan: "usta", desen_gunluk: "5", desen_cihaz_gunluk: "10", desen_ag_gunluk: "1000", desen_toplam_gunluk: "100000" });

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
const ctx = await tarayici.newContext({
  ...devices["iPhone 13"],
  viewport: { width: 390, height: 844 },
  screen: { width: 390, height: 844 },
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
  permissions: ["camera", "microphone"],
});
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
async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
}
const galeri = () => page.locator("input[type=file][multiple]");
const yazi = (s) => page.getByText(s, { exact: false }).first();
// 2.0: "Kendi işin" ve "Desenini getir" örgü atölyesinin sayfasında (Atölyeler > Örgü ve tığ).
async function orgu() {
  await page.locator("nav.sekmeler button").nth(1).click();
  await page.locator("button.at").first().click();
  await page.locator("h1", { hasText: "Örgü" }).waitFor();
}

await page.goto(ADRES);
await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
await page.locator(".ekran.proje .alt-alan .dugme").first().click();
await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
await page.getByRole("button", { name: "Kabul ediyorum" }).click();
await page.getByRole("button", { name: "Başka bir proje seç" }).click();
await page.getByText("İLK DERS İÇİN").waitFor();
const cihaz = await page.evaluate(() => JSON.parse(localStorage.getItem("atolyem")).cihaz);
let desenId = "";

await dene("masada-giris", async () => {
  await orgu();
  await page.getByRole("heading", { name: "Kendi işin" }).scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Desenini getir/ }).waitFor();
  await cek("1-masa");
});

await dene("en-cok-3-fotograf", async () => {
  await page.getByRole("button", { name: /Desenini getir/ }).click();
  await page.getByRole("heading", { name: "Desenini getir" }).waitFor();
  await yazi("Deneme hakkın: 1 desen.").waitFor();
  await cek("2-desen-bos");
  await galeri().setInputFiles([SAYFA1, SAYFA2, SAYFA1, SAYFA2]);
  await page.getByRole("alert").filter({ hasText: "En çok 3 fotoğraf ekleyebilirsin." }).waitFor();
  const n = await page.locator(".fotolar .foto img").count();
  if (n !== 3) throw new Error("küçük resim sayısı " + n);
  await cek("3-uc-fotograf");
  await page.getByRole("button", { name: "Fotoğrafları temizle" }).click();
  await page.getByRole("button", { name: "Galeriden seç" }).waitFor();
});

await dene("acik-riza", async () => {
  await galeri().setInputFiles(KUCUK);
  const dugme = page.getByRole("button", { name: /Desenimi oku/ });
  if (!(await dugme.isDisabled())) throw new Error("rıza verilmeden okuma düğmesi açık");
  await yazi("Desen fotoğraflarımın adımları çıkarmak için").waitFor();
  await cek("4a-riza");
  await page.locator("label.kutu").click({ position: { x: 12, y: 18 } });
  if (await dugme.isDisabled()) throw new Error("rıza verildiği hâlde düğme kapalı");
});

await dene("desen-degil-hak-dusmez", async () => {
  await page.getByRole("button", { name: /Desenimi oku/ }).click();
  await page.getByRole("alert").filter({ hasText: "Fotoğrafta bir desen göremedim." }).waitFor({ timeout: 20000 });
  await yazi("Deneme hakkın: 1 desen.").waitFor();
  const d = await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json();
  if (d.desen?.kalan !== 1) throw new Error("sunucuda kalan hak " + JSON.stringify(d.desen));
  await cek("4-desen-degil");
  await page.getByRole("button", { name: "Fotoğrafları temizle" }).click();
});

await dene("desen-okuma", async () => {
  const once = (await gunluk()).length;
  await galeri().setInputFiles([SAYFA1, SAYFA2]);
  if (await page.locator("label.kutu").count()) throw new Error("rıza ikinci kez soruluyor");
  const onay = await page.evaluate(() => JSON.parse(localStorage.getItem("atolyem")).desen_onay);
  if (!(onay > 0)) throw new Error("rıza kaydedilmedi");
  await page.getByRole("button", { name: /Desenimi oku/ }).click();
  await page.getByRole("heading", { name: "Desenin okunuyor" }).waitFor();
  await cek("5-okunuyor");
  await page.getByRole("heading", { name: "Deneme atkısı" }).waitFor({ timeout: 30000 });
  await yazi("Okundu · 4 adım · Başlangıç · Şiş").waitFor();
  await yazi("Emin olmadığım yerler").waitFor();
  await yazi("Sıra sayısı ikinci sayfada tam okunmuyor").waitFor();
  await yazi("6 mm şiş").waitFor();
  await cek("6-okundu");
  const satir = (await gunluk()).slice(once).find((s) => s.includes(" desen model="));
  if (!satir) throw new Error("modele okuma isteği gitmedi");
  if (!satir.includes("model=google/gemini-4-neon") || !/sema=\w+/.test(satir) || /sema=yok/.test(satir)) throw new Error("istek: " + satir);
  const kb = (satir.match(/resim=([\d,KB]+)/)?.[1] || "").split(",").map((x) => parseInt(x));
  if (kb.length !== 2 || kb.some((x) => !(x > 20 && x < 700))) throw new Error("görseller: " + satir);
  const k = await page.evaluate(() => JSON.parse(localStorage.getItem("atolyem")));
  const p = (k.desenler || [])[0];
  if (!p || !p.id.startsWith("desen-") || p.adimlar.length !== 4 || !p.desen) throw new Error("kayıtta desen yok");
  desenId = p.id;
  const kapak = await page.evaluate((id) => localStorage.getItem("atolyem-kare:" + id), desenId);
  if (!kapak || !kapak.startsWith("data:image/jpeg")) throw new Error("kapak görseli kaydedilmedi");
  const d = await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json();
  if (d.desen?.kalan !== 0) throw new Error("okumadan sonra kalan hak " + JSON.stringify(d.desen));
});

await dene("desenle-ders", async () => {
  const once = (await gunluk()).length;
  await page.getByRole("button", { name: /Derse başla/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(3000);
  const g = (await gunluk()).slice(once);
  if (!g.some((s) => s.includes("proje Proje: Deneme atkısı"))) throw new Error("hoca talimatında desen yok: " + g.filter((s) => s.includes("proje")).join(" / "));
  if (!g.some((s) => s.includes("desen-notu"))) throw new Error("talimatta 'kullanıcının desenine güven' notu yok");
  await cek("7-ders");
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
  await cek("8-ders-sonu");
  await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
  await orgu();
  await page.getByRole("heading", { name: "Kendi işin" }).scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Deneme atkısı/ }).waitFor();
  await cek("9-masa-kendi-isin");
});

await dene("deneme-hakki-bitti", async () => {
  await page.getByRole("button", { name: /Desenini getir/ }).click();
  await yazi("Deneme desen hakkını kullandın.").waitFor();
  await yazi("Desen okuma Usta planında her gün açık.").waitFor();
  if (await page.getByRole("button", { name: "Galeriden seç" }).count()) throw new Error("hak bittiği hâlde fotoğraf seçilebiliyor");
  await cek("10-hak-bitti");
  const r = await fetch(`${SUNUCU}/api/desen`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz, gorseller: ["data:image/jpeg;base64,/9j/4AAQ"] }) });
  const j = await r.json();
  if (r.status !== 402 || j.kod !== "hak") throw new Error("sunucu hakkı denetlemiyor: " + r.status + " " + j.kod);
  await page.getByRole("button", { name: "Ana sayfaya dön" }).click();
});

await dene("gunluk-tavanli-plan", async () => {
  await ayar({ desen_plan: "hepsi" });
  await page.reload();
  await orgu();
  await page.getByRole("button", { name: /Desenini getir/ }).click();
  await yazi("Bugün 4 desen daha okutabilirsin.").waitFor();
  await cek("11-gunluk-tavan");
  await ayar({ desen_plan: "usta" });
  await page.getByRole("button", { name: "Geri" }).click();
});

await dene("sunucu-dogrulama", async () => {
  const gonder = async (govde) => {
    const r = await fetch(`${SUNUCU}/api/desen`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
    return [r.status, (await r.json()).kod];
  };
  const a = await gonder({ cihaz: "kisa", gorseller: [] });
  const b = await gonder({ cihaz, gorseller: ["data:image/gif;base64,R0lGOD"] });
  const c = await gonder({ cihaz, gorseller: ["data:image/jpeg;base64,/9j/", "data:image/jpeg;base64,/9j/", "data:image/jpeg;base64,/9j/", "data:image/jpeg;base64,/9j/"] });
  if (a.join() !== "400,cihaz" || b.join() !== "400,gorsel" || c.join() !== "400,gorsel") throw new Error(JSON.stringify({ a, b, c }));
});

await dene("desen-silme", async () => {
  await page.getByRole("heading", { name: "Kendi işin" }).scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Deneme atkısı/ }).click();
  await yazi("Kendi desenin · Şiş").waitFor();
  await cek("12-tarif");
  await page.getByRole("button", { name: "Deseni sil" }).click();
  await page.getByRole("button", { name: /Desen ve ilerlemesi silinecek/ }).click();
  await yazi("Desen silindi.").waitFor();
  await bekle(1000);
  if (await page.getByRole("button", { name: /Deneme atkısı/ }).count()) throw new Error("silinen desen masada duruyor");
  const k = await page.evaluate(() => JSON.parse(localStorage.getItem("atolyem")));
  if ((k.desenler || []).length || (k.ilerleme || {})[desenId]) throw new Error("kayıtta desen ya da ilerleme kaldı");
  if (await page.evaluate((id) => localStorage.getItem("atolyem-kare:" + id), desenId)) throw new Error("kapak görseli silinmedi");
  const sat = sql(`SELECT veri IS NULL AS bos FROM desen WHERE id = '${desenId.slice(6).replace(/[^a-z0-9]/g, "")}'`);
  if (sat.length !== 1 || sat[0].bos !== 1) throw new Error("sunucuda tarif silinmedi: " + JSON.stringify(sat));
});

await dene("silinen-desenle-ders-acilmaz", async () => {
  const q = new URLSearchParams({ cihaz, proje: desenId, adim: "0", devam: "0", platform: "web", surum: "deneme" });
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${q}`);
  const sonuc = await new Promise((ok, red) => {
    const z = setTimeout(() => red(new Error("yanıt gelmedi")), 15000);
    let mesaj = null;
    ws.onmessage = (e) => {
      try {
        const x = JSON.parse(e.data);
        if (x.type === "atolyem.durdu") mesaj = x;
      } catch {}
    };
    ws.onclose = (e) => {
      clearTimeout(z);
      ok({ kod: e.code, mesaj });
    };
  });
  if (sonuc.kod !== 4004 || sonuc.mesaj?.kod !== "desen_yok") throw new Error(JSON.stringify(sonuc));
});

await dene("gunluk-deneme-sinirlari", async () => {
  const yeni = () => "deneme-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
  const gonder = async (c) => {
    const r = await fetch(`${SUNUCU}/api/desen`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz: c, gorseller: ["data:image/jpeg;base64,/9j/4AAQ"] }) });
    return [r.status, (await r.json()).kod];
  };
  await ayar({ desen_cihaz_gunluk: "0" });
  const a = await gonder(yeni());
  await ayar({ desen_cihaz_gunluk: "10", desen_ag_gunluk: "0" });
  const b = await gonder(yeni());
  await ayar({ desen_ag_gunluk: "1000", desen_toplam_gunluk: "0" });
  const c = await gonder(yeni());
  await ayar({ desen_toplam_gunluk: "100000" });
  if (a.join() !== "429,cihaz_tavan" || b.join() !== "429,ag_tavan" || c.join() !== "429,yogun") throw new Error(JSON.stringify({ a, b, c }));
});

await dene("kayit-ve-maliyet", async () => {
  const s = sql("SELECT veri FROM kayit WHERE tur = 'desen' ORDER BY zaman");
  const v = s.map((x) => JSON.parse(x.veri));
  const iyi = v.filter((x) => x.ok && x.adim === 4 && x.maliyet === 0.0213 && x.model === "google/gemini-4-neon");
  const kotu = v.filter((x) => !x.ok);
  if (!iyi.length || !kotu.length) throw new Error("okuma kayıtları eksik: " + JSON.stringify(v.slice(-3)));
});

await dene("ayar-kapaliyken-gizli", async () => {
  await ayar({ desen_acik: "0" });
  await page.reload();
  await page.getByText(/Derse devam et|İLK DERS İÇİN|Projeler/).first().waitFor();
  await orgu();
  await bekle(800);
  if (await page.getByRole("button", { name: /Desenini getir/ }).count()) throw new Error("ayar kapalıyken giriş görünüyor");
  const r = await fetch(`${SUNUCU}/api/desen`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz, gorseller: ["data:image/jpeg;base64,/9j/4AAQ"] }) });
  if (r.status !== 403) throw new Error("kapalıyken sunucu " + r.status);
  await cek("13-kapali");
});

await ayar({ desen_acik: "0", desen_deneme: "1", desen_plan: "usta", desen_gunluk: "5", desen_cihaz_gunluk: "10", desen_ag_gunluk: "6", desen_toplam_gunluk: "300" });
await tarayici.close();
if (hatalar.length) console.log("SAYFA HATALARI:", hatalar.slice(0, 5).join(" | "));
const kalan = sonuclar.filter(([, ok]) => !ok).length;
console.log(`ÖZET: ${sonuclar.length - kalan}/${sonuclar.length} geçti${hatalar.length ? `, ${hatalar.length} sayfa hatası` : ""}. Ekranlar: ${CIKTI}`);
process.exit(kalan || hatalar.length ? 1 : 0);
