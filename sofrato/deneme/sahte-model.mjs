// Gemini Live benzeri sahte model: Sofrato aktarıcısını ve istemciyi ağsız denemek için.
import http from "node:http";
import { WebSocketServer } from "ws";
const PORT = 8790;
const CUMLELER = [
  "Güzel, biberler yumuşamış. Şimdi domatesleri ekle ve bir tutam tuz at.",
  "Sos koyulaşıyor ama dibi tutmasın; ateşi biraz kıs ve tahta kaşıkla dibini sıyır.",
  "Çorba kısık ateşte yirmi dakika pişsin. Zamanlayıcıyı kurdum, süre dolunca seni çağırırım.",
];
const gunluk = [];
let beklemeAcik = true;
let sorSonu = "ac";
let hatirlaNotu = null;
let gosterIste = false;
// Gemini gibi dinle: arkada biri konuştukça şef söze başlamaz, sözü kesilir; konuşma 0,7 sn susunca yanıtlar (arka-ses.mjs).
let dinle = false;
// Sıradaki yanıtta şefin söyleyeceği söz: /ayar?oku=Soğanı kavur.| Ekrana_yaz metin: ... (komut.mjs)
let okunan = "";
// OpenRouter'ın bağlantıyı geri çevirmesi: /red?durum=429&kac=1&govde=... (sonraki "kac" bağlantı)
let red = { durum: 429, kac: 0, govde: "" };
// Anahtarda kalan bütçe (USD): /butce?kalan=3; değersiz çağrı olağan tutara döndürür.
const BUTCE = 39.58;
let kalanButce = BUTCE;
const log = (...a) => { const s = new Date().toISOString().slice(11, 23) + " " + a.join(" "); gunluk.push(s); console.log(s); };

