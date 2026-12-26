// Telefonda saklanan her şey. Anahtar ve biçim 1.0 ile aynıdır: güncelleyen kullanıcının
// ilerlemesi, onayı ve cihaz kimliği korunur. Yeni alanlar isteğe bağlıdır.

import { rastgeleId } from "./yardimci";
import type { Katalog, Tarif } from "../icerik/tipler";
import type { DolapOneri } from "./api";
import type { Profil } from "../icerik/profil";
import type { DefterKaydi } from "../icerik/defter";
import type { PlanGunleri } from "../icerik/plan";
import type { ElleKalem } from "../icerik/alisveris";
import type { SofraKaydi } from "../icerik/sofra";

/** Kaldığı yerden devam için telefonda tutulan zamanlayıcı (bitis: ms). */
export type KayitliZaman = { id: number; etiket: string; bitis: number };
export type Ilerleme = {
  adim: number;
  tamam: number[];
  son?: number;
  /** Konuşma izi: şefin son sözleri ve uygulama olayları (en çok 24 satır). Şef dönüşte buradan hatırlar. */
  iz?: string[];
  /** İzin son güncellendiği an (ms); 24 saatten eskisi kullanılmaz. */
  izT?: number;
  /** Pişirme bittiğinde çalışmaya devam eden zamanlayıcılar. */
  zaman?: KayitliZaman[];
};
/** Şefin hafızasındaki bir not (hatirla aracıyla şef yazar; kullanıcı Hesap'ta görüp siler). */
export type HafizaNotu = { id: string; metin: string; t: number; tarif?: string };
export type Ayar = {
  kamera: "user" | "environment";
  kulaklik: boolean;
  /** Arayüz dili (yoksa cihazın dili). */
  dil?: string;
  /** Türkçe dışında ölçü sistemi (yoksa cihaz bölgesine göre). */
  olcu?: "metrik" | "abd";
  /** Görünüm: sistem (varsayılan), açık ya da koyu. */
  gorunum?: "sistem" | "acik" | "koyu";
  /** Şef karakteri (ses ve yüz). */
  sef?: string;
  /** Şefin hafızası: false ise şef önceki pişirmeleri bilmez ve not almaz (varsayılan açık). */
  hafiza?: boolean;
  /** Hareketli görseller: false ise tarif kapakları ve şefin yüzü fotoğraf olarak durur (varsayılan açık). */
  hareket?: boolean;
};
export type Kayit = {
  cihaz: string;
  ilerleme: Record<string, Ilerleme>;
  ayar: Ayar;
  /** İlk açılış onayı. aktarim: false = görüntü ve ses onayı verilmedi (canlı şef ilk açılışında sorulur); eski
   *  kayıtlarda alan yoktur, onlarda onay verilmiştir. yazi: şefe yazılanlar, dolap ve profil için onayın zamanı.
   *  tanisma: yaş onayı kaydedildi, şef ve profil adımları henüz bitmedi. */
  onay?: { t: number; surum: number; aktarim?: boolean; yazi?: number; tanisma?: boolean };
  /** Satın alma izi. true: bu telefonda satın alma başlatıldı ya da mağazada, sunucuda bir alım görüldü; mağaza açılışta da okunur.
   *  false: alım yok, açılışta mağazaya bağlanılmaz. Alan yoksa kayıt bunu yazmayan eski sürümdendir: mağazaya bir kez bakılır. */
  alim_oldu?: boolean;
  /** "Kendi desenin": desen fotoğraflarının yurt dışındaki yapay zekâya aktarılmasına açık rıza (zaman). */
  desen_onay?: number;
  /** Gördüğünü pişir açık rızası (bağlantı, yazı ve fotoğraflar; tarif fotoğrafını da kapsar). */
  gor_onay?: number;
  /** Onaylanan metnin sürümü (OKUMA_ONAY_SURUM); yoksa 1. */
  gor_surum?: number;
  son_tarif?: string;
  /** Tarif başına seçilen porsiyon (kişi). */
  kisi?: Record<string, number>;
  /** Görülen davet ödülü sayısı (davet edilen + kendi kodu): her ödül bir kez duyurulur. */
  davet_odul?: number;
  /** Yarım kalan tarif hatırlatması: true açık, false istemedi, yoksa henüz sorulmadı. */
  hatirlatma?: boolean;
  /** Kendi desenlerin (en yenisi başta). Tarifin bir kopyası da sunucuda bu cihaza bağlı durur. */
  desenler?: Tarif[];
  /** Dolap: elindeki malzemeler, "temel malzemeler var" anahtarı, tercih ve şefin son önerileri. imza: önerilerin
   *  hangi malzemelerle istendiği (malzemeler değişince öneriler "eski" görünür). */
  dolap?: { malzemeler: string[]; satirlar?: Record<string, string[]>; temel: boolean; tercih?: string; oneriler?: DolapOneri[]; imza?: string };
  /** Mutfak profili: diyet, kaçınılan malzemeler, seviye. Yalnız bu telefonda durur; şefe istekle birlikte gider. */
  profil?: Profil;
  /** Pişirme defteri (en yenisi başta). Fotoğraflar ayrı durur (fotolar.ts). */
  defter?: DefterKaydi[];
  /** Duyurulmuş rozetler (her rozet bir kez kutlanır). */
  rozet_gorulen?: string[];
  /** Haftalık menü: gün → tarif kimlikleri. */
  plan?: PlanGunleri;
  /** Alışveriş listesi: alındı işaretleri (kalem anahtarı) ve elle eklenenler. */
  alisveris?: { alinan: string[]; elle: ElleKalem[] };
  /** "Bugün ne pişirsem?" bildirimi: açık mı, saat (gece yarısından dakika). */
  plan_bildirim?: { acik: boolean; dk: number };
  /** Sofra kur: misafir sofrası için seçilen yemekler, servis, kişi ve alışveriş işaretleri. */
  sofra?: SofraKaydi;
  /** Alışverişte son seçilen market (icerik/market.ts kimliği). */
  market?: string;
  /** Favori tarifler (kimlik; en son eklenen başta). Yalnız bu telefonda durur. */
  favoriler?: string[];
  /** Şefin aldığı notlar (en yenisi başta, en çok 20). Yalnız bu telefonda durur; şefle konuşurken bağlam olarak gider. */
  hafiza?: HafizaNotu[];
};

