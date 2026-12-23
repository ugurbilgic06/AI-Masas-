import { t } from "../cekirdek/dil";
import suna from "../varliklar/hoca/suna.webp";
import mina from "../varliklar/hoca/mina.webp";
import ela from "../varliklar/hoca/ela.webp";
import kaan from "../varliklar/hoca/kaan.webp";

export const ustalar: Record<string, { ad: string; resim: string }> = {
  orgu: { ad: t("Suna"), resim: suna },
  nakis: { ad: t("Mina"), resim: mina },
  boncuk: { ad: t("Ela"), resim: ela },
  kil: { ad: t("Kaan"), resim: kaan },
};
