// Telefonda saklanan her şey (localStorage "mantia"). Doğum bilgisi, kişiler ve okuma defteri yalnız bu
// telefonda durur; sunucuya yalnız o anki okuma ya da yorum için kısa bir özet gider, saklanmaz.

import type { YorumBolumu } from "../okuma/dayanak";
import type { Portre } from "./api";
import { rastgeleId } from "./yardimci";

export type Yer = { ad: string; ulke: string; eyalet?: string; enlem: number; boylam: number; tz: string };

/** Doğum bilgisi. saat null: bilinmiyor (yükselen ve evler hesaplanmaz, Ay burcu belirsiz olabilir). */
export type Dogum = { tarih: string; saat: string | null; yer: Yer };

/** Uyum için eklenen kişi. */
export type Kisi = { id: string; ad: string; dogum: Dogum; iliski?: "partner" | "crush" | "friend" | "family" | "other" };

export type OkumaTuru = "kahve" | "cay" | "tarot" | "iching" | "el" | "harita" | "sayi";

/** Defterdeki bir okuma ya da not. Fotoğraf (fincan ya da okumanın son karesi) ayrı durur (kareAl). */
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
  /** Rehberin anlattığı yorumun tam metni, bölüm bölüm. Son okumalarda durur; eskilerde özet kalır. */
  bolumler?: YorumBolumu[];
  foto?: boolean;
  /** Kullanıcının sonradan eklediği not. */
  not?: string;
  /** Okumanın rehberi (devam edilince aynı rehber sürer). */
  rehber?: string;
  /** Konuşma izi: rehberin sözleri ve olaylar (en çok 14 satır). Yalnız son okumalarda durur; "bu okumaya devam et" için. */
  iz?: string[];
  /** Okumaya sonradan devam edildiyse son devamın anı (ms). */
  son?: number;
  /** "Okumana geri bak" hatırlatması: günü (ms) ve bildirimin numarası. */
  geriBak?: { t: number; no: number };
};

export type Ayar = {
  kamera: "user" | "environment";
  kulaklik: boolean;
  dil?: string;
  /** Görünüm: sistem (varsayılan, telefonun ayarı), açık (parşömen) ya da koyu (gece). */
  gorunum?: "sistem" | "acik" | "koyu";
  rehber?: string;
  evSistemi?: "placidus" | "whole";
  /** BaZi'de yerel gerçek güneş saati (geleneksel). Varsayılan açık. */
  gunesSaati?: boolean;
  /** Rehberin hafızası: önceki okumaların kısa notları okuma sırasında rehbere gider (sunucuda saklanmaz). Varsayılan açık. */
  hafiza?: boolean;
};

/**
 * Yarıda kalan okuma (Uğur 21 Ara): 30 dk içinde "kaldığın yerden devam" için yalnız bu telefonda durur.
 * Rehberin söyledikleri ve bulunanlar kısa bir iz olarak tutulur; devam edilince rehbere gider.
 */
export type DevamKaydi = {
  /** Okumanın kimliği: devam eden okuma aynı kimliği taşır. */
  kimlik: string;
  tur: OkumaTuru;
  rehber: string;
  niyet: string;
  acilim?: "tek" | "uclu";
  cekilen?: { kart: string; ters: boolean; pozisyon?: string }[];
  atilan?: number[];
  fincanHazir?: boolean;
  semboller: { ad: string; anlam?: string }[];
  kartlar: { kart: string; ters: boolean; pozisyon?: string }[];
  cizgiler: number[];
  /** Rehberin anlattığı bölümler. */
  bolumler?: YorumBolumu[];
  /** Rehberin okuma sonu özeti (kaydettiyse). */
  ozet: string | null;
  /** Konuşma izi: rehberin sözleri ve uygulama olayları, en yeni sonda. */
  iz: string[];
  /** Çalışan zamanlayıcılar (bildirim kimliği, etiket, bitiş anı ms). */
  zaman: { id: number; etiket: string; bitis: number }[];
  /** Okumanın şimdiye dek süresi (dk). */
  dk: number;
  /** Bu okumanın defter kaydı: devamında yenisi açılmaz, bu güncellenir. */
  defterId?: string;
  /** Son etkinlik anı (ms): devam penceresi buradan sayılır. */
  t: number;
  /** Okuma bitti mi (false: okuma sürerken uygulama kapandı). */
  bitti: boolean;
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
  /** Herkese açık günlük yorumların önbelleği (burç → yorum): tarih ya da dil değişince baştan başlar. */
  gunluk?: { tarih: string; dil: string; yorumlar: Record<string, { baslik?: string; metin: string }> };
  /** Doğum bilgisi yokken Bugün ekranında seçilen burç. */
  isaret?: string;
  /** Bugün ekranındaki hatırlatma daveti: göründüğü gün (yalnız o gün durur) ya da kapatıldıysa "kapali". */
  hatirlatmaDaveti?: string;
  /** Harita ekranındaki yazılı portre: hangi harita (iz) ve dil için yazıldıysa onunla; ikisinden biri değişince yenisi istenir. */
  portre?: { iz: string; dil: string; veri: Portre };
  /** Sabah yorumu bildirimi: açık mı, saat (gece yarısından dakika). */
  bildirim?: { acik: boolean; dk: number };
  /** Gök bildirimleri (yeni ay, dolunay, Güneş dönüşü) açık mı; yoksa kapalı. */
  gokBildirimi?: boolean;
  davet_odul?: number;
  /** İlk açılışta doğum bilgisi "Şimdi değil" ile geçildi: uygulama her açılışta yeniden sormaz. */
  dogumSonra?: boolean;
  /** Son yapılan okuma türü (Oku ekranında öne çıkar). */
  son_tur?: OkumaTuru;
  /** Yarıda kalan okuma: 30 dk içinde kaldığı yerden sürdürülebilir. */
  devam?: DevamKaydi;
  /** Ana sayfadaki "son okumana devam et" kartı kapatıldıysa o defter kaydının kimliği. */
  sonGizli?: string;
  /** El falı için ayrı onayın verildiği an (ms); yoksa el falı başlamaz. */
  elOnay?: number;
  /** Günün kartı: en son açıldığı gün (yerel YYYY-AA-GG) ve deftere yazıldıysa kaydın kimliği. */
  gununKarti?: { tarih: string; kayitId?: string };
  /** Yeni ay niyeti: hangi yeni ay (ms), kişinin satırı; dolunayda bakılıp not yazıldıysa bakildi. */
  niyet?: { ay: number; metin: string; bakildi?: boolean };
  /** Günlük açılış sayacının son bildirildiği Türkiye günü (YYYY-AA-GG). Kimlik değil; günde bir kez saymak için. */
  acilisGun?: string;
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

/** Yazılamadıysa (depo dolu) false: değişiklik bu oturumda bellekte kalır. */
export function kayitYaz(k: Kayit): boolean {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(k));
    return true;
  } catch {
    return false;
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
 *  silme bu kimlikle yapılır). Açılış sayacının günü de kalır: silen kişi ertesi gün "yeni" sayılmaz. */
export function yereliSil(cihaz: string, acilisGun?: string): Kayit {
  try {
    for (const a of Object.keys(localStorage)) if (a.startsWith(KARE)) localStorage.removeItem(a);
  } catch {}
  const k: Kayit = { cihaz, ayar: ilkAyar(), ...(acilisGun ? { acilisGun } : {}) };
  kayitYaz(k);
  return k;
}
