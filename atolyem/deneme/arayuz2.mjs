// My Workshop 2.0 arayüz denemesi: dört sekme, Keşfet akışı, Atölyeler ve "ne yapılır", atölye sayfası, örgü dışı
// atölyede canlı ders (atolye parametresi), Fotoğraftan yap (tarif, emin değil, ütü boncuğu), Projelerim, kaydet,
// geri tuşu ve İngilizce arayüz. Yerel düzen: vite 5173 → wrangler 8787 → sahte model 8790.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/arayuz2.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/arayuz2`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const MODEL = "http://127.0.0.1:8790/gunluk";
// 40×40 düz renk: sahte model bunu "fotoğrafta el işi yok" diye yanıtlar (küçük görsel).
const KUCUK = `${CIKTI}/kucuk.png`;
execFileSync("python3", ["-c", `from PIL import Image; Image.new("RGB", (40, 40), (200, 180, 160)).save(${JSON.stringify(KUCUK)})`]);
const FOTO = `${new URL("../web/projeler/kil-mantar.jpg", import.meta.url).pathname}`;
const KEDI = `${new URL("../web/projeler/amigurumi-cilek.jpg", import.meta.url).pathname}`;

async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const modelGunlugu = async () => (await fetch(MODEL).then((r) => r.text()).catch(() => "")).split("\n");

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuclar = [];
function sonuc(ad, ok, ek = "") {
  sonuclar.push(ok);
  console.log(`${ok ? "GEÇTİ" : "KALDI"} · ${ad}${ek ? " · " + ek : ""}`);
}
let no = 0;
async function cek(page, ad, tam = false) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(350);
  await page.screenshot({ path: `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}.png`, fullPage: tam });
}
async function yeniSayfa(locale) {
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale, permissions: ["camera", "microphone"] });
  const page = await ctx.newPage();
  const ws = [];
  page.on("websocket", (w) => ws.push(w.url()));
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  return { ctx, page, ws };
}
const sekme = (page, i) => page.locator("nav.sekmeler button").nth(i).click();
const metin = (page) => page.evaluate(() => document.body.innerText);

