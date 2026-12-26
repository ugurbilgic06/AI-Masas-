// Yerel deneme: yeni kullanıcının ilk açılıştan canlı hocaya giden yolu (önce deneme/baslat.sh). Üç dokunuş (Başla, çalgı, 18 yaş
// onayı) ve tek izin (mikrofon) sonrası hoca kendiliğinden bağlanır; kamera derste "Kamerayı aç" ile açılır; reddedilen
// mikrofon için "Tekrar dene"; adımlar kimliksiz sayılır; yazısı büyütülmüş küçük telefonda "Başla" görünür.
// Kullanım: node enstruman/deneme/ilk-yol.mjs   (isteğe bağlı: ADRES, CIKTI)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.env.CIKTI || "/tmp/enstruman-deneme/ilk-yol";
mkdirSync(CIKTI, { recursive: true });
let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };
const ONAY = "18 yaşından büyüğüm, kabul ediyorum";

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });

/** Android uygulaması gibi açılır. mikrofon: "ver", "red" ya da "bekle" (izin penceresi yanıtsız); kamera aynı biçimde. */
async function ac(secenek = {}) {
  const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: "tr-TR", permissions: ["microphone", "camera"], ...secenek.ctx });
  await ctx.addInitScript(({ izin }) => {
    const w = window;
    w.__ayarlar = 0;
    w.Capacitor = { getPlatform: () => "android", Plugins: { Ekran: { acikTut: async () => {}, ayarlar: async () => void w.__ayarlar++ } } };
    w.__izin = izin;
    w.__ws = [];
    w.__istek = [];
    w.__akis = [];
    const Asil = w.WebSocket;
    w.WebSocket = class extends Asil {
      constructor(u, p) {
        super(u, p);
        if (!/\/api\/canli/.test(String(u))) return;
        w.__ws.push({ y: "ac", u: String(u) });
        this.addEventListener("message", (e) => { try { const x = JSON.parse(e.data); w.__ws.push({ y: "al", tip: x.type, metin: x.satir || x.d }); } catch {} });
      }
      send(d) {
        try { const x = JSON.parse(d); w.__ws.push({ y: "gon", tip: x.type }); } catch {}
        return super.send(d);
      }
    };
    const f = w.fetch.bind(w);
    w.fetch = (u, a) => { if (String(u).endsWith("/api/sayac")) w.__istek.push(JSON.parse(a.body)); return f(u, a); };
    const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md);
    md.getUserMedia = async (k) => {
      const tur = k.video ? "kamera" : "mikrofon";
      w.__akis.push({ tur, sonuc: w.__izin[tur] || "ver" });
      if (w.__izin[tur] === "red") throw new DOMException("Permission denied", "NotAllowedError");
      if (w.__izin[tur] === "bekle") await new Promise((c) => (w.__izinVer = c));
      const a = await gum(k);
      w.__akis.push({ tur, akis: a });
      return a;
    };
  }, { izin: secenek.izin || {} });
  const s = await ctx.newPage();
  const hatalar = [];
  s.on("pageerror", (e) => hatalar.push(String(e)));
  await s.goto(ADRES);
  return { ctx, s, hatalar };
}
const olay = (s, y, tip, sn = 15) => s.waitForFunction(([y, tip]) => window.__ws.some((k) => k.y === y && k.tip === tip), [y, tip], { timeout: sn * 1000 }).then(() => true).catch(() => false);
const say = (s, y, tip) => s.evaluate(([y, tip]) => window.__ws.filter((k) => k.y === y && (!tip || k.tip === tip)).length, [y, tip]);
const istenen = (s) => s.evaluate(() => window.__akis.filter((x) => x.sonuc).map((x) => x.tur).join(","));
const acikIz = (s, tur) => s.evaluate((tur) => window.__akis.filter((x) => x.akis && x.tur === tur).flatMap((x) => x.akis.getTracks()).filter((iz) => iz.readyState === "live").length, tur);
const ilkEkran = async (s, calgi = /^Gitar/) => {
  await s.getByRole("button", { name: "Başla" }).click();
  await s.getByRole("button", { name: calgi }).click();
};

