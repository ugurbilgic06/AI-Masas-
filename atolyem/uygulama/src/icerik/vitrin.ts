// Ana sayfa vitrini (1.2): kategoriler ve raflar. Sunucu (/api/vitrin) sırayı, başlıkları ve listelerin proje
// kimliklerini verir; uygulama kimlikleri kendi kataloğuyla eşler, bilmediği kimliği ve türü atlar. Sunucuya
// ulaşılamazsa son vitrin, o da yoksa paketteki web/atolyeler.json sunucudaki kurallarla burada çözülür.
// devam, kendi ve kalıp rafları cihazdaki ilerleme ve desenlerle uygulamada çizilir.

import { SERBEST, yeniMi, type Proje } from "./tipler";

export type Kategori = { id: string; ad: string };
export type RafTuru = "devam" | "kategoriler" | "liste" | "tek" | "kendi";
export type Raf = {
  tur: RafTuru;
  id: string;
  baslik: string | null;
  alt: string | null;
  /** liste: proje kimlikleri (sırasıyla) */
  projeler?: string[];
  /** tek: proje kimliği */
  proje?: string;
};
export type Vitrin = { atolye: string; kategoriler: Kategori[]; raflar: Raf[] };

const TURLER: readonly string[] = ["devam", "kategoriler", "liste", "tek", "kendi"];
const metinMi = (x: unknown, n: number): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= n;
const kimlikMi = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9-]{1,60}$/.test(x);

/** Sunucunun ya da önbelleğin vitrinini doğrular; bozuk alanlar atılır, kullanılamıyorsa null. */
export function vitrinOku(j: unknown): Vitrin | null {
  const v = j as { atolye?: unknown; kategoriler?: unknown; raflar?: unknown } | null;
  if (!v || typeof v !== "object" || !Array.isArray(v.raflar)) return null;
  const kategoriler = (Array.isArray(v.kategoriler) ? v.kategoriler : [])
    .filter((k): k is Kategori => !!k && kimlikMi(k.id) && metinMi(k.ad, 60))
    .map((k) => ({ id: k.id, ad: k.ad }));
  const raflar: Raf[] = [];
  for (const r of v.raflar as Partial<Raf>[]) {
    if (!r || typeof r.tur !== "string" || !TURLER.includes(r.tur)) continue;
    const raf: Raf = {
      tur: r.tur,
      id: kimlikMi(r.id) ? r.id : r.tur,
      baslik: metinMi(r.baslik, 60) ? r.baslik : null,
      alt: metinMi(r.alt, 120) ? r.alt : null,
    };
    if (raf.tur === "liste") {
      raf.projeler = (Array.isArray(r.projeler) ? r.projeler : []).filter(kimlikMi);
      if (!raf.projeler.length) continue;
    }
    if (raf.tur === "tek") {
      if (!kimlikMi(r.proje)) continue;
      raf.proje = r.proje;
    }
    if (raflar.some((x) => x.id === raf.id)) continue;
    raflar.push(raf);
  }
  // Devam ve kendi işin her zaman görünür: vitrin unutmuşsa başa ve sona eklenir.
  if (!raflar.some((r) => r.tur === "devam")) raflar.unshift({ tur: "devam", id: "devam", baslik: null, alt: null });
  if (!raflar.some((r) => r.tur === "kendi")) raflar.push({ tur: "kendi", id: "kendi", baslik: null, alt: null });
  return { atolye: kimlikMi(v.atolye) ? v.atolye : "orgu", kategoriler, raflar };
}

// ---------- paketteki tanımdan çözme (sunucudaki raflariCoz ile aynı kurallar) ----------
type Kosul = { seviye?: string[]; sure_dk_en_cok?: number; kategori?: string[]; etiket?: string[]; yeni?: boolean };
type RafTanimi = {
  tur: string;
  id?: string;
  baslik?: string;
  baslik_en?: string;
  alt?: string;
  alt_en?: string;
  bayrak?: string;
  proje?: string;
  projeler?: string[];
  kosul?: Kosul;
  en_cok?: number;
  en_az?: number;
};
export type AtolyeTanimi = { id: string; kategoriler?: { id: string; ad: string; ad_en?: string }[]; raflar?: RafTanimi[] };

