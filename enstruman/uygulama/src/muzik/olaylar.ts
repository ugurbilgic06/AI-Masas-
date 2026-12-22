// Karelerden olaylar: vuruş anları (akı tepeleri), nota parçaları (perdesi sabit bölümler) ve beklenen notalarla
// hizalama (dinamik programlama). Hepsi saf işlev: test/olaylar.test.ts sentez seslerle sınar.

import { frekMidi } from "./nota";
import { EN_AZ, type Kareler } from "./ozellik";

/** Dizinin yüzdelik değeri (0-1). */
export function yuzdelik(x: ArrayLike<number>, n: number, p: number): number {
  if (n <= 0) return 0;
  const a = Array.from({ length: n }, (_, i) => x[i]).sort((u, v) => u - v);
  return a[Math.min(n - 1, Math.max(0, Math.floor(p * (n - 1))))];
}

export function ortanca(a: number[]): number {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export type TepeAyar = {
  /** Eşik payı: yerel ortalama + delta · (akının %98'lik değeri). */
  delta?: number;
  /** İki vuruş arası en az kare (16 ms'lik). */
  enAzAraKare?: number;
  /** Kare enerjisi (RMS). Verilirse tepede enerji en az %25 (≈2 dB) artmalı: süren notanın tını dalgalanması vuruş sayılmaz. */
  enerji?: Float32Array;
  /** Vuruş sayılan en düşük enerji: boştaki hışırtı vuruş sayılmaz. */
  enAzEnerji?: number;
  /**
   * Tınlamanın üstüne gelen yumuşak vuruşta enerji artmaz. Akısı kaydın olağan vuruşunun bu katını aşan tepe enerji
   * artmasa da vuruştur (telli ve klavyelide; yayda ses dalgalandığı için kapalı).
   */
  gucluPay?: number;
};

/** Akı tepeleri (kare sırası), uyarlamalı eşikle. */
export function tepeler(x: Float32Array, bas: number, bit: number, a: TepeAyar = {}): number[] {
  const { delta = 0.12, enAzAraKare = 5, enerji, enAzEnerji = 0, gucluPay = 0 } = a;
  const olcek = Math.max(1e-6, yuzdelik(x.subarray(bas, bit), bit - bas, 0.98));
  const aday: { i: number; artti: boolean }[] = [];
  for (let i = Math.max(bas, 1); i < bit; i++) {
    const v = x[i];
    if (v < olcek * 0.18) continue;
    let enb = true;
    for (let j = Math.max(bas, i - 3); j <= Math.min(bit - 1, i + 3); j++)
      if (x[j] > v || (x[j] === v && j < i)) {
        enb = false;
        break;
      }
    if (!enb) continue;
    let top = 0;
    let say = 0;
    for (let j = Math.max(bas, i - 10); j <= Math.min(bit - 1, i + 3); j++) {
      top += x[j];
      say++;
    }
    if (v < top / say + delta * olcek) continue;
    let artti = true;
    if (enerji) {
      let once = Infinity;
      for (let j = Math.max(bas, i - 4); j < i; j++) once = Math.min(once, enerji[j]);
      let sonra = 0;
      for (let j = i; j <= Math.min(bit - 1, i + 3); j++) sonra = Math.max(sonra, enerji[j]);
      if (sonra < enAzEnerji) continue;
      artti = once === Infinity || sonra >= once * 1.25;
    }
    aday.push({ i, artti });
  }
  const guclu = gucluPay > 0 ? gucluPay * ortanca(aday.filter((y) => y.artti).map((y) => x[y.i])) : 0;
  const sonuc: number[] = [];
  for (const { i, artti } of aday) {
    if (!artti && !(guclu > 0 && x[i] >= guclu)) continue;
    const son = sonuc.length ? sonuc[sonuc.length - 1] : -1e9;
    if (i - son < enAzAraKare) {
      // Vuruştan az önceki zayıf tepe (hışırtı, tele değen parmak) asıl vuruşu yutmasın: üç kat güçlüyse onun yerini alır.
      if (x[i] < 3 * x[son]) continue;
      sonuc.pop();
    }
    sonuc.push(i);
  }
  return sonuc;
}

export type NotaParcasi = {
  /** Başlangıç ve bitiş (sn, AudioContext saati). */
  bas: number;
  bit: number;
  /** Kare aralığı [i0, i1). */
  i0: number;
  i1: number;
  /** Perde (ortanca, kesirli MIDI). */
  midi: number;
  /** Parça içindeki perde oynaması (sent, standart sapma). */
  oynama: number;
  /** Ortalama enerji ve enerjinin değişkenlik katsayısı. */
  guc: number;
  gucOynama: number;
};

export type ParcaAyar = {
  guvenEsik: number;
  /** Gürültü tabanı (RMS); perdeli sayılmak için bunun en az 3 katı enerji gerekir. */
  gurultu: number;
  /** Vuruş anları (kare sırası): aynı perdede yeniden çalınan notayı ayırır. */
  vuruslar: number[];
  /** Oktav sıçramalarını (YIN hatası) komşu karelere göre katlar: telli ve yaylılarda açık. */
  oktavKatla: boolean;
};

/** Kareleri perdesi sabit nota parçalarına böler. */
export function parcalar(k: Kareler, a: ParcaAyar, bas = 0, bit = k.n): NotaParcasi[] {
  const sesli = new Uint8Array(k.n);
  const m = new Float32Array(k.n);
  const enAzRms = Math.max(EN_AZ.nota, a.gurultu * 3);
  for (let i = bas; i < bit; i++) {
    if (k.f0[i] > 0 && k.guven[i] >= a.guvenEsik && k.rms[i] >= enAzRms) {
      sesli[i] = 1;
      m[i] = frekMidi(k.f0[i]);
    }
  }
  if (a.oktavKatla) {
    // Komşu 7 sesli karenin ortancasına göre ±12 sıçramayı katla.
    for (let i = bas; i < bit; i++) {
      if (!sesli[i]) continue;
      const kom: number[] = [];
      for (let j = Math.max(bas, i - 6); j <= Math.min(bit - 1, i + 6); j++) if (j !== i && sesli[j]) kom.push(m[j]);
      if (kom.length < 3) continue;
      const o = ortanca(kom);
      const d = m[i] - o;
      if (Math.abs(Math.abs(d) - 12) < 0.6) m[i] -= 12 * Math.sign(d);
    }
  }
  const vurus = new Set(a.vuruslar);
  const sonuc: NotaParcasi[] = [];
  /** Açık parçanın ilk ve son sesli karesi (-1: açık parça yok). */
  let ilk = -1;
  let son = -1;
  let degisim = 0;
  let degisimBas = -1;
  const kapat = (sonDahil: number) => {
    if (ilk < 0) return;
    const i0 = ilk;
    ilk = -1;
    const v: number[] = [];
    const g: number[] = [];
    for (let i = i0; i <= sonDahil; i++)
      if (sesli[i]) {
        v.push(m[i]);
        g.push(k.rms[i]);
      }
    if (v.length < 4) return;
    // Saldırı anındaki ilk iki kare perdeyi bozmasın.
    const govde = v.length > 6 ? v.slice(2) : v;
    const med = ortanca(govde);
    let ss = 0;
    for (const x of govde) ss += (x - med) ** 2;
    const ort = g.reduce((s, x) => s + x, 0) / g.length;
    let gs = 0;
    for (const x of g) gs += (x - ort) ** 2;
    sonuc.push({
      bas: k.t[i0],
      bit: k.t[sonDahil],
      i0,
      i1: sonDahil + 1,
      midi: med,
      oynama: Math.sqrt(ss / govde.length) * 100,
      guc: ort,
      gucOynama: ort > 0 ? Math.sqrt(gs / g.length) / ort : 0,
    });
  };
  for (let i = bas; i < bit; i++) {
    if (!sesli[i]) {
      if (ilk >= 0 && i - son >= 3) kapat(son);
      continue;
    }
    if (ilk < 0) {
      ilk = i;
      son = i;
      degisim = 0;
      continue;
    }
    // Yeni vuruş: aynı perdede tekrar çalınan nota.
    if ((vurus.has(i) || vurus.has(i - 1)) && i - ilk >= 3) {
      kapat(son);
      ilk = i;
      son = i;
      degisim = 0;
      continue;
    }
    // Perde değişimi: parçanın son 5 sesli karesinin ortancasından 0,6 yarım sesten uzak 3 ardışık kare.
    const yakin: number[] = [];
    for (let j = i - 1; j >= ilk && yakin.length < 5; j--) if (sesli[j]) yakin.push(m[j]);
    if (Math.abs(m[i] - ortanca(yakin)) > 0.6) {
      if (degisim === 0) degisimBas = i;
      degisim++;
      if (degisim >= 3) {
        kapat(degisimBas - 1);
        ilk = degisimBas;
        degisim = 0;
      }
    } else degisim = 0;
    son = i;
  }
  if (ilk >= 0) kapat(son);
  // Aynı perdede, aralarında vuruş olmayan ve çok yakın iki parçayı birleştir.
  const birlesik: NotaParcasi[] = [];
  for (const p of sonuc) {
    const o = birlesik[birlesik.length - 1];
    if (o && Math.round(o.midi) === Math.round(p.midi) && p.i0 - o.i1 <= 2 && !a.vuruslar.some((v) => v >= p.i0 - 1 && v <= p.i0 + 1)) {
      o.bit = p.bit;
      o.i1 = p.i1;
      o.guc = (o.guc + p.guc) / 2;
      continue;
    }
    birlesik.push({ ...p });
  }
  return birlesik;
}

export type Beklenen = { midi: number | null; t: number; sure: number };
export type Eslesme = { b: number; p: number | null; tur: "dogru" | "oktav" | "yanlis" | "eksik" } | { b: null; p: number; tur: "fazla" };

/**
 * Beklenen notaları (t: beklenen başlangıç, sn) duyulan parçalarla sırayı koruyarak eşler.
 * oktavsiz: perde sınıfı yeter (bağlama). oktavTolerans: bir oktav fark "oktav" sayılır (telliler ve yaylılarda YIN
 * hatası olabilir; piyanoda gerçek hata). tolSent: doğru sayılan perde sapması.
 */
export function hizala(beklenen: Beklenen[], duyulan: NotaParcasi[], vurusSn: number, oktavsiz: boolean, tolSent = 50): Eslesme[] {
  const n = beklenen.length;
  const m = duyulan.length;
  const perdeTuru = (b: Beklenen, p: NotaParcasi): "dogru" | "oktav" | "yanlis" => {
    if (b.midi == null) return "yanlis";
    const d = p.midi - b.midi;
    if (Math.abs(d) * 100 <= tolSent) return "dogru";
    let s = d % 12;
    if (s > 6) s -= 12;
    if (s < -6) s += 12;
    if (Math.abs(s) * 100 <= tolSent) return oktavsiz ? "dogru" : "oktav";
    return "yanlis";
  };
  const zamanCeza = (b: Beklenen, p: NotaParcasi) => Math.min(1, Math.abs(p.bas - b.t) / (vurusSn * 2)) * 0.6;
  const C = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const Y = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)); // 1 eşle, 2 eksik, 3 fazla
  for (let i = 1; i <= n; i++) {
    C[i][0] = i;
    Y[i][0] = 2;
  }
  for (let j = 1; j <= m; j++) {
    C[0][j] = j * 0.6;
    Y[0][j] = 3;
  }
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const tur = perdeTuru(beklenen[i - 1], duyulan[j - 1]);
      const e = C[i - 1][j - 1] + (tur === "dogru" ? 0 : tur === "oktav" ? 0.4 : 1.1) + zamanCeza(beklenen[i - 1], duyulan[j - 1]);
      const ek = C[i - 1][j] + 1;
      const fz = C[i][j - 1] + 0.6;
      if (e <= ek && e <= fz) {
        C[i][j] = e;
        Y[i][j] = 1;
      } else if (ek <= fz) {
        C[i][j] = ek;
        Y[i][j] = 2;
      } else {
        C[i][j] = fz;
        Y[i][j] = 3;
      }
    }
  const sonuc: Eslesme[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const y = Y[i][j];
    if (y === 1) {
      sonuc.push({ b: i - 1, p: j - 1, tur: perdeTuru(beklenen[i - 1], duyulan[j - 1]) });
      i--;
      j--;
    } else if (y === 2) {
      sonuc.push({ b: i - 1, p: null, tur: "eksik" });
      i--;
    } else {
      sonuc.push({ b: null, p: j - 1, tur: "fazla" });
      j--;
    }
  }
  return sonuc.reverse();
}

/** Basit doğrusal bağlanım: y = a + b·x. */
export function dogru(x: number[], y: number[]): { a: number; b: number } {
  const n = x.length;
  if (n < 2) return { a: y[0] ?? 0, b: 1 };
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  const b = sxx > 0 ? sxy / sxx : 1;
  return { a: my - b * mx, b };
}
