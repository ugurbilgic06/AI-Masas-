// Mikrofon kapısı (sunucu/worker.js mikrofonKapisi) modelsiz ve ağsız denenir: arkada televizyon, uğultu ya da sessizlik varken
// 100 ms'lik parçalardan hangisi koça gider, hangisinin yerine sessizlik konur, hangisi bekletilir?
//   node insan-oku-canli/deneme/mikrofon-deneme.mjs
import { readFileSync } from "node:fs";

const yol = (ad) => new URL(ad, import.meta.url);
const kod = readFileSync(yol("../sunucu/worker.js"), "utf8");
const { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi } = new Function(
  kod.slice(kod.indexOf("const SESSIZ_PARCA"), kod.indexOf("// ---------- Oturum: tek prova")) + "return { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi };"
)();
const HIZ = 16000;
const duzeyle = (x) => {
  const k = 1 / Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length);
  return x.map((v) => v * k);
};
const oku = (ad) => {
  const b = readFileSync(yol("sesler/" + ad));
  return duzeyle(Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1)));
};
const TV = oku("haber-tr.pcm"), CEVAP = oku("yanit-tr.pcm"), SUNUM = oku("sunum-tr.pcm");
const UGULTU = (() => {
  let p = 0;
  return duzeyle(Float32Array.from({ length: HIZ * 5 }, () => { const w = Math.random() * 2 - 1; p += (w - p) * 0.12; return p * 1.5 + w * 0.12; }));
})();
const b64 = (x) => Buffer.from(Int16Array.from(x, (v) => Math.max(-1, Math.min(1, v)) * 32767).buffer).toString("base64");

/** Bir prova: her 100 ms için kapının ne yaptığı. soz [saniye, ses]; calar [başlangıç, uzunluk, yanıtın bittiği an]; iste saniye. */
function kos({ tv = 0, tvBas = 0, ugultu = 0.002, soz = [], sozDuzey = 0.1, sure, iste = [0], calar = [[1, 6]], tut = 4000, oran = 0.45 }) {
  const y = new Float32Array(sure * HIZ), kay = Math.round(tvBas * HIZ);
  for (let i = 0; i < y.length; i++) y[i] = TV[(i + kay) % TV.length] * tv + UGULTU[i % UGULTU.length] * ugultu;
  for (const [s, ses] of soz) ses.forEach((v, i) => (y[Math.round(s * HIZ) + i] += v * sozDuzey));
  const k = mikrofonKapisi(tut, oran);
  const adim = [], giden = [];
  let calan = 0;
  for (let p = 0; p < sure * 10; p++) {
    const t = 1e6 + p * 100; // sunucuda Date.now(): hiç 0 olmaz
    if (iste.some((s) => Math.round(s * 10) === p)) k.iste(t);
    for (const [s, uz, bit = s + uz] of calar) {
      if (p >= s * 10 && p < s * 10 + (uz * 10) / 4) {
        k.calar(400, t); // koçun sesi çalındığından dört kat hızlı gelir
        calan = Math.max(calan, t) + 400;
      }
      if (Math.round(bit * 10) === p) k.bitti();
    }
    if (t < calan + 350 && calan) {
      adim.push("yok"); // sayfa koç konuşurken ve 350 ms sonrasına dek mikrofonu göndermez
      continue;
    }
    const parca = b64(y.subarray(p * 1600, (p + 1) * 1600));
    const c = k.parca(parca, t);
    giden.push(...c);
    adim.push(!c.length ? "bekler" : c.at(-1) === SESSIZ_PARCA ? "sessiz" : c.length > 1 ? "topluca" + c.length : c[0] === parca ? "geçer" : "?");
  }
  const say = (ne, bas = 0, son = sure) => adim.slice(Math.round(bas * 10), Math.round(son * 10)).filter((a) => a.startsWith(ne)).length;
  const ilk = (ne, bas = 0) => { const i = adim.findIndex((a, j) => j >= bas * 10 && a.startsWith(ne)); return i < 0 ? null : i / 10; };
  return { adim, giden, say, ilk };
}