// 1) Üç dokunuş, tek izin; sonra derste kamera.
async function anaYol() {
  const { ctx, s, hatalar } = await ac();
  await ilkEkran(s);
  const onay = s.getByRole("button", { name: ONAY });
  await onay.waitFor({ timeout: 8000 });
  await s.waitForTimeout(500);
  await s.screenshot({ path: `${CIKTI}/1-onay.png` });
  await s.waitForFunction(() => window.__enstruman.ui.durum.ok);
  const { panel, dk } = await s.evaluate(() => {
    const d = window.__enstruman.ui.durum;
    return { panel: document.querySelector(".panel")?.innerText || "", dk: Math.floor((d.taban_kalan_sn ?? d.kalan_sn) / 60) };
  });
  sonuc("çalgı seçilince ilk ders ve onay açılıyor, davet yazısı var", /Hocan seni bekliyor/.test(panel) && dk > 0 && panel.includes(`ilk ${dk} dakika ücretsiz`) && (await s.evaluate(() => window.__enstruman.ui.ekran.id)) === "gitar-1", JSON.stringify(panel.slice(0, 150)));
  sonuc("onaydan önce izin istenmedi, bağlanılmadı", (await istenen(s)) === "" && (await say(s, "ac")) === 0);
  await onay.click();
  sonuc("onaydan sonra hoca kendiliğinden bağlandı", await olay(s, "al", "hoca.hazir"));
  sonuc("yalnız mikrofon izni istendi", (await istenen(s)) === "mikrofon", await istenen(s));
  const adres = await s.evaluate(() => window.__ws.find((k) => k.y === "ac").u);
  sonuc("sunucu kameranın kapalı ve açılabilir olduğunu biliyor", /[?&]kamera=0(&|$)/.test(adres) && /[?&]kamera_ac=1(&|$)/.test(adres));
  sonuc("hoca söze başladı", await olay(s, "al", "response.output_audio.delta"));
  const kameraAc = s.getByRole("button", { name: "Kamerayı aç" });
  await kameraAc.waitFor({ timeout: 5000 });
  await s.waitForTimeout(600);
  await s.screenshot({ path: `${CIKTI}/2-ders-kamera-kapali.png` });
  sonuc("kamera kapalıyken yalnız geçerli düğmeler var", (await s.getByRole("button", { name: /Duruşuma bak|Yakından göster|Kamerayı çevir/ }).count()) === 0 && !(await s.evaluate(() => document.querySelector(".sahne .kamera")?.offsetHeight)));
  const kutu = await kameraAc.boundingBox();
  sonuc("'Kamerayı aç' 360 piksel genişlikte bütün görünüyor", !!kutu && kutu.x >= 0 && kutu.x + kutu.width <= 360, JSON.stringify(kutu));
  await kameraAc.click();
  sonuc("kamera açılınca hocaya haber gitti", await olay(s, "gon", "kamera", 6));
  const sira = await s.evaluate(() => window.__ws.filter((k) => k.y === "gon" && (k.tip === "kare" || k.tip === "kamera")).slice(0, 2).map((k) => k.tip).join());
  sonuc("kare haberden önce gitti", sira === "kare,kamera", sira);
  sonuc("hocanın izinde kamera var", await s.waitForFunction(() => window.__ws.some((k) => k.tip === "hoca.iz" && /kamerasını açtı/.test(k.metin)), null, { timeout: 4000 }).then(() => true).catch(() => false));
  await s.waitForTimeout(1200);
  await s.screenshot({ path: `${CIKTI}/3-ders-kamera-acik.png` });
  sonuc("önizleme göründü, bağlantı kopmadı", (await s.evaluate(() => document.querySelector(".sahne video")?.videoWidth > 0 && document.querySelector(".sahne .kamera").offsetHeight > 0)) && (await say(s, "ac")) === 1);
  const sayilan = await s.evaluate(() => window.__istek);
  sonuc("adımlar bir kez ve kimliksiz sayıldı", JSON.stringify(sayilan.filter((x) => x.a)) === JSON.stringify([{ p: "android", a: "onay" }, { p: "android", a: "mikrofon" }]) && sayilan.filter((x) => "y" in x).length === 1, JSON.stringify(sayilan));
  // Dersten çıkıp yeniden hocayı çağırınca: onay ve sayım yok, kamera baştan açık.
  await s.getByRole("button", { name: "Canlı hocayı bitir" }).click();
  await s.waitForTimeout(500);
  sonuc("ders bitince kamera ve mikrofon kapandı", (await acikIz(s, "kamera")) === 0 && (await acikIz(s, "mikrofon")) === 0);
  await s.evaluate(() => (window.__ws.length = 0));
  await s.getByRole("button", { name: "Canlı hocayla çal" }).click();
  sonuc("ikinci çağrı: tek dokunuşla bağlandı, kamera baştan açık", (await olay(s, "al", "hoca.hazir")) && !/[?&]kamera=0/.test(await s.evaluate(() => window.__ws.find((k) => k.y === "ac").u)) && (await acikIz(s, "kamera")) > 0);
  // Başka ekrana gidip dönünce hoca kendiliğinden çağrılmaz.
  await s.evaluate(() => { window.__enstruman.ui.git({ ad: "ders", id: "gitar-2", canli: true }); });
  await olay(s, "al", "hoca.hazir");
  await s.evaluate(() => { window.__enstruman.ui.git({ ad: "abonelik" }); });
  await s.waitForTimeout(400);
  await s.evaluate(() => { window.__ws.length = 0; window.__enstruman.ui.geri(); });
  await s.getByRole("button", { name: "Hocayı çağır" }).waitFor({ timeout: 4000 }).catch(() => {});
  await s.waitForTimeout(1200);
  sonuc("geri dönünce hoca kendiliğinden çağrılmadı, düğmesi hazır", (await say(s, "ac")) === 0 && (await s.getByRole("button", { name: "Hocayı çağır" }).count()) === 1 && (await acikIz(s, "mikrofon")) === 0);
  sonuc("sayım yinelenmedi", (await s.evaluate(() => window.__istek.filter((x) => x.a).length)) === 2);
  sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 3).join(" | "));
  await ctx.close();
}

