// Yerel deneme: kopan ve değişen bağlantı (önce sofrato/deneme/baslat.sh). Telefon tünele girince ya da kablosuzdan
// hücresele geçince bağlantı açık görünür ama hiçbir şey geçmez, kapanış da gelmez; iOS uygulamadan çıkışı bazen ancak
// dönüşte haber verir; internet bir süre hiç olmayabilir. Beklenen: uygulama kendisi yeniden bağlanır ve ilk sözü şef
// söyler, sunucu eski oturumu kapatır ve süresi işlemeye devam etmez. Parçalar aynı anda çalışır (yaklaşık 45 sn).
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
async function uygulama(tarayici, ad, kesik = false) {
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
  const kayit = { cihaz: yeniCihaz(ad), ayar: { dil: "tr" }, onay: { t: Date.now(), surum: 2 }, profil: { diyet: "", kacin: [] }, ilerleme: { menemen: { adim: 2, tamam: [0, 1], son: Date.now() - 36e5 } }, son_tarif: "menemen" };
  await ctx.addInitScript((k) => localStorage.getItem("sofrato") || localStorage.setItem("sofrato", k), JSON.stringify(kayit));
  await s.goto(ADRES);
  await s.waitForFunction(() => window.__sofrato?.ui?.yuklendi, null, { timeout: 30000 });
  await s.evaluate(() => { const x = window.__sofrato; x.git("tarif", x.tarifBul("menemen")); });
  await s.locator(".eylem-icerik .dugme").first().click();
  await s.waitForFunction(() => window.__sofrato.ders.etkin, null, { timeout: 15000 });
  await s.waitForTimeout(1000);
  await s.locator(".alt-eylem .ana-dugme").click();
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
  const hazir = await u.gelince(1, "sofrato.hazir", 10);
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

// Sahte model her 3. konuşmada bekleme zamanlayıcısı kurmasın.
await fetch(`${MODEL}/ayar?bekle=0`);
const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"],
});
await Promise.all([agDegisti(), telefonSustu(), tunel(tarayici), gecCikis(tarayici), kesinti(tarayici)].map((p) => p.catch((e) => sonuc("beklenmeyen hata", false, String(e).slice(0, 300)))));
await tarayici.close();
console.log(`\nÖZET: ${gecen} / ${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
