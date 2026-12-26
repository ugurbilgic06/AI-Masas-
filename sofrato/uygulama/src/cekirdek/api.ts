// Sunucuyla konuşan tek yer (canlı ders kanalı hariç: o ders/kanal.ts'de).
// Biçim 1.0 ile aynıdır; sunucu iki sürümü birlikte karşılar.

import { API, PLATFORM, SURUM } from "./ortam";
import { yasDenetle, yasMesaji } from "./yas";
import type { Katalog, Tarif } from "../icerik/tipler";

import { dil, t } from "../dil/dil";
import { olcuSistemi } from "../icerik/olcu";
export type Durum = {
  ok?: boolean;
  kalan_sn: number | null;
  hak_sn: number;
  servis: boolean;
  /** Canlı şef kapalıysa nedeni: "kurulum" (sunucu henüz bağlanmadı) ya da "yogun" (günlük tavan doldu). */
  servis_neden?: "kurulum" | "yogun" | null;
  /** Bu ağın bugünkü ücretsiz süresi doldu mu (abonede ve ek dakikası olanda hep false). */
  ag_dolu?: boolean;
  /** Bugünlük dolan yalnız ücretsiz süre: planı ya da ek dakikası olan şu an girebilir (eski sunucu alanı göndermez). */
  satin_alinca?: boolean;
  plan?: string;
  donem?: string;
  satis?: boolean;
  rc?: Partial<Record<"ios" | "android", string>>;
  planlar?: { sef_dk?: number; bassef_dk?: number };
  yenilenme?: number;
  /** Ek dakika paketleri: kalan bakiye (sn), en yakın bitiş (süresizse null) ve satıştaki ürünler (ürün = dakika). */
  paket_sn?: number;
  paket_bitis?: number | null;
  /** Sunucunun işlediği ek dakika alımlarının sayısı (harcananlar dahil). */
  paket_adet?: number;
  paketler?: Record<string, number> | null;
  /** Yalnız plandan ya da ücretsiz süreden kalan (sn); kalan_sn buna ek dakikayı da katar. */
  taban_kalan_sn?: number;
  desen?: DesenHakki;
  /** Dolap: şefin önerileri açık mı (kapalıyken katalog eşleştirmesi yine çalışır). */
  dolap?: { acik: boolean };
  /** Bütün listeyi tek sayfada açabilen marketler (sunucuda anahtarı kayıtlı olanlar, ör. "instacart"). */
  sepet?: string[];
  /** Kimliksiz adım sayacı açık mı; kapalıyken sunucu alanı hiç göndermez. */
  adim_say?: number;
};

/** Kendi desenin: sunucu kapalıysa { acik: false } ve hiçbir yerde görünmez. kalan: okutulabilecek desen
 *  (sinirsiz planda bugün için, diğerlerinde deneme hakkı). plan: günlük tavanla okuyabilen planlar. */
export type DesenHakki = { acik: boolean; kalan?: number; sinirsiz?: boolean; plan?: "bassef" | "abone" | "hepsi" };
/** kapak: kaynağın kapak karesi (veri adresi; yalnız Gördüğünü pişir). */
export type DesenSonucu = { ok: boolean; kod?: string; neden?: string; tarif?: Tarif; belirsiz?: string[]; hak?: DesenHakki; kapak?: string };

export const ilkDurum = (): Durum => ({ kalan_sn: null, hak_sn: 600, servis: true });

export async function durumGetir(cihaz: string, yokla = false): Promise<Durum | null> {
  // Yanıt vermeyen sunucu satın alma ekranını kilitlemesin.
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 15_000);
  try {
    const r = await fetch(`${API}/api/durum?cihaz=${encodeURIComponent(cihaz)}${yokla ? "&yokla=1" : ""}`, { cache: "no-store", signal: iptal.signal });
    const j = (await r.json()) as Durum;
    return j.ok ? j : null;
  } catch {
    return null;
  } finally {
    clearTimeout(z);
  }
}

