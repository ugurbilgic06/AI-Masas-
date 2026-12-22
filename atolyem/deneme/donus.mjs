// Derse dönüş denemesi (sunucu 0.13.9, uygulama 2.0.3; yerel düzen).
// Sunucu: telefonun ağı değişip eski bağlantı sunucuda açık kalınca yeni bağlantı dersi devralır; aradan ya da yarıda kesilen
// sözden sonra ilk sözü hoca söyler. Uygulama 2.0.3 dönüşün türünü kendisi bildirir (donus), eskilerde önceki oturumdan anlaşılır.
// Uygulama: sesle dönünce söylediği hocaya gider; ağ değişince, söz yarıda kesilince ve ilk söz gelmeden kopunca ders sürer;
// unutulan mola ve açık bırakılan masa kontrolü yarım saatte kapanır.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node atolyem/deneme/donus.mjs (yaklaşık 2 dakika)
// Denemede ağın ve günün süre tavanları yükseltilir, susan telefon sınırı 15 saniyeye iner; sonda varsayılana dönerler.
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
const CIKTI = `${D}/donus`;
mkdirSync(CIKTI, { recursive: true });

const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
/** Koşul doğru olana kadar (en çok sn saniye) bekler. */
const olana = async (f, sn) => {
  for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(100)) if (await f()) return true;
  return false;
};
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
/** Sahte modele şu andan sonra gelen yanıt istekleri. */
const isteklerSonra = async (n) => (await gunluk()).slice(n).filter((x) => x.split(" ")[1] === "response.create");
const istendi = async (n, metin) => (await isteklerSonra(n)).some((x) => x.includes(metin));

const MOLA = "Kullanıcı kısa bir aradan sonra derse döndü";
const YARIM = "sözün yarıda kaldı";
const SELAM = "Kullanıcıyı tek kısa cümleyle selamla";

