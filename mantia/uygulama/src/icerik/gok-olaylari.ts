// Gök olaylarının ekrandaki adı: ana evreler, tutulmalar, duruşlar ve burç girişleri (Bugün ve Yıl).

import { dil, t } from "../dil/dil";
import { saatDakika } from "../dil/tarih";
import type { AnaEvre, GokOlayi, Tutulma } from "../gok/gunluk";
import type { Isaret } from "../gok/temel";
import { cisimAdi } from "./anlamlar";

const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const isaretAdi = (i: Isaret) => t(bas(i));

/** Dolunayın halk adı (Cold Moon, Wolf Moon) İngilizcede yerleşiktir, öteki dillerde yalnız "dolunay" denir. */
export const anaEvreAdi = (e: AnaEvre) =>
  e.tur === "full"
    ? (e.ad && dil() === "en" ? t("{0} Moon", bas(e.ad === "hunters" ? "hunter's" : e.ad)) : t("Full Moon")) + (e.super ? ` · ${t("supermoon")}` : "") + (e.mavi ? ` · ${t("blue moon")}` : "")
    : e.tur === "new"
      ? t("New Moon")
      : e.tur === "first-quarter"
        ? t("First quarter")
        : t("Last quarter");

export const tutulmaAdi = (x: Tutulma) =>
  t("{0} in {1}", x.tur === "solar" ? t("{0} solar eclipse", t(bas(x.cesit))) : t("{0} lunar eclipse", t(bas(x.cesit))), isaretAdi(x.isaret));

/** Olayın adı ve yanındaki kısa bilgi (saat, derece, geri gidiş); günü ayrıca yazılır. */
export function olayYazisi(o: GokOlayi): { ad: string; ek: string } {
  if (o.ne === "durus")
    return { ad: o.x.tur === "retrograde" ? t("{0} turns retrograde", cisimAdi(o.x.cisim)) : t("{0} turns direct", cisimAdi(o.x.cisim)), ek: `${o.x.derece}° ${isaretAdi(o.x.isaret)}` };
  if (o.ne === "evre") return { ad: t("{0} in {1}", anaEvreAdi(o.x), isaretAdi(o.x.isaret)), ek: saatDakika(o.an) };
  if (o.ne === "giris") return { ad: t("{0} enters {1}", cisimAdi(o.x.cisim), isaretAdi(o.x.isaret)), ek: o.x.geri ? t("retrograde") : "" };
  return { ad: tutulmaAdi(o.x), ek: saatDakika(o.an) };
}
