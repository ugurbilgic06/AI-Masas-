// Telefonda saklanan her şey. Anahtar ve biçim 1.0 ile aynıdır: güncelleyen kullanıcının
// ilerlemesi, onayı ve cihaz kimliği korunur. Yeni alanlar isteğe bağlıdır.

import { ICERIK_DILI } from "./dil";
import { hafizaSil } from "./hafiza";
import { rastgeleId } from "./yardimci";
import type { Proje } from "../icerik/tipler";
import { vitrinOku, type Vitrin } from "../icerik/vitrin";
import type { AkisKarti } from "./api";

export type Ilerleme = { adim: number; tamam: number[]; son?: number };
/** Satın almanın izi. t: başladığı an; onceki: o andaki ek dakika bakiyesi (sn); son: mağazanın yanıtı (yoksa belli değil);
 *  sn: alınan ek dakika; ilk: bundan önce alınıp hâlâ beklenen ek dakika. */
export type AlimIzi = { t: number; onceki: number; son?: "bekliyor" | "tamam" | "sahip"; sn?: number; ilk?: AlimIzi };
export type Ayar = { kamera: "user" | "environment"; kulaklik: boolean };
export type Kayit = {
  cihaz: string;
  ilerleme: Record<string, Ilerleme>;
  ayar: Ayar;
  onay?: { t: number; surum: number };
  /** "Kendi desenin": desen fotoğraflarının yurt dışındaki yapay zekâya aktarılmasına açık rıza (zaman). */
  desen_onay?: number;
  /** desen_onay verilirken gösterilen rıza metninin sürümü (yoksa 1). */
  desen_onay_surum?: number;
  son_proje?: string;
  /** Görülen davet ödülü sayısı (davet edilen + kendi kodu): her ödül bir kez duyurulur. */
  davet_odul?: number;
  /** Yarım kalan proje hatırlatması: true açık, false istemedi, yoksa henüz sorulmadı. */
  hatirlatma?: boolean;
  /** Kendi desenlerin (en yenisi başta). Tarifin bir kopyası da sunucuda bu cihaza bağlı durur. */
  desenler?: Proje[];
  /** 2.0: Keşfet'te ya da projede "Kaydet"e basılan projeler (en yenisi başta). */
  kaydedilen?: string[];
  /** 2.0.2: bu kurulumun ilk açılışı sunucuya henüz bildirilmedi. Vardan panelindeki yeni kullanıcı sayısı için
   *  /api/durum'a ilk=1 gider (kimlik değil, yalnız evet/hayır); ilk başarılı yanıttan sonra silinir. */
  ilk_acilis?: boolean;
  /** 2.0.3: bu telefonda en az bir kez abonelik görüldü. Açılışta RevenueCat'e yalnız bu varken bağlanılır. */
  abone_oldu?: boolean;
  /** Sonucu henüz öğrenilemeyen satın alma (onay bekleyen ödeme, kopan ağ, ödeme sırasında kapanan uygulama). Mağaza
   *  penceresi açılmadan yazılır, hak görününce ya da ödeme alınmadığı kesinleşince silinir. */
  bekleyen_alim?: { ek?: AlimIzi; abonelik?: AlimIzi };
  /** 2.1 Ölçüden kalıp: son girilen ölçüler (türe göre, cm), birim ve kâğıt. Yalnız bu telefonda durur. */
  kalip?: { olculer: Record<string, Record<string, number>>; birim?: "cm" | "in"; kagit?: "A4" | "Letter" };
};

const ANAHTAR = "atolyem";
// Katalog önbelleği dile göre ayrı (Türkçede eski anahtar korunur).
const PROJE_ONBELLEK = ICERIK_DILI === "tr" ? "atolyem-projeler" : `atolyem-projeler-${ICERIK_DILI}`;
const KARE = "atolyem-kare:";
const VITRIN_ONBELLEK = `atolyem-vitrin-${ICERIK_DILI}`;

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
  // Cihaz kimliği şimdi üretildiyse bu, kurulumun ilk açılışıdır (güncelleyenlerde kimlik zaten var).
  if (!d.cihaz) k.ilk_acilis = true;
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

