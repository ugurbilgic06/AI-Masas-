// Mağazanın yaş sinyali: ABD eyalet yaş yasaları (Texas SB 2420 ve sonrakiler) ve canlı ders ile desen
// okumanın 18 yaş altına kapalı olması (Google Gemini API ek şartları, 23 Mart 2026: kullanıcı 18 yaşından
// büyük olmalı; OpenRouter şartları sağlayıcı şartlarına uymayı ister). Yalnız mağaza "bu kullanıcıda yaş güvencesi zorunlu" derse sorulur
// (Apple isEligibleForAgeFeatures, Google MANDATORY_SHARING); Türkiye'de, web'de ve eski telefonlarda
// hiçbir şey göstermez, ders serbesttir. Yerel eklenti: store-kit (YasSinyali.swift, YasSinyaliPlugin.java).

import { eklenti } from "./ortam";

export type YasCevabi = {
  uygulanir: boolean;
  durum: "paylasildi" | "reddetti" | "dogrulama" | "yok" | "hata" | "desteklenmiyor";
  alt?: number;
  ust?: number;
};
type YasEklentisi = { kontrol(): Promise<YasCevabi> };

/** serbest: ders açık · kucuk: 18 yaş altı, canlı ders ve desen okuma kapalı · dogrulama: mağaza yaşı paylaşmadı. */
export type YasKarari = "serbest" | "kucuk" | "dogrulama";

/** Canlı ders ve desen okuma için en küçük yaş. */
export const YAS_SINIRI = 18;

const ANAHTAR = "atolyem.yas";
const GECERLI_MS = 24 * 3600e3;
// Mağazanın yaş penceresi açıkken kullanıcı okur; bu yalnız hiç dönmeyen çağrıya karşı bir güvence.
const EN_COK_MS = 120e3;

export function yasKarari(c: YasCevabi): YasKarari {
  if (!c.uygulanir) return "serbest";
  if (c.durum === "paylasildi") return c.ust != null && c.ust < YAS_SINIRI ? "kucuk" : "serbest";
  if (c.durum === "reddetti" || c.durum === "dogrulama") return "dogrulama";
  // Mağaza yanıt veremedi: ders engellenmez, bir sonraki derste yeniden sorulur.
  return "serbest";
}

let bekleyen: Promise<YasKarari> | null = null;

/** Canlı dersten hemen önce çağrılır; gerekirse mağazanın yaş penceresi açılır. Sonuç bir gün saklanır. */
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
      // Doğrulama bekleyen ya da hatalı yanıt saklanmaz: bir sonraki derste yeniden sorulur.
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