function tonPcm(ms, hz = 220) {
  const n = Math.round(24000 * ms / 1000), b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * hz * i / 24000) * Math.min(1, i / 2400, (n - i) / 2400)), i * 2);
  return b;
}
/** Okunan söz: harf başına 70 ms ton, "|" yerinde 400 ms durak. Gerçek modeldeki gibi yazısı sesinden (0,8 sn) önde gider. */
function okuma(t) {
  const ses = [], kelimeler = [];
  let ms = 0;
  for (const bolum of t.split("|")) {
    if (ms) ses.push(Buffer.alloc(400 * 48));
    if (ms) ms += 400;
    for (const k of bolum.match(/\s*\S+/g)) kelimeler.push([ms, k]) && (ms += k.length * 70);
    ses.push(tonPcm(bolum.length * 70));
  }
  return { ses: Buffer.concat(ses), yazi: (an) => kelimeler.splice(0, kelimeler.filter((k) => k[0] <= an + 800).length).map((k) => k[1]).join("") };
}
let instacartSayac = 0;
const srv = http.createServer((req, res) => {
  if (req.url.startsWith("/api/v1/key")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ data: { label: "sahte", usage: 0.42, usage_daily: 0.1, limit: 40, limit_remaining: kalanButce } }));
  }
  if (req.url.startsWith("/red?")) {
    const q = new URL(req.url, "http://x").searchParams;
    red = { durum: Number(q.get("durum")) || 429, kac: Number(q.get("kac")) || 0, govde: q.get("govde") || "" };
    log("red", JSON.stringify(red));
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(red));
  }
  if (req.url.startsWith("/butce")) {
    const q = new URL(req.url, "http://x").searchParams;
    kalanButce = q.has("kalan") ? Number(q.get("kalan")) : BUTCE;
    log("butce", kalanButce);
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ kalan: kalanButce }));
  }
  if (req.url === "/gunluk") { res.writeHead(200); return res.end(gunluk.join("\n")); }
  // Denemeler için: /ayar?bekle=0 zamanlayıcıyı beklemesiz kurar (bekleme modu açılmaz), /ayar?bekle=1 geri alır.
  if (req.url.startsWith("/ayar")) {
    const q = new URL(req.url, "http://x").searchParams;
    if (q.has("bekle")) beklemeAcik = q.get("bekle") !== "0";
    // /ayar?hatirla=metin: sıradaki konuşma yanıtında şef bu notu hatirla aracıyla alır (bir kez).
    if (q.has("hatirla")) hatirlaNotu = q.get("hatirla") || null;
    // /ayar?sor=yeni: Şefe sor'da ikinci konuşmada şef katalogdaki tarifi açmak yerine yeni tarif yazdırır (ac: geri).
    if (q.has("sor")) sorSonu = q.get("sor") === "yeni" ? "yeni" : "ac";
    // /ayar?goster=1: sıradaki konuşma yanıtında şef adımın gösterim fotoğrafını açtırır (bir kez).
    if (q.has("goster")) gosterIste = q.get("goster") === "1";
    // /ayar?dinle=1: arkadaki konuşma şefi susturur (0: geri).
    if (q.has("dinle")) dinle = q.get("dinle") === "1";
    if (q.has("oku")) okunan = q.get("oku");
    log("ayar", "bekle=" + beklemeAcik, "hatirla=" + JSON.stringify(hatirlaNotu), "sor=" + sorSonu, "goster=" + gosterIste, "dinle=" + dinle);
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ bekle: beklemeAcik, hatirla: hatirlaNotu, sor: sorSonu, goster: gosterIste, dinle }));
  }
  if (req.url.startsWith("/api/v1/chat/completions") && req.method === "POST") return desenOku(req, res);
  // Instacart Developer Platform taklidi: "Bearer gecersiz..." 401; başka anahtar sayfa adresi döndürür, satırlar günlüğe.
  if (req.url === "/idp/v1/products/products_link" && req.method === "POST") {
    let g = "";
    req.on("data", (c) => (g += c));
    req.on("end", () => {
      const yetki = req.headers.authorization || "";
      let j = {};
      try { j = JSON.parse(g); } catch {}
      if (!/^Bearer \S{20,}/.test(yetki) || yetki.startsWith("Bearer gecersiz")) {
        log("instacart", "401");
        res.writeHead(401, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: { message: "Unauthorized", code: 1001 } }));
      }
      instacartSayac++;
      log("instacart", JSON.stringify({ title: j.title, link_type: j.link_type, satir: (j.line_items || []).map((x) => [x.name, ...(x.line_item_measurements || []).map((o) => o.quantity + " " + o.unit)].join(" ")) }));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ products_link_url: `https://customers.dev.instacart.tools/store/shopping_lists/${1000 + instacartSayac}?aff_id=sahte&affiliate_platform=idp_partner` }));
    });
    return;
  }
  res.writeHead(404); res.end();
});
// Sohbet tamamlama: kendi tarifin (fotoğraftan tarif; küçük resimde "tarif yok") ve dolap (öneri, öneriden tarif).
const DESEN = {
  desen: true, neden: "", baslik: "Annemin mercimek köftesi", alt: "Defterden okunan pratik tarif", dal: "ev", seviye: "Çırak",
  malzemeler: ["1 su bardağı kırmızı mercimek", "1 su bardağı ince bulgur", "1 kuru soğan"],
  adimlar: [
    { baslik: "Mercimeği haşla", anlatim: "Mercimeği 2,5 su bardağı suyla yumuşayana dek pişir.", kontrol: "Mercimek dağıldı mı?", hedef: "dağılmış", bekle_dk: 15 },
    { baslik: "Bulguru ekle", anlatim: "Ocağı kapat, bulguru ekle, kapağı kapatıp demlendir.", kontrol: "Bulgur suyu çekti mi?", hedef: "", bekle_dk: 20 },
    { baslik: "Soğanı kavur", anlatim: "Soğanı zeytinyağında pembeleşene dek kavur, karışıma ekle.", kontrol: "Soğanlar pembeleşti mi?", hedef: "pembe", bekle_dk: 0 },
    { baslik: "Şekil ver", anlatim: "Ilık karışımı yoğur, avucunda sıkarak şekil ver.", kontrol: "Köfteler dağılmıyor mu?", hedef: "", bekle_dk: 0 },
  ],
  belirsiz: ["Salça miktarı defterde okunmuyor"],
};
const DOLAP_ONERI = {
  oneriler: [
    { baslik: "Menemen", alt: "Domates ve biberle 15 dakikada sıcak kahvaltı", sure_dk: 15, seviye: "Çırak", kullanilan: ["yumurta", "domates", "biber"], eksik: [] },
    { baslik: "Domatesli bulgur pilavı", alt: "Tencerede tek başına doyurucu bir yan yemek", sure_dk: 30, seviye: "Çırak", kullanilan: ["domates", "biber"], eksik: ["bulgur"] },
    { baslik: "Biber dolması (zeytinyağlı)", alt: "Misafire de olur, soğuk da yenir", sure_dk: 70, seviye: "Kalfa", kullanilan: ["biber", "domates"], eksik: ["pirinç", "taze nane"] },
    { baslik: "Shakshuka", alt: "Menemenin baharatlı Kuzey Afrika kuzeni", sure_dk: 25, seviye: "Çırak", kullanilan: ["yumurta", "domates", "biber"], eksik: [] },
  ],
};
const DOLAP_TARIF = {
  baslik: "Domatesli bulgur pilavı", alt: "Tencerede tek başına doyurucu bir yan yemek", raf: "ev", seviye: "Çırak", sure_dk: 30, aktif_dk: 12,
  malzemeler: [
    { ad: "pilavlık bulgur", miktar: 1, birim: "su bardağı", not: "", yan: false },
    { ad: "domates", miktar: 2, birim: "adet", not: "rendelenmiş", yan: false },
    { ad: "sivri biber", miktar: 2, birim: "adet", not: "ince doğranmış", yan: false },
    { ad: "tereyağı", miktar: 1, birim: "yemek kaşığı", not: "", yan: false },
    { ad: "sıcak su", miktar: 1.5, birim: "su bardağı", not: "", yan: false },
    { ad: "tuz", miktar: 0, birim: "", not: "", yan: true },
  ],
  adimlar: [
    { baslik: "Biberleri sotele", anlatim: "Tereyağını orta ateşte erit, biberleri 2 dakika sotele.", kontrol: "Biberler yumuşadı mı?", hedef: "parlak yeşil", bekle_dk: 0 },
    { baslik: "Domatesi ekle", anlatim: "Rendelenmiş domatesi ekle, suyunu çekene dek pişir.", kontrol: "Sos koyulaştı mı?", hedef: "koyu sos", bekle_dk: 0 },
    { baslik: "Bulguru kavur", anlatim: "Bulguru ekle, 1 dakika karıştırarak kavur.", kontrol: "Bulgur sosla kaplandı mı?", hedef: "", bekle_dk: 0 },
    { baslik: "Pişir ve demlendir", anlatim: "Sıcak suyu ve tuzu ekle, kısık ateşte suyunu çekene dek pişir, sonra 10 dakika demlendir.", kontrol: "Su tamamen çekildi mi?", hedef: "taneli", bekle_dk: 15 },
  ],
  guvenlik: [],
};
// Keşfet'ten istenen falafel, adıyla ve malzemesiyle tekrar aranabilsin.
const FALAFEL = {
  baslik: "Falafel", alt: "Nohut köftesi", raf: "ev", seviye: "Çırak", sure_dk: 35, aktif_dk: 15,
  malzemeler: [
    { ad: "nohut", miktar: 200, birim: "g", not: "önceden ıslatılmış", yan: false },
    { ad: "soğan", miktar: 1, birim: "adet", not: "", yan: false },
    { ad: "maydanoz", miktar: 1, birim: "demet", not: "", yan: false },
    { ad: "kimyon", miktar: 1, birim: "çay kaşığı", not: "", yan: false },
    { ad: "zeytinyağı", miktar: 2, birim: "yemek kaşığı", not: "", yan: false },
  ],
  adimlar: [
    { baslik: "Harcı hazırla", anlatim: "Nohudu süz, soğan ve maydanozla rondodan geçir.", kontrol: "Harcın taneli mi?", hedef: "taneli harç", bekle_dk: 0 },
    { baslik: "Köfteleri şekillendir", anlatim: "Kimyonu ekle, harcı küçük köftelere ayır.", kontrol: "Köfteler dağılmadan duruyor mu?", hedef: "", bekle_dk: 0 },
    { baslik: "Fırında pişir", anlatim: "Köftelere yağ sür, 200 °C fırında içi pişene kadar kızart.", kontrol: "Dışı kızardı mı?", hedef: "", bekle_dk: 20 },
  ],
  guvenlik: [],
};

