// Yerel deneme: kopan ve değişen bağlantı (önce sofrato/deneme/baslat.sh). Telefon tünele girince ya da kablosuzdan
// hücresele geçince bağlantı açık görünür ama hiçbir şey geçmez, kapanış da gelmez; iOS uygulamadan çıkışı bazen ancak
// dönüşte haber verir; internet bir süre hiç olmayabilir. Beklenen: uygulama kendisi yeniden bağlanır ve ilk sözü şef
// söyler, sunucu eski oturumu kapatır ve süresi işlemeye devam etmez. Uygulamadan 45 sn'den uzun çıkılınca ise pişirme
// duraklar: telefon uygulamayı uyutup sayaçları durdursa da dönüşte kamera ve şef kendiliğinden açılmaz.
// Bağlanırken çıkılırsa arka planda denenmez, dönünce hemen bağlanılır. Unutulan mola yarım saatte kapanır.
// Şef ilk sözünü bitirmeden bağlantı kapanırsa yenisinde o sözü baştan söyler.
// Parçalar dört sırada aynı anda çalışır (yaklaşık 110 sn).
// Kullanım: NODE_PATH=$(npm root -g) node sofrato/deneme/baglanti.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme"; // baslat.sh ile aynı klasör
const WebSocket = createRequire(`${D}/package.json`)("ws");
const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const SUNUCU = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const KOPUK_SN = +readFileSync(new URL("../sunucu/worker.js", import.meta.url), "utf8").match(/kopuk_sn: (\d+)/)[1];

let gecen = 0;
let kalan = 0;
const sonuc = (ad, ok, ek = "") => {
  if (ok) gecen++;
  else kalan++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const yeniCihaz = (ad) => `baglanti-${ad}-${Math.random().toString(36).slice(2, 14).padEnd(12, "0")}`;

/** Uygulamasız istemci: gelen olaylar (zaman, tür, kod) ve kapanış. */
function istemci(cihaz) {
  const ws = new WebSocket(`${SUNUCU.replace("http", "ws")}/api/canli?${new URLSearchParams({ cihaz, tarif: "menemen", adim: "0", devam: "0", platform: "ios", dil: "tr" })}`, { headers: { Origin: "capacitor://localhost" } });
  const olay = [];
  ws.on("message", (v) => {
    const x = JSON.parse(v.toString());
    if (x.type !== "response.output_audio.delta") olay.push({ t: Date.now(), tip: x.type, kod: x.kod });
  });
  ws.on("close", () => olay.push({ t: Date.now(), tip: "kapandi" }));
  ws.on("error", () => {});
  const gelince = async (tip, sn = 15) => {
    for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(50)) {
      const o = olay.find((x) => x.tip === tip);
      if (o) return o;
    }
    return null;
  };
  return { ws, olay, gelince, gonder: (x) => ws.send(JSON.stringify(x)) };
}

async function agDegisti() {
  const cihaz = yeniCihaz("ag");
  const eski = istemci(cihaz);
  if (!(await eski.gelince("sofrato.hazir"))) return sonuc("ağ değişimi: ilk oturum açıldı", false);
  const yeni = istemci(cihaz);
  const [hazir, durdu] = await Promise.all([yeni.gelince("sofrato.hazir"), eski.gelince("sofrato.durdu")]);
  sonuc("ağ değişimi: aynı telefonun yeni bağlantısı hemen açıldı", !!hazir && !yeni.olay.some((o) => o.tip === "sofrato.durdu"), JSON.stringify(yeni.olay.slice(0, 2)));
  sonuc("ağ değişimi: eski oturum kapandı", durdu?.kod === "yeni_baglanti", durdu?.kod);
  await bekle(1000);
  sonuc("ağ değişimi: yeni oturum sürüyor", yeni.ws.readyState === 1);
  yeni.gonder({ type: "bitir" });
}

