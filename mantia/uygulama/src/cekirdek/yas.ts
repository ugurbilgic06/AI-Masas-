// Mağazanın yaş sinyali: ABD eyalet yaş yasaları (Texas SB 2420, 1 Ocak 2027'den beri California AB 1043 ve sonrakiler)
// uygulamanın mağazadaki yaş aralığını okumasını ister; 18+ uygulamalar da buna girer. Yalnız mağaza "bu kullanıcıda yaş
// güvencesi zorunlu" derse sorulur (Apple isEligibleForAgeFeatures, Google MANDATORY_SHARING); diğer ülkelerde, tarayıcıda ve
// eski telefonlarda hiçbir şey göstermez. Yanıt yalnız telefonda durur, sunucuya gitmez. Yerel eklenti: store-kit
// (YasSinyali.swift, YasSinyaliPlugin.java).

import { eklenti } from "./ortam";

export type YasCevabi = {
  uygulanir: boolean;
  durum: "paylasildi" | "reddetti" | "dogrulama" | "yok" | "hata" | "desteklenmiyor";
  alt?: number;
  ust?: number;
};
type YasEklentisi = { kontrol(): Promise<YasCevabi> };

/** serbest: Mantia açık · kucuk: 18 yaş altı, kapalı · dogrulama: mağaza yaşı paylaşmadı ya da doğrulamadı. */
export type YasKarari = "serbest" | "kucuk" | "dogrulama";

export const YAS_SINIRI = 18;

const ANAHTAR = "mantia.yas";
const GECERLI_MS = 24 * 3600e3;
// Mağazanın yaş penceresi açıkken kullanıcı okur; bu yalnız hiç dönmeyen çağrıya karşı bir güvence.
const EN_COK_MS = 120e3;

export function yasKarari(c: YasCevabi): YasKarari {
  if (!c.uygulanir) return "serbest";
  if (c.durum === "paylasildi") return c.ust != null && c.ust < YAS_SINIRI ? "kucuk" : "serbest";
  if (c.durum === "reddetti" || c.durum === "dogrulama") return "dogrulama";
  // Mağaza yanıt veremedi: kişi karşılamada 18+ olduğunu onayladı, uygulama kapanmaz; sonraki açılışta yeniden sorulur.
  return "serbest";
}

let bekleyen: Promise<YasKarari> | null = null;

/** Açılışta ve uygulama öne gelince çağrılır; gerekirse mağazanın yaş penceresi açılır. Kesin sonuç bir gün saklanır. */
export function yasDenetle(): Promise<YasKarari> {
  const e = eklenti<YasEklentisi>("YasSinyali");
  if (!e?.kontrol) return Promise.resolve("serbest");
  try {
    const k = JSON.parse(localStorage.getItem(ANAHTAR) || "null") as { k: YasKarari; t: number } | null;
    if (k && Date.now() - k.t < GECERLI_MS && (k.k === "serbest" || k.k === "kucuk")) return Promise.resolve(k.k);
  } catch {}
  bekleyen ??= Promise.race([e.kontrol(), new Promise<null>((c) => setTimeout(() => c(null), EN_COK_MS))])
    .then((c) => {
      if (!c) return "serbest" as const;
      const k = yasKarari(c);
      // Doğrulama bekleyen ya da hatalı yanıt saklanmaz.
      if (c.durum !== "hata" && k !== "dogrulama") {
        try {
          localStorage.setItem(ANAHTAR, JSON.stringify({ k, t: Date.now() }));
        } catch {}
      }
      return k;
    })
    .catch(() => "serbest" as const)
    .finally(() => {
      bekleyen = null;
    });
  return bekleyen;
}

export function yasUnut() {
  try {
    localStorage.removeItem(ANAHTAR);
  } catch {}
}
