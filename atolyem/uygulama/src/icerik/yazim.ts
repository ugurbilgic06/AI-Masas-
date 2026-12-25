// Paketteki İngilizce katalog, atölye ve akış metinleri İngiliz yazımıyla yazılıdır; ABD yazımına sunucu çevirir. İlk
// açılışta (sunucu yanıt verene kadar ya da internetsizken) aynı çeviri burada yapılır. Liste sunucudakinin aynısıdır
// (sunucu/worker.js US_YAZIM, US_ATLA); test/yazim.test.ts ikisini karşılaştırır.

const US_YAZIM: [RegExp, string | ((m: string, ...g: string[]) => string)][] = [
  [/colour/g, "color"],
  [/Colour/g, "Color"],
  [/jewellery/g, "jewelry"],
  [/Jewellery/g, "Jewelry"],
  [/\b([Cc])entr(e|es|ed|ing)\b/g, (m, c, e) => c + "ent" + ({ e: "er", es: "ers", ed: "ered", ing: "ering" } as Record<string, string>)[e]],
  [/\b([Aa])nticlockwise\b/g, (m, a) => (a === "A" ? "C" : "c") + "ounterclockwise"],
  [/\b([Tt])ravell(ing|ed|er|ers)\b/g, "$1ravel$2"],
  [/\b([Gg])rey(s?)\b/g, "$1ray$2"],
  [/\b((?:[Mm]illi|[Cc]enti|[Kk]ilo)?)([Mm])etre(s?)\b/g, "$1$2eter$3"],
  [/\b(milli|centi|kilo)metre/g, "$1meter"],
  [/\b([Bb])aking paper\b/g, (m, b) => (b === "B" ? "P" : "p") + "archment paper"],
  [/\b([Mm])um(s?)\b/g, "$1om$2"],
  [/\b([Ff])avour/g, "$1avor"],
  [/\b([Oo])rganis(e|ed|es|er|ers|ing)\b/g, "$1rganiz$2"],
  [/\b([Tt])owards\b/g, "$1oward"],
  [/\b([Pp])ractis(e|ed|es|ing)\b/g, "$1ractic$2"],
  [/\b([Mm])ould(s|ed|ing)?\b/g, "$1old$2"],
  [/\b([Ff])ibre(s?)\b/g, "$1iber$2"],
  [/\b([Aa])luminium\b/g, "$1luminum"],
  [/\b([Cc])osy\b/g, "$1ozy"],
  [/\b([Ww])hilst\b/g, "$1hile"],
  // 2.1 dikiş: İngiltere'deki overlocker ve viscose ABD'de serger ve rayon
  [/\b([Oo])verlocker(s?)\b/g, (m, o, s) => (o === "O" ? "S" : "s") + "erger" + s],
  [/\b([Vv])iscose\b/g, (m, v) => (v === "V" ? "R" : "r") + "ayon"],
  [/\b([Cc])ushion pad(s?)\b/g, (m, c, s) => (c === "C" ? "P" : "p") + "illow form" + s],
  [/(?<!pin )\b([Cc])ushion(s?)\b/g, (m, c, s) => (c === "C" ? "P" : "p") + "illow" + s],
];
/** Kimlik ve kod alanları (ör. proje kimliği "kil-mumluk", seviye kodu) olduğu gibi kalır. */
const US_ATLA = new Set(["id", "proje", "atolye", "kategori", "etiket", "renk", "ne", "seviye", "eklendi", "dal", "kaynak_id", "renkler", "satirlar", "durum", "tur"]);

export const usMetin = (x: string): string => US_YAZIM.reduce((m, [a, b]) => m.replace(a, b as string), x);

export function usYazim<T>(v: T, anahtar = ""): T {
  if (US_ATLA.has(anahtar) && (typeof v !== "object" || v === null || (Array.isArray(v) && v.every((x) => typeof x !== "object")))) return v;
  if (typeof v === "string") return usMetin(v) as T;
  if (Array.isArray(v)) return v.map((x) => usYazim(x)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, usYazim(x, k)])) as T;
  return v;
}
