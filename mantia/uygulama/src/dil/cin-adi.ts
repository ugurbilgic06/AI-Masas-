// Çin burcunun yıl adı ("Wood Dog") ve kutuplu element adı ("Yin Earth"). İki ad çoğu dilde İngilizcedeki gibi yan
// yana konmaz: element hayvanın cinsiyetine uyan bir sıfat olur ("Drewniany Pies", "Drewniana Koza"), hayvanın ardına
// geçer ("Chien de Bois") ya da ona bitişir ("Trähund"). Hayvanın adı sözlükten gelir.
import { CIN_ELEMENTLERI, HAYVANLAR, type CinElement, type Hayvan } from "../gok/cin";
import { dil, kucuk, t, type DilKodu } from "./dil";
import { okunusaUydur } from "./ekler";

/** Dilin kalıbı; element adına göre değişiyorsa beş tane (ağaç, ateş, toprak, metal, su).
 *  {e} element, {h} hayvan, {k} küçük harfle başlayan hayvan, {t} hayvanın tamlamadaki biçimi (TAMLAMA).
 *  [y|a|e] hayvanın cinsiyetine göre eril | dişil | nötr (CINS). Yer tutucusu olmayan kalıbın ardına hayvan gelir. */
const KALIP: Partial<Record<DilKodu, string | readonly string[]>> = {
  az: ["{e} {t}", "{e} {t}", "{e} {t}", "{e} {h}", "{e} {t}"],
  bg: ["Дърв[ен|ена|ено]", "Огн[ен|ена|ено]", "Зем[ен|на|но]", "Метал[ен|на|но]", "Вод[ен|на|но]"],
  bs: ["Drven[i|a]", "Vatren[i|a]", "Zemljan[i|a]", "Metaln[i|a]", "Voden[i|a]"],
  ca: "{h} d(e) {e}",
  cs: ["Dřevěn[ý|á]", "Ohniv[ý|á]", "Zemsk[ý|á]", "Kovov[ý|á]", "Vodní"],
  da: "{e}{k}",
  de: "{e}-{h}",
  el: ["Ξύλιν[ος|η|ο]", "Πύριν[ος|η|ο]", "Γήιν[ος|η|ο]", "Μεταλλικ[ός|ή|ό]", "Υδάτιν[ος|η|ο]"],
  es: "{h} de {e}",
  et: ["Puu{k}", "Tule{k}", "Maa{k}", "Metall{k}", "Vee{k}"],
  fi: "{e}{k}",
  fil: ["{e} na {h}", "{e} na {h}", "{e}ng {h}", "{e} na {h}", "{e} na {h}"],
  fr: "{h} d(e) {e}",
  he: "{t} {e}",
  hr: ["Drven[i|a]", "Vatren[i|a]", "Zemljan[i|a]", "Metaln[i|a]", "Voden[i|a]"],
  hy: ["Փայտե", "Կրակե", "Հողե", "Մետաղե", "Ջրային"],
  id: "{h} {e}",
  it: "{h} d(i) {e}",
  ja: "{e}の{h}",
  ka: ["ხის", "ცეცხლის", "მიწის", "ლითონის", "წყლის"],
  ko: "{e} {h}띠",
  lt: ["Medin[is|ė]", "Ugnin[is|ė]", "Žemės", "Metalin[is|ė]", "Vandens"],
  lv: ["Koka", "Uguns", "Zemes", "Metāla", "Ūdens"],
  mk: ["Дрв[ен|ена|ено]", "Огн[ен|ена|ено]", "Земј[ен|ена|ено]", "Метал[ен|на|но]", "Вод[ен|ена|ено]"],
  nb: "{e}{k}",
  nl: ["Houten {h}", "{e}{k}", "{e}-{k}", "Metalen {h}", "{e}{k}"], // "Aardevarken" başka bir hayvanı andırır
  pl: ["Drewnian[y|a]", "Ognist[y|a]", "Ziemn[y|a]", "Metalow[y|a]", "Wodn[y|a]"],
  pt: "{h} de {e}",
  ro: "{h} de {e}",
  ru: ["Деревянн[ый|ая]", "Огненн[ый|ая]", "Землян[ой|ая]", "Металлическ[ий|ая]", "Водян[ой|ая]"],
  sk: ["Dreven[ý|á|é]", "Ohniv[ý|á|é]", "Zemsk[ý|á|é]", "Kovov[ý|á|é]", "Vodn[ý|á|é]"],
  sl: ["Lesen[i|a]", "Ognjen[i|a]", "Zemeljsk[i|a]", "Kovinsk[i|a]", "Vodn[i|a]"],
  sq: ["{h} [i|e] Drurit", "{h} [i|e] Zjarrit", "{h} [i|e] Tokës", "{h} [i|e] Metalit", "{h} [i|e] Ujit"],
  sr: ["Drven[i|a]", "Vatren[i|a]", "Zemljan[i|a]", "Metaln[i|a]", "Voden[i|a]"],
  sv: "{e}{k}",
  th: "ปี{h} {e}",
  tr: ["{e} {t}", "{e} {t}", "{e} {t}", "{e} {h}", "{e} {t}"],
  uk: ["Дерев'ян[ий|а]", "Вогнян[ий|а]", "Землян[ий|а]", "Металев[ий|а]", "Водян[ий|а]"],
  "zh-Hant": "{e}{h}",
};

