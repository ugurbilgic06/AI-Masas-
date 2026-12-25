// Dolap: elindeki malzemeler, onlarla yapılabilecek katalog tarifleri ve şefin önerileri.
// Malzeme listesi telefonda durur; şefin önerisi istenince sunucu üzerinden modele gider, saklanmaz.

import { dolapFotoOkut, dolapIste, type DolapOneri } from "./api";
import { jpegHazirla } from "./gorsel";
import { aktarimIste, aktarimOnayli, desenKaldir, desenler, durum, git, icerik, kaydet, kayit, olcuyeUyar, profil, profileUyar } from "./uygulama.svelte";
import { titres } from "./platform";
import { sadelestir } from "../icerik/kesfet";
import { eslestir, malzemeAdi, type Eslesme } from "../icerik/malzemeler";
import type { Tarif } from "../icerik/tipler";
import { profilGonder } from "../icerik/profil";

import { m, t } from "../dil/dil";
export type { DolapOneri, Eslesme };

/** Şefe isteğe bağlı tercih (tek seçim; yeniden dokununca kalkar). */
export const TERCIHLER = [m("Hızlı"), m("Hafif"), m("Doyurucu"), m("Tatlı"), m("Misafirlik")] as const;
export const EN_COK_MALZEME = 40;
const EN_COK_TARIF = 20;

/** İstek sürerken ("oneri", "foto" ya da tarife çevrilen önerinin sırası) ve son hata. */
export const dolap = $state({ bekliyor: null as null | "oneri" | "foto" | number, hata: "", fotoNot: "", oneriler: [] as string[] });

const veri = () => (kayit.dolap ??= { malzemeler: [], temel: true });
const imza = () => JSON.stringify([malzemeler().map(sadelestir).sort(), temelVar(), tercih(), profilGonder(profil())]);

export const malzemeler = (): string[] => kayit.dolap?.malzemeler ?? [];
/** Alışveriş listesinden alınıp giren malzemenin alınan satırları (sade ad → satır anahtarları). Listeden giren "tavuk"
 *  yalnız alınan satırı karşılar (göğüs alındı, baget alınmadı); elle eklenen malzeme bütün çeşitlerini. */
export const alinanSatirlar = (): Record<string, string[]> => kayit.dolap?.satirlar ?? {};
export const temelVar = (): boolean => kayit.dolap?.temel ?? true;
export const tercih = (): string => kayit.dolap?.tercih ?? "";

/** Malzemeyi ekler (sözlükteki yazılışıyla). Boşsa, zaten varsa ya da liste doluysa false. satir: alışveriş listesinden
 *  alındıysa listedeki satırı, ad olduğu gibi girer; listeden girmiş malzemenin yeni bir satırı da eklenmiş sayılır
 *  (bk. alinanSatirlar). */
export function malzemeEkle(yazi: string, satir?: string): boolean {
  const ad = satir ? yazi : malzemeAdi(yazi);
  if (!ad) return false;
  const d = veri();
  const k = sadelestir(ad);
  const vardi = d.malzemeler.some((m) => sadelestir(m) === k);
  if (!vardi && d.malzemeler.length >= EN_COK_MALZEME) {
    dolap.hata = t("Dolapta en çok {0} malzeme olabilir.", EN_COK_MALZEME);
    return false;
  }
  const { [k]: onceki, ...obur } = d.satirlar ?? {};
  const yeniSatir = !!satir && !!onceki && !onceki.includes(satir);
  if (!satir) {
    if (onceki) d.satirlar = obur;
  } else if (!vardi || yeniSatir) d.satirlar = { ...obur, [k]: [...(onceki ?? []), satir] };
  if (!vardi) {
    d.malzemeler = [...d.malzemeler, ad];
    dolap.hata = "";
  }
  kaydet();
  return !vardi || yeniSatir;
}

/**
 * Dolabı fotoğrafla: buzdolabı, kiler ya da tezgâh fotoğrafındaki malzemeler. Şefin emin olduğu malzemeler
 * Dolap'a eklenir, emin olmadıkları dokununca eklenecek öneri olarak kalır. Fotoğraf saklanmaz.
 */
