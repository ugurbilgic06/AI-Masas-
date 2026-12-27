// Sunucuyla konuşan tek yer (canlı ders kanalı hariç: o ders/kanal.ts'de).
// Biçim 1.0 ile aynıdır; sunucu iki sürümü birlikte karşılar.

import { ICERIK_DILI, INGILIZCE, t } from "./dil";
import type { KalipOzeti } from "../icerik/kalip";
import { API, PLATFORM, SURUM } from "./ortam";
import type { Piksel, Proje } from "../icerik/tipler";
import { vitrinOku, type Vitrin } from "../icerik/vitrin";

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
  /** Ek dakika (sunucu 0.9.0): kalan_sn bunu da içerir; taban_kalan_sn yalnız plan ya da ücretsiz süre.
   *  paketler satış açıkken ürün = dakika haritası, kapalıyken null. */
  paket_sn?: number;
  paket_bitis?: number | null;
  paketler?: Record<string, number> | null;
  taban_kalan_sn?: number;
  yenilenme?: number;
  /** servis kapalı, çünkü ücretsiz dersler bugün doldu (abonede ve ek dakikası olanda gelmez); satin_alinca: ödeyen yine girebilir. */
  ucretsiz_dolu?: boolean;
  /** Bu ağın bugünkü ücretsiz süresi doldu (yalnız ücretsiz süresi kalan telefonda). */
  ag_dolu?: boolean;
  satin_alinca?: boolean;
  /** Kimliksiz adım sayacı açık (adimBildir); kapalıyken alan hiç gelmez. */
  adim_say?: 1;
  desen?: DesenHakki;
  /** Yoklamada mağaza kaydı okunamadı: bakiyenin artmaması satın alma olmadığını göstermez. */
  okunamadi?: boolean;
};

/** Kendi desenin: sunucu kapalıysa { acik: false } ve hiçbir yerde görünmez. kalan: okutulabilecek desen
 *  (sinirsiz planda bugün için, diğerlerinde deneme hakkı). plan: günlük tavanla okuyabilen planlar. */
export type DesenHakki = { acik: boolean; kalan?: number; sinirsiz?: boolean; plan?: "usta" | "abone" | "hepsi" };
export type DesenSonucu = { ok: boolean; kod?: string; neden?: string; proje?: Proje; belirsiz?: string[]; hak?: DesenHakki; emin?: boolean; benzer?: string[] };

/** 2.0 Keşfet akışı: sosyal medyada ve dünyada öne çıkan işler. Fotoğraf ve proje Atölyem'in; kaynak dürüst yazılır. */
export type AkisKarti = {
  id: string;
  tur: "akim" | "kultur";
  atolye: string;
  proje: string;
  platform: string | null;
  etiket: string | null;
  bolge: string | null;
  baslik: string;
  metin: string;
  kaynak: string | null;
};

export const ilkDurum = (): Durum => ({ kalan_sn: null, hak_sn: 600, servis: true });

/** Durum isteğinin adresi. surum: sunucu 0.13.0 satışı sürüme göre açar (satis_surum); eski sürümler göndermez.
 *  ilk: kurulumun ilk açılışı henüz bildirilmediyse 1, değilse 0 (sunucu 0.13.5 yalnız günlük toplamı tutar). */
export const durumAdresi = (cihaz: string, yokla: boolean, ilk: boolean) =>
  `${API}/api/durum?cihaz=${encodeURIComponent(cihaz)}&surum=${encodeURIComponent(SURUM)}&ilk=${ilk ? 1 : 0}${yokla ? "&yokla=1" : ""}`;

// Açılıştaki durum isteği, kullanıcı ilk düğmeye dokunmadan önce başlar.
let adimCihazi = "";
const gidenAdimlar = new Set<string>();

export function adimSay(ad: "basla" | "onay" | "proje" | "hazirlik" | "izin" | "izin_yok" | "cagir") {
  if (!adimCihazi || gidenAdimlar.has(ad)) return;
  gidenAdimlar.add(ad);
  void fetch(`${API}/api/adim?cihaz=${encodeURIComponent(adimCihazi)}&ad=${ad}`, { keepalive: true, cache: "no-store" }).catch(() => {});
}

