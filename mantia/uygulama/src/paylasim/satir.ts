// Paylaşım kartındaki yazıları satırlara böler (tuvalde tarayıcının satır düzeni yoktur).

import { dil } from "../dil/dil";

export type Olcer = { measureText(metin: string): { width: number } };

/** Satır başına gelemeyenler: kapanış ve bitiş işaretleri, küçük kana, uzatma, birleşen harf, sözcük bağı (U+2060). */
const BASTA_OLMAZ = /^[\p{M}\p{Pe}\p{Pf}\u2060\s.,:;!?…%·、。，．：；！？・ー～々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/u;
/** Satır sonunda kalamayanlar: açılış işaretleri ve sözcük bağı. */
const SONDA_OLMAZ = /[\p{Ps}\p{Pi}\u2060]$/u;
/** Japoncada çekim eki ve ilgeç (hiragana) önündeki sözcükte kalır: "鳴|らない" değil "鳴らない". */
const EK = /^\p{Script=Hiragana}/u;
const EK_ALIR = /[\p{Script=Han}\p{Script=Katakana}ー]$/u;
/** Sözcükleri boşlukla ayrılmayan yazılar. */
const BOSLUKSUZ = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

function kes(metin: string, tur: "word" | "grapheme"): string[] {
  try {
    return Array.from(new Intl.Segmenter(dil(), { granularity: tur }).segment(metin), (p) => p.segment);
  } catch {
    return Array.from(metin);
  }
}

/** Satırın bölünebileceği yerlerden ayrılmış parçalar; sondaki boşluk parçada, bölünmez boşluk (U+00A0) sözcüğün içinde kalır. */
function birimler(metin: string): string[] {
  const out: string[] = [];
  for (const sozcuk of metin.match(/[^ ]+ *| +/g) ?? []) {
    if (!BOSLUKSUZ.test(sozcuk)) {
      out.push(sozcuk);
      continue;
    }
    kes(sozcuk, "word").forEach((p, i) => {
      const onceki = out[out.length - 1] ?? "";
      if (i && (BASTA_OLMAZ.test(p) || SONDA_OLMAZ.test(onceki) || (EK.test(p) && EK_ALIR.test(onceki)))) out[out.length - 1] += p;
      else out.push(p);
    });
  }
  return out;
}

const temiz = (metin: string) => metin.replace(/[\r\u00ad]/g, "");
/** " · " ile ayrılan adlar (kart, kişi, gezegen); ayraç addan sonra kalır. */
const obekler = (metin: string) => metin.match(/.+?(?: · |$)/gm) ?? [];

/** Metni genişliğe göre satırlara böler. " · " ile ayrılan adlar satıra sığdıkça bütün kalır. */
export function satirla(x: Olcer, metin: string, w: number): string[] {
  const sigar = (s: string) => x.measureText(s.trimEnd()).width <= w;
  const out: string[] = [];
  let satir = "";
  const bitir = () => {
    if (satir.trim()) out.push(satir.trimEnd().replace(/\u2060/g, ""));
    satir = "";
  };
  for (const paragraf of temiz(metin).split("\n")) {
    for (const obek of obekler(paragraf)) {
      if (!sigar(satir + obek) && sigar(obek)) bitir();
      for (const b of sigar(satir + obek) ? [obek] : birimler(obek)) {
        if (!sigar(satir + b)) bitir();
        if (sigar(satir + b)) {
          satir += satir ? b : b.trimStart();
          continue;
        }
        // Tek başına satırdan uzun sözcük.
        for (const h of kes(b, "grapheme")) {
          if (satir && !sigar(satir + h)) bitir();
          satir += h;
        }
      }
    }
    bitir();
  }
  return out;
}

/** Başlığın yazı boyu: en çok n satıra bölünmeden sığan en büyük boy. " · " ile ayrılan adların bütün kalması için boy küçülebilir. */
export function boySec(x: Olcer, metin: string, boylar: readonly number[], n: number, w: number, boyVer: (boy: number) => void): number {
  const m = temiz(metin);
  const adlar = obekler(m);
  for (const parcalar of adlar.length > 1 ? [adlar, birimler(m)] : [birimler(m)]) {
    for (const boy of boylar) {
      boyVer(boy);
      if (satirla(x, m, w).length <= n && parcalar.every((p) => x.measureText(p.trimEnd()).width <= w)) return boy;
    }
  }
  return boylar[boylar.length - 1];
}

/** En çok n satır; fazlası son satırın sonunda üç noktayla kesilir. */
export function kirp(x: Olcer, satirlar: string[], n: number, w: number): string[] {
  if (satirlar.length <= n) return satirlar;
  const s = satirlar.slice(0, Math.max(1, n));
  const harfler = kes(s[s.length - 1], "grapheme");
  const son = () => `${harfler.join("").replace(/[\s.,;:·…。、，]+$/u, "")}…`;
  while (harfler.length && x.measureText(son()).width > w) harfler.pop();
  s[s.length - 1] = son();
  return s;
}

/** Tek satıra sığdırır (sığmazsa üç noktayla keser). */
export const tekSatir = (x: Olcer, metin: string, w: number) => kirp(x, satirla(x, metin, w), 1, w)[0] ?? "";
