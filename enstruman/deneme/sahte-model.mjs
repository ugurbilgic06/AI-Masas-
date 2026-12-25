// Gemini Live benzeri sahte model: Enstrüman aktarıcısını ağsız denemek için.
// Uygulama olayına ("[Uygulama] ...") hoca "dinle" der; telefon raporuna ("(Telefon raporu) ...") rapor iyiyse
// adimi_tamamla, değilse düzeltme cümlesiyle yanıt verir. Konuşmaya (mikrofon sesi) ornek_cal ile yanıt verir.
import http from "node:http";
import { WebSocketServer } from "ws";
const PORT = 8790;
const gunluk = [];
let tanisDeseni = "maksum";
// Gemini gibi dinle (/dinle?acik=1): arkada biri konuştukça hoca söze başlamaz, sözü kesilir; konuşma 0,7 sn susunca yanıtlar (arka-ses.mjs).
let dinle = false;
// Denemede OpenRouter'ın bağlantıyı geri çevirmesi: /red?durum=429&kac=1&govde=... (sonraki "kac" bağlantı), kalan bütçe: /butce?kalan=3
let red = { durum: 429, kac: 0, govde: "" }, kalanButce = 19.58;
// Sıradaki "Duruşuma bak" isteklerinde hocanın söyleyecekleri: POST /soyle {cumle, uzun} (uzun: metin bittikten sonra süren ses, ms).
const soylenecek = [];
const log = (...a) => { const s = new Date().toISOString().slice(11, 23) + " " + a.join(" "); gunluk.push(s); console.log(s); };

