// Harita ekranının kısa anlamları: burçlar, gezegenler, evler, Vedik nakşatralar ve daşalar, Çin burcu ve
// BaZi gün ustası, Nine Star Ki, numeroloji, Maya, Tay doğum günü rengi, Kelt ağacı. Kişiyi anlatan sözler
// sozler.ts'te; burada adlar, konular ve çeviri. Kaynak İngilizce, t() ile çevrilir.

import { m, t } from "../dil/dil";
import type { CinElement, Gok, Hayvan } from "../gok/cin";
import type { DasaEfendisi } from "../gok/vedik";
import type { KeltAgaci, MayaGunu, TayGunu } from "../gok/sayi";
import type { Cisim, Element, Isaret, Nitelik } from "../gok/temel";
import { ACI_SOZU, CIN_ELEMENT, DOKUZ_YILDIZ, GEZEGEN_BURC, GUN_USTASI, HAYVAN, KELT, MAYA, NAKSATRA, SAYI, SAYI_TIPI, UCLU, UCLU_ROL, type UcluYeri } from "./sozler";
import type { AciTuru } from "../gok/harita";

const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Büyük üçlü: yerin rolü ve o yerdeki burcun sözü. */
export const ucluRolu = (y: UcluYeri) => t(UCLU_ROL[y]);
export const ucluSozu = (y: UcluYeri, i: Isaret) => t(UCLU[y][i]);
/** Merkür, Venüs ve Mars'ın burcundaki sözü; öteki gezegenlerde boş. */
export const gezegenSozu = (c: Cisim, i: Isaret) => (GEZEGEN_BURC[c] ? t(GEZEGEN_BURC[c][i]) : "");
export const aciSozu = (a: AciTuru) => t(ACI_SOZU[a]);

const GEZEGEN: Record<Cisim, string> = {
  sun: "identity and purpose",
  moon: "emotions and needs",
  mercury: "mind and communication",
  venus: "love, beauty and values",
  mars: "drive and action",
  jupiter: "growth and luck",
  saturn: "discipline and life lessons",
  uranus: "change and originality",
  neptune: "dreams and intuition",
  pluto: "power and transformation",
  node: "the direction you're growing toward",
  lilith: "your untamed, honest self",
};
export const gezegenAlani = (c: Cisim) => t(GEZEGEN[c]);

const EV = [
  "self and appearance",
  "money and values",
  "communication and siblings",
  "home and roots",
  "creativity, fun and romance",
  "work, health and routines",
  "relationships and partners",
  "intimacy and shared resources",
  "travel, study and beliefs",
  "career and reputation",
  "friends and hopes",
  "solitude and the inner life",
];
/** Ev 1-12 teması. */
export const evAlani = (ev: number) => t(EV[(ev - 1 + 12) % 12]);

const ELEMENT: Record<Element, string> = {
  fire: "passion and action",
  earth: "practicality and patience",
  air: "ideas and connection",
  water: "feeling and intuition",
};
export const elementAnlami = (e: Element) => t(ELEMENT[e]);
const NITELIK: Record<Nitelik, string> = {
  cardinal: "starting things",
  fixed: "sustaining things",
  mutable: "adapting and changing",
};
export const nitelikAnlami = (n: Nitelik) => t(NITELIK[n]);

// ---------- Vedik ----------
export const naksatraAnlami = (no: number) => t(NAKSATRA[no] ?? "");

const DASA: Record<DasaEfendisi, string> = {
  ketu: "letting go, inner work and spirituality",
  venus: "love, comfort, art and pleasure",
  sun: "visibility, confidence and authority",
  moon: "emotions, home and the public",
  mars: "energy, courage and property",
  rahu: "ambition and unusual new paths",
  jupiter: "growth, teaching and blessings",
  saturn: "hard work, discipline and lasting results",
  mercury: "learning, business and communication",
};
export const dasaAnlami = (e: DasaEfendisi) => t(DASA[e]);
export const dasaAdi = (e: DasaEfendisi) => t(bas(e));

// ---------- Çin ----------
export const hayvanAnlami = (h: Hayvan) => t(HAYVAN[h]);

export const cinElementAnlami = (e: CinElement) => t(CIN_ELEMENT[e]);

export const gunUstasiAnlami = (g: Gok) => ({ imge: t(GUN_USTASI[g][0]), anlam: t(GUN_USTASI[g][1]) });

/** Yıl yıldızının adı ("1 White Water") ve sözü. Japonca, Korece ve Çince ad sayıyı içinde taşır (一白水星): önüne yazılmaz. */
export const dokuzYildizAnlami = (n: number) => {
  const ad = t(DOKUZ_YILDIZ[n][0]);
  return { ad: /^[一二三四五六七八九일이삼사오육칠팔구]/.test(ad) ? ad : `${n} ${ad}`, soz: t(DOKUZ_YILDIZ[n][1]) };
};

// ---------- numeroloji ve diğerleri ----------
export const sayiAnlami = (n: number) => t(SAYI[n] ?? SAYI[n % 9 || 9]);
/** Sayının yalnız tipi ("The seeker"): uyum ekranında iki sayı yan yana. */
export const sayiTipi = (n: number) => t(SAYI_TIPI[n] ?? SAYI_TIPI[n % 9 || 9]);

const MAYA_AD: Record<MayaGunu, string> = {
  imix: "Imix · Crocodile", ik: "Ik' · Wind", akbal: "Ak'b'al · Night", kan: "K'an · Seed", chikchan: "Chikchan · Serpent",
  kimi: "Kimi · Death", manik: "Manik' · Deer", lamat: "Lamat · Star", muluk: "Muluk · Water", ok: "Ok · Dog",
  chuwen: "Chuwen · Monkey", eb: "Eb' · Road", ben: "B'en · Reed", ix: "Ix · Jaguar", men: "Men · Eagle",
  kib: "Kib' · Owl", kaban: "Kab'an · Earth", etznab: "Etz'nab' · Flint", kawak: "Kawak · Storm", ajaw: "Ajaw · Sun",
};
export const mayaAnlami = (g: MayaGunu) => ({ ad: t(MAYA_AD[g]), anlam: t(MAYA[g]) });

const TAY: Record<TayGunu, [string, string]> = {
  sunday: ["Sunday", m("red")],
  monday: ["Monday", m("yellow")],
  tuesday: ["Tuesday", m("pink")],
  wednesday: ["Wednesday (day)", m("green")],
  "wednesday-night": ["Wednesday (night, Rahu)", m("grey")],
  thursday: ["Thursday", m("orange")],
  friday: ["Friday", "light blue"],
  saturday: ["Saturday", m("purple")],
};
export const tayAnlami = (g: TayGunu) => ({ gun: t(TAY[g][0]), renk: t(TAY[g][1]) });

export const keltAnlami = (a: KeltAgaci) => ({ ad: t(bas(a)), anlam: t(KELT[a]) });
