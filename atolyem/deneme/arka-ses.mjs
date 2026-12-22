// Arkada televizyon varken canlı hoca, yerel düzende: sunucunun mikrofon kapısı (0.13.12) ve gürültüde seyrek kare.
// Sahte model Gemini gibi dinler (/dinle/1): birini konuşurken duydukça söze başlamaz, konuşma susunca yanıtlar.
// Kapı kapalıyken aynı dersin bozulduğu da denenir; yoksa deneme bir şey kanıtlamaz.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/arka-ses.mjs (~1 dakika)
import { execFileSync } from "node:child_process";

process.env.SUNUCU = "ws://127.0.0.1:8787";
const { ders, oku } = await import("./gurultu.mjs");
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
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
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--json", "--command", komut], { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results;
};

const ORTAK = { soru: [9] };
await fetch(`${MODEL}/dinle/1`);
sql("DELETE FROM ip_gun");
try {
  const [sessiz, tv, kulak] = await Promise.all([ders("sessiz", ORTAK), ders("televizyon", { ...ORTAK, tv: 0.05 }), ders("kulaklık", { ...ORTAK, tv: 0.05, kulaklik: true })]);
  for (const r of [sessiz, tv, kulak]) {
    const o = oku(r);
    not(`${r.ad}: hoca selam verir`, o.selam !== null && o.selam < 4, `${o.selam} sn`);
    not(`${r.ad}: soru yanıtlanır`, o.yanitlar[0] !== null && o.yanitlar[0] < 3.5, `${o.yanitlar[0]} sn sonra`);
    not(`${r.ad}: "İşime bak" yanıtlanır`, o.bak !== null && o.bak < 3.5, `${o.bak} sn sonra`);
    not(`${r.ad}: hocanın sözü kesilmez`, o.kesik === 0, o.kesik);
  }
  const satir = sql("SELECT kare FROM oturum WHERE platform = 'oztest' ORDER BY basla DESC LIMIT 3");
  const kareler = satir.map((x) => x.kare);
  not("gürültüde kare sessiz odadakinden sık gitmez", kareler.length === 3 && Math.max(...kareler) <= sessiz.sayac.kare + 1, `modele giden ${kareler.join(", ")}; telefonun yolladığı ${sessiz.sayac.kare}, televizyonda ${tv.sayac.kare}`);

  await ayar({ ses_tut_ms: "0", ses_kat: "0" });
  const kapali = oku(await ders("kapı kapalı", { ...ORTAK, tv: 0.05 }));
  not("kapı kapalıyken hoca susuyor (deneme kusuru görüyor)", kapali.selam === null && kapali.yanitlar[0] === null && kapali.bak === null, JSON.stringify(kapali));
} finally {
  await ayar({ ses_tut_ms: "4000", ses_kat: "2.5" });
  await fetch(`${MODEL}/dinle/0`);
}
console.log(`\n${sonuc.filter(Boolean).length} geçti, ${sonuc.filter((x) => !x).length} kaldı`);
process.exitCode = sonuc.every(Boolean) ? 0 : 1;
