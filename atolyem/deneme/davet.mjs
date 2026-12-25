// Atölyem arkadaş daveti denemesi (yerel düzen): iki cihaz, kod paylaşma, kod girme, ödül, kurallar.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/davet.mjs
// Denemede davet açılır (davet_sn 600, eşik 5 sn), sonda ayarlar kapalı hâline döner.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const ADRES = "http://127.0.0.1:5173/";
const YEREL = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = `${D}/davet`;
mkdirSync(CIKTI, { recursive: true });

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok, ek });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  return r.status;
}
const api = async (yol, govde) =>
  (await fetch(YEREL + yol, govde ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) } : {})).json();

const t = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
async function sayfa() {
  const ctx = await t.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    permissions: ["camera", "microphone", "clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|ERR_|404/.test(m.text()) && console.log("  KONSOL:", m.text()));
  return { ctx, page };
}
async function gir(page, sureVar = true) {
  await page.goto(ADRES);
  await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  // Süre yetmiyorsa onaydan sonra ders sonu (teklif) açılır.
  await page.getByRole("button", { name: sureVar ? "Başka bir proje seç" : "Ana sayfaya dön" }).first().click();
  await page.getByText("İLK DERS İÇİN").waitFor();
}
const cihazi = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("atolyem") || "{}").cihaz);
const ekran = (page, ad) => page.screenshot({ path: `${CIKTI}/${ad}.png` });

