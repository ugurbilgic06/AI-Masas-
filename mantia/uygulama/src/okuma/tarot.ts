// metinler: değerler
// Tarot destesi: 22 büyük ve 56 küçük arkana. Kimlikler İngilizce (sunucudaki kart_kaydet aracıyla aynı);
// ekranda görünen adlar t() ile çevrilir. Kişi kendi destesini kameraya gösterir ya da uygulama kart çeker; kartların
// Mantia'ya özel resimleri deste.ts'te.

import { t } from "../dil/dil";
import type { DefterKaydi } from "../cekirdek/depo";

export const BUYUK = ["fool", "magician", "high-priestess", "empress", "emperor", "hierophant", "lovers", "chariot", "strength", "hermit", "wheel-of-fortune", "justice", "hanged-man", "death", "temperance", "devil", "tower", "star", "moon", "sun", "judgement", "world"] as const;
export const DERECELER = ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "page", "knight", "queen", "king"] as const;
export const TAKIMLAR = ["wands", "cups", "swords", "pentacles"] as const;

export const DESTE: string[] = [...BUYUK, ...TAKIMLAR.flatMap((s) => DERECELER.map((r) => `${r}-of-${s}`))];

const BUYUK_AD: Record<string, string> = {
  fool: "The Fool", magician: "The Magician", "high-priestess": "The High Priestess", empress: "The Empress", emperor: "The Emperor",
  hierophant: "The Hierophant", lovers: "The Lovers", chariot: "The Chariot", strength: "Strength", hermit: "The Hermit",
  "wheel-of-fortune": "Wheel of Fortune", justice: "Justice", "hanged-man": "The Hanged Man", death: "Death", temperance: "Temperance",
  devil: "The Devil", tower: "The Tower", star: "The Star", moon: "The Moon", sun: "The Sun", judgement: "Judgement", world: "The World",
};
const DERECE_AD: Record<string, string> = { ace: "Ace", two: "Two", three: "Three", four: "Four", five: "Five", six: "Six", seven: "Seven", eight: "Eight", nine: "Nine", ten: "Ten", page: "Page", knight: "Knight", queen: "Queen", king: "King" };
const TAKIM_AD: Record<string, string> = { wands: "Wands", cups: "Cups", swords: "Swords", pentacles: "Pentacles" };

/** Kartın İngilizce adı ("The Star", "Three of Cups"); rehbere giden adlar bunlardır. */
export function kartAdiEn(id: string): string {
  if (BUYUK_AD[id]) return BUYUK_AD[id];
  const m = /^([a-z]+)-of-([a-z]+)$/.exec(id);
  return m ? `${DERECE_AD[m[1]] ?? m[1]} of ${TAKIM_AD[m[2]] ?? m[2]}` : id;
}

/** Ekranda kart adı (çevrilir). Küçük arkana parçalardan kurulur: çevirmen sırayı "{1} {0}" diye değiştirebilir.
 *  Sözlükte uzun adların içinde yumuşak tire (U+00AD) vardır, dar kartta sözcük oradan bölünür: "Hohe-priesterin". */
export function kartAdi(id: string): string {
  if (BUYUK_AD[id]) return t(BUYUK_AD[id]);
  const m = /^([a-z]+)-of-([a-z]+)$/.exec(id);
  return m ? t("{0} of {1}", t(DERECE_AD[m[1]] ?? m[1]), t(TAKIM_AD[m[2]] ?? m[2])) : id;
}

export type Acilim = "tek" | "uclu";
export const ACILIM_KONUMLARI: Record<Acilim, string[]> = {
  tek: ["guidance"],
  uclu: ["past", "present", "future"],
};

export type KayitliTarot = Pick<DefterKaydi, "acilim" | "kartlar" | "cekilen">;

/** Eski kayıtta tek bir kart, yarıda bırakılmış üçlü de olabilir. */
export function kayitliAcilim(k: KayitliTarot): Acilim | undefined {
  if (k.acilim) return k.acilim;
  const kartlar = k.kartlar?.length ? k.kartlar : k.cekilen;
  if (kartlar?.[0]?.pozisyon === "guidance") return "tek";
  return kartlar?.length === 3 ? "uclu" : undefined;
}

/** Uygulamanın çektiği kartlar (fiziksel destesi olmayanlar için): karıştırıp üstten n kart, %30 ters. */
export function kartCek(n: number, rastgele: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32): { kart: string; ters: boolean }[] {
  const d = DESTE.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d.slice(0, n).map((kart) => ({ kart, ters: rastgele() < 0.3 }));
}
