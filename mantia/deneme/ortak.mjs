// Yerel denemelerin ortak araçları: istekler, ayarlar, yerel veritabanı, sahte modelin günlüğü ve uygulama gibi davranan
// canlı okuma istemcisi. Kullananlar: sunucu.mjs, yorumlar.mjs. Önce: mantia/deneme/baslat.sh.
import { execFile, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const D = process.env.MANTIA_DENEME || "/tmp/mantia-deneme";
export const SUNUCU = "http://127.0.0.1:8787";
export const MODEL = "http://127.0.0.1:8790";
export const KOD = process.env.YONETIM_KODU || "yerel-test-kodu-1234";
export const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
/** Bu çalıştırmanın cihaz kimliklerine eklenen iz. */
export const kok = Date.now().toString(36);

let gecen = 0;
const kalan = [];
export function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, kosul ? "" : ayrinti);
}
export function ozet() {
  console.log(`\nÖZET: ${gecen} / ${gecen + kalan.length} geçti`);
  if (kalan.length) {
    console.log("Kalanlar:\n- " + kalan.join("\n- "));
  }
  // Açık kalan okuma bağlantıları süreci bekletmesin.
  process.exit(kalan.length ? 1 : 0);
}

export const al = async (yol) => {
  const r = await fetch(SUNUCU + yol);
  return { http: r.status, j: await r.json().catch(() => null), h: r.headers };
};
export const gonder = async (yol, govde) => {
  const r = await fetch(SUNUCU + yol, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
  return { http: r.status, j: await r.json().catch(() => null) };
};
export async function ayarla(ayar) {
  const r = await fetch(`${SUNUCU}/yonetim/ayar?kod=${encodeURIComponent(KOD)}`, { method: "POST", body: new URLSearchParams(ayar), redirect: "manual" });
  if (r.status >= 400) throw new Error("ayar kaydedilemedi: " + r.status);
}
const D1_KOMUT = (sql) => ["npx", ["wrangler", "d1", "execute", "mantia-db", "--local", "--json", "--command", sql]];
export const d1 = (sql) =>
  JSON.parse(execFileSync(...D1_KOMUT(sql), { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
/** Okumalar sürerken kullanılır: d1 birkaç saniye süreci durdurur, o sırada mikrofon sesi kesilir ve sunucu rehberin sözünü bitmiş sayar. */
export const d1Bekle = (sql) =>
  new Promise((coz, at) => execFile(...D1_KOMUT(sql), { cwd: `${D}/sunucu`, encoding: "utf8" }, (hata, cikti) => (hata ? at(hata) : coz(JSON.parse(cikti)[0].results))));
export const modelGunlugu = async () => (await (await fetch(MODEL + "/gunluk")).text()).split("\n");

// 100 ms'lik PCM16 16 kHz: yüksek ton (konuşma) ya da sessizlik.
const tonPcm = (gurultu) => {
  const b = Buffer.alloc(3200);
  for (let i = 0; i < 1600; i++) b.writeInt16LE(gurultu ? Math.round(8000 * Math.sin((2 * Math.PI * 440 * i) / 16000)) : 0, i * 2);
  return b.toString("base64");
};
const SES = tonPcm(true), SESSIZ = tonPcm(false);
export const KARE = readFileSync(`${D}/fincan.jpg`).toString("base64");
export const bugun = new Date().toISOString().slice(0, 10);
export const HARITA = "Natal chart of Ava: Sun 28°10' Leo in house 12; Moon 3°02' Pisces in house 7; Ascendant 14°40' Virgo; Venus 12° Cancer; Mars 2° Gemini. Life Path 7. Chinese year: Wood Dog.";
export const HARITA2 = "Natal chart of Sam: Sun 12°05' Pisces in house 5; Moon 20°44' Scorpio in house 1; Ascendant 9°12' Scorpio; Venus 2° Aries; Mars 18° Capricorn. Life Path 3. Chinese year: Water Monkey.";

/** Canlı okuma istemcisi (uygulama gibi): kare her 1 sn, mikrofon 100 ms'de bir; "konus()" 1,5 sn yüksek ses ya da verilen
 *  kaydı (16 kHz PCM16) gönderir.
 *  foto verilirse yakın çekim istekleri uygulamadaki gibi kendiliğinden yanıtlanır (işlevse kaçıncı çekim olduğunu alır). */
export async function canli(parametre, { foto = "", fotoMs = 600 } = {}) {
  const q = new URLSearchParams({ platform: "deneme", surum: "1.0.0", dil: "en", ...parametre });
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${q}`);
  // soz: rehberin yanıtları sırayla { bas, son, metin }; yorum: anlatılan yorumun olayları (mantia.yorum).
  const c = { ws, olaylar: [], arac: [], yorum: [], soz: [], durdu: null, hazir: null, kapandi: false, yanit: 0, altyazi: "" };
  const yolla = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
  c.yolla = yolla;
  let cekim = 0;
  c.cek = (ek = {}) => yolla({ type: "yakin", d: (typeof foto === "function" ? foto(cekim++) : foto) || KARE, ...ek });
  ws.onmessage = (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    c.olaylar.push(x.type);
    if (x.type === "mantia.hazir") c.hazir = x;
    if (x.type === "mantia.arac") {
      c.arac.push({ ...x, t: Date.now() });
      if (foto && x.ad === "yakin") setTimeout(c.cek, fotoMs);
    }
    if (x.type === "mantia.yorum") c.yorum.push({ ...x, t: Date.now() });
    if (x.type === "mantia.durdu") c.durdu = x;
    if (x.type === "mantia.altyazi") {
      c.altyazi += x.d;
      if (c.soz.length) c.soz.at(-1).metin += x.d;
    }
    if (x.type === "response.created") c.soz.push({ bas: Date.now(), son: 0, metin: "" });
    if (x.type === "response.done") {
      c.yanit++;
      if (c.soz.length) c.soz.at(-1).son = Date.now();
    }
  };
  ws.onclose = () => (c.kapandi = true);
  await new Promise((coz) => { ws.onopen = coz; ws.onerror = coz; });
  let soz = []; // söylenecek 100 ms'lik parçalar
  c.zaman = setInterval(() => yolla({ type: "ses", d: soz.shift() || SESSIZ }), 100);
  c.kareZ = setInterval(() => yolla({ type: "kare", d: KARE }), 1000);
  c.konus = (x = 15) => (soz = typeof x === "number" ? Array(x).fill(SES) : Array.from({ length: Math.ceil(x.length / 3200) }, (_, i) => x.toString("base64", i * 3200, (i + 1) * 3200)));
  /** Koşul sağlanınca değerini, süre dolunca ya da okuma durunca null döner. */
  c.bekleBir = async (bul, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { const a = bul(); if (a) return a; if (c.durdu) return null; await bekle(100); } return null; };
  c.bekleHazir = async (ms = 8000) => { const t = Date.now(); while (!c.hazir && !c.durdu && Date.now() - t < ms) await bekle(100); return c.hazir; };
  c.bekleArac = (ad, ms = 12000) => c.bekleBir(() => c.arac.find((x) => x.ad === ad), ms);
  c.bekleYanit = async (n, ms = 10000) => { const t = Date.now(); while (c.yanit < n && Date.now() - t < ms && !c.durdu) await bekle(100); return c.yanit >= n; };
  /** Anlatılan bölümler, sırayla. */
  c.bolumler = () => c.yorum.filter((x) => x.an === "bolum");
  c.kapat = async () => {
    yolla({ type: "bitir" });
    const t = Date.now();
    while (!c.kapandi && Date.now() - t < 6000) await bekle(100);
    clearInterval(c.zaman);
    clearInterval(c.kareZ);
    try { ws.close(); } catch {}
  };
  return c;
}
