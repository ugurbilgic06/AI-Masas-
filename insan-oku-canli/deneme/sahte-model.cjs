// Yerel deneme: OpenRouter Realtime'ı taklit eden sahte model + web ve test dosyaları için küçük sunucu.
// Çalıştırma: NODE_PATH=<ws paketinin node_modules'u> node sahte-model.cjs
// 8790: sahte OpenRouter (/v1/key, /v1/auth/keys, /v1/chat/completions, /alpha/realtime WebSocket)
// 8791: /web/* ve /test/* dosyaları (insan-oku-canli klasöründen)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const KOK = path.join(__dirname, "..");
const KAYIT = [];
let harcama = 0;
let sinir = 20; // anahtarın kendi sınırı (null: sınırsız)
let suskun = false; // true: /v1/key yanıt vermez
let ret = { durum: 0, n: 0, gecikme: 0 }; // sıradaki n bağlantı bu durumla geri çevrilir (kaynak: limit_source, sonra: Retry-After); gecikme: kabul etmeden önce beklenen ms
let denenen = 0; // açılmak istenen bağlantı sayısı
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

// Koçun sözünde geçen parça -> yazı modelinin yanıtı ("" : 500 döner)
const IPUCLARI = [
  ["Ellerini biraz daha görünür tut", "Ellerini kadrajda tut"],
  ["Your posture is upright", '"Keep your hands visible."'],
  ["ipucu bozuk", ""],
];

const sahte = http.createServer((req, res) => {
  if (req.url.startsWith("/v1/key")) {
    if (suskun) return req.socket.destroy();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ data: { label: "sahte", usage: +harcama.toFixed(4), limit: sinir, limit_remaining: sinir == null ? null : +Math.max(0, sinir - harcama).toFixed(4), usage_daily: harcama } }));
    return;
  }
  // /harcama?usd=19.9&sinir=20[&suskun=1]: anahtarın harcamasını ve sınırını değiştirir (tavan-deneme.cjs)
  if (req.url.startsWith("/harcama?")) {
    const q = new URL(req.url, "http://x").searchParams;
    if (q.has("usd")) harcama = +q.get("usd");
    if (q.has("sinir")) sinir = q.get("sinir") === "yok" ? null : +q.get("sinir");
    suskun = q.get("suskun") === "1";
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ harcama, sinir }));
    return;
  }
  // /yogun?durum=429&n=2&gecikme=0: sıradaki n bağlantıyı geri çevirir (yogun-deneme.cjs). /acik: açık ve denenen bağlantılar.
  if (req.url.startsWith("/yogun?")) {
    const q = new URL(req.url, "http://x").searchParams;
    ret = { durum: +(q.get("durum") || 0), n: +(q.get("n") || 0), gecikme: +(q.get("gecikme") || 0), kaynak: q.get("kaynak") || "", sonra: +(q.get("sonra") || 0) };
    denenen = 0;
  }
  if (req.url.startsWith("/yogun?") || req.url === "/acik") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ...ret, denenen, acik: wss.clients.size }));
    return;
  }
  if (req.url.startsWith("/v1/auth/keys")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ key: "sahte-anahtar", user_id: "u" }));
    return;
  }
  // Ekrandaki ipucunu çıkaran yazı modeli: bilinen sözlere ipucu, ötekilere "-" (gerçek model gibi arada tırnak ve nokta ekler)
  if (req.url === "/v1/chat/completions") {
    let g = "";
    req.on("data", (c) => (g += c));
    req.on("end", () => {
      const x = JSON.parse(g);
      const soz = x.messages[1].content;
      log("ipucu_istek", { model: x.model, dil: /^Sana/.test(x.messages[0].content) ? "tr" : "en", soz });
      const bul = IPUCLARI.find(([a]) => soz.includes(a));
      const y = bul ? bul[1] : "-";
      if (!y) return res.writeHead(500).end("{}");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: y } }] }));
    });
    return;
  }
  if (req.url === "/kayit") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(KAYIT.slice(-400)));
    return;
  }
  // /kayit?bas=N: N'inci satırdan sonrası ve toplam (hafıza denemesi her bağlantının satırlarını ayırır)
  const kb = req.url.match(/^\/kayit\?bas=(\d+)/);
  if (kb) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ n: KAYIT.length, satirlar: KAYIT.slice(+kb[1]) }));
    return;
  }
  res.writeHead(404);
  res.end();
});
const wss = new WebSocketServer({ noServer: true });
sahte.on("upgrade", (req, sock, head) => {
  if (!req.url.startsWith("/alpha/realtime")) return sock.destroy();
  log("upgrade", req.url, "auth=" + (req.headers.authorization || "").slice(0, 14));
  // Sınırı biten anahtar: OpenRouter bağlantıyı 403 ile geri çevirir
  if (sinir != null && harcama >= sinir) return sock.end("HTTP/1.1 403 Forbidden\r\nContent-Type: application/json\r\nConnection: close\r\n\r\n" + JSON.stringify({ error: { code: 403, message: "Key limit exceeded" } }));
  denenen++;
  if (ret.n > 0) {
    ret.n--;
    return sock.end(`HTTP/1.1 ${ret.durum} Sahte\r\nContent-Type: application/json\r\n${ret.sonra ? `Retry-After: ${ret.sonra}\r\n` : ""}Connection: close\r\n\r\n` + JSON.stringify({ error: { code: ret.durum, message: "sahte ret", metadata: { limit_source: ret.kaynak } } }));
  }
  if (ret.gecikme) setTimeout(() => wss.handleUpgrade(req, sock, head, (ws) => oturum(ws)), ret.gecikme);
  else wss.handleUpgrade(req, sock, head, (ws) => oturum(ws));
});

