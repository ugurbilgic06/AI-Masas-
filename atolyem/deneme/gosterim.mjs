// Teknik gösterimi denemesi (2.0.1, sunucu 0.13.3+, yerel düzen).
// Sunucu: yetenek=goster gönderen uygulamada hocaya goster aracı ve "önce göster, birlikte yap, sonra düzelt" yöntemi
// verilir; eski uygulamada (parametresiz) araç yoktur ve yöntem sözlüdür; goster=0 ayarı aracı kapatır; araç listesi
// projenin atölyesine göredir (kilde teknik yok); talimatta, adım değişince ve adimi_tamamla sonucunda adımın tekniği
// yazılır; kullanıcı Göster'e dokununca hoca kareleri alır ve goster aracıyla 2. kareye geçer.
// Uygulama: adımın tekniği varsa Göster düğmesi, oynatıcı (kare yazısı, önceki/sonraki, oynat), hocanın goster aracı
// kareyi ilerletir, kapatınca adım yazısı geri gelir; İngilizce arayüzde düğme ve yazılar İngilizce.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/gosterim.mjs [çıktı klasörü]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const ADRES = "http://127.0.0.1:5173/";
const KOD = "yerel-test-kodu-1234";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const CIKTI = process.argv[2] || `${D}/gosterim`;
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
const cihaz = () => "deneme-gs-" + randomBytes(8).toString("hex");
// Sahte modelin günlüğünde bir satır: "SS:DD:SS.mmm ad ..."
const satir = (g, ad) => g.find((x) => x.split(" ")[1] === ad) || "";
const satirlar = (g, ad) => g.filter((x) => x.split(" ")[1] === ad);