const kategorisi = (p: Proje) => (Array.isArray(p.kategori) ? p.kategori : []);

function kosulUyar(p: Proje, k: Kosul, simdi: number): boolean {
  if (Array.isArray(k.seviye) && !k.seviye.includes(p.seviye ?? "")) return false;
  if (Number(k.sure_dk_en_cok) > 0 && !(Number(p.sure_dk) > 0 && Number(p.sure_dk) <= Number(k.sure_dk_en_cok))) return false;
  if (Array.isArray(k.kategori) && !kategorisi(p).some((x) => k.kategori!.includes(x))) return false;
  if (Array.isArray(k.etiket) && !(p.etiket ?? []).some((x) => k.etiket!.includes(x))) return false;
  if (k.yeni && !yeniMi(p, simdi)) return false;
  return true;
}

/** Atölye tanımını kataloğa göre çözer. Koşullar Türkçe katalogla değerlendirilir (seviye adları Türkçedir);
 *  kimlikler bütün dillerde aynıdır. Bayraklı raflar sunucu ayarına bağlı olduğu için burada çıkmaz. */
export function vitrinCoz(at: AtolyeTanimi, katalog: Proje[], en: boolean, simdi = Date.now()): Vitrin {
  const liste = katalog.filter((p) => p.id !== SERBEST && p.adimlar?.length);
  const varMi = new Set(liste.map((p) => p.id));
  const raflar: Raf[] = [];
  for (const r of at.raflar ?? []) {
    if (r.bayrak || !TURLER.includes(r.tur)) continue;
    const raf: Raf = {
      tur: r.tur as RafTuru,
      id: r.id || r.tur,
      baslik: (en && r.baslik_en) || r.baslik || null,
      alt: (en && r.alt_en) || r.alt || null,
    };
    if (raf.tur === "liste") {
      let ids = Array.isArray(r.projeler)
        ? r.projeler.filter((id, i, a) => varMi.has(id) && a.indexOf(id) === i)
        : liste.filter((p) => kosulUyar(p, r.kosul ?? {}, simdi)).map((p) => p.id);
      if (Number(r.en_cok) > 0) ids = ids.slice(0, Number(r.en_cok));
      if (ids.length < Math.max(1, Number(r.en_az) || 1)) continue;
      raf.projeler = ids;
    } else if (raf.tur === "tek") {
      if (!r.proje || !varMi.has(r.proje)) continue;
      raf.proje = r.proje;
    }
    raflar.push(raf);
  }
  const kategoriler = (at.kategoriler ?? [])
    .filter((k) => liste.some((p) => kategorisi(p).includes(k.id)))
    .map((k) => ({ id: k.id, ad: (en && k.ad_en) || k.ad }));
  return vitrinOku({ atolye: at.id, kategoriler, raflar })!;
}

// ---------- ekranda ----------
export type KategoriSayili = Kategori & { sayi: number };

/** Vitrinin kategorileri, uygulamanın kataloğundaki proje sayısıyla; boş kategori düşer. */
export function kategoriSay(v: Vitrin, projeler: Proje[]): KategoriSayili[] {
  return v.kategoriler.map((k) => ({ ...k, sayi: projeler.filter((p) => kategorisi(p).includes(k.id)).length })).filter((k) => k.sayi > 0);
}

/** Kategorideki projeler (katalog sırasıyla). */
export const kategoriProjeleri = (id: string, projeler: Proje[]) => projeler.filter((p) => kategorisi(p).includes(id));

/** Rafın kimliklerini uygulamanın projelerine eşler; bilinmeyen kimlik atlanır. */
export function rafProjeleri(r: Raf, bul: (id: string) => Proje | null): Proje[] {
  const ids = r.tur === "tek" ? [r.proje ?? ""] : (r.projeler ?? []);
  return ids.map(bul).filter((p): p is Proje => !!p && p.id !== SERBEST && !p.desen);
}
