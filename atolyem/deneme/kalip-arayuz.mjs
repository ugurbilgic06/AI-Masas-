// 2.1 arayüz denemesi: dikiş atölyesinde "Ölçünle kalıp çıkar", Kalıp ekranı (tür seçimi, ölçü girişi, sınır hatası,
// birim, kâğıt), PDF indirme, "Hocayla dik" ile kişiye özel proje, o projeden canlı ders (dikiş hocası), Projelerim,
// katalogdaki kalıp projesinden Kalıp ekranı ve İngilizce (ABD, inç) akış. Ekranlar çıktı klasörüne yazılır.
// Yerel düzen: vite 5173 → wrangler 8787 → sahte model 8790. Önce: atolyem/deneme/baslat.sh.
// Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/kalip-arayuz.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/kalip`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const MODEL = "http://127.0.0.1:8790/gunluk";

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
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale, permissions: ["camera", "microphone"], acceptDownloads: true });
  const page = await ctx.newPage();
  const ws = [];
  page.on("websocket", (w) => ws.push(w.url()));
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  return { ctx, page, ws };
}
const sekme = (page, i) => page.locator("nav.sekmeler button").nth(i).click();
const metin = (page) => page.evaluate(() => document.body.innerText);
const olcuGir = async (page, degerler) => {
  const kutular = page.locator("label.olcu input");
  for (let i = 0; i < degerler.length; i++) await kutular.nth(i).fill(String(degerler[i]));
};