const ANAHTAR = "sofrato";
/** Mağazanın yaş kararı (yas.ts yazar); "Verilerimi sil" bunu da siler. */
export const YAS_ANAHTARI = "sofrato-yas";
const TARIF_ONBELLEK = "sofrato-tarifler";
const KARE = "sofrato-kare:";
const ACILIS = "sofrato-acilis";
const ADIM = "sofrato-adim";

/** Kimliksiz açılış sayacının telefondaki izi: son bildirilen Türkiye günü ve ilk açılışın henüz bildirilmediği.
 *  Cihaz kimliği içermez; "Verilerimi sil" dokunmaz (yalnız aynı gün iki kez sayılmasın diye). */
export type AcilisKaydi = { gun?: string; ilk?: boolean };

const ilkAyar = (): Ayar => ({ kamera: "user", kulaklik: false });

export function kayitYukle(): Kayit {
  let d: Partial<Kayit> = {};
  let ham: string | null = null;
  try {
    ham = localStorage.getItem(ANAHTAR);
    d = JSON.parse(ham || "{}");
  } catch {
    d = {};
  }
  // Telefonda hiç kayıt yoksa uygulama ilk kez açılıyor: açılış sayacı bunu bir kez "yeni" bildirir. Sayaçtan önceki
  // bir sürümden güncelleyenin kaydı vardır, yeni sayılmaz.
  if (ham === null && !acilisKaydiVar()) acilisYaz({ ilk: true });
  const k: Kayit = {
    ...(ham === null ? { alim_oldu: false } : d),
    cihaz: d.cihaz || rastgeleId(),
    ilerleme: d.ilerleme || {},
    ayar: { ...ilkAyar(), ...(d.ayar || {}) },
  };
  kayitYaz(k);
  return k;
}

export function kayitYaz(k: Kayit) {
  try {
    yaz(ANAHTAR, JSON.stringify(k));
  } catch {
    // Yer açılamadıysa ilerleme bu oturumda bellekte kalır.
  }
}

