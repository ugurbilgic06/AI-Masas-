// Çin takvimi: Çin burcu (hayvan yılı), Dört Sütun (BaZi; Kore'de Saju), beş element dengesi ve Japon
// Nine Star Ki. Yıl ve ay sütunları Güneş'in gerçek boylamından (güneş dönemleri, 立春 = 315°), gün sütunu
// altmışlı gün döngüsünden, saat sütunu yerel güneş saatinden hesaplanır. Doğruluğu lunar-javascript ile
// karşılaştıran test: test/cin.test.ts.

import * as A from "astronomy-engine";
import { julyenGunNo } from "./zaman";
import { norm360 } from "./temel";

export const GOKLER = ["jia", "yi", "bing", "ding", "wu", "ji", "geng", "xin", "ren", "gui"] as const;
export const DALLAR = ["zi", "chou", "yin", "mao", "chen", "si", "wu", "wei", "shen", "you", "xu", "hai"] as const;
export type Gok = (typeof GOKLER)[number];
export type Dal = (typeof DALLAR)[number];

export const HAYVANLAR = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"] as const;
export type Hayvan = (typeof HAYVANLAR)[number];

export const CIN_ELEMENTLERI = ["wood", "fire", "earth", "metal", "water"] as const;
export type CinElement = (typeof CIN_ELEMENTLERI)[number];

/** Göklerin Çince yazılışı ve dalların (hayvanların) Çince yazılışı; ekranda küçük süs olarak. */
export const GOK_HANZI = "甲乙丙丁戊己庚辛壬癸";
export const DAL_HANZI = "子丑寅卯辰巳午未申酉戌亥";

/** Gök (0-9) → element: iki gök bir element (甲乙 ağaç, 丙丁 ateş...). */
export const gokElementi = (g: number): CinElement => CIN_ELEMENTLERI[Math.floor(g / 2)];
/** Gök çift sıradaysa yang. */
export const gokYang = (g: number) => g % 2 === 0;
/** Dalın ana elementi: 子 su, 丑 toprak, 寅卯 ağaç, 辰 toprak, 巳午 ateş, 未 toprak, 申酉 metal, 戌 toprak, 亥 su. */
const DAL_ELEMENT: CinElement[] = ["water", "earth", "wood", "wood", "earth", "fire", "fire", "earth", "metal", "metal", "earth", "water"];
export const dalElementi = (d: number): CinElement => DAL_ELEMENT[d];
/** Dal yin/yang: 子 yang, 丑 yin, ... (çift sıra yang). */
export const dalYang = (d: number) => d % 2 === 0;

export type Sutun = {
  /** Altmışlı döngüdeki sıra (0 = 甲子). */
  no: number;
  gok: Gok;
  dal: Dal;
  hayvan: Hayvan;
  /** Göğün elementi (sütunun "üstü"). */
  element: CinElement;
  yang: boolean;
  /** 甲子 gibi. */
  hanzi: string;
};

export function sutun(no: number): Sutun {
  const n = ((no % 60) + 60) % 60;
  const g = n % 10, d = n % 12;
  return { no: n, gok: GOKLER[g], dal: DALLAR[d], hayvan: HAYVANLAR[d], element: gokElementi(g), yang: gokYang(g), hanzi: GOK_HANZI[g] + DAL_HANZI[d] };
}
/** Gök ve dal sırasından altmışlı döngü sırası (ikisinin çift/tek uyumu gerekir). */
const altmisli = (g: number, d: number) => {
  for (let n = d; n < 60; n += 12) if (n % 10 === g) return n;
  throw new Error("uyumsuz gök ve dal");
};

