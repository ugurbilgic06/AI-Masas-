// Gemini Live benzeri sahte model: Atölyem aktarıcısını ve istemciyi ağsız denemek için.
import http from "node:http";
import { WebSocketServer } from "ws";
const PORT = 8790;
const CUMLELER = [
  "Güzel. Şimdi aynı ilmeğe ikinci sık iğneyi yap, bu senin arttırman.",
  "İlmeklerin düzgün görünüyor. Tığı biraz daha dik tut, ip daha rahat kayar.",
  "Bu turda on beş ilmek olmalı. Saydım, şu an yedinci ilmektesin.",
];
// İngilizce derste (My Workshop) hoca İngilizce konuşur; araç argümanları da İngilizce.
const SENTENCES = [
  "Nice. Now work a second single crochet into the same stitch, that's your increase.",
  "Your stitches look even. Hold the hook a little more upright and the yarn will slide easier.",
  "This round should have fifteen stitches. I counted, you're on stitch seven now.",
];
const gunluk = [];
const log = (...a) => { const s = new Date().toISOString().slice(11, 23) + " " + a.join(" "); gunluk.push(s); console.log(s); };

function tonPcm(ms, hz = 220) {
  const n = Math.round(24000 * ms / 1000), b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * hz * i / 24000) * Math.min(1, i / 2400, (n - i) / 2400)), i * 2);
  return b;
}
// /sagir/1: kullanıcının sesi modele gelir ama söz sanılmaz (donus.mjs); /sagir/0: eski hâli.
let sagir = false;
// /dinle/1: Gemini gibi dinler: birini konuşurken duydukça söze başlamaz, sözü kesilir; konuşma 0,7 sn susunca yanıtlar
// (arka-ses.mjs); /dinle/0: eski hâli.
let dinle = false;
// POST /soyle {parca, araclar, kesildi, ardindan}: sıradaki yanıt isteğinde hoca bunu söyler, sonrakinde ardindan'ı (komut-ders.mjs). Gerçek modeldeki gibi her
// parçanın yazısı kendi bir saniyelik sesinden hemen önce gelir; n. parçanın sesi hep n×1000 değerindedir, denemede tanınsın.
const soylenecek = [];
// /ret/3/402/openrouter_credits: sıradaki 3 bağlantı bu durum kodu ve nedenle geri çevrilir (429: eşzamanlı ders sınırı; 402:
// openrouter_in_flight_budget geçici, openrouter_credits bakiye bitti; 403: openrouter_key_limit).
let ret = { kac: 0, durum: 429 };
// /butce/3: anahtarda kalan tutar (USD).
let kalan = 39.58;
const srv = http.createServer((req, res) => {
  if (req.url.startsWith("/ret/")) { const [, , kac, durum, kaynak] = req.url.split("/"); ret = { kac: +kac, durum: +durum || 429, kaynak }; res.writeHead(200); return res.end(JSON.stringify(ret)); }
  if (req.url.startsWith("/butce/")) { kalan = +req.url.split("/")[2]; res.writeHead(200); return res.end(String(kalan)); }
  if (req.url.startsWith("/dinle/")) { dinle = req.url.endsWith("1"); res.writeHead(200); return res.end(String(dinle)); }
  if (req.url === "/soyle" && req.method === "POST") {
    let g = "";
    req.on("data", (c) => (g += c));
    return req.on("end", () => { soylenecek.push(JSON.parse(g)); res.writeHead(200); res.end(String(soylenecek.length)); });
  }
  if (req.url.startsWith("/sagir/")) { sagir = req.url.endsWith("1"); res.writeHead(200); return res.end(String(sagir)); }
  if (req.url.startsWith("/api/v1/key")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ data: { label: "sahte", usage: 40 - kalan, usage_daily: 0.1, limit: 40, limit_remaining: kalan } }));
  }
  if (req.url === "/gunluk") { res.writeHead(200); return res.end(gunluk.join("\n")); }
  if (req.url.startsWith("/api/v1/chat/completions") && req.method === "POST") return desenOku(req, res);
  res.writeHead(404); res.end();
});
// Desen okuma (OpenRouter sohbet tamamlama): küçük resimde "desen yok", yoksa hazır bir tarif döner.
const DESEN = {
  desen: true, neden: "", baslik: "Deneme atkısı", alt: "Lastik örgüyle başlayan düz atkı", dal: "sis", seviye: "Başlangıç",
  malzemeler: ["Kalın akrilik ip, 2 yumak", "6 mm şiş"],
  adimlar: [
    { baslik: "İlmek atma", anlatim: "Şişe 24 ilmek at.", kontrol: "Şişte 24 ilmek var mı?", hedef: "24 ilmek" },
    { baslik: "Lastik örgü", anlatim: "1 düz 1 ters, 6 sıra ör.", kontrol: "Düz ve tersler alt alta mı?", hedef: "6 sıra" },
    { baslik: "Haraşo gövde", anlatim: "Her sırayı düz örerek 120 sıra ör.", kontrol: "Kenarlar düzgün mü?", hedef: "" },
    { baslik: "İlmek kapatma", anlatim: "Bütün ilmekleri düz örerek kapat.", kontrol: "Son ilmek düğümlendi mi?", hedef: "" },
  ],
  belirsiz: ["Sıra sayısı ikinci sayfada tam okunmuyor"],
};
// 2.0 Fotoğraftan yap ("foto" şeması): küçük resimde "el işi yok", yoksa seçilen atölyede (yoksa kil) hazır bir tarif.
const FOTO = {
  uygun: true, neden: "", emin: true, atolye: "kil", teknik: "fırın istemeyen kil", baslik: "Benekli mantar figür", alt: "Fırın istemeyen kilden kırmızı şapkalı küçük mantar", seviye: "Başlangıç",
  malzemeler: ["Fırın istemeyen kil: beyaz 30 g, kırmızı 20 g", "Kürdan", "Biraz su ve ince fırça"],
  adimlar: [
    { baslik: "Gövdeyi yuvarla", anlatim: "Beyaz kilden ceviz büyüklüğünde bir parça al, yuvarlayıp alttan hafifçe genişlet.", kontrol: "Gövde kendi başına dik duruyor mu?", hedef: "3 cm boy" },
    { baslik: "Şapkayı şekillendir", anlatim: "Kırmızı kilden misket büyüklüğünde top yap, başparmağınla altını çukurlaştır.", kontrol: "Şapkanın kenarı her yerde aynı kalınlıkta mı?", hedef: "" },
    { baslik: "Birleştir, benek ekle", anlatim: "Gövdenin tepesini ıslatıp şapkayı oturt. Beyaz kilden pirinç tanesi kadar benekler yapıp şapkaya bastır.", kontrol: "Şapka ortada ve benekler iyice yapışmış mı?", hedef: "7-9 benek" },
    { baslik: "Kurut", anlatim: "Düz bir yerde 24 saat kurumaya bırak.", kontrol: "Yüzeyde çatlak var mı?", hedef: "24 saat" },
  ],
  benzer: ["kil-papatya-tabak", "boyle-bir-proje-yok", "kil-mumluk", "kil-papatya-tabak"],
  belirsiz: ["Boyu fotoğraftan tahmin edildi"],
};
// İngilizce istem (set atolye to …) gelince aynı tarif İngilizce: mağaza ekranları ve İngilizce denemeler için.
const FOTO_EN = {
  ...FOTO, teknik: "air-dry clay", baslik: "Spotted mushroom figure", alt: "A small red-capped mushroom in air-dry clay",
  malzemeler: ["Air-dry clay: 1 oz white, 3/4 oz red", "Toothpick", "A little water and a fine brush"],
  adimlar: [
    { baslik: "Roll the stem", anlatim: "Take a walnut-sized piece of white clay, roll it and widen the base slightly.", kontrol: "Does the stem stand up on its own?", hedef: "1.2 in tall" },
    { baslik: "Shape the cap", anlatim: "Roll a marble-sized ball of red clay and press a hollow into the underside with your thumb.", kontrol: "Is the cap's edge the same thickness all around?", hedef: "" },
    { baslik: "Join and add spots", anlatim: "Dampen the top of the stem and set the cap on it. Press rice-sized dots of white clay onto the cap.", kontrol: "Is the cap centered, with the spots stuck down?", hedef: "7-9 spots" },
    { baslik: "Let it dry", anlatim: "Leave it on a flat surface for 24 hours.", kontrol: "Any cracks on the surface?", hedef: "24 hours" },
  ],
  belirsiz: ["Height estimated from the photo"],
};
function desenOku(req, res) {
  let govde = "";
  req.on("data", (c) => (govde += c));
  req.on("end", () => {
    let x = {};
    try { x = JSON.parse(govde); } catch {}
    const resimler = ((x.messages || [])[1]?.content || []).filter((c) => c.type === "image_url").map((c) => c.image_url.url.length);
    log("desen", "model=" + x.model, "sema=" + (x.response_format?.json_schema?.name || "yok"), "resim=" + resimler.map((n) => Math.round(n * 0.75 / 1024) + "KB").join(","));
    const yok = !resimler.length || Math.max(...resimler) < 30000;
    let icerik = yok ? { ...DESEN, desen: false, neden: "Fotoğrafta bir desen göremedim.", adimlar: [], malzemeler: [], belirsiz: [] } : DESEN;
    if (x.response_format?.json_schema?.name === "foto") {
      const sistem = String((x.messages || [])[0]?.content || "");
      const secili = (sistem.match(/atolye alanına ([a-z0-9-]+) yaz|set atolye to ([a-z0-9-]+)/) || []).slice(1).find(Boolean);
      log("foto", "secili=" + (secili || "yok"), "katalog=" + (sistem.match(/\n[a-z0-9-]+: /g) || []).length);
      const f = /set atolye to|You are /.test(sistem) ? FOTO_EN : FOTO;
      icerik = yok ? { ...f, uygun: false, neden: f === FOTO ? "Fotoğrafta bir el işi göremedim." : "I couldn't see a craft piece in the photo.", adimlar: [], malzemeler: [], belirsiz: [] } : { ...f, atolye: secili || f.atolye };
    }
    setTimeout(() => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ id: "gen-1", model: x.model, choices: [{ message: { role: "assistant", content: JSON.stringify(icerik) } }], usage: { prompt_tokens: 2400, completion_tokens: 900, cost: 0.0213 } }));
    }, 1200);
  });
}

