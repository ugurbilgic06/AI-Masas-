// Mikrofon kapısı (sunucu/worker.js mikrofonKapisi) modelsiz ve ağsız denenir: arkada televizyon, mutfak sesi ya da sessizlik
// varken 100 ms'lik parçalardan hangisi modele gider, hangisinin yerine sessizlik konur, hangisi bekletilir?
//   node sofrato/deneme/kapi.mjs
import { readFileSync } from "node:fs";
import { gurultu as mutfak } from "./gurultu.mjs";

const yol = (ad) => new URL(ad, import.meta.url);
const kod = readFileSync(yol("../sunucu/worker.js"), "utf8");
const { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi } = new Function(
  kod.slice(kod.indexOf("const SESSIZ_PARCA"), kod.indexOf("// ---------- Uzun pişirme denemesi")) + "return { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi };"
)();

const oku = (ad) => {
  const b = readFileSync(yol("sesler/" + ad));
  return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), (v) => v / 32768);
};
const rms = (x) => Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length);
const duzeyle = (x) => {
  const k = 1 / rms(x);
  return x.map((v) => v * k);
};
const TV = duzeyle(oku("haber-tr.pcm")), SORU = duzeyle(oku("soru-tr.pcm"));
const SORU_SN = SORU.length / 16000;
const b64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  return b.toString("base64");
};

/** Bir ders: her 100 ms için kapının ne yaptığı. iste ve calar saniye; calar [başlangıç, uzunluk, yanıtın bittiği an]. */
function kos({ tv = 0, tur = "", gurultu = 0.002, soru = 0.1, sorular = [], sure = 30, iste = [], calar = [], kulaklik = false, tut = 4000, kat = 1.5 }) {
  const y = tur ? mutfak(tur, sure, gurultu) : new Float32Array(sure * 16000);
  for (let i = 0; i < y.length; i++) y[i] += TV[i % TV.length] * tv + (tur ? 0 : (Math.random() * 2 - 1) * gurultu * Math.sqrt(3));
  for (const s of sorular) SORU.forEach((v, i) => (y[Math.round(s * 16000) + i] += v * soru));
  const k = mikrofonKapisi(tut, kat);
  const adim = [], giden = [];
  const konusan = []; // kapıya göre kullanıcının konuştuğu (ya da yanıt beklediği) 100 ms'ler
  let calan = 0, seyrek = 0;
  for (let p = 0; p < sure * 10; p++) {
    const t = 1e6 + p * 100; // sunucuda Date.now(): hiç 0 olmaz
    if (iste.some((s) => Math.round(s * 10) === p)) k.iste(t);
    for (const [s, uz, bit = s + uz] of calar) {
      if (p >= s * 10 && p < s * 10 + (uz * 10) / 4) {
        k.calar(400, t); // model sesi çalındığından dört kat hızlı yollar
        calan = Math.max(calan, t) + 400;
      }
      if (Math.round(bit * 10) === p) k.bitti();
    }
    if (k.gurultulu(t)) seyrek++;
    if (t < calan && !kulaklik) {
      adim.push("yok");
      continue;
    }
    const parca = b64(y.subarray(p * 1600, (p + 1) * 1600));
    const c = k.parca(parca, t);
    if (k.konusuyor(t)) konusan.push(p);
    giden.push(...c.map((x) => (x === SESSIZ_PARCA ? "sessiz" : x)));
    adim.push(!c.length ? "bekler" : c[0] === SESSIZ_PARCA ? "sessiz" : c.length > 1 ? "topluca" + c.length : c[0] === parca ? "geçer" : "?");
  }
  const say = (ne, bas = 0, son = sure) => adim.slice(Math.round(bas * 10), Math.round(son * 10)).filter((a) => a.startsWith(ne)).length;
  const konusur = (bas, son) => konusan.filter((p) => p >= bas * 10 && p < son * 10).length;
  return { adim, giden, say, seyrek, konusur, ilk: (ne, bas = 0) => { const i = adim.findIndex((a, j) => j >= bas * 10 && a.startsWith(ne)); return i < 0 ? null : i / 10; } };
}