await ayar({ atolye_durum: "dikis=acik", desen_acik: "1" });
try {
  // ---------- Türkçe ----------
  const { ctx, page, ws } = await yeniSayfa("tr-TR");
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Başlayalım" }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByText("Şu an öne çıkanlar").waitFor();

  // Dikiş atölyesi: kalıp düğmesi, "Kendi ölçünle dik" rafı
  await sekme(page, 1);
  await page.locator("button.at", { hasText: "Dikiş" }).click();
  await page.locator("h1", { hasText: "Dikiş" }).waitFor();
  await bekle(800);
  const masa = await metin(page);
  sonuc("dikiş atölyesinde kalıp düğmesi ve rafı", (await page.locator("button.kalip-dugme").count()) === 1 && masa.includes("Kendi ölçünle dik") && masa.includes("Büzgülü kese"), masa.includes("Kendi ölçünle dik") ? "" : masa.slice(0, 200).replace(/\n/g, " "));
  await cek(page, "dikis-atolyesi", true);

  // Kalıp ekranı: tür seçimi
  await page.locator("button.kalip-dugme").click();
  await page.locator("h1", { hasText: "Ölçünle kalıp çıkar" }).waitFor();
  sonuc("üç kalıp türü", (await page.locator("button.satir.tur").count()) === 3);
  await cek(page, "kalip-turleri");
  await page.locator("button.satir.tur", { hasText: "A kesim lastikli etek" }).click();
  await page.locator("h1", { hasText: "A kesim lastikli etek" }).waitFor();
  sonuc("boş formda düğmeler kapalı, eksik ölçü yazısı", (await page.getByRole("button", { name: /Kalıbı PDF olarak al/ }).isDisabled()) && (await metin(page)).includes("3 ölçü daha gir."));
  await cek(page, "etek-bos", true);

  // Sınır dışı ölçü: kırmızı uyarı
  await olcuGir(page, [20, 96, 58]);
  const uyari = await metin(page);
  sonuc("sınır dışı ölçüde uyarı", uyari.includes("50–130 cm arası olmalı") && uyari.includes("Kırmızı ölçüleri düzelt.") && (await page.locator("label.olcu.hatali").count()) === 1, uyari.match(/\d+–\d+ cm[^\n]*/)?.[0]);
  await cek(page, "etek-hata");
  await olcuGir(page, [70, 96, 58]);
  await bekle(300);
  const sayfaA4 = await page.locator(".bolum-bas", { hasText: "Kâğıt" }).locator("span").innerText();
  await page.locator('.segment[aria-label="Kâğıt"] button', { hasText: "Letter" }).click();
  await bekle(300);
  const sayfaLetter = await page.locator(".bolum-bas", { hasText: "Kâğıt" }).locator("span").innerText();
  sonuc("önizleme ve sayfa sayısı (A4, Letter)", (await page.locator('svg[aria-label="Kalıp parçaları"]').count()) === 1 && /^\d+ sayfa$/.test(sayfaA4) && /^\d+ sayfa$/.test(sayfaLetter), `${sayfaA4} / ${sayfaLetter}`);
  await cek(page, "etek-dolu", true);

  // Birim: inç'e geçince kutular çevrilir, geri dönünce aynı
  await page.locator('.segment[aria-label="Birim"] button', { hasText: "in" }).click();
  const inc = await page.locator("label.olcu input").nth(0).inputValue();
  await page.locator('.segment[aria-label="Birim"] button', { hasText: "cm" }).click();
  const cm = await page.locator("label.olcu input").nth(0).inputValue();
  sonuc("birim çevirme (70 cm ↔ inç)", /^27[.,]5/.test(inc) && /^70/.test(cm), `${inc} in → ${cm} cm`);

  // PDF indirme
  const [indirme] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.getByRole("button", { name: /Kalıbı PDF olarak al/ }).click()]);
  const yol = `${CIKTI}/${indirme.suggestedFilename()}`;
  await indirme.saveAs(yol);
  const pdf = readFileSync(yol);
  sonuc("PDF iniyor", indirme.suggestedFilename() === "atolyem-etek-kalibi.pdf" && pdf.subarray(0, 5).toString() === "%PDF-" && pdf.length > 5000, `${indirme.suggestedFilename()} ${pdf.length} bayt`);

  // Hocayla dik: kişiye özel proje
  await page.getByRole("button", { name: /Hocayla dik/ }).click();
  await page.getByRole("button", { name: /Derse başla/ }).waitFor({ timeout: 15000 });
  const proje = await metin(page);
  sonuc("kişiye özel proje: ölçüler ve adımlar", proje.includes("Bel 70 cm · Basen 96 cm · Boy 58 cm") && proje.includes("Lastiği geçir") && proje.toLocaleLowerCase("tr").includes("ölçüden kalıp"), proje.slice(0, 160).replace(/\n/g, " "));
  sonuc("projede PDF ve ölçü değiştir düğmeleri", (await page.getByRole("button", { name: "Kalıbı PDF olarak al" }).count()) === 1 && (await page.getByRole("button", { name: "Ölçüleri değiştir" }).count()) === 1);
  await cek(page, "etek-proje", true);

  // Ders: dikiş hocası, kalıp projesinin kimliğiyle
  await page.getByRole("button", { name: /Derse başla/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(1500);
  const canli = new URL([...ws].reverse().find((u) => u.includes("/api/canli")) || "ws://x/");
  sonuc("ders kalıp projesiyle açılır", (canli.searchParams.get("proje") || "").startsWith("desen-kp"), canli.searchParams.get("proje") || "");
  const rol = (await modelGunlugu()).reverse().find((s) => s.includes(" rol "));
  sonuc("hoca dikiş hocası", !!rol && rol.includes("ölçüden kalıpla giysi dikimi"), rol ? rol.slice(13, 110) : "");
  await cek(page, "etek-ders");
  await page.getByRole("button", { name: "Dersi bitir" }).first().click();
  await page.getByRole("button", { name: "Ana sayfaya dön" }).first().click();

  // Projelerim'de kalıp projesi
  await sekme(page, 3);
  await bekle(500);
  sonuc("Projelerim'de kalıp projesi", (await metin(page)).includes("A kesim lastikli etek"));

  // Katalogdaki kalıp projesi: "Ölçünle kalıbını çıkar" Kalıp ekranını o türle açar
  await sekme(page, 1);
  await page.locator("button.at", { hasText: "Dikiş" }).click();
  await page.locator(".kart", { hasText: "Büzgülü kese" }).first().click();
  await page.getByRole("button", { name: /Ölçünle kalıbını çıkar/ }).waitFor();
  sonuc("katalog kalıp projesinde ders yerine kalıp düğmesi", (await page.getByRole("button", { name: /Derse başla/ }).count()) === 0);
  await cek(page, "kese-katalog", true);
  await page.getByRole("button", { name: /Ölçünle kalıbını çıkar/ }).click();
  await page.locator("h1", { hasText: "Büzgülü kese" }).waitFor();
  sonuc("kese formu açıldı", (await metin(page)).includes("Kesenin eni"));
  await olcuGir(page, [25, 30]);
  await bekle(300);
  const kese = await metin(page);
  sonuc("kese: tek sayfa ve kumaşa çizim", kese.includes("Tek sayfa") && kese.includes("Kâğıt gerekmez, kumaşa çiz:"), kese.match(/Kâğıt gerekmez[^\n]*/)?.[0] || "");
  await cek(page, "kese-form", true);
  await ctx.close();

  // ---------- İngilizce (ABD, inç) ----------
  {
    const { ctx, page, ws } = await yeniSayfa("en-US");
    await page.goto(ADRES);
    await page.getByRole("button", { name: "Let's begin" }).click();
    await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
    await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
    await page.getByRole("button", { name: "I agree" }).click();
    await bekle(1200);
    await sekme(page, 1);
    await page.locator("button.at", { hasText: "Sewing" }).click();
    await page.locator("button.kalip-dugme").click();
    await page.locator("button.satir.tur", { hasText: "Relaxed-fit T-shirt" }).click();
    await page.locator("h1", { hasText: "Relaxed-fit T-shirt" }).waitFor();
    const birim = await page.locator('.segment[aria-label="Unit"] button[aria-pressed="true"]').innerText();
    const kagit = await page.locator('.segment[aria-label="Paper"] button[aria-pressed="true"]').innerText();
    sonuc("ABD: inç ve Letter varsayılan", birim === "in" && kagit === "Letter", `${birim} / ${kagit}`);
    await olcuGir(page, [38, 27, 17.5, 8]);
    await bekle(400);
    const en = await metin(page);
    sonuc("ABD: kesirli inç ve parçalar", en.includes("Cut 1 on the fold") && /\d+[¼½¾⅛⅜⅝⅞]? in/.test(en) && !en.includes(" cm "), en.match(/Neckband[^\n]*\n?[^\n]*/)?.[0]?.replace(/\n/g, " ") || "");
    await cek(page, "tisort-en", true);
    await page.getByRole("button", { name: /Sew it with your teacher/ }).click();
    await page.getByRole("button", { name: /Start lesson/ }).waitFor({ timeout: 15000 });
    const pe = await metin(page);
    sonuc("ABD: proje inç ve ABD yazımı", /Chest 38 in · Length 27 in · Shoulders 17½ in · Sleeve 8 in/.test(pe) && pe.includes("Set in the sleeves") && !/centre|colour|overlocker/i.test(pe), pe.match(/Chest[^\n]*/)?.[0] || "");
    await cek(page, "tisort-en-proje", true);
    await ctx.close();
  }
} catch (e) {
  sonuc("beklenmeyen hata", false, String((e && e.stack) || e).slice(0, 600));
} finally {
  await ayar({ atolye_durum: "-" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuclar.filter((x) => !x).length;
console.log(`\nÖZET: ${sonuclar.length - kalan}/${sonuclar.length} geçti. Ekranlar: ${CIKTI}`);
process.exit(kalan ? 1 : 0);
