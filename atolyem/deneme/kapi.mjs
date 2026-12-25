// Mikrofon kapısı (sunucu/worker.js mikrofonKapisi) modelsiz ve ağsız denenir: arkada televizyon, atölye sesi ya da sessizlik
// varken 100 ms'lik parçalardan hangisi modele gider, hangisinin yerine sessizlik konur, hangisi bekletilir?
//   node atolyem/deneme/kapi.mjs
import { HZ, PARCA, SORU, TV, b64, gurultu, kapiKodu } from "./ses.mjs";

const { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi } = kapiKodu();
const SORU_SN = SORU.length / HZ;

/** Bir ders: her 100 ms için kapının ne yaptığı. iste ve calar saniye; calar [başlangıç, uzunluk, yanıtın bittiği an]. */
function kos({ tv = 0, tur = "oda", gur = 0.002, soru = 1, sorular = [], sure = 30, iste = [], calar = [], kulaklik = false, tut = 4000, kat = 1.5 }) {
  const y = gurultu(tur, sure, gur);
  if (tv) for (let i = 0; i < y.length; i++) y[i] += TV[i % TV.length] * (tv / 0.1);
  for (const s of sorular) SORU.forEach((v, i) => (y[Math.round(s * HZ) + i] += v * soru));
  const k = mikrofonKapisi(tut, kat);
  const adim = [], giden = [], konusan = [];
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
    konusan.push(k.konusuyor(t));
    if (t < calan && !kulaklik) {
      adim.push("yok");
      continue;
    }
    const parca = b64(y.subarray(p * PARCA, (p + 1) * PARCA));
    const c = k.parca(parca, t);
    giden.push(...c.map((x) => (x === SESSIZ_PARCA ? "sessiz" : x)));
    adim.push(!c.length ? "bekler" : c[0] === SESSIZ_PARCA ? "sessiz" : c.length > 1 ? "topluca" + c.length : c[0] === parca ? "geçer" : "?");
  }
  const say = (ne, bas = 0, son = sure) => adim.slice(Math.round(bas * 10), Math.round(son * 10)).filter((a) => a.startsWith(ne)).length;
  /** Saniye aralığının ne kadarında kapı "kullanıcı konuşuyor ya da yanıt bekliyor" diyor (0-1). */
  const konusanPay = (bas, son) => konusan.slice(Math.round(bas * 10), Math.round(son * 10)).filter(Boolean).length / Math.round((son - bas) * 10);
  return { adim, giden, say, seyrek, konusanPay, ilk: (ne, bas = 0) => { const i = adim.findIndex((a, j) => j >= bas * 10 && a.startsWith(ne)); return i < 0 ? null : i / 10; } };
}

