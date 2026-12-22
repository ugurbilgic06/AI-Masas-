// metinler: değerler
// I Ching (Yijing, Değişimler Kitabı): üç madeni parayla altı atış. Her atış bir çizgi: 6 değişen yin,
// 7 yang, 8 yin, 9 değişen yang (yazı 3, tura 2 sayılır). Çizgiler alttan üste. Altıgram numarası King Wen
// sırasıyla; değişen çizgiler varsa ikinci (dönüşen) altıgram da çıkar.

export type Cizgi = 6 | 7 | 8 | 9;

/** Üçlü (trigram) sırası: Qian, Zhen, Kan, Gen, Kun, Xun, Li, Dui. Çizgiler alttan üste, 1 yang. */
const UCLULER = ["111", "100", "010", "001", "000", "011", "101", "110"];
export const UCLU_ADLARI = ["heaven", "thunder", "water", "mountain", "earth", "wind", "fire", "lake"] as const;

// King Wen tablosu: satır üst üçlü, sütun alt üçlü (yukarıdaki sırayla).
const TABLO = [
  [1, 25, 6, 33, 12, 44, 13, 10],
  [34, 51, 40, 62, 16, 32, 55, 54],
  [5, 3, 29, 39, 8, 48, 63, 60],
  [26, 27, 4, 52, 23, 18, 22, 41],
  [11, 24, 7, 15, 2, 46, 36, 19],
  [9, 42, 59, 53, 20, 57, 37, 61],
  [14, 21, 64, 56, 35, 50, 30, 38],
  [43, 17, 47, 31, 45, 28, 49, 58],
];

/** Wilhelm'in adları. 38 orada "Opposition"; o sözcük karşıt açının anahtarı olduğundan burada "Estrangement". */
export const ALTIGRAM_ADLARI = [
  "", "The Creative", "The Receptive", "Difficulty at the Beginning", "Youthful Folly", "Waiting", "Conflict", "The Army", "Holding Together",
  "Small Taming", "Treading", "Peace", "Standstill", "Fellowship", "Great Possession", "Modesty", "Enthusiasm", "Following",
  "Work on What Has Been Spoiled", "Approach", "Contemplation", "Biting Through", "Grace", "Splitting Apart", "Return", "Innocence",
  "Great Taming", "Nourishment", "Great Exceeding", "The Abysmal Water", "The Clinging Fire", "Influence", "Duration", "Retreat",
  "Great Power", "Progress", "Darkening of the Light", "The Family", "Estrangement", "Obstruction", "Deliverance", "Decrease", "Increase",
  "Breakthrough", "Coming to Meet", "Gathering Together", "Pushing Upward", "Oppression", "The Well", "Revolution", "The Cauldron",
  "The Arousing Thunder", "Keeping Still", "Development", "The Marrying Maiden", "Abundance", "The Wanderer", "The Gentle Wind",
  "The Joyous Lake", "Dispersion", "Limitation", "Inner Truth", "Small Exceeding", "After Completion", "Before Completion",
];

const yangMi = (c: Cizgi) => c === 7 || c === 9;
const degisen = (c: Cizgi) => c === 6 || c === 9;

/** Değişen çizgiler dönünce çıkan altıgramın çizgileri. */
export const donusenCizgiler = (c: Cizgi[]): Cizgi[] => c.map((x) => (x === 6 ? 7 : x === 9 ? 8 : x));

/** Altı yang/yin değerinden (alttan üste) altıgram numarası. */
export function altigramNo(yang: boolean[]): number {
  const s = yang.map((y) => (y ? "1" : "0")).join("");
  const alt = UCLULER.indexOf(s.slice(0, 3));
  const ust = UCLULER.indexOf(s.slice(3, 6));
  return TABLO[ust][alt];
}

/** Unicode altıgram simgesi (䷀...). */
export const altigramSimgesi = (no: number) => String.fromCodePoint(0x4dc0 + no - 1);

export type Altigram = {
  no: number;
  ad: string;
  /** Değişen çizgilerin sırası (1 = en alt). */
  degisenler: number[];
  /** Değişen çizgi varsa dönüşen altıgram. */
  donusen: { no: number; ad: string } | null;
  ust: (typeof UCLU_ADLARI)[number];
  alt: (typeof UCLU_ADLARI)[number];
};

export function altigram(cizgiler: Cizgi[]): Altigram {
  if (cizgiler.length !== 6) throw new Error("altı çizgi gerekir");
  const yang = cizgiler.map(yangMi);
  const no = altigramNo(yang);
  const degisenler = cizgiler.map((c, i) => (degisen(c) ? i + 1 : 0)).filter(Boolean);
  const donusenNo = degisenler.length ? altigramNo(cizgiler.map((c) => (degisen(c) ? !yangMi(c) : yangMi(c)))) : 0;
  const s = yang.map((y) => (y ? "1" : "0")).join("");
  return {
    no,
    ad: ALTIGRAM_ADLARI[no],
    degisenler,
    donusen: donusenNo ? { no: donusenNo, ad: ALTIGRAM_ADLARI[donusenNo] } : null,
    alt: UCLU_ADLARI[UCLULER.indexOf(s.slice(0, 3))],
    ust: UCLU_ADLARI[UCLULER.indexOf(s.slice(3, 6))],
  };
}

/** Uygulamanın attığı üç para (fiziksel paran yoksa): 3 = yazı, 2 = tura. */
export function paraAt(rastgele: () => number = Math.random): Cizgi {
  let toplam = 0;
  for (let i = 0; i < 3; i++) toplam += rastgele() < 0.5 ? 3 : 2;
  return toplam as Cizgi;
}

/** Rehbere giden kısa özet: "Hexagram 11 Peace (earth over heaven); changing lines 2, 5 → 8 Holding Together". */
export function altigramOzeti(a: Altigram): string {
  const d = a.degisenler.length ? `; changing lines ${a.degisenler.join(", ")} → hexagram ${a.donusen!.no} ${a.donusen!.ad}` : "; no changing lines";
  return `Hexagram ${a.no} ${a.ad} (${a.ust} over ${a.alt})${d}`;
}
