// Harita ekranının kısa anlamları: burçlar, gezegenler, evler, Vedik nakşatralar ve daşalar, Çin burcu ve
// BaZi gün ustası, Nine Star Ki, numeroloji, Maya, Tay doğum günü rengi, Kelt ağacı. Kehanet değil, kişilik
// ve tema dili. Kaynak İngilizce, t() ile çevrilir.

import { m, t } from "../dil/dil";
import type { CinElement, Gok, Hayvan } from "../gok/cin";
import type { DasaEfendisi } from "../gok/vedik";
import type { KeltAgaci, MayaGunu, TayGunu } from "../gok/sayi";
import type { Cisim, Element, Isaret, Nitelik } from "../gok/temel";

const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const ISARET: Record<Isaret, string> = {
  aries: "Bold, direct and pioneering.",
  taurus: "Steady, sensual and loyal.",
  gemini: "Curious, quick and sociable.",
  cancer: "Caring, protective and intuitive.",
  leo: "Warm, generous and expressive.",
  virgo: "Precise, helpful and thoughtful.",
  libra: "Fair, charming and harmony-seeking.",
  scorpio: "Intense, private and deeply loyal.",
  sagittarius: "Adventurous, honest and optimistic.",
  capricorn: "Ambitious, patient and responsible.",
  aquarius: "Original, independent and humane.",
  pisces: "Dreamy, compassionate and artistic.",
};
export const isaretAnahtari = (i: Isaret) => t(ISARET[i]);

export const UCLU_ROL = {
  gunes: () => t("Your core self and what lights you up."),
  ay: () => t("Your emotional needs and inner world."),
  yukselen: () => t("Your first impression and how you meet life."),
};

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
const NAKSATRA = [
  "The swift healer: new beginnings and quick action.",
  "The bearer: intensity, endurance and renewal.",
  "The blade: purifying fire and sharp focus.",
  "The red one: growth, beauty and comfort.",
  "The seeker: curiosity and gentle searching.",
  "The storm: emotional depth and clearing change.",
  "The return of light: renewal and second chances.",
  "The nourisher: care, support and devotion.",
  "The coil: insight, intensity and hidden knowledge.",
  "The throne: ancestors, dignity and legacy.",
  "The hammock: enjoyment, love and rest.",
  "The patron: loyalty, kindness and partnership.",
  "The hand: skill, craft and cleverness.",
  "The jewel: beauty, design and brilliance.",
  "The wind: independence and flexibility.",
  "The archway: determination and purpose.",
  "The lotus: devotion and friendship.",
  "The elder: responsibility and protection.",
  "The root: getting to the bottom of things.",
  "The invincible: conviction and renewal.",
  "Lasting victory: integrity and patience.",
  "The ear: listening, learning and connection.",
  "The drum: rhythm, music and prosperity.",
  "The hundred healers: mystery and healing.",
  "The scorching pair: idealism and transformation.",
  "The deep one: wisdom, calm and control.",
  "The shepherd: safe journeys and compassion.",
];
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
const HAYVAN: Record<Hayvan, string> = {
  rat: "Clever, resourceful and quick-witted.",
  ox: "Steady, patient and dependable.",
  tiger: "Brave, competitive and magnetic.",
  rabbit: "Gentle, elegant and diplomatic.",
  dragon: "Confident, ambitious and lucky.",
  snake: "Wise, intuitive and private.",
  horse: "Free-spirited, energetic and warm.",
  goat: "Creative, kind and sensitive.",
  monkey: "Witty, inventive and playful.",
  rooster: "Observant, hardworking and honest.",
  dog: "Loyal, fair and protective.",
  pig: "Generous, easygoing and sincere.",
};
export const hayvanAnlami = (h: Hayvan) => t(HAYVAN[h]);

const CIN_ELEMENT: Record<CinElement, string> = {
  wood: "growth and kindness",
  fire: "passion and expression",
  earth: "stability and care",
  metal: "clarity and determination",
  water: "wisdom and flow",
};
export const cinElementAnlami = (e: CinElement) => t(CIN_ELEMENT[e]);

