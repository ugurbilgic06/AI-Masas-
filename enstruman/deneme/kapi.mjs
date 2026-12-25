// Mikrofon kapısı (sunucu/worker.js mikrofonKapisi) modelsiz ve ağsız denenir: arkada televizyon, vantilatör, çalınan gitar ya da
// sessizlik varken 100 ms'lik parçalardan hangisi hocaya gider, hangisinin yerine sessizlik konur, hangisi bekletilir?
//   node enstruman/deneme/kapi.mjs        (kaynağı: sofrato/deneme/kapi.mjs)
import { dalga, duzeyle, gitar, kapiKodu, sesOku } from "./ses-araclari.mjs";

const { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi } = kapiKodu();
// Sesler doğal: SES=espeak eski robot seslerle dener.
const ESPEAK = process.env.SES === "espeak";
const TV = duzeyle(dalga(sesOku(ESPEAK ? "haber-tr.pcm" : "tv-tr.wav"))), SORU = duzeyle(dalga(sesOku(ESPEAK ? "gosterim-2.wav" : "fettah-1.wav")));
const GITAR = ESPEAK ? gitar(32) : duzeyle(dalga(sesOku(`calis-${process.env.CALIS || "gitar"}.wav`)));
const SORU_SN = SORU.length / 16000;
const b64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  return b.toString("base64");
};

