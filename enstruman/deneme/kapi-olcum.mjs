// Mikrofon kapısının geniş ölçümü (modelsiz): yüzlerce yapay derste televizyon, soru ve çalgı rastgele yerleştirilir; soruların
// yüzde kaçı yakalanır (bitince hocaya sessizlik gider), sorunun yüzde kaçı hocaya iletilmez, çalıştan sonra soru başlamadan kaç
// kez sessizlik gider? Ses yerine 100 ms'lik düzeyler verilir, bu yüzden bir dakikadan kısa sürer.
//   node enstruman/deneme/kapi-olcum.mjs [worker.js yolu] [kat] [tekrar]
import { readFileSync } from "node:fs";
import { dalga, duzeyle, sesOku } from "./ses-araclari.mjs";
const [, , dosya = new URL("../sunucu/worker.js", import.meta.url), kat = 1.5, TEK = 40] = process.argv;
const w = readFileSync(dosya, "utf8");
const kod = w.slice(w.indexOf("const SESSIZ_PARCA"), w.indexOf("// ---------- öz test")).replace("const d = pcmDuzeyi(ses);", "const d = ses.d;");
const { mikrofonKapisi, SESSIZ_PARCA } = new Function(kod + "return { mikrofonKapisi, SESSIZ_PARCA };")();
let tohum = 5; const rast = () => ((tohum = (tohum * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const sec = (l) => l[Math.floor(rast() * l.length)];
const P = 1600, duz = (x, kay = 0) => { const o = []; for (let i = kay; i + 1 <= x.length; i += P) { let t = 0; const son = Math.min(x.length, i + P); for (let j = i; j < son; j++) t += x[j] ** 2; o.push(Math.sqrt(t / P)); } return o; };
const TVD = duz(duzeyle(dalga(sesOku("tv-tr.wav"))));
const kesik = (() => { const y = []; let i = 0; while (y.length < 3000) { const k = 20 + Math.floor(rast() * 20), b = 8 + Math.floor(rast() * 22); for (let j = 0; j < k; j++) y.push(TVD[(i + j) % TVD.length]); i += k; for (let j = 0; j < b; j++) y.push(0); } return y; })();
const CAL = Object.fromEntries(["gitar", "keman", "flut", "piyano", "darbuka"].map((c) => [c, duz(duzeyle(dalga(sesOku(`calis-${c}.wav`))))]));
CAL.tek = Array.from({ length: 150 }, (_, i) => [3.2, 1.6, 0.6, 0.25, 0.1][i % 15] || 0); // 1,5 sn'de bir vuruş
CAL.yavas = Array.from({ length: 150 }, (_, i) => [3.2, 1.6, 0.6, 0.25, 0.1][i % 8] || 0); // 0,8 sn'de bir vuruş
const SORU = []; for (const s of ["fettah", "fahrettin"]) for (let i = 1; i <= 10; i++) { const x = duzeyle(dalga(sesOku(`${s}-${i}.wav`))); SORU.push(duz(x), duz(x, 800)); }
const top = (...l) => Math.sqrt(l.reduce((t, v) => t + v * v, 0));
/** o: { tv, tvd, ses (soru düzeyi), ara [en az, en çok] sn, cal, calD, calSn [a,b], once [a,b] sn (çalmadan önceki sessizlik), n } */
function ders(o) {
  const k = mikrofonKapisi(4000, kat), S = { n: 0, yak: 0, erken: 0, yanlis: 0, sT: 0, sG: 0, cT: 0, cG: 0, gecikme: 0 };
  let p = 0; const ofs = Math.floor(rast() * 1000), tvd = o.tvd || TVD, oda = 0.0005 + rast() * 0.0015;
  const ver = (ne, duzey) => {
    const x = { d: top(oda * (0.8 + 0.4 * rast()), (o.tv || 0) * tvd[(ofs + p) % tvd.length], duzey || 0), e: (duzey || 0) ** 2, ne };
    if (ne) S[ne + "T"] += x.e;
    const c = k.parca(x, 1e6 + p * 100); p++;
    for (const y of c) if (y.ne) S[y.ne + "G"] += y.e;
    return c.length > 0 && c.at(-1) === SESSIZ_PARCA;
  };
  const arasi = ([a, b]) => Math.round((a + rast() * (b - a)) * 10);
  const hoca = (sn) => { const t = 1e6 + p * 100; for (let g = 0; g < sn * 1000; g += 400) k.calar(400, t); k.bitti(); p += Math.round(sn * 10) + 7; };
  k.iste(1e6); for (let i = 0; i < 5 + rast() * 4; i++) ver();
  hoca(3 + rast() * 8);
  for (let s = 0; s < (o.n || 4); s++) {
    for (let i = arasi(o.once || [0, 0]); i > 0; i--) if (ver()) S.yanlis++;
    if (o.cal) { const c = CAL[o.cal], f = Math.floor(rast() * c.length); for (let i = 0, u = arasi(o.calSn || [3, 9]); i < u; i++) ver("c", c[(f + i) % c.length] * (o.calD || 0.12)); }
    let once = false, on = 0; for (let i = arasi(o.ara); i > 0; i--) { once = ver(); if (once) on++; } if (o.cal && on >= 5) S.erken++;
    const q = sec(SORU);
    for (let i = 0; i < q.length; i++) once = ver("s", q[i] * (o.ses || 0.09));
    // son söz 100 ms'lik parçada bitmiş olabilir: sessizlik 2 sn içinde başlamalı ve sürmeli
    let bas = -1, dizi = 0; for (let i = 0; i < 26; i++) { if (ver()) { if (bas < 0) bas = i; dizi++; } else if (dizi < 6) { bas = -1; dizi = 0; } }
    S.n++; if (dizi >= 6 && bas <= 20) { S.yak++; S.gecikme += bas; }
    hoca(2 + rast() * 8);
  }
  return S;
}
function bos(o, sn = 180) {
  const k = mikrofonKapisi(4000, kat); let kez = 0, once = false; const ofs = Math.floor(rast() * 1000), tvd = o.tvd || TVD, oda = 0.0005 + rast() * 0.0015;
  for (let p = 0; p < sn * 10; p++) { const m = o.muzik ? CAL[o.muzik][p % CAL[o.muzik].length] * 0.03 : 0; const c = k.parca({ d: top(oda * (0.8 + 0.4 * rast()), (o.tv || 0) * tvd[(ofs + p) % tvd.length], m, (o.fan || 0) * (0.95 + 0.1 * rast())) }, 1e6 + p * 100); const s = c.at(-1) === SESSIZ_PARCA; if (s && !once) kez++; once = s; }
  return kez / (sn / 60);
}
const topla = (f) => { const t = {}; for (let i = 0; i < TEK; i++) { const s = f(); for (const a in s) t[a] = (t[a] || 0) + s[a]; } return t; };
const y = (a, b) => (b ? String(Math.round((100 * a) / b)).padStart(3) : "  -");
const yaz = (ad, l) => console.log(ad.padEnd(34), l.map((t) => `${y(t.yak, t.n)}/${y(t.sT - t.sG, t.sT)}${t.cT ? '/' + y(t.erken, t.n) : ''}`).join("  "));
const TVL = [0.003, 0.005, 0.01, 0.02, 0.03, 0.045];
console.log("yakalanan% / sorunun iletilmeyen%    TV " + TVL.join("   "));
for (const ara of [[0.4, 0.8], [1, 2], [3, 6]]) yaz(`sürekli TV, ara ${ara}`, TVL.map((tv) => topla(() => ders({ tv, ara }))));
yaz("sürekli TV, kısık soru 0,06", TVL.map((tv) => topla(() => ders({ tv, ara: [0.5, 4], ses: 0.06 }))));
for (const ara of [[0.4, 0.8], [1, 4]]) yaz(`kesik TV, ara ${ara}`, TVL.map((tv) => topla(() => ders({ tv, tvd: kesik, ara }))));
console.log("öğrenci çalar, 0,4-3 sn sonra sorar  TV 0   0.005  0.01  0.03  (yakalanan / iletilmeyen / soru başlamadan sessizlik)");
for (const cal of Object.keys(CAL)) yaz(cal, [0, 0.005, 0.01, 0.03].map((tv) => topla(() => ders({ tv, cal, once: [1, 3], ara: [0.4, 3] }))));
for (const cal of ["darbuka", "tek", "gitar"]) yaz(`${cal}, hoca susunca hemen çalar`, [0, 0.005, 0.01, 0.03].map((tv) => topla(() => ders({ tv, cal, ara: [0.4, 3] }))));
for (const cal of ["darbuka", "gitar"]) yaz(`${cal}, 22-30 sn çalar`, [0, 0.005, 0.01, 0.03].map((tv) => topla(() => ders({ tv, cal, once: [1, 3], calSn: [22, 30], ara: [1, 6] }))));
console.log("soran yokken dakikada yanlış sessizlik: TV", TVL.map((tv) => [0, 1, 2].reduce((t) => t + bos({ tv }) / 3, 0).toFixed(1)).join(" "), "| kesik TV", TVL.map((tv) => [0, 1, 2].reduce((t) => t + bos({ tv, tvd: kesik }) / 3, 0).toFixed(1)).join(" "), "| müzik", Object.keys(CAL).map((muzik) => `${muzik} ${bos({ muzik }).toFixed(1)}`).join(" "), "| fan", bos({ fan: 0.05 }).toFixed(1));
