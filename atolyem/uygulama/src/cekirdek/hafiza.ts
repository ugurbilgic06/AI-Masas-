// Hoca hafızası (2.0): her projenin son dersinden kısa bir not. Yalnız bu telefonda durur; her bağlanmada derse
// bağlam olarak gider (hoca kaldığınız yeri bilir), sunucu saklamaz. Hesap > "Hafızayı sil", "Verilerimi sil" ve
// projeyi baştan başlatmak notu siler. Not: hocanın son sözleri, ekrandaki son not, sayaç ve adımı, ders sayısı.

export type Hafiza = {
  /** Son güncelleme (ms): bir sonraki derste "son ders ne zamandı" buradan hesaplanır. */
  t: number;
  /** Hocanın son sözleri, en yenisi sonda (en çok SATIR_SAYISI, her biri en çok SATIR_UZUNLUK karakter). */
  satirlar: string[];
  /** Ekrandaki son not (ör. "3. tur: 18 ilmek"). */
  not?: string;
  /** Sayaç ve ait olduğu adım: yalnız aynı adımda geri yüklenir. */
  sayac?: { adim: number; sira?: number; ilmek?: number };
  /** Bu projede hocanın bağlandığı ders sayısı. */
  ders: number;
  /** Son dersin bitiş kodu (ör. arka_plan). */
  kod?: string;
};

const ANAHTAR = "atolyem-hafiza";
export const SATIR_SAYISI = 8;
export const SATIR_UZUNLUK = 220;
export const NOT_UZUNLUK = 160;
/** Sunucuya giden özetin üst sınırı (sunucu da 1500'de keser). */
export const OZET_UZUNLUK = 1400;
/** En çok bu kadar projenin notu tutulur; fazlası en eskiden silinir. */
const EN_COK = 60;
/** Bu süre içinde aynı projeye dönülürse ders sürüyor sayılır: hoca selamlamadan kaldığı yerden devam eder. */
export const DONUS_MS = 30 * 60_000;

type Depo = Record<string, Hafiza>;

function oku(): Depo {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) || "{}");
    return d && typeof d === "object" && !Array.isArray(d) ? d : {};
  } catch {
    return {};
  }
}

function yaz(d: Depo) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(d));
  } catch {
    // Depo doluysa not bu derste bellekte kalır.
  }
}

const gecerli = (h: unknown): h is Hafiza =>
  !!h && typeof h === "object" && typeof (h as Hafiza).t === "number" && Array.isArray((h as Hafiza).satirlar);

export function hafizaOku(id: string): Hafiza | null {
  const h = oku()[id];
  return gecerli(h) ? h : null;
}

export function hafizaYaz(id: string, h: Hafiza) {
  const d = oku();
  d[id] = {
    ...h,
    satirlar: h.satirlar.map((s) => kisalt(s, SATIR_UZUNLUK)).filter(Boolean).slice(-SATIR_SAYISI),
    ...(h.not ? { not: kisalt(h.not, NOT_UZUNLUK) } : {}),
  };
  const fazla = Object.keys(d).length - EN_COK;
  if (fazla > 0) {
    const eski = Object.entries(d)
      .sort((a, b) => (a[1]?.t ?? 0) - (b[1]?.t ?? 0))
      .slice(0, fazla);
    for (const [k] of eski) delete d[k];
  }
  yaz(d);
}

/** Tek projenin ya da (id yoksa) bütün notları siler. */
export function hafizaSil(id?: string) {
  if (id == null) {
    try {
      localStorage.removeItem(ANAHTAR);
    } catch {}
    return;
  }
  const d = oku();
  if (!(id in d)) return;
  delete d[id];
  yaz(d);
}

export const hafizaVarMi = () => Object.keys(oku()).length > 0;

export function kisalt(metin: string, n: number): string {
  const s = String(metin || "").replace(/\s+/g, " ").trim();
  return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…";
}

export type OzetEtiket = { not: (s: string) => string; hoca: string };
export const ETIKET_TR: OzetEtiket = { not: (s) => `Ekrandaki son not: "${s}"`, hoca: "Hoca: " };
export const ETIKET_EN: OzetEtiket = { not: (s) => `Last note on screen: "${s}"`, hoca: "Teacher: " };

/**
 * Sunucuya giden kısa özet: ekrandaki son not ve hocanın son sözleri. Sınırı aşarsa en eski sözler düşer.
 * Satırlar "Hoca: …" biçiminde saklanır; dil değiştiyse etiket yine de anlaşılır kalır.
 */
export function ozetMetni(satirlar: string[], not: string | null | undefined, e: OzetEtiket = ETIKET_TR): string {
  const bas = not ? [e.not(kisalt(not, NOT_UZUNLUK))] : [];
  const son = satirlar.map((s) => kisalt(s, SATIR_UZUNLUK)).filter(Boolean).slice(-SATIR_SAYISI);
  const metin = () => [...bas, ...son].join("\n");
  while (son.length && metin().length > OZET_UZUNLUK) son.shift();
  return metin().slice(0, OZET_UZUNLUK);
}

/** Hocanın sözünün etiketsiz hâli (ekranda göstermek için). */
export const sozAl = (satir: string) => satir.replace(/^(Hoca|Teacher):\s*/, "");