/** Depoya yazar; doluysa yer açıp bir kez daha dener. */
function yaz(ad: string, deger: string) {
  try {
    localStorage.setItem(ad, deger);
  } catch {
    // Önce katalog önbellekleri gider (dil başına bir tane; katalog uygulamayla da gelir), yoksa birkaç kapak karesi.
    const adlar = Object.keys(localStorage);
    const onbellek = adlar.filter((x) => x.startsWith(TARIF_ONBELLEK));
    for (const a of onbellek.length ? onbellek : adlar.filter((x) => x.startsWith(KARE)).slice(0, 3)) localStorage.removeItem(a);
    localStorage.setItem(ad, deger);
  }
}

function acilisKaydiVar(): boolean {
  try {
    return localStorage.getItem(ACILIS) !== null;
  } catch {
    return false;
  }
}

export function acilisOku(): AcilisKaydi {
  try {
    const a = JSON.parse(localStorage.getItem(ACILIS) || "{}") as AcilisKaydi | null;
    return { gun: typeof a?.gun === "string" ? a.gun : undefined, ilk: a?.ilk === true };
  } catch {
    return {};
  }
}

export function acilisYaz(a: AcilisKaydi) {
  try {
    localStorage.setItem(ACILIS, JSON.stringify(a));
  } catch {
    // Depo yoksa sayaç bu açılışı yeniden dener; kimlik olmadığından fazladan sayım yalnız o günü etkiler.
  }
}

/** Adım sayacının işaretleri (ayrı durur: "Verilerimi sil" silmez). 0: gönderilecek, 1: gönderildi. */
export function adimlariOku(): Record<string, 0 | 1> {
  try {
    return (JSON.parse(localStorage.getItem(ADIM) || "{}") as Record<string, 0 | 1> | null) ?? {};
  } catch {
    return {};
  }
}

export function adimlariYaz(a: Record<string, 0 | 1>) {
  try {
    localStorage.setItem(ADIM, JSON.stringify(a));
  } catch {}
}

const onbellekAnahtari = (dil: string) => (dil === "tr" ? TARIF_ONBELLEK : `${TARIF_ONBELLEK}:${dil}`);

/** Son alınan katalog (dil başına ayrı: dil değişince eski dilin tarifleri görünmez). */
export function katalogOnbellek(dil = "tr"): Katalog | null {
  try {
    const k = JSON.parse(localStorage.getItem(onbellekAnahtari(dil)) || "null");
    if (!k || !Array.isArray(k.tarifler) || !k.tarifler.length) return null;
    return { raflar: Array.isArray(k.raflar) ? k.raflar : [], tarifler: k.tarifler };
  } catch {
    return null;
  }
}

export function katalogOnbellekYaz(k: Katalog, dil = "tr") {
  try {
    localStorage.setItem(onbellekAnahtari(dil), JSON.stringify(k));
  } catch {}
}

/** Dersin son karesi (işinin fotoğrafı). Yalnız bu telefonda durur, sunucuya gitmez. */
export function kareAl(tarifId: string): string | null {
  try {
    return localStorage.getItem(KARE + tarifId);
  } catch {
    return null;
  }
}

export function kareYaz(tarifId: string, dataUrl: string) {
  try {
    yaz(KARE + tarifId, dataUrl);
  } catch {}
}

export function kareSil(tarifId: string) {
  try {
    localStorage.removeItem(KARE + tarifId);
  } catch {}
}

/** "Verilerimi sil": ilerleme, onay, kareler ve ayarlar gider; cihaz kimliği kalır (sunucudaki silme bu kimlikle yapılır). */
export function yereliSil(cihaz: string): Kayit {
  try {
    for (const a of Object.keys(localStorage)) if (a.startsWith(KARE) || a === YAS_ANAHTARI) localStorage.removeItem(a);
  } catch {}
  const k: Kayit = { cihaz, ilerleme: {}, ayar: ilkAyar(), alim_oldu: kayitYukle().alim_oldu }; // iz kalır: onay bekleyen ödeme sonra gelebilir
  kayitYaz(k);
  return k;
}
