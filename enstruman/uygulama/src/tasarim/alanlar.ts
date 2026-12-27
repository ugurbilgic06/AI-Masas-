// Keşfet ve koleksiyonlarda renk alanları: her bölge, hedef ve hızlı seçimin bir aile rengi
// ve köşede bir aile resmi (ya da çizgi simge) vardır. Renkler temel.css'teki --aile-* belirteçleridir.
import type { SimgeAdi } from "./simgeler";

export const AILE_CALGISI: Record<string, string> = {
  telli: "baglama", yayli: "keman", klavyeli: "piyano", kamisli: "akordeon", tahta: "ney",
  bakir: "trompet", davul: "darbuka", ezgili: "kalimba", ses: "san",
};

export const ULKE_CALGISI: Record<string, string> = { TR: "baglama", JP: "shamisen", BR: "cavaquinho" };

/** Bölge kutusunun renk alanı ve çalgısı. */
export const BOLGE_ALAN: Record<string, { alan: string; resim: string }> = {
  anadolu: { alan: "tahta", resim: "baglama" },
  arap: { alan: "yayli", resim: "ud" },
  iran: { alan: "kamisli", resim: "tar" },
  "guney-asya": { alan: "telli", resim: "sitar" },
  cin: { alan: "bakir", resim: "erhu" },
  "japonya-kore": { alan: "klavyeli", resim: "shamisen" },
  "guneydogu-asya": { alan: "ezgili", resim: "angklung" },
  avrupa: { alan: "tahta", resim: "piyano" },
  latin: { alan: "davul", resim: "cavaquinho" },
  afrika: { alan: "bakir", resim: "kora" },
  "kuzey-amerika": { alan: "ses", resim: "banjo" },
};

/** Hedef kutusunun simgesi (aile resmi ya da çizgi simge) ve koleksiyon başlığının renk alanı. */
export const HEDEF_ALAN: Record<string, { alan: string; aile?: string; simge?: SimgeAdi }> = {
  eslik: { alan: "telli", aile: "telli" },
  grup: { alan: "ses", aile: "ses" },
  klasik: { alan: "yayli", aile: "yayli" },
  halk: { alan: "tahta", aile: "telli" },
  caz: { alan: "bakir", aile: "bakir" },
  rahat: { alan: "ezgili", simge: "dalga" },
  ritim: { alan: "davul", aile: "davul" },
};

/** Hızlı seçim koleksiyonlarının renk alanı. */
export const HIZLI_ALAN: Record<string, string> = {
  tam: "telli",
  kolay: "ezgili",
  uygun: "bakir",
  sessiz: "klavyeli",
  yukselen: "kamisli",
};
