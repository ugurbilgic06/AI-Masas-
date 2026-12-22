// Yerel deneme: kopan ve değişen bağlantı (önce deneme/baslat.sh). Telefon tünele girince ya da kablosuzdan hücresele
// geçince bağlantı açık görünür ama hiçbir şey geçmez, kapanış da gelmez; iOS uygulamadan çıkışı bazen ancak dönüşte
// haber verir; internet bir süre hiç olmayabilir. Beklenen: uygulama kendisi yeniden bağlanır ve ilk sözü hoca söyler, sunucu eski dersi kapatır ve süresi
// işlemeye devam etmez. Parçalar aynı anda çalışır (yaklaşık 45 sn). Kullanım: node enstruman/deneme/baglanti.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const WebSocket = createRequire((process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme") + "/package.json")("ws");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const SUNUCU = "http://127.0.0.1:8787";
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };
const KOPUK_SN = +readFileSync(new URL("../sunucu/worker.js", import.meta.url), "utf8").match(/kopuk_sn: (\d+)/)[1];

/** Uygulamasız istemci: gelen olaylar (zaman, tür, kod) ve kapanış. */
function istemci(cihaz) {
  const ws = new WebSocket(`${SUNUCU.replace("http", "ws")}/api/canli?${new URLSearchParams({ cihaz, enstruman: "gitar", ders: "gitar-1", adim: "0", platform: "ios", dil: "tr" })}`, { headers: { Origin: "capacitor://localhost" } });
  const olay = [];
  ws.on("message", (v) => { const x = JSON.parse(v.toString()); if (x.type !== "response.output_audio.delta") olay.push({ t: Date.now(), tip: x.type, kod: x.kod }); });
  ws.on("close", () => olay.push({ t: Date.now(), tip: "kapandi" }));
  ws.on("error", () => {});
  const gelince = async (tip, sn = 15) => {
    for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(50)) { const o = olay.find((x) => x.tip === tip); if (o) return o; }
    return null;
  };
  return { ws, olay, gelince, gonder: (x) => ws.send(JSON.stringify(x)) };
}
const yeniCihaz = (ad) => `baglanti-${ad}-${Math.random().toString(36).slice(2, 14)}`;

async function agDegisti() {
  const cihaz = yeniCihaz("ag");
  const eski = istemci(cihaz);
  if (!(await eski.gelince("hoca.hazir"))) return sonuc("ağ değişimi: ilk ders açıldı", false);
  const yeni = istemci(cihaz);
  const [hazir, durdu] = await Promise.all([yeni.gelince("hoca.hazir"), eski.gelince("hoca.durdu")]);
  sonuc("ağ değişimi: aynı telefonun yeni bağlantısı hemen açıldı", !!hazir && !yeni.olay.some((o) => o.tip === "hoca.durdu"), JSON.stringify(yeni.olay.slice(0, 2)));
  sonuc("ağ değişimi: eski ders kapandı", durdu?.kod === "yeni_baglanti", durdu?.kod);
  await bekle(1000);
  sonuc("ağ değişimi: yeni ders sürüyor", yeni.ws.readyState === 1);
  yeni.gonder({ type: "bitir" });
}

async function telefonSustu() {
  const cihaz = yeniCihaz("sus");
  const [yoklayan, eskiSurum] = [istemci(cihaz), istemci(yeniCihaz("eski"))];
  if (!(await yoklayan.gelince("hoca.hazir")) || !(await eskiSurum.gelince("hoca.hazir"))) return sonuc("susan telefon: dersler açıldı", false);
  yoklayan.gonder({ type: "ping" });
  sonuc("yoklama yanıtlanıyor", !!(await yoklayan.gelince("hoca.nabiz", 3)));
  const t0 = Date.now();
  const durdu = await yoklayan.gelince("hoca.durdu", KOPUK_SN + 8);
  sonuc("susan telefonun dersi kapandı", durdu?.kod === "kopuk", durdu && `${((durdu.t - t0) / 1000).toFixed(1)} sn sonra`);
  await bekle(3000);
  sonuc("yoklama yollamayan eski uygulamanın dersi açık kaldı", eskiSurum.ws.readyState === 1);
  eskiSurum.gonder({ type: "bitir" });
  const once = (await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json()).kalan_sn;
  await bekle(3000);
  const sonra = (await (await fetch(`${SUNUCU}/api/durum?cihaz=${cihaz}`)).json()).kalan_sn;
  sonuc("kapandıktan sonra süre işlemiyor", once === sonra, `${once} sn → ${sonra} sn`);
}