let gecti = 0, kaldi = 0;
const bak = (ad, kosul, bilgi = "") => {
  kosul ? gecti++ : kaldi++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${bilgi !== "" ? `  (${bilgi})` : ""}`);
};
const uzun = (ses) => ses.length / HIZ;

for (const [ad, ugultu, sozDuzey] of [["sessiz oda", 0.002, 0.1], ["sessiz oda, kısık ses", 0.004, 0.04], ["düz uğultu", 0.03, 0.1]]) {
  const r = kos({ ugultu, sozDuzey, soz: [[9, CEVAP], [32, CEVAP]], calar: [[1, 6], [19.5, 8]], sure: 44 });
  bak(`${ad}: koçun ilk sözünden sonra her parça olduğu gibi gider`, r.say("geçer", 7.5) + r.say("yok", 7.5) === 365 && r.say("sessiz") === 0, `${r.say("sessiz")} sessiz, ${r.say("bekler", 7.5)} bekleyen`);
}
for (const tv of [0.005, 0.01, 0.02, 0.03, 0.05]) {
  let bulunan = 0, yutulan = 0, n = 0, gec = 0;
  for (let tvBas = 0; tvBas < 22; tvBas += 1.7) {
    const bas = n % 2 ? 9 : 7.4; // koç susar susmaz ya da biraz sonra
    const r = kos({ tv, tvBas, soz: [[bas, CEVAP]], sure: 25 });
    const son = bas + uzun(CEVAP), s = r.ilk("sessiz", son - 0.2);
    n++;
    yutulan += r.say("sessiz", bas, son - 0.2);
    if (s !== null && s <= son + 5) { bulunan++; gec += s - son; }
  }
  bak(`televizyon ${tv}: cevap bitince koça sessizlik gider`, bulunan >= n * 0.85, `${n} denemede ${bulunan}, ortalama ${(gec / bulunan).toFixed(1)} sn sonra`);
  bak(`televizyon ${tv}: cevabın en çok onda biri yutulur`, yutulan <= (n * uzun(CEVAP) * 10) / 10, `${(yutulan / n / 10).toFixed(2)} sn`);
  const r = kos({ tv, soz: [[9, SUNUM]], sure: 64 });
  const son = 9 + uzun(SUNUM);
  bak(`televizyon ${tv}: 49 saniyelik sunum yarıda kesilmez, bitince sessizlik gider`, r.say("sessiz", 9, son - 0.2) <= 20 && r.ilk("sessiz", son - 0.2) !== null, `içinde ${r.say("sessiz", 9, son - 0.2) / 10} sn, sonunda ${((r.ilk("sessiz", son - 0.2) ?? NaN) - son).toFixed(1)} sn`);
  const q = kos({ tv, sure: 60 });
  bak(`televizyon ${tv}: konuşan yokken haber sunucusu söz sayılmaz`, q.say("sessiz") === 0, q.say("sessiz"));
  bak(`televizyon ${tv}: selam başlayana dek mikrofon tutulur`, q.say("bekler", 0, 1) === 10);
}
{
  const r = kos({ tv: 0.05, soz: [], iste: [0, 12], sure: 20 });
  bak("koç söze başlamazsa bekletilen ses 4 saniye sonra eksiksiz gider", r.say("bekler", 12, 16) === 40 && r.adim[160] === "topluca41", r.adim[160]);
}
{
  const r = kos({ tv: 0.03, soz: [[9, CEVAP]], calar: [[1, 6]], sure: 40 });
  const s = r.ilk("sessiz", 9 + uzun(CEVAP) - 0.2);
  bak("koç yine de yanıt vermezse 5 saniye sonra mikrofon açılır", r.say("sessiz", s, s + 7) <= 51 && r.adim[Math.round((s + 6) * 10)] === "geçer", r.say("sessiz", s, s + 7));
}
{
  const r = kos({ tv: 0.03, soz: [[9, CEVAP], [9 + uzun(CEVAP) + 2.6, CEVAP]], sure: 34 });
  const s = r.ilk("sessiz", 9 + uzun(CEVAP) - 0.2), a = r.ilk("topluca", s);
  bak("kullanıcı kısa aradan sonra sürdürürse sözü başıyla iletilir", a !== null && a - (9 + uzun(CEVAP) + 2.6) < 0.6 && r.adim[Math.round(a * 10)] === "topluca4", `${a?.toFixed(1)}. saniyede ${r.adim[Math.round((a ?? 0) * 10)]}`);
}
{
  const r = kos({ tv: 0.05, calar: [[1, 6, 9]], sure: 16 });
  bak("koçun sesi bitip yanıtı kapanmadıysa televizyon gitmez", r.say("bekler", 7.5, 9) === 15 && r.ilk("topluca", 7.5) === 9, r.ilk("topluca", 7.5));
  const s = kos({ tv: 0.05, calar: [[1, 6, 99]], sure: 16 });
  bak("yanıt hiç kapanmazsa mikrofon 2,5 saniye sonra açılır", s.ilk("topluca", 7.5) > 9 && s.ilk("topluca", 7.5) < 10.2, s.ilk("topluca", 7.5));
}
{
  const r = kos({ tv: 0.05, soz: [[9, CEVAP]], tut: 0, oran: 0, sure: 25 });
  bak("iki ayar 0 iken kapı yok: her parça olduğu gibi gider", r.say("geçer") + r.say("yok") === 250, r.say("geçer"));
}
bak("bozuk veri düşürmez", pcmDuzeyi("%%%") === 0 && pcmDuzeyi("") === 0 && mikrofonKapisi(4000, 0.45).parca("", 1e6).length <= 1);
{
  const k = mikrofonKapisi(4000, 0.45), z = b64(TV.subarray(0, 1600).map((v) => v * 0.05)), t = performance.now();
  for (let i = 0; i < 3000; i++) k.parca(z, 1e6 + i * 100);
  const ms = (performance.now() - t) / 3000;
  bak("parça başına süre 0,5 ms'den az", ms < 0.5, ms.toFixed(3) + " ms");
}
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