export async function dolapFotoOku(dosyalar: Blob[]): Promise<void> {
  if (dolap.bekliyor !== null) return;
  dolap.bekliyor = "foto";
  dolap.hata = "";
  dolap.fotoNot = "";
  try {
    let gorseller: string[];
    try {
      gorseller = await Promise.all(dosyalar.slice(0, 3).map((f) => jpegHazirla(f, 1600, 0.85)));
    } catch {
      dolap.hata = t("Fotoğraflardan biri açılamadı. Başka bir fotoğraf seçer misin?");
      return;
    }
    const r = await dolapFotoOkut(kayit.cihaz, gorseller);
    if (!r.ok || !r.malzemeler) {
      dolap.hata = r.neden ? t(r.neden) : t("Şef şu an cevap veremedi. Biraz sonra tekrar dener misin?");
      return;
    }
    const eklenen: string[] = [];
    const oneri: string[] = [];
    for (const x of r.malzemeler) {
      if (x.emin) {
        if (malzemeEkle(x.ad)) eklenen.push(malzemeAdi(x.ad));
      } else {
        const ad = malzemeAdi(x.ad);
        if (ad && !malzemeler().some((m) => sadelestir(m) === sadelestir(ad)) && !oneri.some((m) => sadelestir(m) === sadelestir(ad))) oneri.push(ad);
      }
    }
    dolap.oneriler = oneri.slice(0, 12);
    dolap.fotoNot = eklenen.length ? t("Fotoğraftan {0} malzeme eklendi.", eklenen.length) : oneri.length ? t("Emin olamadıklarımı aşağıda gösterdim; dokununca eklenir.") : t("Fotoğrafta yeni bir malzeme bulamadım.");
    if (eklenen.length) titres("basari");
  } finally {
    dolap.bekliyor = null;
  }
}

/** Şefin emin olamadığı bir malzemeyi ekler ya da öneriyi kaldırır. */
export function oneriEkle(ad: string) {
  malzemeEkle(ad);
  dolap.oneriler = dolap.oneriler.filter((x) => x !== ad);
}
export function oneriKaldir(ad: string) {
  dolap.oneriler = dolap.oneriler.filter((x) => x !== ad);
}

export function malzemeCikar(ad: string) {
  const d = veri();
  d.malzemeler = d.malzemeler.filter((m) => m !== ad);
  if (d.satirlar) delete d.satirlar[sadelestir(ad)];
  kaydet();
}

/** Bütün malzemeleri ve şefin önerilerini siler (hazırlanmış tarifler kalır). */
export function dolapBosalt() {
  const d = veri();
  d.malzemeler = [];
  delete d.satirlar;
  delete d.oneriler;
  delete d.imza;
  dolap.hata = "";
  kaydet();
}

export function temelDegistir() {
  veri().temel = !temelVar();
  kaydet();
}

export function tercihSec(t: string) {
  const d = veri();
  d.tercih = d.tercih === t ? "" : t;
  kaydet();
}

/** Katalogdan dolabınla yapılabilecek tarifler (az eksik önde). */
/** Dolaptakilerle yapılabilecek katalog tarifleri; mutfak profiline uymayanlar listeye girmez. */
export const eslesenler = (): Eslesme[] => eslestir(icerik.tarifler.filter(profileUyar), malzemeler(), temelVar(), alinanSatirlar());

/** Şefin önerileri açık mı (sunucu ayarı). Kapalıyken yalnız katalog eşleşmeleri görünür. */
export const sefOnerisiAcik = (): boolean => durum.dolap?.acik !== false;

/** Şefin son önerileri. */
export const oneriler = (): DolapOneri[] => kayit.dolap?.oneriler ?? [];
/** Öneriler şimdiki malzemelerle mi istendi (değilse ekran "yeniden öner" der). */
export const onerilerGuncel = (): boolean => !!kayit.dolap?.oneriler && kayit.dolap.imza === imza();

/** Şeften dolaptaki malzemelerle 4 yemek önerisi ister. */
export async function sefOnersin(): Promise<void> {
  if (dolap.bekliyor !== null) return;
  if (!malzemeler().length) {
    dolap.hata = t("Önce dolabına birkaç malzeme ekle.");
    return;
  }
  if (!aktarimOnayli("yazi")) return aktarimIste("yazi", () => void sefOnersin());
  dolap.bekliyor = "oneri";
  dolap.hata = "";
  const r = await dolapIste("oneri", { cihaz: kayit.cihaz, malzemeler: malzemeler(), temel: temelVar(), tercih: tercih(), profil: profilGonder(profil()) ?? undefined });
  dolap.bekliyor = null;
  if (!r.ok || !r.oneriler?.length) {
    dolap.hata = r.neden ? t(r.neden) : t("Şef şu an cevap veremedi. Biraz sonra tekrar dener misin?");
    return;
  }
  const d = veri();
  d.oneriler = r.oneriler;
  d.imza = imza();
  kaydet();
  titres("basari");
}

