// Tek dokunuşla alışveriş: ülkeye göre marketler ve arama adresleri. Saf işlevler.
//
// Arama adresleri 21 Ara 2026'da denendi: hepsi aranan malzemenin sonuç sayfasını açıyor. Getir'in sitesi her
// ziyaretçiye robot denetimi gösterdiği için eklenmedi. Instacart'ta bütün liste tek sayfada açılabilir: bunu
// sunucu yapar (Instacart Developer Platform anahtarı kayıtlıysa, /api/sepet); anahtar yoksa malzeme malzeme aranır.

export type MarketKimligi = "migros" | "migros-hemen" | "carrefoursa" | "sok" | "a101" | "instacart" | "tesco" | "carrefour-fr";

export type Market = {
  id: MarketKimligi;
  /** Marka adı (çevrilmez). */
  ad: string;
  /** ISO 3166 ülke kodları. */
  ulkeler: readonly string[];
  /** Aramanın dili: "tr" ise tarifin Türkçe malzeme adı aranır, değilse ekrandaki ad. */
  dil: string;
  ara: (sorgu: string) => string;
  /** Bütün liste tek sayfada açılabilir (sunucu anahtarı varsa). */
  liste?: true;
};

const k = encodeURIComponent;

export const MARKETLER: readonly Market[] = [
  { id: "migros", ad: "Migros", ulkeler: ["TR"], dil: "tr", ara: (s) => `https://www.migros.com.tr/arama?q=${k(s)}` },
  { id: "migros-hemen", ad: "Migros Hemen", ulkeler: ["TR"], dil: "tr", ara: (s) => `https://www.migros.com.tr/hemen/arama?q=${k(s)}` },
  { id: "carrefoursa", ad: "CarrefourSA", ulkeler: ["TR"], dil: "tr", ara: (s) => `https://www.carrefoursa.com/search/?text=${k(s)}` },
  { id: "sok", ad: "Cepte Şok", ulkeler: ["TR"], dil: "tr", ara: (s) => `https://www.sokmarket.com.tr/arama?q=${k(s)}` },
  { id: "a101", ad: "A101", ulkeler: ["TR"], dil: "tr", ara: (s) => `https://www.a101.com.tr/arama?k=${k(s)}` },
  { id: "instacart", ad: "Instacart", ulkeler: ["US", "CA"], dil: "en", ara: (s) => `https://www.instacart.com/store/s?k=${k(s)}`, liste: true },
  { id: "tesco", ad: "Tesco", ulkeler: ["GB"], dil: "en", ara: (s) => `https://www.tesco.com/groceries/en-GB/search?query=${k(s)}` },
  { id: "carrefour-fr", ad: "Carrefour", ulkeler: ["FR"], dil: "fr", ara: (s) => `https://www.carrefour.fr/s?q=${k(s)}` },
];

/** Ülkedeki marketler (sıra: ilk seçenek varsayılandır). */
export const ulkeMarketleri = (ulke: string | null): Market[] => (ulke ? MARKETLER.filter((x) => x.ulkeler.includes(ulke)) : []);

/** Dil etiketlerinden ülke ("tr-TR" → "TR", "zh-Hant-TW" → "TW"); bölgesiz etiketlerde null. */
export function etiketUlkesi(etiketler: readonly string[]): string | null {
  for (const e of etiketler) {
    const x = /^[a-z]{2,3}(?:[-_][A-Za-z]{4})?[-_]([A-Za-z]{2})(?:$|[-_])/i.exec(e ?? "");
    if (x) return x[1].toUpperCase();
  }
  return null;
}

/** Aramaya gidecek kısa ad: ilk seçenek, parantez ve not olmadan ("tereyağı ya da zeytinyağı" → "tereyağı"). */
export function aramaAdi(ad: string): string {
  const ilk = ad.split(/\s+(?:ya da|veya|or|ou|oder|o)\s+|[,;/(]/i)[0] ?? ad;
  return ilk.replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Kalemin markette aranacak yazısı: Türkçe marketlerde Türkçe ad, ötekilerde ekrandaki ad. */
export const marketSorgusu = (m: Pick<Market, "dil">, kalem: { ara: string; ara_tr: string }): string => (m.dil === "tr" ? kalem.ara_tr : kalem.ara);

// Instacart ölçü birimleri (docs.instacart.com, Units of measurement). Türk ölçüleri yaklaşık karşılığıyla gider:
// su bardağı 200 ml (1 cup ~240 ml; market sepetinde fark önemsiz), tatlı kaşığı 2 çay kaşığı.
const INSTACART_BIRIM: Record<string, { birim: string; kat: number }> = {
  g: { birim: "gram", kat: 1 },
  kg: { birim: "kilogram", kat: 1 },
  ml: { birim: "milliliter", kat: 1 },
  litre: { birim: "liter", kat: 1 },
  l: { birim: "liter", kat: 1 },
  adet: { birim: "each", kat: 1 },
  "": { birim: "each", kat: 1 },
  demet: { birim: "bunch", kat: 1 },
  "su bardağı": { birim: "cup", kat: 1 },
  "yemek kaşığı": { birim: "tablespoon", kat: 1 },
  "tatlı kaşığı": { birim: "teaspoon", kat: 2 },
  "çay kaşığı": { birim: "teaspoon", kat: 1 },
};

export type SepetKalemi = { ad: string; olculer: { birim: string; miktar: number }[] };

/** Liste kalemini Instacart satırına çevirir: bilinen birimler ölçüyle, ötekiler yalnız adla gider. */
export function sepetKalemi(kalem: { ara: string; olculer: { birim: string; miktar: number }[] }): SepetKalemi {
  const olculer: SepetKalemi["olculer"] = [];
  for (const o of kalem.olculer) {
    const b = INSTACART_BIRIM[o.birim.trim().toLocaleLowerCase("tr")];
    if (!b || !(o.miktar > 0)) continue;
    const miktar = Math.round(o.miktar * b.kat * 100) / 100;
    const ayni = olculer.find((x) => x.birim === b.birim);
    if (ayni) ayni.miktar = Math.round((ayni.miktar + miktar) * 100) / 100;
    else olculer.push({ birim: b.birim, miktar });
  }
  return { ad: kalem.ara, olculer };
}
