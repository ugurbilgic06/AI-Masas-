// İki kişinin uyumu (sinastri): iki haritanın gezegenleri arasındaki açılar, Güneş ve Ay burçlarının element
// ilişkisi, Çin burçlarının geleneksel ilişkisi (üçlü, gizli dost, karşıtlık) ve yaşam yolu sayıları.
// Puan yok; ekran nitel bir özet gösterir.

import { aciBul, type AciTuru, type Harita } from "./harita";
import { HAYVANLAR, type Hayvan } from "./cin";
import { ELEMENT, type Cisim, type Element, type Isaret } from "./temel";

export type CaprazAci = { ben: Cisim | "asc"; o: Cisim | "asc"; tur: AciTuru; orb: number };

const KISISEL: (Cisim | "asc")[] = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "asc"];
const isik = (c: Cisim | "asc") => c === "sun" || c === "moon";

/** İki harita arasındaki açılar (kişisel gezegenler ve yükselen), en sıkıdan gevşeğe. */
export function caprazAcilar(ben: Harita, o: Harita, enCokOrb = 5): CaprazAci[] {
  const boy = (h: Harita, c: Cisim | "asc") => (c === "asc" ? h.asc : h.cisimler[c].boylam);
  const l: CaprazAci[] = [];
  for (const a of KISISEL)
    for (const b of KISISEL) {
      const la = boy(ben, a);
      const lb = boy(o, b);
      if (la == null || lb == null) continue;
      if ((a === "jupiter" || a === "saturn") && (b === "jupiter" || b === "saturn")) continue; // kuşak açıları
      const x = aciBul(la, lb, isik(a) || isik(b));
      if (x && x.orb <= enCokOrb + (isik(a) || isik(b) ? 1 : 0)) l.push({ ben: a, o: b, tur: x.tur, orb: Math.round(x.orb * 10) / 10 });
    }
  return l.sort((x, y) => x.orb - y.orb);
}

export type ElementIliskisi = "same" | "complementary" | "challenging";
const TAMAMLAYAN: Record<Element, Element> = { fire: "air", air: "fire", earth: "water", water: "earth" };

export function elementIliskisi(a: Isaret, b: Isaret): ElementIliskisi {
  const ea = ELEMENT[a];
  const eb = ELEMENT[b];
  return ea === eb ? "same" : TAMAMLAYAN[ea] === eb ? "complementary" : "challenging";
}

export type CinIliskisi = "same" | "trine" | "secret-friend" | "clash" | "neutral";

/** Çin burcu ilişkisi: 三合 üçlüler (fare-ejder-maymun...), 六合 gizli dostlar, 六冲 karşıtlık. */
export function cinIliskisi(a: Hayvan, b: Hayvan): CinIliskisi {
  const i = HAYVANLAR.indexOf(a);
  const j = HAYVANLAR.indexOf(b);
  if (i === j) return "same";
  if (Math.abs(i - j) === 6) return "clash";
  if ((i + j) % 12 === 1) return "secret-friend";
  if (i % 4 === j % 4) return "trine";
  return "neutral";
}

/** Açıların genel tonu: uyumlu ve gergin açıların sıkılığa göre ağırlıklı toplamı. */
export function uyumTonu(l: CaprazAci[]): { akis: number; gerilim: number; kaynasma: number } {
  let akis = 0;
  let gerilim = 0;
  let kaynasma = 0;
  for (const x of l) {
    const w = Math.max(0, 1 - x.orb / 7) * (isik(x.ben) || isik(x.o) ? 1.5 : 1);
    if (x.tur === "trine" || x.tur === "sextile") akis += w;
    else if (x.tur === "square" || x.tur === "opposition") gerilim += w;
    else kaynasma += w;
  }
  return { akis, gerilim, kaynasma };
}
