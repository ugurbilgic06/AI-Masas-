import { t } from "../cekirdek/dil";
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
  /** Atölyenin kategori kimlikleri (web/atolyeler.json): giyim, aksesuar, amigurumi, ev, bebek, ozel-gun, temel. */
  kategori?: string[];
  /** Raf etiketleri, örnek "viral". */
  etiket?: string[];
  /** Katalog sürümü: 2 ise yalnız 1.2 ve sonrası görür (sunucu k=2). */
  katalog?: number;
  malzemeler: string[];
  adimlar: Adim[];
  /** Kullanıcının kendi deseninden okunan proje: bu telefonda ve sunucuda bu cihaza bağlı durur. */
  desen?: boolean;
  /** Desen projelerinde dal: tig, sis, amigurumi ya da diger (katalogda kimliğin başından anlaşılır). */
  dal?: string;
  /** 2.0: projenin atölyesi (nakis, boncuk, kil...). Örgü projelerinde yoktur. Ders bu atölyenin hocasıyla açılır. */
  atolye?: string;
  /** 2.0: desen projesinin kaynağı: foto = Fotoğraftan yap, piksel = ütü boncuğu deseni, kalip = 2.1 ölçüden kalıp;
   *  yoksa yazılı desen. */
  kaynak?: "foto" | "piksel" | "kalip";
  /** 2.1: ölçüden kalıp. Katalog projesinde yalnız tür (Kalıp ekranını açar); kullanıcının kalıp projesinde ölçüler,
   *  birim ve kâğıt da durur ki PDF yeniden çıkarılabilsin. */
  kalip?: ProjeKalibi;
  /** 2.0: Fotoğraftan yap'ta modelin tanıdığı teknik (ör. "tığ, yarım çubuk"). */
  teknik?: string;
  /** 2.0: ütü boncuğu deseni. Fotoğraftan çıkan: g × y kare, renkler palet kimlikleri, satırlarda harf = renk sırası,
   *  nokta = boş. Katalogdaki: palet harf = { ad, renk }, satırlar o harflerle. */
  piksel?: Piksel | KatalogPiksel;
  /** 2.0: projenin ilham aldığı yer (ör. "Seul"). */
  bolge?: string;
};

export type ProjeKalibi = { tur: "kese" | "etek" | "tisort"; olculer?: Record<string, number>; birim?: "cm" | "in"; kagit?: "A4" | "Letter" };

export type Piksel = { g: number; y: number; renkler: string[]; satirlar: string[] };
export type KatalogPiksel = { palet: Record<string, { ad: string; renk: string }>; satirlar: string[] };

/** Projenin atölyesi; örgü projelerinde alan yoktur. */
export const atolyesi = (p: Pick<Proje, "atolye">) => p.atolye || "orgu";

export const SERBEST = "serbest";

/** Kendi desen projelerinin kimlik öneki (sunucu dersi bu kimlikle açar). */
export const DESEN_ON = "desen-";
export const desenMi = (p: Pick<Proje, "id" | "desen">) => !!p.desen || p.id.startsWith(DESEN_ON);

/** Projenin dalı, ekranda gösterilecek adıyla: Tığ, Şiş, Amigurumi ya da boş. */
export function turAdi(p: Pick<Proje, "id" | "dal">): string {
  const d = p.dal ?? (p.id.startsWith("sis-") ? "sis" : p.id.startsWith("amigurumi-") ? "amigurumi" : p.id.startsWith("tig-") ? "tig" : "");
  return d === "sis" ? t("Şiş") : d === "amigurumi" ? t("Amigurumi") : d === "tig" ? t("Tığ") : "";
}

export const YENI_GUN = 14;

/** Proje son YENI_GUN gün içinde eklendiyse true. Tarih yoksa ya da bozuksa false. */
export function yeniMi(p: Pick<Proje, "eklendi">, simdi = Date.now()): boolean {
  const m = p.eklendi?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const gun = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  const fark = simdi - gun;
  return fark >= 0 && fark < YENI_GUN * 86_400_000;
}
