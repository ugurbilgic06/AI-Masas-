import { aboneMi, durum } from "../cekirdek/uygulama.svelte";
import { t } from "../dil/dil";

/** Canlı girişte 15 saniyeden az süre kullanılamaz. Ek dakika aylık süreye dahil değildir. */
export function sefSuresi(): string | null {
  const kalan = durum.kalan_sn;
  if (kalan == null) return null;
  const dk = kalan < 15 ? 0 : Math.ceil(kalan / 60);
  if (!dk && !aboneMi()) return t("Deneme bitti");
  if ((durum.paket_sn ?? 0) > 0) return t("{0} dk", dk);
  return aboneMi() ? t("{0} dk bu ay", dk) : t("{0} dk deneme", dk);
}
