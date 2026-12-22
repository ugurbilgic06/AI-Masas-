// Mikrofon kapısı (sunucu/worker.js mikrofonKapisi) modelsiz ve ağsız denenir: arkada televizyon, uğultu ya da sessizlik
// varken 100 ms'lik parçalardan hangisi modele gider, hangisinin yerine sessizlik konur, hangisi bekletilir?
//   node mantia/deneme/kapi.mjs
import { readFileSync } from "node:fs";

const yol = (ad) => new URL(ad, import.meta.url);
const kod = readFileSync(yol("../sunucu/worker.js"), "utf8");
const { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi } = new Function(
  kod.slice(kod.indexOf("const SESSIZ_PARCA"), kod.indexOf("function topla(hedef, k) {")) + "return { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi };"
)();

const oku = (ad) => {
  const b = readFileSync(yol("girdi/ses/" + ad));
  return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), (v) => v / 32768);
};
const rms = (x) => Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length);
const duzeyle = (x) => {
  const k = 1 / rms(x);
  return x.map((v) => v * k);
};
const TV = duzeyle(oku("haber-en.pcm")), SORU = duzeyle(oku("soru-en.pcm"));
const SORU_SN = SORU.length / 16000;
const b64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  return b.toString("base64");
};

/** Bir okuma: her 100 ms için kapının ne yaptığı. iste ve calar saniye; calar [başlangıç, uzunluk, yanıtın bittiği an];
 *  sursun [an, ne zamana dek]: rehberin sırada bölümü var. tik: ara sıra kart ya da fincan sesi (tepe). sozler: kişinin sözü. */
function kos({ tv = 0, gurultu = 0.002, tik = 0, soru = 0.1, sozler = SORU, sorular = [], sure = 30, iste = [], calar = [], sursun = [], kulaklik = false, tut = 4000, kat = 1.5 }) {
  const y = new Float32Array(sure * 16000);
  for (let i = 0; i < y.length; i++) y[i] = TV[i % TV.length] * tv + (Math.random() * 2 - 1) * gurultu * Math.sqrt(3);
  if (tik) for (let v = 0; v < sure; v += 1.7) for (let i = 0; i < 400; i++) y[Math.floor(v * 16000) + i] += Math.exp(-i / 90) * (Math.random() * 2 - 1) * tik;
  for (const s of sorular) sozler.forEach((v, i) => (y[Math.round(s * 16000) + i] += v * soru));
  const k = mikrofonKapisi(tut, kat);
  const adim = [], giden = [], mesgul = [];
  let calan = 0, seyrek = 0;
  for (let p = 0; p < sure * 10; p++) {
    const t = 1e6 + p * 100; // sunucuda Date.now(): hiç 0 olmaz
    if (iste.some((s) => Math.round(s * 10) === p)) k.iste(t);
    for (const [s, an] of sursun) if (Math.round(s * 10) === p) k.sursun(1e6 + an * 1000);
    for (const [s, uz, bit = s + uz] of calar) {
      if (p >= s * 10 && p < s * 10 + (uz * 10) / 4) {
        k.calar(400, t); // model sesi çalındığından dört kat hızlı yollar
        calan = Math.max(calan, t) + 400;
      }
      if (Math.round(bit * 10) === p) k.bitti();
    }
    if (k.arkadan(t)) seyrek++;
    mesgul.push(k.konusuyor(t));
    if (t < calan && !kulaklik) {
      adim.push("yok");
      continue;
    }
    const parca = b64(y.subarray(p * 1600, (p + 1) * 1600));
    const c = k.parca(parca, t);
    giden.push(...c.map((x) => (x === SESSIZ_PARCA ? "sessiz" : x)));
    adim.push(!c.length ? "bekler" : c[0] === SESSIZ_PARCA ? "sessiz" : c.length > 1 ? "topluca" + c.length : c[0] === parca ? "geçer" : "?");
  }
  const say = (ne, bas = 0, son = sure) => adim.slice(Math.round(bas * 10), Math.round(son * 10)).filter((a) => a.startsWith(ne)).length;
  /** Aralığın ne kadarında kapı "kişi konuşuyor ya da yanıt bekliyor" diyor (0-1). */
  const mesgulPay = (bas, son) => mesgul.slice(Math.round(bas * 10), Math.round(son * 10)).filter(Boolean).length / Math.round((son - bas) * 10);
  return { adim, giden, say, seyrek, mesgulPay, ilk: (ne, bas = 0) => { const i = adim.findIndex((a, j) => j >= bas * 10 && a.startsWith(ne)); return i < 0 ? null : i / 10; } };
}