/** Raflar ve tarifler (sunucu web/tarifler.json'u, Türkçe dışında web/diller/<dil>/tarifler.json'u daldan okur).
 *  Çevirisi henüz olmayan dilde sunucu Türkçeyi döndürür; o zaman null (uygulamadaki yerel katalog kalır). */
export async function katalogGetir(dil = "tr"): Promise<Katalog | null> {
  try {
    const r = await fetch(`${API}/api/tarifler${dil === "tr" ? "" : `?dil=${encodeURIComponent(dil)}`}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as Partial<Katalog> & { dil?: string };
    if (!Array.isArray(j.tarifler) || !j.tarifler.length) return null;
    if ((j.dil ?? "tr") !== dil) return null;
    return { raflar: Array.isArray(j.raflar) ? j.raflar : [], tarifler: j.tarifler as Tarif[] };
  } catch {
    return null;
  }
}

export type Bildirim = {
  cihaz: string;
  neden: string;
  not: string;
  tarif: string | null;
  adim: number | null;
  ders_suruyor: boolean;
  notlar: { t: number; adim: number | null; metin: string }[];
};

export async function bildirGonder(b: Bildirim): Promise<boolean> {
  try {
    const r = await fetch(`${API}/api/bildir`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...b, platform: PLATFORM, surum: SURUM }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Arkadaş daveti: sunucu kapalıysa yalnız { acik: false } döner. */
export type Davet = {
  acik: boolean;
  sn?: number;
  max?: number;
  esik_sn?: number;
  kod?: string | null;
  kazanilan?: number;
  bekleyen?: number;
  girdigi?: "bekliyor" | "verildi" | null;
  girebilir?: boolean;
};
export type DavetSonucu = Davet & { ok: boolean; neden?: string; verildi?: boolean };

export async function davetGetir(cihaz: string): Promise<Davet | null> {
  try {
    const r = await fetch(`${API}/api/davet?cihaz=${encodeURIComponent(cihaz)}`, { cache: "no-store" });
    const j = (await r.json()) as Davet & { ok?: boolean };
    return j.ok ? j : null;
  } catch {
    return null;
  }
}

export async function davetGonder(cihaz: string, kod: string): Promise<DavetSonucu | null> {
  try {
    const r = await fetch(`${API}/api/davet`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz, kod }) });
    return (await r.json()) as DavetSonucu;
  } catch {
    return null;
  }
}

/** Modele giden her istekten önce: mağaza 18 yaş altı dediyse ya da yaşı paylaşmadıysa istek hiç gönderilmez. */
async function yasEngeli(): Promise<{ ok: false; kod: string; neden: string } | null> {
  const k = await yasDenetle();
  return k === "serbest" ? null : { ok: false, kod: `yas_${k}`, neden: yasMesaji(k) };
}

/** Desen fotoğraflarını (JPEG veri adresleri) okutur. Model yarım dakika kadar sürebilir. */
export async function desenOkut(cihaz: string, gorseller: string[]): Promise<DesenSonucu> {
  const yas = await yasEngeli();
  if (yas) return yas;
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 150_000);
  try {
    const r = await fetch(`${API}/api/desen`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, gorseller, dil: dil() }),
      signal: iptal.signal,
    });
    const j = (await r.json()) as DesenSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Tarif okunamadı. Bir daha dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  } finally {
    clearTimeout(z);
  }
}

/** Gördüğünü pişir: bağlantı ya da yazı (baglanti) veya yemek fotoğrafı (yemek). Model video izlerse 1-2 dk sürebilir. */
export type GorGovde = { cihaz: string; tur: "baglanti" | "yemek"; baglanti?: string; metin?: string; gorseller?: string[] };
export async function gorOkut(govde: GorGovde): Promise<DesenSonucu> {
  const yas = await yasEngeli();
  if (yas) return yas;
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 180_000);
  try {
    const r = await fetch(`${API}/api/gor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...govde, dil: dil() }),
      signal: iptal.signal,
    });
    const j = (await r.json()) as DesenSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Tarif okunamadı. Bir daha dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  } finally {
    clearTimeout(z);
  }
}

