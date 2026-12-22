// Tarif biçimi: web/tarifler.json ve sunucunun şef talimatı aynı alanları okur.
// Var olan tarifin kimliğini ve adım sırasını değiştirme: yayındaki paketin adım numaraları bozulur.

import { t, yerel } from "../dil/dil";

/** Malzeme. Miktarı olan malzeme porsiyona göre ölçeklenir; olcekleme:false olan ölçeklenmez. */
export type Malzeme = {
  ad: string;
  /** Çevrilmiş katalogda malzemenin Türkçe adı (Dolap eşleştirmesi Türkçe sözlükle yapılır). */
  ad_tr?: string;
  miktar?: number;
  birim?: string;
  not?: string;
  olcekleme?: false;
};

export type Adim = {
  baslik: string;
  anlatim: string;
  /** Şefin bu adımda kamerayla kontrol edeceği şey. */
  kontrol?: string;
  /** Kısa hedef: "2-3 dk", "63 °C", "pürüzsüz". */
  hedef?: string;
  /** Bu adımda beklenecek dakika: zamanlayıcı önerilir, şef bu sürede bekleyebilir. */
  bekle_dk?: number;
  /** Bu adımda şefin yakından bakması önerilir. */
  bak?: boolean;
  /** Sık yapılan hata ve kurtarma yolu. */
  kurtarma?: string[];
  /** Sunucuda bu adımın örnek fotoğrafı var (/tarifler/adim/<tarif>-<sıra>.jpg, sıra 1'den başlar). */
  foto?: boolean;
  /** Sofra oturumunda: adımın yemeği, o yemekteki sırası, adı, rengi ve planlanan başlama saati. */
  sofra?: { tarif: string; adim: number; ad: string; renk?: string; saat: string };
};

/** Raf: ana sayfadaki kategori. */
export type Raf = { id: string; ad: string; alt: string };

export type Tarif = {
  id: string;
  baslik: string;
  alt: string;
  /** Ana raf kimliği; raflar ek raflardır. */
  raf?: string;
  raflar?: string[];
  /** Çırak, Kalfa ya da Usta. */
  seviye?: string;
  /** Toplam süre (dk). */
  sure_dk?: number;
  /** Başında durulan süre (dk). */
  aktif_dk?: number;
  /** Tarifin yazıldığı kişi sayısı. */
  kisi?: number;
  renk?: string;
  /** Sunucuda örnek fotoğrafı var (/tarifler/<id>.jpg). */
  foto?: boolean;
  /** Kataloğa eklendiği gün (YYYY-MM-DD); 14 gün "Yeni" etiketi taşır. */
  eklendi?: string;
  ekipman?: string[];
  alerjen?: string[];
  diyet?: string[];
  guvenlik?: string[];
  malzemeler: Malzeme[];
  adimlar: Adim[];
  /** Kullanıcının kendi tarifinden okunan tarif (şimdilik kapalı): bu telefonda ve sunucuda bu cihaza bağlı durur. */
  desen?: boolean;
  /** Şefin dolaptaki malzemelere göre hazırladığı tarif (desen gibi saklanır, desen: true ile birlikte gelir). */
  dolap?: boolean;
  /** Gördüğünü pişir: tarifin okunduğu kaynak türü (tiktok, youtube, instagram, web, metin, yemek). */
  gor?: string;
  /** Acil şef: kullanıcının seçtiği sorun (yalnız uygulamanın kurduğu acil şef tarifinde). */
  acil?: AcilSorun;
  /** Sofra: sunucuya giden plan ("tarif.adım.dakika"), servis saati (SSDD), kişi ve yemekler (yalnız sofra tarifinde). */
  sofra?: { plan: string; servis: string; kisi: number; tarifler: string[] };
  /** Kaynağın adresi, başlığı ve hesabı (tarif sayfasında "Kaynak" olarak gösterilir). */
  kaynak?: TarifKaynagi;
};

export type TarifKaynagi = { tur: string; url?: string; ad?: string; yazar?: string };

export type Katalog = { surum?: number; raflar: Raf[]; tarifler: Tarif[] };

export const SERBEST = "serbest";

/** Acil şef: tarifsiz, kısa (3 dk) kurtarma oturumu. Sunucu bu kimliği ve sorun kodunu tanır. */
export const ACIL = "acil";
/** Acil şefin tek oturumu en çok bu kadar sürer (sunucudaki ACIL_MAX_SN ile aynı). */
export const ACIL_SN = 180;
export const ACIL_SORUNLARI = ["tuz", "dip", "kesildi", "kivam", "diger"] as const;
export type AcilSorun = (typeof ACIL_SORUNLARI)[number];
/** Adımı olmayan oturumlar: serbest pişirme ve acil şef. */
export const adimsizMi = (p: { id: string } | null | undefined): boolean => p?.id === SERBEST || p?.id === ACIL;

/** Kendi tariflerinin kimlik öneki (sunucu dersi bu kimlikle açar). */
export const DESEN_ON = "desen-";
export const desenMi = (p: Pick<Tarif, "id" | "desen">) => !!p.desen || p.id.startsWith(DESEN_ON);

/** Tarif bu rafta mı: ana raf ya da ek raf. */
export const raftaMi = (p: Pick<Tarif, "raf" | "raflar">, raf: string) => p.raf === raf || !!p.raflar?.includes(raf);
/** Yalnız teknik öğreten şef okulu dersi (bıçak tutuşu, soğan doğrama): dolaptan "ne pişirsem" listesine girmez. */
export const teknikDersMi = (p: Pick<Tarif, "raf" | "raflar">) => p.raf === "okul" && !p.raflar?.length;

/** Alerjen ve diyet etiketinin ekranda gösterilen biçimi: ilk harf büyük. */
/** Etiket, diyet ya da alerjen adı: seçili dilde, baş harfi büyük. */
export function etiketAdi(s: string): string {
  const c = t(s);
  return c.charAt(0).toLocaleUpperCase(yerel()) + c.slice(1);
}

/** Eski kayıtlarda malzeme düz yazı olabilir (kendi tarifi okuması); hepsi aynı biçime çevrilir. */
export const malzemeOku = (m: Malzeme | string): Malzeme => (typeof m === "string" ? { ad: m, olcekleme: false } : m);

export const YENI_GUN = 14;

/** Tarif son YENI_GUN gün içinde eklendiyse true. Tarih yoksa ya da bozuksa false. */
export function yeniMi(p: Pick<Tarif, "eklendi">, simdi = Date.now()): boolean {
  const m = p.eklendi?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const gun = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  const fark = simdi - gun;
  return fark >= 0 && fark < YENI_GUN * 86_400_000;
}