/** Atölyenin katalog önbelleği: örgü eski anahtarda, diğerleri atölye ve dile göre ayrı. */
const katalogAnahtari = (atolye: string) => (atolye === "orgu" ? PROJE_ONBELLEK : `atolyem-katalog-${atolye}-${ICERIK_DILI}`);

export function projeOnbellek(atolye = "orgu"): Proje[] | null {
  try {
    const p = JSON.parse(localStorage.getItem(katalogAnahtari(atolye)) || "null");
    return Array.isArray(p) && p.length ? p : null;
  } catch {
    return null;
  }
}

export function projeOnbellekYaz(p: Proje[], atolye = "orgu") {
  try {
    localStorage.setItem(katalogAnahtari(atolye), JSON.stringify(p));
  } catch {}
}

const vitrinAnahtari = (atolye: string) => (atolye === "orgu" ? VITRIN_ONBELLEK : `atolyem-vitrin-${atolye}-${ICERIK_DILI}`);

/** Son vitrin (atölye sayfasının rafları); çevrimdışı açılışta kullanılır. */
export function vitrinOnbellek(atolye = "orgu"): Vitrin | null {
  try {
    return vitrinOku(JSON.parse(localStorage.getItem(vitrinAnahtari(atolye)) || "null"));
  } catch {
    return null;
  }
}

export function vitrinOnbellekYaz(v: Vitrin, atolye = "orgu") {
  try {
    localStorage.setItem(vitrinAnahtari(atolye), JSON.stringify(v));
  } catch {}
}

const AKIS_ONBELLEK = `atolyem-akis-${ICERIK_DILI}`;

/** Son Keşfet akışı. */
export function akisOnbellek(): AkisKarti[] | null {
  try {
    const a = JSON.parse(localStorage.getItem(AKIS_ONBELLEK) || "null");
    return Array.isArray(a) && a.length ? a : null;
  } catch {
    return null;
  }
}

export function akisOnbellekYaz(a: AkisKarti[]) {
  try {
    localStorage.setItem(AKIS_ONBELLEK, JSON.stringify(a));
  } catch {}
}

/** Dersin son karesi (işinin fotoğrafı). Yalnız bu telefonda durur, sunucuya gitmez. */
export function kareAl(projeId: string): string | null {
  try {
    return localStorage.getItem(KARE + projeId);
  } catch {
    return null;
  }
}

export function kareYaz(projeId: string, dataUrl: string) {
  try {
    localStorage.setItem(KARE + projeId, dataUrl);
  } catch {
    // Yer yoksa en eski kareleri silip bir kez daha dene.
    try {
      for (const a of Object.keys(localStorage).filter((x) => x.startsWith(KARE)).slice(0, 3)) localStorage.removeItem(a);
      localStorage.setItem(KARE + projeId, dataUrl);
    } catch {}
  }
}

export function kareSil(projeId: string) {
  try {
    localStorage.removeItem(KARE + projeId);
  } catch {}
}

/** "Verilerimi sil": ilerleme, onay, kareler, hoca hafızası ve ayarlar gider; cihaz kimliği kalır (sunucudaki silme bu kimlikle yapılır). */
export function yereliSil(cihaz: string): Kayit {
  try {
    for (const a of Object.keys(localStorage)) if (a.startsWith(KARE)) localStorage.removeItem(a);
    localStorage.removeItem("atolyem.yas"); // mağazanın yaş kararı (cekirdek/yas.ts)
  } catch {}
  hafizaSil();
  const k: Kayit = { cihaz, ilerleme: {}, ayar: ilkAyar() };
  kayitYaz(k);
  return k;
}
