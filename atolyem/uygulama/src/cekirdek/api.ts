// Sunucuyla konuşan tek yer (canlı ders kanalı hariç: o ders/kanal.ts'de).
// Biçim 1.0 ile aynıdır; sunucu iki sürümü birlikte karşılar.

import { API, PLATFORM, SURUM } from "./ortam";
import type { Proje } from "../icerik/tipler";

export type Durum = {
  ok?: boolean;
  kalan_sn: number | null;
  hak_sn: number;
  servis: boolean;
  plan?: string;
  donem?: string;
  satis?: boolean;
  rc?: Partial<Record<"ios" | "android", string>>;
  planlar?: { hoca_dk?: number; usta_dk?: number };
  yenilenme?: number;
};

export const ilkDurum = (): Durum => ({ kalan_sn: null, hak_sn: 600, servis: true });

export async function durumGetir(cihaz: string, yokla = false): Promise<Durum | null> {
  try {
    const r = await fetch(`${API}/api/durum?cihaz=${encodeURIComponent(cihaz)}${yokla ? "&yokla=1" : ""}`, { cache: "no-store" });
    const j = (await r.json()) as Durum;
    return j.ok ? j : null;
  } catch {
    return null;
  }
}

export async function projelerGetir(): Promise<Proje[] | null> {
  try {
    const r = await fetch(`${API}/api/projeler`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as { projeler?: Proje[] };
    return Array.isArray(j.projeler) && j.projeler.length ? j.projeler : null;
  } catch {
    return null;
  }
}

export type Bildirim = {
  cihaz: string;
  neden: string;
  not: string;
  proje: string | null;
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

export async function sunucudaSil(cihaz: string): Promise<boolean> {
  try {
    const r = await fetch(`${API}/api/sil`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz }) });
    return r.ok;
  } catch {
    return false;
  }
}
