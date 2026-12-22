// Gemini Live benzeri sahte model: Mantia aktarıcısını ve uygulamayı ağsız denemek için. Ayrıca yazılı yorumlar
// (günlük burç, kişisel yorum, uyum), okuma notları (akışla: avuç ve fincan fotoğrafına bakış, bütün okumaların yorumu) ve
// OpenRouter anahtar bilgisi. Okuma notlarında davranış, kişinin sorusundaki işaretle seçilir (aynı anda birden çok
// okuma denenebilsin): [hata] ilk istek 500, [hep-hata] hepsi 500, [yavas] 6 sn sonra başlar; canlı modelde
// [derin] ilk konuşmada look_deeper, [dur] ilk konuşmada pause_reading, sonrakinde devam, [uzun] sesler 6 sn,
// [ucu] kendi destesinde üç kart birden, [zaman] kahvede ilk konuşmada bekleyen zamanlayıcı. Fotoğrafın sonuna eklenen
// "[bulanik]" baytları o fotoğrafı okunmaz yapar.
import { readFileSync } from "node:fs";
import http from "node:http";
import { WebSocketServer } from "ws";
const PORT = 8790;
const CUMLELER = [
  "I can see a bird near the rim, wings open. In coffee reading that often points to news on its way.",
  "Let me look more closely at the handle side; bring the cup a little closer to the camera.",
  "The grounds need a minute to settle. I've set a short timer and I'll be right here.",
  "This card speaks of renewal after a hard stretch. What feels ready to begin again for you?",
];
const ISARETLER = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const gunluk = [];
let beklemeAcik = true;
let metinHata = false; // /ayar?metin_hata=1: yazılı yorum isteği 500 döner
let portreEksik = 0; // /ayar?portre_eksik=N: sıradaki N portre bir bölümü eksik gelir
let kalan = 19.58; // /butce?kalan=3: anahtarda kalan bütçe
// /ayar?dinle=1: Gemini Live gibi dinler (0: geri). Arkada biri konuştukça söze başlamaz, sürüyorsa iki sözcükte keser;
// konuşma 0,7 sn susunca yanıtlar (gurultu.mjs). /ayar?dinle_esik=100: bundan yüksek ses konuşma sayılır (rms, 0-32767);
// kısık televizyon (0,005 rms = 164) için düşürülür.
let dinle = false, dinleEsik = 250;
let red = { kac: 0, durum: 429, govde: "", ms: 0 }; // /red?durum=429&kac=N&govde=...: sıradaki N canlı bağlantı geri çevrilir; ms=5000 ile geç açılır
const log = (...a) => { const s = new Date().toISOString().slice(11, 23) + " " + a.join(" "); gunluk.push(s); console.log(s); };

function tonPcm(ms, hz = 220) {
  const n = Math.round(24000 * ms / 1000), b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * hz * i / 24000) * Math.min(1, i / 2400, (n - i) / 2400)), i * 2);
  return b;
}
const srv = http.createServer((req, res) => {
  if (req.url.startsWith("/api/v1/key")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ data: { label: "sahte", usage: 0.42, usage_daily: 0.1, limit: 20, limit_remaining: kalan } }));
  }
  if (req.url === "/gunluk") { res.writeHead(200); return res.end(gunluk.join("\n")); }
  // Denemeler için: /ayar?bekle=0 zamanlayıcıyı beklemesiz kurar, /ayar?metin_hata=1 yazılı yorumu bozar.
  if (req.url.startsWith("/ayar")) {
    const q = new URL(req.url, "http://x").searchParams;
    if (q.has("bekle")) beklemeAcik = q.get("bekle") !== "0";
    if (q.has("metin_hata")) metinHata = q.get("metin_hata") === "1";
    if (q.has("bulanik")) bulanik = Number(q.get("bulanik")) || 0;
    if (q.has("portre_eksik")) portreEksik = Number(q.get("portre_eksik")) || 0;
    if (q.has("bakis_ms")) bakisMs = Number(q.get("bakis_ms")) || 0;
    if (q.has("gercek")) gercek = q.get("gercek") === "1";
    if (q.has("dinle")) dinle = q.get("dinle") === "1";
    if (q.has("dinle_esik")) dinleEsik = Number(q.get("dinle_esik")) || 250;
    log("ayar", "bekle=" + beklemeAcik, "metin_hata=" + metinHata, "bulanik=" + bulanik, "portre_eksik=" + portreEksik, "bakis_ms=" + bakisMs, "dinle=" + dinle);
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ bekle: beklemeAcik, metin_hata: metinHata }));
  }
  if (req.url.startsWith("/butce")) {
    kalan = Number(new URL(req.url, "http://x").searchParams.get("kalan"));
    res.writeHead(200);
    return res.end("ok");
  }
  if (req.url.startsWith("/red")) {
    const q = new URL(req.url, "http://x").searchParams;
    red = { kac: Number(q.get("kac")) || 0, durum: Number(q.get("durum")) || 429, govde: q.get("govde") || "", ms: Number(q.get("ms")) || 0 };
    res.writeHead(200);
    return res.end("ok");
  }
  if (req.url.startsWith("/api/v1/chat/completions") && req.method === "POST") return metinYaz(req, res);
  res.writeHead(404); res.end();
});

