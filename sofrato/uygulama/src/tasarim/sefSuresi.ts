import { CANLI_ESIK_SN, aboneMi, durum } from "../cekirdek/uygulama.svelte";
import { t } from "../dil/dil";

/** Mutfak başlığındaki kısa etiket. Süre dökümünde toplam saniye hassasiyetinde gösterilir. */
export function sefSuresi(): string | null {
  const kalan = durum.kalan_sn;
  if (kalan == null) return null;
  const dk = kalan < CANLI_ESIK_SN ? 0 : Math.ceil(kalan / 60);
  if (!dk && !aboneMi()) return t("Deneme bitti");
  if ((durum.paket_sn ?? 0) > 0) return t("{0} dk", dk);
  return aboneMi() ? t("{0} dk bu ay", dk) : t("{0} dk deneme", dk);
}