await ayar({ desen_acik: "1", desen_deneme: "20", desen_cihaz_gunluk: "50", desen_ag_gunluk: "1000", atolye_durum: "-", satis_surum: "-" });
try {
  // ---------- Türkçe ----------
  const { ctx, page, ws } = await yeniSayfa("tr-TR");
  await page.goto(ADRES);
  await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: "Başka bir proje seç" }).click();
  await page.getByText("Şu an öne çıkanlar").waitFor();
  await bekle(1500);
  const kartSayisi = await page.locator("article.kart").count();
  sonuc("Keşfet ilk ekran, akış kartları", kartSayisi >= 8, `${kartSayisi} kart`);
  sonuc("dört sekme", (await page.locator("nav.sekmeler button").count()) === 4);
  const ilk = await metin(page);
  sonuc("akışta sahte sayı yok, kaynak yazılı", !/milyon|izlenme|kaydetme/i.test(ilk) && /Kaynak: Pinterest/.test(ilk));
  await cek(page, "kesfet");

  // Kaydet: ilk kart → Projelerim > Kaydedilenler
  await page.locator("article.kart .kutu").first().click();
  await sekme(page, 3);
  await page.getByRole("tab", { name: "Kayıtlı" }).click();
  sonuc("kaydedilen proje Projelerim'de", (await page.locator(".liste .psatir").count()) === 1);

  // Atölyeler ve "ne yapılır"
  await sekme(page, 1);
  await page.getByText("Ne yapmak istiyorsun?").waitFor();
  const atolyeAdlari = await page.locator("button.at b").allInnerTexts();
  sonuc("dokuz atölye", atolyeAdlari.join("|") === "Örgü ve tığ|Nakış|Boncuk ve takı|Kil|Dikiş ve terzilik|Kâğıt|Boya|Mum ve sabun|Deri", atolyeAdlari.join(", "));
  await cek(page, "atolyeler", true);
  await page.locator(".ne-hucre", { hasText: "Takı" }).click();
  await page.getByText("Bütün atölyelerden").waitFor();
  const takiSayisi = await page.locator(".izgara .kart").count();
  sonuc("Takı: atölyeler arası liste", takiSayisi >= 5, `${takiSayisi} proje`);
  await page.getByRole("button", { name: "Geri" }).click();
  sonuc("geri: Atölyeler'e döner", await page.getByText("Ne yapmak istiyorsun?").isVisible());

  // Kil atölyesi → proje → canlı ders (atolye=kil)
  await page.locator("button.at", { hasText: "Kil" }).click();
  await page.locator("h1", { hasText: "Kil" }).waitFor();
  await cek(page, "atolye-kil", true);
  await page.locator(".izgara .kart").first().click();
  await page.getByRole("button", { name: /adımdan devam et|Canlı derse başla/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(1500);
  const canli = new URL(ws.find((u) => u.includes("/api/canli")) || "ws://x/");
  sonuc("kil dersi atölyesiyle açılır", canli.searchParams.get("atolye") === "kil", canli.searchParams.get("proje") || "");
  const rol = (await modelGunlugu()).reverse().find((s) => s.includes(" rol "));
  sonuc("hoca kil atölyesinin hocası", !!rol && /kil/i.test(rol), rol ? rol.slice(13, 100) : "");
  await page.getByRole("button", { name: "Dersi bitir" }).first().click();
  await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();
  sonuc("ders sonundan Keşfet'e", await page.getByText("Şu an öne çıkanlar").isVisible());
  const devamKarti = page.locator("section.devam");
  sonuc("Keşfet'te kaldığın yer: kil projesi", (await devamKarti.count()) === 1 && /Papatya/.test(await devamKarti.innerText()), (await devamKarti.innerText().catch(() => "")).replace(/\n/g, " ").slice(0, 60));

  // Fotoğraftan yap: tarif
  await sekme(page, 2);
  await page.getByText("Hangi atölyede?").waitFor();
  await page.locator(".alt-alan label.kutu").click({ position: { x: 12, y: 18 } });
  await page.locator('input[type=file]:not([capture])').setInputFiles(FOTO);
  await page.getByText("Bunu birlikte yapabiliriz").waitFor({ timeout: 20000 });
  await cek(page, "foto-sonuc", true);
  await page.getByRole("button", { name: "Hocayla başla" }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(1200);
  const canli2 = new URL([...ws].reverse().find((u) => u.includes("/api/canli")) || "ws://x/");
  sonuc("fotoğraftan çıkan tarifle ders", (canli2.searchParams.get("proje") || "").startsWith("desen-") && !canli2.searchParams.get("atolye"));
  const not = (await modelGunlugu()).slice(-40).some((s) => s.includes("foto-notu"));
  sonuc("hocaya fotoğraftan çıkarıldığı söylenir", not);
  await page.getByRole("button", { name: "Dersi bitir" }).first().click();
  await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();

  // Fotoğraftan yap: okunamayan fotoğraf → benzer projeler
  await sekme(page, 2);
  await page.locator('input[type=file]:not([capture])').setInputFiles(KUCUK);
  await page.getByText("Bunu tam okuyamadım").waitFor({ timeout: 20000 });
  const benzer = await page.locator(".psatir").count();
  sonuc("okunamayınca benzer projeler", benzer >= 1, `${benzer} benzer`);
  await cek(page, "foto-olmadi", true);

  // Ütü boncuğu
  await page.getByRole("button", { name: "Geri" }).click();
  await page.locator(".segment button", { hasText: "Boncuk" }).first().click();
  await page.locator("button.mod").click();
  await page.locator('input[type=file]:not([capture])').setInputFiles(KEDI);
  await page.getByText("Fotoğrafından desen çıkardım").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Çok yakın" }).click();
  await bekle(800);
  await page.getByRole("button", { name: "Sıra sıra göster" }).click();
  await cek(page, "piksel-sonuc", true);
  await page.getByRole("button", { name: "Hocayla panoya diz" }).click();
  await page.getByRole("button", { name: /adımdan devam et|Canlı derse başla/ }).waitFor({ timeout: 15000 });
  const pmetin = await metin(page);
  sonuc("ütü boncuğu projesi: desen ve sıra adımları", /Desen/.test(pmetin) && /1-4\. sıralar|1-3\. sıralar/.test(pmetin));
  await cek(page, "piksel-proje", true);

  // Projelerim > Kendi desenlerim
  await page.getByRole("button", { name: "Geri" }).click();
  await page.getByRole("button", { name: "Kapat" }).click().catch(() => {});
  await sekme(page, 3);
  await page.getByRole("tab", { name: "Desenlerim" }).click();
  const kendi = await page.locator(".liste .psatir").count();
  sonuc("Kendi desenlerim: fotoğraftan ve ütü boncuğu", kendi === 2, `${kendi} proje`);
  await page.getByRole("tab", { name: "Devam eden" }).click();
  await cek(page, "projelerim");
  await ctx.close();

  // ---------- İngilizce (ABD) ----------
  {
    const { ctx, page } = await yeniSayfa("en-US");
    await page.goto(ADRES);
    await page.getByRole("button", { name: /Your first crochet/i }).first().click();
    await page.locator(".ekran.proje .alt-alan .dugme").first().click();
    await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
    await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
    await page.getByRole("button", { name: "I agree" }).click();
    await page.getByRole("button", { name: "Choose another project" }).click();
    await page.getByText("Trending now").waitFor();
    await bekle(1500);
    const turkce = (t) => (t.replace(/Türkçe|Türkiye/g, "").match(/[^\n]{0,30}[çğışöüÇĞİŞÖÜ][^\n]{0,30}/g) || []).slice(0, 3).join(" | ");
    let m = await metin(page);
    sonuc("EN Keşfet: Türkçe yok", !turkce(m), turkce(m));
    sonuc("EN Keşfet: ABD yazımı", !/colour|jewellery/i.test(m));
    await cek(page, "en-kesfet");
    await sekme(page, 1);
    await page.getByText("What do you want to make?").waitFor();
    m = await metin(page);
    sonuc("EN Atölyeler: Türkçe yok", !turkce(m), turkce(m));
    sonuc("EN dokuz atölye", (await page.locator("button.at").count()) === 9);
    await cek(page, "en-atolyeler", true);
    await page.locator("button.at").nth(2).click();
    await bekle(800);
    m = await metin(page);
    sonuc("EN boncuk atölyesi: Türkçe yok", !turkce(m), turkce(m));
    await sekme(page, 2);
    await page.getByText("Which workshop?").waitFor();
    m = await metin(page);
    sonuc("EN Fotoğraftan yap: Türkçe yok", !turkce(m), turkce(m));
    await cek(page, "en-foto");
    await sekme(page, 3);
    m = await metin(page);
    sonuc("EN Projelerim: Türkçe yok", !turkce(m), turkce(m));
    await ctx.close();
  }
} finally {
  await ayar({ desen_deneme: "1", desen_cihaz_gunluk: "10", desen_ag_gunluk: "6" }).catch(() => {});
  await tarayici.close();
}
const gecen = sonuclar.filter(Boolean).length;
console.log(`ÖZET: ${gecen}/${sonuclar.length} geçti · ekranlar: ${CIKTI}`);
process.exit(gecen === sonuclar.length ? 0 : 1);