/** Kimliksiz adımlar: istek yalnız adımın adını taşır, kurulum başına bir kez gider. Sunucu sayacı açmadıysa hiçbir şey
 *  gönderilmez ve işaretlenmez. İşaret telefonda durur (0 bekliyor, 1 ulaştı); ulaşmayan bir sonraki açılışta yeniden denenir. */
export type Adim = "baglanamadi" | "sure_bitti" | "odeme_ekrani" | "teklif" | "urun_yok" | "satin_al" | "magaza" | "vazgec" | "alim_hata";
const ADIM_KAYDI = "atolyem.adim";
let adimIsaret: Partial<Record<Adim, 0 | 1>> | null = null;
let adimAcik = false;
let bekleyenDenendi = false;

function isaretler() {
  if (!adimIsaret) {
    try {
      const kayit: unknown = JSON.parse(localStorage.getItem(ADIM_KAYDI) || "{}");
      adimIsaret = kayit && typeof kayit === "object" && !Array.isArray(kayit) ? kayit : {};
    } catch {
      adimIsaret = {};
    }
  }
  return adimIsaret;
}

async function adimYolla(ad: Adim) {
  const isaretle = (n: 0 | 1) => {
    isaretler()[ad] = n;
    try {
      localStorage.setItem(ADIM_KAYDI, JSON.stringify(isaretler()));
    } catch {}
  };
  isaretle(0);
  try {
    if ((await fetch(`${API}/api/adim?ad=${ad}`, { keepalive: true, cache: "no-store" })).ok) isaretle(1);
  } catch {}
}

export function adimBildir(ad: Adim) {
  if (adimAcik && !(ad in isaretler())) void adimYolla(ad);
}

function adimAyari(acik: boolean) {
  adimAcik = acik;
  if (!acik || bekleyenDenendi) return;
  bekleyenDenendi = true;
  for (const ad of Object.keys(isaretler()) as Adim[]) if (!isaretler()[ad]) void adimYolla(ad);
}

// Ders sonu veya öne dönüş isteği satın alma yoklamasından sonra dönebilir.
// Yalnız daha yeni başarılı bir yanıt varsa eskisini atla.
let durumSira = 0;
let sonBasarili = 0;

export async function durumGetir(cihaz: string, yokla = false, ilk = false): Promise<Durum | null> {
  const sira = ++durumSira;
  adimCihazi = cihaz;
  // Yanıt gelmeyen ağda satın alma beklemesi sonsuza dek asılı kalmasın.
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 20_000);
  try {
    const r = await fetch(durumAdresi(cihaz, yokla, ilk), { cache: "no-store", signal: iptal.signal });
    const j = (await r.json()) as Durum;
    if (!j.ok || sira < sonBasarili) return null;
    sonBasarili = sira;
    adimAyari(j.adim_say === 1);
    return j;
  } catch {
    return null;
  } finally {
    clearTimeout(z);
  }
}

/** Uygulamanın tanıdığı katalog sürümü: sunucu 0.12.0 "katalog": 2 alanlı (1.2) projeleri yalnız k=2 gönderen
 *  uygulamaya verir; 1.0 ve 1.1 k göndermez ve ilk kataloğu alır. 2.1: kalıp projeleri "katalog": 3 (Kalıp ekranı ister). */
const KATALOG = 3;

