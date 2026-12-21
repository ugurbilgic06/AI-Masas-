// Yarım kalan tarif hatırlatması denemesi: ders sonunda bir kez sorulur, izin verilirse telefonda bildirim
// kurulur, ders başında beklenen hatırlatma kalkar ve ders sonunda yenisi kurulur, Hesap'taki anahtar
// açıp kapatır, izin reddi ve "Gerek yok" bir daha sormaz, tarayıcıda (bildirim eklentisi yokken) hiç görünmez.
// Bildirim eklentisi sahtedir: kurulan ve kaldırılan bildirimleri localStorage'a yazar.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/hatirlatma.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const CIKTI = process.argv[2] || `${D}/hatirlatma`;
mkdirSync(CIKTI, { recursive: true });
const ADRES = "http://127.0.0.1:5173/";

const tarayici = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${D}/kamera.y4m`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});

// Sahte LocalNotifications: durum her sayfa yüklemesinde localStorage'dan okunur.
function sahteBildirim() {
  const A = "sahte-bildirim";
  const oku = () => JSON.parse(localStorage.getItem(A) || '{"izin":"prompt","istek":"granted","kurulan":[],"iptal":0,"sorulan":0}');
  const yaz = (d) => localStorage.setItem(A, JSON.stringify(d));
  globalThis.Capacitor = {
    Plugins: {
      LocalNotifications: {
        async checkPermissions() {
          return { display: oku().izin };
        },
        async requestPermissions() {
          const d = oku();
          d.sorulan++;
          d.izin = d.istek;
          yaz(d);
          return { display: d.izin };
        },
        async schedule(o) {
          const d = oku();
          if (d.izin !== "granted") throw new Error("izin yok");
          d.kurulan.push(o.notifications.map((n) => ({ ...n, at: new Date(n.schedule.at).getTime(), allowWhileIdle: n.schedule.allowWhileIdle })));
          yaz(d);
          return { notifications: o.notifications.map((n) => ({ id: n.id })) };
        },
        async cancel(o) {
          const d = oku();
          d.iptal += o.notifications.length;
          yaz(d);
        },
      },
    },
  };
}

async function baglam(eklentili) {
  const ctx = await tarayici.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    permissions: ["camera", "microphone"],
  });
  if (eklentili) await ctx.addInitScript(sahteBildirim);
  return ctx;
}

const hatalar = [];
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuclar = [];
let page;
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
const bildirim = () => page.evaluate(() => JSON.parse(localStorage.getItem("sahte-bildirim") || "null"));
const kayit = () => page.evaluate(() => JSON.parse(localStorage.getItem("sofrato")));
async function cek(ad) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(400);
  await page.screenshot({ path: `${CIKTI}/${ad}.png` });
}
function esit(a, b, ne) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${ne}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
}

// Kayıt ve ilerleme: çilekte 4. adımdayız (3 adım tamam).
async function hazirla(ctx) {
  page = await ctx.newPage();
  page.on("pageerror", (e) => hatalar.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && hatalar.push(m.text()));
  await page.goto(ADRES);
  await page.getByRole("button", { name: "Başlayalım" }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  // İlk açılışın 3. ve 4. adımı: şef seçimi ve mutfak profili (rıza en sonda kaydedilir).
  await page.getByRole("button", { name: /^Devam et$/ }).click();
  await page.getByRole("button", { name: /^Mutfağa geç$/ }).click();
  await page.getByText("İLK DERS İÇİN").waitFor();
  await page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem("sofrato"));
    k.ilerleme = { "amigurumi-cilek": { adim: 3, tamam: [0, 1, 2], son: Date.now() - 86400e3 } };
    k.son_tarif = "amigurumi-cilek";
    localStorage.setItem("sofrato", JSON.stringify(k));
  });
  await page.reload();
  await page.getByRole("button", { name: /Derse devam et/ }).waitFor();
}

// Kısa bir ders: masadan ya da ders sonundan başlar, birkaç saniye sonra biter.
async function kisaDers(dugme) {
  await page.getByRole("button", { name: dugme }).first().click();
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(2500);
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
}

// ---------- 1. mağaza uygulaması (sahte bildirim eklentisi) ----------
const ctx = await baglam(true);
await hazirla(ctx);

await dene("ders-sonunda-sorulur", async () => {
  await kisaDers(/Derse devam et/);
  await page.getByText("Kaldığın yeri hatırlatayım mı?").waitFor({ timeout: 4000 });
  const metin = await page.locator(".hatirlat p").innerText();
  if (!/^(Bugün|Yarın) \d{2}\.\d{2} civarında telefonuna kısa bir bildirim gelir\./.test(metin)) throw new Error("metin: " + metin);
  esit((await bildirim())?.sorulan ?? 0, 0, "izin sorulmadan önce");
  await cek("1-soru");
});

await dene("hatirlat-izin-ve-kurulum", async () => {
  const simdi = await page.evaluate(() => Date.now());
  await page.getByRole("button", { name: "Hatırlat", exact: true }).click();
  await page.getByText(/hatırlatacağım\./).waitFor({ timeout: 4000 });
  const b = await bildirim();
  esit(b.sorulan, 1, "izin bir kez soruldu");
  esit(b.kurulan.length, 1, "kurulan bildirim");
  const n = b.kurulan[0][0];
  esit([n.id, n.title, n.isExactNotification, n.allowWhileIdle], [4101, "Sofrato", false, true], "bildirim alanları");
  if (!/^Minik çilek yarım kaldı: \d+ adım daha\. Kaldığın yerden devam etmek için dokun\.$/.test(n.body)) throw new Error("gövde: " + n.body);
  // Sayfanın saat dilimindeki kuralla karşılaştır
  const beklenen = await page.evaluate((s) => {
    const simdi = new Date(s);
    if (simdi.getHours() < 5) {
      const x = new Date(simdi);
      x.setHours(10, 0, 0, 0);
      return x.getTime();
    }
    const z = new Date(simdi.getTime() + 864e5);
    z.setSeconds(0, 0);
    if (z.getHours() < 10) z.setHours(10, 0);
    else if (z.getHours() >= 21) z.setHours(20, 0);
    return z.getTime();
  }, simdi);
  if (Math.abs(n.at - beklenen) > 61e3) throw new Error(`saat ${new Date(n.at).toISOString()} != ${new Date(beklenen).toISOString()}`);
  esit((await kayit()).hatirlatma, true, "kayıt");
  await cek("2-kuruldu");
});

await dene("ders-basinda-kalkar-sonunda-yenilenir", async () => {
  const once = await bildirim();
  await page.getByRole("button", { name: "Derse dön" }).click();
  await page.getByRole("button", { name: /Şefi çağır/ }).waitFor();
  const ders = await bildirim();
  if (ders.iptal <= once.iptal) throw new Error("ders başında iptal yok");
  esit(ders.kurulan.length, once.kurulan.length, "ders sırasında kurulum");
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(2500);
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
  await bekle(500);
  const son = await bildirim();
  esit(son.kurulan.length, once.kurulan.length + 1, "ders sonunda yeni kurulum");
  esit(son.sorulan, 1, "izin yeniden sorulmadı");
  if (await page.getByText("Kaldığın yeri hatırlatayım mı?").count()) throw new Error("ikinci kez soruldu");
});

await dene("hesap-anahtari", async () => {
  await page.getByRole("button", { name: "Masaya dön" }).first().click();
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  const anahtar = page.getByRole("switch", { name: /Yarım kalan tarifi hatırlat/ });
  await anahtar.waitFor();
  esit(await anahtar.getAttribute("aria-checked"), "true", "açık başlar");
  await cek("3-hesap-acik");
  const once = await bildirim();
  await anahtar.click();
  await page.waitForFunction(() => document.querySelector('[role=switch][aria-checked="false"]') && JSON.parse(localStorage.getItem("sofrato")).hatirlatma === false);
  const kapali = await bildirim();
  if (kapali.iptal <= once.iptal) throw new Error("kapatınca iptal yok");
  await anahtar.click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("sofrato")).hatirlatma === true);
  await bekle(300);
  const acik = await bildirim();
  esit(acik.kurulan.length, kapali.kurulan.length + 1, "açınca son yarım tarif için kurulum");
  esit(acik.kurulan.at(-1)[0].body.startsWith("Minik çilek"), true, "son tarif");
  esit(await anahtar.getAttribute("aria-checked"), "true", "yeniden açık");
});

await dene("gerek-yok-bir-daha-sormaz", async () => {
  await page.getByRole("dialog").getByRole("button", { name: "Kapat", exact: true }).click();
  await bekle(300);
  await page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem("sofrato"));
    delete k.hatirlatma;
    localStorage.setItem("sofrato", JSON.stringify(k));
  });
  await page.reload();
  const once = await bildirim();
  await kisaDers(/Derse devam et/);
  await page.getByRole("button", { name: "Gerek yok" }).click();
  await page.locator(".hatirlat").waitFor({ state: "detached", timeout: 3000 });
  esit((await kayit()).hatirlatma, false, "kayıt");
  esit((await bildirim()).kurulan.length, once.kurulan.length, "kurulum yok");
  await page.getByRole("button", { name: "Derse dön" }).click();
  await page.getByRole("button", { name: /Şefi çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(2500);
  await page.getByRole("button", { name: "Dersi bitir" }).click();
  await page.getByText(/Ders bitti/i).first().waitFor();
  await bekle(500);
  if (await page.getByText("Kaldığın yeri hatırlatayım mı?").count()) throw new Error("yeniden soruldu");
  esit((await bildirim()).kurulan.length, once.kurulan.length, "kapalıyken kurulum yok");
});

await dene("izin-reddi", async () => {
  await page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem("sofrato"));
    delete k.hatirlatma;
    localStorage.setItem("sofrato", JSON.stringify(k));
    const b = JSON.parse(localStorage.getItem("sahte-bildirim"));
    b.izin = "prompt";
    b.istek = "denied";
    localStorage.setItem("sahte-bildirim", JSON.stringify(b));
  });
  await page.reload();
  const once = await bildirim();
  await kisaDers(/Derse devam et/);
  await page.getByRole("button", { name: "Hatırlat", exact: true }).click();
  await page.getByText(/Bildirim izni kapalı\./).waitFor({ timeout: 4000 });
  await cek("4-izin-reddi");
  esit((await kayit()).hatirlatma, false, "kayıt");
  esit((await bildirim()).kurulan.length, once.kurulan.length, "kurulum yok");
  // Hesap'ta açmayı denerse telefon sormaz; ayarları anlatan satır çıkar.
  await page.getByRole("button", { name: "Masaya dön" }).first().click();
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await page.getByRole("switch", { name: /Yarım kalan tarifi hatırlat/ }).click();
  await page.getByText("Bildirim izni kapalı: telefonun ayarlarından açabilirsin.").waitFor({ timeout: 3000 });
  esit(await page.getByRole("switch", { name: /Yarım kalan tarifi hatırlat/ }).getAttribute("aria-checked"), "false", "kapalı kalır");
  await cek("5-hesap-izin-kapali");
});

await dene("verileri-silince-kalkar", async () => {
  await page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem("sofrato"));
    k.hatirlatma = true;
    localStorage.setItem("sofrato", JSON.stringify(k));
  });
  await page.reload();
  const once = await bildirim();
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await page.getByRole("button", { name: "Verilerimi sil" }).click();
  await page.getByRole("button", { name: /Emin misin/ }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("sofrato") || "{}").hatirlatma === undefined, null, { timeout: 5000 });
  if ((await bildirim()).iptal <= once.iptal) throw new Error("silince iptal yok");
});
await ctx.close();

// ---------- 2. tarayıcı (bildirim eklentisi yok) ----------
const ctx2 = await baglam(false);
await hazirla(ctx2);
await dene("tarayicida-gorunmez", async () => {
  await kisaDers(/Derse devam et/);
  await bekle(400);
  if (await page.getByText("Kaldığın yeri hatırlatayım mı?").count()) throw new Error("tarayıcıda soruldu");
  await page.getByRole("button", { name: "Masaya dön" }).first().click();
  await page.getByRole("button", { name: "Hesap ve ayarlar" }).click();
  await page.getByRole("switch", { name: /Kulaklıkla/ }).waitFor();
  if (await page.getByRole("switch", { name: /Yarım kalan tarifi hatırlat/ }).count()) throw new Error("tarayıcıda anahtar var");
});
await ctx2.close();

if (hatalar.length) console.log("SAYFA HATALARI:\n" + hatalar.join("\n"));
const gecen = sonuclar.filter((x) => x[1]).length;
console.log(`ÖZET: ${gecen} / ${sonuclar.length} geçti${hatalar.length ? `, ${hatalar.length} sayfa hatası` : ""}`);
await tarayici.close();
process.exit(gecen === sonuclar.length && !hatalar.length ? 0 : 1);