let gecti = 0, kaldi = 0;
const bak = (ad, kosul, bilgi = "") => {
  kosul ? gecti++ : kaldi++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${bilgi !== "" ? `  (${bilgi})` : ""}`);
};

// Sessiz oda: ilk saniyenin dışında hiçbir şey değişmez.
{
  const r = kos({ sorular: [8, 18], iste: [0, 14], calar: [[2, 5]] });
  bak("sessiz oda: ilk saniyeden sonra her parça olduğu gibi gider", r.say("geçer", 1.2) + r.say("yok", 1.2) + r.say("topluca", 1.2) === 288 && r.say("sessiz") === 0 && r.say("bekler", 1.2) === 0);
  bak("sessiz oda: ilk saniyede bekletilen de topluca gider", r.giden.length === 300 - r.say("yok"), r.giden.length);
  bak("sessiz odada kare seyreltilmez", r.seyrek === 0);
}
// Düz uğultu (klima, vantilatör)
for (const kulaklik of [false, true]) {
  const r = kos({ gurultu: 0.03, sorular: [], iste: [0], calar: [[2, 6], [14, 6]], kulaklik });
  bak(`uğultu${kulaklik ? ", kulaklık" : ""}: rehberin ilk sözünden sonra mikrofon hep açık`, r.say("bekler", 10) === 0 && r.say("sessiz") === 0, r.say("bekler"));
}
// Televizyon (0,005: yan odadan duyulan)
for (const tv of [0.005, 0.01, 0.02, 0.03, 0.05]) {
  const r = kos({ tv, sorular: [12], iste: [0], calar: [[2, 6]], sure: 24 });
  const son = 12 + SORU_SN, s = r.ilk("sessiz", 12);
  bak(`televizyon ${tv}: soru bitince sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, `soru ${son.toFixed(1)}. saniyede bitti, sessizlik ${s}`);
  const ara = r.adim.slice(120, Math.round(son * 10)).filter((a) => a === "sessiz").length;
  bak(`televizyon ${tv}: sorunun en çok beşte biri yutulur`, ara <= SORU_SN * 2, ara);
  bak(`televizyon ${tv}: selam bekleyen mikrofon tutulur`, r.say("bekler", 0, 2) === 20 && r.say("geçer", 0, 2) === 0);
  bak(`televizyon ${tv}: konuşan yokken kare seyreltilir`, r.seyrek > 100, r.seyrek);
  // Rehber susar susmaz yanıt veren kişi: kapı arka planı daha az dinlemiştir.
  const h = kos({ tv, sorular: [8.6], iste: [0], calar: [[2, 6]], sure: 20 });
  const hSon = 8.6 + SORU_SN;
  bak(`televizyon ${tv}: rehberden 0,6 sn sonra söylenen söz bitince de sessizlik gider`, h.say("sessiz", hSon, hSon + 1.6) >= 4, `söz ${hSon.toFixed(1)}. saniyede bitti, sessizlik ${h.ilk("sessiz", 8.6)}`);
}
for (const tv of [0.005, 0.03]) {
  // Kişi duraklayıp sürdürüyor: sessizlik giderken yeniden konuşunca sözü yine iletilir, bitince yine sessizlik gider.
  const r = kos({ tv, sorular: [12, 12 + SORU_SN + 1.6], iste: [0], calar: [[2, 6]], sure: 28 });
  const bas = 12 + SORU_SN + 1.6, son = bas + SORU_SN;
  bak(`televizyon ${tv}: duraklayıp sürdürülen sözün en çok beşte biri yutulur`, r.say("sessiz", bas, son - 0.3) <= SORU_SN * 2, `${r.say("sessiz", bas, son - 0.3)} sessiz`);
  bak(`televizyon ${tv}: sürdürülen söz bitince de sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, r.say("sessiz", son, son + 1.6));
}
// Sonu alçalan cümle (ikinci yarısı üçte bir düzeyde): kısık televizyonda ve kart, fincan sesi olan sessiz odada kesilmez.
{
  const alcalan = SORU.map((v, i) => v * (i > SORU.length * 0.45 ? 0.35 : 1));
  for (const o of [{ tv: 0.005 }, { tv: 0.01 }, { gurultu: 0.0008, tik: 0.05 }]) {
    const r = kos({ ...o, sozler: alcalan, sorular: [12], iste: [0], calar: [[2, 6]], sure: 20 });
    bak(`${o.tv ? `televizyon ${o.tv}` : "kart sesleri"}: cümlenin alçalan sonu yutulmaz`, r.say("sessiz", 12, 12 + SORU_SN - 0.2) === 0, r.say("sessiz", 12, 12 + SORU_SN - 0.2));
  }
}
{
  const r = kos({ tv: 0.04, sure: 60 });
  bak("televizyon, soran yok: hiç araya girmez", r.say("geçer") === 600, r.say("geçer"));
}
{
  // Rehber konuşmazsa 4 saniye sonra bekletilen ses eksiksiz gider.
  const r = kos({ tv: 0.05, sure: 20, iste: [8] });
  bak("söz gelmezse bekletilen ses topluca gider", r.say("bekler", 8, 12) === 40 && r.adim[120] === "topluca41" && r.giden.length === 200, r.adim[120]);
}
// Kulaklık ve televizyon: arkadaki konuşma rehberi kesmez, kişi keser.
{
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8]], kulaklik: true, sure: 16 });
  bak("kulaklık: televizyon rehberin sözüne karışmaz", r.say("bekler", 2, 10) === 80, r.say("bekler", 2, 10));
  bak("kulaklık: rehber susunca mikrofon açılır", r.ilk("topluca", 9) <= 10.5, r.ilk("topluca", 9));
}
{
  const r = kos({ tv: 0.03, iste: [0], calar: [[2, 12]], sorular: [6], kulaklik: true, sure: 20 });
  const a = r.ilk("topluca", 6);
  bak("kulaklık: kişi araya girince sözü başıyla iletilir", a !== null && a <= 7.2 && +r.adim[Math.round(a * 10)].slice(7) >= 10, `${a}. saniyede ${r.adim[Math.round((a ?? 0) * 10)]}`);
}
{
  // Ses çalınıp bitti ama model yanıtını henüz kapatmadı: televizyon o anda sözünü kesmiş sayılmasın.
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8, 11]], kulaklik: true, sure: 18 });
  bak("kulaklık: yanıt kapanana dek televizyon gitmez", r.say("bekler", 2, 11) === 90 && r.ilk("topluca", 9) === 11, r.ilk("topluca", 9));
  const s = kos({ tv: 0.05, iste: [0], calar: [[2, 8, 99]], kulaklik: true, sure: 18 });
  bak("kulaklık: yanıt hiç kapanmazsa 2,5 saniye sonra mikrofon açılır", s.ilk("topluca", 9) > 12 && s.ilk("topluca", 9) < 13.2, s.ilk("topluca", 9));
}
// Bölümler arası: rehber anlatmayı sürdürecekse arkadaki konuşma aradaki sessizliğe girmez, kişinin sözü girer.
for (const kulaklik of [false, true]) {
  const ad = kulaklik ? ", kulaklık" : "";
  const r = kos({ tv: 0.04, iste: [0], calar: [[2, 6], [9.5, 6]], sursun: [[8, 11.5]], kulaklik, sure: 24 });
  bak(`bölüm arası${ad}: televizyon gitmez`, r.say("bekler", 8.4, 9.5) === 11, r.say("bekler", 8.4, 9.5));
  bak(`bölüm arası${ad}: son bölümden sonra mikrofon açılır`, r.ilk("topluca", 15) !== null && r.ilk("topluca", 15) < 19.5, r.ilk("topluca", 15));
  const s = kos({ tv: 0.02, iste: [0], calar: [[2, 6]], sorular: [9], sursun: [[8, 15]], kulaklik, sure: 24 });
  const a = s.ilk("topluca", 9);
  bak(`bölüm arası${ad}: kişinin sözü başıyla iletilir`, a !== null && a <= 10.2, `${a}. saniyede ${s.adim[Math.round((a ?? 0) * 10)]}`);
  // Uğultunun düz olduğu üç saniye dinleyince anlaşılır.
  const u = kos({ gurultu: 0.03, iste: [0], calar: [[4, 6]], sursun: [[10, 14]], kulaklik, sure: 20 });
  bak(`bölüm arası${ad}: düz uğultuda mikrofon açık kalır`, u.say("bekler", 10.4) === 0, u.say("bekler", 10.4));
}
// Arka plan mı, kişi mi: sessizlik saati ve kare sıklığı yalnız kişinin sözünü sayar.
{
  const k = mikrofonKapisi(4000, 1.5);
  let yanlis = 0, dogru = 0;
  for (let p = 0; p < 300; p++) {
    const y = Float32Array.from(TV.subarray((p % 200) * 1600, (p % 200) * 1600 + 1600), (v) => v * 0.02);
    const sorar = p >= 150 && p < 150 + SORU.length / 1600 - 1;
    if (sorar) SORU.subarray((p - 150) * 1600, (p - 149) * 1600).forEach((v, i) => (y[i] += v * 0.1));
    k.parca(b64(y), 1e6 + p * 100);
    if (p > 20 && p < 150 && !k.arkadan(1e6 + p * 100)) yanlis++;
    if (p >= 158 && sorar && !k.arkadan(1e6 + p * 100)) dogru++;
  }
  bak("televizyon kişi sayılmaz", yanlis === 0, yanlis);
  bak("kişinin sözü arka plan sayılmaz", dogru >= SORU.length / 1600 - 10, dogru);
}
// Kişi konuşurken bağlantı arka planda yenilenmez: kapı sözün sürdüğünü bilir, televizyonu söz sanmaz.
for (const tv of [0, 0.005, 0.02, 0.045]) {
  const sorular = [12, 27.3, 41.9, 55.2, 70.6], okuma = { tv, iste: [0], calar: [[1, 3]] };
  const r = kos({ ...okuma, sorular, sure: 85 }), bos = kos({ ...okuma, sure: 200 }).mesgulPay(10, 200);
  const pay = Math.min(...sorular.map((s) => r.mesgulPay(s + 0.5, s + SORU_SN + 1)));
  bak(`${tv ? `televizyon ${tv}` : "sessiz oda"}: kişinin sözü sürerken bağlantı yenilenmez`, pay > 0.9 && bos < 0.15, `sözün %${Math.round(pay * 100)}'i, söz yokken %${Math.round(bos * 100)}`);
}
// Kapalı ayar
{
  const r = kos({ tv: 0.05, sorular: [12], iste: [0], calar: [[2, 6]], sursun: [[8, 14]], kulaklik: true, tut: 0, kat: 0 });
  bak("ayarlar 0 iken kapı yok: her parça olduğu gibi gider", r.say("geçer") === 300 && r.seyrek === 0);
}
bak("bozuk veri düşürmez", pcmDuzeyi("%%%") === 0 && pcmDuzeyi("") === 0 && mikrofonKapisi(4000, 1.5).parca("", 0).length <= 1);
{
  const k = mikrofonKapisi(4000, 1.5), z = b64(TV.subarray(0, 1600).map((v) => v * 0.05)), t = performance.now();
  for (let i = 0; i < 3000; i++) k.parca(z, i * 100);
  const ms = (performance.now() - t) / 3000;
  bak("parça başına süre 0,5 ms'den az", ms < 0.5, ms.toFixed(3) + " ms");
}
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
