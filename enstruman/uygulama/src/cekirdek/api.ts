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
  /** Bu ağın bugünkü ücretsiz süresi doldu (yalnız ücretsiz süresi kalan telefonda gelir). */
  ag_dolu?: boolean;
  /** Ücretsiz dersler bugünlük doluyken gelir: dakikası ya da aboneliği olan girebiliyor mu. */
  satin_alinca?: boolean;
  plan?: string;
  /** "abonelik" ya da ücretsiz sürenin dönemi ("toplam", "ay", "gun"). */
  donem?: string;
  satis?: boolean;
  /** Abonelikte bu ay kalan plan dakikası (sn); ek paketler hariç. */
  taban_kalan_sn?: number;
  plan_bitis?: number | null;
  /** Abonelik dakikalarının yenileneceği gün (ms). */
  yenilenme?: number | null;
  /** Abonelik son 7 günde bitti (mağazada yenilenmiş olabilir). */
  plan_gecti?: boolean;
  planlar?: { hoca_dk?: number; usta_dk?: number; hoca_dk_dis?: number; usta_dk_dis?: number };
  /** Abonenin mağaza bölgesi: Türkiye (TL) ya da dışarısı; dakika buna göre. */
  bolge?: "tr" | "dis";
  /** RevenueCat genel SDK anahtarları (yalnız satış açıkken). */
  rc?: { ios?: string; android?: string } | null;
  /** Ek dakika bakiyesi (sn) ve ürün → dakika haritası. */
  paket_sn?: number;
  paketler?: Record<string, number> | null;
  /** Ek adımların sayacı açık (ekAdimMi); kapalıyken alan hiç gelmez. */
  adim_say?: 1;
};

export const ilkDurum = (): Durum => ({ kalan_sn: null, hak_sn: 600, servis: true });

/** yokla: sunucu planı RevenueCat'ten hemen yeniden okur (satın alma ve geri yükleme sonrası). */
export async function durumGetir(cihaz: string, yokla = false): Promise<Durum | null> {
  // Yanıt vermeyen sunucu satın alma ekranını kilitlemesin.
  const denetim = new AbortController();
  const zaman = setTimeout(() => denetim.abort(), 12000);
  try {
    const r = await fetch(`${API}/api/durum?cihaz=${encodeURIComponent(cihaz)}${yokla ? "&yokla=1" : ""}`, { cache: "no-store", signal: denetim.signal });
    const j = (await r.json()) as Durum;
    return j.ok ? j : null;
  } catch {
    return null;
  } finally {
    clearTimeout(zaman);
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

/**
 * Kimliksiz günlük açılış sayacı (Vardan paneli; gizlilik metninde "Günlük açılış sayısı"): yalnız platform ve bu kurulumun
 * ilk açılışı mı. Cihaz kimliği gitmez. Yalnız mağaza uygulamasında (web ve yerel deneme saymaz).
 */
export async function acilisSay(yeni: boolean): Promise<boolean> {
  if (PLATFORM !== "ios" && PLATFORM !== "android") return false;
  try {
    const r = await fetch(`${API}/api/sayac`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p: PLATFORM, y: yeni ? 1 : 0 }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Canlı hocaya giden yolun sayılan adımları. Hocanın bağlandığı, ders kaydından bellidir. */
const HOCA_ADIMI = ["onay", "mikrofon", "mikrofon_yok"] as const;
/** Yalnız sunucu açtıysa (durum.adim_say) sayılan adımlar. */
const EK_ADIM = ["basla", "secim", "baglanamadi", "sure_bitti", "odeme_ekrani", "teklif", "urun_yok", "satin_al", "magaza", "vazgec", "alim_hata"] as const;
export type HocaAdimi = (typeof HOCA_ADIMI)[number] | (typeof EK_ADIM)[number];
export const ekAdimMi = (a: HocaAdimi) => (EK_ADIM as readonly string[]).includes(a);

/** Adım sayacı: açılış sayacıyla aynı yol ve kural (yalnız platform ve adım; cihaz kimliği gitmez). */
export async function adimSay(a: HocaAdimi): Promise<boolean | "desteklenmiyor"> {
  if (PLATFORM !== "ios" && PLATFORM !== "android") return false;
  try {
    const r = await fetch(`${API}/api/sayac`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p: PLATFORM, a }),
    });
    if (r.status === 400 && ekAdimMi(a)) return "desteklenmiyor";
    return r.ok;
  } catch {
    return false;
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

// Ek içerik isteği takılırsa paketli katalog ve canlı hoca beklemesin.
async function ekAl(yol: string): Promise<unknown> {
  const denetim = new AbortController();
  const zaman = setTimeout(() => denetim.abort(), 12000);
  try {
    const r = await fetch(API + yol, { signal: denetim.signal });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(zaman);
  }
}

export const ekKatalogGetir = () => ekAl("/api/katalog-ek");
export const ekDersGetir = (id: string, surum: string) =>
  ekAl(`/api/dersler/${encodeURIComponent(id)}?v=${encodeURIComponent(surum)}`);