async function telefonSustu() {
  const cihaz = yeniCihaz("sus");
  const [yoklayan, eskiSurum] = [istemci(cihaz), istemci(yeniCihaz("eski"))];
  if (!(await yoklayan.gelince("sofrato.hazir")) || !(await eskiSurum.gelince("sofrato.hazir"))) return sonuc("susan telefon: oturumlar açıldı", false);
  yoklayan.gonder({ type: "ping" });
  sonuc("yoklama yanıtlanıyor", !!(await yoklayan.gelince("sofrato.nabiz", 3)));
  const t0 = Date.now();
  const durdu = await yoklayan.gelince("sofrato.durdu", KOPUK_SN + 8);
  sonuc("susan telefonun oturumu kapandı", durdu?.kod === "kopuk", durdu && `${((durdu.t - t0) / 1000).toFixed(1)} sn sonra`);
  await bekle(3000);
  sonuc("yoklama yollamayan eski uygulamanın oturumu açık kaldı", eskiSurum.ws.readyState === 1);
  eskiSurum.gonder({ type: "bitir" });
  const kalanSn = async () => (await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json()).kalan_sn;
  const once = await kalanSn();
  await bekle(3000);
  const sonra = await kalanSn();
  sonuc("kapandıktan sonra süre işlemiyor", once === sonra, `${once} sn → ${sonra} sn`);
}

/** Uygulamada canlı şef. `baglantilar[i].olu` true olunca o bağlantı iki yönde de susar ama açık kalır; `ag.kesik` true
 *  iken telefonun interneti yok gibidir: açık bağlantı düşer, yenisi kurulamaz, sunucu bunu duymaz. */
async function uygulama(tarayici, ad, kesik = false, cagir = true, yer = {}) {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, locale: "tr", hasTouch: true, reducedMotion: "reduce", permissions: ["microphone", "camera"] });
  const s = await ctx.newPage();
  s.on("pageerror", (h) => sonuc(`${ad}: sayfa hatası`, false, h.message));
  const baglantilar = [];
  const ag = { kesik, kesilen: 0 };
  await s.routeWebSocket(/\/api\/canli/, (istemciUcu) => {
    if (ag.kesik) {
      ag.kesilen++;
      return void istemciUcu.close({ code: 1001 });
    }
    const b = { t: Date.now(), adres: istemciUcu.url(), olu: false, gelen: [], giden: [], dusur: () => { b.olu = true; istemciUcu.close({ code: 1001 }); } };
    baglantilar.push(b);
    const sunucuUcu = istemciUcu.connectToServer();
    istemciUcu.onMessage((m) => { if (b.olu) return; b.giden.push({ t: Date.now(), tip: JSON.parse(m).type }); sunucuUcu.send(m); });
    sunucuUcu.onMessage((m) => { if (b.olu) return; b.gelen.push({ t: Date.now(), tip: JSON.parse(m).type }); istemciUcu.send(m); });
    istemciUcu.onClose((kod, neden) => { if (!b.olu) sunucuUcu.close({ code: kod === 1005 ? 1000 : kod, reason: neden }); });
    sunucuUcu.onClose((kod, neden) => { if (!b.olu) istemciUcu.close({ code: kod === 1005 ? 1000 : kod, reason: neden }); });
  });
  const kayit = { cihaz: yeniCihaz(ad), ayar: { dil: "tr" }, onay: { t: Date.now(), surum: 2, yazi: 1 }, profil: { diyet: "", kacin: [] }, ilerleme: { menemen: { adim: 2, tamam: [0, 1], son: Date.now() - 36e5, ...yer } }, son_tarif: "menemen" };
  await ctx.addInitScript((k) => localStorage.getItem("sofrato") || localStorage.setItem("sofrato", k), JSON.stringify(kayit));
  // Uyutulan uygulama: sayaçlar işlemeden saat ilerler (__ileri), çıkış istenen anda haber verilir (__gizli).
  await ctx.addInitScript(() => {
    const [simdi, ac] = [Date.now.bind(Date), navigator.mediaDevices?.getUserMedia.bind(navigator.mediaDevices)];
    Object.assign(window, { __ileri: 0, __gizli: false, __kanallar: [] });
    Date.now = () => simdi() + window.__ileri;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => window.__gizli });
    if (ac) navigator.mediaDevices.getUserMedia = async (x) => { const a = await ac(x); window.__kanallar.push(...a.getTracks()); return a; };
  });
  await s.goto(ADRES);
  await s.waitForFunction(() => window.__sofrato?.ui?.yuklendi, null, { timeout: 30000 });
  await s.evaluate(() => { const x = window.__sofrato; x.git("tarif", x.tarifBul("menemen")); });
  await s.locator(".eylem-icerik .dugme").first().click();
  await s.waitForFunction(() => window.__sofrato.ders.etkin, null, { timeout: 15000 });
  await s.waitForTimeout(1000);
  if (cagir) await s.locator(".alt-eylem .ana-dugme").click();
  const gelince = async (sira, tip, sn) => {
    for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(50)) {
      const o = baglantilar[sira]?.gelen.find((x) => x.tip === tip);
      if (o) return o;
    }
    return null;
  };
  return { ctx, s, baglantilar, ag, gelince };
}

