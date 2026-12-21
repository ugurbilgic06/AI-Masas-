// Doğum tarihinden ve addan çıkan küçük gelenekler: numeroloji (Pisagor), Maya Tzolk'in günü, Tay doğum günü
// rengi, Kelt ağaç takvimi (modern) ve "melek sayısı" desenleri. Hepsi saf hesap; yorumları içerik
// kütüphanesinde (kimlikler İngilizce).

import { julyenGunNo } from "./zaman";

const USTA = new Set([11, 22, 33]);
const basamakToplami = (n: number) => String(Math.abs(Math.trunc(n))).split("").reduce((a, c) => a + +c, 0);

/** Tek basamağa indirger; ustaKoru ise 11, 22 ve 33'te durur. */
export function indirge(n: number, ustaKoru = true): number {
  let x = Math.abs(Math.trunc(n));
  while (x > 9 && !(ustaKoru && USTA.has(x))) x = basamakToplami(x);
  return x;
}

/** Yaşam yolu sayısı: ay, gün ve yıl ayrı ayrı indirgenir, toplam yeniden indirgenir (usta sayılar korunur). */
export const yasamYolu = (yil: number, ay: number, gun: number) => indirge(indirge(ay) + indirge(gun) + indirge(yil));

/** Doğum günü sayısı. */
export const dogumGunuSayisi = (gun: number) => indirge(gun);

/** Kişisel yıl, ay ve gün (1-9): o yılın enerjisi; günlük yorumda kullanılır. */
export function kisiselDongu(dogumAy: number, dogumGun: number, bugun: { yil: number; ay: number; gun: number }) {
  const yil = indirge(indirge(dogumAy, false) + indirge(dogumGun, false) + indirge(bugun.yil, false), false);
  const ay = indirge(yil + bugun.ay, false);
  const gun = indirge(ay + bugun.gun, false);
  return { yil, ay, gun };
}

/** Latin harflere indirger (é → e, ß → ss...). Latin dışı harf varsa null. */
export function latinHarfler(ad: string): string | null {
  const ozel: Record<string, string> = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ı: "i", ł: "l", đ: "d", ð: "d", þ: "th" };
  const s = ad.toLowerCase().replace(/[ßæœøıłđðþ]/g, (h) => ozel[h]).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const harfler = s.replace(/[\s'’\-.]/g, "");
  if (!harfler || /[^a-z]/.test(harfler)) return null;
  return harfler;
}

const harfDegeri = (h: string) => ((h.charCodeAt(0) - 97) % 9) + 1;
const SESLI = new Set(["a", "e", "i", "o", "u"]);

/** Ad sayıları (Pisagor): ifade (tüm harfler), ruh isteği (sesliler), kişilik (sessizler). Doğum adı önerilir. */
export function adSayilari(ad: string): { ifade: number; ruh: number; kisilik: number } | null {
  const h = latinHarfler(ad);
  if (!h) return null;
  let tum = 0, sesli = 0, sessiz = 0;
  for (const c of h) {
    const d = harfDegeri(c);
    tum += d;
    if (SESLI.has(c)) sesli += d;
    else sessiz += d;
  }
  return { ifade: indirge(tum), ruh: indirge(sesli), kisilik: indirge(sessiz) };
}

// --- Maya Tzolk'in (geleneksel K'iche' sayımı; GMT bağıntısı 584283) ---

export const MAYA_GUNLERI = ["imix", "ik", "akbal", "kan", "chikchan", "kimi", "manik", "lamat", "muluk", "ok", "chuwen", "eb", "ben", "ix", "men", "kib", "kaban", "etznab", "kawak", "ajaw"] as const;
export type MayaGunu = (typeof MAYA_GUNLERI)[number];

/** Takvim gününün Tzolk'in adı: ton (1-13) ve gün işareti. 2012-12-21 = 4 Ajaw. */
export function tzolkin(yil: number, ay: number, gun: number): { ton: number; isaret: MayaGunu } {
  const sayim = julyenGunNo(yil, ay, gun) - 584283;
  const ton = ((((sayim + 3) % 13) + 13) % 13) + 1;
  const isaret = MAYA_GUNLERI[(((sayim + 19) % 20) + 20) % 20];
  return { ton, isaret };
}

// --- Tay doğum günü rengi (สีประจำวันเกิด): çarşamba 18.00'den sonra Rahu (gece) sayılır ---

export type TayGunu = "sunday" | "monday" | "tuesday" | "wednesday" | "wednesday-night" | "thursday" | "friday" | "saturday";
export const TAY_RENK: Record<TayGunu, string> = {
  sunday: "#D7263D", monday: "#F2C14E", tuesday: "#F28AB2", wednesday: "#3FA34D", "wednesday-night": "#5C5C66",
  thursday: "#F28C28", friday: "#6CB4EE", saturday: "#7B4FA0",
};
const HAFTA: TayGunu[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** haftaGunu: 0 = pazar (yerel doğum günü); saat bilinmiyorsa çarşamba gündüz sayılır. */
export function tayGunu(haftaGunu: number, saat: number | null): TayGunu {
  const g = HAFTA[haftaGunu];
  return g === "wednesday" && saat !== null && saat >= 18 ? "wednesday-night" : g;
}

// --- Kelt ağaç takvimi (Robert Graves'in 1948 kurgusu; "modern" diye sunulur) ---

export const KELT_AGACLARI = ["birch", "rowan", "ash", "alder", "willow", "hawthorn", "oak", "holly", "hazel", "vine", "ivy", "reed", "elder"] as const;
export type KeltAgaci = (typeof KELT_AGACLARI)[number];
// Her ağacın başladığı gün (ay, gün): huş 24 Aralık'ta başlar.
const KELT_BASLANGIC: [number, number][] = [[12, 24], [1, 21], [2, 18], [3, 18], [4, 15], [5, 13], [6, 10], [7, 8], [8, 5], [9, 2], [9, 30], [10, 28], [11, 25]];

export function keltAgaci(ay: number, gun: number): KeltAgaci {
  const x = ay * 100 + gun;
  if (x >= 1224 || x < 121) return "birch";
  let i = 1;
  while (i + 1 < KELT_BASLANGIC.length && x >= KELT_BASLANGIC[i + 1][0] * 100 + KELT_BASLANGIC[i + 1][1]) i++;
  return KELT_AGACLARI[i];
}

// --- Melek sayıları (sosyal medyadaki akım): girilen sayının deseni ---

export type MelekDeseni = "repeating" | "mirror" | "sequence" | "mixed";

/** "11:11", "1212", "444" gibi girdiyi çözer: rakamlar, desen ve kök sayı. 2-6 rakam dışında null. */
export function melekSayisi(girdi: string): { sayi: string; desen: MelekDeseni; kok: number } | null {
  const sayi = (girdi || "").replace(/\D/g, "");
  if (sayi.length < 2 || sayi.length > 6) return null;
  let desen: MelekDeseni = "mixed";
  if (/^(\d)\1+$/.test(sayi)) desen = "repeating";
  else if (sayi.length % 2 === 0 && /^(\d+)\1$/.test(sayi)) desen = "repeating";
  else if (sayi === [...sayi].reverse().join("")) desen = "mirror";
  else if ([...sayi].every((c, i) => i === 0 || +c === +sayi[i - 1] + 1) || [...sayi].every((c, i) => i === 0 || +c === +sayi[i - 1] - 1)) desen = "sequence";
  return { sayi, desen, kok: indirge(basamakToplami(+sayi), false) };
}
