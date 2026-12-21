// Arka planda model bağlantısı yenilemesi (yenile_sn): uygulama gibi davranan bir istemciyle yerel deneme.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/yenileme.mjs [süre_sn=75] [yenile_sn=20]
// İstemci 12 sn'de bir 1,5 sn yüksek sesle "konuşur", 2 sn'de bir kare gönderir. Beklenen: oturum kopmadan
// (sofrato.durdu yok) model bağlantısı en az iki kez yenilenir; yeni bağlantı özetle ve selamlamadan açılır;
// yenilemeden sonra da yanıtlar gelir; oturumun maliyeti bağlantıların birikimli maliyetlerinin toplamıdır.
import { execFileSync } from "node:child_process";

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const SUNUCU = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = process.env.YONETIM_KODU || "yerel-test-kodu-1234";
const SURE = Number(process.argv[2] || 75);
const YENILE = Number(process.argv[3] || 20);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

let gecen = 0;
const kalan = [];
function kontrol(ad, kosul, ayrinti = "") {
  if (kosul) gecen++;
  else kalan.push(ad + (ayrinti ? ` (${ayrinti})` : ""));
  console.log(kosul ? "  ✓" : "  ✗", ad, ayrinti);
}
async function ayarla(ayar) {
  const r = await fetch(`${SUNUCU}/yonetim/ayar?kod=${encodeURIComponent(KOD)}`, { method: "POST", body: new URLSearchParams(ayar), redirect: "manual" });
  if (r.status >= 400) throw new Error("ayar kaydedilemedi: " + r.status);
}
const d1 = (sql) =>
  JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--json", "--command", sql], { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;

await ayarla({ yenile_sn: String(YENILE) });
const gunlukOnce = (await (await fetch(MODEL + "/gunluk")).text()).split("\n").length;

// 100 ms'lik PCM16 16 kHz: yüksek ton (konuşma) ya da sessizlik.
const ornek = 1600;
const tonPcm = (gurultu) => {
  const b = Buffer.alloc(ornek * 2);
  for (let i = 0; i < ornek; i++) b.writeInt16LE(gurultu ? Math.round(8000 * Math.sin((2 * Math.PI * 440 * i) / 16000)) : 0, i * 2);
  return b.toString("base64");
};
const SES = tonPcm(true), SESSIZ = tonPcm(false);
const KARE = Buffer.alloc(6000, 7).toString("base64");

