// Sunucuyla konuşan tek yer (canlı okuma kanalı hariç: o okuma/motor.svelte.ts'de).
import { API, PLATFORM, SURUM } from "./ortam";
import { jsonCoz } from "./yardimci";
import { dil, t } from "../dil/dil";
import type { PortreGirdisi } from "../gok/kisi";

export type Plan = "ucretsiz" | "plus" | "pro";

export type Durum = {
  ok?: boolean;
  plan?: Plan;
  /** Canlı okuma için kalan saniye (plan dakikaları + paketler; ücretsizde tanışma süresi). */
  kalan_sn: number | null;
  hak_sn: number;
  /** Kalan sürenin satın alınmış dakika paketlerinden gelen kısmı. */
  paket_sn?: number;
  servis: boolean;
  servis_neden?: "kurulum" | "yogun" | null;
  satis?: boolean;
  rc?: Partial<Record<"ios" | "android", string>>;
  planlar?: { plus_dk?: number; pro_dk?: number };
  yenilenme?: number;
  /** Mağaza incelemesi: inceleme kodu girilmiş cihaz (Pro gibi açık, dakikalar her gün yenilenir). */
  inceleme?: boolean;
  donem?: string;
  /** Bulunulan yer: kapali ise uygulama bu ülkede kullanılamaz; ucretli_kapali ise canlı okuma ve satış kapalı
   *  (ör. Pennsylvania), ücretsiz bölümler açık. */
  bolge?: { ulke?: string; eyalet?: string; kapali?: boolean; ucretli_kapali?: boolean; el_kapali?: boolean };
};

export const ilkDurum = (): Durum => ({ kalan_sn: null, hak_sn: 180, servis: true });

async function al<T>(yol: string, ms = 20_000): Promise<T | null> {
  // Zayıf ağda yanıt hiç gelmeyebilir: ekran sonsuza dek beklemesin.
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), ms);
  try {
    const r = await fetch(`${API}${yol}`, { cache: "no-store", signal: iptal.signal });
    const j = jsonCoz(await r.text()) as T & { ok?: boolean };
    return j && j.ok ? j : null;
  } catch {
    return null;
  } finally {
    clearTimeout(z);
  }
}

async function gonder<T>(yol: string, govde: unknown, ms = 30_000): Promise<(T & { ok: boolean; kod?: string; neden?: string }) | null> {
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), ms);
  try {
    const r = await fetch(`${API}${yol}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde), signal: iptal.signal });
    return jsonCoz(await r.text()) as T & { ok: boolean; kod?: string; neden?: string };
  } catch {
    return null;
  } finally {
    clearTimeout(z);
  }
}

/** Günlük açılış sayacı: günde bir kez "açıldı", ilk açılışta "yeni". Cihaz kimliği gönderilmez. */
export async function acilisBildir(yeni: boolean): Promise<boolean> {
  const r = await gonder<{ ok: boolean }>("/api/acilis", { yeni, platform: PLATFORM }, 15_000);
  return !!r?.ok;
}

export const durumGetir = (cihaz: string, yokla = false) =>
  al<Durum>(`/api/durum?cihaz=${encodeURIComponent(cihaz)}&platform=${PLATFORM}&surum=${SURUM}${yokla ? "&yokla=1" : ""}`, 12_000);

/** Herkese açık günlük burç yorumu (Güneş burcuna göre). */
export const gunlukGetir = (isaret: string, tarih: string) =>
  al<{ baslik?: string; metin: string; tarih: string }>(`/api/gunluk?isaret=${isaret}&tarih=${tarih}&dil=${dil()}`, 60_000); // günün ilk isteğinde yorum o an yazılır

export type YorumSonucu = { ok: boolean; kod?: string; neden?: string; baslik?: string; metin?: string };

/** Kişiye özel günlük yorum (abonelik): haritanın ve günün transitlerinin özeti gider, saklanmaz. */
export async function yorumGetir(cihaz: string, tarih: string, harita: string, transit: string, gok: string): Promise<YorumSonucu> {
  const r = await gonder<YorumSonucu>("/api/yorum", { cihaz, tarih, harita, transit, gok, dil: dil(), platform: PLATFORM, surum: SURUM }, 60_000);
  return r ?? { ok: false, kod: "ag", neden: t("Couldn't connect. Check your internet and try again.") };
}

/** İki kişinin uyum yorumu (abonelik). */
export async function uyumGetir(cihaz: string, a: string, b: string, iliski: string): Promise<YorumSonucu> {
  const r = await gonder<YorumSonucu>("/api/uyum", { cihaz, a, b, iliski, dil: dil(), platform: PLATFORM, surum: SURUM }, 60_000);
  return r ?? { ok: false, kod: "ag", neden: t("Couldn't connect. Check your internet and try again.") };
}

/** Harita ekranındaki yazılı portrenin bir bölümü; metin ve dayanak yalnız açıksa gelir. */
export type PortreBolumu = { id: "ic" | "ask" | "is" | "dugum" | "yetenek"; baslik: string; metin?: string; dayanak?: string[] };

export type Portre = {
  /** Bölümler açık mı (Plus ve Pro; satış kapalıyken herkes). Değilse yalnız bölüm başlıkları gelir. */
  tam: boolean;
  baslik: string;
  acilis: string;
  bolumler: PortreBolumu[];
  imza: string;
};

/** Doğum haritasının yazılı portresi: hesaplanmış harita gider (doğum tarihi, saati ve yeri gitmez). Yazılması yarım dakikayı bulabilir. */
export async function portreGetir(cihaz: string, harita: PortreGirdisi): Promise<Partial<Portre> & { ok: boolean; kod?: string; neden?: string }> {
  const r = await gonder<Portre>("/api/portre", { cihaz, harita, dil: dil(), platform: PLATFORM, surum: SURUM }, 100_000);
  return r ?? { ok: false, kod: "ag", neden: t("Couldn't connect. Check your internet and try again.") };
}

export type Bildirim = {
  cihaz: string;
  neden: string;
  not: string;
  tur: string | null;
  okuma_suruyor: boolean;
  notlar: { t: number; metin: string }[];
};

export async function bildirGonder(b: Bildirim): Promise<boolean> {
  const r = await gonder<object>("/api/bildir", { ...b, platform: PLATFORM, surum: SURUM });
  return !!r?.ok;
}

export type IncelemeSonucu = Partial<Durum> & { ok: boolean; kod?: string; neden?: string };

/** Google Play incelemesi: incelemecinin kodu bu telefonda Mantia Pro'yu açar (yalnız Android; Apple 3.1.1 yüzünden iPhone'da yok). */
export async function incelemeKoduGonder(cihaz: string, kod: string): Promise<IncelemeSonucu> {
  const r = await gonder<Partial<Durum>>("/api/inceleme", { cihaz, kod, platform: PLATFORM, surum: SURUM });
  return r ?? { ok: false, kod: "ag", neden: t("Couldn't connect. Check your internet and try again.") };
}

export async function sunucudaSil(cihaz: string): Promise<boolean> {
  const r = await gonder<object>("/api/sil", { cihaz });
  return !!r?.ok;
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

export const davetGetir = (cihaz: string) => al<Davet>(`/api/davet?cihaz=${encodeURIComponent(cihaz)}`);
export const davetGonder = (cihaz: string, kod: string) => gonder<DavetSonucu>("/api/davet", { cihaz, kod });