/** Öneriyi şefin adım adım tarifine çevirir ve tarif ekranını açar. Bir kez çevrilir; sonra kayıtlı tarif açılır. */
export async function oneriyiPisir(i: number): Promise<void> {
  const o = oneriler()[i];
  if (!o || dolap.bekliyor !== null) return;
  const hazir = o.tarif_id ? desenler().find((p) => p.id === o.tarif_id) : null;
  if (hazir) return git("tarif", hazir);
  if (!aktarimOnayli("yazi")) return aktarimIste("yazi", () => void oneriyiPisir(i));
  dolap.bekliyor = i;
  dolap.hata = "";
  const r = await dolapIste("tarif", { cihaz: kayit.cihaz, malzemeler: malzemeler(), temel: temelVar(), oneri: { baslik: o.baslik, alt: o.alt }, profil: profilGonder(profil()) ?? undefined });
  dolap.bekliyor = null;
  if (!r.ok || !r.tarif) {
    dolap.hata = r.neden ? t(r.neden) : t("Tarif şu an hazırlanamadı. Bir daha dener misin?");
    return;
  }
  const p: Tarif = { ...olcuyeUyar(r.tarif), desen: true, dolap: true };
  tarifiSakla(p);
  o.tarif_id = p.id;
  kaydet();
  titres("basari");
  git("tarif", p);
}

/** Şefin yazdığı tarifi telefona ekler. En çok EN_COK_TARIF şef tarifi saklanır; okutulan kendi tarifler sayılmaz. */
function tarifiSakla(p: Tarif) {
  const eskiDolap = desenler().filter((x) => x.dolap);
  const atilacak = new Set(eskiDolap.slice(EN_COK_TARIF - 1).map((x) => x.id));
  kayit.desenler = [p, ...desenler().filter((x) => !atilacak.has(x.id))];
}

/** Şefe sor'da şefin istediği yeni tarif: dolap tarifi yolundan (dolap boş olsa da) yazdırılır ve saklanır. */
export function sohbetTarifi(baslik: string, alt: string) {
  return sefTarifi(baslik, alt, malzemeler());
}

/** Keşfet'te şef tarif yazıyor: ekrandan çıkıp dönen ikinci bir istek göndermesin. */
export const aramaDurumu = $state({ yaziyor: false });

/** Keşfet'te yalnız yemek adıyla istenir, dolaptakilerle sınırlanmaz. */
export async function aramaTarifi(baslik: string) {
  aramaDurumu.yaziyor = true;
  try {
    return await sefTarifi(baslik, "", []);
  } finally {
    aramaDurumu.yaziyor = false;
  }
}

async function sefTarifi(baslik: string, alt: string, eldeki: string[]): Promise<{ ok: boolean; neden?: string; tarif?: Tarif }> {
  const r = await dolapIste("tarif", { cihaz: kayit.cihaz, malzemeler: eldeki, temel: temelVar(), oneri: { baslik, alt }, profil: profilGonder(profil()) ?? undefined, kaynak: "sor" });
  if (!r.ok || !r.tarif) return { ok: false, neden: r.neden ? t(r.neden) : t("Tarif şu an hazırlanamadı. Bir daha dener misin?") };
  const p: Tarif = { ...olcuyeUyar(r.tarif), desen: true, dolap: true };
  tarifiSakla(p);
  kaydet();
  return { ok: true, tarif: p };
}

/** Şefin dolaptan hazırladığı tarifler, en yenisi başta. */
export const dolapTarifleri = (): Tarif[] => desenler().filter((p) => p.dolap);

/** Hazırlanmış dolap tarifini telefondan ve sunucudan siler. */
export function dolapTarifiSil(p: Tarif) {
  for (const o of oneriler()) if (o.tarif_id === p.id) delete o.tarif_id;
  desenKaldir(p);
  git("dolap", null);
}