// 2) Mikrofon reddedilir: neden yazılır, "Tekrar dene" yeniden ister, ayarlar açılır; izin gelince bağlanır.
async function red() {
  const { ctx, s, hatalar } = await ac({ izin: { mikrofon: "red" } });
  await ilkEkran(s, /^Piyano/);
  await s.getByRole("button", { name: ONAY }).click();
  const tekrar = s.getByRole("button", { name: "Tekrar dene" });
  await tekrar.waitFor({ timeout: 6000 }).catch(() => {});
  await s.waitForTimeout(400);
  await s.screenshot({ path: `${CIKTI}/4-mikrofon-red.png` });
  sonuc("mikrofon reddedilince neden ve iki düğme var", (await s.getByText("Mikrofon izni olmadan canlı hoca başlamaz").count()) === 1 && (await tekrar.count()) === 1 && (await s.getByRole("button", { name: "Ayarları aç" }).count()) === 1);
  await s.getByRole("button", { name: "Ayarları aç" }).click();
  sonuc("'Ayarları aç' telefonun ayarını istedi", (await s.evaluate(() => window.__ayarlar)) === 1);
  await tekrar.click();
  await s.waitForTimeout(600);
  sonuc("yeniden reddedilince kart kaldı", (await tekrar.count()) === 1 && (await istenen(s)) === "mikrofon,mikrofon");
  await s.evaluate(() => (window.__izin.mikrofon = "ver"));
  await tekrar.click();
  sonuc("izin gelince hoca bağlandı, kart kalktı", (await olay(s, "al", "hoca.hazir")) && (await tekrar.count()) === 0);
  await s.waitForTimeout(500);
  const a = (await s.evaluate(() => window.__istek.filter((x) => x.a).map((x) => x.a))).join();
  sonuc("ret bir kez, sonra gelen izin de sayıldı", a === "onay,mikrofon_yok,mikrofon", a);
  // Kamera reddedilir: ders sürer.
  await s.evaluate(() => (window.__izin.kamera = "red"));
  await s.getByRole("button", { name: "Kamerayı aç" }).click();
  await s.waitForTimeout(700);
  await s.screenshot({ path: `${CIKTI}/5-kamera-red.png` });
  sonuc("kamera reddedilince ders sürüyor, düğme duruyor", (await s.getByText("Kamera açılamadı.").count()) === 1 && (await s.getByRole("button", { name: "Kamerayı aç" }).isEnabled()) && (await say(s, "gon", "kamera")) === 0 && (await say(s, "ac")) === 1);
  sonuc("sayfada hata yok (ret)", !hatalar.length, hatalar.slice(0, 3).join(" | "));
  await ctx.close();
}

