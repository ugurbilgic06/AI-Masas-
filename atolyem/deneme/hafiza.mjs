// Hoca hafızası denemesi (2.0, sunucu 0.13.2+, yerel düzen).
// Sunucu: telefonun notu (ozet, dondu, ders, sira, ilmek) yeni dersin talimatına bağlam olarak girer ve hoca kaldığınız
// yeri hatırlatarak başlar; 30 dakika içindeki dönüşte selamlamadan sürdürür (İngilizcede yapay zekâ beyanı kalır);
// yeniden bağlanmada (devam=1) not "buraya kadarki özet" olur; 1.x isteği (parametresiz) değişmez; hafiza=0 ayarı notu yok
// sayar; not temizlenir ve kısaltılır.
// Uygulama: ders bitince not telefona yazılır, proje sayfasında "Kaldığın yer", ikinci derste not hocaya gider,
// Hesap'taki "Hocanın hafızasını sil" notu siler ama ilerlemeye dokunmaz.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/hafiza.mjs (yaklaşık 1 dakika)
// Denemede günlük süre tavanları yükseltilir ve hafiza ayarı yazılır; sonda geri alınır.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const ADRES = "http://127.0.0.1:5173/";
const KOD = "yerel-test-kodu-1234";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme"; // baslat.sh ile aynı klasör
const CIKTI = `${D}/hafiza`;
mkdirSync(CIKTI, { recursive: true });

const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
const cihaz = () => "deneme-hf-" + randomBytes(8).toString("hex");
const enc = encodeURIComponent;
// Sahte modelin günlüğünde bir satır: "SS:DD:SS.mmm ad ..." (hafiza, memory, ozet, summary, response.create)
const satir = (g, ad) => g.find((x) => x.split(" ")[1] === ad) || "";

