// Örnek çalma ve metronom için ses üretimi (saf işlevler: hem Web Audio'da hem testlerde kullanılır).
// Telli: Karplus-Strong. Piyano: kısmi seslerle (hafif uyumsuzluk). Yaylı: testere dişi kısmiler + vibrato.

import { midiFrek } from "./nota";

export type Tini = "telli" | "bas" | "piyano" | "yayli" | "baglama" | "ukulele";

export function tiniBul(enstId?: string, aile?: string): Tini {
  if (enstId === "bas-gitar") return "bas";
  if (enstId === "baglama") return "baglama";
  if (enstId === "ukulele") return "ukulele";
  if (aile === "klavyeli") return "piyano";
  if (aile === "yayli") return "yayli";
  return "telli";
}

/** Tekrarlanabilir rastgele (testlerde aynı ses). */
function rastgele(tohum: number) {
  let s = tohum >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 0xffffffff) * 2 - 1;
  };
}

function karplus(f: number, sure: number, sr: number, kalicilik: number, parlaklik: number, tohum: number): Float32Array {
  const n = Math.floor(sure * sr);
  const y = new Float32Array(n);
  // Ortalama süzgeci yarım örnek gecikme ekler: gecikme = sr/f - 0,5 (kesirli kısım doğrusal ara değerle).
  const gecikme = Math.max(2, sr / f - 0.5);
  const L = Math.ceil(gecikme) + 2;
  const hat = new Float32Array(L);
  const r = rastgele(tohum);
  // Başlangıç gürültüsü: parlaklık düşükse bir kez yumuşatılır.
  let onceki = 0;
  for (let i = 0; i < L; i++) {
    const v = r();
    hat[i] = parlaklik * v + (1 - parlaklik) * onceki;
    onceki = hat[i];
  }
  let yaz = 0;
  let son = 0;
  for (let i = 0; i < n; i++) {
    const okuF = yaz - gecikme;
    const o = ((okuF % L) + L) % L;
    const a = Math.floor(o);
    const fr = o - a;
    const v = hat[a] * (1 - fr) + hat[(a + 1) % L] * fr;
    const yeni = kalicilik * 0.5 * (v + son);
    son = v;
    hat[yaz % L] = yeni;
    yaz++;
    y[i] = v;
  }
  return y;
}

/** Bir notanın sesi (tepe ~guc). sure: saniye. */
export function notaSesi(midi: number, sure: number, sr: number, tini: Tini, guc = 0.6, tohum = 7): Float32Array {
  const f = midiFrek(midi);
  const n = Math.max(1, Math.floor(sure * sr));
  let y: Float32Array;
  if (tini === "piyano") {
    y = new Float32Array(n);
    const B = 0.0004;
    for (let k = 1; k <= 14; k++) {
      const fk = f * k * Math.sqrt(1 + B * k * k);
      if (fk > sr * 0.45) break;
      const a = 1 / k ** 1.3;
      const sonum = 1.2 + 0.9 * k + f / 300;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        y[i] += a * Math.exp(-sonum * t) * Math.sin(2 * Math.PI * fk * t);
      }
    }
  } else if (tini === "yayli") {
    y = new Float32Array(n);
    let faz = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const vib = t > 0.3 ? Math.sin(2 * Math.PI * 5.5 * t) * 0.006 : 0;
      faz += (2 * Math.PI * f * (1 + vib)) / sr;
      let v = 0;
      for (let k = 1; k <= 12; k++) {
        if (f * k > sr * 0.45) break;
        v += Math.sin(k * faz) / k;
      }
      y[i] = v * 0.6;
    }
    // Yay girişi ve bitişi.
    const giris = Math.min(n, Math.floor(0.08 * sr));
    const cikis = Math.min(n, Math.floor(0.06 * sr));
    for (let i = 0; i < giris; i++) y[i] *= i / giris;
    for (let i = 0; i < cikis; i++) y[n - 1 - i] *= i / cikis;
  } else {
    const ayar: Record<string, [number, number]> = { telli: [0.996, 0.85], bas: [0.998, 0.55], ukulele: [0.992, 0.8], baglama: [0.993, 0.95] };
    const [kal, par] = ayar[tini] ?? ayar.telli;
    y = karplus(f, sure, sr, kal, par, tohum);
    if (tini === "baglama") {
      // Çift tel: 4 sent kalın ikinci tel.
      const z = karplus(f * 2 ** (4 / 1200), sure, sr, kal, par, tohum + 101);
      for (let i = 0; i < n; i++) y[i] = 0.6 * y[i] + 0.6 * z[i];
    }
  }
  // Normalize ve sonda kısa sönüm.
  let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(y[i]));
  const k = m > 0 ? guc / m : 0;
  const son = Math.min(n, Math.floor(0.02 * sr));
  for (let i = 0; i < n; i++) y[i] *= k * (i >= n - son ? (n - i) / son : 1);
  return y;
}

/** Tel tel akor vuruşu: A (aşağı) kalından inceye, Y (yukarı) inceden kalına. */
export function akorSesi(midiler: number[], sure: number, sr: number, tini: Tini, yon: string, guc = 0.6, aralikMs = 14, tohum = 11): Float32Array {
  const n = Math.floor(sure * sr);
  const y = new Float32Array(n);
  const sira = yon === "Y" ? [...midiler].reverse() : midiler;
  sira.forEach((m, i) => {
    const bas = tini === "piyano" ? 0 : Math.floor((i * aralikMs * sr) / 1000);
    const s = notaSesi(m, Math.max(0.05, sure - bas / sr), sr, tini, 1, tohum + i * 17);
    for (let j = 0; j < s.length && bas + j < n; j++) y[bas + j] += s[j];
  });
  let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(y[i]));
  if (m > 0) for (let i = 0; i < n; i++) y[i] *= guc / m;
  return y;
}

/** Metronom tıkı: dar bantlı (3,6 kHz; ölçü başı 4,2 kHz) kısa ton. Dinlemede perde ve enerji 1,9 kHz alçak
 *  geçirenden geçtiği için tık notaya ya da vuruşa karışmaz; sayım tıkları cihaz gecikmesini ölçmeye yarar. */
export function tikSesi(sr: number, vurgulu: boolean, guc = 0.5): Float32Array {
  const f = vurgulu ? 4200 : 3600;
  const n = Math.floor(0.09 * sr);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const zarf = Math.min(1, t / 0.0015) * Math.exp(-t / 0.022);
    y[i] = guc * zarf * Math.sin(2 * Math.PI * f * t);
  }
  return y;
}

/** y'yi hedefin bas (örnek) konumuna ekler. */
export function ekle(hedef: Float32Array, y: Float32Array, bas: number) {
  for (let i = 0; i < y.length; i++) {
    const k = bas + i;
    if (k >= 0 && k < hedef.length) hedef[k] += y[i];
  }
}
