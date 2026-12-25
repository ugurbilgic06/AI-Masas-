// Ses denemelerinin ortak araçları (gosterim-sonrasi.mjs, kapi.mjs): örnek sesler, üretilen gitar ve sunucunun mikrofon kapısı.
import { readFileSync } from "node:fs";

const yol = (ad) => new URL(ad, import.meta.url);
export const PARCA_ORNEK = 1600; // 100 ms, 16 kHz

/** WAV dosyasının PCM16 bölümü. */
export function wavVerisi(b) {
  let i = 12;
  while (b.toString("latin1", i, i + 4) !== "data") i += 8 + b.readUInt32LE(i + 4);
  return b.subarray(i + 8, i + 8 + b.readUInt32LE(i + 4));
}
/** sorular/ içindeki ses: .wav ya da ham .pcm (16 kHz, 16 bit, tek kanal). */
export const sesOku = (ad) => {
  const b = readFileSync(yol("sorular/" + ad));
  return ad.endsWith(".wav") ? wavVerisi(b) : b;
};
export const dalga = (pcm) => Float32Array.from({ length: pcm.length >> 1 }, (_, i) => pcm.readInt16LE(i * 2) / 32768);
/** Dalgayı rms 1 düzeyine getirir; karıştırırken istenen düzeyle çarpılır. */
export function duzeyle(x) {
  const k = 1 / (Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length) || 1);
  return x.map((v) => v * k);
}
/** Gitar arpeji (Karplus-Strong), sn saniye: Sol, Do, Re, Mi minör akorları, saniyede dört tel. */
export function gitar(sn) {
  const HZ = 16000, y = new Float32Array(sn * HZ);
  const akorlar = [[98, 146.8, 196, 293.7], [130.8, 164.8, 261.6, 329.6], [146.8, 220, 293.7, 370], [82.4, 164.8, 246.9, 329.6]];
  for (let v = 0; v * 0.25 < sn; v++) {
    const hz = akorlar[Math.floor(v / 8) % 4][[0, 2, 1, 3][v % 4]], boy = Math.round(HZ / hz), tel = Float32Array.from({ length: boy }, () => Math.random() * 2 - 1);
    for (let i = 0, a = Math.round(v * 0.25 * HZ); i < HZ * 1.5 && a + i < y.length; i++) {
      const j = i % boy;
      y[a + i] += tel[j];
      tel[j] = 0.498 * (tel[j] + tel[(j + 1) % boy]);
    }
  }
  return duzeyle(y);
}
/** Sunucudaki mikrofon kapısının kendisi (sunucu/worker.js): deneme yayına girecek kodu kullanır. */
export function kapiKodu() {
  const w = readFileSync(yol("../sunucu/worker.js"), "utf8");
  return new Function(w.slice(w.indexOf("const SESSIZ_PARCA"), w.indexOf("// ---------- öz test")) + "return { mikrofonKapisi, SESSIZ_PARCA, pcmDuzeyi };")();
}
