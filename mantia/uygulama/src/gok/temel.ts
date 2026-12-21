// Gök hesaplarının ortak sözlüğü: burçlar, gök cisimleri, açı yardımcıları.
// Kimlikler İngilizce astroloji terimleridir (aries, sun...): yorum kütüphanesi ve canlı danışmana giden
// özet bu kimliklerle yazılır. Ekranda görünen adlar dil sözlüğünden gelir (icerik/adlar.ts).

export const ISARETLER = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;
export type Isaret = (typeof ISARETLER)[number];

/** Haritada hesaplanan noktalar. node: gerçek Ay düğümü (Kuzey), lilith: ortalama Kara Ay. */
export const CISIMLER = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "node", "lilith"] as const;
export type Cisim = (typeof CISIMLER)[number];
/** Açı ve geri gitme hesabına giren gezegenler (düğüm ve Lilith hariç). */
export const GEZEGENLER = CISIMLER.slice(0, 10) as readonly Cisim[];

export type Element = "fire" | "earth" | "air" | "water";
export type Nitelik = "cardinal" | "fixed" | "mutable";

export const ELEMENT: Record<Isaret, Element> = {
  aries: "fire", taurus: "earth", gemini: "air", cancer: "water", leo: "fire", virgo: "earth",
  libra: "air", scorpio: "water", sagittarius: "fire", capricorn: "earth", aquarius: "air", pisces: "water",
};
export const NITELIK: Record<Isaret, Nitelik> = {
  aries: "cardinal", taurus: "fixed", gemini: "mutable", cancer: "cardinal", leo: "fixed", virgo: "mutable",
  libra: "cardinal", scorpio: "fixed", sagittarius: "mutable", capricorn: "cardinal", aquarius: "fixed", pisces: "mutable",
};
/** Modern yöneticiler. */
export const YONETICI: Record<Isaret, Cisim> = {
  aries: "mars", taurus: "venus", gemini: "mercury", cancer: "moon", leo: "sun", virgo: "mercury",
  libra: "venus", scorpio: "pluto", sagittarius: "jupiter", capricorn: "saturn", aquarius: "uranus", pisces: "neptune",
};

export const RAD = Math.PI / 180;
export const norm360 = (x: number) => ((x % 360) + 360) % 360;
/** -180..180 aralığına getirir (iki boylam arasındaki işaretli fark için). */
export const norm180 = (x: number) => {
  const y = norm360(x);
  return y > 180 ? y - 360 : y;
};
export const sind = (x: number) => Math.sin(x * RAD);
export const cosd = (x: number) => Math.cos(x * RAD);
export const tand = (x: number) => Math.tan(x * RAD);
export const atan2d = (y: number, x: number) => Math.atan2(y, x) / RAD;
export const asind = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) / RAD;
export const acosd = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) / RAD;

export const isaretNo = (boylam: number) => Math.floor(norm360(boylam) / 30) % 12;
export const isaretBul = (boylam: number): Isaret => ISARETLER[isaretNo(boylam)];
/** Burç içindeki derece (0-30). */
export const burcDerecesi = (boylam: number) => norm360(boylam) % 30;

/** 12°34' gibi: burç içi derece ve dakika (yuvarlama 30°'yi aşmaz). */
export function dereceDakika(boylam: number): { derece: number; dakika: number } {
  const toplam = Math.floor(burcDerecesi(boylam) * 60 + 1e-9);
  return { derece: Math.floor(toplam / 60), dakika: toplam % 60 };
}

/** İki boylam arasındaki en kısa açı (0-180). */
export const aciFarki = (a: number, b: number) => Math.abs(norm180(a - b));

/** Burç sembolleri (Unicode astroloji işaretleri; emoji değil, metin biçiminde gösterilir). */
export const ISARET_SEMBOL: Record<Isaret, string> = {
  aries: "\u2648\uFE0E", taurus: "\u2649\uFE0E", gemini: "\u264A\uFE0E", cancer: "\u264B\uFE0E", leo: "\u264C\uFE0E", virgo: "\u264D\uFE0E",
  libra: "\u264E\uFE0E", scorpio: "\u264F\uFE0E", sagittarius: "\u2650\uFE0E", capricorn: "\u2651\uFE0E", aquarius: "\u2652\uFE0E", pisces: "\u2653\uFE0E",
};
export const CISIM_SEMBOL: Record<Cisim, string> = {
  sun: "\u2609", moon: "\u263D", mercury: "\u263F", venus: "\u2640", mars: "\u2642", jupiter: "\u2643",
  saturn: "\u2644", uranus: "\u2645", neptune: "\u2646", pluto: "\u2647", node: "\u260A", lilith: "\u26B8",
};
