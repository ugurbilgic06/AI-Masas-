// Gürültü denemelerinin ortak sesleri: 16 kHz, 16 bit, tek kanal; düzeyler rms (0-1). gurultu.mjs ve kapi.mjs kullanır.
import { readFileSync } from "node:fs";

export const HZ = 16000, PARCA = 1600; // 100 ms
export const yol = (ad) => new URL(ad, import.meta.url);
export const pcm = (ad) => {
  const b = readFileSync(yol(ad));
  return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), (v) => v / 32768);
};
export const rms = (x) => Math.sqrt(x.reduce((t, v) => t + v * v, 0) / (x.length || 1));
export const duzeyle = (x, hedef) => {
  const k = hedef / (rms(x) || 1);
  return x.map((v) => v * k);
};
export const b64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), i * 2);
  return b.toString("base64");
};

/** Arkada hiç susmayan konuşma (haber okuyan ses, 22 sn, döner) ve öğrencinin sorusu ("Tığı doğru mu tutuyorum" türünden, 4 sn). */
export const TV = duzeyle(pcm("sesler/haber-tr.pcm"), 0.1);
export const SORU = duzeyle(pcm("../test/uzun/s01.pcm"), 0.1);

/** Aynı anda konuşan altı kişi: aynı kayıt, ayrı yerlerden ve ayrı hızlarda. */
export const KALABALIK = duzeyle(TV.map((_, i) => {
  let t = 0;
  for (let k = 0; k < 6; k++) t += TV[Math.floor(i * (0.88 + 0.05 * k) + k * 3.7 * HZ) % TV.length] * (1 - k * 0.1);
  return t;
}), 0.1);

/** Tekrarlanabilir rastgele sayı (mulberry32): iki denemede aynı gürültü. */
const rastgele = (t) => () => {
  t = (t + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
/** Atölye sesleri. oda: kısık uğultu. dikis: dikiş makinesi, 8 saniye çalışır 4 saniye durur. cekic: saniyede iki vuruş.
 *  zimpara: saniyede iki gidiş geliş. */
export function gurultu(tur, sn, hedef) {
  const r = rastgele(7), n = Math.round(sn * HZ), y = new Float32Array(n);
  let pes = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1, t = i / HZ;
    pes += (w - pes) * 0.12;
    if (tur === "dikis") {
      const calisir = t % 12 < 8 ? 1 : 0.02, igne = (t * 12) % 1; // saniyede 12 batış
      y[i] = calisir * (0.5 * Math.sin(2 * Math.PI * 110 * t) + (igne < 0.25 ? w * 2.2 * (1 - igne * 4) : 0) + pes);
    } else if (tur === "cekic") {
      const v = (t * 2) % 1;
      y[i] = (v < 0.2 ? Math.exp(-v * 30) * (w + Math.sin(2 * Math.PI * 900 * t)) * 3 : 0) + pes * 0.05;
    } else if (tur === "zimpara") y[i] = (w - pes) * (0.15 + Math.abs(Math.sin(2 * Math.PI * t)));
    else y[i] = pes * 1.5 + w * 0.12;
  }
  return duzeyle(y, hedef);
}

/** Sunucunun mikrofon kapısı: deneme yayındakiyle aynı kodu kullanır. */
export function kapiKodu() {
  const kod = readFileSync(yol("../sunucu/worker.js"), "utf8");
  const bas = kod.indexOf("const SESSIZ_PARCA"), son = kod.indexOf("// ---------- öz test");
  return new Function(kod.slice(bas, son) + "return { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi };")();
}