async function tunel(tarayici) {
  const u = await uygulama(tarayici, "tunel");
  if (!(await u.gelince(0, "sofrato.hazir", 20))) return sonuc("tünel: oturum açıldı", false);
  sonuc("tünel: uygulama bağlantıyı yokluyor", !!(await u.gelince(0, "sofrato.nabiz", 12)));
  u.baglantilar[0].olu = true;
  const t0 = Date.now();
  const hazir = await u.gelince(1, "sofrato.hazir", 35);
  sonuc("tünel: ölen bağlantı yerine yenisi kuruldu", !!hazir, hazir ? `${((hazir.t - t0) / 1000).toFixed(1)} sn sonra` : "kurulmadı");
  const adres = u.baglantilar[1]?.adres ?? "";
  sonuc("tünel: şefe internetin koptuğu söylendi", /[?&]devam=1/.test(adres) && /[?&]koptu=1/.test(adres) && /[?&]dondu=0/.test(adres));
  sonuc("tünel: dönünce ilk sözü şef söyledi", !!hazir && !!(await u.gelince(1, "response.output_audio.delta", 8)));
  sonuc("tünel: tek yeni bağlantı, ekran canlı", u.baglantilar.length === 2 && (await u.s.evaluate(() => window.__sofrato.ders.etkin?.hal)) === "canli", `${u.baglantilar.length} bağlantı`);
  await u.ctx.close();
}

async function gecCikis(tarayici) {
  const u = await uygulama(tarayici, "gec");
  if (!(await u.gelince(0, "sofrato.hazir", 20))) return sonuc("geç gelen çıkış: oturum açıldı", false);
  await u.gelince(0, "response.output_audio.delta", 8);
  await u.s.evaluate(() => { for (let i = 0; i < 2; i++) document.dispatchEvent(new Event("visibilitychange")); });
  await bekle(300);
  // Aynı anda gelen ikinci haber, henüz açılmamış bağlantının yerine yenisini koyar: şef sonuncusunda gelir.
  const hazir = await u.gelince(u.baglantilar.length > 2 ? 2 : 1, "sofrato.hazir", 10);
  sonuc("geç gelen çıkış: pişirme durup yeniden bağlandı", !!hazir && u.baglantilar[0].giden.some((g) => g.tip === "bitir"));
  await bekle(2000);
  sonuc("geç gelen çıkış: ekran canlı", (await u.s.evaluate(() => window.__sofrato.ders.etkin?.hal)) === "canli", `${u.baglantilar.length} bağlantı`);
  await u.ctx.close();
}

async function kesinti(tarayici) {
  const [u, ilk] = await Promise.all([uygulama(tarayici, "kesinti"), uygulama(tarayici, "ilk", true)]);
  const t1 = Date.now();
  const yazi = await ilk.s.getByText("Bağlantı koptu.").first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  sonuc("internet yok: ilk bağlantı üç denemeden sonra haber veriyor", yazi && ilk.ag.kesilen === 4, `${((Date.now() - t1) / 1000).toFixed(1)} sn, ${ilk.ag.kesilen} deneme`);
  await ilk.ctx.close();
  if (!(await u.gelince(0, "sofrato.hazir", 20))) return sonuc("kesinti: oturum açıldı", false);
  await u.gelince(0, "response.done", 10);
  // Zamanlayıcı kesinti sırasında dolar: dönen şef önce onu haber verir.
  await u.s.evaluate(() => window.__sofrato.ders.etkin.zamanlayiciKur(0.1, "Makarna", false));
  await bekle(300);
  u.ag.kesik = true;
  u.baglantilar[0].dusur();
  await bekle(10000);
  sonuc("kesinti: 10 saniye internetsiz kalınca pişirme bitmedi", !(await u.s.getByText("Bağlantı koptu.").count()) && u.ag.kesilen >= 3, `${u.ag.kesilen} deneme`);
  u.ag.kesik = false;
  const t0 = Date.now();
  const hazir = await u.gelince(1, "sofrato.hazir", 15);
  sonuc("kesinti: internet gelince kendiliğinden bağlandı", !!hazir, hazir ? `${((hazir.t - t0) / 1000).toFixed(1)} sn sonra` : "kurulmadı");
  sonuc("kesinti: dönünce ilk sözü şef söyledi", !!hazir && /[?&]koptu=1/.test(u.baglantilar[1].adres) && !!(await u.gelince(1, "response.output_audio.delta", 8)));
  sonuc("kesinti: arada süresi dolan zamanlayıcı şefe söylendi", /[?&]uyandi=Makarna/.test(u.baglantilar[1]?.adres ?? ""));
  await u.ctx.close();
}

