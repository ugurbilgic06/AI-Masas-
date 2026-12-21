// Katalog yardımcıları: dile göre adlar, süzme ve arama, enstrümanın dersleri ve ses aralığı.

import { dil, m, t } from "../dil/dil";
import { notaMidi } from "../muzik/nota";
import type { Adim, AdimEn, Akort, Ders, Enstruman, Katalog, Secenek } from "./tipler";

const tr = () => dil() === "tr";

export const enstrumanAdi = (e: Enstruman) => (tr() ? e.ad : e.en);
export const altMetin = (e: Enstruman) => (tr() ? e.alt : e.alt_en);
export const tanitMetin = (e: Enstruman) => (tr() ? e.tanit : e.tanit_en || e.alt_en);
export const secenekAdi = (s: Secenek | undefined) => (s ? (tr() ? s.ad : s.en) : "");
export const dersBasligi = (d: Ders) => (tr() ? d.baslik : d.en || d.baslik);
/** Adımın ekranda görünen metni: Türkçe dışında İngilizcesi (eksikse Türkçesi). Hocaya giden metinler Türkçe kalır. */
export const adimMetni = (a: Adim, alan: Exclude<keyof AdimEn, "yer">): string => (tr() ? a[alan] : a.en?.[alan] || a[alan]) ?? "";
export const adimYeri = (a: Adim): string => (tr() ? a.hedef?.yer : a.en?.yer || a.hedef?.yer) ?? "";

// Bağlama tellerinin adları katalogda Türkçe; İngilizcesi arayüz sözlüğünde, diğer diller içerik çevirisinde (adlar_en).
export const TEL_ADLARI = [m("Alt tel"), m("Orta tel"), m("Üst tel")];
/** Akorttaki i. telin özel adı (seçili dilde); özel adı yoksa null. */
export const telAdi = (a: Akort | undefined, i: number): string | null => {
  const ad = a?.adlar?.[i];
  if (!ad) return null;
  return tr() ? ad : a.adlar_en?.[i] || t(ad);
};

/** Arama için sadeleştirme: küçük harf, Türkçe harfler ve aksanlar düz. */
export function sade(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export type Suzgec = { arama?: string; aile?: string | null; bolge?: string | null; katman?: string | null };

export function suz(k: Katalog, s: Suzgec): Enstruman[] {
  const q = sade(s.arama ?? "").trim();
  return k.enstrumanlar.filter((e) => {
    if (s.aile && e.aile !== s.aile) return false;
    if (s.bolge && e.bolge !== s.bolge) return false;
    if (s.katman && e.katman !== s.katman) return false;
    if (!q) return true;
    return [e.ad, e.en, e.alt, e.alt_en, ...e.etiket].some((x) => sade(String(x ?? "")).includes(q));
  });
}

/** Enstrümanın dersleri (sırayla). */
export const dersleri = (k: Katalog, enstId: string): Ders[] => k.dersler.filter((d) => d.enstruman === enstId).sort((a, b) => a.sira - b.sira);

/** Enstrümanın dinleme aralığı (MIDI): akorttaki en kalın telden 20 yarım ses yukarısına; piyano Do2-Do7. */
export function sesAraligi(e: Enstruman | undefined): [number, number] {
  if (!e) return [40, 88];
  if (e.aile === "klavyeli") return [36, 96];
  const akort = e.akortlar?.[0];
  // Bam teli aralığın dışında kalırsa perde bulunamaz: grubun periyodu bam telinin periyodudur (bağlama).
  const teller = [...(akort?.teller ?? []), akort?.bam ?? ""].map((x) => notaMidi(x)).filter((x): x is number => x != null);
  if (!teller.length) return [40, 88];
  return [Math.min(...teller), Math.max(...teller) + 20];
}

/** Aile renk sınıfı (temel.css). */
export const aileRengi = (aile: string) => `aile-${aile}`;