/** Dolabı fotoğrafla: fotoğrafta görünen malzemeler (emin: false olanlar öneri olarak gösterilir). */
export type DolapFotoSonucu = { ok: boolean; kod?: string; neden?: string; malzemeler?: { ad: string; emin: boolean }[] };
export async function dolapFotoOkut(cihaz: string, gorseller: string[]): Promise<DolapFotoSonucu> {
  const yas = await yasEngeli();
  if (yas) return yas;
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 90_000);
  try {
    const r = await fetch(`${API}/api/dolap/foto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, gorseller, dil: dil() }),
      signal: iptal.signal,
    });
    const j = (await r.json()) as DolapFotoSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Şef şu an cevap veremedi. Biraz sonra tekrar dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  } finally {
    clearTimeout(z);
  }
}

export async function desenSunucudaSil(cihaz: string, id: string): Promise<boolean> {
  try {
    const r = await fetch(`${API}/api/desen/sil`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz, id }) });
    return r.ok;
  } catch {
    return false;
  }
}

export async function sunucudaSil(cihaz: string): Promise<boolean> {
  try {
    const r = await fetch(`${API}/api/sil`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz }) });
    return r.ok;
  } catch {
    return false;
  }
}

/** Şefin dolaba göre önerisi. tarif_id: öneri tarife çevrildiyse telefondaki tarifin kimliği (yalnız uygulamada). */
export type DolapOneri = { baslik: string; alt: string; sure_dk: number; seviye: string; kullanilan: string[]; eksik: string[]; tarif_id?: string };
export type DolapSonucu = { ok: boolean; kod?: string; neden?: string; oneriler?: DolapOneri[]; tarif?: Tarif };
type DolapGovde = {
  cihaz: string;
  malzemeler: string[];
  temel: boolean;
  tercih?: string;
  oneri?: { baslik: string; alt: string };
  /** Mutfak profili (diyet, kaçınılanlar virgülle, seviye); sunucuda saklanmaz. */
  profil?: { diyet?: string; kacin?: string; seviye?: string };
  /** "sor": tarifi Şefe sor'da şef istedi (dolap boş olabilir). */
  kaynak?: "sor";
};

/** Dolap: "oneri" 4 yemek önerisi, "tarif" seçilen öneriden adım adım tarif. Model 5-20 sn sürebilir. */
export async function dolapIste(tur: "oneri" | "tarif", govde: DolapGovde): Promise<DolapSonucu> {
  const yas = await yasEngeli();
  if (yas) return yas;
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 90_000);
  try {
    const r = await fetch(`${API}/api/dolap/${tur}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Şefin önerisi ve tarifi kullanıcının dilinde ve ölçü sisteminde gelir.
      body: JSON.stringify({ ...govde, dil: dil(), olcu: olcuSistemi() }),
      signal: iptal.signal,
    });
    const j = (await r.json()) as DolapSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Şef şu an cevap veremedi. Biraz sonra tekrar dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  } finally {
    clearTimeout(z);
  }
}

/** Tek dokunuşla alışveriş: listeyi marketin tek sayfasında açar (şimdilik Instacart). url yoksa kod nedenini söyler. */
export type SepetSonucu = { ok: boolean; url?: string; kod?: string };
export async function sepetIste(govde: { cihaz: string; market: string; baslik: string; kalemler: { ad: string; olculer: { birim: string; miktar: number }[] }[] }): Promise<SepetSonucu> {
  try {
    const r = await fetch(`${API}/api/sepet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...govde, platform: PLATFORM, surum: SURUM }),
    });
    const j = (await r.json().catch(() => ({}))) as SepetSonucu;
    return j.ok && typeof j.url === "string" && /^https:\/\//.test(j.url) ? j : { ok: false, kod: j.kod || "ag" };
  } catch {
    return { ok: false, kod: "ag" };
  }
}