/** Şef ilk sözünü bitirmeden uygulamadan çıkılır ya da internet kopar: dönünce susup beklemez, sözünü yeniden söyler. */
async function yarimSoz(tarayici, geri) {
  const ad = geri ? "yarıda kalan tekrar hoş geldin" : "yarıda kalan karşılama";
  const u = await uygulama(tarayici, geri ? "yarim-geri" : "yarim", false, true, geri ? { iz: ["Şef: Soğanı pembeleştir."], izT: Date.now() - 20 * 60e3 } : {});
  const olay = () => document.dispatchEvent(new Event("visibilitychange"));
  const cikDon = async () => {
    await u.s.evaluate(`window.__gizli = true; (${olay})()`);
    await bekle(600);
    await u.s.evaluate(`window.__gizli = false; (${olay})()`);
  };
  const beklenen = geri ? /[?&]devam=1.*[?&]dondu=20/ : /[?&]devam=0/;
  if (!(await u.gelince(0, "response.output_audio.delta", 25))) return sonuc(`${ad}: oturum açıldı`, false);
  await cikDon();
  const yarim = !u.baglantilar[0].gelen.some((x) => x.tip === "response.done");
  sonuc(`${ad}: çıkıp dönünce şef yeniden söyledi`, yarim && !!(await u.gelince(1, "response.output_audio.delta", 10)) && beklenen.test(u.baglantilar[1].adres), yarim ? u.baglantilar[1]?.adres.match(/[?&](devam|dondu)=\d+/g)?.join("") : "çıkış geç kaldı");
  u.baglantilar[1].dusur();
  sonuc(`${ad}: bağlantı kopunca da yeniden söyledi`, !!(await u.gelince(2, "response.output_audio.delta", 10)) && beklenen.test(u.baglantilar[2].adres), u.baglantilar[2]?.adres.match(/[?&](devam|dondu)=\d+/g)?.join(""));
  await u.gelince(2, "response.done", 10);
  await bekle(300);
  await cikDon();
  const hazir = await u.gelince(3, "sofrato.hazir", 10);
  sonuc(`${ad}: söz bittikten sonraki kısa çıkışta şef sessizce sürdü`, !!hazir && /[?&]devam=1/.test(u.baglantilar[3].adres) && !/[?&]dondu=/.test(u.baglantilar[3].adres), u.baglantilar[3]?.adres.match(/[?&](devam|dondu)=\d+/g)?.join(""));
  await u.ctx.close();
}

/** Bağlanırken uygulamadan çıkış: Android 15 ve sonrası arka plandaki uygulamanın ağını keser. */
async function agsizCikis(tarayici) {
  const u = await uygulama(tarayici, "agsiz", true);
  const olay = () => document.dispatchEvent(new Event("visibilitychange"));
  await u.s.evaluate(`window.__gizli = true; (${olay})()`);
  await bekle(12000);
  const [hal, denenen] = [await u.s.evaluate(() => window.__sofrato.ders.etkin?.hal), u.ag.kesilen];
  sonuc("bağlanırken çıkış: 12 saniye sonra pişirme bitmemiş, arka planda denenmemiş", hal === "baglaniyor" && denenen <= 2, `${hal ?? "bitti"}, ${denenen} deneme`);
  u.ag.kesik = false;
  const t0 = Date.now();
  await u.s.evaluate(`window.__gizli = false; (${olay})()`);
  const hazir = await u.gelince(0, "sofrato.hazir", 10);
  sonuc("bağlanırken çıkış: dönünce hemen bağlandı", !!hazir && hazir.t - t0 < 3000, hazir ? `${((hazir.t - t0) / 1000).toFixed(1)} sn sonra` : "kurulmadı");
  await u.ctx.close();
}

