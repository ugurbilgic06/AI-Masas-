// Sonradan eklenen özelliklerin anahtarları. false olan özellik ekranda hiç görünmez ve hiçbir şey hesaplamaz.

export const OZELLIKLER: Record<"geriBak" | "onundekiYil" | "defterArama" | "gokTakvimi" | "gokBildirimleri", boolean> = {
  /** Okumana geri bak: 1 hafta ya da 1 ay sonrasına hatırlatma, günü gelince Defter'in üstünde. */
  geriBak: true,
  /** Önündeki yıl: Harita'dan açılan, ay ay transitler, ev girişleri ve tutulmalar. */
  onundekiYil: true,
  /** Defterde arama ve örüntüler (yinelenen kart, takım, ters kart, sembol). */
  defterArama: true,
  /** Sen'deki gök takvimi: yeni ay, dolunay, tutulma ve Güneş dönüşü günleri; telefonun takvimine .ics dosyasıyla eklenir. */
  gokTakvimi: true,
  /** Gök bildirimleri: isteyene yeni ay, dolunay ve Güneş dönüşü günü yerel bildirim. */
  gokBildirimleri: true,
};