// Gördüğünü pişir (şema "tarif"): yazıda "TARIFYOK" geçerse tarif yok; dolabı fotoğrafla (şema "dolap_foto").
const GOR = {
  tarif_var: true, neden: "", baslik: "Fırında feta makarna", alt: "Videodaki viral tarif, 2 kişilik", raf: "viral", seviye: "Çırak", kisi: 2, sure_dk: 35, aktif_dk: 10,
  malzemeler: [
    { ad: "beyaz peynir", miktar: 200, birim: "gram", not: "blok", yan: false },
    { ad: "çeri domates", miktar: 400, birim: "gram", not: "", yan: false },
    { ad: "makarna", miktar: 250, birim: "gram", not: "kısa", yan: false },
    { ad: "sarımsak", miktar: 2, birim: "diş", not: "ezilmiş", yan: false },
    { ad: "zeytinyağı", miktar: 3, birim: "yemek kaşığı", not: "", yan: false },
    { ad: "fesleğen", miktar: 0, birim: "", not: "süs için", yan: true },
  ],
  adimlar: [
    { baslik: "Fırını ısıt", anlatim: "Fırını 200 °C'ye ısıt.", kontrol: "Fırın ısındı mı?", hedef: "200 °C", bekle_dk: 0 },
    { baslik: "Tepsiyi hazırla", anlatim: "Domatesleri tepsiye diz, peyniri ortaya koy, zeytinyağı gezdir.", kontrol: "Peynir ortada mı?", hedef: "", bekle_dk: 0 },
    { baslik: "Fırınla", anlatim: "Tepsiyi 30 dakika fırınla.", kontrol: "Domatesler patladı mı?", hedef: "yumuşak peynir", bekle_dk: 30 },
    { baslik: "Karıştır ve servis et", anlatim: "Haşlanmış makarnayı ekle, sarımsakla karıştır.", kontrol: "Sos makarnayı sardı mı?", hedef: "kremamsı", bekle_dk: 0 },
  ],
  guvenlik: ["Fırın tepsisi çok sıcak olur."], alerjen: ["süt", "gluten"], diyet: ["vejetaryen"], belirsiz: ["Makarna miktarı videoda söylenmiyor; 250 gram verdim."],
};
// Yemek fotoğrafı kipinde (yazı "Yemeğin fotoğrafı:" ile başlar) fotoğraftaki menemene uyan tarif.
const GOR_YEMEK = {
  ...GOR, baslik: "Menemen", alt: "Fotoğraftaki yemekten, 2 kişilik", raf: "ev", seviye: "Çırak", sure_dk: 20, aktif_dk: 15,
  malzemeler: [
    { ad: "yumurta", miktar: 4, birim: "adet", not: "", yan: false },
    { ad: "domates", miktar: 3, birim: "adet", not: "rendelenmiş", yan: false },
    { ad: "sivri biber", miktar: 2, birim: "adet", not: "doğranmış", yan: false },
    { ad: "tereyağı", miktar: 1, birim: "yemek kaşığı", not: "", yan: false },
    { ad: "pul biber", miktar: 0, birim: "", not: "isteğe göre", yan: true },
  ],
  adimlar: [
    { baslik: "Biberleri sotele", anlatim: "Tereyağında biberleri yumuşayana dek çevir.", kontrol: "Biberler yumuşadı mı?", hedef: "yumuşak biber", bekle_dk: 0 },
    { baslik: "Domatesi pişir", anlatim: "Domatesi ekle, suyunu çekene dek pişir.", kontrol: "Sos koyulaştı mı?", hedef: "koyu sos", bekle_dk: 0 },
    { baslik: "Yumurtaları kır", anlatim: "Yumurtaları kır, kısık ateşte hafifçe karıştır.", kontrol: "Yumurta sulu mu?", hedef: "akışkan", bekle_dk: 0 },
  ],
  guvenlik: ["Tava sapı sıcak olur."], alerjen: ["yumurta", "süt"], diyet: ["vejetaryen"], belirsiz: ["Fotoğrafta soğan görünmüyor; soğansız yazdım."],
};
const DOLAP_FOTO = { malzemeler: [{ ad: "yumurta", emin: true }, { ad: "domates", emin: true }, { ad: "kaşar peyniri", emin: true }, { ad: "yoğurt", emin: true }, { ad: "maydanoz", emin: false }], neden: "" };