let gecti = 0, kaldi = 0;
const bak = (ad, kosul, bilgi = "") => {
  kosul ? gecti++ : kaldi++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${bilgi !== "" ? `  (${bilgi})` : ""}`);
};

// Sessiz mutfak: kapı arka planı tanıyana dek (bir saniyeden az) mikrofonu tutar, ondan sonra hiçbir şeye karışmaz; kısık söz de gider.
for (const soru of [0.1, 0.03]) {
  const ad = soru === 0.1 ? "sessiz mutfak" : "sessiz mutfak, kısık söz";
  const r = kos({ sorular: [8, 18], soru, iste: [0, 14], calar: [[2, 5]] });
  bak(`${ad}: ilk saniyeden sonra her parça olduğu gibi gider`, r.say("geçer", 1) + r.say("yok", 1) === 290, `${r.say("geçer", 1)} geçen, ${r.say("yok", 1)} şef konuşurken`);
  bak(`${ad}: kare seyreltilmez`, r.seyrek === 0);
}
{
  const r = kos({ iste: [0], sure: 10 });
  bak("sessiz mutfak: ilk saniyede bekletilen ses topluca gider", r.ilk("topluca") < 1 && r.giden.length === 100, `${r.ilk("topluca")}. saniyede`);
}
// Mutfak sesleri: konuşan yokken kapı şefe sessizlik yollamaz (yoksa şef durup dururken konuşur), soru da yutulmaz.
for (const [tur, duzey] of [["davlumbaz", 0.06], ["davlumbaz", 0.02], ["kizartma", 0.06], ["dograma", 0.03]]) {
  const ad = `${{ davlumbaz: "davlumbaz", kizartma: "kızartma", dograma: "doğrama" }[tur]} ${duzey}`;
  const r = kos({ tur, gurultu: duzey, iste: [0], calar: [[2, 6]], sure: 60 });
  bak(`${ad}: soru yokken araya sessizlik girmez`, r.say("sessiz", 9) === 0, `${r.say("sessiz", 9)} sessiz, ${r.say("bekler", 9)} bekleyen`);
  const s = kos({ tur, gurultu: duzey, sorular: [14], iste: [0], calar: [[2, 6]] });
  const son = 14 + SORU_SN;
  bak(`${ad}: sorunun en çok beşte biri yutulur`, s.say("sessiz", 14, son) + s.say("bekler", 14, son) <= SORU_SN * 2, `${s.say("sessiz", 14, son)} sessiz, ${s.say("bekler", 14, son)} bekleyen`);
}
{
  const r = kos({ tur: "davlumbaz", gurultu: 0.06, iste: [0], calar: [[2, 6], [14, 6]], kulaklik: true });
  bak("davlumbaz, kulaklık: şefin ilk sözünden sonra mikrofon hep açık", r.say("bekler", 10) === 0 && r.say("sessiz") === 0, r.say("bekler", 10));
}
// Televizyon
for (const tv of [0.005, 0.01, 0.02, 0.03, 0.05]) {
  const r = kos({ tv, sorular: [12], iste: [0], calar: [[2, 6]], sure: 24 });
  const son = 12 + SORU_SN;
  bak(`televizyon ${tv}: soru bitince sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, `soru ${son.toFixed(1)}. saniyede bitti, sessizlik ${r.ilk("sessiz", 12)}`);
  bak(`televizyon ${tv}: sorunun en çok beşte biri yutulur`, r.say("sessiz", 12, son) <= SORU_SN * 2, r.say("sessiz", 12, son));
  bak(`televizyon ${tv}: selam bekleyen mikrofon tutulur`, r.say("bekler", 0, 2) === 20 && r.say("geçer", 0, 2) === 0);
  // Uygulama 0,018'in altını konuşma saymaz, kareyi zaten sıklaştırmaz.
  if (tv >= 0.02) bak(`televizyon ${tv}: konuşan yokken kare seyreltilir`, r.seyrek > 100, r.seyrek);
  // Şef susar susmaz sorulan soru: kapı arka planı daha az dinlemiştir.
  const h = kos({ tv, sorular: [8.6], iste: [0], calar: [[2, 6]], sure: 20 });
  const hSon = 8.6 + SORU_SN;
  bak(`televizyon ${tv}: şeften 0,6 sn sonra sorulan soru bitince de sessizlik gider`, h.say("sessiz", hSon, hSon + 1.6) >= 4, `soru ${hSon.toFixed(1)}. saniyede bitti, sessizlik ${h.ilk("sessiz", 8.6)}`);
}
for (const tv of [0.005, 0.03]) {
  // Kullanıcı duraklayıp sürdürüyor: sessizlik giderken yeniden konuşunca sözü yine iletilir, bitince yine sessizlik gider.
  const bas = 12 + SORU_SN + 1.6, son = bas + SORU_SN;
  const r = kos({ tv, sorular: [12, bas], iste: [0], calar: [[2, 6]], sure: 28 });
  bak(`televizyon ${tv}: duraklayıp sürdürülen sözün en çok beşte biri yutulur`, r.say("sessiz", bas, son - 0.3) <= SORU_SN * 2, `${r.say("sessiz", bas, son - 0.3)} sessiz, ${r.say("bekler", bas, son)} bekleyen`);
  bak(`televizyon ${tv}: sürdürülen söz bitince de sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, r.say("sessiz", son, son + 1.6));
}
{
  const r = kos({ tv: 0.04, sure: 60 });
  bak("televizyon, soran yok: hiç araya girmez", r.say("geçer") === 600, r.say("geçer"));
}
{
  // Şef konuşmazsa 4 saniye sonra bekletilen ses eksiksiz gider.
  const r = kos({ tv: 0.05, sure: 20, iste: [8] });
  bak("söz gelmezse bekletilen ses topluca gider", r.say("bekler", 8, 12) === 40 && r.adim[120] === "topluca41" && r.giden.length === 200, r.adim[120]);
}
// Kulaklık ve televizyon: arkadaki konuşma şefi kesmez, kullanıcı keser.
{
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8]], kulaklik: true, sure: 16 });
  bak("kulaklık: televizyon şefin sözüne karışmaz", r.say("bekler", 2, 10) === 80, r.say("bekler", 2, 10));
  bak("kulaklık: şef susunca mikrofon açılır", r.ilk("topluca", 9) <= 10.5, r.ilk("topluca", 9));
}
{
  const r = kos({ tv: 0.03, iste: [0], calar: [[2, 14]], sorular: [6], kulaklik: true, sure: 22 });
  const a = r.ilk("topluca", 6);
  bak("kulaklık: kullanıcı araya girince sözü başıyla iletilir", a !== null && a <= 7.2 && +r.adim[Math.round(a * 10)].slice(7) >= 10, `${a}. saniyede ${r.adim[Math.round((a ?? 0) * 10)]}`);
}
{
  // Ses çalınıp bitti ama model yanıtını henüz kapatmadı: televizyon o anda sözünü kesmiş sayılmasın.
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8, 11]], kulaklik: true, sure: 18 });
  bak("kulaklık: yanıt kapanana dek televizyon gitmez", r.say("bekler", 2, 11) === 90 && r.ilk("topluca", 9) === 11, r.ilk("topluca", 9));
  const s = kos({ tv: 0.05, iste: [0], calar: [[2, 8, 99]], kulaklik: true, sure: 18 });
  bak("kulaklık: yanıt hiç kapanmazsa 2,5 saniye sonra mikrofon açılır", s.ilk("topluca", 9) > 12 && s.ilk("topluca", 9) < 13.2, s.ilk("topluca", 9));
}
// Bağlantı yenilenirken bakılır (worker.js sakin): kullanıcı konuşurken, yanıt beklerken "konuşuyor"; televizyon tek başına değil.
for (const tv of [0, 0.005, 0.02, 0.04]) {
  const ad = tv ? `televizyon ${tv}` : "sessiz mutfak";
  let soz = 0, toplam = 0;
  for (const bas of [12, 15.3, 18.7, 23.1]) {
    const r = kos({ tv, sorular: [bas], iste: [0], calar: [[2, 6]], sure: 30 });
    soz += r.konusur(bas + 0.5, bas + SORU_SN + 2);
    toplam += (SORU_SN + 1.5) * 10;
  }
  bak(`${ad}: soru sürerken ve yanıtı beklenirken yenileme yapılmaz`, soz / toplam > 0.95, `yüzde ${Math.round((100 * soz) / toplam)}`);
  const y = kos({ tv, iste: [0], calar: [[2, 6]], sure: 120 }).konusur(10, 120) / 1100;
  bak(`${ad}: soran yokken yenileme yapılabilir`, y < 0.1, `sürenin yüzde ${Math.round(100 * y)}'inde bekler`);
}
// Kapalı ayar
{
  const r = kos({ tv: 0.05, sorular: [12], iste: [0], calar: [[2, 6]], kulaklik: true, tut: 0, kat: 0 });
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
