// Yerel deneme: OpenRouter Realtime'ı taklit eden sahte model + web ve test dosyaları için küçük sunucu.
// Çalıştırma: NODE_PATH=<ws paketinin node_modules'u> node sahte-model.cjs
// 8790: sahte OpenRouter (/v1/key, /v1/auth/keys, /alpha/realtime WebSocket)
// 8791: /web/* ve /test/* dosyaları (insan-oku-canli klasöründen)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const KOK = path.join(__dirname, "..");
const KAYIT = [];
let harcama = 0;
const log = (...a) => {
  const s = a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ");
  KAYIT.push(s);
  if (process.env.SESSIZ !== "1") console.log(new Date().toISOString().slice(11, 19), s);
};

// 24 kHz PCM16 kısa bir ton (hocanın sesi yerine)
function ton(sn, hz = 330) {
  const n = Math.round(24000 * sn);
  const b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hz * i) / 24000) * 6000 * Math.min(1, i / 2400, (n - i) / 2400)), i * 2);
  return b;
}

const sahte = http.createServer((req, res) => {
  if (req.url.startsWith("/v1/key")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ data: { label: "sahte", usage: +harcama.toFixed(4), limit: 20, limit_remaining: +(20 - harcama).toFixed(4), usage_daily: harcama } }));
    return;
  }
  if (req.url.startsWith("/v1/auth/keys")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ key: "sahte-anahtar", user_id: "u" }));
    return;
  }
  if (req.url === "/kayit") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(KAYIT.slice(-400)));
    return;
  }
  res.writeHead(404);
  res.end();
});
const wss = new WebSocketServer({ noServer: true });
sahte.on("upgrade", (req, sock, head) => {
  if (!req.url.startsWith("/alpha/realtime")) return sock.destroy();
  log("upgrade", req.url, "auth=" + (req.headers.authorization || "").slice(0, 14));
  wss.handleUpgrade(req, sock, head, (ws) => oturum(ws));
});

function oturum(ws) {
  const say = {};
  let sonMetin = "";
  let konusmaVar = false;
  let sessizZ = null;
  let yanitta = false;
  let n = 0;
  const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  gonder({ type: "session.created", session: { id: "sahte" } });
  gonder({ type: "openrouter.session.started" });

  const yanit = async (metin, arac) => {
    if (yanitta) {
      gonder({ type: "error", error: { code: "conversation_already_has_active_response", message: "active response" } });
      return;
    }
    yanitta = true;
    const id = "resp_" + ++n;
    gonder({ type: "response.created", response: { id } });
    const parcalar = metin.match(/.{1,18}(\s|$)/g) || [metin];
    const ses = ton(Math.min(3, 0.6 + metin.length / 40));
    const adim = Math.ceil(ses.length / parcalar.length / 2) * 2;
    for (let i = 0; i < parcalar.length; i++) {
      gonder({ type: "response.output_audio_transcript.delta", delta: parcalar[i] });
      gonder({ type: "response.output_audio.delta", delta: ses.subarray(i * adim, (i + 1) * adim).toString("base64") });
      await new Promise((c) => setTimeout(c, 120));
    }
    if (arac) gonder({ type: "response.function_call_arguments.done", name: arac.ad, call_id: "call_" + n, arguments: JSON.stringify(arac.arg) });
    gonder({ type: "response.output_audio.done" });
    gonder({ type: "response.done", response: { id, status: "completed", usage: { input_tokens: 1200, output_tokens: 300, input_token_details: { image_tokens: 258 * (say["input_video_buffer.append"] || 0) } } } });
    harcama += 0.004;
    gonder({ type: "openrouter.session.cost", cost_dollars: 0.004, duration_ms: 1000 });
    yanitta = false;
  };

  ws.on("message", (veri) => {
    let x;
    try { x = JSON.parse(veri.toString()); } catch { return; }
    say[x.type] = (say[x.type] || 0) + 1;
    if (x.type === "session.update") {
      log("session.update", { talimat_uzunluk: (x.session.instructions || "").length, araclar: (x.session.tools || []).map((t) => t.name), bas: (x.session.instructions || "").slice(0, 60) });
      gonder({ type: "session.updated", session: {} });
    } else if (x.type === "conversation.item.create") {
      const c = x.item && x.item.content && x.item.content[0];
      if (c && c.type === "input_text") {
        sonMetin = c.text;
        log("metin", c.text.slice(0, 90));
      } else if (x.item && x.item.type === "function_call_output") log("arac_cikti", x.item.output);
    } else if (x.type === "response.create") {
      const m = sonMetin;
      if (/karne|report card/i.test(m)) yanit("Harika iş çıkardın, teşekkürler.", { ad: "karne", arg: { ozet: "Kameraya bakarak net konuştun; ellerin çoğu zaman görünmedi.", iyi: ["Kameraya düzenli baktın", "Sakin bir hızla konuştun"], gelistir: ["Ellerini kadrajda tut ve açık kullan", "Omuzlarını aşağı bırak"], alistirma: "Kameraya bakarak kendini 20 saniyede tanıt." } });
      else if (/Nasıl görünüyorum|How do I look/i.test(m)) yanit("Duruşun dik, güzel. Ellerini biraz daha görünür tut.", { ad: "ekrana_yaz", arg: { metin: "Ellerini kadrajda tut" } });
      else if (/sessiz|quiet/i.test(m)) yanit("Hazır olduğunda devam edebilirsin.");
      else yanit("Merhaba! Telefonu göz hizasına koy ve biraz geri dur. İlk soru: bize kendinden bahseder misin?");
    } else if (x.type === "input_audio_buffer.append") {
      const b = Buffer.from(x.audio || "", "base64");
      let e = 0;
      for (let i = 0; i + 1 < b.length; i += 2) e += Math.abs(b.readInt16LE(i));
      const ort = e / Math.max(1, b.length / 2);
      if (ort > 300) {
        if (!konusmaVar) {
          konusmaVar = true;
          gonder({ type: "input_audio_buffer.speech_started" });
        }
        clearTimeout(sessizZ);
        sessizZ = setTimeout(() => {
          konusmaVar = false;
          gonder({ type: "input_audio_buffer.speech_stopped" });
          yanit("Güzel cevap. Kameraya bakmayı unutma.");
        }, 900);
      }
    } else if (x.type === "input_video_buffer.append") {
      if (say[x.type] === 1) log("ilk_kare_bayt", Math.round((x.video || "").length * 0.75));
    }
  });
  ws.on("close", () => log("kapandi", say));
}
sahte.listen(8790, "127.0.0.1", () => log("sahte model 8790"));

const TURLER = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png" };
http
  .createServer((req, res) => {
    const yol = path.normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
    const dosya = path.join(KOK, yol);
    if (!dosya.startsWith(KOK) || !/^\/(web|test)\//.test(yol) || !fs.existsSync(dosya)) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "Content-Type": TURLER[path.extname(dosya)] || "application/octet-stream" });
    fs.createReadStream(dosya).pipe(res);
  })
  .listen(8791, "127.0.0.1", () => log("dosya sunucusu 8791"));
