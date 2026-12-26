// Telefonda saklanan her şey (localStorage "enstruman"). Sunucuya yalnız cihaz kimliği ve canlı dersteki
// bağlam (iz ve hafıza notları) gider; kayıtlar ve sesler telefondan çıkmaz.

import type { HocaAdimi } from "./api";
import { rastgeleId } from "./yardimci";
import type { Adlandirma } from "../muzik/nota";
import type { Katalog } from "../icerik/tipler";

export type Ilerleme = {
  /** Kalınan alıştırma. */
  adim: number;
  /** Başarıyla geçilen alıştırmalar. */
  tamam: number[];
  /** Alıştırma başına en iyi puan. */
  puan?: Record<number, number>;
  son?: number;
  /** Konuşma izi: hocanın son sözleri ve uygulama olayları (en çok 24 satır). Hoca dönüşte buradan hatırlar. */
  iz?: string[];
  izT?: number;
};

/** Hocanın hafızasındaki not (hatirla aracıyla hoca yazar; kullanıcı Hesap'ta görüp siler). */
export type HafizaNotu = { id: string; metin: string; t: number; ders?: string };

export type Ayar = {
  /** Arayüz dili (yoksa cihazın dili). */
  dil?: string;
  /** Nota adları: Do Re Mi ya da C D E (yoksa dile göre). */
  ad?: Adlandirma;
  /** Çalan el: solaksa şekiller aynalanır. */
  el?: "sag" | "sol";
  kulaklik: boolean;
  kamera: "user" | "environment";
  /** Öğrenci kamerayı bir derste kendisi açtı: sonraki derslerde baştan açılır. */
  kamera_acik?: boolean;
  /** Hocanın hafızası (varsayılan açık). */
  hafiza?: boolean;
  /** Ölçülen cihaz gecikmesi (sn): hoparlörden tık → mikrofon. */
  gecikme?: number | null;
  /** Metronom ses düzeyi (0-1). */
  metronom?: number;
  /** Görünüm: açık (varsayılan) ya da koyu. Cihazın gece modu izlenmez. */
  gorunum?: "acik" | "koyu";
  /** Günlük çalışma hedefi (dk, varsayılan 10). */
  gunluk?: number;
};

export type Kayit = {
  cihaz: string;
  ayar: Ayar;
  /** Benim enstrümanlarım (kimlik; en son eklenen başta). */
  enstrumanlar: string[];
  /** Şu an çalışılan enstrüman. */
  secili?: string;
  ilerleme: Record<string, Ilerleme>;
  /** Çalışılan günler ("2026-12-21", son 90). */
  gunler: string[];
  /** Gün başına çalışma süresi (sn). */
  sure: Record<string, number>;
  hafiza?: HafizaNotu[];
  /** İlk açılış tamamlandı mı. */
  karsilandi?: boolean;
  /** Canlı hoca ve kamera için 18 yaş ve gizlilik onayı (zaman) ve onay metninin sürümü. */
  yas?: number;
  onay_surum?: number;
  /** Puansız derslerin onay metni (öğrencinin çaldığı da hocaya gider) kabul edildi mi. */
  onay_puansiz?: boolean;
  son_ders?: string;
  /** Kimliksiz günlük açılış sayacının en son gittiği Türkiye günü ve bu kurulumun ilk açılışı henüz sayılmadı mı. */
  sayac_gun?: string;
  sayac_yeni?: boolean;
  /** Canlı hocaya giden yolda ulaşılan adımlar: 0 henüz sayılmadı, 1 sayıldı (kimliksiz, kurulum başına bir kez). */
  hoca_adim?: Partial<Record<HocaAdimi, 0 | 1>>;
  /** Başlatılmış, hakkı henüz sunucuda görünmemiş satın alma: başlama zamanı ve o andaki ek dakika (sn). */
  odeme?: { plan?: BekleyenOdeme; ek?: BekleyenOdeme };
};
/** adet: dakikası henüz gelmemiş ek dakika alımı sayısı (yoksa 1). */
export type BekleyenOdeme = { t: number; paket_sn: number; adet?: number };

const ANAHTAR = "enstruman";
const KATALOG = "enstruman-katalog";

const ilkAyar = (): Ayar => ({ kulaklik: false, kamera: "user", metronom: 0.8 });

export function kayitYukle(): Kayit {
  let d: Partial<Kayit> = {};
  try {
    d = JSON.parse(localStorage.getItem(ANAHTAR) || "{}");
  } catch {
    d = {};
  }
  const k: Kayit = {
    ...d,
    cihaz: d.cihaz || rastgeleId(),
    ayar: { ...ilkAyar(), ...(d.ayar || {}) },
    enstrumanlar: Array.isArray(d.enstrumanlar) ? d.enstrumanlar : [],
    ilerleme: d.ilerleme || {},
    gunler: Array.isArray(d.gunler) ? d.gunler : [],
    sure: d.sure || {},
  };
  // Kayıt hiç yoksa bu, uygulamanın bu cihazdaki ilk açılışıdır (sayaç bir kez "yeni" der).
  if (!d.cihaz) k.sayac_yeni = true;
  kayitYaz(k);
  return k;
}

export function kayitYaz(k: Kayit) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(k));
  } catch {
    // Depo doluysa bu oturumda bellekte kalır.
  }
}

/** Son alınan katalog (bağlantı yokken). */
export function katalogOnbellek(): Katalog | null {
  try {
    const k = JSON.parse(localStorage.getItem(KATALOG) || "null") as Katalog | null;
    return k && Array.isArray(k.enstrumanlar) && k.enstrumanlar.length ? k : null;
  } catch {
    return null;
  }
}

export function katalogOnbellekYaz(k: Katalog) {
  try {
    localStorage.setItem(KATALOG, JSON.stringify(k));
  } catch {}
}

/** "Verilerimi sil": ilerleme, hafıza ve ayarlar gider; cihaz kimliği kalır (sunucudaki silme bu kimlikle). */
export function yereliSil(cihaz: string, sayac_gun?: string, hoca_adim?: Kayit["hoca_adim"], odeme?: Kayit["odeme"]): Kayit {
  // Sayacın günü ve sayılan adımlar kalır: yeniden sayılmasın (kimliksiz işaretler, kişisel veri değil).
  // Hakkı henüz gelmemiş satın almanın işareti de kalır: parası ödenmiş dakika kaybolmasın.
  const k: Kayit = { cihaz, ayar: ilkAyar(), enstrumanlar: [], ilerleme: {}, gunler: [], sure: {}, ...(sayac_gun ? { sayac_gun } : {}), ...(hoca_adim ? { hoca_adim } : {}), ...(odeme ? { odeme } : {}) };
  kayitYaz(k);
  try {
    localStorage.removeItem("enstruman.yas");
  } catch {}
  return k;
}