let gecti = 0, kaldi = 0;
const bak = (ad, kosul, bilgi = "") => {
  kosul ? gecti++ : kaldi++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${bilgi !== "" ? `  (${bilgi})` : ""}`);
};

// Sessiz oda: kapı arka planı tanıyana dek (bir saniyeden az) mikrofonu tutar, ondan sonra hiçbir şeye karışmaz; kısık söz de gider.
for (const soru of [1, 0.3]) {
  const ad = soru === 1 ? "sessiz oda" : "sessiz oda, kısık söz";
  const r = kos({ sorular: [8, 18], soru, iste: [0, 14], calar: [[2, 5]] });
  bak(`${ad}: ilk saniyeden sonra her parça olduğu gibi gider`, r.say("geçer", 1) + r.say("yok", 1) === 290, `${r.say("geçer", 1)} geçen, ${r.say("yok", 1)} hoca konuşurken`);
  bak(`${ad}: kare seyreltilmez`, r.seyrek === 0);
}
{
  const r = kos({ iste: [0], sure: 10 });
  bak("sessiz oda: ilk saniyede bekletilen ses topluca gider", r.ilk("topluca") < 1 && r.giden.length === 100, `${r.ilk("topluca")}. saniyede`);
}
// Atölye sesleri: öğrenci konuşmazken kapı hocaya sessizlik yollamaz (yoksa hoca durup dururken konuşur), sorusu da yutulmaz.
for (const tur of ["dikis", "cekic", "zimpara"]) {
  const r = kos({ tur, gur: 0.05, iste: [0], calar: [[2, 6]], sure: 60 });
  bak(`${tur}: soru yokken araya sessizlik girmez`, r.say("sessiz", 9) === 0, `${r.say("sessiz", 9)} parça sessiz, ${r.say("bekler", 9)} parça bekledi`);
  const s = kos({ tur, gur: 0.05, sorular: [14], soru: 2, iste: [0], calar: [[2, 6]], sure: 30 });
  const son = 14 + SORU_SN;
  bak(`${tur}: sorunun en çok beşte biri yutulur`, s.say("sessiz", 14, son) + s.say("bekler", 14, son) <= SORU_SN * 2, `${s.say("sessiz", 14, son)} sessiz, ${s.say("bekler", 14, son)} bekleyen`);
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
  // Hoca susar susmaz sorulan soru: kapı arka planı daha az dinlemiştir.
  const h = kos({ tv, sorular: [8.6], iste: [0], calar: [[2, 6]], sure: 20 });
  const hSon = 8.6 + SORU_SN;
  bak(`televizyon ${tv}: hocadan 0,6 sn sonra sorulan soru bitince de sessizlik gider`, h.say("sessiz", hSon, hSon + 1.6) >= 4, `soru ${hSon.toFixed(1)}. saniyede bitti, sessizlik ${h.ilk("sessiz", 8.6)}`);
}
for (const tv of [0.005, 0.03]) {
  // Öğrenci duraklayıp sürdürüyor: sessizlik giderken yeniden konuşunca sözü yine iletilir, bitince yine sessizlik gider.
  const r = kos({ tv, sorular: [12, 12 + SORU_SN + 1.6], iste: [0], calar: [[2, 6]], sure: 28 });
  const bas = 12 + SORU_SN + 1.6, son = bas + SORU_SN;
  bak(`televizyon ${tv}: duraklayıp sürdürülen sözün en çok beşte biri yutulur`, r.say("sessiz", bas, son - 0.3) <= SORU_SN * 2, `${r.say("sessiz", bas, son - 0.3)} sessiz, ${r.say("bekler", bas, son)} bekleyen`);
  bak(`televizyon ${tv}: sürdürülen söz bitince de sessizlik gider`, r.say("sessiz", son, son + 1.6) >= 4, r.say("sessiz", son, son + 1.6));
}
{
  const r = kos({ tv: 0.04, sure: 60 });
  bak("televizyon, soran yok: hiç araya girmez", r.say("geçer") === 600, r.say("geçer"));
}
{
  // Hoca konuşmazsa 4 saniye sonra bekletilen ses eksiksiz gider.
  const r = kos({ tv: 0.05, sure: 20, iste: [8] });
  bak("söz gelmezse bekletilen ses topluca gider", r.say("bekler", 8, 12) === 40 && r.adim[120] === "topluca41" && r.giden.length === 200, r.adim[120]);
}
// Kulaklık ve televizyon: arkadaki konuşma hocayı kesmez, kullanıcı keser.
{
  const r = kos({ tv: 0.05, iste: [0], calar: [[2, 8]], kulaklik: true, sure: 16 });
  bak("kulaklık: televizyon hocanın sözüne karışmaz", r.say("bekler", 2, 10) === 80, r.say("bekler", 2, 10));
  bak("kulaklık: hoca susunca mikrofon açılır", r.ilk("topluca", 9) <= 10.5, r.ilk("topluca", 9));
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
// Bağlantı kullanıcı konuşurken tazelenmesin (worker.js sakinMi): kapı sözün sürdüğünü bilir, televizyonu ya da makineyi söz sanmaz.
for (const [ad, arka] of [["sessiz oda", {}], ["sessiz oda, kısık söz", { soru: 0.3 }], ["televizyon 0.005", { tv: 0.005 }], ["televizyon 0.02", { tv: 0.02 }], ["televizyon 0.05", { tv: 0.05 }], ["dikiş makinesi", { tur: "dikis", gur: 0.05, soru: 2 }], ["çekiç", { tur: "cekic", gur: 0.05, soru: 2 }]]) {
  const sorular = [12, 27.3, 41.9, 55.2, 70.6], ders = { ...arka, iste: [0], calar: [[1, 3]] };
  const r = kos({ ...ders, sorular, sure: 85 }), bos = kos({ ...ders, sure: 200 }).konusanPay(10, 200);
  const pay = Math.min(...sorular.map((s) => r.konusanPay(s + 0.5, s + SORU_SN + 1)));
  bak(`${ad}: sorunun sürdüğü bilinir`, pay > 0.9 && bos < 0.15, `sorunun %${Math.round(pay * 100)}'i, soru yokken %${Math.round(bos * 100)}`);
}
// Kapalı ayar
{
  const r = kos({ tv: 0.05, sorular: [12], iste: [0], calar: [[2, 6]], kulaklik: true, tut: 0, kat: 0 });
  bak("ayarlar 0 iken kapı yok: her parça olduğu gibi gider", r.say("geçer") === 300 && r.seyrek === 0);
}
bak("bozuk veri düşürmez", pcmDuzeyi("%%%") === 0 && pcmDuzeyi("") === 0 && mikrofonKapisi(4000, 1.5).parca("", 0).length <= 1);
{
  const k = mikrofonKapisi(4000, 1.5), z = b64(TV.subarray(0, PARCA).map((v) => v * 0.5)), t = performance.now();
  for (let i = 0; i < 3000; i++) k.parca(z, i * 100);
  const ms = (performance.now() - t) / 3000;
  bak("parça başına süre 0,5 ms'den az", ms < 0.5, ms.toFixed(3) + " ms");
}
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