const wss = new WebSocketServer({ noServer: true });
srv.on("upgrade", (req, sock, head) => {
  if (ret.kac > 0) {
    ret.kac--;
    log("geri çevrildi", ret.durum, ret.kaynak || "");
    const g = JSON.stringify({ error: { code: ret.durum, message: "sahte ret", metadata: { limit_source: ret.kaynak } } });
    return sock.end(`HTTP/1.1 ${ret.durum} Ret\r\nContent-Type: application/json\r\nContent-Length: ${g.length}\r\nConnection: close\r\n\r\n${g}`);
  }
  log("upgrade", req.url, "auth=" + (req.headers.authorization ? "var" : "yok"));
  if (!req.url.startsWith("/api/alpha/realtime")) return sock.destroy();
  wss.handleUpgrade(req, sock, head, (ws) => baglanti(ws));
});
function baglanti(ws) {
  let ingilizce = false;
  // 2.0.1 teknik gösterimi: talimattaki ya da son istekteki "Bu adımın gösterimi: <id>"; kullanıcı gösterimi açınca
  // hoca goster aracını bu teknik ve 2. kareyle çağırır.
  let adimGos = null;
  let sozBas = 0, sonSes = 0, kes = false; // dinle kipi: gelen konuşma
  let konusmaSay = 1, ayarli = false, yanitta = false, sesParca = 0, kare = 0, konusma = false, sessizSay = 0, sonCevap = 0, tur = 0, aracSira = 0;
  const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  async function yanit(neden, araclar = []) {
    if (yanitta) return;
    yanitta = true; kes = false; tur++;
    const rid = "resp_" + tur;
    log("yanit", neden, "araclar=" + araclar.map((a) => a.ad).join(","));
    gonder({ type: "response.created", response: { id: rid } });
    const kesildi = () => {
      log("kesildi", neden);
      gonder({ type: "input_audio_buffer.speech_started" });
      gonder({ type: "response.done", response: { id: rid, status: "cancelled" } });
      yanitta = false; sonCevap = Date.now();
    };
    if (dinle) await new Promise((c) => setTimeout(c, 800)); // gerçek model de söze 0,5-2 sn'de başlar
    if (dinle && kes) return kesildi();
    const ses = tonPcm(1600, 200 + 40 * (tur % 5));
    const liste = ingilizce ? SENTENCES : CUMLELER;
    const kelimeler = liste[tur % liste.length].match(/\S+\s*/g);
    const parca = Math.ceil(ses.length / 4800);
    for (let i = 0, j = 0; i < ses.length; i += 4800, j++) {
      if (dinle && kes) return kesildi();
      gonder({ type: "response.output_audio.delta", response_id: rid, delta: ses.subarray(i, i + 4800).toString("base64") });
      const bas = Math.floor((j * kelimeler.length) / parca), son = Math.floor(((j + 1) * kelimeler.length) / parca);
      if (son > bas) gonder({ type: "response.output_audio_transcript.delta", response_id: rid, delta: kelimeler.slice(bas, son).join("") });
      await new Promise((c) => setTimeout(c, 60));
    }
    for (const a of araclar) {
      const cid = "call_" + (++aracSira);
      gonder({ type: "response.output_item.added", item: { type: "function_call", name: a.ad, call_id: cid } });
      gonder({ type: "response.function_call_arguments.done", name: a.ad, call_id: cid, arguments: JSON.stringify(a.arg) });
    }
    gonder({ type: "response.done", response: { id: rid, status: "completed", usage: { total_tokens: 900, input_tokens: 800, output_tokens: 100, input_token_details: { audio_tokens: 300, image_tokens: 266, text_tokens: 234, cached_tokens: 0 }, output_token_details: { audio_tokens: 100 } } } });
    yanitta = false; sonCevap = Date.now();
  }
  async function soyle({ parca, araclar = [], kesildi = false, ardindan }) {
    yanitta = true; tur++;
    if (ardindan) soylenecek.unshift(ardindan);
    const rid = "resp_" + tur;
    log("soyle", JSON.stringify(parca.join("")));
    gonder({ type: "response.created", response: { id: rid } });
    for (const [i, metin] of parca.entries()) {
      gonder({ type: "response.output_audio_transcript.delta", response_id: rid, delta: metin });
      const ses = Buffer.alloc(4800);
      for (let j = 0; j < ses.length; j += 2) ses.writeInt16LE((i + 1) * 1000, j);
      for (let j = 0; j < 10; j++) { // 100 ms ses, beş kat hızlı
        gonder({ type: "response.output_audio.delta", response_id: rid, delta: ses.toString("base64") });
        await new Promise((c) => setTimeout(c, 20));
      }
    }
    for (const a of araclar) gonder({ type: "response.function_call_arguments.done", name: a.ad, call_id: "call_" + ++aracSira, arguments: JSON.stringify(a.arg) });
    gonder({ type: "response.done", response: { id: rid, status: kesildi ? "cancelled" : "completed" } });
    yanitta = false; sonCevap = Date.now();
  }
  ws.on("message", (veri) => {
    let x; try { x = JSON.parse(veri.toString()); } catch { return; }
    if (x.type === "session.update") {
      if (ayarli) return gonder({ type: "error", error: { code: "session_already_configured", message: "already" } });
      ayarli = true;
      ingilizce = (x.session.instructions || "").startsWith("You are the live craft teacher in the My Workshop app.");
      { const t = x.session.instructions || ""; const m = t.match(/Proje: [^\n]*/); const n = t.match(/Şu an: [^\n]*/); if (m) log("proje", m[0], "|", (n ? n[0] : "").slice(0, 80)); if (/desen fotoğrafından okundu/.test(t)) log("desen-notu"); const r = t.match(/bakarak (.+?) öğretiyorsun/); if (r) log("rol", r[1]);
        // İngilizce ders (My Workshop): proje, adım ve terim sistemi
        const pe = t.match(/Project: [^\n]*/), ne = t.match(/Now: [^\n]*/), te = t.match(/This user follows (US|UK) terms/);
        if (pe) log("project", pe[0], "|", (ne ? ne[0] : "").slice(0, 80), "|", te ? te[1] : "?");
        const re = t.match(/and teach (.+?)\. You are an AI/); if (re) log("role", re[1]);
        if (/worked out from a photo|fuse bead pattern from a photo/.test(t)) log("photo-note");
        if (/fotoğrafından çıkarıldı|ütü boncuğu panosuna çevrildi/.test(t)) log("foto-notu");
        // 2.0.1: öğretme yöntemi ve adımın gösterimi
        const yo = t.match(/(?:Öğretme yöntemi|Teaching method): [^\n]*/), gl = t.match(/(?:Gösterimi olan teknikler|Techniques with a demo): [^\n]*/);
        if (yo) log("yontem", yo[0], "|", gl ? gl[0].slice(0, 400) : "liste-yok");
        const ag = t.match(/(?:Bu adımın gösterimi|Demo for this step): ([a-z0-9-]+)/);
        adimGos = ag ? ag[1] : null;
        if (ag) log("adim-gosterimi", ag[1]);
        // 2.0 hoca hafızası: yeni dersin hafıza bölümü ve yeniden bağlanmadaki özet (uzunluk talimatın sonuna kadar)
        for (const [ad, bas] of [["hafiza", "Önceki derslerden hafıza"], ["memory", "Memory from earlier lessons"], ["ozet", "Dersin buraya kadarki kısa özeti"], ["summary", "Short summary of the lesson so far"]]) {
          const i = t.indexOf(bas);
          if (i >= 0) log(ad, (t.length - i) + "kr", JSON.stringify(t.slice(i, i + 700)));
        } }
      { const ga = (x.session.tools || []).find((t) => t.name === "goster"); if (ga) log("goster-araci", JSON.stringify(ga).slice(0, 600)); }
      log("session.update", "araclar=" + (x.session.tools || []).map((t) => t.name).join(","), "talimat=" + (x.session.instructions || "").length + "kr", "giris=" + JSON.stringify(x.session.audio && x.session.audio.input && x.session.audio.input.format));
      return setTimeout(() => gonder({ type: "session.updated", session: { id: "sess_1" } }), 150);
    }
    if (!ayarli) return gonder({ type: "error", error: { code: "session_not_configured", message: "first event must be session.update" } });
    switch (x.type) {
      case "response.create": {
        const ins = String((x.response && x.response.instructions) || "");
        log("response.create", JSON.stringify(ins).slice(0, 1200));
        const ag = ins.match(/(?:Bu adımın gösterimi|Demo for this step): ([a-z0-9-]+)/);
        if (ag) adimGos = ag[1];
        // Kullanıcı Göster'e dokundu: hoca 1. kareyi anlatıp birlikte yaptırır, sonra 2. kareye geçer.
        if (soylenecek.length && !yanitta) soyle(soylenecek.shift());
        else if (adimGos && /gösterimini açtım|demo on my screen/.test(ins)) yanit("goster", [{ ad: "goster", arg: { teknik: adimGos, kare: 2 } }]);
        else yanit("istek");
        break;
      }
      case "input_video_buffer.append":
        kare++; if (kare % 5 === 1) log("kare", kare, Math.round(x.video.length * 0.75 / 1024) + "KB");
        break;
      case "conversation.item.create":
        if (x.item.type === "function_call_output") log("arac_cikti", x.item.call_id, x.item.output.slice(0, 100));
        else log("oge", x.item.type, (x.item.content || []).map((c) => c.type + (c.image_url ? ":" + Math.round(c.image_url.length * 0.75 / 1024) + "KB" : "")).join(","));
        break;
      case "input_audio_buffer.append": {
        sesParca++;
        const b = Buffer.from(x.audio, "base64");
        let t = 0; for (let i = 0; i < b.length; i += 2) { const v = b.readInt16LE(i); t += v * v; }
        const rms = Math.sqrt(t / (b.length / 2));
        if (sesParca % 50 === 1) log("ses parca", sesParca, b.length + "B", "rms=" + Math.round(rms));
        if (dinle) {
          const simdi = Date.now();
          if (rms > 250) {
            if (simdi - sonSes > 700) sozBas = simdi;
            sonSes = simdi;
            if (yanitta && simdi - sozBas > 200) kes = true;
          } else if (sozBas && simdi - sonSes > 700) {
            const uzun = sonSes - sozBas > 400;
            sozBas = 0;
            if (uzun) { log("söz bitti"); yanit("konusma"); }
          }
          break;
        }
        if (rms > 250 && !sagir && !konusma && Date.now() - sonCevap > 5000 && !yanitta) {
          konusma = true; gonder({ type: "input_audio_buffer.speech_started" }); log("konusma basladi");
          setTimeout(() => {
          konusma = false;
          const sira = konusmaSay++ % 3;
          const yaz = ingilizce ? { metin: "12 ch ✓" } : { metin: "12 zincir ✓" }, tamam = ingilizce ? { not: "chain done" } : { not: "zincir tamam" }, yakin = ingilizce ? { neden: "I'll count the stitches" } : { neden: "ilmekleri sayacağım" };
          yanit("konusma", sira === 0 ? [{ ad: "ekrana_yaz", arg: yaz }, { ad: "adimi_tamamla", arg: tamam }] : sira === 1 ? [{ ad: "yakin_cekim_iste", arg: yakin }] : [{ ad: "sayac_guncelle", arg: { sira: 4, ilmek: 7 } }]);
          }, 1200);
        }
        break;
      }
      default:
        log("diger", x.type);
    }
  });
  ws.on("close", (k, n) => log("kapandi", k, String(n)));
}
srv.listen(PORT, "127.0.0.1", () => log("sahte model hazır", PORT));