/** Ders bağlantısı: olayları toplar; hazır olunca ve selam bitince döner. */
async function ders(sorgu) {
  const once = (await gunluk()).length;
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&adim=0&cihaz=${cihaz()}&${sorgu}`);
  const olaylar = [];
  ws.onmessage = (m) => {
    try {
      olaylar.push(JSON.parse(m.data));
    } catch {}
  };
  const bekleOlay = async (f, ms = 6000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const x = olaylar.find(f);
      if (x) return x;
      await bekle(100);
    }
    return null;
  };
  const hazir = await bekleOlay((x) => x.type === "atolyem.hazir", 8000);
  await bekleOlay((x) => x.type === "response.done", 5000); // selam
  return {
    hazir: !!hazir,
    olaylar,
    bekleOlay,
    gonder: (x) => ws.send(JSON.stringify(x)),
    gunluk: async () => (await gunluk()).slice(once),
    kapat: () =>
      new Promise((c) => {
        ws.onclose = () => setTimeout(c, 400);
        ws.close(1000, "bitti");
      }),
  };
}

const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
let no = 0;
async function cek(page, ad, olcek = 1) {
  await page.evaluate(() => document.fonts.ready);
  await bekle(450);
  await page.screenshot({ path: `${CIKTI}/${String(++no).padStart(2, "0")}-${ad}${olcek > 1 ? "@2x" : ""}.png` });
}

try {
  await ayar({ ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000", goster: "1", atolye_durum: "-" });

  // 1) Eski uygulama (yetenek yok): araç yok, yöntem sözlü
  let d = await ders("proje=amigurumi-cilek");
  let g = await d.gunluk();
  not("eski uygulama: ders açılır", d.hazir);
  not("eski uygulama: goster aracı yok", !/goster/.test(satir(g, "session.update")) && /adimi_tamamla/.test(satir(g, "session.update")), satir(g, "session.update").slice(13, 120));
  not("eski uygulama: yöntem sözlü (önce anlat)", /Öğretme yöntemi: önce anlat, birlikte yap, sonra düzelt\./.test(satir(g, "yontem")) && /liste-yok/.test(satir(g, "yontem")) && !satir(g, "adim-gosterimi"));
  await d.kapat();

  // 2) 2.0.1 uygulama: araç, yöntem, adımın tekniği, yalnız örgü teknikleri
  d = await ders("proje=amigurumi-cilek&yetenek=goster");
  g = await d.gunluk();
  not("yeni uygulama: goster aracı var", /araclar=adimi_tamamla,ekrana_yaz,yakin_cekim_iste,sayac_guncelle,goster/.test(satir(g, "session.update")), satir(g, "session.update").slice(13, 140));
  not("yeni uygulama: önce göster yöntemi ve teknik listesi", /Öğretme yöntemi: önce göster, birlikte yap, sonra düzelt\./.test(satir(g, "yontem")) && /sihirli-halka \(Sihirli halka\)/.test(satir(g, "yontem")), satir(g, "yontem").slice(13, 200));
  not("örgü dersinde yalnız örgü teknikleri", !/sap-isi|kumihimo/.test(satir(g, "yontem")) && !/sap-isi/.test(satir(g, "goster-araci")) && /zincir/.test(satir(g, "goster-araci")));
  not("talimatta adımın tekniği", satir(g, "adim-gosterimi").endsWith("sihirli-halka"), satir(g, "adim-gosterimi").slice(13));

  // Kullanıcı Göster'e dokunur: hoca kareleri alır, goster aracıyla 2. kareye geçer
  d.gonder({ type: "goster", teknik: "sihirli-halka" });
  const arac = await d.bekleOlay((x) => x.type === "atolyem.arac" && x.ad === "goster", 6000);
  not("kullanıcı açınca hoca 2. kareye geçirir", !!arac && arac.teknik === "sihirli-halka" && arac.kare === 2, JSON.stringify(arac));
  await bekle(600);
  g = await d.gunluk();
  const istek = satirlar(g, "response.create").find((x) => x.includes("gösterimini açtım")) || "";
  not("hocaya kareler gider", /Sihirli halka\\" gösterimini açtım/.test(istek) && /Kareler: 1\) /.test(istek) && /2\) /.test(istek), istek.slice(13, 220));
  const cikti = satirlar(g, "arac_cikti").pop() || "";
  not("araç sonucu: gösterildi ve kare yazısı", /gösterildi/.test(cikti), cikti.slice(13, 120));
  // Tekrar dokunma (4 sn içinde) ve bilinmeyen teknik yok sayılır
  const say = satirlar(g, "response.create").length;
  d.gonder({ type: "goster", teknik: "sihirli-halka" });
  d.gonder({ type: "goster", teknik: "boyle-bir-teknik-yok" });
  await bekle(1500);
  not("4 sn içindeki ikinci dokunma ve bilinmeyen teknik yanıt istemez", satirlar(await d.gunluk(), "response.create").length === say);
  // Adım değişince istekte yeni adımın tekniği
  d.gonder({ type: "adim", n: 1 });
  await bekle(1200);
  const adimIstek = satirlar(await d.gunluk(), "response.create").find((x) => x.includes("2. adıma geçtim")) || "";
  not("adım değişince yeni adımın tekniği ve önce göster", /Bu adımın gösterimi: arttirma \(Arttırma\)/.test(adimIstek) && /önce göster, sonra birlikte yapalım/.test(adimIstek), adimIstek.slice(13, 260));
  await d.kapat();

  // 3) goster=0: yetenek olsa da araç yok
  await ayar({ goster: "0" });
  d = await ders("proje=amigurumi-cilek&yetenek=goster");
  g = await d.gunluk();
  not("goster=0: araç kapalı, yöntem sözlü", !/goster/.test(satir(g, "session.update")) && /önce anlat/.test(satir(g, "yontem")));
  await d.kapat();
  await ayar({ goster: "1" });

  // 4) İngilizce
  d = await ders("proje=amigurumi-cilek&yetenek=goster&dil=en-US");
  g = await d.gunluk();
  not("İngilizce: yöntem ve adımın tekniği", /Teaching method: show first, do it together, then correct\./.test(satir(g, "yontem")) && satir(g, "adim-gosterimi").endsWith("sihirli-halka") && /Magic ring/.test(satir(g, "yontem")), satir(g, "yontem").slice(13, 160));
  not("İngilizce: araç açıklaması İngilizce", /Opens the drawn demo/.test(satir(g, "goster-araci")));
  d.gonder({ type: "goster", teknik: "sihirli-halka" });
  const aracEn = await d.bekleOlay((x) => x.type === "atolyem.arac" && x.ad === "goster", 6000);
  await bekle(500);
  g = await d.gunluk();
  const istekEn = satirlar(g, "response.create").find((x) => x.includes("demo on my screen")) || "";
  not("İngilizce: kullanıcı açınca kareler İngilizce", !!aracEn && /I opened the \\"Magic ring\\" demo/.test(istekEn) && /Pictures: 1\) /.test(istekEn), istekEn.slice(13, 200));
  not("İngilizce: araç sonucu", /"status":"shown"/.test(satirlar(g, "arac_cikti").pop() || ""));
  await d.kapat();
  d = await ders("proje=amigurumi-cilek&dil=en-GB");
  g = await d.gunluk();
  not("İngilizce eski uygulama: sözlü yöntem", /Teaching method: explain first/.test(satir(g, "yontem")) && !/goster/.test(satir(g, "session.update")));
  await d.kapat();

  // 5) Nakış: yalnız nakış teknikleri; kil: teknik yok
  d = await ders("proje=nakis-cicek-buketi&atolye=nakis&yetenek=goster");
  g = await d.gunluk();
  not("nakış: yalnız nakış teknikleri, adım kasnak", /sap-isi/.test(satir(g, "yontem")) && !/zincir|kumihimo/.test(satir(g, "yontem")) && satir(g, "adim-gosterimi").endsWith("kasnak-germe"), satir(g, "adim-gosterimi").slice(13));
  await d.kapat();
  d = await ders("proje=kil-papatya-tabak&atolye=kil&yetenek=goster");
  g = await d.gunluk();
  not("kil: araç yok, sözlü yöntem", d.hazir && !/goster/.test(satir(g, "session.update")) && /önce anlat/.test(satir(g, "yontem")), satir(g, "session.update").slice(13, 100));
  await d.kapat();

  // 6) Uygulama: Göster düğmesi ve oynatıcı
  const ctx = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale: "tr-TR", permissions: ["camera", "microphone"] });
  const page = await ctx.newPage();
  const wsAdres = [];
  page.on("websocket", (w) => wsAdres.push(w.url()));
  page.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  await page.goto(ADRES);
  await page.getByRole("button", { name: /Tığ işine ilk adım/ }).first().click();
  await page.locator(".ekran.proje .alt-alan .dugme").first().click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: "Başka bir proje seç" }).click();
  await page.getByText("Şu an öne çıkanlar").waitFor();
  await page.locator("nav.sekmeler button").nth(1).click();
  await page.locator("button.at", { hasText: "Örgü ve tığ" }).click();
  await page.getByRole("button", { name: /Bütün projeler/ }).first().click();
  await page.locator(".kart", { hasText: "Minik çilek" }).first().click();
  await page.getByRole("button", { name: /adımdan devam et|Canlı derse başla/ }).click();
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await page.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(2500);
  const canli = new URL(wsAdres.find((u) => u.includes("/api/canli")) || "ws://x/");
  not("uygulama yetenek=goster gönderir", canli.searchParams.get("yetenek") === "goster");
  const dugme = page.locator("button.goster");
  not("adımın tekniği için Göster düğmesi", (await dugme.count()) === 1 && (await dugme.getAttribute("title")) === "Sihirli halka", (await dugme.getAttribute("title").catch(() => "")) ?? "");
  await cek(page, "ders-goster-dugmesi");
  await dugme.click();
  const kare = () => page.locator(".gosterim .alt .mono").innerText().catch(() => "");
  not("gösterim 1. karede açılır", (await page.locator(".gosterim").count()) === 1 && (await kare()) === "1/4" && (await page.locator(".yaprak > h2").count()) === 0, await kare());
  await cek(page, "gosterim-1-kare");
  let hocaKaresi = "";
  for (let i = 0; i < 60 && hocaKaresi !== "2/4"; i++) {
    await bekle(100);
    hocaKaresi = await kare();
  }
  not("hoca goster aracıyla 2. kareye geçirir", hocaKaresi === "2/4", hocaKaresi);
  const gorunen = await page.evaluate(() => [...document.querySelectorAll(".teknik-sahne .kare")].map((k) => getComputedStyle(k).display));
  not("sahnede yalnız açık kare görünür", gorunen.length === 4 && gorunen.filter((x) => x !== "none").length === 1 && gorunen[1] !== "none", gorunen.join(","));
  await cek(page, "gosterim-hoca-2-kare");
  await cek(page, "gosterim-hoca-2-kare", 2);
  await page.getByRole("button", { name: "Önceki kare" }).click();
  not("önceki kare", (await kare()) === "1/4");
  await page.getByRole("button", { name: "Oynat" }).click();
  await bekle(3600);
  const oynayan = await kare();
  await page.getByRole("button", { name: "Durdur" }).click();
  not("oynat kareleri ilerletir", oynayan === "2/4", oynayan);
  await page.locator(".teknik-sahne").click();
  not("sahneye dokununca sonraki kare", (await kare()) === "3/4", await kare());
  await page.getByRole("button", { name: "Gösterimi kapat" }).click();
  not("kapatınca adım yazısı ve düğme geri gelir", (await page.locator(".gosterim").count()) === 0 && (await dugme.count()) === 1 && /sihirli halka/i.test(await page.locator(".ders .hareket h2").innerText()));
  await page.getByRole("button", { name: "Dersi bitir" }).first().click();
  await ctx.close();

  // 7) İngilizce arayüz
  const ctxEn = await tarayici.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale: "en-US", permissions: ["camera", "microphone"] });
  const pe = await ctxEn.newPage();
  pe.on("pageerror", (e) => console.log("SAYFA HATASI:", e.message));
  await pe.goto(ADRES);
  await pe.getByRole("button", { name: /Your first crochet/i }).first().click();
  await pe.locator(".ekran.proje .alt-alan .dugme").first().click();
  await pe.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await pe.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await pe.getByRole("button", { name: "I agree" }).click();
  await pe.getByRole("button", { name: "Choose another project" }).click();
  await pe.locator("nav.sekmeler button").nth(1).click();
  await pe.locator("button.at").first().click();
  await pe.getByRole("button", { name: /All projects/ }).first().click();
  await pe.locator(".kart", { hasText: /strawberry/i }).first().click();
  await pe.getByRole("button", { name: /Start live lesson|Continue from step/ }).click();
  await pe.getByRole("button", { name: /Call the teacher/ }).click();
  await pe.locator(".kontroller").waitFor({ timeout: 15000 });
  await bekle(2500);
  const dugmeEn = pe.locator("button.goster");
  not("İngilizce: Show me düğmesi", (await dugmeEn.getAttribute("title").catch(() => "")) === "Magic ring" && /Show me/.test(await dugmeEn.innerText().catch(() => "")), (await dugmeEn.getAttribute("title").catch(() => "")) ?? "");
  await dugmeEn.click();
  await bekle(400);
  const yaziEn = await pe.locator(".gosterim").innerText().catch(() => "");
  not("İngilizce: gösterim yazıları", /^Demo/.test((await pe.locator(".gosterim").getAttribute("aria-label").catch(() => "")) ?? "") && /1\/4/.test(yaziEn) && /ring/i.test(yaziEn), yaziEn.replace(/\n/g, " ").slice(0, 120));
  await cek(pe, "gosterim-ingilizce");
  await ctxEn.close();
} catch (e) {
  not("deneme hatasız bitti", false, String(e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e));
} finally {
  await ayar({ ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", goster: "1" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x.ok);
console.log(`\n${sonuc.length - kalan.length}/${sonuc.length} geçti. Görüntüler: ${CIKTI}`);
process.exit(kalan.length ? 1 : 0);
