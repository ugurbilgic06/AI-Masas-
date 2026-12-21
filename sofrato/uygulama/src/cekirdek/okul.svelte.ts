// Şef okulu durumu: müfredattaki dersler, defterden bitenler, yarım kalanlar ve sıradaki ders.
// Bir ders, defterde kaydı varsa bitmiştir (pişirme geçmişi silinince karne de sıfırlanır).

import { t } from "../dil/dil";
import { OKUL, type OkulBolumKimligi } from "../icerik/okul";
import type { Tarif } from "../icerik/tipler";
import { defter, git, icerik, ilerlemeOku } from "./uygulama.svelte";

export type OkulDurumu = "bitti" | "yarim" | "yeni";
export type OkulDersi = {
  /** Okuldaki sırası (1'den başlar). */
  no: number;
  tarif: Tarif;
  durum: OkulDurumu;
  /** Biten adımların sıraları. */
  tamam: number[];
  /** Adım sayısı. */
  toplam: number;
  /** İlk bitirildiği an (ms). */
  bitti?: number;
};
export type OkulBolumu = { id: OkulBolumKimligi; ad: string; alt: string; dersler: OkulDersi[] };
export type OkulOzeti = { dersler: OkulDersi[]; biten: number; toplam: number; siradaki: OkulDersi | null; mezun: boolean };

function dersListesi(): { bolum: OkulBolumKimligi; ders: OkulDersi }[] {
  const ilk = new Map<string, number>();
  for (const k of defter()) {
    const z = ilk.get(k.tarif);
    if (z === undefined || k.zaman < z) ilk.set(k.tarif, k.zaman);
  }
  const sonuc: { bolum: OkulBolumKimligi; ders: OkulDersi }[] = [];
  let no = 0;
  for (const b of OKUL) {
    for (const id of b.dersler) {
      // Eski önbellekteki katalogda olmayan ders atlanır; numaralar yine art arda gider.
      const tarif = icerik.tarifler.find((p) => p.id === id);
      if (!tarif) continue;
      no += 1;
      const toplam = tarif.adimlar.length;
      const tamam = ilerlemeOku(id).tamam.filter((i) => i >= 0 && i < toplam);
      const bitti = ilk.get(id);
      const durum: OkulDurumu = bitti !== undefined ? "bitti" : tamam.length ? "yarim" : "yeni";
      sonuc.push({ bolum: b.id, ders: { no, tarif, durum, tamam, toplam, ...(bitti !== undefined ? { bitti } : {}) } });
    }
  }
  return sonuc;
}

/** Karne: bütün dersler, biten sayısı ve sıradaki ders (önce yarım kalan, yoksa ilk başlanmamış). */
export function okulOzeti(): OkulOzeti {
  const dersler = dersListesi().map((x) => x.ders);
  const biten = dersler.filter((d) => d.durum === "bitti").length;
  const siradaki = dersler.find((d) => d.durum === "yarim") ?? dersler.find((d) => d.durum === "yeni") ?? null;
  return { dersler, biten, toplam: dersler.length, siradaki, mezun: dersler.length > 0 && biten === dersler.length };
}

/** Bölümler, adları kullanıcının dilinde. */
export function okulBolumleri(): OkulBolumu[] {
  const liste = dersListesi();
  return OKUL.map((b) => ({
    id: b.id,
    ad: t(b.ad),
    alt: t(b.alt),
    dersler: liste.filter((x) => x.bolum === b.id).map((x) => x.ders),
  })).filter((b) => b.dersler.length > 0);
}

/** Dersin tarif sayfasını açar; geri tuşu Şef okuluna döner. */
export function dersAc(d: OkulDersi) {
  git("tarif", d.tarif, "okul");
}

/** Bitmiş dersten sonra sıradaki ders (yoksa null). */
export function sonrakiDers(simdiki: string | null | undefined): OkulDersi | null {
  const o = okulOzeti();
  return o.siradaki && o.siradaki.tarif.id !== simdiki ? o.siradaki : null;
}