/** Unutulan mola: yarım saat sonra kamera ve mikrofon kapanır; şefin döneceği zamanlayıcı yakınsa o beklenir. */
async function uzunMola(tarayici) {
  const [u, h] = await Promise.all([uygulama(tarayici, "mola"), uygulama(tarayici, "hazirlik", false, false)]);
  const durum = (x) => x.s.evaluate(() => ({ hal: window.__sofrato.ders.etkin?.hal, kod: window.__sofrato.ders.sonuc?.kod, dk: window.__sofrato.ders.sonuc?.sureDk, acik: window.__kanallar.filter((k) => k.readyState === "live").length }));
  const geri = (x, dk) => x.s.evaluate((m) => { window.__sofrato.ders.etkin.molaT -= m * 60000; }, dk);
  if (!(await u.gelince(0, "sofrato.hazir", 25))) return sonuc("uzun mola: oturum açıldı", false);
  await u.gelince(0, "response.done", 10);
  await u.s.evaluate(() => { const d = window.__sofrato.ders.etkin; d.zamanlayiciKur(60, "Fırın", false); d.beklemeyeAl(); });
  await geri(u, 29);
  await bekle(1500);
  const erken = await durum(u);
  sonuc("uzun mola: 29. dakikada şef hâlâ bekliyor, kamera açık", erken.hal === "bekliyor" && erken.acik > 0, `${erken.hal ?? erken.kod}, ${erken.acik} açık`);
  await geri(u, 2);
  await bekle(1500);
  const zamanli = await durum(u);
  sonuc("uzun mola: yakında dolacak zamanlayıcı beklenir", zamanli.hal === "bekliyor", zamanli.hal ?? zamanli.kod);
  await u.s.evaluate(() => { const d = window.__sofrato.ders.etkin; d.zamanlayiciSil(d.zamanlayicilar[0].id); });
  await bekle(1500);
  const son = await durum(u);
  sonuc("uzun mola: yarım saat dolunca pişirme duraklatıldı, kamera ve mikrofon kapandı", son.kod === "mola" && son.acik === 0 && (await u.s.getByText("Pişirme duraklatıldı.").count()) > 0, `${son.hal ?? son.kod}, ${son.acik} açık`);
  sonuc("uzun mola: bekleme pişirme süresine yazılmadı", son.dk === 1, `${son.dk} dk`);
  await u.s.getByText("Kaldığın yerden devam et").first().click();
  const hazir = await u.gelince(1, "sofrato.hazir", 15);
  sonuc("uzun mola: tek dokunuşla şef kaldığı yerden sürdü", !!hazir && /[?&]devam=1/.test(u.baglantilar[1].adres));
  await u.ctx.close();
  // Şef hiç çağrılmadan açık bırakılan hazırlık.
  const once = await durum(h);
  await geri(h, 31);
  await bekle(1500);
  const acikKalan = await durum(h);
  sonuc("açık bırakılan hazırlık: yarım saatte kapandı", once.hal === "hazirlik" && once.acik > 0 && acikKalan.kod === "mola" && acikKalan.acik === 0, `${acikKalan.hal ?? acikKalan.kod}, ${acikKalan.acik} açık`);
  await h.s.getByText("Kaldığın yerden devam et").first().click();
  await bekle(1500);
  sonuc("açık bırakılan hazırlık: dönünce yine masa kontrolü açıldı, şef kendiliğinden bağlanmadı", (await durum(h)).hal === "hazirlik" && h.baglantilar.length === 0);
  await h.ctx.close();
}

/** Uygulamadan çıkış ve dönüş. sira "zamaninda": çıkış hemen haber verilir; "gec": iOS ikisini de dönüşte haber verir;
 *  "sayac": dönüşte önce uygulamanın kendi sayacı işler, haber sonra gelir. */
