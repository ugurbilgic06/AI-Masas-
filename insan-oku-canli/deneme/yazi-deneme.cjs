// Koçun yazıya döktüğü araç çağrıları ve görüntüsüz prova (sunucu 0.3.9), yinelenen söz, sesli okunan notlar ve ekrandaki
// ipucu (0.3.12): yerel wrangler dev + sahte model, ham WebSocket.
// NODE_PATH=<ws paketinin node_modules'u> node yazi-deneme.cjs   (yaklaşık 20 sn)
// Mağazadaki 1.2.0 altyazıyı olduğu gibi gösterir; bu yüzden ayıklamanın sunucuda yapıldığı ham akışta denetlenir.
const WebSocket = require("ws");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const TABAN = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const sonuc = [];
const yaz = (ad, ok, ek = "") => {
  const s = `${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`;
  sonuc.push(s);
  console.log(s);
};
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZINTI = /[_<>`]|metin|hatirla|tool|print/;
const KARE = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2Q==";

// ---------- işlevler: iki kopya aynı mı, harf harf iz kalıyor mu ----------
function parca(dosya, bas, son) {
  const s = fs.readFileSync(path.join(__dirname, "..", dosya), "utf8");
  const i = s.indexOf(bas);
  return s.slice(i, s.indexOf("\n}\n", s.indexOf(son, i)) + 3);
}
const webKopya = parca("web/uygulama.js", "const ARAC_BASI = ", "function aracYazisi");
const sunucuKopya = parca("sunucu/worker.js", "const ARAC_BASI = ", "function aracYazisi");
const altyaziKes = new Function(parca("sunucu/worker.js", "const ARAC_BASI = ", "function altyaziKes") + "; return altyaziKes;")();
const ORNEK = [
  ['Daha güçlü olur.\n<tool_code>\nekrana_yaz(metin="Gözlerini kameraya odakla")\n</tool_code>', "Daha güçlü olur.", "Gözlerini kameraya odakla"],
  ['Durmayı dene.\n\n<tool_code>\nprint(ekrana_yaz(metin="Aralarda nefes al"))\n</tool_code>\nPeki, neden bu iş?', "Durmayı dene. Peki, neden bu iş?", "Aralarda nefes al"],
  ['Güzel. <tool_code>ekrana_yaz(metin="Kameraya bak") Şimdi yeniden dene.', "Güzel. Şimdi yeniden dene.", "Kameraya bak"],
  ['Güzel. ```tool_code\nprint(default_api.ekrana_yaz(metin="Omuzlarını bırak"))\n```', "Güzel.", "Omuzlarını bırak"],
  ['Bize kendinden bahseder misin?\n    \n    (Ekrana tip yazalım)\n    ekrana_yaz(metin="Kamera göz hizasında")', "Bize kendinden bahseder misin?", "Kamera göz hizasında"],
  ["ekrana_yaz(metin='Çeneni kaldır') Şimdi yeniden dene.", "Şimdi yeniden dene.", "Çeneni kaldır"],
  ["<gürültü> Peki, <b>devam</b> edelim.", "<gürültü> Peki, devam edelim.", ""],
  ["Karne (kısa bir özet) birazdan ekranda.", "Karne (kısa bir özet) birazdan ekranda.", ""],
  ["İstersen yüzünü dön ekrana", "İstersen yüzünü dön ekrana", ""],
];

function baglan(dil, cihaz) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?k=TEST01&dil=${dil}&senaryo=gorusme&cihaz=${cihaz}&platform=web&surum=yazi-deneme&izin=3`);
  const b = { ws, tur: [], ses: [], notlar: [], karne: null, hazir: false, bitti: 0, kapandi: false };
  ws.on("message", (d) => {
    const x = JSON.parse(d.toString());
    if (x.type === "io.hazir") b.hazir = true;
    else if (x.type === "response.created") b.ses[b.tur.push([]) - 1] = 0;
    else if (x.type === "response.output_audio.delta") b.ses[b.tur.length - 1] += (x.delta.length * 0.75) / 48000;
    else if (x.type === "io.altyazi") b.tur[b.tur.length - 1].push(x.d);
    else if (x.type === "io.not") b.notlar.push([b.tur.length, x.metin]);
    else if (x.type === "io.karne") b.karne = x.karne;
    else if (x.type === "response.done") b.bitti++;
  });
  ws.on("close", () => (b.kapandi = true));
  ws.on("error", () => (b.kapandi = true));
  return b;
}
const gonder = (b, x) => b.ws.readyState === 1 && b.ws.send(JSON.stringify(x));
async function kosul(f, ms = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (f()) return true;
    await bekle(40);
  }
  return false;
}
// Bir istek gönderir, yanıtı bitip ipucu geldikten sonra (en çok 1 sn) o yanıtın altyazı parçalarını, sesini (sn) ve
// ipuçlarını döndürür. Bu sürede başlayan başka yanıt "fazla" sayılır.
async function sor(b, istek) {
  const n = b.bitti;
  gonder(b, istek);
  await kosul(() => b.bitti > n);
  await bekle(1000);
  const p = b.tur[n] || [];
  const ara = p.map((_, i) => p.slice(0, i + 1).join(""));
  return { metin: p.join(""), ara, ses: b.ses[n], fazla: b.tur.length - n - 1, notlar: b.notlar.filter(([t]) => t === n + 1).map(([, m]) => m) };
}
const kayit = async () => (await (await fetch(`${MODEL}/kayit?bas=0`)).json()).satirlar.filter((x) => x.startsWith("metin "));