// Çin Yeni Yılı (1900-2100): 21 Ocak'tan kaç gün sonra ("A" = 21 Ocak). araclar/cin-tablo.mjs üretir.
const YENI_YIL =
  "K^SI[OEXMBUJ]QFYNCVL_SH[PDXMCUJ\\QFYODVK^SGZPEXMBUI\\QGYNDWK]SHZPEXMATJ\\QGZNCVK]RH[PEXM_TI\\QGZOCUK^RH[PDWLBTI]RFYNCUK^SH[PEWLBUI\\QFXNCVK^SHZODWLBUJ\\QFYMCVL^SHZODWMATI\\PFYNCVK^RGZPDWMBTI\\QFYNDUJ]RGZPEWLAT";

/** O yılın Çin Yeni Yılı (yerel takvim günü; Çin saatine göre). Tablo dışında null. */
export function cinYeniYili(yil: number): { ay: number; gun: number } | null {
  const i = yil - 1900;
  if (i < 0 || i >= YENI_YIL.length) return null;
  const d = new Date(Date.UTC(yil, 0, 21 + YENI_YIL.charCodeAt(i) - 65));
  return { ay: d.getUTCMonth() + 1, gun: d.getUTCDate() };
}

/** Yaygın Çin burcu: Çin Yeni Yılı'na göre hayvan yılı (Batı'da bilinen). Tablo dışında 立春 kullanılır. */
export function cinBurcu(yil: number, ay: number, gun: number, gunesBoylami: number): { yil: number; sutun: Sutun } {
  const yy = cinYeniYili(yil);
  let y = yil;
  if (yy) {
    if (ay < yy.ay || (ay === yy.ay && gun < yy.gun)) y--;
  } else if (ay <= 2 && gunesBoylami >= 270 && gunesBoylami < 315) y--;
  return { yil: y, sutun: sutun(y - 4) };
}

export type BaziGirdi = {
  /** Doğum anı (UTC). */
  an: Date;
  /** Doğum yerinin boylamı (güneş saati için). */
  boylam: number;
  /** Doğum yerinde saat dilimi farkı (dakika; doğuda artı). Saat sütunu ve gün için yerel saat. */
  tzDakika: number;
  saatBilinmiyor: boolean;
  /** true: yerel gerçek güneş saati (geleneksel); false: saat dilimi saati (çoğu uygulama). */
  gunesSaati?: boolean;
};

export type Bazi = {
  yil: Sutun;
  ay: Sutun;
  gun: Sutun;
  saat: Sutun | null;
  /** Gün göğü: kişinin "öz"ü (Day Master). */
  gunUstasi: { gok: Gok; element: CinElement; yang: boolean };
  /** Sütunlardaki gök ve dal elementlerinin sayısı (saat bilinmiyorsa 6, biliniyorsa 8 karakter). */
  elementler: Record<CinElement, number>;
  /** Hesapta kullanılan yerel saat (SS:DD) ve güneş saati mi. */
  saatKullanilan: string;
  gunesSaati: boolean;
};

/** Güneş'in o andaki görünür ekliptik boylamı. */
export const gunesBoylami = (an: Date) => A.SunPosition(A.MakeTime(an)).elon;

/** Yerel saat: güneş saati (Güneş'in saat açısından) ya da saat dilimi saati. Döner: takvim parçaları. */
function yerelZaman(g: BaziGirdi): { yil: number; ay: number; gun: number; saat: number; dakika: number } {
  let ms = g.an.getTime() + g.tzDakika * 60000;
  if (g.gunesSaati) {
    const ortalama = g.an.getTime() + (g.boylam / 15) * 3600000;
    const gozlemci = new A.Observer(0, g.boylam, 0);
    const gunes = (A.HourAngle(A.Body.Sun, A.MakeTime(g.an), gozlemci) + 12) % 24;
    const d = new Date(ortalama);
    const ortalamaSaat = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
    let fark = gunes - ortalamaSaat;
    if (fark > 12) fark -= 24;
    if (fark < -12) fark += 24;
    ms = ortalama + fark * 3600000;
  }
  const d = new Date(ms);
  return { yil: d.getUTCFullYear(), ay: d.getUTCMonth() + 1, gun: d.getUTCDate(), saat: d.getUTCHours(), dakika: d.getUTCMinutes() };
}

