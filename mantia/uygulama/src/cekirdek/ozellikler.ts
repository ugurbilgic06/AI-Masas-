// Sonradan eklenen özelliklerin anahtarları. false olan özellik ekranda hiç görünmez ve hiçbir şey hesaplamaz.

export const OZELLIKLER: Record<"geriBak" | "onundekiYil" | "defterArama" | "gununKarti" | "yeniAyNiyeti", boolean> = {
export const OZELLIKLER: Record<"geriBak" | "onundekiYil" | "defterArama" | "ikiTakvim", boolean> = {
  /** Okumana geri bak: 1 hafta ya da 1 ay sonrasına hatırlatma, günü gelince Defter'in üstünde. */
  geriBak: true,
  /** Önündeki yıl: Harita'dan açılan, ay ay transitler, ev girişleri ve tutulmalar. */
  onundekiYil: true,
  /** Defterde arama ve örüntüler (yinelenen kart, takım, ters kart, sembol). */
  defterArama: true,
  /** Günün kartı: Bugün'de günde bir büyük arkana, dokununca döner. */
  gununKarti: true,
  /** Yeni ay niyeti: yeni aydan sonra bir satır yazılır, dolunayda geri gösterilir. */
  yeniAyNiyeti: true,
  /** İkinizin takvimi: Uyum'da önümüzdeki 30 günde iki haritaya birden dokunan 3-5 gün. */
  ikiTakvim: true,
};
