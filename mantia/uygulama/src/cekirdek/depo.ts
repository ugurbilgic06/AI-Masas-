// Telefonda saklanan her şey (localStorage "mantia"). Doğum bilgisi, kişiler ve okuma defteri yalnız bu
// telefonda durur; sunucuya yalnız o anki okuma ya da yorum için kısa bir özet gider, saklanmaz.

import { rastgeleId } from "./yardimci";

export type Yer = { ad: string; ulke: string; eyalet?: string; enlem: number; boylam: number; tz: string };

/** Doğum bilgisi. saat null: bilinmiyor (yükselen ve evler hesaplanmaz, Ay burcu belirsiz olabilir). */
export type Dogum = { tarih: string; saat: string | null; yer: Yer };

/** Uyum için eklenen kişi. */
export type Kisi = { id: string; ad: string; dogum: Dogum; iliski?: "partner" | "crush" | "friend" | "family" | "other" };

export type OkumaTuru = "kahve" | "cay" | "tarot" | "iching" | "harita";

/** Defterdeki bir okuma ya da not. Fotoğraf (okumanın son karesi) ayrı durur (kareAl). */
export type DefterKaydi = {
  id: string;
  tur: OkumaTuru | "not" | "gunluk";
  zaman: number;
  dk?: number;
  /** Okumanın özeti (rehberin okuma_bitti'de yazdığı) ya da kullanıcının notu. */
  ozet?: string;
  niyet?: string;
  semboller?: { ad: string; anlam?: string }[];
  kartlar?: { kart: string; ters: boolean; pozisyon?: string }[];
  /** I Ching: altı çizgi (6, 7, 8, 9), alttan üste. */
  cizgiler?: number[];
  foto?: boolean;
  /** Kullanıcının sonradan eklediği not. */
  not?: string;
};

export type Ayar = {
  kamera: "user" | "environment";
  kulaklik: boolean;
  dil?: string;
  /** Görünüm: sistem, açık (parşömen) ya da koyu (gece; varsayılan). */
  gorunum?: "sistem" | "acik" | "koyu";
  rehber?: string;
  evSistemi?: "placidus" | "whole";
  /** BaZi'de yerel gerçek güneş saati (geleneksel). Varsayılan açık. */
  gunesSaati?: boolean;
};

export type Kayit = {
  cihaz: string;
  ayar: Ayar;
  onay?: { t: number; surum: number };
  profil?: { ad?: string; dogumAdi?: string; dogum?: Dogum };
  kisiler?: Kisi[];
  defter?: DefterKaydi[];
  /** Günlük kişisel yorumun önbelleği: tarih (yerel YYYY-AA-GG) ve dil değişince yenilenir. */
  yorum?: { tarih: string; dil: string; metin: string; baslik?: string };
  /** Sabah yorumu bildirimi: açık mı, saat (gece yarısından dakika). */
  bildirim?: { acik: boolean; dk: number };
  davet_odul?: number;
  /** Son yapılan okuma türü (Oku ekranında öne çıkar). */
  son_tur?: OkumaTuru;
};

const ANAHTAR = "mantia";
const KARE = "mantia-kare:";

const ilkAyar = (): Ayar => ({ kamera: "environment", kulaklik: false });

export function kayitYukle(): Kayit {
  let d: Partial<Kayit> = {};
  try {
    d = JSON.parse(localStorage.getItem(ANAHTAR) || "{}");
  } catch {
    d = {};
  }
  const k: Kayit = { ...d, cihaz: d.cihaz || rastgeleId(), ayar: { ...ilkAyar(), ...(d.ayar || {}) } };
  kayitYaz(k);
  return k;
}

export function kayitYaz(k: Kayit) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(k));
  } catch {
    // Depo doluysa değişiklik bu oturumda bellekte kalır.
  }
}

/** Okumanın son karesi (fincan, kartlar...). Yalnız bu telefonda durur, sunucuya gitmez. */
export function kareAl(id: string): string | null {
  try {
    return localStorage.getItem(KARE + id);
  } catch {
    return null;
  }
}

export function kareYaz(id: string, dataUrl: string) {
  try {
    localStorage.setItem(KARE + id, dataUrl);
  } catch {
    // Yer yoksa en eski kareleri silip bir kez daha dene.
    try {
      for (const a of Object.keys(localStorage).filter((x) => x.startsWith(KARE)).slice(0, 5)) localStorage.removeItem(a);
      localStorage.setItem(KARE + id, dataUrl);
    } catch {}
  }
}

export function kareSil(id: string) {
  try {
    localStorage.removeItem(KARE + id);
  } catch {}
}

/** "Verilerimi sil": doğum bilgisi, kişiler, defter, kareler ve ayarlar gider; cihaz kimliği kalır (sunucudaki
 *  silme bu kimlikle yapılır). */
export function yereliSil(cihaz: string): Kayit {
  try {
    for (const a of Object.keys(localStorage)) if (a.startsWith(KARE)) localStorage.removeItem(a);
  } catch {}
  const k: Kayit = { cihaz, ayar: ilkAyar() };
  kayitYaz(k);
  return k;
}
