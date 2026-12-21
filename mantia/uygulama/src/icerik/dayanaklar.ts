// Yorum bölümlerinin dayanak etiketleri: çizimde parlayan gezegenin, açının ya da sayının kişinin dilindeki adı.

import { t } from "../dil/dil";
import { CISIM_SEMBOL } from "../gok/temel";
import { haritaNoktalari, portreDayanagi, sayiDayanaklari, type HaritaNoktasi, type SayiAdi } from "../okuma/dayanak";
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

/** Canlı okumadaki bölümün etiketleri (el falında çizim yeterli, etiket yok). */
export function bolumEtiketleri(tur: string, yer: string | undefined): Etiket[] {
  if (tur === "harita") return haritaNoktalari(yer).map((n) => ({ glif: glif(n), ad: cisimAdi(n) }));
  if (tur === "sayi") return sayiDayanaklari(yer).map((x) => ({ glif: x.sayi == null ? "" : String(x.sayi), ad: sayiAdi(x.ad) }));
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