/** Uygulamada canlı ders. `baglantilar[i].olu` true olunca bağlantı iki yönde de susar ama açık kalır; `ag.kesik` true
 *  iken telefonun interneti yok gibidir: açık bağlantı düşer, yenisi kurulamaz, sunucu bunu duymaz. */
async function uygulama(tarayici, ad, { kesik = false, adim = 0 } = {}) {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone", "camera"] });
  const s = await ctx.newPage();
  const ag = { baglantilar: [], kesik, kesilen: 0 };
  await s.routeWebSocket(/\/api\/canli/, (istemciUcu) => {
    if (ag.kesik) { ag.kesilen++; return void istemciUcu.close({ code: 1001 }); }
    const b = { t: Date.now(), adres: istemciUcu.url(), olu: false, gelen: [], giden: [], dusur: () => { b.olu = true; istemciUcu.close({ code: 1001 }); } };
    ag.baglantilar.push(b);
    const sunucuUcu = istemciUcu.connectToServer();
    istemciUcu.onMessage((m) => { if (b.olu) return; const x = JSON.parse(m); b.giden.push({ t: Date.now(), tip: x.type, metin: x.metin }); sunucuUcu.send(m); });
    sunucuUcu.onMessage((m) => { if (b.olu) return; b.gelen.push({ t: Date.now(), tip: JSON.parse(m).type }); istemciUcu.send(m); });
    istemciUcu.onClose((kod, neden) => { if (!b.olu) sunucuUcu.close({ code: kod === 1005 ? 1000 : kod, reason: neden }); });
    sunucuUcu.onClose((kod, neden) => { if (!b.olu) istemciUcu.close({ code: kod === 1005 ? 1000 : kod, reason: neden }); });
  });
  const kayit = { cihaz: yeniCihaz(ad), ayar: { dil: "tr", metronom: 0.8, gorunum: "acik" }, ilerleme: {}, gunler: [], sure: {}, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1" };
  await ctx.addInitScript((k) => localStorage.setItem("enstruman", k), JSON.stringify(kayit));
  await s.goto(ADRES);
  await s.waitForFunction(() => window.__enstruman?.ui.durum.kalan_sn != null, null, { timeout: 30000 });
  await s.evaluate((adim) => window.__enstruman.ui.git({ ad: "ders", id: "gitar-1", adim }), adim);
  await s.getByRole("button", { name: "Canlı hocaya sor" }).click();
  await s.getByRole("button", { name: "18 yaşından büyüğüm, kabul ediyorum" }).click();
  await s.click(".sahne .cagir");
  const gelince = async (sira, tip, sn) => {
    for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(50)) { const o = ag.baglantilar[sira]?.gelen.find((x) => x.tip === tip); if (o) return o; }
    return null;
  };
  return { ctx, s, ag, gelince };
}

async function tunel(tarayici) {
  const u = await uygulama(tarayici, "tunel");
  if (!(await u.gelince(0, "hoca.hazir", 20))) return sonuc("tünel: ders açıldı", false);
  sonuc("tünel: uygulama bağlantıyı yokluyor", !!(await u.gelince(0, "hoca.nabiz", 12)));
  u.ag.baglantilar[0].olu = true;
  const t0 = Date.now();
  const hazir = await u.gelince(1, "hoca.hazir", 35);
  sonuc("tünel: ölen bağlantı yerine yenisi kuruldu", !!hazir, hazir ? `${((hazir.t - t0) / 1000).toFixed(1)} sn sonra` : "kurulmadı");
  const soz = hazir && (await u.gelince(1, "response.output_audio.delta", 8));
  sonuc("tünel: dönünce ilk sözü hoca söyledi", !!soz && /[?&]devam=1/.test(u.ag.baglantilar[1].adres) && !u.ag.baglantilar[1].giden.some((g) => g.tip === "rapor"));
  sonuc("tünel: tek yeni bağlantı", u.ag.baglantilar.length === 2, `${u.ag.baglantilar.length} bağlantı`);
  await u.ctx.close();
}