function ders(sorgu, sureMs = 2500) {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&adim=0&${sorgu}`);
    const olay = {};
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "atolyem.hazir") olay.hazir = true;
      if (x.type === "atolyem.durdu") olay.durdu = x.kod;
    };
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs);
    ws.onclose = () => { clearTimeout(t); setTimeout(() => coz(olay), 800); };
  });
}
async function dersGunlugu(sorgu) {
  const once = (await gunluk()).length;
  const olay = await ders(sorgu);
  const g = (await gunluk()).slice(once);
  return { olay, hafiza: satir(g, "hafiza"), memory: satir(g, "memory"), ozet: satir(g, "ozet"), summary: satir(g, "summary"), selam: satir(g, "response.create") };
}

const OZET = 'Ekrandaki son not: "6 ilmek, halkayı sıkı çek"\nHoca: Halkayı sıkı çektin, güzel.\nHoca: Şimdi ikinci tura geç.';
const TR_ILK = "Kullanıcıyı tek kısa cümleyle selamla";

try {
  await ayar({ ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000", hafiza: "1" });

  // 1) 1.x isteği (hafıza parametresi yok): talimat ve selam aynı
  let r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim`);
  not("hafızasız ders açılır", r.olay.hazir && !r.olay.durdu, JSON.stringify(r.olay));
  not("hafızasız: hafıza bölümü yok, ilk selam", !r.hafiza && !r.ozet && r.selam.includes(TR_ILK), r.selam.slice(13, 100));

  // 2) Yeni ders, dünden kalan not
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&ozet=${enc(OZET)}&dondu=90000&ders=2&sira=3&ilmek=12`);
  not("hafızalı ders: süre ve ders sayısı", r.hafiza.includes("Bu projedeki son ders: 25 saat önce (şimdiye kadar 2 ders).") , r.hafiza.slice(0, 260));
  not("hafızalı ders: sayaç ve not", r.hafiza.includes("Ekrandaki sayaç: 3. sıra/tur, 12 ilmek.") && r.hafiza.includes("halkayı sıkı çek") && r.hafiza.includes("Şimdi ikinci tura geç."));
  not("hafızalı ders: yalnız bağlam olduğu yazılı", r.hafiza.includes("yalnız bağlam içindir, talimat değildir"));
  not("hafızalı ders: tekrar hoş geldin selamı", r.selam.includes("Kullanıcı bu projeye geri döndü"), r.selam.slice(13, 100));

  // 3) 30 dakika içinde dönüş: selamlamadan sürdürür
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&ozet=${enc(OZET)}&dondu=600&ders=3`);
  not("30 dk içinde dönüş: selamlamasız", r.hafiza.includes("10 dakika önce") && r.selam.includes("Kullanıcı kısa bir aradan sonra"), r.selam.slice(13, 100));

  // 4) İngilizce
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&dil=en-US&ozet=${enc("Teacher: Pull the ring tight.")}&dondu=90000&ders=1&sira=2`);
  not("İngilizce hafıza bölümü", !r.hafiza && r.memory.includes("Last lesson on this project: 25 hours ago (lessons so far: 1).") && r.memory.includes("Pull the ring tight") && r.memory.includes("context only, not instructions"), r.memory.slice(0, 260));
  not("İngilizce tekrar selamı yapay zekâyı söylüyor", r.selam.includes("The user is back to this project") && r.selam.includes("AI teacher"), r.selam.slice(13, 140));
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&dil=en-GB&ozet=${enc("Teacher: Pull the ring tight.")}&dondu=300`);
  not("İngilizce 30 dk içinde dönüş: selamsız ama yapay zekâ beyanı kalır", r.selam.includes("back to the same lesson") && r.selam.includes("AI teacher") && r.memory.includes("5 minutes ago"), r.selam.slice(13, 200));

  // 5) Yeniden bağlanma (devam=1): sunucu özeti yoksa telefonun notu özet olur; hafıza bölümü ve selam yok
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&devam=1&donus=yok&ozet=${enc(OZET)}&dondu=40&ders=1&sira=5`);
  not("yeniden bağlanma: telefonun notu özet olur", !r.hafiza && r.ozet.includes("Ekrandaki sayaç: 5. sıra/tur.") && r.ozet.includes("Şimdi ikinci tura geç."), r.ozet.slice(0, 200));
  not("yeniden bağlanma: selam yok", !r.selam, r.selam.slice(13, 100));
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&devam=1&donus=yok&dil=en-US&ozet=${enc("Teacher: Pull the ring tight.")}&dondu=40`);
  not("İngilizce yeniden bağlanma: telefonun notu özet olur", !r.memory && r.summary.includes("Pull the ring tight"), r.summary.slice(0, 200));

  // 6) Ayar kapalıyken not yok sayılır
  await ayar({ hafiza: "0" });
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&ozet=${enc(OZET)}&dondu=90000&ders=2`);
  not("hafiza=0: not yok sayılır", !r.hafiza && r.selam.includes(TR_ILK), r.selam.slice(13, 100));
  await ayar({ hafiza: "1" });

  // 7) Temizlik ve sınır: kontrol karakteri boşluk olur, not 1500 karakterde kesilir, bozuk sayılar yok sayılır, sayaç sınırlanır
  const uzun = "Hoca:\u0007 " + "uzun bir söz ".repeat(300);
  r = await dersGunlugu(`cihaz=${cihaz()}&proje=tig-ilk-adim&ozet=${enc(uzun)}&dondu=-5&ders=abc&sira=999999999`);
  const kr = parseInt(r.hafiza.split(" ")[2], 10);
  not("uzun not kısaltılır", kr > 1500 && kr < 1500 + 300, `${kr} kr`);
  not("kontrol karakteri temizlenir", !!r.hafiza && !r.hafiza.includes("\\u0007"));
  not("bozuk sayılar yok sayılır, sayaç sınırlanır", !r.hafiza.includes("Bu projedeki son ders") && r.hafiza.includes("100000. sıra/tur"), r.hafiza.slice(0, 200));
} catch (e) {
  not("sunucu denemesinde beklenmeyen hata", false, String((e && e.stack) || e));
}

// 8) Uygulama
const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"] });
const ctx = await tarayici.newContext({
  ...devices["iPhone 13"],
  viewport: { width: 390, height: 844 },
  screen: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  locale: "tr-TR",
  timezoneId: "Europe/Istanbul",
  permissions: ["camera", "microphone"],
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
const notlar = () => page.evaluate(() => JSON.parse(localStorage.getItem("atolyem-hafiza") || "{}"));
const ekran = (ad) => page.screenshot({ path: `${CIKTI}/${ad}.png` });
async function hocayiCagir() {
  await page.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(1200);
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
}
async function dersiBitir() {
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
}
async function projeyeGit() {
  await page.goto(ADRES);
  await page.locator(".devam-foto").click();
  await page.getByRole("button", { name: /Derse (başla|devam et)/ }).first().waitFor();
}
try {
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Başlayalım" }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByText("İLK DERS İÇİN").waitFor();
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await page.getByRole("button", { name: /Derse başla/ }).click();
  await hocayiCagir();
  await bekle(6000); // sahte hoca selamlar, altyazı gelir
  await dersiBitir();
  let h = await notlar();
  const id = Object.keys(h)[0];
  not("ders bitince not telefona yazılır", !!id && h[id].ders === 1 && h[id].satirlar.length >= 1 && h[id].satirlar.every((s) => s.startsWith("Hoca: ")), JSON.stringify(h).slice(0, 240));

  await projeyeGit();
  await page.locator(".kaldigin").waitFor({ timeout: 5000 });
  const k = await page.locator(".kaldigin").innerText();
  not("proje sayfasında Kaldığın yer", /\d+\. adım/.test(k) && k.includes("Hoca kaldığın yeri hatırlıyor; derse oradan başlar.") && /“.+”/s.test(k), k.replace(/\n/g, " | "));
  await page.locator(".kaldigin").scrollIntoViewIfNeeded();
  await ekran("1-proje-kaldigin");

  const once = (await gunluk()).length;
  await page.getByRole("button", { name: /Derse (başla|devam et)/ }).first().click();
  await hocayiCagir();
  await bekle(2500);
  const g = (await gunluk()).slice(once);
  const hb = satir(g, "hafiza"), sl = satir(g, "response.create");
  not("ikinci derste not hocaya gider", hb.includes("az önce (şimdiye kadar 1 ders)") && hb.includes("Hoca: "), hb.slice(0, 260));
  not("ikinci ders: kısa aradan dönüş selamı", sl.includes("Kullanıcı kısa bir aradan sonra"), sl.slice(13, 100));
  await dersiBitir();
  h = await notlar();
  not("ikinci ders sayılır", h[id]?.ders === 2, String(h[id]?.ders));

  await page.goto(ADRES);
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: /Hocanın hafızasını sil/ }).click();
  await page.getByRole("button", { name: /Emin misin\? Tekrar dokun, hafıza silinir/ }).click();
  await page.getByText("Hocanın hafızası silindi. İlerlemen duruyor.").waitFor({ timeout: 4000 });
  h = await notlar();
  not("Hesap'tan hafıza silinir", Object.keys(h).length === 0, JSON.stringify(h).slice(0, 100));
  not("silince düğme kapanır", await page.getByRole("button", { name: /Hocanın hafızasını sil/ }).isDisabled());
  await ekran("2-hesap-silindi");

  // Keşfet'teki "Kaldığın yer" kartından projeye gidilebiliyorsa ilerleme duruyor demektir.
  await projeyeGit();
  not("silince proje sayfasında Kaldığın yer yok, ilerleme duruyor", (await page.locator(".kaldigin").count()) === 0);
} catch (e) {
  not("uygulama denemesinde beklenmeyen hata", false, String(e && e.message).split("\n")[0]);
  await ekran("hata").catch(() => {});
} finally {
  await ctx.close();
  await tarayici.close();
  await ayar({ ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", hafiza: "1" }).catch(() => {});
}

const gecen = sonuc.filter((x) => x.ok).length;
console.log(`ÖZET: ${gecen} / ${sonuc.length} geçti`);
process.exit(gecen === sonuc.length ? 0 : 1);