console.log("  ayar:", await ayar({ davet_sn: "600", davet_esik_sn: "5", davet_max: "5", davet_gun: "14" }));
try {
  // A: kodunu alır
  const A = await sayfa();
  await gir(A.page);
  await A.page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await A.page.getByRole("button", { name: /Arkadaşını davet et/ }).click();
  await A.page.locator(".kod").waitFor();
  await bekle(450); // yaprak geçişi bitsin
  await A.page.waitForFunction(() => /^[A-Z2-9]{6}$/.test([...document.querySelectorAll(".kod span")].map((s) => s.textContent).join("")), null, { timeout: 8000 });
  const kod = await A.page.evaluate(() => [...document.querySelectorAll(".kod span")].map((s) => s.textContent).join(""));
  not("A'nın kodu panelde", /^[A-Z2-9]{6}$/.test(kod), kod);
  await ekran(A.page, "1-a-kodum");
  const cA = await cihazi(A.page);
  const metin = await A.page.evaluate(async () => {
    let yakalanan = "";
    navigator.share = undefined;
    const eski = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (m) => ((yakalanan = m), eski(m));
    document.querySelectorAll(".ben .dugme")[0].click();
    await new Promise((r) => setTimeout(r, 400));
    return yakalanan;
  });
  not("paylaşım yazısı kodu ve bağlantıyı içeriyor", metin.includes(kod) && metin.includes("/i/davet"), JSON.stringify(metin.slice(0, 80)) + "…");

  // B: yeni cihaz, ilk açılışta "Davet kodun var mı?"
  const B = await sayfa();
  await gir(B.page);
  const bag = await B.page.getByRole("button", { name: "Davet kodun var mı?" }).isVisible();
  not("yeni cihazın masasında \"Davet kodun var mı?\"", bag);
  await ekran(B.page, "2-b-masa");
  await B.page.getByRole("button", { name: "Davet kodun var mı?" }).click();
  await bekle(450);
  await B.page.getByRole("textbox", { name: "Davet kodu" }).fill("yanlış1");
  await B.page.getByRole("button", { name: "Kullan" }).click().catch(() => {});
  await bekle(300);
  const ilkHata = await B.page.locator(".mesaj.hata").innerText().catch(() => "");
  not("geçersiz karakterli kod reddedilir", /bulunamadı/.test(ilkHata), ilkHata);
  await B.page.getByRole("textbox", { name: "Davet kodu" }).fill("ZZZZZZ");
  const temizlendi = (await B.page.locator(".mesaj.hata").count()) === 0;
  not("yazmaya başlayınca eski hata kalkar", temizlendi);
  await B.page.getByRole("button", { name: "Kullan" }).click();
  await B.page.locator(".mesaj.hata").waitFor({ timeout: 5000 });
  const yok = await B.page.locator(".mesaj.hata").innerText();
  not("olmayan kod reddedilir", /bulunamadı/.test(yok), yok);
  await B.page.getByRole("textbox", { name: "Davet kodu" }).fill(kod.toLowerCase().split("").join(" "));
  await ekran(B.page, "3-b-kod-gir");
  await B.page.getByRole("button", { name: "Kullan" }).click();
  await B.page.locator(".gir .mesaj").waitFor({ timeout: 5000 });
  const kabul = await B.page.locator(".gir .mesaj").innerText();
  not("küçük harf ve boşluklu kod kabul edilir", /kabul edildi/.test(kabul), kabul);
  await ekran(B.page, "4-b-kabul");
  const cB = await cihazi(B.page);
  let dB = await api(`/api/davet?cihaz=${cB}`);
  not("B: kod kaydı bekliyor", dB.girdigi === "bekliyor" && dB.girebilir === false, `girdigi=${dB.girdigi}`);

  // Kurallar: ikinci kez, kendi kodu, karşılıklı
  const ikinci = await api("/api/davet", { cihaz: cB, kod });
  not("aynı cihaz ikinci kez kod giremez", !ikinci.ok && /zaten/.test(ikinci.neden), ikinci.neden);
  const kendi = await api("/api/davet", { cihaz: cA, kod });
  not("kendi kodu geçmez", !kendi.ok && /Kendi/.test(kendi.neden), kendi.neden);
  const kodB = (await api(`/api/davet?cihaz=${cB}`)).kod;
  const karsi = await api("/api/davet", { cihaz: cA, kod: kodB });
  not("karşılıklı davet geçmez", !karsi.ok && /Davet ettiğin/.test(karsi.neden), karsi.neden);

  // B derse girer, eşiği (5 sn) geçer, dersi bitirir: ikisine 10 dk
  const hakA0 = (await api(`/api/durum?cihaz=${cA}`)).hak_sn;
  await B.page.keyboard.press("Escape").catch(() => {});
  await B.page.getByRole("button", { name: "Kapat" }).first().click();
  await B.page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await B.page.getByRole("button", { name: /adımdan devam et|Canlı derse başla/ }).click();
  await B.page.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(1200);
  await B.page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await B.page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(9000);
  await B.page.getByRole("button", { name: "Dersi bitir" }).click();
  await B.page.getByText(/Ders bitti/i).first().waitFor();
  const toast = await B.page.getByText(/Davet ödülün geldi/).waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  not("B'ye ödül duyurusu", toast);
  await ekran(B.page, "5-b-odul");
  dB = await api(`/api/durum?cihaz=${cB}`);
  const dA = await api(`/api/durum?cihaz=${cA}`);
  not("B'nin hakkı 600 + 600 sn", dB.hak_sn === 1200, `hak_sn=${dB.hak_sn}`);
  not("A'nın hakkı 600 sn arttı", dA.hak_sn === hakA0 + 600, `${hakA0} → ${dA.hak_sn}`);

  // A uygulamayı yeniden açınca ödülü görür, sayaç 1/5
  await A.page.reload();
  const toastA = await A.page.getByText(/Davet ödülün geldi/).waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  not("A'ya ödül duyurusu (bir kez)", toastA);
  await A.page.reload();
  await bekle(2500);
  const tekrar = await A.page.getByText(/Davet ödülün geldi/).isVisible();
  not("duyuru ikinci açılışta tekrarlanmaz", !tekrar);
  await A.page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await A.page.getByRole("button", { name: /Arkadaşını davet et/ }).click();
  await A.page.getByText("1/5 DAVET").waitFor({ timeout: 5000 });
  await bekle(450);
  not("A'nın panelinde 1/5", true);
  await ekran(A.page, "6-a-1-5");

  // Süre biten yeni cihaz: ders sonunda davet düğmesi
  await ayar({ ucretsiz_sn: "10" });
  const C = await sayfa();
  await gir(C.page, false);
  await C.page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await C.page.getByRole("button", { name: /adımdan devam et|Canlı derse başla/ }).click();
  await C.page.getByText("Deneme süren bitti.").waitFor({ timeout: 8000 });
  const davetDugme = await C.page.getByRole("button", { name: "Arkadaşını davet et" }).isVisible();
  not("süre bitince ders sonunda \"Arkadaşını davet et\"", davetDugme);
  await ekran(C.page, "7-c-kota");
  await ayar({ ucretsiz_sn: "600" });

  // Davet kapalıyken hiçbir yerde görünmez
  await ayar({ davet_sn: "0" });
  await C.page.reload();
  await C.page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await bekle(400);
  const gorunur = await C.page.getByRole("button", { name: /Arkadaşını davet et/ }).count();
  not("davet kapalıyken Hesap'ta satır yok", gorunur === 0);
  const kapali = await api("/api/davet", { cihaz: await cihazi(C.page), kod });
  not("davet kapalıyken kod kullanılamaz", !kapali.ok && kapali.acik === false, kapali.neden);
  for (const x of [A, B, C]) await x.ctx.close();
} catch (e) {
  not("davet akışı", false, e.message.split("\n")[0]);
}
console.log("  ayar geri:", await ayar({ davet_sn: "0", davet_esik_sn: "120", ucretsiz_sn: "600" }));
await t.close();
const gecen = sonuc.filter((s) => s.ok).length;
console.log(`ÖZET: ${gecen} / ${sonuc.length} geçti · ekranlar: ${CIKTI}`);
process.exit(gecen === sonuc.length ? 0 : 1);
