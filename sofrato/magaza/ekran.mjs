// Sofrato mağaza ekranları: yerel deneme düzeninden (önce sofrato/deneme/baslat.sh) 3x ekran görüntüleri.
// Kamera, tasarim/gorsel'deki mutfak fotoğraflarıyla beslenir (görselde "temsilîdir" notu var). Şefin sözü sahte
// modelden değil bu betikten yazılır, böylece görüntüdeki tencereyle uyuşur. Ekran iPhone gibi 390×844 nokta; üstte 54,
// altta 34 noktalık güvenli alan (uygulamanın --ust/--alt değişkenleri) açılır, gorsel.mjs durum çubuğunu ve ev çizgisini
// bu alanlara çizer.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/magaza/ekran.mjs [--dil=en] [--ekran=canli,dolap]
//   → /tmp/sofrato-magaza/<dil>/*.png
import { createRequire } from "node:module";
import { mkdirSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const GORSEL = join(BURASI, "../tasarim/gorsel");
const EN = process.argv.includes("--dil=en");
const DIL = EN ? "en" : "tr";
const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const D = process.env.SOFRATO_MAGAZA || "/tmp/sofrato-magaza";
const CIKTI = join(D, DIL);
const ARAC = join(D, "arac");
mkdirSync(CIKTI, { recursive: true });
mkdirSync(ARAC, { recursive: true });
const SADECE = (process.argv.find((a) => a.startsWith("--ekran=")) || "").slice(8).split(",").filter(Boolean);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

/** Kamera görüntüsü: fotoğraftan 5 karelik y4m (Chromium'un sahte kamerası bunu döndürür). */
function kamera(ad) {
  const y4m = join(ARAC, `${ad}.y4m`);
  if (!existsSync(y4m)) execFileSync("ffmpeg", ["-v", "error", "-y", "-loop", "1", "-i", join(GORSEL, `${ad}.jpg`), "-frames:v", "5", "-r", "5", "-vf", "scale=864:1152,format=yuv420p", y4m]);
  return y4m;
}

// Haftalık menü haftanın ilk gününde çekilir (İngilizcede pazar, Türkçede pazartesi): bütün günler görünür.
const GUN = EN ? [2027, 0, 10] : [2027, 0, 11];
const hafta = (yemekler) =>
  Object.fromEntries(yemekler.map((y, i) => [new Date(Date.UTC(GUN[0], GUN[1], GUN[2] + i)).toISOString().slice(0, 10), [y]]));

const EKRANLAR = [
  {
    ad: "canli",
    kamera: EN ? "mutfak-antrikot" : "mutfak-menemen",
    tarif: EN ? "tereyagli-antrikot" : "menemen",
    adim: 3,
    sure: 8 * 60 + 40,
    soz: EN ? "Beautiful crust. Lower the heat a little and keep spooning the butter over the steak." : "Domates tam kıvamında. Ateşi kıs, yumurtaları tavaya kır, 2-3 dakika yeter.",
  },
  {
    ad: "bekleme",
    kamera: "mutfak-corba",
    tarif: "mercimek-corbasi",
    adim: 4,
    zaman: { dk: 20, kalan: 18 * 60 + 42, etiket: EN ? "Soup on low heat" : "Çorba kısık ateşte" },
  },
  // Yemek fotoğrafından tarif: fotoğraf seçilir, okuma yanıtı katalogdaki aynı yemekten kurulur (model çağrılmaz).
  { ad: "gor", foto: "tarif-tavuklu-pad-thai.jpg", yemek: "tavuklu-pad-thai" },
  {
    ad: "dolap",
    dolap: EN ? ["eggs", "tomatoes", "bell pepper", "spaghetti", "garlic", "smoked beef", "parmesan", "parsley"] : ["yumurta", "domates", "biber", "makarna", "sarımsak", "pastırma", "parmesan", "maydanoz"],
    basla: "#eslesme-baslik",
  },
  { ad: "tarif", tarifAc: EN ? "carbonara" : "karniyarik", adimAc: 2, basla: "#adim-baslik" },
  { ad: "plan", git: "plan", saat: new Date(...GUN, 12).getTime(), basla: ".bolumler", kayit: { plan: hafta(EN ? ["firinda-butun-tavuk", "carbonara", "tavuk-tikka-masala", "mercimek-corbasi", "mantarli-risotto", "ev-pizzasi", "citir-derili-levrek"] : ["mercimek-corbasi", "karniyarik", "tavuk-sote", "kuru-fasulye", "firinda-palamut", "ev-pizzasi", "firinda-butun-tavuk"]) } },
].filter((e) => !SADECE.length || SADECE.includes(e.ad));

async function cek(e) {
  const tarayici = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", ...(e.kamera ? [`--use-file-for-fake-video-capture=${kamera(e.kamera)}`] : []), "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await tarayici.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    locale: EN ? "en-US" : "tr-TR", timezoneId: EN ? "America/New_York" : "Europe/Istanbul", permissions: ["camera", "microphone"],
  });
  const kayit = {
    cihaz: `magaza-${e.ad}-${Date.now().toString(36)}-abcdef`, ilerleme: {}, profil: { diyet: "", kacin: [] },
    ayar: { dil: DIL, gorunum: "acik", sef: "ada", kamera: "environment", hareket: false }, onay: { t: Date.now(), surum: 2 }, gor_onay: Date.now(), desen_onay: Date.now(),
    ...(e.kayit || {}),
    ...(e.tarif ? { ilerleme: { [e.tarif]: { adim: e.adim, tamam: [...Array(e.adim).keys()] } } } : {}),
  };
  await ctx.addInitScript((k) => {
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify(k));
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ":root{--ust:54px !important;--alt:34px !important}";
      document.head.appendChild(s);
    });
  }, kayit);
  const p = await ctx.newPage();
  if (e.saat) await p.clock.install({ time: e.saat });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (h) => console.log("HATA", e.ad, h.message));
  await p.goto(ADRES);
  await p.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
  await p.locator(".serit .kart").first().waitFor();
  if (e.git) await p.evaluate((g) => window.__sofrato.git(g, null), e.git);
  if (e.tarifAc) {
    await p.evaluate((id) => { const s = window.__sofrato; s.git("tarif", s.tarifBul(id)); }, e.tarifAc);
    await p.locator(".adim-dugme").nth(e.adimAc).click();
    await bekle(500);
  }
  if (e.dolap) {
    await p.evaluate(() => window.__sofrato.git("dolap", null));
    const giris = p.locator(".ekleme-satiri input");
    for (const m of e.dolap) { await giris.fill(m); await giris.press("Enter"); await bekle(60); }
    await p.evaluate(() => document.activeElement?.blur());
    console.log("  dolap:", (await p.locator(".mevcut-cip").allInnerTexts()).map((x) => x.trim()).join(", "));
  }
  if (e.foto) {
    const tarif = await p.evaluate((id) => {
      const k = JSON.parse(JSON.stringify(window.__sofrato.tarifBul(id)));
      return { ...k, id: "desen-magaza-0001", raf: undefined, raflar: [], foto: false, eklendi: undefined, desen: true, gor: "yemek", adimlar: k.adimlar.map((a) => ({ ...a, foto: false })) };
    }, e.yemek);
    await p.route("**/api/gor", (y) => y.fulfill({ json: { ok: true, tarif, belirsiz: [] } }));
    await p.locator(".gor-kart").click();
    await p.locator(".kipler button").nth(1).click();
    const [secici] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".alt-alan .dugme.ince").click()]);
    await secici.setFiles(join(GORSEL, e.foto));
    await p.locator(".foto img").first().waitFor();
    await p.locator(".alt-alan .dugme").first().click();
    await p.locator(".desen .adimlar").waitFor();
    // Görselde sağ üstte yemeğin fotoğrafı duruyor: altında yarım başlık görünmesin.
    await p.addStyleTag({ content: ".desen .ust-cubuk .etiket { visibility: hidden }" });
  }
  if (e.tarif) {
    await p.evaluate((id) => { const s = window.__sofrato; s.git("tarif", s.tarifBul(id)); }, e.tarif);
    await p.locator("button.pisir").click();
    const cagir = p.getByRole("button", { name: EN ? /Call the chef|Continue/ : /Şefi çağır|devam et/ }).first();
    await p.waitForFunction(() => window.__sofrato.ders.etkin);
    await bekle(1500);
    if (await cagir.count()) await cagir.click();
    await p.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 20000 });
    await bekle(2600);
    if (e.zaman) {
      // Şef bekliyor: zamanlayıcı kurulur, şef sözünü bitirince beklemeye geçer.
      await p.evaluate((z) => window.__sofrato.ders.etkin.zamanlayiciKur(z.dk, z.etiket, true), e.zaman);
      await p.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "bekliyor", null, { timeout: 15000 });
      await bekle(1200);
      await p.evaluate((z) => {
        const d = window.__sofrato.ders.etkin, bitis = Date.now() + z.kalan * 1000;
        if (d.zamanlayicilar[0]) d.zamanlayicilar[0].bitis = bitis;
        if (d.bekleme) d.bekleme.bitis = bitis;
      }, e.zaman);
      await bekle(1100);
    } else
      await p.evaluate(({ soz, sure }) => {
        const d = window.__sofrato.ders.etkin;
        d.alt = "konusuyor";
        d.altyazi = soz;
        d.kalan = sure;
      }, e);
    await bekle(300);
  }
  await p.evaluate(async () => {
    await document.fonts.ready;
    const resimler = [...document.querySelectorAll("img")];
    for (const i of resimler) i.loading = "eager";
    await Promise.all(resimler.map((i) => (i.complete ? null : new Promise((c) => { i.onload = i.onerror = c; setTimeout(c, 5000); }))));
  });
  if (e.basla) {
    // Verilen öğe durum çubuğunun hemen altına gelsin.
    await p.evaluate((sec) => {
      const h = document.querySelector(sec);
      let k = h?.parentElement;
      while (k && !(k.scrollHeight > k.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(k).overflowY))) k = k.parentElement;
      k?.scrollBy({ top: h.getBoundingClientRect().top - 54 - 14, behavior: "instant" });
      // Kayan içerik durum çubuğunun altında yarım görünmesin.
      const serit = document.createElement("div");
      serit.style.cssText = "position:fixed;inset:0 0 auto 0;height:54px;background:var(--kagit);z-index:9999";
      document.body.append(serit);
    }, e.basla);
    await bekle(500);
  }
  await bekle(e.tarif ? 100 : 500);
  const yol = join(CIKTI, `${e.ad}.png`);
  await p.screenshot({ path: yol });
  console.log("yazıldı", yol);
  await tarayici.close();
}

for (let i = 0; i < EKRANLAR.length; i += 3) {
  const s = await Promise.allSettled(EKRANLAR.slice(i, i + 3).map(cek));
  s.forEach((x, n) => x.status === "rejected" && console.log("KALDI", EKRANLAR[i + n].ad, String(x.reason?.message || x.reason).split("\n")[0]));
}