/** Bir ders: her 100 ms için kapının ne yaptığı. iste ve calar saniye; calar [başlangıç, uzunluk, yanıtın bittiği an]; calis [başlangıç, uzunluk, düzey]. */
function kos({ tv = 0, muzik = 0, gurultu = 0.002, soru = 0.1, sorular = [], calis = [], sure = 30, iste = [], calar = [], kulaklik = false, tut = 4000, kat = 1.5 }) {
  const y = new Float32Array(sure * 16000);
  for (let i = 0; i < y.length; i++) y[i] = TV[i % TV.length] * tv + GITAR[i % GITAR.length] * muzik + (Math.random() * 2 - 1) * gurultu * Math.sqrt(3);
  for (const s of sorular) SORU.forEach((v, i) => (y[Math.round(s * 16000) + i] += v * soru));
  for (const [s, uz, duzey] of calis) for (let i = 0; i < uz * 16000; i++) y[Math.round(s * 16000) + i] += GITAR[i % GITAR.length] * duzey;
  const k = mikrofonKapisi(tut, kat);
  const adim = [], giden = [], mesgul = [];
  let calan = 0;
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
  /** Kapı saniye aralığının ne kadarında "öğrenci konuşuyor ya da yanıt bekliyor" diyor (0-1). */
  const mesgulPay = (bas, son) => mesgul.slice(Math.round(bas * 10), Math.round(son * 10)).filter(Boolean).length / Math.round((son - bas) * 10);
  return { adim, giden, say, mesgulPay, ilk: (ne, bas = 0) => { const i = adim.findIndex((a, j) => j >= bas * 10 && a.startsWith(ne)); return i < 0 ? null : i / 10; } };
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
}
// Sessiz odada çalan öğrenci: enstrümanın sesi eksiksiz gider.
for (const [ad, calis] of [["kısa kısa çalma", [[6, 3, 0.1], [11, 5, 0.12], [20, 4, 0.06]]], ["18 sn aralıksız çalma", [[6, 18, 0.1]]]]) {
  const r = kos({ calis, sorular: [26], iste: [0], calar: [[2, 3]], sure: 34 });
  bak(`sessiz oda, ${ad}: hiçbir parça tutulmaz, sessizlik konmaz`, r.say("bekler", 1.2) === 0 && r.say("sessiz") === 0, `${r.say("bekler", 1.2)} bekledi, ${r.say("sessiz")} sessiz`);
}
{
  // Uzun çalma arka plan sayılır (20 sn sonra); bitince söylenen soru da eksiksiz gider.
  const r = kos({ calis: [[5, 40, 0.1]], sorular: [46], iste: [0], calar: [[2, 2]], sure: 56 });
  bak("sessiz oda, 40 sn aralıksız çalma ve ardından soru: hiçbir parça değişmez", r.say("sessiz") === 0 && r.say("bekler", 1.2) === 0, `${r.say("bekler", 1.2)} bekledi, ${r.say("sessiz")} sessiz`);
}
{
  // Öğrenci çalarken hocadan söz beklenir (rapor, araç sonucu): ses en çok 4 sn bekler, sonra eksiksiz gider.
  const r = kos({ calis: [[5, 45, 0.1]], iste: [0, 40], calar: [[2, 2]], sure: 50 });
  bak("aralıksız çalarken söz beklenirse ses en çok 4 sn bekler, eksiksiz gider", r.say("bekler", 40, 50) <= 40 && r.say("sessiz") === 0 && r.giden.length === 500 - r.say("yok"), r.say("bekler", 40, 50));
}
// Vantilatör (düz uğultu)
for (const kulaklik of [false, true]) {
  const r = kos({ gurultu: 0.06, iste: [0], calar: [[2, 6], [14, 6]], kulaklik });
  bak(`vantilatör${kulaklik ? ", kulaklık" : ""}: hocanın ilk sözünden sonra mikrofon hep açık`, r.say("bekler", 10) === 0 && r.say("sessiz") === 0, r.say("bekler"));
}
// Televizyon ve arkada çalan gitar; 0,005 başka odadaki televizyon
for (const [ad, arka] of [["televizyon 0,005", { tv: 0.005 }], ["televizyon 0,01", { tv: 0.01 }], ["televizyon 0,02", { tv: 0.02 }], ["televizyon 0,03", { tv: 0.03 }], ["televizyon 0,05", { tv: 0.05 }], ["arkada gitar 0,03", { muzik: 0.03 }]]) {
  const r = kos({ ...arka, soru: 0.13, sorular: [12], iste: [0], calar: [[2, 6]], sure: 24 });
  const son = 12 + SORU_SN, s = r.ilk("sessiz", 12);
  bak(`${ad}: soru bitince sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, `soru ${son.toFixed(1)}. saniyede bitti, sessizlik ${s}`);
  const ara = r.adim.slice(120, Math.round(son * 10)).filter((a) => a === "sessiz").length;
  bak(`${ad}: sorunun en çok beşte biri yutulur`, ara <= SORU_SN * 2, ara);
  bak(`${ad}: selam bekleyen mikrofon tutulur`, r.say("bekler", 0, 2) === 20 && r.say("geçer", 0, 2) === 0);
}
// Hoca susar susmaz sorulan soru: kapı arka planı daha az dinlemiştir.
for (const tv of [0.005, 0.01, 0.03]) {
  const r = kos({ tv, soru: 0.13, sorular: [8.6], iste: [0], calar: [[2, 6]], sure: 20 }), son = 8.6 + SORU_SN;
  bak(`televizyon ${tv}: hocadan 0,6 sn sonra sorulan soru bitince de sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, r.ilk("sessiz", 8.6));
}
{
  const r = kos({ tv: 0.04, sure: 60 });
  bak("televizyon, soran yok: hiç araya girmez", r.say("geçer") === 600, r.say("geçer"));
}
{
  // Televizyon açıkken öğrenci çalar, ardından sorar: çalışın sesi gider, soru yanıt alır.
  const r = kos({ tv: 0.03, calis: [[10, 6, 0.12]], sorular: [22], soru: 0.13, iste: [0], calar: [[2, 5]], sure: 34 });
  // Darbukada vuruşların arası boş: kapı arada çalışı bitmiş sayıp kısa süre susturabilir.
  bak("televizyon ve çalan öğrenci: çalışın sesi hocaya gider", r.say("geçer", 10, 16) + r.say("topluca", 10, 16) >= (process.env.CALIS === "darbuka" ? 40 : 54), r.say("geçer", 10, 16) + r.say("topluca", 10, 16));
  bak("televizyon ve çalan öğrenci: sonraki sorunun ardından sessizlik gider", r.say("sessiz", 22 + SORU_SN, 24 + SORU_SN) >= 4, r.ilk("sessiz", 22));
}
// Televizyon açıkken çalışın bitmesi söz bitmesi değildir: araya sessizlik girmez (yoksa hoca söze girip soruyu keser) ve
// ardından gelen soru eksiksiz iletilir. Piyano, keman ve flütte ayrım her zaman tutmuyor (ölçüm: kapi-olcum.mjs).
if (["gitar", "darbuka"].includes(process.env.CALIS || "gitar") && !ESPEAK) {
  for (const tv of [0.005, 0.01]) {
    const r = kos({ tv, calis: [[10, 6, 0.12]], sorular: [18.5], soru: 0.13, iste: [0], calar: [[2, 5]], sure: 30 }), son = 18.5 + SORU_SN;
    bak(`televizyon ${tv}: çalış bitince araya sessizlik girmez`, r.say("sessiz", 10, 18.5) === 0, r.say("sessiz", 10, 18.5));
    bak(`televizyon ${tv}: çalıştan 2,5 sn sonraki soru eksiksiz gider, bitince sessizlik`, r.say("sessiz", 18.5, son - 0.2) === 0 && r.say("sessiz", son, son + 2) >= 4, r.ilk("sessiz", 18.5));
  }
  const r = kos({ tv: 0.01, calis: [[10, 30, 0.12]], sorular: [43], soru: 0.13, iste: [0], calar: [[2, 5]], sure: 52 }), son = 43 + SORU_SN;
  bak("televizyon 0.01: 30 sn aralıksız çalıştan sonraki soru bitince sessizlik gider", r.say("sessiz", 10, 43) === 0 && r.say("sessiz", son, son + 2) >= 4, r.ilk("sessiz", 10));
}
{
  // Tek tek vuruşlardan (2 sn'de bir) sonra gelen soru yutulmaz.
  const r = kos({ tv: 0.02, calis: [10, 12, 14, 16].map((s) => [s, 0.3, 0.3]), sorular: [18], soru: 0.13, iste: [0], calar: [[2, 5]], sure: 30 }), son = 18 + SORU_SN;
  const yok = r.adim.slice(180, Math.round(son * 10)).filter((a) => a === "sessiz").length;
  bak("televizyon, tek tek vuruşlardan sonraki soru yutulmaz", yok <= 6 && r.say("sessiz", son, son + 2.5) >= 4, `${yok} parça sessiz`);
}
{
  // Hoca konuşmazsa 4 saniye sonra bekletilen ses eksiksiz gider.
  const r = kos({ tv: 0.05, sure: 20, iste: [8] });
  bak("söz gelmezse bekletilen ses topluca gider", r.say("bekler", 8, 12) === 40 && r.adim[120] === "topluca41" && r.giden.length === 200, r.adim[120]);
}
// Kulaklık ve televizyon: arkadaki konuşma hocayı kesmez, öğrenci keser.
{
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8]], kulaklik: true, sure: 16 });
  bak("kulaklık: televizyon hocanın sözüne karışmaz", r.say("bekler", 2, 10) === 80, r.say("bekler", 2, 10));
  bak("kulaklık: hoca susunca mikrofon açılır", r.ilk("topluca", 9) <= 10.5, r.ilk("topluca", 9));
}
{
  const r = kos({ tv: 0.03, iste: [0], calar: [[2, 12]], sorular: [6], kulaklik: true, sure: 20 });
  const a = r.ilk("topluca", 6);
  bak("kulaklık: öğrenci araya girince sözü başıyla iletilir", a !== null && a <= 7.2 && +r.adim[Math.round(a * 10)].slice(7) >= 10, `${a}. saniyede ${r.adim[Math.round((a ?? 0) * 10)]}`);
}
{
  // Ses çalınıp bitti ama model yanıtını henüz kapatmadı: televizyon o anda sözünü kesmiş sayılmasın.
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8, 11]], kulaklik: true, sure: 18 });
  bak("kulaklık: yanıt kapanana dek televizyon gitmez", r.say("bekler", 2, 11) === 90 && r.ilk("topluca", 9) === 11, r.ilk("topluca", 9));
  const s = kos({ tv: 0.05, iste: [0], calar: [[2, 8, 99]], kulaklik: true, sure: 18 });
  bak("kulaklık: yanıt hiç kapanmazsa 2,5 saniye sonra mikrofon açılır", s.ilk("topluca", 9) > 12 && s.ilk("topluca", 9) < 13.2, s.ilk("topluca", 9));
}
// Öğrenci konuşurken bağlantı arka planda yenilenmez: kapı sözün sürdüğünü bilir, televizyonu söz sanmaz.
for (const tv of [0, 0.005, 0.02, 0.045]) {
  const sorular = [12, 27.3, 41.9, 55.2, 70.6], ders = { tv, iste: [0], calar: [[1, 3]] };
  const r = kos({ ...ders, sorular, sure: 85 }), bos = kos({ ...ders, sure: 200 }).mesgulPay(10, 200);
  const pay = Math.min(...sorular.map((s) => r.mesgulPay(s + 0.5, s + SORU_SN + 1)));
  bak(`${tv ? `televizyon ${tv}` : "sessiz oda"}: öğrencinin sözü sürerken bağlantı yenilenmez`, pay > 0.9 && bos < 0.15, `sözün %${Math.round(pay * 100)}'i, söz yokken %${Math.round(bos * 100)}`);
}
// Kapalı ayar
{
  const r = kos({ tv: 0.05, sorular: [12], iste: [0], calar: [[2, 6]], kulaklik: true, tut: 0, kat: 0 });
  bak("ayarlar 0 iken kapı yok: her parça olduğu gibi gider", r.say("geçer") === 300);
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
