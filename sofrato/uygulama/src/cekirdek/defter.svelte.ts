// Pişirme defteri ekranlarının eylemleri: not, puan, fotoğraf, silme, şefsiz "pişirdim" ve rozet kutlaması.
// Kayıt pişirme bitince uygulama.svelte.ts'deki defterEkle ile yazılır.

import { defter, defterEkle, kaydet, kayit, panelAc, tarifBul, bildir } from "./uygulama.svelte";
import { fotoAl, fotoSil, fotoYaz } from "./fotolar";
import { jpegHazirla } from "./gorsel";
import { titres } from "./platform";
import { defterOzeti, NOT_SINIRI, ROZETLER, rozetDurumlari, unvan, type DefterKaydi, type Rozet } from "../icerik/defter";
import type { Tarif } from "../icerik/tipler";
import { t } from "../dil/dil";

/** Açık kayıt (ayrıntı paneli) ve kutlanacak rozetler. */
export const defterUi = $state({ acik: null as string | null, kutla: [] as string[] });

export const ozet = () => defterOzeti(defter());
export const unvanDurumu = () => unvan(ozet());
export const rozetler = () => rozetDurumlari(ozet());
export const rozetBul = (id: string): Rozet | undefined => ROZETLER.find((r) => r.id === id);
export const kayitBul = (id: string | null): DefterKaydi | undefined => (id ? defter().find((k) => k.id === id) : undefined);

/** Kaydın tarifi hâlâ varsa (yeniden pişirmek için). */
export const kayitTarifi = (k: DefterKaydi): Tarif | null => tarifBul(k.tarif);

export function kayitAc(id: string) {
  defterUi.acik = id;
  panelAc("defterKaydi");
}

export function puanVer(id: string, puan: number) {
  const k = defter().find((x) => x.id === id);
  if (!k) return;
  if (k.puan === puan) delete k.puan;
  else k.puan = Math.max(1, Math.min(5, Math.round(puan)));
  kaydet();
}

export function notYaz(id: string, metin: string) {
  const k = defter().find((x) => x.id === id);
  if (!k) return;
  const temiz = metin.replace(/\s+\n/g, "\n").trim().slice(0, NOT_SINIRI);
  if (temiz) k.not = temiz;
  else delete k.not;
  kaydet();
}

/** Kullanıcının çektiği ya da seçtiği fotoğraf: telefonda küçültülür, yalnız burada saklanır. */
export async function fotoKoy(id: string, dosya: Blob): Promise<boolean> {
  const k = defter().find((x) => x.id === id);
  if (!k) return false;
  let veri: string;
  try {
    veri = await jpegHazirla(dosya, 1080, 0.82);
  } catch {
    bildir(t("Fotoğraf açılamadı. Başka bir fotoğraf seçer misin?"));
    return false;
  }
  if (!(await fotoYaz(id, veri))) {
    bildir(t("Fotoğraf kaydedilemedi. Telefonunda yer kalmamış olabilir."));
    return false;
  }
  k.foto = true;
  kaydet();
  fotoOnbellek.set(id, veri);
  return true;
}

export async function fotoKaldir(id: string) {
  const k = defter().find((x) => x.id === id);
  if (!k) return;
  delete k.foto;
  kaydet();
  fotoOnbellek.delete(id);
  await fotoSil(id);
}

// Ekranlar aynı fotoğrafı defalarca okumasın.
const fotoOnbellek = new Map<string, string>();
export async function foto(id: string): Promise<string | null> {
  const o = fotoOnbellek.get(id);
  if (o) return o;
  const v = await fotoAl(id);
  if (v) fotoOnbellek.set(id, v);
  return v;
}

export function kayitSil(id: string) {
  kayit.defter = defter().filter((k) => k.id !== id);
  kaydet();
  fotoOnbellek.delete(id);
  void fotoSil(id);
  if (defterUi.acik === id) defterUi.acik = null;
  bildir(t("Defterden silindi."));
}

/** Şefsiz pişirildi: tarif sayfasından "Pişirdim". Yeni rozet varsa kutlanır, kayıt paneli açılır. */
export function pisirdim(p: Tarif) {
  const r = defterEkle(p, 0, null);
  titres("basari");
  if (r.yeni.length) defterUi.kutla = r.yeni;
  kayitAc(r.id);
}

/** Rozet kutlaması bir kez gösterilir. */
export function kutlamaGoruldu() {
  const gorulen = new Set([...(kayit.rozet_gorulen ?? []), ...defterUi.kutla]);
  kayit.rozet_gorulen = [...gorulen];
  defterUi.kutla = [];
  kaydet();
}