async function uzunCikis(tarayici, sira, sn, zamanlayici = false) {
  const ad = `${sn < 45 ? "kısa" : "uzun"} çıkış (${{ zamaninda: "haberli", gec: "haber dönüşte", sayac: "önce sayaç" }[sira]}, ${sn} sn)`;
  const u = await uygulama(tarayici, `cikis-${sira}-${sn}`);
  if (!(await u.gelince(0, "sofrato.hazir", 25))) return sonuc(`${ad}: oturum açıldı`, false);
  await u.gelince(0, "response.done", 10);
  const olay = () => document.dispatchEvent(new Event("visibilitychange"));
  if (sira === "zamaninda") {
    // Çıkıldıktan sonra, uygulama daha uyutulmadan dolan zamanlayıcı da dönüşte şefe söylenmeli.
    if (zamanlayici) await u.s.evaluate(() => window.__sofrato.ders.etkin.zamanlayiciKur(0.05, "Pilav", false));
    await u.s.evaluate(`window.__gizli = true; (${olay})()`);
    await bekle(zamanlayici ? 4500 : 600);
    await u.s.evaluate(`window.__ileri += ${sn * 1000}; window.__gizli = false; (${olay})()`);
  } else if (sira === "gec") {
    await u.s.evaluate(`window.__ileri += ${sn * 1000}; (${olay})(); (${olay})()`);
  } else {
    await u.s.evaluate(`window.__ileri += ${sn * 1000}`);
    await bekle(1500);
    await u.s.evaluate(`(${olay})(); (${olay})()`);
  }
  if (sn < 45) {
    const hazir = await u.gelince(1, "sofrato.hazir", 10);
    const hal = await u.s.evaluate(() => window.__sofrato.ders.etkin?.hal);
    sonuc(`${ad}: şef kendiliğinden döndü`, !!hazir && hal === "canli" && /[?&]dondu=1/.test(u.baglantilar[1].adres), hal ?? "bitti");
    return void (await u.ctx.close());
  }
  await bekle(2500);
  const d = await u.s.evaluate(() => ({ hal: window.__sofrato.ders.etkin?.hal, kod: window.__sofrato.ders.sonuc?.kod, dk: window.__sofrato.ders.sonuc?.sureDk, acik: window.__kanallar.filter((k) => k.readyState === "live").length, toplam: window.__kanallar.length }));
  const yazi = await u.s.getByText("Pişirme duraklatıldı.").count();
  sonuc(`${ad}: pişirme duraklatıldı, şef kendiliğinden bağlanmadı`, d.kod === "arka_plan" && yazi > 0 && u.baglantilar.length === 1, `${d.hal ?? d.kod}, ${u.baglantilar.length} bağlantı`);
  sonuc(`${ad}: kamera ve mikrofon kapandı, eski bağlantı bitti`, d.toplam > 0 && d.acik === 0 && u.baglantilar[0].giden.some((g) => g.tip === "bitir"), `${d.acik}/${d.toplam} açık`);
  sonuc(`${ad}: ara pişirme süresine yazılmadı`, d.dk === 1, `${d.dk} dk`);
  if (zamanlayici) {
    await u.s.getByText("Kaldığın yerden devam et").first().click();
    const hazir = await u.gelince(1, "sofrato.hazir", 15);
    const adres = u.baglantilar[1]?.adres ?? "";
    sonuc(`${ad}: tek dokunuşla sürdü, şef arayı ve süresi dolan zamanlayıcıyı biliyor`, !!hazir && /[?&]devam=1/.test(adres) && /[?&]uyandi=Pilav/.test(adres) && +(adres.match(/[?&]dondu=(\d+)/)?.[1] ?? 0) >= Math.floor(sn / 60), adres.match(/[?&]dondu=\d+/)?.[0]);
  }
  await u.ctx.close();
}

// Sahte model her 3. konuşmada bekleme zamanlayıcısı kurmasın.
await fetch(`${MODEL}/ayar?bekle=0`);
const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
const hepsi = (l) => Promise.all(l.map((p) => p.catch((e) => sonuc("beklenmeyen hata", false, String(e).slice(0, 300)))));
const YALNIZ = process.env.YALNIZ; // "ilk", "yarim", "mola" ya da "cikis": yalnız o parça
if (!YALNIZ || YALNIZ === "ilk") await hepsi([agDegisti(), telefonSustu(), tunel(tarayici), gecCikis(tarayici), kesinti(tarayici)]);
if (!YALNIZ || YALNIZ === "yarim") await hepsi([yarimSoz(tarayici, false), yarimSoz(tarayici, true)]);
if (!YALNIZ || YALNIZ === "mola") await hepsi([agsizCikis(tarayici), uzunMola(tarayici)]);
if (!YALNIZ || YALNIZ === "cikis") await hepsi([uzunCikis(tarayici, "zamaninda", 35), uzunCikis(tarayici, "zamaninda", 3 * 3600, true), uzunCikis(tarayici, "gec", 62), uzunCikis(tarayici, "sayac", 62)]);
await tarayici.close();
console.log(`\nÖZET: ${gecen} / ${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
