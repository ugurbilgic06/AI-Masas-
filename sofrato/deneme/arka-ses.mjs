// Arkada televizyon varken canlı şef, yerel düzende: sunucunun mikrofon kapısı ve gürültüde seyrek kare.
// Sahte model Gemini gibi dinler (/ayar?dinle=1): birini konuşurken duydukça söze başlamaz, konuşma susunca yanıtlar.
// Kapı kapalıyken aynı dersin bozulduğu da denenir; yoksa deneme bir şey kanıtlamaz.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/arka-ses.mjs (~1 dakika)
import { execFileSync } from "node:child_process";

process.env.SUNUCU = "ws://127.0.0.1:8787";
const { ders, oku } = await import("./gurultu.mjs");
const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const S = "http://127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek !== "" ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const sql = (komut) => {
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--json", "--command", komut], { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results;
};

const ORTAK = { soru: [9] };
const ACIK = { ses_tut_ms: "4000", ses_kat: "1.5" }; // sunucunun varsayılanı; önceki denemeden kalan ayar sonucu bozmasın
await ayar(ACIK);
await fetch(`${MODEL}/ayar?dinle=1`);
sql("DELETE FROM ip_gun");
try {
  const dersler = await Promise.all([
    ders("sessiz", ORTAK),
    ders("televizyon", { ...ORTAK, tv: 0.05 }),
    ders("kısık televizyon", { ...ORTAK, tv: 0.01 }),
    ders("kulaklık", { ...ORTAK, tv: 0.05, kulaklik: true }),
  ]);
  for (const r of dersler) {
    const o = oku(r);
    not(`${r.ad}: şef selam verir`, o.selam !== null && o.selam < 4, `${o.selam} sn`);
    not(`${r.ad}: soru yanıtlanır`, o.yanitlar[0] !== null && o.yanitlar[0] < 3.5, `${o.yanitlar[0]} sn sonra`);
    not(`${r.ad}: "Tencereme bak" yanıtlanır`, o.bak !== null && o.bak < 3.5, `${o.bak} sn sonra`);
    not(`${r.ad}: şefin sözü kesilmez`, o.kesik === 0, o.kesik);
  }
  const kareler = sql("SELECT kare FROM oturum WHERE platform = 'oztest' ORDER BY basla DESC LIMIT 4").map((x) => x.kare);
  const [sessiz, tv] = dersler.map((r) => r.sayac.kare);
  not("gürültüde kare sessiz mutfaktakinden sık gitmez", kareler.length === 4 && Math.max(...kareler) <= sessiz + 1, `modele giden ${kareler.join(", ")}; telefonun yolladığı ${sessiz}, televizyonda ${tv}`);

  await ayar({ ses_tut_ms: "0", ses_kat: "0" });
  for (const [ad, tv] of [["televizyon", 0.05], ["kısık televizyon", 0.01]]) {
    const o = oku(await ders("kapı kapalı", { ...ORTAK, tv }));
    not(`kapı kapalıyken ${ad} şefi susturuyor (deneme kusuru görüyor)`, o.selam === null && o.yanitlar[0] === null && o.bak === null, JSON.stringify(o));
  }
} finally {
  await ayar(ACIK);
  await fetch(`${MODEL}/ayar?dinle=0`);
}
console.log(`\n${sonuc.filter(Boolean).length} geçti, ${sonuc.filter((x) => !x).length} kaldı`);
process.exitCode = sonuc.every(Boolean) ? 0 : 1;
