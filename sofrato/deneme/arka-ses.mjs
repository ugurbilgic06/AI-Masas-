// Arkada televizyon varken canlı şef, yerel düzende: sunucunun mikrofon kapısı (0.16.6) ve gürültüde seyrek kare.
// Sahte model Gemini gibi dinler (/ayar?dinle=1): birini konuşurken duydukça söze başlamaz, konuşma susunca yanıtlar.
// Kapı kapalıyken aynı dersin bozulduğu da denenir; yoksa deneme bir şey kanıtlamaz.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/arka-ses.mjs (~1 dakika)
import { execFileSync } from "node:child_process";

process.env.SUNUCU = "ws://127.0.0.1:8787";
const { ders } = await import("./gurultu.mjs");
const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const S = "http://127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(ok);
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
/** Çizelgeden: selamın ve sorudan sonraki yanıtın ses anları, kesilen yanıt sayısı. */
const oku = (r) => {
  const olay = r.cizelge.map((c) => ({ t: parseFloat(c), ad: c.slice(c.indexOf(" ") + 1) }));
  const soru = r.soruSonu[0] / 1000;
  return {
    selam: olay.find((o) => o.ad === "ses")?.t ?? null,
    yanit: olay.find((o) => o.ad === "ses" && o.t > soru - 0.6)?.t ?? null,
    kesik: olay.filter((o) => o.ad.startsWith("bitti cancelled")).length,
    soru,
  };
};

const SORU = [9], SURE = 17;
await fetch(`${MODEL}/ayar?dinle=1`);
sql("DELETE FROM ip_gun");
try {
  const [sessiz, tv, kulak] = await Promise.all([
    ders("sessiz", { gurultu: 0, soru: SORU, sure: SURE }),
    ders("televizyon", { tv: 0.05, soru: SORU, sure: SURE }),
    ders("kulaklık", { tv: 0.05, soru: SORU, sure: SURE, kulaklik: true }),
  ]);
  for (const r of [sessiz, tv, kulak]) {
    const o = oku(r);
    not(`${r.ad}: şef selam verir`, o.selam !== null && o.selam < 4, `${o.selam}. saniye`);
    not(`${r.ad}: soru yanıtlanır`, o.yanit !== null && o.yanit - o.soru < 3.5, `soru ${o.soru.toFixed(1)}, yanıt ${o.yanit}`);
    not(`${r.ad}: şefin sözü kesilmez`, o.kesik === 0, o.kesik);
  }
  const kare = Object.fromEntries(sql("SELECT ses_sn, kare FROM oturum WHERE platform = 'oztest' ORDER BY basla DESC LIMIT 3").map((x, i) => [i, x.kare]));
  not("gürültüde de kare olağan aralıkla gider", Math.max(...Object.values(kare)) <= 12, `modele giden kareler ${Object.values(kare).join(", ")}; telefonun yolladığı ${tv.sayac.kare}`);

  await ayar({ ses_tut_ms: "0", ses_kat: "0" });
  const kapali = oku(await ders("kapı kapalı", { tv: 0.05, soru: SORU, sure: SURE }));
  not("kapı kapalıyken şef susuyor (deneme kusuru görüyor)", kapali.selam === null && kapali.yanit === null, JSON.stringify(kapali));
} finally {
  await ayar({ ses_tut_ms: "4000", ses_kat: "2.5" });
  await fetch(`${MODEL}/ayar?dinle=0`);
}
console.log(`\n${sonuc.filter(Boolean).length} geçti, ${sonuc.filter((x) => !x).length} kaldı`);
process.exitCode = sonuc.every(Boolean) ? 0 : 1;