export async function projelerGetir(atolye = "orgu"): Promise<Proje[] | null> {
  try {
    const at = atolye === "orgu" ? "" : `&atolye=${encodeURIComponent(atolye)}`;
    const r = await fetch(`${API}/api/projeler?k=${KATALOG}${at}${INGILIZCE ? `&dil=${ICERIK_DILI}` : ""}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as { projeler?: Proje[] };
    return Array.isArray(j.projeler) && j.projeler.length ? j.projeler : null;
  } catch {
    return null;
  }
}

/** Ana sayfa vitrini (sunucu 0.10.0+): kategoriler ve raflar; İngilizcede adlar İngilizce gelir. */
export async function vitrinGetir(atolye = "orgu"): Promise<Vitrin | null> {
  try {
    const r = await fetch(`${API}/api/vitrin?atolye=${encodeURIComponent(atolye)}&k=${KATALOG}${INGILIZCE ? `&dil=${ICERIK_DILI}` : ""}`, { cache: "no-store" });
    if (!r.ok) return null;
    return vitrinOku(await r.json());
  } catch {
    return null;
  }
}

/** Keşfet akışı (sunucu 0.13.0+). Eski sunucuda 404 döner; uygulama paketteki akışı kullanır. */
export async function akisGetir(): Promise<AkisKarti[] | null> {
  try {
    const r = await fetch(`${API}/api/akis${INGILIZCE ? `?dil=${ICERIK_DILI}` : ""}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as { kartlar?: AkisKarti[] };
    return Array.isArray(j.kartlar) ? j.kartlar : null;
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
      body: JSON.stringify({ ...b, platform: PLATFORM, surum: SURUM, dil: ICERIK_DILI }),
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
    const r = await fetch(`${API}/api/davet`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz, kod, ...(INGILIZCE ? { dil: ICERIK_DILI } : {}) }) });
    return (await r.json()) as DavetSonucu;
  } catch {
    return null;
  }
}

/** Desen fotoğraflarını (JPEG veri adresleri) okutur. Model yarım dakika kadar sürebilir. */
export async function desenOkut(cihaz: string, gorseller: string[]): Promise<DesenSonucu> {
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 150_000);
  try {
    const r = await fetch(`${API}/api/desen`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, gorseller, ...(INGILIZCE ? { dil: ICERIK_DILI } : {}) }),
      signal: iptal.signal,
    });
    const j = (await r.json()) as DesenSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Desen okunamadı. Bir daha dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  } finally {
    clearTimeout(z);
  }
}

/** Fotoğraftan yap: beğenilen bitmiş işin fotoğrafından tarif. atolye null ise model kendisi seçer. */
export async function fotoOkut(cihaz: string, gorsel: string, atolye: string | null): Promise<DesenSonucu> {
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), 150_000);
  try {
    const r = await fetch(`${API}/api/desen`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, tur: "foto", gorseller: [gorsel], k: KATALOG, ...(atolye ? { atolye } : {}), ...(INGILIZCE ? { dil: ICERIK_DILI } : {}) }),
      signal: iptal.signal,
    });
    const j = (await r.json()) as DesenSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Fotoğraf okunamadı. Bir daha dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  } finally {
    clearTimeout(z);
  }
}

/** 2.1 Ölçüden kalıp: kalıp telefonda çizilir; sunucu ölçülerle dikiş adımlarını yazar ve projeyi kaydeder (model yok). */
export async function kalipKaydet(cihaz: string, kalip: KalipOzeti): Promise<DesenSonucu> {
  try {
    const r = await fetch(`${API}/api/desen`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, tur: "kalip", kalip, ...(INGILIZCE ? { dil: ICERIK_DILI } : {}) }),
    });
    const j = (await r.json()) as DesenSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Kalıp kaydedilemedi. Bir daha dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  }
}

/** Ütü boncuğu deseni: desen telefonda çıkarılır, sunucu adımları yazıp ders için saklar (model yok). */
export async function pikselKaydet(cihaz: string, piksel: Piksel, baslik: string): Promise<DesenSonucu> {
  try {
    const r = await fetch(`${API}/api/desen`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cihaz, tur: "piksel", piksel, baslik, ...(INGILIZCE ? { dil: ICERIK_DILI } : {}) }),
    });
    const j = (await r.json()) as DesenSonucu;
    return j && typeof j.ok === "boolean" ? j : { ok: false, kod: "sunucu", neden: t("Desen kaydedilemedi. Bir daha dener misin?") };
  } catch {
    return { ok: false, kod: "ag", neden: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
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
