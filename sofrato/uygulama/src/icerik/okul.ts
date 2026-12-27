// Şef okulu müfredatı: üç bölümde dokuz teknik ders. Saf veri. Kimlikler katalogdaki tarif kimlikleridir;
// telefonlardaki defter ve ilerleme bu kimliklere bağlı olduğundan sonradan değiştirilmez.

import { m } from "../dil/dil";

export type OkulBolumKimligi = "bicak" | "ocak" | "hamur";

export type OkulBolumTanimi = { id: OkulBolumKimligi; ad: string; alt: string; dersler: readonly string[] };

export const OKUL: readonly OkulBolumTanimi[] = [
  {
    id: "bicak",
    ad: m("Bıçak işleri"),
    alt: m("Tutuş, pençe eli ve eşit doğrama."),
    dersler: ["bicak-tutusu", "sogan-dograma", "julyen-dograma"],
  },
  {
    id: "ocak",
    ad: m("Ocak başı"),
    alt: m("Isıyı okumak: yumurta, pilav ve sos."),
    dersler: ["yumurta-haslama", "fransiz-omleti", "pirinc-pilavi", "besamel-sos"],
  },
  {
    id: "hamur",
    ad: m("Hamur ve tabak"),
    alt: m("Elle yoğurmak ve tabağı şık sunmak."),
    dersler: ["hamur-yogurma", "tabaga-sunum"],
  },
];

/** Bütün dersler, okul sırasıyla. */
export const OKUL_DERSLERI: readonly string[] = OKUL.flatMap((b) => b.dersler);

export const okulDersiMi = (id: string | null | undefined): boolean => !!id && OKUL_DERSLERI.includes(id);

/** Dersin okuldaki sırası (1'den başlar); okul dersi değilse 0. */
export const dersSirasi = (id: string): number => OKUL_DERSLERI.indexOf(id) + 1;

/** Defterde bitmiş farklı okul dersi sayısı (rozetler için). */
export function bitenDersler(tarifler: Iterable<string>): number {
  const biten = new Set<string>();
  for (const id of tarifler) if (okulDersiMi(id)) biten.add(id);
  return biten.size;
}