// Yazılı yorumlar: sistem talimatına göre günlük burç (12 burç), kişisel günlük yorum, uyum ya da harita portresi.
function metinYaz(req, res) {
  let govde = "";
  req.on("data", (c) => (govde += c));
  req.on("end", () => {
    let x = {};
    try { x = JSON.parse(govde); } catch {}
    const sistem = String((x.messages || [])[0]?.content || "");
    if (x.stream) return notYaz(x, sistem, res);
    let girdi = {};
    try { girdi = JSON.parse((x.messages || [])[1]?.content || "{}"); } catch {}
    const tur = /free daily horoscopes/.test(sistem) ? "gunluk" : /compatibility reading/.test(sistem) ? "uyum" : /personal reading of the day/.test(sistem) ? "yorum" : /birth chart portraits/.test(sistem) ? "portre" : "bilinmiyor";
    const dil = (sistem.match(/ in ([A-Z][^.,(]*?)(?: \(|\.)/) || [])[1] || "?";
    log("metin", tur, "model=" + x.model, "dil=" + dil, "girdi=" + Object.keys(girdi).join(","), "gok=" + String(girdi.gok || "").length + "kr", "harita=" + String(girdi.harita || girdi.a || "").length + "kr", "efor=" + x.reasoning?.effort, "sahne=" + (girdi.sahne || []).length);
    if (tur === "portre") log("portre-harita", JSON.stringify(girdi.harita));
    if (metinHata) {
      res.writeHead(500, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: { message: "sahte hata" } }));
    }
    let icerik;
    if (tur === "gunluk") {
      icerik = Object.fromEntries(ISARETLER.map((s, i) => [s, { baslik: `A ${["quiet", "bright", "steady", "curious"][i % 4]} turn`, metin: `With the Moon moving through your ${i + 1}th solar house, ${s[0].toUpperCase() + s.slice(1)} is invited to slow down and notice what is already working. A small, honest conversation could open more than you expect. Today, ask yourself what you want to keep and what you're ready to let go.` }]));
    } else if (tur === "uyum") {
      icerik = { baslik: "Fire meets steady earth", metin: "Your Sun and their Moon share an easy trine, so warmth comes naturally between you. Venus and Mars ask for patience: one of you moves fast, the other likes to be sure. Talk plans through before deciding. A growth edge: say what you need out loud rather than hoping it is noticed." };
    } else if (tur === "portre") {
      icerik = gercek && OKUMALAR.portre ? structuredClone(OKUMALAR.portre) : PORTRE(girdi.harita || "");
      if (portreEksik > 0) {
        portreEksik--;
        icerik.bolumler.pop();
      }
    } else {
      icerik = { baslik: "Room to begin again", metin: "With Venus crossing your Midheaven, the way you show up at work or in public feels softer and more generous today. The Moon in a water sign asks you to listen to what your body is telling you. If a conversation has been waiting, today is gentle enough for it. What would feel like a fresh start, even a small one?" };
    }
    setTimeout(() => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ id: "gen-1", model: x.model, choices: [{ message: { role: "assistant", content: JSON.stringify(icerik) } }], usage: { prompt_tokens: 1800, completion_tokens: tur === "gunluk" ? 2400 : 300, cost: tur === "gunluk" ? 0.0061 : 0.0012 } }));
    }, 400);
  });
}

