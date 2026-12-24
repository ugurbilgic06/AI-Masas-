import { t } from "../cekirdek/dil";
import suna from "../varliklar/hoca/suna.webp";
import mina from "../varliklar/hoca/mina.webp";
import ela from "../varliklar/hoca/ela.webp";
import kaan from "../varliklar/hoca/kaan.webp";
import dikis from "../varliklar/hoca/dikis.webp";
import kagit from "../varliklar/hoca/kagit.webp";
import boya from "../varliklar/hoca/boya.webp";
import mumSabun from "../varliklar/hoca/mum-sabun.webp";
import deri from "../varliklar/hoca/deri.webp";

/** Portresi olan hocalar. */
export const ustalar: Record<string, { ad: string; resim: string }> = {
  orgu: { ad: t("Suna"), resim: suna },
  nakis: { ad: t("Mina"), resim: mina },
  boncuk: { ad: t("Ela"), resim: ela },
  kil: { ad: t("Kaan"), resim: kaan },
  // Bu beş hocanın henüz adı yok; ad verilene kadar "Hoca".
  dikis: { ad: t("Hoca"), resim: dikis },
  kagit: { ad: t("Hoca"), resim: kagit },
  boya: { ad: t("Hoca"), resim: boya },
  "mum-sabun": { ad: t("Hoca"), resim: mumSabun },
  deri: { ad: t("Hoca"), resim: deri },
};

/** Atölyenin hocası. Portresi henüz olmayan atölyede adsız "Hoca" döner, başka hocanın yüzü gösterilmez. */
export const atolyeUstasi = (atolye: string): { ad: string; resim?: string } => ustalar[atolye] ?? { ad: t("Hoca") };