const cihaz = "yenileme-deneme-" + Date.now().toString(36);
const q = new URLSearchParams({ cihaz, tarif: "mercimek-corbasi", adim: "1", devam: "0", platform: "deneme", zaman: "Mercimek haşlanıyor|900" });
const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${q}`);
const olay = {};
let durdu = null, hazirT = 0, sonYanitT = 0;
const yanitZamanlari = [];
ws.onmessage = (e) => {
  let x;
  try { x = JSON.parse(e.data); } catch { return; }
  olay[x.type] = (olay[x.type] || 0) + 1;
  if (x.type === "sofrato.hazir") hazirT = Date.now();
  if (x.type === "response.done") yanitZamanlari.push((sonYanitT = Date.now()));
  if (x.type === "sofrato.durdu") durdu = x;
};
await new Promise((c, h) => { ws.onopen = c; ws.onerror = h; });
while (!hazirT && !durdu) await bekle(100);
kontrol("oturum açıldı", !!hazirT, durdu ? JSON.stringify(durdu) : "");
const t0 = Date.now();
let kareZ = 0;
while (Date.now() - t0 < SURE * 1000 && !durdu) {
  const t = (Date.now() - t0) % 12000;
  ws.send(JSON.stringify({ type: "ses", d: t > 2000 && t < 3500 ? SES : SESSIZ }));
  if (Date.now() - kareZ > 2000) {
    kareZ = Date.now();
    ws.send(JSON.stringify({ type: "kare", d: KARE }));
  }
  await bekle(100);
}
// Son yenilemeden sonra en az bir yanıt gelene dek (en çok 15 sn) konuşmayı sürdür.
const saat = (satir) => {
  const [h, m, sn] = satir.slice(0, 12).split(":");
  const g = new Date();
  g.setUTCHours(+h, +m, +sn, 0);
  return g.getTime();
};
const sonNot = (await (await fetch(MODEL + "/gunluk")).text()).split("\n").slice(gunlukOnce - 1).filter((l) => l.includes("yenileme-notu")).at(-1);
const sonYenileme = sonNot ? saat(sonNot) : 0;
const t1 = Date.now();
while (!durdu && Date.now() - t1 < 15000 && !yanitZamanlari.some((t) => t > sonYenileme + 1000)) {
  const t = (Date.now() - t1) % 12000;
  ws.send(JSON.stringify({ type: "ses", d: t < 1500 ? SES : SESSIZ }));
  await bekle(100);
}
kontrol("oturum kopmadı (sofrato.durdu gelmedi)", !durdu, durdu ? JSON.stringify(durdu) : "");
ws.send(JSON.stringify({ type: "bitir" }));
for (let i = 0; i < 30 && !durdu; i++) await bekle(100);
await bekle(1500);

const gunluk = (await (await fetch(MODEL + "/gunluk")).text()).split("\n").slice(gunlukOnce - 1);
const ayarSay = gunluk.filter((l) => l.includes(" session.update ")).length;
const notlar = gunluk.filter((l) => l.includes("yenileme-notu"));
const yenilendi = gunluk.filter((l) => / kapandi baglanti=\d+ 1000 yenilendi/.test(l)).length;
const selam = gunluk.filter((l) => l.includes("response.create") && l.includes("selamla")).length;
console.log("  model bağlantıları:", ayarSay, "| yenileme notları:", notlar.length, "| yanıtlar:", olay["response.done"] || 0);
notlar.forEach((n) => console.log("   ", n.slice(13, 260)));
const bekleneYenileme = Math.floor((SURE - 5) / (YENILE + 12));
kontrol(`en az ${bekleneYenileme} yenileme`, notlar.length >= bekleneYenileme && ayarSay === notlar.length + 1, `${notlar.length} not, ${ayarSay} bağlantı`);
kontrol("yenilenen bağlantıya özet gitti", notlar.length > 0 && notlar.every((n) => /ozet=[1-9]\d*satir/.test(n)));
kontrol("eski bağlantılar 'yenilendi' ile kapandı", yenilendi === notlar.length, `${yenilendi}`);
kontrol("yalnız ilk bağlantıda selamlama istendi", selam === 1, `${selam}`);
kontrol("son yenilemeden sonra da yanıt geldi", yanitZamanlari.some((t) => t > sonYenileme + 1000), `son yanıt ${new Date(sonYanitT).toISOString().slice(11, 19)}`);

const satir = d1(`SELECT kullanim, kapanis, tur FROM oturum WHERE cihaz = '${cihaz}' ORDER BY basla DESC LIMIT 1`)[0] || {};
const k = JSON.parse(satir.kullanim || "{}");
console.log("  oturum kaydı:", satir.kapanis, "tur", satir.tur, "yenileme", k.yenileme, "maliyet_son", k.maliyet_son);
kontrol("oturum kaydında yenileme sayısı", k.yenileme === notlar.length, `${k.yenileme}`);
const beklenenMaliyet = +(0.003 * (olay["response.done"] || 0)).toFixed(4);
kontrol("maliyet bağlantıların toplamı", Math.abs((k.maliyet_son || 0) - beklenenMaliyet) < 0.0005, `${k.maliyet_son} / beklenen ${beklenenMaliyet}`);
const kayit = d1(`SELECT COUNT(*) n FROM kayit WHERE tur = 'yenileme' AND instr(veri, (SELECT id FROM oturum WHERE cihaz = '${cihaz}' LIMIT 1)) > 0`)[0];
kontrol("yenileme kayıtları", kayit && kayit.n === notlar.length, JSON.stringify(kayit));

await ayarla({ yenile_sn: "300" });
console.log(`\n${gecen}/${gecen + kalan.length} kontrol geçti`);
if (kalan.length) console.log("Kalan:\n- " + kalan.join("\n- "));
process.exit(kalan.length ? 1 : 0);