async function gecCikis(tarayici) {
  const u = await uygulama(tarayici, "gec");
  if (!(await u.gelince(0, "hoca.hazir", 20))) return sonuc("geç gelen çıkış: ders açıldı", false);
  await u.gelince(0, "response.output_audio.delta", 8);
  await u.s.evaluate(() => { for (let i = 0; i < 2; i++) document.dispatchEvent(new Event("visibilitychange")); });
  const hazir = await u.gelince(1, "hoca.hazir", 10);
  sonuc("geç gelen çıkış: ders durup yeniden bağlandı", !!hazir && u.ag.baglantilar[0].giden.some((g) => g.tip === "bitir"));
  sonuc("geç gelen çıkış: ilk sözü hoca söyledi", !!hazir && !!(await u.gelince(1, "response.output_audio.delta", 8)));
  await bekle(2000);
  sonuc("geç gelen çıkış: tek yeni bağlantı", u.ag.baglantilar.length === 2, `${u.ag.baglantilar.length} bağlantı`);
  await u.ctx.close();
}

async function kesinti(tarayici) {
  const [u, ilk] = await Promise.all([uygulama(tarayici, "kesinti", { adim: 3 }), uygulama(tarayici, "ilk", { kesik: true })]);
  const t1 = Date.now();
  const yazi = await ilk.s.getByText("Bağlantı kurulamadı").first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  sonuc("internet yok: ilk bağlantı üç denemeden sonra haber veriyor", yazi && ilk.ag.kesilen === 4, `${((Date.now() - t1) / 1000).toFixed(1)} sn, ${ilk.ag.kesilen} deneme`);
  await ilk.ctx.close();
  if (!(await u.gelince(0, "hoca.hazir", 20))) return sonuc("kesinti: ders açıldı", false);
  // Hoca "dinle" dedi: çalış kesinti sürerken biter, raporu sonra gitmeli.
  await u.gelince(0, "hoca.arac", 10);
  u.ag.kesik = true;
  u.ag.baglantilar[0].dusur();
  await bekle(16000);
  sonuc("kesinti: 16 saniye internetsiz kalınca ders bitmedi", !(await u.s.getByText("Bağlantı kurulamadı").count()) && u.ag.kesilen >= 3, `${u.ag.kesilen} deneme`);
  u.ag.kesik = false;
  const t0 = Date.now();
  const hazir = await u.gelince(1, "hoca.hazir", 25);
  sonuc("kesinti: internet gelince kendiliğinden bağlandı", !!hazir, hazir ? `${((hazir.t - t0) / 1000).toFixed(1)} sn sonra` : "kurulmadı");
  sonuc("kesinti: dönünce ilk sözü hoca söyledi", !!hazir && /[?&]dondu=/.test(u.ag.baglantilar[1].adres) && !!(await u.gelince(1, "response.output_audio.delta", 8)));
  const rapor = u.ag.baglantilar[1]?.giden.find((g) => g.tip === "rapor");
  sonuc("kesinti: o sırada biten çalışın raporu hocaya gitti", !!rapor && rapor.t - hazir.t < 1500 && /Alıştırma/.test(rapor.metin), rapor?.metin.slice(0, 90));
  await u.ctx.close();
}

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
await Promise.all([agDegisti(), telefonSustu(), tunel(tarayici), gecCikis(tarayici), kesinti(tarayici)].map((p) => p.catch((e) => sonuc("beklenmeyen hata", false, String(e).slice(0, 300)))));
await tarayici.close();
console.log(`\n${gecen} geçti, ${kalan} kaldı`);
process.exit(kalan ? 1 : 0);
