// Proje ve adım biçimi: sunucudaki projeler.json ile aynı. Yeni alanlar isteğe bağlıdır,
// böylece 1.0 uygulaması ve sunucunun hoca talimatı etkilenmez.

export type Adim = {
  baslik: string;
  hedef?: string;
  anlatim: string;
  kontrol?: string;
};

export type Proje = {
  id: string;
  baslik: string;
  alt: string;
  seviye?: string;
  sure_dk?: number;
  renk?: string;
  /** Sunucuda örnek fotoğrafı var (/projeler/<id>.jpg); pakette yoksa oradan yüklenir. */
  foto?: boolean;
  /** Kataloğa eklendiği gün (YYYY-MM-DD); 14 gün "Yeni" etiketi taşır. */
  eklendi?: string;
  malzemeler: string[];
  adimlar: Adim[];
};

export const SERBEST = "serbest";

export const YENI_GUN = 14;

/** Proje son YENI_GUN gün içinde eklendiyse true. Tarih yoksa ya da bozuksa false. */
export function yeniMi(p: Pick<Proje, "eklendi">, simdi = Date.now()): boolean {
  const m = p.eklendi?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const gun = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  const fark = simdi - gun;
  return fark >= 0 && fark < YENI_GUN * 86_400_000;
}
