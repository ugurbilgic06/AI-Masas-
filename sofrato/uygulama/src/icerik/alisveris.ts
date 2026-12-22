// Alışveriş listesi: haftalık menüdeki tariflerin dolapta olmayan malzemeleri, reyonlara göre. Saf işlevler.

import { t } from "../dil/dil";
import { GRUP_ADLARI, alisverisUrunleri, eldekiler, ilkSecenek, malzemeGoster, tarifEslestir, type Grup } from "./malzemeler";
import { miktarYaz, yuvarla } from "./olcu";
import { malzemeOku, type Tarif } from "./tipler";
import { aramaAdi } from "./market";

export type Reyon = Grup | "diger";

export type AlisverisKalemi = {
  /** Birleştirme anahtarı (sözlük kalemi, çeşidi ya da sade yazı); işaretler bununla saklanır. */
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

type Toplam = { ad: string; ad_tr: string; reyon: Reyon; yan: boolean; tarifler: Set<string>; birimler: Map<string, number>; genelAd: string | null; ara: string; ara_tr: string };

/** Musluk suyu alınmaz: "Temel malzemeler var" kapalıyken de listeye yazılmaz. */
const SU = "su";
/** Tarifteki hâl ("eritilmiş tereyağı", "ılık süt") markette aranmaz. */
const HAL = /^(?:soğuk|sıcak|ılık|eritilmiş|rendelenmiş|olgun|demli)\s+/i;

/** girdi: planlanan tarifler ve porsiyon oranı (r = istenen kişi / tarifin kişi sayısı). */
export function alisverisListesi(girdi: { tarif: Tarif; r: number }[], elde: string[], temel: boolean): AlisverisKalemi[] {
  const toplam = new Map<string, Toplam>();
  const evde = eldekiler(elde);
  for (const { tarif: p, r } of girdi) {
    const e = tarifEslestir(p, elde, temel);
    const eksik = new Set(e.eksik);
    const yanEksik = new Set(e.yanEksik);
    for (const ham of p.malzemeler) {
      const mz = malzemeOku(ham);
      const ana = eksik.has(mz.ad);
      if (!ana && !yanEksik.has(mz.ad)) continue;
      const yaziTr = mz.ad_tr ?? mz.ad;
      for (const u of alisverisUrunleri(yaziTr)) {
        if (u.anahtar === SU || (u.parca && (evde.has(u.anahtar) || (temel && u.temel)))) continue;
        const ad_tr = u.parca && u.genelAd ? u.genelAd : yaziTr;
        const ad = u.parca && u.genelAd ? malzemeGoster(u.genelAd) : mz.ad;
        let x = toplam.get(u.anahtar);
        if (!x) {
          const ilk = ilkSecenek(ad_tr);
          const ara_tr = aramaAdi(ilk.ad.replace(HAL, ""));
          // "tomato or pepper paste" ekranda da ilk seçeneği yarım bırakır: markette sözlükteki ad aranır.
          const ara = !mz.ad_tr ? ara_tr : ilk.eksik && u.genelAd ? malzemeGoster(u.genelAd) : aramaAdi(ad);
          x = { ad, ad_tr, reyon: u.grup ?? "diger", yan: !ana, tarifler: new Set(), birimler: new Map(), genelAd: u.genelAd, ara, ara_tr };
          toplam.set(u.anahtar, x);
        } else if (x.ad !== ad && x.genelAd) {
          // Farklı yazılışlar (olgun domates, domates) tek satırda: sözlükteki ad görünür.
          x.ad = malzemeGoster(x.genelAd);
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
