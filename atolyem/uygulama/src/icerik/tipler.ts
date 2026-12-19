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
  malzemeler: string[];
  adimlar: Adim[];
};

export const SERBEST = "serbest";
