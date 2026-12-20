// Adım başlığından ve hedefinden örgü şeması satırı çıkarır ("4. tur: 3 sık, 1 arttırma" → × × × V).
// Tığ işinde uluslararası şema işaretleri, şişte düz ve ters ilmek işaretleri kullanılır.
// Anlaşılmayan adımda şema gösterilmez; yanlış şema göstermektense hiç göstermemek iyidir.

import type { Adim } from "./tipler";

export type Isaret = "zincir" | "sik" | "artir" | "eksilt" | "cubuk" | "duz" | "ters";

export type Sema = {
  /** Tekrarlanan birim, ör. [sik, sik, sik, artir] */
  birim: Isaret[];
  /** Turda birimin kaç kez tekrarlandığı (hesaplanabiliyorsa) */
  tekrar: number | null;
  /** Kısa okunuş, ör. "3 sık, 1 arttırma" */
  okunus: string;
};

const SAYI = String.raw`(\d+)`;

export function hedefSayisi(hedef?: string): number | null {
  const m = hedef?.match(/(\d+)\s*(ilmek|sık|çubuk|zincir|sts?\b|stitch|sc\b|dc\b|hdc\b|htr\b|tr\b|ch\b|chain)/i);
  return m ? Number(m[1]) : null;
}

/** Bir birimin turda ürettiği ilmek: arttırma 2, eksiltme 1, diğerleri 1 */
function uretim(birim: Isaret[]): number {
  return birim.reduce((t, i) => t + (i === "artir" ? 2 : 1), 0);
}

function tekrarla(i: Isaret, n: number): Isaret[] {
  return Array.from({ length: n }, () => i);
}

export function semaCikar(adim: Adim, projeId = ""): Sema | null {
  const b = adim.baslik.toLocaleLowerCase("tr");
  const hedef = hedefSayisi(adim.hedef);
  const sis = projeId.startsWith("sis-");
  const cubukProjesi = /çubuk/.test(b) || /çubuk/i.test(adim.hedef || "");

  // "N sık, 1 arttırma" / "1 çubuk, 1 arttırma" / "2 sık, 1 eksiltme"
  let m = b.match(new RegExp(`${SAYI}\\s*(sık|çubuk),\\s*${SAYI}\\s*(arttırma|eksiltme)`));
  if (m) {
    const temel: Isaret = m[2] === "çubuk" ? "cubuk" : "sik";
    const son: Isaret = m[4] === "arttırma" ? "artir" : "eksilt";
    const birim = [...tekrarla(temel, Number(m[1])), ...tekrarla(son, Number(m[3]))];
    const u = uretim(birim);
    return { birim, tekrar: hedef && hedef % u === 0 ? hedef / u : null, okunus: `${m[1]} ${m[2]}, ${m[3]} ${m[4]}` };
  }
  // "her ilmeğe arttırma"
  if (/her ilmeğe arttırma/.test(b)) {
    const birim: Isaret[] = ["artir"];
    return { birim, tekrar: hedef ? hedef / 2 : null, okunus: cubukProjesi ? "her ilmeğe 2 çubuk" : "her ilmeğe arttırma" };
  }
  // Şiş: lastik örgü (1 düz 1 ters)
  if (sis && /lastik/.test(b)) {
    return { birim: ["duz", "ters"], tekrar: hedef ? hedef / 2 : null, okunus: "1 düz, 1 ters" };
  }
  if (sis && /ters/.test(b) && /sıra|ilmek/.test(b + (adim.hedef || ""))) {
    return hedef ? { birim: ["ters"], tekrar: hedef, okunus: "ters ilmek" } : null;
  }
  if (sis && /(ilk sıra|haraşo)/.test(b) && hedef) {
    return { birim: ["duz"], tekrar: hedef, okunus: "düz ilmek" };
  }
  if (sis) return null;
  // "N sık iğne" / "halkaya 6 sık iğne" / "12 çubuk"
  m = b.match(new RegExp(`${SAYI}\\s*(sık|çubuk)`));
  if (m) {
    const i: Isaret = m[2] === "çubuk" ? "cubuk" : "sik";
    return { birim: [i], tekrar: Number(m[1]), okunus: `${m[1]} ${m[2] === "çubuk" ? "çubuk" : "sık iğne"}` };
  }
  // "Zincir çekme" + "15 zincir"
  if (/zincir/.test(b) && /zincir/i.test(adim.hedef || "") && hedef) {
    return { birim: ["zincir"], tekrar: hedef, okunus: `${hedef} zincir` };
  }
  // "İlk sıra: sık iğne" + "14 sık iğne"
  if (/sık iğne/.test(b) && /sık/i.test(adim.hedef || "") && hedef) {
    return { birim: ["sik"], tekrar: hedef, okunus: `${hedef} sık iğne` };
  }
  // Başlıkta yoksa hedefte: "14 sık iğne", "1 çubuk"
  const h = (adim.hedef || "").toLocaleLowerCase("tr").match(/^(\d+)\s*(sık iğne|çubuk)\b/);
  if (h) {
    const i: Isaret = h[2] === "çubuk" ? "cubuk" : "sik";
    return { birim: [i], tekrar: Number(h[1]), okunus: `${h[1]} ${h[2]}` };
  }
  // "düz turlar" (amigurumi): her ilmeğe 1 sık
  if (/düz tur/.test(b) && hedef) {
    return { birim: ["sik"], tekrar: hedef, okunus: "her ilmeğe 1 sık" };
  }
  return null;
}

/** Şerit için en çok `uzunluk` işaret: birim tekrarlanır. */
export function serit(s: Sema, uzunluk = 10): Isaret[] {
  const n = s.birim.length;
  const adet = Math.max(n, Math.min(uzunluk, s.tekrar != null ? n * s.tekrar : uzunluk));
  return Array.from({ length: Math.floor(adet / n) * n }, (_, i) => s.birim[i % n]);
}

export type Pencere = {
  isaretler: Isaret[];
  /** Sıradaki işaretin yeri; -1 sayaç yoksa, `isaretler.length` tur bittiyse */
  simdi: number;
};

/**
 * Şeridin görünen penceresi ve sıradaki işaret. `ilmek`, hocanın sayacındaki bu turda yapılmış
 * ilmek sayısıdır (arttırma 2 ilmek sayılır). Pencere birim sınırında kayar; sıradaki işaretin
 * önünde yapılmış birkaç işaret görünür kalır.
 */
export function semaPencere(s: Sema, ilmek?: number, uzunluk = 10): Pencere {
  const isaretler = serit(s, uzunluk);
  if (ilmek == null || !Number.isFinite(ilmek) || ilmek < 0) return { isaretler, simdi: -1 };
  const n = s.birim.length;
  const u = uretim(s.birim);
  const tamBirim = Math.floor(ilmek / u);
  let kalan = ilmek - tamBirim * u;
  let ic = 0;
  while (ic < n && kalan > 0) {
    kalan -= s.birim[ic] === "artir" ? 2 : 1;
    ic++;
  }
  const g = tamBirim * n + (kalan < 0 ? ic - 1 : ic);
  const toplam = s.tekrar != null ? s.tekrar * n : null;
  if (toplam != null && g >= toplam) return { isaretler, simdi: isaretler.length };
  const pencereBirim = isaretler.length / n;
  const enCok = toplam != null ? Math.max(0, s.tekrar! - pencereBirim) : Infinity;
  const bas = Math.max(0, Math.min(enCok, Math.floor(g / n) - (n === 1 ? 3 : 1)));
  return { isaretler, simdi: Math.min(isaretler.length, g - bas * n) };
}
