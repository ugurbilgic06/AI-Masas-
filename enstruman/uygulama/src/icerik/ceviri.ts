// İçerik çevirisi: katalog ve ders metinlerinin seçili dildeki hâli (enstruman/web/ceviri/<dil>.json; sunucunun çeviri
// işi üretir, araclar/ceviri-getir.mjs denetleyip yazar). Seçili dilin dosyası açılışta bir kez yüklenir (main.ts).
// yerellestir() katalogdaki İngilizce alanların (en, alt_en, tanit_en, kisa_en, acik_en, akort en, ders en, adım en)
// yerine bu dilin metnini koyar; ekranlar bu alanları zaten okuduğu için başka değişiklik gerekmez. Çevirisi olmayan
// alan İngilizce kalır. Türkçe alanlar ve hedefler değişmez: hocaya giden metinler onlardan gelir.

import type { AdimEn, Katalog, Secenek } from "./tipler";

type Metinler = Partial<Record<"ad" | "kisa" | "acik" | "alt" | "tanit" | "not" | "baslik", string>>;

export type IcerikCevirisi = {
  dil: string;
  secenek?: Record<string, Metinler>;
  enstruman?: Record<string, Metinler>;
  akort?: Record<string, Metinler & { adlar?: string[] }>;
  ders?: Record<string, Metinler & { adimlar?: AdimEn[] }>;
};

const DOSYALAR = import.meta.glob<{ default: IcerikCevirisi }>("../../../web/ceviri/*.json");

let ceviri: IcerikCevirisi | null = null;

/** Seçili dilin içerik çevirisini yükler (Türkçede yok; dosyası olmayan dil İngilizce kalır). */
export async function icerikCevirisiHazirla(kod: string): Promise<void> {
  ceviri = null;
  if (kod === "tr") return;
  const yukle = DOSYALAR[`../../../web/ceviri/${kod}.json`];
  if (!yukle) return;
  try {
    ceviri = (await yukle()).default ?? null;
  } catch {
    ceviri = null;
  }
}

/** Testler için: çeviriyi doğrudan kurar. */
export function icerikCevirisiKur(c: IcerikCevirisi | null): void {
  ceviri = c;
}

const dolu = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;

function secenekler(liste: Secenek[], tur: string, c: IcerikCevirisi): Secenek[] {
  return liste.map((s) => {
    const x = c.secenek?.[`${tur}:${s.id}`];
    if (!x) return s;
    return {
      ...s,
      en: dolu(x.ad) ? x.ad : s.en,
      kisa_en: dolu(x.kisa) ? x.kisa : dolu(x.ad) && !s.kisa_en ? x.ad : s.kisa_en,
      acik_en: dolu(x.acik) ? x.acik : s.acik_en,
    };
  });
}

/**
 * Katalogu seçili dile yerelleştirir: yeni bir nesne döner, verilen katalog değişmez (önbelleğe ham hâli yazılır).
 * İngilizce adlar aramada kalsın diye enstrümanın etiketlerine eklenir.
 */
export function yerellestir(k: Katalog, c: IcerikCevirisi | null = ceviri): Katalog {
  if (!c) return k;
  return {
    ...k,
    aileler: secenekler(k.aileler, "aile", c),
    bolgeler: secenekler(k.bolgeler, "bolge", c),
    sistemler: secenekler(k.sistemler, "sistem", c),
    katmanlar: secenekler(k.katmanlar, "katman", c),
    hedefler: secenekler(k.hedefler, "hedef", c),
    enstrumanlar: k.enstrumanlar.map((e) => {
      const x = c.enstruman?.[e.id];
      const akortlar = e.akortlar?.map((a) => {
        const y = c.akort?.[`${e.id}/${a.id}`];
        if (!y) return a;
        const adlar = Array.isArray(y.adlar) && a.adlar && y.adlar.length === a.adlar.length && y.adlar.every(dolu) ? y.adlar : a.adlar_en;
        return { ...a, en: dolu(y.ad) ? y.ad : a.en, adlar_en: adlar };
      });
      if (!x && akortlar === e.akortlar) return e;
      const ad = x && dolu(x.ad) ? x.ad : e.en;
      return {
        ...e,
        en: ad,
        alt_en: x && dolu(x.alt) ? x.alt : e.alt_en,
        tanit_en: x && dolu(x.tanit) ? x.tanit : e.tanit_en,
        etiket: ad !== e.en ? [...e.etiket, e.en] : e.etiket,
        akortlar,
      };
    }),
    dersler: k.dersler.map((d) => {
      const x = c.ders?.[d.id];
      if (!x) return d;
      const adimlar = Array.isArray(x.adimlar) && x.adimlar.length === d.adimlar.length ? x.adimlar : null;
      return {
        ...d,
        en: dolu(x.baslik) ? x.baslik : d.en,
        alt_en: dolu(x.alt) ? x.alt : d.alt_en,
        adimlar: adimlar ? d.adimlar.map((a, i) => ({ ...a, en: { ...a.en, ...doluAlanlar(adimlar[i]) } })) : d.adimlar,
      };
    }),
  };
}

function doluAlanlar(a: AdimEn | undefined): AdimEn {
  const o: AdimEn = {};
  if (!a) return o;
  for (const [k, v] of Object.entries(a)) if (dolu(v)) o[k as keyof AdimEn] = v.trim();
  return o;
}
