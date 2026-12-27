// Acil şef: pişirirken bir şey ters gidince tek dokunuşla açılan kısa kurtarma oturumu (sunucuda en çok 3 dk).
import { t } from "../dil/dil";
import type { AcilSorun } from "./tipler";

/** Sorunun ekrandaki adı (Mutfak'taki kartla aynı yazılar). */
export function acilEtiketi(s: AcilSorun | undefined): string {
  switch (s) {
    case "tuz":
      return t("Tuzu kaçtı");
    case "dip":
      return t("Dibi tuttu");
    case "kesildi":
      return t("Sos kesildi");
    case "kivam":
      return t("Kıvam tutmadı");
    default:
      return t("Başka bir şey");
  }
}