(async () => {
  yaz("ayıklama işlevi sayfada ve sunucuda aynı", webKopya === sunucuKopya && webKopya.length > 800, `${webKopya.length} / ${sunucuKopya.length}`);
  const kalan = ORNEK.map(([ham, metin, ipucu]) => {
    const s = altyaziKes(ham, true);
    // Harf harf akış: sunucunun gönderdiği yazıda ara adımda da iz kalmamalı ve gönderilen geri alınmamalı.
    let gonderilen = "", kotu = "";
    for (let i = 1; i <= ham.length; i++) {
      const m = altyaziKes(ham.slice(0, i), i === ham.length).metin;
      if (gonderilen.startsWith(m)) continue;
      if (!m.startsWith(gonderilen)) kotu = kotu || `geri alındı: ${gonderilen} -> ${m}`;
      gonderilen = m;
      if (ipucu && (SIZINTI.test(m) || /ekran/.test(m))) kotu = kotu || m;
    }
    return s.metin === metin && s.ipucu === ipucu && gonderilen === metin && !kotu ? "" : JSON.stringify([s, gonderilen, kotu]);
  }).filter(Boolean);
  yaz("ayıklama örnekleri (harf harf akış)", kalan.length === 0, kalan.join(" ").slice(0, 500));

  await fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams({ uygulama_acik: "1", satis_acik: "1", kodlar: "TEST01:120:Yerel", ucretsiz_sn: "300" }), redirect: "manual" });
  const cihaz = (a) => `yazi-${a}-` + crypto.randomBytes(6).toString("hex");

  // A) İngilizce: çağrı yalnız yazıda. Altyazıda iz yok, ipucu koçun sözünden çıkarılır; görüntü varken olağan komut gider.
  {
    const b = baglan("en", cihaz("a"));
    await kosul(() => b.bitti >= 1);
    gonder(b, { type: "kare", d: KARE });
    const r = await sor(b, { type: "kontrol" });
    yaz("A yazıya dökülen çağrı istemciye gitmiyor", r.metin === "Your posture is upright, nice." && r.ara.every((x) => !SIZINTI.test(x)), JSON.stringify(r.ara));
    yaz("A ipucu ekrana düşüyor (tırnaksız, noktasız)", r.notlar.length === 1 && r.notlar[0] === "Keep your hands visible", JSON.stringify(r.notlar));
    const k = await sor(b, { type: "karne" });
    yaz("A karne geliyor, görüntülü komutla", !!b.karne && k.metin.length > 5);
    gonder(b, { type: "bitir" });
    await kosul(() => b.kapandi, 5000);
  }
  let s = await kayit();
  yaz("A görüntü varken olağan komutlar", s.some((x) => /Look at the latest frames/.test(x)) && s.some((x) => /only behavior you saw and heard/.test(x)) && !s.some((x) => /no picture/.test(x)));
  const once = s.length;

  // B) Türkçe, hiç kare yok: koça göremediği söylenir. Söz yinelenmez, notlar okunmaz, ipucu bir kez gelir; benzer sözler durur.
  {
    const c = cihaz("b");
    await fetch(`${TABAN}/api/hafiza`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz: c, islem: "ac" }) });
    const b = baglan("tr", c);
    await kosul(() => b.bitti >= 1);
    const kontrol = await sor(b, { type: "kontrol" });
    yaz("B koç sözünü yinelemiyor, ipucu bir kez", kontrol.fazla === 0 && kontrol.metin === "Duruşun dik, güzel. Ellerini biraz daha görünür tut." && kontrol.notlar.join() === "Ellerini kadrajda tut", JSON.stringify([kontrol.fazla, kontrol.metin, kontrol.notlar]));
    const notlar = await sor(b, { type: "metin", d: "notlarını oku" });
    yaz("B kendi notlarını okuyunca sesi ve yazısı kesiliyor", notlar.metin === "Güzel gidiyorsun, sürdür." && notlar.ses < 0.8 && !notlar.notlar.length, JSON.stringify([notlar.metin, notlar.ses]));
    const uydurma = await sor(b, { type: "metin", d: "uydurma araç" });
    yaz("B uydurma araç adı ve içeriği söylenmiyor", /^Bize kendinden biraz bahseder misin\?( kamera)?$/.test(uydurma.metin) && uydurma.ses < 1.4, JSON.stringify([uydurma.metin, uydurma.ses]));
    const bozuk = await sor(b, { type: "metin", d: "ipucu bozuk" });
    yaz("B ipucu çıkarılamazsa prova sürüyor", bozuk.metin === "Bu sözde ipucu bozuk, prova yine de sürüyor." && bozuk.ses > 1.5 && !bozuk.notlar.length && !b.kapandi, JSON.stringify([bozuk.metin, bozuk.ses]));
    const benzer = await sor(b, { type: "metin", d: "benzer söz" });
    yaz("B araç adına benzeyen sözler altyazıda duruyor", benzer.metin === "Karne birazdan hazır. Ekranda ellerin görünsün, sonra yüzünü dön ekrana", benzer.metin);
    const ac = await (await fetch(`${TABAN}/api/hafiza?cihaz=${c}`)).json();
    const unut = await sor(b, { type: "metin", d: "yazıya unut" });
    await bekle(600);
    const kapali = await (await fetch(`${TABAN}/api/hafiza?cihaz=${c}`)).json();
    yaz("B yazıya dökülen unutma çağrısı hafızayı siliyor", ac.kapali === false && ac.izin > 0 && kapali.kapali === true && !kapali.izin && unut.metin === "Peki.", JSON.stringify([unut.metin, ac.kapali, kapali.kapali]));
    await sor(b, { type: "karne" });
    gonder(b, { type: "bitir" });
    await kosul(() => b.kapandi, 5000);
  }
  s = (await kayit()).slice(once);
  yaz("B görüntü yokken koça göremediği söyleniyor", s.some((x) => /düğmesine bastı ama şu an kameradan görüntü gelmiyor/.test(x)) && s.some((x) => /bu provada kameradan hiç görüntü gelmedi/.test(x)) && !s.some((x) => /Son karelere bak/.test(x)));

  const kaldi = sonuc.filter((x) => x.startsWith("KALDI"));
  console.log(kaldi.length ? `\n${kaldi.length} KONTROL KALDI (${sonuc.length})` : `\nHEPSİ GEÇTİ (${sonuc.length})`);
  process.exit(kaldi.length ? 1 : 0);
})();
