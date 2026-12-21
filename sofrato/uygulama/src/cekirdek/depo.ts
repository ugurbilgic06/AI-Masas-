// Telefonda saklanan her şey. Anahtar ve biçim 1.0 ile aynıdır: güncelleyen kullanıcının
// ilerlemesi, onayı ve cihaz kimliği korunur. Yeni alanlar isteğe bağlıdır.

import { rastgeleId } from "./yardimci";
import type { Katalog, Tarif } from "../icerik/tipler";
import type { DolapOneri } from "./api";
import type { Profil } from "../icerik/profil";
import type { DefterKaydi } from "../icerik/defter";
import type { PlanGunleri } from "../icerik/plan";
import type { ElleKalem } from "../icerik/alisveris";

export type Ilerleme = { adim: number; tamam: number[]; son?: number };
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
};
export type Kayit = {
  cihaz: string;
  ilerleme: Record<string, Ilerleme>;
  ayar: Ayar;
  onay?: { t: number; surum: number };
  /** "Kendi desenin": desen fotoğraflarının yurt dışındaki yapay zekâya aktarılmasına açık rıza (zaman). */
  desen_onay?: number;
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
  dolap?: { malzemeler: string[]; temel: boolean; tercih?: string; oneriler?: DolapOneri[]; imza?: string };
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
  /** Favori tarifler (kimlik; en son eklenen başta). Yalnız bu telefonda durur. */
  favoriler?: string[];
};

const ANAHTAR = "sofrato";
const TARIF_ONBELLEK = "sofrato-tarifler";
const KARE = "sofrato-kare:";

const ilkAyar = (): Ayar => ({ kamera: "user", kulaklik: false });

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
    ilerleme: d.ilerleme || {},
    ayar: { ...ilkAyar(), ...(d.ayar || {}) },
  };
  kayitYaz(k);
  return k;
}

export function kayitYaz(k: Kayit) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(k));
  } catch {
    // Depo doluysa ilerleme bu oturumda bellekte kalır.
  }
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
    localStorage.setItem(KARE + tarifId, dataUrl);
  } catch {
    // Yer yoksa en eski kareleri silip bir kez daha dene.
    try {
      for (const a of Object.keys(localStorage).filter((x) => x.startsWith(KARE)).slice(0, 3)) localStorage.removeItem(a);
      localStorage.setItem(KARE + tarifId, dataUrl);
    } catch {}
  }
}

export function kareSil(tarifId: string) {
  try {
    localStorage.removeItem(KARE + tarifId);
  } catch {}
}

/** "Verilerimi sil": ilerleme, onay, kareler ve ayarlar gider; cihaz kimliği kalır (sunucudaki silme bu kimlikle yapılır). */
export function yereliSil(cihaz: string): Kayit {
  try {
    for (const a of Object.keys(localStorage)) if (a.startsWith(KARE)) localStorage.removeItem(a);
  } catch {}
  const k: Kayit = { cihaz, ilerleme: {}, ayar: ilkAyar() };
  kayitYaz(k);
  return k;
}