// ---------- 1) Sunucu ----------
/** Telefon gibi bağlanır; hazır olana kadar bekler. */
async function baglan(sorgu) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&proje=tig-ilk-adim&adim=1&${sorgu}`);
  const b = { ws, olay: [], kapandi: false, var: (t) => b.olay.some((x) => x.type === t) };
  ws.onmessage = (m) => b.olay.push(JSON.parse(m.data));
  ws.onclose = () => (b.kapandi = true);
  await olana(() => b.var("atolyem.hazir") || b.kapandi, 5);
  return b;
}
const cihaz = () => "deneme-dn-" + randomBytes(8).toString("hex");
/** Bir oturumu verilen yolla kapatır, aynı cihazla yeniden bağlanır; hocaya giden ilk isteği döner. */
async function donus(kapat, sorgu, dil = "") {
  const c = cihaz();
  const a = await baglan(`cihaz=${c}&devam=0${dil}`);
  await kapat(a);
  await olana(() => a.kapandi, 3);
  await bekle(500);
  const n = (await gunluk()).length;
  const b = await baglan(`cihaz=${c}&devam=1${dil}${sorgu}`);
  await bekle(700);
  const ilk = (await isteklerSonra(n)).join("\n");
  return { b, n, hazir: b.var("atolyem.hazir"), ilk };
}
const beklet = async (a) => {
  await olana(() => a.var("response.done"), 5);
  a.ws.send(JSON.stringify({ type: "bitir" }));
};
const sessizkenKopar = async (a) => {
  await olana(() => a.var("response.done"), 5);
  a.ws.close();
};
const sozdeKopar = async (a) => {
  await olana(() => a.var("response.done"), 5);
  a.ws.send(JSON.stringify({ type: "kontrol" }));
  await olana(() => a.olay.at(-1).type !== "response.done", 5);
  a.ws.close();
};

async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
await ayar({ ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000", sus_sn: "15" });

// Şebekeden çıkan telefon: bağlantı açık görünür, hiçbir şey gelmez. Sonucuna en sonda bakılır.
const susan = { cihaz: cihaz(), t0: Date.now() };
susan.b = await baglan(`cihaz=${susan.cihaz}&devam=0`);
susan.b.ws.addEventListener("close", () => (susan.ms = Date.now() - susan.t0));

{
  // Ağ değişti: eski bağlantı sunucuda açık, telefon yeniden bağlanıyor.
  const c = cihaz();
  const a = await baglan(`cihaz=${c}&devam=0`);
  await olana(() => a.var("response.done"), 5);
  const t0 = Date.now();
  const b = await baglan(`cihaz=${c}&devam=1`);
  not("ağ değişince yeni bağlantı dersi devralıyor", b.var("atolyem.hazir"), `${Date.now() - t0} ms`);
  await olana(() => a.kapandi, 3);
  not("eski bağlantı kapanıyor", a.kapandi && a.olay.some((x) => x.kod === "devralindi"));
  b.ws.close();
}
{
  let r = await donus(beklet, "");
  not("eski uygulama: beklemeden dönünce ilk sözü hoca söylüyor", r.ilk.includes(MOLA), r.ilk.slice(13, 110));
  r.b.ws.close();
  r = await donus(beklet, "", "&dil=en-US");
  not("İngilizcede de", r.ilk.includes("The user is back in the lesson after a short pause"), r.ilk.slice(13, 110));
  r.b.ws.close();
  r = await donus(sozdeKopar, "");
  not("eski uygulama: söz yarıda kopunca hoca yeniden söylüyor", r.ilk.includes(YARIM), r.ilk.slice(13, 110));
  r.b.ws.close();
  r = await donus(sessizkenKopar, "");
  not("sessizken kopunca hoca söze girmiyor", r.hazir && !r.ilk, r.ilk.slice(13, 110));
  r.b.ws.close();

  const n = (await gunluk()).length;
  const b = await baglan(`cihaz=${cihaz()}&devam=1`);
  await bekle(700);
  const ilk = (await isteklerSonra(n)).join("\n");
  not("ilk bağlantı hiç tutmadıysa ders selamla başlıyor", ilk.includes(SELAM), ilk.slice(13, 110));
  b.ws.close();

  r = await donus(beklet, "&donus=yok");
  not("yeni uygulama: yalnız tazelendiyse hoca söze girmiyor", r.hazir && !r.ilk);
  r.b.ws.close();
  r = await donus(sessizkenKopar, "&donus=yarim");
  not("yeni uygulama: söz yarıda kaldıysa hoca sürdürüyor", r.ilk.includes(YARIM));
  r.b.ws.close();
  r = await donus(beklet, "&donus=ses");
  const once = r.hazir && !r.ilk;
  r.b.ws.send(JSON.stringify({ type: "donus" }));
  not("yeni uygulama: sesle dönüldüyse hoca bekliyor, uygulama isteyince konuşuyor", once && (await olana(() => istendi(r.n, MOLA), 3)));
  r.b.ws.close();
}

// ---------- 2) Uygulama ----------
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
await ctx.addInitScript(() => {
  // Mikrofon sessizdir, __konus(ms) ses verir. __ileri(ms) saati ilerletir (3,5 dakikalık sessizlik beklenmez).
  let kayma = 0;
  const simdi = Date.now.bind(Date);
  Date.now = () => simdi() + kayma;
  window.__ileri = (ms) => void (kayma += ms);
  // Saniyede bir yapılan denetimler sık yapılır: saat ileri alınırken sayaçlar işlemeye devam eder.
  const aralik = window.setInterval.bind(window);
  window.setInterval = (f, ms, ...a) => aralik(f, ms === 1000 ? 200 : ms, ...a);
  const md = navigator.mediaDevices;
  const al = md.getUserMedia.bind(md);
  window.__izler = [];
  md.getUserMedia = async (k) => {
    const a = await al(k);
    window.__izler.push(...a.getTracks());
    if (!k.audio) return a;
    const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), h = c.createMediaStreamDestination();
    g.gain.value = 0;
    o.connect(g).connect(h);
    o.start();
    window.__konus = (ms) => { g.gain.value = 0.4; setTimeout(() => (g.gain.value = 0), ms); };
    a.getAudioTracks().forEach((i) => i.stop());
    window.__izler.push(...h.stream.getTracks());
    return new MediaStream([...a.getVideoTracks(), ...h.stream.getAudioTracks()]);
  };
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("  SAYFA HATASI:", e.message));
const kanallar = [];
/** Sunucudan gelen ileti telefona varmadan bağlantı kopsun mu? */
let kopar = () => false;
/** Ağ sessizce gitti: süren bağlantılarda iki yöne de ileti geçmez, kapanış da duyulmaz. */
let olu = new Set();
/** İnternet hiç yok: yeni bağlantı kurulamaz. */
let internetsiz = false;
await page.routeWebSocket(/\/api\/canli/, (ws) => {
  if (internetsiz) return ws.close();
  const sunucu = ws.connectToServer();
  const k = { q: new URL(ws.url()).searchParams, ws, hazirT: 0, birikim: 0 };
  kanallar.push(k);
  ws.onMessage((m) => {
    if (olu.has(k)) return;
    if (k.hazirT && Date.now() - k.hazirT < 80 && String(m).includes('"ses"')) k.birikim++;
    sunucu.send(m);
  });
  ws.onClose(() => olu.has(k) || sunucu.close());
  sunucu.onMessage((m) => {
    if (olu.has(k)) return;
    const x = JSON.parse(m);
    if (kopar(x)) {
      kopar = () => false;
      return ws.close(); // yalnız telefon tarafı kopar, sunucu bir şey duymaz
    }
    ws.send(m);
    if (x.type === "atolyem.hazir") k.hazirT = Date.now();
  });
});
const ekran = (ad) => page.screenshot({ path: `${CIKTI}/${ad}.png` });
const son = () => kanallar.at(-1);
/** Yeni bir bağlantı açılıp hazır olana kadar bekler. */
const yeniKanal = (n) => olana(() => kanallar.length > n && son().hazirT, 20);
const canli = () => page.locator(".kontroller").isVisible();
/** Hoca susunca devam edilir. */
const sussun = async () => (await bekle(600), page.waitForFunction(() => !document.body.innerText.includes("Hoca konuşuyor"), null, { timeout: 15000 }));
async function beklemeyeAl() {
  await sussun();
  // Tek adımda 45 saniyeyi aşan boşluk, telefonun uygulamayı uyutması sayılır (uc.mjs cikis). Hoca bu arada bir daha
  // konuşursa sessizlik baştan sayılır.
  for (let i = 0; i < 18 && !(await page.getByText("Hoca bekliyor").isVisible()); i++) {
    await page.evaluate(() => window.__ileri(36_000));
    await bekle(300);
  }
  await page.getByText("Hoca bekliyor").waitFor({ timeout: 8000 });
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
  await page.getByRole("button", { name: /Hocayı çağır/ }).waitFor();
  await bekle(1200);

  let n = (await gunluk()).length;
  kopar = (x) => x.type === "response.created";
  await page.getByRole("button", { name: /Hocayı çağır/ }).click();
  await yeniKanal(1);
  await bekle(700);
  const selamlar = (await isteklerSonra(n)).filter((x) => x.includes(SELAM)).length;
  not("hocanın ilk sözü gelmeden kopunca ders baştan açılıyor", son().q.get("devam") === "0" && selamlar === 2, `${kanallar.length} bağlantı, ${selamlar} selam`);
  await page.locator(".kontroller").waitFor({ timeout: 15000 });

  await sussun();
  n = kanallar.length;
  son().ws.close();
  const dondu = await yeniKanal(n);
  not("ağ değişince ders sürüyor", dondu && kanallar.length === n + 1 && (await canli()), `${kanallar.length - n} yeni bağlantı, donus=${son().q.get("donus")}`);

  await sussun();
  n = kanallar.length;
  olu = new Set(kanallar);
  let t0 = Date.now();
  const dondu2 = await yeniKanal(n);
  not("ağ sessizce gidince uygulama anlayıp yeniden bağlanıyor", dondu2 && kanallar.length === n + 1 && (await canli()), `${((Date.now() - t0) / 1000).toFixed(1)} sn`);

  await sussun();
  n = kanallar.length;
  let g = (await gunluk()).length;
  internetsiz = true;
  son().ws.close();
  await bekle(8500);
  internetsiz = false;
  not("internet 9 saniye gidince ders bitmiyor, ilk sözü hoca söylüyor", (await yeniKanal(n)) && son().q.get("donus") === "mola" && (await olana(() => istendi(g, MOLA), 3)) && (await canli()), `donus=${son().q.get("donus")}`);

  n = kanallar.length;
  g = (await gunluk()).length;
  await beklemeyeAl();
  await ekran("1-bekliyor");
  await page.evaluate(() => window.__konus(1500));
  await yeniKanal(n);
  await olana(async () => (await gunluk()).slice(g).some((x) => / yanit konusma/.test(x)), 8);
  const k = son();
  not("sesle dönünce söylediği hocaya gidiyor", k.q.get("donus") === "ses" && k.birikim >= 5, `${k.birikim} parça`);
  not("hoca ona yanıt veriyor", (await gunluk()).slice(g).some((x) => / yanit konusma/.test(x)) && !(await istendi(g, MOLA)));

  g = (await gunluk()).length;
  await beklemeyeAl();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByText("Hoca konuşuyor").waitFor({ timeout: 10000 });
  not("Devam et'e dokununca ilk sözü hoca söylüyor", son().q.get("donus") === "mola" && (await istendi(g, MOLA)));
  await ekran("2-devam-et");

  g = (await gunluk()).length;
  await fetch(`${MODEL}/sagir/1`);
  await beklemeyeAl();
  await page.evaluate(() => window.__konus(600));
  t0 = Date.now();
  not("sesle dönüldü ama anlaşılmadıysa hoca söze giriyor", await olana(() => istendi(g, MOLA), 15), `${((Date.now() - t0) / 1000).toFixed(1)} sn`);
  await fetch(`${MODEL}/sagir/0`);

  await sussun();
  await bekle(5200); // sahte model bir yanıttan sonra 5 saniye yeni söz duymaz
  g = (await gunluk()).length;
  n = kanallar.length;
  kopar = (x) => x.type === "atolyem.altyazi";
  await page.evaluate(() => window.__konus(1500));
  await yeniKanal(n);
  not("hocanın sözü yarıda kopunca hoca yeniden söylüyor", (await olana(() => istendi(g, YARIM), 5)) && son().q.get("donus") === "yarim", `donus=${son().q.get("donus")}`);
  await ekran("3-yarim");

  // Unutulan mola ve açık bırakılan masa kontrolü yarım saatte kapanır: kamera ve mikrofon saatlerce açık kalmasın.
  const kapandiMi = () => page.getByText("Ders duraklatıldı.").isVisible();
  const acikIz = () => page.evaluate(() => window.__izler.filter((i) => i.readyState === "live").length);
  /** Saati adım adım ilerletir, ders kapanınca durur; geçen dakikayı döndürür. */
  const otur = async (dk) => {
    let gecen = 0;
    for (; gecen < dk && !(await kapandiMi()); gecen += 0.6) {
      await page.evaluate(() => window.__ileri(36_000));
      await bekle(300);
    }
    return Math.round(gecen);
  };
  await beklemeyeAl();
  n = kanallar.length;
  let dk = await otur(27);
  not("yarım saatten kısa molada ders açık", !(await kapandiMi()) && (await acikIz()) >= 2, `${dk} dk, ${await acikIz()} iz açık`);
  dk += await otur(6);
  not("yarım saatlik molada ders duraklatılıyor, kamera ve mikrofon kapanıyor", (await kapandiMi()) && !(await acikIz()) && kanallar.length === n, `${dk} dk, ${await acikIz()} iz açık`);
  const yazi = (await page.locator(".ekran.son").innerText()).replace(/\s+/g, " ");
  not("mola derse yazılmıyor, nedeni söyleniyor", /Yarım saat bekledim/.test(yazi) && +(yazi.match(/(\d+) DK/)?.[1] ?? 99) < 30, yazi.slice(0, 160));
  await ekran("4-uzun-mola");
  await page.getByRole("button", { name: "Kaldığın yerden devam et" }).first().click();
  await page.getByRole("button", { name: /Hocayı çağır|Derse devam/ }).first().waitFor({ timeout: 8000 });
  await bekle(1200);
  dk = await otur(33);
  not("açık bırakılan masa kontrolü de kapanıyor", (await kapandiMi()) && !(await acikIz()) && kanallar.length === n && dk >= 28, `${dk} dk, ${await acikIz()} iz açık`);
} catch (e) {
  not("uygulama denemesinde beklenmeyen hata", false, String((e && e.stack) || e));
  await ekran("hata");
}
await fetch(`${MODEL}/sagir/0`);
await olana(() => susan.b.kapandi, 25);
await bekle(500);
const kalanSn = (await (await fetch(`${S}/api/durum?cihaz=${susan.cihaz}`)).json()).kalan_sn;
not("susan telefonun dersi kapanıyor", susan.b.olay.some((x) => x.kod === "istemci_sustu"), `${Math.round((susan.ms || 0) / 1000)} sn`);
not("sustuğu süre işlemiyor", kalanSn >= 588 && kalanSn <= 591, `600 saniyeden ${kalanSn} kaldı`);
await ayar({ ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", sus_sn: "60" });
await tarayici.close();
console.log("\nÖZET:", sonuc.filter(Boolean).length, "/", sonuc.length, "geçti");
process.exit(sonuc.every(Boolean) ? 0 : 1);
