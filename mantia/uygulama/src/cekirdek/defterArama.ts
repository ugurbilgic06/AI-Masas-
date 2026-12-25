// Defterde arama ve örüntüler (saf hesap). Örüntü yalnız sayar, yorum yapmaz.

import type { DefterKaydi } from "./depo";
import { TAKIMLAR, kartAdi, kartAdiEn } from "../okuma/tarot";

/** Arama alanı bu kadar kayıttan sonra görünür; az kayıtta liste zaten göz önündedir. */
export const ARAMA_ESIK = 8;
/** Örüntüler bu kadar okumadan sonra görünür. */
export const ORUNTU_ESIK = 5;
const EN_COK_KART = 3;
const EN_COK_SEMBOL = 5;

const HARF: Record<string, string> = { ı: "i", ø: "o", ł: "l", đ: "d", ß: "ss", æ: "ae", œ: "oe", ς: "σ", "’": "'", "‘": "'" };

/** Karşılaştırılacak yazı: küçük harf, aksansız. "İzmir", "IZMIR" ve "ızmır" aynıdır; sözlükteki görünmez satır işaretleri atılır. */
export const sade = (s: string): string =>
  s
    .normalize("NFKD")
    // Latin, Kiril ve Yunan aksanları ile İbrani noktalama; Hint ve Tay ünlü işaretleri harftir, kalır.
    .replace(/[\u0300-\u036f\u0591-\u05bd\u05bf-\u05c7\u00ad\u2060]/g, "")
    .toLowerCase()
    .replace(/[ıøłđßæœς’‘]/g, (h) => HARF[h])
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();

/** Kaydın aranan yazısı: soru, özet, not, semboller ve kartların hem ekrandaki dildeki hem İngilizce adı. ek: satırda görünen öteki adlar. */
export const aramaMetni = (k: DefterKaydi, ek: string[] = []): string =>
  sade([...ek, k.niyet, k.ozet, k.not, ...(k.semboller ?? []).map((s) => s.ad), ...(k.kartlar ?? []).flatMap((c) => [kartAdi(c.kart), kartAdiEn(c.kart)])].filter(Boolean).join(" | "));

/** Yazılan sözcüklerin hepsi metinde geçiyor mu (sırası önemsiz); boş aramada hepsi uyar. */
export function aramaUyar(metin: string, sorgu: string): boolean {
  const s = sade(sorgu);
  return !s || s.split(" ").every((x) => metin.includes(x));
}

/** ids: çipe dokununca listenin süzüleceği kayıtlar. adet, sayılan şeyin kendisidir (bir okumada iki ters kart olabilir). */
export type Oruntu = { anahtar: string; adet: number; ids: Set<string> };
export type Oruntuler = {
  okuma: number;
  kartlar: (Oruntu & { kart: string })[];
  takim: (Oruntu & { takim: (typeof TAKIMLAR)[number] }) | null;
  ters: Oruntu | null;
  semboller: (Oruntu & { ad: string })[];
};

/** Defterdeki okumaların örüntüleri; okuma azsa ya da yinelenen bir şey yoksa null. Eşitlikte en son çıkan önce gelir
 *  (defter yeniden eskiye sıralıdır). */
export function oruntuler(defter: DefterKaydi[]): Oruntuler | null {
  const okumalar = defter.filter((k) => k.tur !== "not" && k.tur !== "gunluk");
  if (okumalar.length < ORUNTU_ESIK) return null;
  const say = new Map<string, Oruntu & { ad: string }>();
  const ekle = (anahtar: string, ad: string, id: string) => {
    const o = say.get(anahtar) ?? { anahtar, ad, adet: 0, ids: new Set<string>() };
    o.adet++;
    o.ids.add(id);
    say.set(anahtar, o);
  };
  for (const k of okumalar) {
    for (const c of k.kartlar ?? []) {
      ekle(`kart:${c.kart}`, c.kart, k.id);
      const takim = TAKIMLAR.find((x) => c.kart.endsWith(`-of-${x}`));
      if (takim) ekle(`takim:${takim}`, takim, k.id);
      if (c.ters) ekle("ters", "", k.id);
    }
    // Bir okumada aynı sembol iki kez yazılmışsa bir kez sayılır.
    for (const [anahtar, ad] of new Map((k.semboller ?? []).map((s) => [sade(s.ad), s.ad.trim()]))) if (anahtar) ekle(`sembol:${anahtar}`, ad, k.id);
  }
  const cok = (on: string, n: number) =>
    [...say.values()]
      .filter((o) => o.anahtar.startsWith(on) && o.adet > 1)
      .sort((a, b) => b.adet - a.adet)
      .slice(0, n);
  const takim = cok("takim:", 1)[0];
  const s: Oruntuler = {
    okuma: okumalar.length,
    kartlar: cok("kart:", EN_COK_KART).map((o) => ({ ...o, kart: o.ad })),
    takim: takim ? { ...takim, takim: takim.ad as (typeof TAKIMLAR)[number] } : null,
    ters: say.get("ters") ?? null,
    semboller: cok("sembol:", EN_COK_SEMBOL),
  };
  return s.kartlar.length || s.takim || s.ters || s.semboller.length ? s : null;
}
