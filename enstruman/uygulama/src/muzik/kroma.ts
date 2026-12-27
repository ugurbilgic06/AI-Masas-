// Akor tanıma: spektral tepe noktalarından 12 perde sınıflı kroma, akort kaymasına göre düzeltilir ve
// harmonikli akor şablonlarıyla (majör, minör, 7'li...) karşılaştırılır. Akorun adını güvenilir verir; tam dizilişi
// (hangi tel hangi oktavda) vermez. Eksik ya da boğuk tel yalnız başka bir notanın harmoniğiyle karışmayan
// notalarda söylenir.

import { genlikSpektrumu } from "./fft";
import { ARALIKLAR, akorCoz, frekMidi, midiFrek, type AkorTuru } from "./nota";

/** Harmoniklerin yarım ses kayması (1-6. harmonik) ve şablondaki ağırlıkları. */
const HARMONIK = [0, 12, 19, 24, 28, 31];
const AGIRLIK = [1, 0.6, 0.36, 0.22, 0.13, 0.08];

export type KromaSonucu = {
  kroma: Float32Array;
  /** Bulunan genel akort kayması (yarım ses, -0,5..0,5). */
  kayma: number;
  /** Ortalama genlik spektrumu (n/2+1) ve boyu: nota varlığı denetimi için. */
  spektrum: Float32Array;
  n: number;
  /** Tepe sayısı (0 ise sessizlik). */
  tepe: number;
};

type Tepe = { m: number; g: number };

/** x[bas, bit) aralığının kroması. sr: örnekleme hızı. */
export function kromaHesapla(x: Float32Array, sr: number, bas: number, bit: number, fAlt = 65, fUst = 2100): KromaSonucu {
  const uzunluk = Math.max(0, bit - bas);
  const n = uzunluk >= 8192 ? 8192 : uzunluk >= 4096 ? 4096 : 2048;
  const adim = n / 4;
  const baslar: number[] = [];
  if (uzunluk <= n) baslar.push(bas + Math.floor((uzunluk - n) / 2));
  else for (let s = bas; s + n <= bit; s += adim) baslar.push(s);
  const m = n / 2 + 1;
  const ort = new Float32Array(m);
  const sp = new Float32Array(m);
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  const tepeler: Tepe[] = [];
  const kAlt = Math.max(2, Math.floor((fAlt * n) / sr));
  const kUst = Math.min(m - 2, Math.ceil((fUst * n) / sr));
  for (const s of baslar) {
    genlikSpektrumu(x, s, n, sp, re, im);
    let enBuyuk = 0;
    for (let k = kAlt; k <= kUst; k++) if (sp[k] > enBuyuk) enBuyuk = sp[k];
    for (let k = 0; k < m; k++) ort[k] += sp[k] / baslar.length;
    if (enBuyuk <= 1e-7) continue;
    const esik = enBuyuk * 0.004; // −48 dB
    for (let k = kAlt; k <= kUst; k++) {
      const v = sp[k];
      if (v < esik || v <= sp[k - 1] || v < sp[k + 1]) continue;
      // Parabolik ara değer (log genlik).
      const a = Math.log(sp[k - 1] + 1e-12);
      const b = Math.log(v + 1e-12);
      const c = Math.log(sp[k + 1] + 1e-12);
      const payda = a - 2 * b + c;
      const kay = Math.abs(payda) > 1e-9 ? (0.5 * (a - c)) / payda : 0;
      const f = ((k + kay) * sr) / n;
      tepeler.push({ m: frekMidi(f), g: Math.sqrt(v / enBuyuk) });
    }
  }
  // Genel akort kayması: tepelerin yarım sese göre kesirli kısmının dairesel ortalaması.
  let sx = 0;
  let sy = 0;
  for (const p of tepeler) {
    const fr = p.m - Math.round(p.m);
    sx += p.g * Math.cos(2 * Math.PI * fr);
    sy += p.g * Math.sin(2 * Math.PI * fr);
  }
  const kayma = tepeler.length ? Math.atan2(sy, sx) / (2 * Math.PI) : 0;
  const kroma = new Float32Array(12);
  for (const p of tepeler) {
    const mm = p.m - kayma;
    const yakin = Math.round(mm);
    const uzak = Math.abs(mm - yakin);
    const w = Math.cos(Math.PI * uzak) ** 2;
    kroma[((yakin % 12) + 12) % 12] += p.g * w;
  }
  let enb = 0;
  for (let i = 0; i < 12; i++) enb = Math.max(enb, kroma[i]);
  if (enb > 0) for (let i = 0; i < 12; i++) kroma[i] /= enb;
  return { kroma, kayma, spektrum: ort, n, tepe: tepeler.length };
}

const sablonlar = new Map<string, Float32Array>();