/** Sözlükteki hayvan adlarının cinsiyeti, HAYVANLAR sırasıyla: e eril, d dişil, n nötr. */
const CINS: Partial<Record<DilKodu, string>> = {
  bg: "eeeeededdene",
  bs: "eeeeededeeed",
  cs: "deeeeeeddeee",
  el: "enenenndeeee",
  hr: "eeeeededeeed",
  lt: "deeeededdeed",
  mk: "eeeeededeend",
  pl: "eeeeeeeddeed",
  ru: "deeeeddddedd",
  sk: "eeeeeeeddeen",
  sl: "deeeededdeee",
  sq: "eeeeeeedeeee",
  sr: "eeeeededeeed",
  uk: "eeeeededdeed",
};

/** Hayvan adının tamlamadaki biçimi, HAYVANLAR sırasıyla. */
const TAMLAMA: Partial<Record<DilKodu, readonly string[]>> = {
  az: ["Siçovulu", "Öküzü", "Pələngi", "Dovşanı", "Əjdahası", "İlanı", "Atı", "Keçisi", "Meymunu", "Xoruzu", "İti", "Donuzu"],
  he: ["חולדת", "שור", "נמר", "ארנב", "דרקון", "נחש", "סוס", "כבשת", "קוף", "תרנגול", "כלב", "חזיר"],
  tr: ["Sıçanı", "Öküzü", "Kaplanı", "Tavşanı", "Ejderhası", "Yılanı", "Atı", "Keçisi", "Maymunu", "Horozu", "Köpeği", "Domuzu"],
};

const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Yılın adı: "Wood Dog". */
export function cinYilAdi(element: CinElement, hayvan: Hayvan): string {
  const ad = t(bas(hayvan));
  const sira = HAYVANLAR.indexOf(hayvan);
  const kalip = KALIP[dil()] ?? "{e} {h}";
  let s = typeof kalip === "string" ? kalip : kalip[CIN_ELEMENTLERI.indexOf(element)];
  if (!s.includes("{")) s += " {h}";
  s = s
    .replace(/\[([^\]]+)\]/, (_, bicimler: string) => bicimler.split("|")["edn".indexOf(CINS[dil()]?.[sira] ?? "e")])
    .replace("{e}", t(bas(element)))
    .replace("{h}", ad)
    .replace("{t}", TAMLAMA[dil()]?.[sira] ?? ad)
    // Bitişen iki sözcüğün arasında aynı ünlü yan yana gelirse tire girer: "Maa-apina".
    .replace(/(.)\{k\}/u, (_, son: string) => son + (/[aeiou]/.test(son) && kucuk(ad).startsWith(son) ? "-" : "") + kucuk(ad));
  return okunusaUydur(s, dil());
}

/** Yin ya da yang element: "Yin Earth". Kalıbı sözlüktedir; tireyle bitişen ad küçük harfle başlar ("Yin-jord"). */
export function kutupluElement(yang: boolean, element: CinElement): string {
  const ad = t(bas(element));
  return t("{0} {1}", yang ? t("Yang") : t("Yin"), t("{0} {1}").includes("-{1}") ? kucuk(ad) : ad);
}
