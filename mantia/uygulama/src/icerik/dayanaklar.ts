// Yorum bölümlerinin dayanak etiketleri: çizimde parlayan gezegenin, açının, sayının, kartın ya da çizginin kişinin dilindeki adı.

import { t } from "../dil/dil";
import { CISIM_SEMBOL } from "../gok/temel";
import { altigramYeri, haritaNoktalari, portreDayanagi, sayiDayanaklari, type HaritaNoktasi, type SayiAdi, type YorumBolumu } from "../okuma/dayanak";
import { altigram, type Cizgi } from "../okuma/iching";
import { kartAdi } from "../okuma/tarot";
import { aciAdi, cisimAdi } from "./anlamlar";

/** glif: gezegen işareti, "AC"/"MC" ya da sayının kendisi. */
export type Etiket = { glif: string; ad: string };

const glif = (n: HaritaNoktasi) => (n === "asc" ? "AC" : n === "mc" ? "MC" : CISIM_SEMBOL[n]);

const SAYI_ADI: Record<SayiAdi, () => string> = {
  yasamYolu: () => t("Life Path"),
  dogumGunu: () => t("Birthday number"),
  ifade: () => t("Expression"),
  ruh: () => t("Soul Urge"),
  kisilik: () => t("Personality"),
  yil: () => t("Personal year"),
  ay: () => t("Personal month"),
  gun: () => t("Personal day"),
};
export const sayiAdi = (a: SayiAdi) => SAYI_ADI[a]();

/** Canlı okumadaki bölümün etiketleri (el falında çizim, fincanda fotoğraf yeterli, etiket yok). cizgiler: I Ching atışları. */
export function bolumEtiketleri(tur: string, b: YorumBolumu, cizgiler: number[] = []): Etiket[] {
  if (tur === "harita") return haritaNoktalari(b.yer).map((n) => ({ glif: glif(n), ad: cisimAdi(n) }));
  if (tur === "sayi") return sayiDayanaklari(b.yer).map((x) => ({ glif: x.sayi == null ? "" : String(x.sayi), ad: sayiAdi(x.ad) }));
  if (tur === "tarot" && b.kart) return [{ glif: "", ad: b.kart === "hepsi" ? t("All the cards together") : kartAdi(b.kart) }];
  if (tur === "iching" && cizgiler.length === 6) {
    const yer = altigramYeri(b.yer);
    const a = altigram(cizgiler as Cizgi[]);
    if (typeof yer === "number") return [{ glif: "", ad: t("Line {0}", yer) }];
    const x = yer === "donusen" ? a.donusen : yer ? a : null;
    if (x) return [{ glif: String(x.no), ad: t(x.ad) }];
  }
  return [];
}

/** Yazılı portrenin etiketleri: "moon" → Ay, "venus:trine:mc" → "Venüs üçgen Tepe Noktası". */
export function portreEtiketleri(kodlar: string[] | undefined): Etiket[] {
  return (kodlar ?? []).flatMap((kod) => {
    const d = portreDayanagi(kod);
    if (!d) return [];
    return [{ glif: glif(d.a), ad: d.aci && d.b ? t("{0} {1} {2}", cisimAdi(d.a), aciAdi(d.aci).toLowerCase(), cisimAdi(d.b)) : cisimAdi(d.a) }];
  });
}