// 3) İzin penceresi açıkken dersten çıkılır: sonradan gelen izin ne mikrofonu ne kamerayı açık bırakır.
async function yaridaCikis() {
  const { ctx, s, hatalar } = await ac({ izin: { mikrofon: "bekle" } });
  await ilkEkran(s, /^Keman/);
  await s.getByRole("button", { name: ONAY }).click();
  await s.waitForFunction(() => window.__izinVer, null, { timeout: 6000 });
  await s.waitForTimeout(1000);
  await s.screenshot({ path: `${CIKTI}/6-izin-beklerken.png` });
  const yazi = await s.evaluate(() => document.querySelector(".sahne")?.innerText || "");
  sonuc("izin beklenirken ne istendiği yazıyor, 'Hocayı çağır' yok", /mikrofona izin ver/.test(yazi) && !/Hocayı çağır/.test(yazi), JSON.stringify(yazi.slice(0, 120)));
  await s.getByRole("button", { name: "Dersten çık" }).click();
  await s.waitForTimeout(200);
  sonuc("geri tuşu Çalış'a götürdü", (await s.evaluate(() => window.__enstruman.ui.ekran.ad)) === "calis");
  await s.evaluate(() => window.__izinVer());
  await s.waitForTimeout(1200);
  sonuc("sonradan gelen izin mikrofonu açık bırakmadı, hoca bağlanmadı", (await acikIz(s, "mikrofon")) === 0 && (await acikIz(s, "kamera")) === 0 && (await say(s, "ac")) === 0);
  sonuc("sayfada hata yok (yarıda çıkış)", !hatalar.length, hatalar.slice(0, 3).join(" | "));
  await ctx.close();
}

// 4) Telefonun yazısı büyütülmüş: "Başla" ve onay düğmesi kaydırmadan görünür (Android yazıyı her öğede ölçekler).
async function buyukYazi() {
  const kotu = [];
  await Promise.all([[360, 740], [360, 640], [320, 568], [412, 915]].map(async ([en, boy]) => {
    const { ctx, s } = await ac({ ctx: { viewport: { width: en, height: boy } } });
    const olcekle = (k) => s.evaluate((k) => {
      for (const o of document.querySelectorAll("[data-olcek]")) { o.style.fontSize = ""; delete o.dataset.olcek; }
      const boylar = [...document.querySelectorAll("#uygulama *")].filter((o) => o instanceof HTMLElement && [...o.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((o) => [o, parseFloat(getComputedStyle(o).fontSize)]);
      for (const [o, b] of boylar) { o.style.fontSize = `${b * k}px`; o.dataset.olcek = "1"; }
    }, k);
    const gorunur = async (dugme, ad, k) => {
      await s.waitForTimeout(80);
      const b = await dugme.boundingBox();
      const ust = b && (await dugme.evaluate((o) => { const r = o.getBoundingClientRect(); const x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return o === x || o.contains(x); }));
      if (!b || b.y < 0 || b.y + b.height > boy + 1 || !ust) kotu.push(`${ad} ${en}×${boy} %${k * 100}: ${b ? `${Math.round(b.y)}-${Math.round(b.y + b.height)}` : "yok"}`);
    };
    const basla = s.getByRole("button", { name: "Başla" });
    await basla.waitFor();
    await s.waitForTimeout(300);
    for (const k of [1, 1.3, 1.5, 2]) {
      await olcekle(k);
      await gorunur(basla, "Başla", k);
      if (en === 360 && k > 1.3) await s.screenshot({ path: `${CIKTI}/7-basla-${boy}-${k * 100}.png` });
    }
    await olcekle(1);
    await ilkEkran(s);
    const onay = s.getByRole("button", { name: ONAY });
    await onay.waitFor();
    await s.waitForTimeout(500);
    for (const k of [1, 1.3, 1.5, 2]) {
      await olcekle(k);
      await gorunur(onay, "onay", k);
      if (en === 360 && boy === 640 && k === 1.5) await s.screenshot({ path: `${CIKTI}/8-onay-150.png` });
    }
    await ctx.close();
  }));
  sonuc("büyük yazıda 'Başla' ve onay düğmesi görünüyor (4 ekran, %100-%200)", !kotu.length, kotu.join(" | "));
}

await Promise.all([anaYol(), red(), yaridaCikis(), buyukYazi()].map((p) => p.catch((e) => sonuc("deneme tamamlandı", false, String(e).slice(0, 300)))));
console.log(`\n${gecen} geçti, ${kalan} kaldı. Ekran görüntüleri: ${CIKTI}`);
await tarayici.close();
process.exit(kalan ? 1 : 0);