function tonPcm(ms, hz = 220) {
  const n = Math.round(24000 * ms / 1000), b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * hz * i / 24000) * Math.min(1, i / 2400, (n - i) / 2400)), i * 2);
  return b;
}
const srv = http.createServer((req, res) => {
  if (req.url.startsWith("/api/v1/key")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ data: { label: "sahte", usage: 0.42, usage_daily: 0.1, limit: 20, limit_remaining: kalanButce } }));
  }
  if (req.url.startsWith("/red") || req.url.startsWith("/butce")) {
    const q = new URL(req.url, "http://x").searchParams;
    if (q.has("kalan")) kalanButce = Number(q.get("kalan"));
    if (q.has("kac")) red = { durum: Number(q.get("durum")) || 429, kac: Number(q.get("kac")), govde: q.get("govde") || "" };
    res.writeHead(200);
    return res.end(JSON.stringify({ red, kalanButce }));
  }
  if (req.url.startsWith("/dinle")) { dinle = new URL(req.url, "http://x").searchParams.get("acik") === "1"; res.writeHead(200); return res.end(String(dinle)); }
  if (req.url === "/soyle" && req.method === "POST") {
    let g = "";
    req.on("data", (p) => (g += p));
    return req.on("end", () => { soylenecek.push(JSON.parse(g)); res.writeHead(200); res.end(String(soylenecek.length)); });
  }
  if (req.url === "/gunluk") { res.writeHead(200); return res.end(gunluk.join("\n")); }
  // Denemede tanışma dersinde gösterilecek desen: /desen?ad=ciftetelli (varsayılan maksum).
  if (req.url.startsWith("/desen")) { tanisDeseni = new URL(req.url, "http://x").searchParams.get("ad") || "maksum"; res.writeHead(200); return res.end(tanisDeseni); }
  // Çeviri hattı denemesi: istemin boyunu günlüğe yazar, girdideki kimliklerle sahte bir çeviri döner.
  if (req.url.startsWith("/api/v1/chat/completions") && req.method === "POST") {
    let govde = "";
    req.on("data", (p) => (govde += p));
    req.on("end", () => {
      let j = {};
      try { j = JSON.parse(govde); } catch {}
      const kullanici = (j.messages || []).find((m) => m.role === "user")?.content || "";
      const sistem = (j.messages || []).find((m) => m.role === "system")?.content || "";
      log("ceviri", j.model, "sistem=" + sistem.length, "istem=" + kullanici.length, "bicim=" + (j.response_format?.type || "-"));
      const isaret = ["Items:\n", "Input:\n", "Source:\n"].map((m) => [m, kullanici.lastIndexOf(m)]).filter((x) => x[1] >= 0).sort((a, b) => b[1] - a[1])[0];
      const girdi = isaret ? kullanici.slice(isaret[1] + isaret[0].length) : "";
      let cikti = { _sahte: true };
      try {
        const v = JSON.parse(girdi);
        if (Array.isArray(v)) cikti = Object.fromEntries(v.map((x) => [x.k, typeof x.en === "object" && x.en ? { one: "[s] " + x.en.one, other: "[s] " + x.en.other } : "[s] " + (x.en || x.k)]));
        else if (v.enstrumanlar) cikti = { secenek: {}, enstruman: Object.fromEntries(v.enstrumanlar.map((e) => [e.id, { ad: "[s] " + e.en, alt: "[s] " + e.alt_en, tanit: "[s] " + e.tanit }])), akort: {} };
        else if (v.appstore) cikti = v;
      } catch (e) { cikti = { _sahte: true, hata: String(e).slice(0, 100) }; }
      if (kullanici.includes("beginner lessons")) {
        try {
          const v = JSON.parse(girdi);
          cikti = Object.fromEntries(v.map((d) => [d.id, { baslik: "[s] " + d.en, alt: "[s] " + (d.alt_en || ""), adimlar: d.adimlar.map((a) => ({ baslik: "[s] " + (a.en?.baslik || a.baslik) })) }]));
        } catch {}
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ id: "sahte", choices: [{ finish_reason: "stop", message: { role: "assistant", content: JSON.stringify(cikti) } }], usage: { prompt_tokens: Math.round((sistem.length + kullanici.length) / 4), completion_tokens: 100, cost: 0.001 } }));
    });
    return;
  }
  res.writeHead(404); res.end();
});
const wss = new WebSocketServer({ noServer: true });
srv.on("upgrade", (req, sock, head) => {
  log("upgrade", req.url, "auth=" + (req.headers.authorization ? "var" : "yok"));
  if (!req.url.startsWith("/api/alpha/realtime")) return sock.destroy();
  if (red.kac > 0) {
    red.kac--;
    log("geri-cevrildi", red.durum);
    return sock.end(`HTTP/1.1 ${red.durum} Geri\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(red.govde)}\r\nConnection: close\r\n\r\n${red.govde}`);
  }
  wss.handleUpgrade(req, sock, head, (ws) => baglanti(ws));
});
let baglantiNo = 0;
function baglanti(ws) {
  let ayarli = false, yanitta = false, sesParca = 0, kare = 0, konusma = false, sonCevap = 0, tur = 0, aracSira = 0, maliyet = 0, sonMetin = "";
  // "Duruşuma bak" denemeleri: 1. istek yazıyla araç "çağırır" (gerçek çağrı yok), 2. istek üç çalma aracını birden çağırır.
  let kontrolSay = 0, ciktiZ = null, sonCikti = null;
  // Talimat "Yalnız English konuş" diyorsa hoca İngilizce konuşur (mağaza görselleri ve İngilizce deneme için).
  let en = false;
  // Tanışma dersi ve vurmalı enstrüman: hoca deseni gösterir (ornek_cal), birlikte çalar (birlikte_cal), sonra dinler.
  let tanisVurmali = false, rehberli = false;
  // Mağaza görselindeki ders (gitar-6, ikinci nota Re4: 2. telin 3. perdesi). Yarım ses pes, bir perde geride basmaktır.
  let gitarEzgi = false;
  const s = (tr, ing) => (en ? ing : tr);
  let sozBas = 0, sonSes = 0, kes = false; // dinle kipi: gelen konuşma
  const no = ++baglantiNo;
  const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  async function yanit(neden, cumle, araclar = [], gec = 0, uzun = 0) {
    if (yanitta) return;
    yanitta = true; kes = false; tur++;
    const rid = "resp_" + tur;
    log("yanit", neden, "araclar=" + araclar.map((a) => a.ad).join(","), JSON.stringify(cumle.slice(0, 70)));
    gonder({ type: "response.created", response: { id: rid } });
    const kesildi = () => {
      log("kesildi", neden);
      gonder({ type: "input_audio_buffer.speech_started" });
      gonder({ type: "response.done", response: { id: rid, status: "cancelled" } });
      yanitta = false; sonCevap = Date.now();
    };
    if (dinle) await new Promise((c) => setTimeout(c, 800)); // gerçek model de söze 0,5-2 sn'de başlar
    if (dinle && kes) return kesildi();
    const ses = tonPcm(1200 + uzun, 200 + 40 * (tur % 5));
    const hepsi = cumle.match(/\S+\s*/g);
    // Gerçek model gibi: son "gec" sözcüğün altyazısı yanıt bittikten sonra gelir.
    const kelimeler = gec ? hepsi.slice(0, -gec) : hepsi;
    const gecKalan = gec ? hepsi.slice(-gec) : [];
    const parca = 12; // metin ilk 1,2 saniyenin sesiyle gelir
    for (let i = 0, j = 0; i < ses.length; i += 4800, j++) {
      if (dinle && kes) return kesildi();
      gonder({ type: "response.output_audio.delta", response_id: rid, delta: ses.subarray(i, i + 4800).toString("base64") });
      const bas = Math.floor((j * kelimeler.length) / parca), son = Math.min(kelimeler.length, Math.floor(((j + 1) * kelimeler.length) / parca));
      if (son > bas) gonder({ type: "response.output_audio_transcript.delta", response_id: rid, delta: kelimeler.slice(bas, son).join("") });
      await new Promise((c) => setTimeout(c, 40));
    }
    for (const a of araclar) {
      const cid = "call_" + (++aracSira);
      gonder({ type: "response.output_item.added", item: { type: "function_call", name: a.ad, call_id: cid } });
      gonder({ type: "response.function_call_arguments.done", name: a.ad, call_id: cid, arguments: JSON.stringify(a.arg) });
    }
    gonder({ type: "response.done", response: { id: rid, status: "completed", usage: { total_tokens: 700, input_tokens: 600, output_tokens: 100, input_token_details: { audio_tokens: 100, image_tokens: 266, text_tokens: 234, cached_tokens: 0 }, output_token_details: { audio_tokens: 100 } } } });
    maliyet = +(maliyet + 0.002).toFixed(4);
    gonder({ type: "openrouter.session.cost", cost: maliyet });
    yanitta = false; sonCevap = Date.now();
    log("yanit-bitti", neden);
    if (gecKalan.length) setTimeout(() => gonder({ type: "response.output_audio_transcript.delta", response_id: rid, delta: gecKalan.join("") }), 300);
  }
  function karar() {
    const t = sonMetin;
    if (t.startsWith("(Telefon raporu)")) {
      const iyi = !/pes|tiz|eksik|boğuk|geç|erken|bulunamadı|hızlan|boşluk|zayıf|duymadı|duyulmadı|yanlış|değerlendirmedi|flat|sharp|missing|muffled|late|early|not found|rush|gap|weak|no sound|not heard|wrong/i.test(t);
      return iyi
        ? yanit("rapor-iyi", s("Telefonun ölçümüne göre hepsi doğru, tempo da düzenli. Harika, bir sonrakine geçiyoruz.", "Your phone says every note was right and your timing was steady. Great, let's move on."), [{ ad: "adimi_tamamla", arg: { not: "rapor temiz" } }])
        : yanit("rapor-hata", gitarEzgi
            ? s("Telefonun ölçümüne göre ikinci nota yarım ses pes kaldı. Parmağını bir perde ileri al ve bir kez daha çal.", "Your phone heard the second note a half step flat. Move your finger up one fret and play it once more.")
            : s("Telefonun ölçümüne göre ikinci nota yarım ses pes kaldı. Ekrandaki yerine bir daha bak ve bir kez daha çal.", "Your phone heard the second note a half step flat. Check its place on the screen and play it once more."), [{ ad: "dinle", arg: { tempo: 50, tekrar: 1 } }], 0, gitarEzgi ? 2500 : 0);
    }
    if (t.includes("duruşuna ve eline bakmanı istedi")) {
      if (soylenecek.length) {
        const x = soylenecek.shift();
        return yanit("istenen", x.cumle, [], 0, x.uzun || 0);
      }
      kontrolSay++;
      // Gerçek denemede görüldü (0.3.5, parantezlisi 0.3.9): darbukada aracın yalnız parametresi söze karıştı, vuruş gösterilmedi.
      if (kontrolSay === 1 && rehberli) return yanit("ayracli-cagri", "Güzel gidiyor. {metin:Dwm vuruşu} {vurus:D} Bir de tek vuruşuna bak. *(vurus=\"T\")*");
      // Gemini'nin gerçek denemede yaptığı gibi: aracı yazıyla "çağırır", altyazının sonu yanıttan sonra gelir.
      if (kontrolSay === 1) return yanit("yazili-cagri", "Tabii. Önce ben çalayım, ekrandan izle.\n\n*(Sessizce aracı çağırır)*\n\n<invoke_call>\n  <tool_name>ornek_cal</tool_name>\n  <parameters>\n    {\"tempo\": 70, \"baslik\": \"Yazılı\"}\n  </parameters>\n</invoke_call>", [], 4);
      if (kontrolSay === 2) return yanit("uclu-cagri", s("Önce ben çalayım, sonra birlikte, sonra sen.", "Me first, then together, then you."), [{ ad: "ornek_cal", arg: { tempo: 60 } }, { ad: "birlikte_cal", arg: { tempo: 50 } }, { ad: "dinle", arg: { tempo: 60 } }]);
    }
    // 0.3.3: resimli rehberi olan uygulamada hoca önce vuruşu resimle gösterir (vurus_goster), sonra örnek çalar.
    if (t.startsWith("[Uygulama] Tanışma dersi başladı") && tanisVurmali && rehberli)
      return yanit("tanis-vurus", s("Merhaba, ben yapay zekâ hocanım. Önce düm vuruşunu ekranda göstereyim: sağ el, derinin ortası.", "Hi, I'm your AI teacher. First let me show the doum stroke on screen: right hand, centre of the head."), [{ ad: "vurus_goster", arg: { vurus: "D", tekrar: 2 } }]);
    if (t.startsWith("[Uygulama] Tanışma dersi başladı") && tanisVurmali)
      return yanit("tanis-goster", s("Merhaba, ben yapay zekâ hocanım. İlk ritmimiz maksum: önce ben çalayım, ekrandan izle.", "Hi, I'm your AI teacher. Our first rhythm is maqsum: let me play it first, watch the screen."), [{ ad: "ornek_cal", arg: { desen: tanisDeseni, tempo: 90, tekrar: 1 } }]);
    if (t.startsWith("[Uygulama]")) return yanit("uygulama", s("Merhaba, ben yapay zekâ hocanım. Hazırsan Çal'a bas, seni dinliyorum.", "Hi, I'm your AI teacher. When you're ready, tap Play and I'll listen."), [{ ad: "dinle", arg: { tempo: 60, tekrar: 1 } }]);
    return yanit("istek", s("Tamam, devam edelim.", "Okay, let's keep going."));
  }
  ws.on("message", (veri) => {
    let x; try { x = JSON.parse(veri.toString()); } catch { return; }
    if (x.type === "session.update") {
      if (ayarli) return gonder({ type: "error", error: { code: "session_already_configured", message: "already" } });
      ayarli = true;
      const t = x.session.instructions || "";
      en = t.includes("Yalnız English konuş");
      gitarEzgi = t.includes("Ezginin beş notası") && t.includes("canlı Gitar hocasısın");
      tanisVurmali = t.includes("Bu bir tanışma dersi") && t.includes("Bu bir vurmalı enstrüman");
      rehberli = (x.session.tools || []).some((a) => a.name === "vurus_goster");
      const isaret = ["Önce ben çalayım", "Bu bir vurmalı enstrüman", "Bu bir tanışma dersi", "Duyma sınırın", "(Telefon raporu)", "Alıştırma", "tanışma sohbeti", "Bağlantı arka planda yenilendi", "derse ara verdi", "Öğrenciyi önceki derslerinden tanıyorsun", "solak", "kulaklık", "sapın resmi var", "yanlış perdeye basmıştır", "kamera onu ve enstrümanını görüyor", "Sana hiç kare gelmediyse", "kamerası kapalı", "kamerası şimdilik kapalı", "Kamerayı aç", "Turn on camera", "bir vuruşu vurus_goster ile göster ya da", "kısa bir ezgiyi ornek_cal ile dinlet"].filter((k) => t.includes(k));
      log("session.update", "baglanti=" + no, "dil=" + (en ? "en" : "tr"), "araclar=" + (x.session.tools || []).map((t) => t.name).join(","), "talimat=" + t.length + "kr", "isaret=" + isaret.join("|"));
      const ilk = (t.match(/Alıştırma \d+\/\d+: [^\n]*/) || [""])[0];
      if (ilk) log("alistirma", JSON.stringify(ilk.slice(0, 900)));
      // Nota adları ve marka (0.3.2): hoca ekrandakiyle aynı adları söylesin.
      const hedef = (t.match(/Hedef notalar: [^.]*/) || [""])[0];
      const adlandirma = (t.match(/Nota adlarını öğrencinin ekranındaki gibi söyle: [^.]*/) || [""])[0];
      const marka = (t.match(/^Sen (.+?) uygulamasının/m) || ["", ""])[1];
      log("adlar", JSON.stringify({ hedef, adlandirma, marka }));
      return setTimeout(() => gonder({ type: "session.updated", session: { id: "sess_1" } }), 100);
    }
    if (!ayarli) return gonder({ type: "error", error: { code: "session_not_configured", message: "first event must be session.update" } });
    switch (x.type) {
      case "response.create":
        log("response.create", x.response ? "ek=" + JSON.stringify(x.response).slice(0, 80) : "");
        karar();
        break;
      case "input_video_buffer.append":
        kare++; if (kare % 5 === 1) log("kare", kare, Math.round(x.video.length * 0.75 / 1024) + "KB");
        break;
      case "conversation.item.create":
        if (x.item.type === "function_call_output") {
          log("arac_cikti", x.item.call_id, x.item.output.slice(0, 100));
          // Gerçek model araç çıktısından sonra kendiliğinden sürer: göster → birlikte → sen çal.
          let c = {};
          try { c = JSON.parse(x.item.output); } catch {}
          // Art arda gelen çıktılardan yalnız sonuncusuna yanıt verir (gerçek model de toplu çıktıdan sonra bir kez konuşur).
          sonCikti = c;
          clearTimeout(ciktiZ);
          ciktiZ = setTimeout(() => {
            const c = sonCikti;
            if (c.durum === "gosterildi") yanit("tanis-goster", s("Şimdi maksum ritmini çalayım, ekrandan izle.", "Now let me play the maqsum rhythm, watch the screen."), [{ ad: "ornek_cal", arg: { desen: tanisDeseni, tempo: 90, tekrar: 1 } }]);
            else if (c.durum === "calindi") yanit("ornek-bitti", s("Şimdi birlikte, yavaşça.", "Now together, slowly."), [{ ad: "birlikte_cal", arg: tanisVurmali ? { desen: tanisDeseni, tempo: 90, tekrar: 1 } : { tempo: 50, tekrar: 1 } }]);
            else if (c.durum === "bitti") yanit("birlikte-bitti", s("Güzel. Şimdi tek başına.", "Nice. Now on your own."), [{ ad: "dinle", arg: tanisVurmali ? { desen: tanisDeseni, tempo: 90, tekrar: 1 } : { tempo: 60, tekrar: 1 } }]);
            // Yeni uygulamada telefon raporu dinle aracının sonucu olarak gelir.
            else if (c.durum === "rapor" && c.rapor) {
              sonMetin = c.rapor;
              karar();
            }
          }, 200);
        }
        else {
          const metin = (x.item.content || []).filter((c) => c.type === "input_text").map((c) => c.text).join(" ");
          if (metin) sonMetin = metin;
          if (/adını ve parametrelerini sesli okudun/.test(metin)) log("uyari", "baglanti=" + no);
          log("oge", x.item.type, (x.item.content || []).map((c) => c.type + (c.image_url ? ":" + Math.round(c.image_url.length * 0.75 / 1024) + "KB" : "")).join(","), `#${no} ` + JSON.stringify(metin.slice(0, 160)));
        }
        break;
      case "input_audio_buffer.append": {
        sesParca++;
        const b = Buffer.from(x.audio, "base64");
        let t = 0; for (let i = 0; i < b.length; i += 2) { const v = b.readInt16LE(i); t += v * v; }
        const rms = Math.sqrt(t / (b.length / 2));
        if (sesParca % 50 === 1) log("ses parca", sesParca, b.length + "B", "rms=" + Math.round(rms));
        if (dinle) {
          const t = Date.now();
          if (rms > 250) {
            if (t - sonSes > 700) sozBas = t;
            sonSes = t;
            if (yanitta && t - sozBas > 200) kes = true;
          } else if (sozBas && t - sonSes > 700) {
            const uzun = sonSes - sozBas > 400;
            sozBas = 0;
            if (uzun) { log("soz bitti"); yanit("konusma", "Evet, seni duydum. Devam edelim."); }
          }
          break;
        }
        if (rms > 250 && !konusma && Date.now() - sonCevap > 3000 && !yanitta) {
          konusma = true; gonder({ type: "input_audio_buffer.speech_started" }); log("konusma basladi");
          setTimeout(() => {
            konusma = false;
            gonder({ type: "input_audio_buffer.speech_stopped" });
            sonMetin = "";
            yanit("konusma", s("Önce ben bir kez çalayım, sonra sen dene.", "Let me play it once first, then you try."), [{ ad: "ornek_cal", arg: { tempo: 60 } }, { ad: "metronom", arg: { acik: true, tempo: 60 } }]);
          }, 800);
        }
        break;
      }
      default:
        log("diger", x.type);
    }
  });
  ws.on("close", (k, n) => log("kapandi", "baglanti=" + no, k, String(n)));
}
srv.listen(PORT, "127.0.0.1", () => log("sahte model hazır", PORT));
