// Sunucuyla konuşan tek yer (canlı ders kanalı hariç: o ders/canli.svelte.ts'de).

import { API, PLATFORM, SURUM } from "./ortam";
import { katalogKur, type Katalog } from "../icerik/tipler";

export type Durum = {
  ok?: boolean;
  kalan_sn: number | null;
  hak_sn: number;
  /** Canlı hoca açık mı; kapalıysa nedeni: "kurulum" (sunucu henüz bağlanmadı) ya da "yogun" (günlük tavan doldu). */
  servis: boolean;
  servis_neden?: "kurulum" | "yogun" | null;
  plan?: string;
  satis?: boolean;
};

export const ilkDurum = (): Durum => ({ kalan_sn: null, hak_sn: 600, servis: true });

export async function durumGetir(cihaz: string): Promise<Durum | null> {
  try {
    const r = await fetch(`${API}/api/durum?cihaz=${encodeURIComponent(cihaz)}`, { cache: "no-store" });
    const j = (await r.json()) as Durum;
    return j.ok ? j : null;
  } catch {
    return null;
  }
}

/** Katalog ve dersler (sunucu daldaki enstruman/web/*.json'u okur). */
export async function katalogGetir(): Promise<Katalog | null> {
  try {
    const r = await fetch(`${API}/api/katalog`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as { enstrumanlar?: Parameters<typeof katalogKur>[0]; dersler?: Parameters<typeof katalogKur>[1] };
    if (!j.enstrumanlar?.enstrumanlar?.length) return null;
    return katalogKur(j.enstrumanlar, j.dersler ?? {});
  } catch {
    return null;
  }
}

export type BildirimNedeni = "uygunsuz" | "yanlis" | "teknik" | "diger";

/** "Hocayı bildir": yapay zekâ içerik bildirimi (Google Play kuralı). Son hoca sözleri de gider. */
export async function bildirGonder(cihaz: string, neden: BildirimNedeni, not: string, ders: string | null, adim: number | null, notlar: { t: number; metin: string }[]): Promise<boolean> {
  try {
    const r = await fetch(`${API}/api/bildir`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, neden, not, ders, adim, notlar, platform: PLATFORM, surum: SURUM }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** "Verilerimi sil": sunucudaki ders kayıtları bu cihazdan ayrılır. */
export async function sunucudaSil(cihaz: string): Promise<boolean> {
  try {
    const r = await fetch(`${API}/api/sil`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz }) });
    return r.ok;
  } catch {
    return false;
  }
}
