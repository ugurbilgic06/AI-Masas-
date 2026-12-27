// Mağazanın yaş sinyali: yapay zekâ şefi 18 yaş altına kapalıdır (Google Gemini API ek şartları, 23 Mart 2026) ve ABD
// eyalet yaş yasaları (Texas SB 2420 ve sonrakiler) mağazanın paylaştığı yaş aralığına uyulmasını ister. Yalnız mağaza
// "bu kullanıcıda yaş güvencesi zorunlu" derse sorulur (Apple isEligibleForAgeFeatures, Google MANDATORY_SHARING);
// Türkiye'de, web'de ve eski telefonlarda hiçbir şey göstermez. İlk açılıştaki 18 yaş onayı bundan bağımsız, herkese
// sorulur. Yerel eklenti: store-kit (YasSinyali.swift, YasSinyaliPlugin.java). Atölyem ve Müzik Hocam ile aynı kural.

import { YAS_ANAHTARI } from "./depo";
import { eklenti } from "./ortam";
import { t } from "../dil/dil";

export type YasCevabi = {
  uygulanir: boolean;
  durum: "paylasildi" | "reddetti" | "dogrulama" | "yok" | "hata" | "desteklenmiyor";
  alt?: number;
  ust?: number;
};
type YasEklentisi = { kontrol(): Promise<YasCevabi> };

/** serbest: şef açık · kucuk: 18 yaş altı, şef kapalı · dogrulama: mağaza yaşı paylaşmadı. */
export type YasKarari = "serbest" | "kucuk" | "dogrulama";

const YAS_SINIRI = 18;
const GECERLI_MS = 24 * 3600e3;
// Mağazanın yaş penceresi açıkken kullanıcı okur; bu yalnız hiç dönmeyen çağrıya karşı bir güvence.
const EN_COK_MS = 120e3;
// Mağaza yanıt veremediyse (yanıt saniyeler sürebilir) şef her çağrıda yeniden bekletilmez.
const HATA_ARASI_MS = 10 * 60e3;

export function yasKarari(c: YasCevabi): YasKarari {
  if (!c.uygulanir) return "serbest";
  if (c.durum === "paylasildi") return c.ust != null && c.ust < YAS_SINIRI ? "kucuk" : "serbest";
  if (c.durum === "reddetti" || c.durum === "dogrulama") return "dogrulama";
  // Mağaza yanıt veremedi: engellenmez, on dakika sonraki ilk kullanımda yeniden sorulur.
  return "serbest";
}

export const yasMesaji = (k: Exclude<YasKarari, "serbest">): string =>
  k === "kucuk"
    ? t("Yapay zekâ şefi 18 yaş ve üstü için. Mağaza hesabındaki yaş bilgisine göre kullanamıyorsun; tarifleri yine inceleyebilirsin.")
    : t("Yapay zekâ şefini kullanmak için uygulama mağazasının yaş aralığını paylaşması gerekiyor. Mağaza hesabındaki yaş ayarına bakıp tekrar dene.");

let bekleyen: Promise<YasKarari> | null = null;
let sonHata = -Infinity;

/** Şefe bağlanmadan ya da modele istek göndermeden hemen önce; gerekirse mağazanın yaş penceresi açılır. Karar bir gün saklanır. */
export function yasDenetle(): Promise<YasKarari> {
  const e = eklenti<YasEklentisi>("YasSinyali");
  if (!e?.kontrol) return Promise.resolve("serbest");
  try {
    const k = JSON.parse(localStorage.getItem(YAS_ANAHTARI) || "null") as { k: YasKarari; t: number } | null;
    if (k && Date.now() - k.t < GECERLI_MS && (k.k === "serbest" || k.k === "kucuk")) return Promise.resolve(k.k);
  } catch {}
  if (Date.now() - sonHata < HATA_ARASI_MS) return Promise.resolve("serbest");
  bekleyen ??= Promise.race([e.kontrol(), new Promise<null>((c) => setTimeout(() => c(null), EN_COK_MS))])
    .then((c) => {
      if (!c || c.durum === "hata") {
        sonHata = Date.now();
        return "serbest" as const;
      }
      const k = yasKarari(c);
      // Doğrulama bekleyen yanıt saklanmaz: bir sonraki kullanımda yeniden sorulur.
      if (k !== "dogrulama") {
        try {
          localStorage.setItem(YAS_ANAHTARI, JSON.stringify({ k, t: Date.now() }));
        } catch {}
      }
      return k;
    })
    .catch(() => {
      sonHata = Date.now();
      return "serbest" as const;
    })
    .finally(() => {
      bekleyen = null;
    });
  return bekleyen;
}
