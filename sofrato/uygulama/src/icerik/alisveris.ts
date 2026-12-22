// Alışveriş listesi: haftalık menüdeki tariflerin dolapta olmayan malzemeleri, reyonlara göre. Saf işlevler.

import { t } from "../dil/dil";
import { GRUP_ADLARI, malzemeGoster, malzemeKalemi, tarifEslestir, type Grup } from "./malzemeler";
import { sadelestir } from "./kesfet";
import { miktarYaz, yuvarla } from "./olcu";
import { malzemeOku, type Tarif } from "./tipler";
import { aramaAdi } from "./market";

export type Reyon = Grup | "diger";

export type AlisverisKalemi = {
  /** Birleştirme anahtarı (sözlük kalemi ya da sade yazı); işaretler bununla saklanır. */
  anahtar: string;
  ad: string;
  /** Toplam miktar ("3 adet + 1 su bardağı"); miktarsız malzemede boş. */
  miktar: string;
  /** Hangi tarifler için. */
  tarifler: string[];
  reyon: Reyon;
  /** Süs ve tat malzemesi (limon dilimi, maydanoz): ana malzemelerden sonra gelir. */
  yan: boolean;
  /** Markette aranacak kısa ad: ekrandaki dilde ve Türkçe (Türk marketleri için). */
  ara: string;
  ara_tr: string;
  /** Birim başına toplam (tarifin kendi birimleriyle; Instacart sepeti için). */
  olculer: { birim: string; miktar: number }[];
};

export const REYON_SIRASI: Reyon[] = ["sebze", "yesil", "et", "sut", "kiler", "tatli", "temel", "diger"];
export const reyonAdi = (r: Reyon): string => (r === "diger" ? t("Diğer") : GRUP_ADLARI[r]);

type Toplam = { ad: string; ad_tr: string; reyon: Reyon; yan: boolean; tarifler: Set<string>; birimler: Map<string, number>; kalemAdi: string | null; ara: string; ara_tr: string };

/** girdi: planlanan tarifler ve porsiyon oranı (r = istenen kişi / tarifin kişi sayısı). */
export function alisverisListesi(girdi: { tarif: Tarif; r: number }[], elde: string[], temel: boolean): AlisverisKalemi[] {
  const toplam = new Map<string, Toplam>();
  for (const { tarif: p, r } of girdi) {
    const e = tarifEslestir(p, elde, temel);
    const eksik = new Set(e.eksik);
    const yanEksik = new Set(e.yanEksik);
    for (const ham of p.malzemeler) {
      const mz = malzemeOku(ham);
      const ana = eksik.has(mz.ad);
      if (!ana && !yanEksik.has(mz.ad)) continue;
      const kalem = malzemeKalemi(mz.ad_tr ?? mz.ad);
      const anahtar = kalem?.anahtar ?? sadelestir(mz.ad_tr ?? mz.ad);
      if (!anahtar) continue;
      let x = toplam.get(anahtar);
      if (!x) {
        x = { ad: mz.ad, ad_tr: mz.ad_tr ?? mz.ad, reyon: kalem?.grup ?? "diger", yan: !ana, tarifler: new Set(), birimler: new Map(), kalemAdi: kalem?.ad ?? null, ara: aramaAdi(mz.ad), ara_tr: aramaAdi(mz.ad_tr ?? mz.ad) };
        toplam.set(anahtar, x);
      } else if (x.ad !== mz.ad && x.kalemAdi) {
        // Farklı yazılışlar (olgun domates, domates) tek kalemde: sözlükteki ad görünür.
        x.ad = malzemeGoster(x.kalemAdi);
      }
      if (ana) x.yan = false;
      x.tarifler.add(p.baslik);
      if (mz.miktar != null) {
        const b = (mz.birim ?? "").trim();
        const v = mz.olcekleme === false ? mz.miktar : mz.miktar * r;
        x.birimler.set(b, (x.birimler.get(b) ?? 0) + v);
      }
    }
  }
  const sira = (r: Reyon) => REYON_SIRASI.indexOf(r);
  return [...toplam.entries()]
    .map(([anahtar, x]) => ({
      anahtar,
      ad: x.ad,
      miktar: [...x.birimler.entries()]
        .map(([b, v]) => miktarYaz({ ad: x.ad_tr, miktar: yuvarla(v, b), ...(b ? { birim: b } : {}) }, 1))
        .filter(Boolean)
        .join(" + "),
      tarifler: [...x.tarifler],
      reyon: x.reyon,
      yan: x.yan,
      ara: x.ara,
      ara_tr: x.ara_tr,
      olculer: [...x.birimler.entries()].map(([birim, v]) => ({ birim, miktar: yuvarla(v, birim) })),
    }))
    .sort((a, b) => sira(a.reyon) - sira(b.reyon) || Number(a.yan) - Number(b.yan) || a.ad.localeCompare(b.ad));
}

/** Elle eklenen kalem. */
export type ElleKalem = { anahtar: string; ad: string };

/** Paylaşılacak düz yazı (reyon başlıklı madde listesi). Alınanlar yazılmaz. */
export function listeMetni(kalemler: { ad: string; miktar: string; reyon: Reyon }[], baslik: string): string {
  const satir: string[] = [baslik];
  for (const r of REYON_SIRASI) {
    const grup = kalemler.filter((k) => k.reyon === r);
    if (!grup.length) continue;
    satir.push("", reyonAdi(r));
    for (const k of grup) satir.push(`• ${k.ad}${k.miktar ? ` (${k.miktar})` : ""}`);
  }
  return satir.join("\n");
}
