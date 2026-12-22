// Tek dokunuşla alışveriş: alışveriş listesini (menü, sofra ya da tek tarifin eksikleri) markette açar.
// Market seçimi telefonda durur. Açılan kalemler yalnız bellekte tutulur: markete gidip dönünce sıradaki öne çıkar.

import { bildir, durum, kaydet, kayit, kisiOku, panelAc, tarifBul, ui } from "./uygulama.svelte";
import { disAc, titres } from "./platform";
import { cihazBolgesi } from "./cihazYereli";
import { sepetIste } from "./api";
import { eksikleriEkle, isaretle, liste } from "./plan.svelte";
import { sofraIsaretle, sofraListesi } from "./sofra.svelte";
import { alinanSatirlar, malzemeler, temelVar } from "./dolap.svelte";
import { alisverisListesi, type AlisverisKalemi } from "../icerik/alisveris";
import { etiketUlkesi, marketSorgusu, sepetKalemi, ulkeMarketleri, type Market, type MarketKimligi } from "../icerik/market";
import type { Tarif } from "../icerik/tipler";
import { t } from "../dil/dil";

export type MarketKaynagi = "plan" | "sofra" | "tarif";

/** Panelde gösterilen kalem (alınmamışlar). */
export type MarketKalemi = { anahtar: string; ad: string; miktar: string; ara: string; ara_tr: string; olculer: { birim: string; miktar: number }[] };

export const marketUi = $state({
  kaynak: "plan" as MarketKaynagi,
  /** Kaynak tarifse tarifin kimliği. */
  tarif: null as string | null,
  /** Bu oturumda markette açılan kalemler (anahtar). */
  acilan: [] as string[],
  bekliyor: false,
});

/** Telefonun ülkesi: iPhone'da uygulama kabuğundan, başka yerde dil etiketinden. */
export function marketUlkesi(): string | null {
  if (typeof navigator === "undefined") return cihazBolgesi();
  return cihazBolgesi() ?? etiketUlkesi([...(navigator.languages ?? []), navigator.language]);
}

export const marketler = (): Market[] => ulkeMarketleri(marketUlkesi());

export function seciliMarket(): Market | null {
  const ms = marketler();
  return ms.find((x) => x.id === kayit.market) ?? ms[0] ?? null;
}

export function marketSec(id: MarketKimligi) {
  if (kayit.market === id) return;
  kayit.market = id;
  kaydet();
  titres("hafif");
}

/** Bütün listeyi tek sayfada açabilir mi (sunucuda anahtarı var mı). */
export const listeSayfasiVar = (m: Market | null): boolean => !!m?.liste && !!durum.sepet?.includes(m.id);

function tarifEksikleri(p: Tarif): AlisverisKalemi[] {
  const r = p.kisi ? kisiOku(p) / p.kisi : 1;
  return alisverisListesi([{ tarif: p, r }], malzemeler(), temelVar(), alinanSatirlar()).filter((k) => !k.yan);
}

/** Panelin kalemleri: kaynağa göre alınmamışlar. */
export function marketKalemleri(): MarketKalemi[] {
  if (marketUi.kaynak === "sofra") return sofraListesi().filter((k) => !k.alindi);
  if (marketUi.kaynak === "tarif") {
    const p = marketUi.tarif ? tarifBul(marketUi.tarif) : null;
    return p ? tarifEksikleri(p) : [];
  }
  return liste().filter((k) => !k.alindi);
}

/** Tarif sayfasındaki "Eksikleri al" için: dolapta olmayan ana malzeme sayısı. */
export const eksikSayisi = (p: Tarif): number => tarifEksikleri(p).length;

export function marketAc(kaynak: MarketKaynagi, tarif: Tarif | null = null) {
  marketUi.kaynak = kaynak;
  marketUi.tarif = tarif?.id ?? null;
  marketUi.acilan = [];
  marketUi.bekliyor = false;
  panelAc("market");
}

/** Tek kalemi marketin aramasında açar; kalem "açıldı" olur, sıradaki öne çıkar. */
export function kalemAc(m: Market, k: MarketKalemi) {
  disAc(m.ara(marketSorgusu(m, k)));
  if (!marketUi.acilan.includes(k.anahtar)) marketUi.acilan = [...marketUi.acilan, k.anahtar];
}

/** Bütün listeyi marketin tek sayfasında açar (Instacart). Olmazsa kalem kalem aramaya döner. */
export async function listeyiMarketteAc(m: Market, kalemler: MarketKalemi[], baslik: string) {
  if (marketUi.bekliyor || !kalemler.length) return;
  marketUi.bekliyor = true;
  try {
    const r = await sepetIste({ cihaz: kayit.cihaz, market: m.id, baslik, kalemler: kalemler.slice(0, 60).map(sepetKalemi) });
    if (r.ok && r.url) {
      disAc(r.url);
      marketUi.acilan = kalemler.map((k) => k.anahtar);
      return;
    }
    if (durum.sepet) durum.sepet = durum.sepet.filter((x) => x !== m.id);
    bildir(r.kod === "tavan" ? t("Bugün çok liste açtın. Malzemeleri tek tek arayabilirsin.") : t("Liste şu an açılamadı. Malzemeleri tek tek arayabilirsin."));
  } finally {
    marketUi.bekliyor = false;
  }
}

/** Açılan kalemleri listede alındı işaretler (tarif kaynağında alışveriş listesine ekler). */
export function acilanlariIsle(): number {
  const acilan = new Set(marketUi.acilan);
  const kalemler = marketKalemleri().filter((k) => acilan.has(k.anahtar));
  if (marketUi.kaynak === "plan") kalemler.forEach((k) => isaretle(k.anahtar));
  else if (marketUi.kaynak === "sofra") kalemler.forEach((k) => sofraIsaretle(k.anahtar));
  marketUi.acilan = [];
  return kalemler.length;
}

/** Paneldeki tarifin eksiklerini alışveriş listesine ekler (listede olanlar atlanır). */
export function eksikleriListeyeEkle(): number {
  const p = marketUi.tarif ? tarifBul(marketUi.tarif) : null;
  return p ? eksikleriEkle(p, tarifEksikleri(p)) : 0;
}

export const marketPaneliAcik = () => ui.panel === "market";

if (import.meta.env.DEV) {
  const w = window as unknown as { __sofrato?: Record<string, unknown> };
  if (w.__sofrato) Object.assign(w.__sofrato, { marketUi });
}