/** Akorun harmonikli kroma şablonu (birim uzunlukta). */
export function sablon(kok: number, tur: AkorTuru): Float32Array {
  const anahtar = `${kok}${tur}`;
  let s = sablonlar.get(anahtar);
  if (s) return s;
  s = new Float32Array(12);
  for (const a of ARALIKLAR[tur]) for (let h = 0; h < HARMONIK.length; h++) s[(kok + a + HARMONIK[h]) % 12] += AGIRLIK[h];
  let u = 0;
  for (let i = 0; i < 12; i++) u += s[i] * s[i];
  u = Math.sqrt(u) || 1;
  for (let i = 0; i < 12; i++) s[i] /= u;
  sablonlar.set(anahtar, s);
  return s;
}

function benzerlik(k: Float32Array, s: Float32Array): number {
  let ic = 0;
  let u = 0;
  for (let i = 0; i < 12; i++) {
    ic += k[i] * s[i];
    u += k[i] * k[i];
  }
  return u > 0 ? ic / Math.sqrt(u) : 0;
}

const ADAY_TURLER: AkorTuru[] = ["", "m", "7"];
const HARF = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const akorAdiYaz = (kok: number, tur: AkorTuru) => HARF[((kok % 12) + 12) % 12] + tur;

export type AkorKarari = {
  /** En iyi eşleşen akorun adı (C#m gibi, diyezle). */
  enIyi: string;
  enIyiBenzerlik: number;
  hedefBenzerlik: number;
  /** Hedef akor en iyi eşleşme mi. */
  dogru: boolean;
  /** Kök ve üçlü aynı, yalnız 7'li ses farklı (G ↔ G7). */
  yakin: boolean;
};

/** Kromayı hedef akorla ve olası diğer akorlarla karşılaştırır. */
export function akorKarari(k: Float32Array, hedefAd: string): AkorKarari {
  const hedef = akorCoz(hedefAd);
  const turler = new Set<AkorTuru>(ADAY_TURLER);
  if (hedef) turler.add(hedef.tur);
  let enIyi = "";
  let enIyiB = -1;
  let enIyiKok = -1;
  let enIyiTur: AkorTuru = "";
  for (let kok = 0; kok < 12; kok++)
    for (const tur of turler) {
      const b = benzerlik(k, sablon(kok, tur));
      if (b > enIyiB + 1e-9) {
        enIyiB = b;
        enIyi = akorAdiYaz(kok, tur);
        enIyiKok = kok;
        enIyiTur = tur;
      }
    }
  const hB = hedef ? benzerlik(k, sablon(hedef.kok, hedef.tur)) : 0;
  const dogru = !!hedef && enIyiKok === hedef.kok && enIyiTur === hedef.tur;
  const ucluTur = (t: AkorTuru): string => (t === "7" || t === "maj7" ? "" : t === "m7" ? "m" : t);
  const yakin = !!hedef && !dogru && enIyiKok === hedef.kok && ucluTur(enIyiTur) === ucluTur(hedef.tur);
  return { enIyi, enIyiBenzerlik: enIyiB, hedefBenzerlik: hB, dogru, yakin };
}

/**
 * Akordaki her notanın duyulup duyulmadığı (oktavlı). Başka bir notanın 2-5. harmoniğiyle çakışan notalar
 * denetlenemez (denetlenir: false). zayif: beklenen notanın tepesi diğerlerinin ortancasından 20 dB'den düşük.
 */
export function notaVarligi(spektrum: Float32Array, n: number, sr: number, midiler: number[], kayma = 0): { midi: number; denetlenir: boolean; db: number; zayif: boolean }[] {
  const tepe = (f: number) => {
    const k0 = Math.floor((f * 2 ** (-0.4 / 12) * n) / sr);
    const k1 = Math.ceil((f * 2 ** (0.4 / 12) * n) / sr);
    let v = 0;
    for (let k = Math.max(1, k0); k <= Math.min(spektrum.length - 1, k1); k++) v = Math.max(v, spektrum[k]);
    return v;
  };
  const guc = midiler.map((m) => {
    const f = midiFrek(m + kayma);
    return tepe(f) + 0.5 * tepe(2 * f);
  });
  const denetlenir = midiler.map((m, i) => !midiler.some((o, j) => j !== i && [12, 19, 24, 28].some((h) => Math.abs(o + h - m) < 0.5)) && !midiler.some((o, j) => j !== i && o === m));
  const sirali = [...guc].sort((a, b) => a - b);
  const orta = sirali[Math.floor(sirali.length / 2)] || 1e-9;
  return midiler.map((m, i) => {
    const db = 20 * Math.log10((guc[i] + 1e-12) / (orta + 1e-12));
    return { midi: m, denetlenir: denetlenir[i], db, zayif: denetlenir[i] && db < -20 };
  });
}
