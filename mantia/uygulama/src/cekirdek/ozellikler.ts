// Sonradan eklenen özelliklerin anahtarları. false olan özellik ekranda hiç görünmez ve hiçbir şey hesaplamaz.

export const OZELLIKLER: Record<"geriBak" | "onundekiYil", boolean> = {
  /** Okumana geri bak: 1 hafta ya da 1 ay sonrasına hatırlatma, günü gelince Defter'in üstünde. */
  geriBak: true,
  /** Önündeki yıl: Harita'dan açılan, ay ay transitler, ev girişleri ve tutulmalar. */
  onundekiYil: true,
};