function oturum(ws) {
  const say = {};
  let sonMetin = "";
  let konusmaVar = false;
  let sessizZ = null;
  let yanitta = false;
  let n = 0;
  let sonArac = false; // son öğe araç çıktısıysa (ör. "beni unut"), sıradaki yanıt araçsız bir onay olur
  let sonHatirla = null; // son hafiza aracının hatirla değeri (onay cümlesi için)
  let araclar = []; // modele tanıtılan araçlar
  let sonSoz = "";
  const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  gonder({ type: "session.created", session: { id: "sahte" } });
  gonder({ type: "openrouter.session.started" });

  const yanit = async (metin, arac) => {
    if (yanitta) {
      gonder({ type: "error", error: { code: "conversation_already_has_active_response", message: "active response" } });
      return;
    }
    yanitta = true;
    sonSoz = metin;
    const id = "resp_" + ++n;
    gonder({ type: "response.created", response: { id } });
    const parcalar = metin.match(/[\s\S]{1,16}/g) || [metin]; // gerçekte de sözcük ortasından bölünür
    const ses = ton(Math.min(3, 0.6 + metin.length / 40));
    const adim = Math.ceil(ses.length / parcalar.length / 2) * 2;
    for (let i = 0; i < parcalar.length; i++) {
      gonder({ type: "response.output_audio_transcript.delta", delta: parcalar[i] });
      gonder({ type: "response.output_audio.delta", delta: ses.subarray(i * adim, (i + 1) * adim).toString("base64") });
      await new Promise((c) => setTimeout(c, 120));
    }
    if (arac && arac.ad === "hafiza") sonHatirla = !!arac.arg.hatirla;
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
      const ins = x.session.instructions || "";
      const hi = ins.search(/\n(Hafıza|Memory) \(/);
      araclar = (x.session.tools || []).map((t) => t.name);
      log("session.update", {
        talimat_uzunluk: ins.length,
        araclar,
        bas: ins.slice(0, 60),
        hafiza: hi >= 0,
        yarim: /Yarım kalan prova:|Interrupted practice:/.test(ins),
        son_karne: /Son karne:|Last report card:/.test(ins),
        hedef: /Kullanıcının söylediği hedef|Goal the user mentioned/.test(ins),
        izin_notu: /Not tutma izni \(uygulama\)|Permission to keep notes \(from the app\)/.test(ins),
        hafiza_metin: hi >= 0 ? ins.slice(hi + 1, hi + 1 + 900) : "",
      });
      gonder({ type: "session.updated", session: {} });
    } else if (x.type === "conversation.item.create") {
      const c = x.item && x.item.content && x.item.content[0];
      if (c && c.type === "input_text") {
        sonMetin = c.text;
        sonArac = false;
        log("metin", c.text.slice(0, 400));
      } else if (x.item && x.item.type === "function_call_output") {
        log("arac_cikti", x.item.output);
        // Gerçek modelde görülen hata: ekrana_yaz sonucundan sonra istenmeden ikinci yanıt (aynı söz yeniden)
        if (/gosterildi/.test(x.item.output) && araclar.includes("ekrana_yaz")) setTimeout(() => yanit(sonSoz), 300);
        else sonArac = true;
      }
    } else if (x.type === "response.create") {
      const m = sonMetin;
      if (sonArac) {
        sonArac = false;
        yanit(sonHatirla ? "Tamam, seni hatırlayacağım. Telefonu göz hizasına koy, başlayalım." : "Tamam, bu telefondaki hafızamı sildim.");
      }
      // Koçun izin sorusu (ilk provada; komut "beni unut" sözünü de anar, o yüzden önce bakılır) ve kullanıcının yanıtı
      else if (/prova notlarını|keep their practice notes/i.test(m)) yanit("Merhaba! Başlamadan sorayım: bir dahaki sefere seni hatırlamam için prova notlarını saklayayım mı?");
      // Gerçek modelde görülen hata: aracı çağırmadan "sildim" demek (sunucu güvencesi denenir)
      else if (/araçsız unut/i.test(m)) yanit("Tamam, tüm notlarını sildim ve hafızamı kapattım.");
      // Yazıya dökülen çağrılar ve iç notlar (yazi-deneme.cjs): unutma, notların sesli okunması, uydurma araç adı,
      // araç adına benzeyen söz, ipucu modelinin hata verdiği söz
      else if (/yazıya unut/i.test(m)) yanit("Peki.\n<tool_code>\nhafiza(hatirla=false)\n</tool_code>");
      else if (/notlarını oku/i.test(m)) yanit("Güzel gidiyorsun, sürdür. • **Language:** Turkish. • **Tone:** Warm and encouraging. • **Length:** Short, within the limit. ### Tool Use: ekrana_yaz is called after the reply, then wait for the user.");
      else if (/uydurma araç/i.test(m)) yanit("Bize kendinden biraz bahseder misin? kamera_ekrani_yaz: {\"metin\": \"Kamerayı göz hizana yerleştir\", \"sure\": 10, \"renk\": \"beyaz\"}");
      else if (/ipucu bozuk/i.test(m)) yanit("Bu sözde ipucu bozuk, prova yine de sürüyor.");
      else if (/benzer söz/i.test(m)) yanit("Karne birazdan hazır. Ekranda ellerin görünsün, sonra yüzünü dön ekrana");
      else if (/unutkan/i.test(m)) yanit("Söylemeyi unuttum, ellerini kadrajda tut.");
      else if (/beni unut|forget me/i.test(m)) yanit("Peki.", { ad: "hafiza", arg: { hatirla: false } });
      else if (/beni yine hatırla|remember me again/i.test(m)) yanit("Peki.", { ad: "hafiza", arg: { hatirla: true } });
      else if (/^(evet|yes)\b/i.test(m.trim())) yanit("Harika.", { ad: "hafiza", arg: { hatirla: true } });
      else if (/^(hayır|no)\b/i.test(m.trim())) yanit("Anladım.", { ad: "hafiza", arg: { hatirla: false } });
      else if (/karne|report card/i.test(m)) yanit("Harika iş çıkardın, teşekkürler.", { ad: "karne", arg: { ozet: "Kameraya bakarak net konuştun; ellerin çoğu zaman görünmedi.", iyi: ["Kameraya düzenli baktın", "Sakin bir hızla konuştun"], gelistir: ["Ellerini kadrajda tut ve açık kullan", "Omuzlarını aşağı bırak"], alistirma: "Kameraya bakarak kendini 20 saniyede tanıt.", hedef: "Ocak başında iş görüşmesi" } });
      // Gerçek modelde görülen hata: aracı çağırmak yerine çağrıyı konuşmasının yazısına dökmek (sayfa ayıklar)
      else if (/How do I look/i.test(m)) yanit("Your posture is upright, nice.\n\n(Let me put it on screen)\n<tool_code>\nekrana_yaz(metin=\"Keep your hands visible\")\n</tool_code>");
      else if (/Nasıl görünüyorum/i.test(m)) yanit("Duruşun dik, güzel. Ellerini biraz daha görünür tut.", araclar.includes("ekrana_yaz") && { ad: "ekrana_yaz", arg: { metin: "Ellerini kadrajda tut" } });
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