export function bazi(g: BaziGirdi): Bazi {
  const lam = gunesBoylami(g.an);
  const z = yerelZaman({ ...g, gunesSaati: !!g.gunesSaati && !g.saatBilinmiyor });

  // Yıl: 立春'ten (315°) başlar.
  let y = z.yil;
  if (z.ay <= 2 && lam >= 270 && lam < 315) y--;
  const yil = sutun(y - 4);

  // Ay: her 30° bir ay, 寅 ayı 315°'de başlar. 寅 ayının göğü yıl göğüne bağlı.
  const k = Math.floor(norm360(lam - 315) / 30);
  const yinGogu = (2 * ((y - 4 + 600) % 10 % 5) + 2) % 10;
  const ay = sutun(altmisli((yinGogu + k) % 10, (2 + k) % 12));

  // Gün: altmışlı gün döngüsü (2000-01-01 = 戊午). Gün gece yarısı değişir.
  const jd = julyenGunNo(z.yil, z.ay, z.gun);
  const gun = sutun(jd + 49);

  let saat: Sutun | null = null;
  if (!g.saatBilinmiyor) {
    const dal = Math.floor(((z.saat + 1) % 24) / 2);
    // 23.00 sonrası 子 saati ertesi günün göğüyle başlar.
    const gunGogu = z.saat >= 23 ? (gun.no + 1) % 10 : gun.no % 10;
    saat = sutun(altmisli((2 * (gunGogu % 5) + dal) % 10, dal));
  }

  const elementler: Record<CinElement, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const s of [yil, ay, gun, saat]) {
    if (!s) continue;
    elementler[gokElementi(s.no % 10)]++;
    elementler[dalElementi(s.no % 12)]++;
  }
  const gg = gun.no % 10;
  return {
    yil, ay, gun, saat,
    gunUstasi: { gok: GOKLER[gg], element: gokElementi(gg), yang: gokYang(gg) },
    elementler,
    saatKullanilan: g.saatBilinmiyor ? "" : `${String(z.saat).padStart(2, "0")}:${String(z.dakika).padStart(2, "0")}`,
    gunesSaati: !!g.gunesSaati && !g.saatBilinmiyor,
  };
}

// --- Nine Star Ki (Japon 九星気学) ---

export const DOKUZ_YILDIZ = ["", "white-water", "black-earth", "jade-wood", "green-wood", "yellow-earth", "white-metal", "red-metal", "white-earth", "purple-fire"] as const;
export const DOKUZ_YILDIZ_KANJI = ["", "一白水星", "二黒土星", "三碧木星", "四緑木星", "五黄土星", "六白金星", "七赤金星", "八白土星", "九紫火星"];

/** Yıl yıldızı (1-9) ve ay yıldızı: yıl 立春'te, ay güneş dönemlerinde değişir (BaZi ile aynı sınırlar). */
export function dokuzYildiz(yil: number, ay: number, gunesBoylamiDerece: number): { yil: number; ay: number } {
  let y = yil;
  if (ay <= 2 && gunesBoylamiDerece >= 270 && gunesBoylamiDerece < 315) y--;
  const r = (11 - (((y % 9) + 9) % 9)) % 9;
  const yy = r === 0 ? 9 : r;
  // 立春 ayının yıldızı: 1-4-7 yıllarında 8, 3-6-9'da 5, 2-5-8'de 2; her ay bir azalır.
  const bas = [1, 4, 7].includes(yy) ? 8 : [3, 6, 9].includes(yy) ? 5 : 2;
  const k = Math.floor(norm360(gunesBoylamiDerece - 315) / 30);
  const a = (((bas - 1 - k) % 9) + 9) % 9 + 1;
  return { yil: yy, ay: a };
}
