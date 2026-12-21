// Keşfet ve koleksiyonlarda renk alanları (Astra A yönü): her bölge, hedef ve hızlı seçimin bir aile rengi
// ve köşede bir aile resmi (ya da çizgi simge) vardır. Renkler temel.css'teki --aile-* belirteçleridir.
import type { SimgeAdi } from "./simgeler";

/** Bölge kutusunun renk alanı ve köşedeki aile resmi. */
export const BOLGE_ALAN: Record<string, { alan: string; resim: string }> = {
  anadolu: { alan: "tahta", resim: "telli" },
  arap: { alan: "yayli", resim: "davul" },
  iran: { alan: "kamisli", resim: "yayli" },
  "guney-asya": { alan: "telli", resim: "telli" },
  cin: { alan: "bakir", resim: "yayli" },
  "japonya-kore": { alan: "klavyeli", resim: "tahta" },
  "guneydogu-asya": { alan: "ezgili", resim: "ezgili" },
  avrupa: { alan: "tahta", resim: "klavyeli" },
  latin: { alan: "davul", resim: "davul" },
  afrika: { alan: "bakir", resim: "ezgili" },
  "kuzey-amerika": { alan: "ses", resim: "telli" },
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