function desenOku(req, res) {
  let govde = "";
  req.on("data", (c) => (govde += c));
  req.on("end", () => {
    let x = {};
    try { x = JSON.parse(govde); } catch {}
    const parcalar = (x.messages || [])[1]?.content;
    const resimler = (Array.isArray(parcalar) ? parcalar : []).filter((c) => c.type === "image_url").map((c) => c.image_url.url.length);
    log("desen", "model=" + x.model, "sema=" + (x.response_format?.json_schema?.name || "yok"), "resim=" + resimler.map((n) => Math.round(n * 0.75 / 1024) + "KB").join(","));
    const sema = x.response_format?.json_schema?.name;
    const yok = !resimler.length || Math.max(...resimler) < 30000;
    const yazi = (Array.isArray(parcalar) ? parcalar : [{ text: String(parcalar || "") }]).map((c) => c.text || "").join(" ");
    if (sema === "tarif") log("gor", "model=" + x.model, "video=" + (Array.isArray(parcalar) ? parcalar.some((c) => c.type === "video_url") : false), "resim=" + resimler.length, JSON.stringify(yazi.slice(0, 120)));
    if (sema === "dolap_foto") log("dolap-foto", "resim=" + resimler.length);
    const yemekTarifi = /"baslik"\s*:\s*"falafel"/i.test(yazi) ? FALAFEL : DOLAP_TARIF;
    const icerik = sema === "tarif" ? (/TARIFYOK/.test(yazi) || (resimler.length && Math.max(...resimler) < 30000) ? { ...GOR, tarif_var: false, neden: "Burada bir tarif bulamadım.", adimlar: [], malzemeler: [], belirsiz: [] } : /^\s*Yemeğin fotoğrafı:/.test(yazi) ? GOR_YEMEK : GOR) : sema === "dolap_foto" ? (resimler.length && Math.max(...resimler) < 30000 ? { malzemeler: [], neden: "Fotoğrafta yiyecek göremedim." } : DOLAP_FOTO) : sema === "dolap_oneri" ? DOLAP_ONERI : sema === "dolap_tarif" ? yemekTarifi : yok ? { ...DESEN, desen: false, neden: "Fotoğrafta bir tarif göremedim.", adimlar: [], malzemeler: [], belirsiz: [] } : DESEN;
    if (sema?.startsWith("dolap")) log("dolap-istek", (x.messages || [])[1]?.content || "");
    setTimeout(() => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ id: "gen-1", model: x.model, choices: [{ message: { role: "assistant", content: JSON.stringify(icerik) } }], usage: { prompt_tokens: 2400, completion_tokens: 900, cost: 0.0213 } }));
    }, 1200);
  });
}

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
  let sor = false, sorSay = 0;
  let sozBas = 0, sonSes = 0, kes = false; // dinle kipi: gelen konuşma
  let konusmaSay = 1, ayarli = false, yanitta = false, sesParca = 0, kare = 0, konusma = false, sessizSay = 0, sonCevap = 0, tur = 0, aracSira = 0, maliyet = 0;
  const no = ++baglantiNo;
  const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  async function yanit(neden, araclar = []) {
    if (yanitta) return;
    yanitta = true; kes = false; tur++;
    const rid = "resp_" + tur;
    log("yanit", neden, "araclar=" + araclar.map((a) => a.ad).join(","));
    gonder({ type: "response.created", response: { id: rid } });
    if (dinle) await new Promise((c) => setTimeout(c, 800)); // gerçek model de söze 0,5-2 sn'de başlar
    const kesildi = () => {
      log("kesildi", neden);
      gonder({ type: "input_audio_buffer.speech_started" });
      gonder({ type: "response.done", response: { id: rid, status: "cancelled" } });
      yanitta = false; sonCevap = Date.now();
    };
    if (dinle && kes) return kesildi();
    const oku = okunan && okuma(okunan);
    okunan = "";
    const ses = oku ? oku.ses : tonPcm(1600, 200 + 40 * (tur % 5));
    const kelimeler = CUMLELER[tur % CUMLELER.length].match(/\S+\s*/g);
    const parca = Math.ceil(ses.length / 4800);
    for (let i = 0, j = 0; i < ses.length; i += 4800, j++) {
      if (dinle && kes) return kesildi();
      gonder({ type: "response.output_audio.delta", response_id: rid, delta: ses.subarray(i, i + 4800).toString("base64") });
      const bas = Math.floor((j * kelimeler.length) / parca), son = Math.floor(((j + 1) * kelimeler.length) / parca);
      const yazi = oku ? oku.yazi(j * 100) : kelimeler.slice(bas, son).join("");
      if (yazi) gonder({ type: "response.output_audio_transcript.delta", response_id: rid, delta: yazi });
      await new Promise((c) => setTimeout(c, 60));
    }
    for (const a of araclar) {
      const cid = "call_" + (++aracSira);
      gonder({ type: "response.output_item.added", item: { type: "function_call", name: a.ad, call_id: cid } });
      gonder({ type: "response.function_call_arguments.done", name: a.ad, call_id: cid, arguments: JSON.stringify(a.arg) });
    }
    gonder({ type: "response.done", response: { id: rid, status: "completed", usage: { total_tokens: 900, input_tokens: 800, output_tokens: 100, input_token_details: { audio_tokens: 300, image_tokens: 266, text_tokens: 234, cached_tokens: 0 }, output_token_details: { audio_tokens: 100 } } } });
    // OpenRouter gibi: bağlantı başına birikimli maliyet (her yanıt 0,003 $).
    maliyet = +(maliyet + 0.003).toFixed(4);
    gonder({ type: "openrouter.session.cost", cost: maliyet });
    yanitta = false; sonCevap = Date.now();
  }
  ws.on("message", (veri) => {
    let x; try { x = JSON.parse(veri.toString()); } catch { return; }
    if (x.type === "session.update") {
      if (ayarli) return gonder({ type: "error", error: { code: "session_already_configured", message: "already" } });
      ayarli = true;
      { const t = x.session.instructions || ""; const m = t.match(/Tarif: [^\n]*/); const n = t.match(/Şu an: [^\n]*/); if (m) log("tarif", m[0], "|", (n ? n[0] : "").slice(0, 80)); if (/tarif fotoğrafından okundu/.test(t)) log("desen-notu"); if (/dolabındaki malzemelere göre sen hazırladın/.test(t)) log("dolap-notu"); if (/Kullanıcının mutfak profili/.test(t)) log("profil-notu", JSON.stringify((t.match(/Kullanıcının mutfak profili:\n((?:- [^\n]*\n?)+)/) || [])[1] || "")); if (/Kullanıcıyı önceki pişirmelerinden tanıyorsun/.test(t)) log("hafiza-notu", JSON.stringify(((t.match(/tanıyorsun[^\n]*\n([\s\S]*?)\nBunları yerinde/) || [])[1] || "").replace(/\n/g, " | ").slice(0, 220))); if (/hatirla aracıyla/.test(t)) log("hatirla-kurali"); if (/pişirmeye ara verdi ve şimdi geri döndü/.test(t)) log("donus-notu", JSON.stringify((t.match(/Kullanıcı ([^\n]*?) pişirmeye ara verdi/) || [])[1] || "")); if (/Şimdiye kadar olanlar/.test(t) && !/Bağlantı arka planda yenilendi/.test(t)) { const oz = (t.match(/Şimdiye kadar olanlar[^\n]*\n([\s\S]*?)\n(?:Kullanıcı|Bu oturum)/) || [])[1] || ""; log("ozet-notu", "baglanti=" + no, "ozet=" + oz.split("\n").length + "satir", JSON.stringify(oz.split("\n").slice(-2).join(" | ").slice(0, 160))); } if (/Bağlantı arka planda yenilendi/.test(t)) { const oz = (t.match(/Şimdiye kadar olanlar[^\n]*\n([\s\S]*?)\nBağlantı arka planda/) || [])[1] || ""; log("yenileme-notu", "baglanti=" + no, "ozet=" + oz.split("\n").length + "satir/" + oz.length + "kr", JSON.stringify(oz.split("\n").slice(-2).join(" | ").slice(0, 160))); } }
      { const t = x.session.instructions || ""; if (/birlikte karar veriyorsunuz/.test(t)) { sor = true; log("sor-notu", "katalog=" + ((t.match(/Katalog \(kimlik[^\n]*\n([\s\S]*?)\n\n/) || [])[1] || "").split("\n").filter(Boolean).length, "dolap=" + JSON.stringify((t.match(/Dolap listesi \(uygulamaya kendisi yazdı\): ([^\n]*?)\. Bunlarla/) || [])[1] || ""), "saat=" + ((t.match(/yerel saati (\d+)\.00/) || [])[1] || "-"), "profil=" + /Kullanıcının mutfak profili/.test(t)); } }
      { const t = x.session.instructions || ""; if (/SOFRA oturumu/.test(t)) log("sofra-notu", "yemek=" + ((t.match(/kullanıcı (\d) yemeği/) || [])[1] || "-"), "servis=" + ((t.match(/Servis saati (\d\d\.\d\d)/) || [])[1] || "-"), "kisi=" + ((t.match(/ (\d{1,2}) kişilik; miktarlar/) || [])[1] || "-"), "plan=" + ((t.match(/Plan \(uygulama[^\n]*\n([\s\S]*?)\n\n/) || [])[1] || "").split("\n").filter(Boolean).length, JSON.stringify(((t.match(/Şu an: ([^\n]*)/) || [])[1] || "").slice(0, 90))); }
      { const t = x.session.instructions || ""; if (/ŞEF OKULU dersi/.test(t)) log("okul-notu", JSON.stringify((t.match(/ŞEF OKULU dersi \(([^)]*)\)/) || [])[1] || "")); }
      { const t = x.session.instructions || ""; if (/ACİL ŞEF oturumu/.test(t)) log("acil-notu", JSON.stringify((t.match(/Seçtiği sorun: ([^\n]*)/) || [])[1] || ""), "bilgi=" + /Bilgi: /.test(t)); }
      log("session.update", "araclar=" + (x.session.tools || []).map((t) => t.name).join(","), "talimat=" + (x.session.instructions || "").length + "kr", "giris=" + JSON.stringify(x.session.audio && x.session.audio.input && x.session.audio.input.format));
      return setTimeout(() => gonder({ type: "session.updated", session: { id: "sess_1" } }), 150);
    }
    if (!ayarli) return gonder({ type: "error", error: { code: "session_not_configured", message: "first event must be session.update" } });
    switch (x.type) {
      case "response.create":
        log("response.create", JSON.stringify(x.response && x.response.instructions || "").slice(0, 90));
        if (/Bugünkü dersin/.test((x.response && x.response.instructions) || "")) log("okul-ilk");
        yanit("istek");
        break;
      case "input_video_buffer.append":
        kare++; if (kare % 5 === 1) log("kare", kare, Math.round(x.video.length * 0.75 / 1024) + "KB");
        break;
      case "conversation.item.create":
        if (x.item.type === "function_call_output") log("arac_cikti", x.item.call_id, x.item.output.slice(0, 100));
        else log("oge", x.item.type, (x.item.content || []).map((c) => c.type + (c.image_url ? ":" + Math.round(c.image_url.length * 0.75 / 1024) + "KB" : c.text ? ":" + JSON.stringify(c.text.slice(0, 70)) : "")).join(","));
        break;
      case "input_audio_buffer.append": {
        sesParca++;
        const b = Buffer.from(x.audio, "base64");
        let t = 0; for (let i = 0; i < b.length; i += 2) { const v = b.readInt16LE(i); t += v * v; }
        const rms = Math.sqrt(t / (b.length / 2));
        if (sesParca % 50 === 1) log("ses parca", sesParca, b.length + "B", "rms=" + Math.round(rms));
        if (dinle) {
          const s = Date.now();
          if (rms > 100) { // 0,003: gerçek model kısık televizyonu da duyar
            if (s - sonSes > 700) sozBas = s;
            sonSes = s;
            if (yanitta && s - sozBas > 200) kes = true;
          } else if (sozBas && s - sonSes > 700) {
            const sn = (sonSes - sozBas) / 1000;
            sozBas = 0;
            if (sn > 0.4) { log("soz bitti", "baglanti=" + no, "sn=" + sn.toFixed(1)); yanit("konusma"); }
          }
          break;
        }
        if (rms > 250 && !konusma && Date.now() - sonCevap > 5000 && !yanitta) {
          konusma = true; gonder({ type: "input_audio_buffer.speech_started" }); log("konusma basladi");
          setTimeout(() => {
          konusma = false;
          gonder({ type: "input_audio_buffer.speech_stopped" });
          const sira = konusmaSay++ % 3;
          if (sor) { const n = sorSay++; yanit("konusma", n === 0 ? [{ ad: "tarifleri_goster", arg: { idler: ["menemen", "mercimek-corbasi", "olmayan-tarif", "sutlac"] } }] : sorSonu === "yeni" ? [{ ad: "yeni_tarif", arg: { baslik: "Fırında somon", aciklama: "Limonlu, fırın sebzeli somon" } }] : [{ ad: "tarifi_ac", arg: { id: "menemen" } }]); }
          else if (gosterIste) { gosterIste = false; yanit("konusma", [{ ad: "gosterimi_ac", arg: {} }]); }
          else if (hatirlaNotu) { const n = hatirlaNotu; hatirlaNotu = null; yanit("konusma", [{ ad: "hatirla", arg: { not: n } }]); }
          else yanit("konusma", sira === 0 ? [{ ad: "ekrana_yaz", arg: { metin: "Orta ateş · 2-3 dk" } }, { ad: "adimi_tamamla", arg: { not: "biberler yumuşadı" } }] : sira === 1 ? [{ ad: "yakin_cekim_iste", arg: { neden: "kıvama yakından bakacağım" } }] : [{ ad: "zamanlayici_kur", arg: { dakika: 20, etiket: "Çorba kısık ateşte", bekle: beklemeAcik } }]);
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
