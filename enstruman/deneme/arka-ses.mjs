// Arkada televizyon varken canlı hoca, yerel düzende: sunucunun mikrofon kapısı. Sahte model Gemini gibi dinler (/dinle?acik=1):
// birini konuşurken duydukça söze başlamaz, konuşma susunca yanıtlar. Kapı kapalıyken aynı dersin bozulduğu da denenir; yoksa
// deneme bir şey kanıtlamaz. Önce: deneme/baslat.sh. Çalıştırma: node enstruman/deneme/arka-ses.mjs (~1 dakika)
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const S = "http://127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
const ISTEMCI = fileURLToPath(new URL("gosterim-sonrasi.mjs", import.meta.url));
let gecti = 0, kaldi = 0;
const bak = (ad, kosul, bilgi) => {
  kosul ? gecti++ : kaldi++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}  (${bilgi})`);
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
/** İki soruluk ders; selamın saniyesi ve yanıtsız kalan soru sayısı. */
const ders = (ortam) =>
  new Promise((coz) =>
    execFile("node", [ISTEMCI], { env: { ...process.env, ADRES: "ws://127.0.0.1:8787", SAYI: "2", SES: "fettah", CALIS: "gitar", UGULTU: "1", RAPOR: "Hepsi doğru, tempo düzenli.", ...ortam }, maxBuffer: 1e7, timeout: 90_000 }, (_, cikti) => {
      const [soru1 = 0, yok1 = 0, soru2 = 0, yok2 = 0] = (cikti.match(/SONUÇ:.*?(\d+) sorunun (\d+) tanesi yanıtsız, öbür (\d+) sorunun (\d+) tanesi/) || []).slice(1).map(Number);
      coz({ selam: Number((cikti.match(/^selam ([\d.]+)\. saniyede/m) || [])[1] ?? NaN), soru: soru1 + soru2, yanitsiz: yok1 + yok2, cikti });
    })
  );
await fetch(`${MODEL}/dinle?acik=1`);
try {
  const [sessiz, tv, calan] = await Promise.all([ders({}), ders({ TV: "0.05" }), ders({ TV: "0.03", CALGI: "0.12" })]);
  for (const [ad, r] of [["sessiz oda", sessiz], ["televizyon", tv], ["televizyon, çalan öğrenci", calan]]) {
    bak(`${ad}: hoca selam verir`, r.selam < 4, `${r.selam}. saniye`);
    bak(`${ad}: sorular yanıtlanır`, r.soru === 2 && r.yanitsiz === 0, `${r.soru} soru, ${r.yanitsiz} yanıtsız`);
  }
  await ayar({ ses_tut_ms: "0", ses_tepe_kat: "0" });
  const kapali = await ders({ TV: "0.05" });
  bak("kapı kapalıyken hoca susuyor (deneme kusuru görüyor)", !(kapali.selam < 4) && kapali.yanitsiz > 0, `selam ${kapali.selam}, ${kapali.yanitsiz} yanıtsız`);
  if (kaldi) for (const r of [sessiz, tv, calan, kapali]) console.log("\n----\n" + r.cikti.slice(-2500));
} finally {
  await ayar({ ses_tut_ms: "4000", ses_tepe_kat: "1.5" });
  await fetch(`${MODEL}/dinle?acik=0`);
}
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
