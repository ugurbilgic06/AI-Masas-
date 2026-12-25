// Katalog ve ders içeriğinin biçimi (enstruman/web/enstrumanlar.json ve dersler.json; üreticiler enstruman/araclar).

export type Akort = {
  id: string;
  ad: string;
  en: string;
  /** Kalından inceye (gitarda 6. telden 1. tele) bilimsel nota adları. */
  teller: string[];
  /** Tellerin özel adları (bağlama: Alt tel, Orta tel, Üst tel). */
  adlar?: string[];
  /** Aynı adların seçili dildeki hâli (icerik/ceviri.ts koyar); yoksa arayüz sözlüğü (katalog.ts telAdi). */
  adlar_en?: string[];
  /** Oktavı yok say (bağlamada alt tellerin oktav teli). */
  oktavsiz?: boolean;
  /** Bam (bir oktav pes) tellerin en kalını: sazda tel grubu bamla birlikte çınlar, dinleme aralığı buradan başlar. */
  bam?: string;
  not?: string;
};

export type Katman = "ders" | "tam" | "baslangic" | "tanis";

export type Enstruman = {
  id: string;
  ad: string;
  en: string;
  aile: string;
  bolge: string;
  sistem: string;
  katman: Katman;
  dinleme: string;
  /** Ek derslerde dinleme türü örnek çalmak için kalır, telefon ölçümü kapalıdır. */
  puansiz?: boolean;
  ekDersSurumu?: string;
  etiket: string[];
  ulke: string[];
  alt: string;
  alt_en: string;
  tanit: string;
  tanit_en?: string;
  akortlar?: Akort[];
  /** Keşif: hedefler (eslik, grup, klasik, halk, caz, rahat, ritim). */
  hedef: string[];
  /** Başlamanın zorluğu: 1 kolay, 2 orta, 3 zor. */
  zorluk: 1 | 2 | 3;
  /** Başlangıç çalgısının bütçesi: 1 uygun, 2 orta, 3 yüksek. */
  butce: 1 | 2 | 3;
  /** Apartmanda rahatsız etmeden çalışılabilir. */
  sessiz: boolean;
  /** Çantada taşınır. */
  tasinir: boolean;
};

/** Ritim ve serbest alıştırmada gösterilen resim: akor şekilleri ya da sapta notalar. Örnek ses de bundan çalar. */
export type AlistirmaResmi = {
  akorlar?: string;
  notalar?: string;
  konum?: string;
  /** Teller aynı anda çalınır; yoksa birden çok nota her ölçüde sırayla. */
  birlikte?: boolean;
};

export type Hedef = {
  notalar?: string;
  /** Telli çalgıda notaların sapta yeri, notalarla aynı sırada: "tel:perde" ya da "tel:perde:parmak" (tel akorttaki sırası, 0'dan);
   *  "-" ya da yoksa uygulama en yakın yeri bulur (muzik/sap.ts). */
  konum?: string;
  resim?: AlistirmaResmi;
  sureler?: string;
  tempo?: number;
  yer?: string;
  eslik?: string;
  akorlar?: string;
  olcu?: number;
  vurus?: string;
  tekrar?: number;
  tel?: string;
  sure_sn?: number;
  teller?: string;
  /** Vurmalı desen: "DT-TD-T-" ya da hazır ritim adı (muzik/vurmali.ts). */
  desen?: string;
  /** Desende bir vuruştaki bölüm sayısı (2 = sekizlik). */
  bolum?: number;
  /** Desenin ekrandaki ölçüsü ("9/8"). */
  olcu_yazi?: string;
};

export type AdimTuru = "durus" | "akort" | "nota" | "bul" | "akor" | "ritim" | "serbest" | "vurmali";

/** Ekranda görünen adım metinlerinin İngilizcesi (araclar/dersler-uret.py ekler; hocanın ölçütü çevrilmez). */
export type AdimEn = Partial<Record<"baslik" | "anlatim" | "bak" | "kurtarma" | "ipucu" | "yer", string>>;

export type Adim = {
  tur: AdimTuru;
  baslik: string;
  anlatim: string;
  bak?: string;
  kontrol?: string;
  kurtarma?: string;
  ipucu?: string;
  /** "durus" adımında gösterilen duruş resminin adı (tasarim/durus.ts). */
  cizim?: string;
  hedef?: Hedef;
  en?: AdimEn;
  /** Hocanın derste o an verdiği alıştırma (dersin listesinde yok; ilerlemeye yazılmaz). */
  hocadan?: boolean;
};

export type Ders = {
  id: string;
  enstruman: string;
  seviye: string;
  sira: number;
  baslik: string;
  en: string;
  alt: string;
  alt_en?: string;
  dk: number;
  adimlar: Adim[];
};

export type Secenek = {
  id: string;
  ad: string;
  en: string;
  /** Kartlarda kısa ad ("Telli", "Anadolu"). */
  kisa?: string;
  kisa_en?: string;
  /** Koleksiyon başlığının altındaki tek satır. */
  acik?: string;
  acik_en?: string;
};

export type AkorSekli = { perde: string; parmak: string };

export type Katalog = {
  enstrumanlar: Enstruman[];
  aileler: Secenek[];
  bolgeler: Secenek[];
  sistemler: Secenek[];
  katmanlar: Secenek[];
  hedefler: Secenek[];
  dersler: Ders[];
  /** Enstrüman → akor adı → perde ve parmak dizisi (kalın telden). */
  sekiller: Record<string, Record<string, AkorSekli>>;
  /** Piyano akorlarının notaları ("C3 E3 G3"). */
  piyano_akor: Record<string, string>;
};

/** Sunucunun /api/katalog yanıtı ya da paketteki iki dosya. */
export function katalogKur(e: { enstrumanlar?: Enstruman[]; aileler?: Secenek[]; bolgeler?: Secenek[]; sistemler?: Secenek[]; katmanlar?: Secenek[]; hedefler?: Secenek[] }, d: { dersler?: Ders[]; sekiller?: Katalog["sekiller"]; piyano_akor?: Record<string, string> }): Katalog {
  return {
    enstrumanlar: (e.enstrumanlar ?? []).map((x) => ({ hedef: [], zorluk: 2, butce: 2, sessiz: false, tasinir: false, ...(x as Partial<Enstruman>) }) as Enstruman),
    aileler: e.aileler ?? [],
    bolgeler: e.bolgeler ?? [],
    sistemler: e.sistemler ?? [],
    katmanlar: e.katmanlar ?? [],
    hedefler: e.hedefler ?? [],
    dersler: d.dersler ?? [],
    sekiller: d.sekiller ?? {},
    piyano_akor: d.piyano_akor ?? {},
  };
}