/** Portre: dayanaklar haritadan okunur; biri ters yazılır, biri haritada yoktur (sunucu ayıklamalı). */
function PORTRE(harita) {
  const aci = [...harita.matchAll(/(Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Ascendant|Midheaven) (conjunction|opposition|square|trine|sextile) (Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Ascendant|Midheaven)/g)];
  const ters = aci[0] ? `${aci[0][3]} ${aci[0][2]} ${aci[0][1]}` : "Moon";
  const b = (id, baslik, dayanak) => ({ id, baslik, metin: `${baslik}: you type the message, you read it twice, and then you put the kettle on instead. By the time it boils you have written three lines on the back of a receipt, folded it once and used it as a bookmark. The book goes back to the library with it. People get to know you by what you leave in books.`, dayanak });
  return {
    baslik: "The receipt in the book",
    acilis: "You read the menu to the last page, desserts included, and then order what you saw first. The waiter thinks you're undecided. You decided at the door, you only wanted to know what else the evening could have been. Your friends have started ordering for you, and they get it right, and you find that a little suspicious.",
    bolumler: [b("ic", "The third drawer", ["Moon", ters]), b("ask", "A present in May", ["Venus", "Mars"]), b("is", "Two desks", ["Midheaven", "Saturn (12.4°)"]), b("dugum", "The kettle again", [aci[1]?.[0] || "Saturn", "Jupiter trine Jupiter"]), b("yetenek", "The good pen", ["Sun", "Chiron"])],
    imza: "I know what I want, I'm just reading the desserts.",
  };
}