const GUN_USTASI: Record<Gok, [string, string]> = {
  jia: ["The tall tree", "Upright, principled and a natural leader."],
  yi: ["The flowering vine", "Flexible, persuasive and resilient."],
  bing: ["The sun", "Generous, warm and hard to miss."],
  ding: ["The candle flame", "Thoughtful, inspiring and attentive."],
  wu: ["The mountain", "Steady, trustworthy and protective."],
  ji: ["The fertile field", "Nurturing, adaptable and practical."],
  geng: ["The sword", "Direct, decisive and loyal."],
  xin: ["The jewel", "Refined, precise and sensitive."],
  ren: ["The ocean", "Bold, resourceful and free-flowing."],
  gui: ["The rain", "Intuitive, gentle and perceptive."],
};
export const gunUstasiAnlami = (g: Gok) => ({ imge: t(GUN_USTASI[g][0]), anlam: t(GUN_USTASI[g][1]) });

const DOKUZ = [
  "",
  "1 White Water: deep, adaptable and independent.",
  "2 Black Earth: supportive, caring and devoted.",
  "3 Jade Wood: lively, quick and optimistic.",
  "4 Green Wood: gentle, sociable and persuasive.",
  "5 Yellow Earth: strong-willed, central and magnetic.",
  "6 White Metal: principled, responsible and a leader.",
  "7 Red Metal: charming, expressive and fun-loving.",
  "8 White Earth: steady, determined and self-reliant.",
  "9 Purple Fire: passionate, bright and intuitive.",
];
export const dokuzYildizAnlami = (n: number) => t(DOKUZ[n] ?? "");

// ---------- numeroloji ve diğerleri ----------
const YASAM: Record<number, string> = {
  1: "The leader: independent, driven and original.",
  2: "The peacemaker: sensitive, cooperative and diplomatic.",
  3: "The communicator: creative, social and expressive.",
  4: "The builder: practical, loyal and hardworking.",
  5: "The adventurer: curious, adaptable and freedom-loving.",
  6: "The nurturer: caring, responsible and protective.",
  7: "The seeker: thoughtful, analytical and spiritual.",
  8: "The achiever: ambitious, capable and strategic.",
  9: "The humanitarian: compassionate, wise and generous.",
  11: "Master number 11, the intuitive: inspiring and sensitive.",
  22: "Master number 22, the master builder: big visions made real.",
  33: "Master number 33, the teacher: healing through care.",
};
export const sayiAnlami = (n: number) => t(YASAM[n] ?? YASAM[n % 9 || 9]);

const MAYA: Record<MayaGunu, [string, string]> = {
  imix: ["Imix · Crocodile", "Nurturing, primal beginnings."],
  ik: ["Ik' · Wind", "Communication and spirit."],
  akbal: ["Ak'b'al · Night", "Dreams and inner depths."],
  kan: ["K'an · Seed", "Growth and potential."],
  chikchan: ["Chikchan · Serpent", "Life force and instinct."],
  kimi: ["Kimi · Death", "Transformation and release."],
  manik: ["Manik' · Deer", "Healing and grace."],
  lamat: ["Lamat · Star", "Beauty and harmony."],
  muluk: ["Muluk · Water", "Emotion and purification."],
  ok: ["Ok · Dog", "Loyalty and heart."],
  chuwen: ["Chuwen · Monkey", "Play and creativity."],
  eb: ["Eb' · Road", "The path and service."],
  ben: ["B'en · Reed", "Home and growth."],
  ix: ["Ix · Jaguar", "Magic and the Earth."],
  men: ["Men · Eagle", "Vision and ambition."],
  kib: ["Kib' · Owl", "Wisdom and forgiveness."],
  kaban: ["Kab'an · Earth", "Movement and synchronicity."],
  etznab: ["Etz'nab' · Flint", "Truth and clarity."],
  kawak: ["Kawak · Storm", "Renewal and change."],
  ajaw: ["Ajaw · Sun", "Wholeness and light."],
};
export const mayaAnlami = (g: MayaGunu) => ({ ad: MAYA[g][0], anlam: t(MAYA[g][1]) });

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

const KELT: Record<KeltAgaci, string> = {
  birch: "New beginnings and drive.",
  rowan: "Insight and protection.",
  ash: "Imagination and connection.",
  alder: "Courage and confidence.",
  willow: "Intuition and cycles.",
  hawthorn: "Patience with a hidden fire.",
  oak: "Strength and endurance.",
  holly: "Leadership and resilience.",
  hazel: "Wisdom and knowledge.",
  vine: "Balance and refinement.",
  ivy: "Loyalty and persistence.",
  reed: "Seeking the truth.",
  elder: "Freedom and renewal.",
};
export const keltAnlami = (a: KeltAgaci) => ({ ad: t(bas(a)), anlam: t(KELT[a]) });
