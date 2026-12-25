// YIN perde bulucu (de Cheveigné ve Kawahara, 2002). Tek ses için: nota, akort, bulma ve ritim alıştırmaları.
// Telefonda dinleme testinde (NSynth, 16 kHz) gitar, bas, keman ve piyano tek notalarında %94-100 doğru buldu.

export type Perde = {
  /** Temel frekans (Hz); ses perdeli değilse 0. */
  f0: number;
  /** 0-1: 1'e yakın = temiz periyodik ses (1 - YIN'in en düşük farkı). */
  guven: number;
};

/**
 * buf: pencere (ör. 1024 ya da 2048 örnek), sr: örnekleme hızı. fmin pencerenin yarısından uzun periyot istemez.
 * pay: en derin çukura bu kadar yakın en kısa periyot seçilir. d: yeniden kullanılan çalışma dizisi (buf.length/2 + 2).
 */
export function yin(buf: Float32Array, sr: number, fmin = 40, fmax = 2000, pay = 0.1, d?: Float32Array): Perde {
  const N = buf.length;
  const tauMax = Math.min(Math.floor(sr / fmin), Math.floor(N / 2));
  const tauMin = Math.max(2, Math.floor(sr / fmax));
  const W = N - tauMax;
  if (W < 32 || tauMax <= tauMin + 2) return { f0: 0, guven: 0 };
  const dd = d && d.length >= tauMax + 2 ? d : new Float32Array(tauMax + 2);
  dd[0] = 1;
  let toplam = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) {
      const x = buf[j] - buf[j + tau];
      s += x * x;
    }
    toplam += s;
    dd[tau] = toplam > 0 ? (s * tau) / toplam : 1;
  }
  // Çukurlar (yerel en düşükler). Klasik YIN eşik altındaki ilk çukuru seçer; bu, güçlü ikinci harmonikte bir oktav
  // tiz, titreşimli yaylıda bir oktav pes hataya yol açar. Burada en derin çukura "pay" kadar yakın olan en kısa
  // periyot seçilir: iki hatayı da azaltır (NSynth ölçümü: test/olcum).
  let enDerin = Infinity;
  let enDerinTau = -1;
  for (let tau = tauMin; tau < tauMax; tau++) {
    const v = dd[tau];
    if (v <= dd[tau - 1] && v <= dd[tau + 1] && v < enDerin) {
      enDerin = v;
      enDerinTau = tau;
    }
  }
  if (enDerinTau < 0) {
    for (let tau = tauMin; tau <= tauMax; tau++)
      if (dd[tau] < enDerin) {
        enDerin = dd[tau];
        enDerinTau = tau;
      }
  }
  let tau = enDerinTau;
  for (let t = tauMin; t < enDerinTau; t++) {
    if (dd[t] <= dd[t - 1] && dd[t] <= dd[t + 1] && dd[t] < enDerin + pay) {
      tau = t;
      break;
    }
  }
  if (tau < 1) return { f0: 0, guven: 0 };
  const deger = dd[tau];
  // Parabolik ara değer: normalize edilmemiş fark işlevi üzerinde (daha az sapmalı, makaledeki öneri).
  let kesin = tau;
  if (tau > 1 && tau < tauMax) {
    const fark = (t: number) => {
      let s = 0;
      for (let j = 0; j < W; j++) {
        const x = buf[j] - buf[j + t];
        s += x * x;
      }
      return s;
    };
    const a = fark(tau - 1);
    const b = fark(tau);
    const c = fark(tau + 1);
    const payda = a - 2 * b + c;
    if (Math.abs(payda) > 1e-12) kesin = tau + Math.max(-1, Math.min(1, (a - c) / (2 * payda)));
  }
  const guven = Math.max(0, Math.min(1, 1 - deger));
  return { f0: kesin > 0 ? sr / kesin : 0, guven };
}

/** Kare enerjisi (RMS). */
export function rms(buf: Float32Array, bas = 0, bit = buf.length): number {
  let e = 0;
  for (let i = bas; i < bit; i++) e += buf[i] * buf[i];
  return Math.sqrt(e / Math.max(1, bit - bas));
}
