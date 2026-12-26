// Onaylanan Yeni görünümünün yerel WebP'leri. Açılmış kartlar okuma/deste'den gelir.
import type { OkumaTuru } from "../../cekirdek/depo";
import type { RehberKimligi } from "../../okuma/rehberler";
import { ACILIM_KONUMLARI, kayitliAcilim, type KayitliTarot } from "../../okuma/tarot";
import { kartResmi } from "../../okuma/deste";
import { t } from "../../dil/dil";

const resimler = import.meta.glob<string>("./*.webp", { eager: true, query: "?url", import: "default" });
export const turResmi = (id: OkumaTuru) => resimler["./" + id + ".webp"];
export const rehberResmi = (id: RehberKimligi) => resimler["./rehber-" + id + ".webp"];

/** Eski kayıtlarda konum bulunmayabilir. Yarım üçlüde ilk kart tekli rehberlik kartı değildir. */
export function acilimKartlari(k: KayitliTarot) {
  const liste = k.kartlar?.length ? k.kartlar : k.cekilen ?? [];
  const acilim = kayitliAcilim(k);
  const konumlar = acilim && ACILIM_KONUMLARI[acilim];
  return liste.flatMap((kart, i) => {
    const resim = kartResmi(kart.kart);
    if (!resim) return [];
    const kayitli = kart.pozisyon || konumlar?.[i];
    const p = kayitli && konumlar && !konumlar.includes(kayitli) ? undefined : kayitli;
    const konum = p === "past" ? t("Past") : p === "present" ? t("Present") : p === "future" ? t("Future") : p === "guidance" ? t("Guidance") : p;
    return [{ ...kart, resim, konum }];
  });
}