// Okuma notları: satır satır akış (SSE). Avuç fotoğrafına bakışta /ayar?bulanik=N sıradaki N fotoğrafı "net değil" yapar,
// /ayar?bakis_ms=N bakışı geciktirir, /ayar?gercek=1 girdi/avuc.jpg ve girdi/fincan.jpg için gerçek modelin
// yanıtlarını, girdi/okumalar.en.json varsa okumanın kendisini de verir (ekran görüntüleri).
let bulanik = 0, bakisMs = 0;
const denenen = new Set();
const NOTLAR = (ad, soru, g, sistem) => {
  const kisa = !!g.kisa;
  const konu = soru ? ` about ${soru.replace(/\[[^\]]*\]/g, "").trim() || "their question"}` : "";
  const kartlar = (x) => String(x || "").split("; ").filter(Boolean).map((k) => k.replace(/^\w+: /, "").replace(/ \(reversed\)$/, ""));
  const acilan = kartlar(g.yeni); // kendi destesi: yalnız yeni açılan kartlar
  const kapaliVar = /other cards are still face down/.test(sistem);
  const alan = { el: ["Heart line | Shows it first | HEART | ", "Head line | Dreams in detail | HEAD | ", "Thumb | Keeps the change | THUMB | ", "Fate line | Found it later | FATE | "], harita: ["Midnight drafts | Moon, Saturn | ", "The polite exit | Venus, Uranus | ", "Two desks | Sun, Midheaven | ", "March | Jupiter, Moon | "], sayi: ["The quiet road | Life Path 7 | ", "The loud heart | Soul Urge 3 | ", "First glance | Personality 5 | ", "This year | Personal Year 4 | "],
    tarot: acilan.length ? [...acilan.map((k) => `On ${k} | ${k} | `), ...(kapaliVar ? [] : [kartlar(g.kartlar).length > 1 ? "One day | ALL | " : `Again | ${acilan[0]} | `])] : [...kartlar(g.kartlar).map((k) => `On ${k} | ${k} | `), "One day | ALL | "],
    iching: ["The view | HEXAGRAM | ", "The old book | HEXAGRAM | ", "Third step | LINE 3 | ", "Where it leans | SECOND | "],
    kahve: ["Dog | A friend who stays | 1 | ", "Ladder | One step at a time | 2 | ", "Sail | Getting across | 3 | ", "Dog again | Still there | 1 | "],
    cay: ["Dog | A friend who stays | figure 1 | ", "Ladder | One step at a time | 2 | ", "Sail | Getting across | 3 | ", "Leaves | A full head | none | "] }[ad];
  const bolumler = alan.slice(0, kisa ? 2 : 4).map((x, i) => `BEAT: ${x}Part ${i + 1} of the ${ad} reading${konu}. You type the message, you read it twice. Then you delete it and put the kettle on.`);
  if (acilan.length && kapaliVar) return bolumler;
  return [
    ...(acilan.length ? [] : [`FIRST: First words of the ${ad} reading${konu}. You read the menu to the last page and order the usual.`]),
    ...bolumler,
    "ASK: Which drawer in your kitchen may nobody else open?",
    "ASK: Who still has the book you lent in spring?",
    "EXTRA: You label leftovers with a date.",
    "EXTRA: You know the bus driver's name.",
    "EXTRA: You keep the good pen in your own pocket.",
    `SUM: This ${ad} reading${konu} is about drafts nobody sees. The kettle knows more than your friends do.`,
    "LAST: Writes the message, deletes it, makes tea.",
  ];
};
const BAKIS_SAG = ["CLEAR: yes", "ROOTS: index [395, 610], middle [385, 490], ring [420, 370], little [500, 255], web [590, 700], wrist [900, 520]", "HEART: start [516, 226], middle [489, 384], end [434, 614] | ends between index and middle | gently curved | deep | no forks", "HEAD: start [562, 646], middle [627, 480], end [708, 272] | starts joined to the life line | gently sloping | reaches below the little finger | medium", "LIFE: start [562, 646], widest point [714, 548], end [884, 490] | wide sweep around the thumb | reaches the wrist | deep", "FATE: bottom [850, 446], top [530, 510] | starts at the wrist | ends at the heart line | faint", "FINGERS: long | spread", "THUMB: wide angle | long", "PALM: square | ball of the thumb", "MORE: unclear", "ODD: the thumb stands far out"];
let gercek = false;
// Gerçek modelin aynı fotoğraflara, kartlara ve örnek profile yazdığı İngilizce okumalar (mağaza görselleri): okuma → satırlar, portre → JSON.
const OKUMALAR = (() => {
  try { return JSON.parse(readFileSync(new URL("./girdi/okumalar.en.json", import.meta.url), "utf8")); } catch { return {}; }
})();
const BAKIS = ["CLEAR: yes", "ROOTS: index [410, 400], middle [395, 495], ring [410, 595], little [445, 690], web [540, 315], wrist [835, 470]", "HEART: start [575, 735], middle [550, 630], end [520, 530] | ends between index and middle | gently curved | medium | no forks", "HEAD: start [495, 360], middle [540, 480], end [565, 530] | starts joined to the life line | gently sloping | reaches below the ring finger | deep", "LIFE: start [510, 345], widest point [620, 480], end [780, 510] | narrow sweep around the thumb | stops earlier | unclear", "FATE: NONE", "FINGERS: long | held together | unclear", "THUMB: close to the hand | short", "PALM: long | ball of the thumb", "MORE: unclear", "ODD: the thumb is tucked in"];
const BAKIS_FINCAN = [
  "CLEAR: yes", "VIEW: inside of the cup | right",
  "SHAPE: a dog looking back | near the rim; opposite the handle | [180,420,340,560] | two ears and a tail",
  "SHAPE: a ladder | on the side; between | [420,300,640,380] | five rungs",
  "SHAPE: a small sail | at the bottom | a clean triangle",
  "GROUNDS: thick on the left side | a clean band under the rim | a long line from the handle to the bottom",
  "ODD: the dog stands on the ladder",
];
// Kutular, uygulamanın sahte kameradan çektiği kare kesite göredir (girdi/fincan.jpg'nin ortası).
const BAKIS_FINCAN_GERCEK = [
  "CLEAR: yes", "VIEW: inside of the cup | right",
  "SHAPE: a small ring | at the bottom; by the handle | [626,525,700,590] | a tiny white circle cleanly ringed by dark grounds",
  "SHAPE: a gliding bird | near the rim; between | [87,320,200,770] | a dark arched mass tapering off into a wing on the right",
  "SHAPE: a winding path | on the side; opposite the handle | [287,320,713,440] | a bright white squiggly line cutting through dark grounds",
  "SHAPE: a smooth stone | near the rim; opposite the handle | [113,335,227,495] | a clean rounded oval patch just under the dark arch",
  "GROUNDS: thick cracked grounds pool at the bottom and climb up the left wall, the side toward the handle stays clean",
  "ODD: a tiny, almost perfectly round white ring sitting alone near the bottom edge of the clean patch",
];
function notYaz(x, sistem, res) {
  const icerik = (x.messages || [])[1]?.content;
  const ad = /You look at hands/.test(sistem) ? "bakis" : /You look into cups/.test(sistem) ? "bakis-fincan" : /prepare tarot readings/.test(sistem) ? "tarot" : /prepare I Ching readings/.test(sistem) ? "iching" : /prepare coffee cup readings/.test(sistem) ? "kahve" : /prepare tea leaf readings/.test(sistem) ? "cay" : /prepare palm readings/.test(sistem) ? "el" : /prepare birth chart readings/.test(sistem) ? "harita" : /prepare numerology readings/.test(sistem) ? "sayi" : "bilinmiyor";
  const gorsel = Array.isArray(icerik) ? icerik.find((c) => c.type === "image_url")?.image_url?.url || "" : "";
  let g = {};
  if (typeof icerik === "string") try { g = JSON.parse(icerik); } catch {}
  const soru = String(g.soru || "");
  const dil = (sistem.match(/ in ([A-Z][^.,(]*?)(?: \(|\.| saying)/) || [])[1] || "?";
  log("not", ad, "model=" + x.model, "efor=" + x.reasoning?.effort, "dil=" + dil, "gorsel=" + (gorsel ? Math.round(gorsel.length * 0.75 / 1024) + "KB" : "yok"), "soru=" + JSON.stringify(soru), "kisa=" + !!g.kisa, "soylenen=" + String(g.soylenen || "").length + "kr", "onceki_el=" + !!g.onceki_el, "sahne=" + (g.sahne || []).length, "hal=" + (g.hal || []).length, "acilis=" + !!g.acilis, "asama=" + (/write only the FIRST line/.test(sistem) ? "ilk" : /Don't write FIRST again/.test(sistem) ? "devam" : "tek"), "ilk=" + String(g.ilk || "").length + "kr", "hitap=" + ((sistem.match(/Address the person as "([^"]+)"/) || [])[1] || "-"), "el=" + JSON.stringify(g.el || ""), "notlar=" + String(g.notlar || "").length + "kr",
    ...(g.fincan != null ? ["fincan=" + JSON.stringify(g.fincan), "onceki_fincan=" + !!g.onceki_fincan] : []), ...(g.kartlar != null ? ["kartlar=" + JSON.stringify(g.kartlar), "yeni=" + JSON.stringify(g.yeni || ""), "kapali=" + /other cards are still face down/.test(sistem)] : []), ...(g.altigram != null ? ["altigram=" + JSON.stringify(g.altigram)] : []));
  if (/\[hep-hata\]/.test(soru) || (/\[hata\]/.test(soru) && !denenen.has(soru))) {
    denenen.add(soru);
    res.writeHead(503, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: { message: "sahte yoğunluk" } }));
  }
  let satirlar;
  if (ad === "bakis-fincan") satirlar = Buffer.from(gorsel.slice(-24).replace(/^[^,]*,/, ""), "base64").toString("latin1").includes("bulanik]") ? ["CLEAR: no", "FIX: Tilt the cup towards the lamp, please."] : gercek ? BAKIS_FINCAN_GERCEK : BAKIS_FINCAN;
  else if (ad === "bakis") {
    if (bulanik > 0) {
      bulanik--;
      satirlar = ["CLEAR: no", "FIX: A little more light, please, and closer."];
    } else satirlar = gercek ? BAKIS_SAG : BAKIS;
  } else satirlar = (gercek && !g.soylenen && OKUMALAR[ad]) || NOTLAR(ad, soru, g, sistem);
  // İki istekte yazılan yorum: önce yalnız ilk söz, sonra kalanı.
  if (/write only the FIRST line/.test(sistem)) satirlar = satirlar.filter((s) => /^FIRST/.test(s));
  else if (/Don't write FIRST again/.test(sistem)) satirlar = /\[ikinci-bos\]/.test(soru) && x.reasoning?.effort !== "minimal" ? [] : satirlar.filter((s) => !/^FIRST/.test(s));
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const yaz = (o) => res.write(`data: ${JSON.stringify(o)}\n\n`);
  // Satırlar parçalara bölünür (satır sonu parçanın ortasına da düşer); arada bekletme yorumu gelir.
  const parcalar = (satirlar.join("\n") + (/^bakis/.test(ad) ? "" : "\n")).match(/[\s\S]{1,37}/g);
  let i = 0;
  setTimeout(function tur() {
    if (res.destroyed) return log("not kesildi", ad, JSON.stringify(soru));
    if (i === 0) res.write(": OPENROUTER PROCESSING\n\n");
    if (i < parcalar.length) {
      yaz({ id: "gen-n", choices: [{ delta: { role: "assistant", content: parcalar[i++] } }] });
      return setTimeout(tur, 12);
    }
    yaz({ id: "gen-n", choices: [{ delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 2300, completion_tokens: 850, cost: /^bakis/.test(ad) ? 0.003 : 0.01 } });
    res.end("data: [DONE]\n\n");
  }, /\[yavas\]/.test(soru) ? 6000 : /\[gec\]/.test(soru) && g.ilk ? 11000 : /^bakis/.test(ad) && bakisMs ? bakisMs : 250);
}

const wss = new WebSocketServer({ noServer: true });
srv.on("upgrade", (req, sock, head) => {
  log("upgrade", req.url, "auth=" + (req.headers.authorization ? "var" : "yok"));
  if (!req.url.startsWith("/api/alpha/realtime")) return sock.destroy();
  if (red.kac > 0) {
    red.kac--;
    if (red.ms) {
      log("gec aciliyor", red.ms);
      return setTimeout(() => wss.handleUpgrade(req, sock, head, (ws) => baglanti(ws)), red.ms);
    }
    log("red", red.durum, red.govde);
    return sock.end(`HTTP/1.1 ${red.durum} Red\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(red.govde)}\r\nConnection: close\r\n\r\n${red.govde}`);
  }
  wss.handleUpgrade(req, sock, head, (ws) => baglanti(ws));
});
let baglantiNo = 0;
function baglanti(ws) {
  let konusmaSay = 1, ayarli = false, yanitta = false, sesParca = 0, kare = 0, konusma = false, sonCevap = 0, tur = 0, aracSira = 0, maliyet = 0, okuma = "?", niyet = "", notlu = false, deste = false, kesildi = false, bekleyen = null;
  let sozBas = 0, sonSes = 0, sozParca = 0; // dinle kipi: süren konuşma, sesli parça sayısı
  const no = ++baglantiNo;
  const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  async function yanit(neden, araclar = [], soz = "") {
    if (yanitta) {
      // Gemini Live gibi: süren yanıtın üstüne gelen istek onu keser, sonra kendisi yanıtlanır.
      if (neden === "istek") {
        kesildi = true;
        bekleyen = [neden, araclar, soz];
      }
      return;
    }
    yanitta = true; tur++; kesildi = false;
    const rid = "resp_" + tur;
    log("yanit", neden, "araclar=" + araclar.map((a) => a.ad).join(","));
    if (dinle) {
      // Gerçek model söze 0,5-2 sn'de başlar; biri konuşuyorsa susmasını bekler.
      await new Promise((c) => setTimeout(c, 800));
      while (dinle && Date.now() - sonSes < 700 && ws.readyState === 1) await new Promise((c) => setTimeout(c, 50));
      kesildi = false;
    }
    gonder({ type: "response.created", response: { id: rid } });
    const uzun = /\[uzun\]/.test(niyet);
    const ses = tonPcm(uzun ? 6000 : 1600, 200 + 40 * (tur % 5));
    const kelimeler = (soz || (notlu ? "Good point, and I like how you said it." : CUMLELER[tur % CUMLELER.length])).match(/\S+\s*/g);
    const parca = Math.ceil(ses.length / 4800);
    for (let i = 0, j = 0; i < ses.length && !kesildi; i += 4800, j++) {
      gonder({ type: "response.output_audio.delta", response_id: rid, delta: ses.subarray(i, i + 4800).toString("base64") });
      const bas = Math.floor((j * kelimeler.length) / parca), son = Math.floor(((j + 1) * kelimeler.length) / parca);
      if (son > bas) gonder({ type: "response.output_audio_transcript.delta", response_id: rid, delta: kelimeler.slice(bas, son).join("") });
      await new Promise((c) => setTimeout(c, uzun ? 20 : 60));
    }
    for (const a of araclar) {
      const cid = "call_" + (++aracSira);
      gonder({ type: "response.output_item.added", item: { type: "function_call", name: a.ad, call_id: cid } });
      gonder({ type: "response.function_call_arguments.done", name: a.ad, call_id: cid, arguments: JSON.stringify(a.arg) });
    }
    gonder({ type: "response.done", response: { id: rid, status: kesildi ? "cancelled" : "completed", usage: { total_tokens: 900, input_tokens: 800, output_tokens: 100, input_token_details: { audio_tokens: 300, image_tokens: 266, text_tokens: 234, cached_tokens: 0 }, output_token_details: { audio_tokens: 100 } } } });
    // OpenRouter gibi: bağlantı başına birikimli maliyet (her yanıt 0,003 $).
    maliyet = +(maliyet + 0.003).toFixed(4);
    gonder({ type: "openrouter.session.cost", cost: maliyet });
    yanitta = false; sonCevap = Date.now();
    if (bekleyen) {
      const b = bekleyen;
      bekleyen = null;
      yanit(...b);
    }
  }
  // Okuma türüne göre araç sırası (konuşma başına bir adım).
  const sira = () => {
    const n = konusmaSay++ - 1; // ilk konuşma sıranın başı
    if (/\[derin\]/.test(niyet) && n === 0) return [{ ad: "look_deeper", arg: { topic: "money this spring" } }];
    if (/\[dur\]/.test(niyet)) return n === 0 ? [{ ad: "pause_reading", arg: {} }] : n === 1 ? [{ ad: "pause_reading", arg: { resume: true } }] : [];
    // Yorumu yazılan okumalar: kişinin kendi kartları, paraları ve henüz görülmemiş fincanı; ötekilerde araçsız konuşma.
    if (notlu) {
      const kart = (k, i) => ({ ad: "save_card", arg: { card: k, reversed: k === "two-of-cups", position: ["past", "present", "future"][i] || "guidance" } });
      const desten = ["tower", "two-of-cups", "hermit", "world"];
      if (okuma === "tarot" && deste) return /\[ucu\]/.test(niyet) ? (n ? [] : desten.slice(0, 3).map(kart)) : desten[n] ? [kart(desten[n], n)] : [];
      if (okuma === "iching" && deste) return n < 6 ? [{ ad: "save_line", arg: { value: 7 } }] : [];
      if (okuma === "kahve" || okuma === "cay") return n ? [] : /\[zaman\]/.test(niyet) ? [{ ad: "set_timer", arg: { minutes: 5, label: "Cup cooling", wait: beklemeAcik } }] : [{ ad: "ask_for_closeup", arg: { reason: "the inside of the cup" } }];
      return [];
    }
    if (okuma === "tarot") return [[{ ad: "save_card", arg: { card: "star", reversed: false, position: "present" } }, { ad: "show_on_screen", arg: { text: "The Star · present" } }], [{ ad: "ask_for_closeup", arg: { reason: "I'd like to read the card's title" } }], [{ ad: "finish_reading", arg: { summary: "The Star sits at the heart of your spread: hope returning after a hard stretch. Notice what feels ready to begin again." } }]][n % 3];
    if (okuma === "harita" || okuma === "sayi") return []; // araçsız konuşma
    if (okuma === "iching") return [[{ ad: "save_line", arg: { value: 7 } }], [{ ad: "save_line", arg: { value: 8 } }], [{ ad: "save_line", arg: { value: 9 } }]][n % 3];
    return [
      [{ ad: "show_on_screen", arg: { text: "Bird near the rim" } }, { ad: "save_symbol", arg: { name: "Bird near the rim", meaning: "News is on its way" } }],
      [{ ad: "ask_for_closeup", arg: { reason: "a closer look at the handle side" } }],
      [{ ad: "set_timer", arg: { minutes: 3, label: "Cup cooling", wait: beklemeAcik } }],
      [{ ad: "finish_reading", arg: { summary: "Your cup shows movement: a bird near the rim and an open road below it. Something you've waited to hear may arrive soon. What would you like to say yes to?" } }],
    ][n % 4];
  };
  ws.on("message", (veri) => {
    let x; try { x = JSON.parse(veri.toString()); } catch { return; }
    if (x.type === "session.update") {
      if (ayarli) return gonder({ type: "error", error: { code: "session_already_configured", message: "already" } });
      ayarli = true;
      const t = x.session.instructions || "";
      const ilk = t.split("\n")[0];
      okuma = /numerology/i.test(ilk) ? "sayi" : /palm reading/i.test(ilk) ? "el" : /tarot/i.test(ilk) ? "tarot" : /I Ching/i.test(ilk) ? "iching" : /tea leaf/i.test(ilk) ? "cay" : /coffee/i.test(ilk) ? "kahve" : "harita";
      const rehber = (t.match(/You are (\w+),/) || [])[1] || "?";
      niyet = (t.match(/Their question or intention: "([^"]*)"/) || [])[1] || "";
      notlu = /How this reading works:/.test(t);
      deste = /the person's own deck/.test(t) || /throw all three coins/.test(t);
      if (notlu) log("notlu", "baglanti=" + no, "okuma=" + okuma, "arac=" + (x.session.tools || []).some((a) => a.name === "look_deeper"), "anlatilan=" + /Already told, don't repeat:/.test(t), "sirada=" + /Still to come, handed to you in turn/.test(t), "hitap=" + ((t.match(/address the person as "([^"]+)"/) || [])[1] || "-"), "niyet=" + JSON.stringify(niyet));
      log("okuma", okuma, "rehber=" + rehber, "eglence=" + /entertainment/i.test(t), "yz=" + /You are an AI/.test(t), "kriz=" + /get help now: \S/.test(t), "baglam=" + /Today's transits/.test(t), "avuc=" + /Don't read palms/.test(t));
      log("kriz-hatti", (t.match(/get help now: (.*)\. Don't go back/) || [])[1] || "-");
      if (/connection was refreshed in the background/i.test(t)) log("yenileme-notu", "baglanti=" + no, "ozet=" + ((t.match(/- Guide: /g) || []).length) + "satir");
      if (/What you remember from this person's earlier readings/.test(t)) log("hafiza-notu", "baglanti=" + no, "satir=" + ((t.split("What you remember from this person's earlier readings")[1] || "").split("\nUse it the way")[0].match(/\n- /g) || []).length, "tarot=" + /Tarot reading/.test(t));
      if (/coming back to a reading from/i.test(t)) log("uzun-donus", "baglanti=" + no, "sure=" + ((t.match(/coming back to a reading from ([\w ]+?) ago/) || [])[1] || "?"), "ozet=" + /summary saved at the end of that reading/.test(t), "bitti=" + /You already saved this reading/.test(t));
      if (okuma === "el") log("el-notu", "baglanti=" + no, "yontem=" + /Palm reading:/.test(t), "el=" + /Look only at the open hand/.test(t), "yasak=" + /Don't read palms/.test(t), "omur=" + /never shows how long someone will live/.test(t));
      if (okuma === "sayi") log("sayi-notu", "baglanti=" + no, "yasam=" + /Life Path 7/.test(t), "yontem=" + /Numerology reading:/.test(t));
      if (/stepped away from this reading/i.test(t)) log("donus-notu", "baglanti=" + no, "ozet=" + ((t.match(/- Guide: /g) || []).length) + "satir", "sure=" + ((t.match(/stepped away from this reading ([\w ]+?) ago/) || [])[1] || "?"), "sembol=" + /Symbol saved: Bird/.test(t));
      log("session.update", "araclar=" + (x.session.tools || []).map((a) => a.name).join(","), "talimat=" + t.length + "kr", "ses=" + (x.session.audio?.output?.voice || "-"), "giris=" + JSON.stringify(x.session.audio && x.session.audio.input && x.session.audio.input.format));
      return setTimeout(() => gonder({ type: "session.updated", session: { id: "sess_1" } }), 150);
    }
    if (!ayarli) return gonder({ type: "error", error: { code: "session_not_configured", message: "first event must be session.update" } });
    switch (x.type) {
      case "response.create": {
        const y = (x.response && x.response.instructions) || "";
        log("response.create", JSON.stringify(y).slice(0, 320), "baglanti=" + no, "hitap=" + ((y.match(/addressing them as "([^"]+)"/) || [])[1] || "-"));
        const sozler = [...y.matchAll(/«([^»]*)»/g)].map((m) => m[1]);
        if (sozler.length) log("anlat", "baglanti=" + no, /cut off in the middle/.test(y) ? "kalan" : /Close this part/.test(y) ? "kapanis" : "bolum", JSON.stringify(sozler.join(" / ")), /going back to where you were/.test(y) ? "donus" : "");
        yanit("istek", [], sozler.join(" "));
        break;
      }
      case "input_video_buffer.append":
        kare++; if (kare % 5 === 1) log("kare", kare, Math.round(x.video.length * 0.75 / 1024) + "KB");
        break;
      case "conversation.item.create":
        if (x.item.type === "function_call_output") log("arac_cikti", x.item.call_id, x.item.output.slice(0, 120), "baglanti=" + no);
        else log("oge", x.item.type, (x.item.content || []).map((c) => c.type + (c.image_url ? ":" + Math.round(c.image_url.length * 0.75 / 1024) + "KB" : c.text ? ":" + JSON.stringify(c.text.slice(0, 100)) : "")).join(","));
        break;
      case "input_audio_buffer.append": {
        sesParca++;
        const b = Buffer.from(x.audio, "base64");
        let t = 0; for (let i = 0; i < b.length; i += 2) { const v = b.readInt16LE(i); t += v * v; }
        const rms = Math.sqrt(t / (b.length / 2));
        if (sesParca % 50 === 1) log("ses parca", sesParca, b.length + "B", "rms=" + Math.round(rms));
        if (dinle) {
          const t = Date.now();
          if (rms > dinleEsik) {
            if (t - sonSes > 700) sozBas = t, (sozParca = 0);
            sonSes = t;
            sozParca++;
            if (yanitta && !kesildi && t - sozBas > 100) {
              kesildi = true;
              gonder({ type: "input_audio_buffer.speech_started" });
              log("dinle kesildi");
            }
          } else if (sozBas && t - sonSes > 700) {
            sozBas = 0;
            gonder({ type: "input_audio_buffer.speech_stopped" });
            if (sozParca > 4) { log("dinle soz bitti", "parca=" + sozParca, "baglanti=" + no, JSON.stringify(niyet)); yanit("konusma"); }
          }
          break;
        }
        if (rms > 250 && !konusma && (notlu || (Date.now() - sonCevap > 5000 && !yanitta))) {
          kesildi = true; // söz kesilirse süren yanıt iptal olur
          konusma = true; gonder({ type: "input_audio_buffer.speech_started" }); log("konusma basladi");
          setTimeout(() => {
            konusma = false;
            gonder({ type: "input_audio_buffer.speech_stopped" });
            yanit("konusma", sira());
          }, 1200);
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
