// Cümlenin araya giren ada ve sayıya uyması. Rehberin adı her dilde Latin harfleriyle yazılır, kişinin adını kullanıcı
// yazar; ek, harfitarif ve fiil ise addan ada değişir. Sözlükte üç yol var:
//
//   Okunuşa bakan ekler, her ad ve sayı için kendiliğinden iner:
//     Türkçe "{0}'(n)in", Azerbaycanca "{0}(n)in" · Korece "{0}이(가)", "{0}을(를)", "{0}(으)로" · Macarca "a(z) {0}"
//     Fransızca ve Katalanca "d(e) {0}", İtalyanca "d(i) {0}" · Bulgarca "в(ъв) {0}" · Ermenice "{0}-ը", "{0}-ի" · Gürcüce "{0}-ის", "{0}-თან"
//     İtalyanca ve Katalanca "il {0}", "el {0}": günden önce kısalır ("l'8 aprile", "l'11 d'abril")
//   Gök adının harfitarifi; HARFITARIF tablosunda olmayan ad (çoğu dilde gezegenler) harfitarifsiz kalır:
//     Fransızca "de (le) {1}" → "du Soleil", "de l'Ascendant", "de Vénus" · Romence "(-ul) {0}" → "Soarele", "Venus"
//   Rehbere göre seçenek, yalnız rehberin adı geçen cümlede:
//     "{0} [מקשיב|מקשיבה]"            erkek | kadın
//     "{0}'[nin|un|nın] notu"         Selene | Orion | Nova
//     "z {0}[Selene|Orionem|Novą]"    yer tutucuya bitişik üçlü, adın kendisinin yerine geçer

/** okuma/rehberler.ts ile aynı sırada (test/ekler.test.ts denetler). */
export const REHBER_ADLARI = ["Selene", "Orion", "Nova"] as const;
const ERKEK = 1;

/** Sözlükteki [..|..] seçeneklerini cümlede geçen rehbere göre açar; yer tutucular doldurulmadan önce çağrılır. */
export function rehbereUydur(s: string, args: readonly unknown[]): string {
  if (!s.includes("[")) return s;
  const r = REHBER_ADLARI.findIndex((ad) => args.includes(ad));
  return s.replace(/(\{\d\})?\[([^[\]]*\|[^[\]]*)\]/g, (_, yer: string | undefined, ic: string) => {
    const x = ic.split("|");
    if (x.length === 2) return (yer ?? "") + x[r === ERKEK ? 0 : 1];
    return x[r] ?? yer ?? x[0];
  });
}

/** İşaret → ad → harfitarifli biçimi. Adlar sözlükteki "Sun", "Moon", "Ascendant" ve "Midheaven" karşılıklarıdır. */
const HARFITARIF: Record<string, Record<string, Record<string, string>>> = {
  fr: { le: { Soleil: "le Soleil", Lune: "la Lune", Ascendant: "l'Ascendant", "Milieu du Ciel": "le Milieu du Ciel" } },
  it: { il: { Sole: "il Sole", Luna: "la Luna", Ascendente: "l'Ascendente", "Medio Cielo": "il Medio Cielo" } },
  es: { el: { Sol: "el Sol", Luna: "la Luna", Ascendente: "el Ascendente", "Medio Cielo": "el Medio Cielo" } },
  pt: { o: { Sol: "o Sol", Lua: "a Lua", Ascendente: "o Ascendente", "Meio do Céu": "o Meio do Céu" } },
  ca: { el: { Sol: "el Sol", Lluna: "la Lluna", Ascendent: "l'Ascendent", "Mig Cel": "el Mig Cel" } },
  nl: { de: { Zon: "de Zon", Maan: "de Maan", Ascendant: "de Ascendant", "Medium Coeli": "het Medium Coeli" } },
  de: {
    der: { Sonne: "die Sonne", Mond: "der Mond", Aszendent: "der Aszendent", "Medium Coeli": "das Medium Coeli" },
    den: { Sonne: "die Sonne", Mond: "den Mond", Aszendent: "den Aszendenten", "Medium Coeli": "das Medium Coeli" },
    dem: { Sonne: "der Sonne", Mond: "dem Mond", Aszendent: "dem Aszendenten", "Medium Coeli": "dem Medium Coeli" },
  },
  el: {
    ο: {
      Ήλιος: "ο Ήλιος", Σελήνη: "η Σελήνη", Ερμής: "ο Ερμής", Αφροδίτη: "η Αφροδίτη", Άρης: "ο Άρης", Δίας: "ο Δίας",
      Κρόνος: "ο Κρόνος", Ουρανός: "ο Ουρανός", Ποσειδώνας: "ο Ποσειδώνας", Πλούτωνας: "ο Πλούτωνας",
      Ωροσκόπος: "ο Ωροσκόπος", Μεσουράνημα: "το Μεσουράνημα",
    },
  },
  ro: { "-ul": { Soare: "Soarele", Ascendent: "Ascendentul" } },
  bg: { "-ът": { Слънце: "Слънцето", Луна: "Луната", Асцендент: "Асцендентът" } },
  mk: { "-от": { Сонце: "Сонцето", Месечина: "Месечината", Асцендент: "Асцендентот" } },
  sv: { "-en": { Ascendent: "Ascendenten" } },
  da: { "-en": { Ascendant: "Ascendanten" } },
  nb: { "-en": { Ascendant: "Ascendanten" } },
};

/** Edatın harfitarifle birleşmesi. */
const BIRLESIK: Record<string, Record<string, string>> = {
  fr: { "à le ": "au ", "de le ": "du " },
  it: { "a il ": "al ", "a la ": "alla ", "a l'": "all'", "da il ": "dal ", "da la ": "dalla ", "da l'": "dall'", "di il ": "del ", "di la ": "della ", "di l'": "dell'" },
  es: { "a el ": "al ", "de el ": "del " },
  pt: { "de o ": "do ", "de a ": "da ", "por o ": "pelo ", "por a ": "pela " },
  ca: { "a el ": "al ", "de el ": "del ", "per el ": "pel " },
  de: { "von dem ": "vom " },
};

const buyut = (s: string) => s[0].toUpperCase() + s.slice(1);

const HARFITARIF_YERI = Object.fromEntries(
  Object.entries(HARFITARIF).map(([dil, isaretler]) => {
    const im = Object.keys(isaretler).flatMap((i) => [i, buyut(i)]).join("|");
    const ad = Object.keys(Object.values(isaretler)[0]).join("|");
    return [dil, new RegExp(`(\\p{L}+ )?\\((${im})\\) (?:(${ad})(?!\\p{L}))?`, "gu")];
  }),
);

const harfitarifli = (s: string, dil: string) =>
  s.replace(HARFITARIF_YERI[dil], (_, edat = "", isaret: string, ad?: string) => {
    if (!ad) return edat;
    const kucuk = isaret.toLowerCase();
    const metin = edat + (isaret === kucuk ? HARFITARIF[dil][kucuk][ad] : buyut(HARFITARIF[dil][kucuk][ad]));
    const [uzun, kisa] = Object.entries(BIRLESIK[dil] ?? {}).find(([u]) => metin.startsWith(u)) ?? ["", ""];
    return kisa + metin.slice(uzun.length);
  });

/** "Ayşe'nin", "Oğuz'un", Azerbaycanca "Aygünün": ek adın son ünlüsüne uyar, ünlüyle biten addan sonra n alır. */
const tamlayan = (s: string) =>
  s.replace(/(\S*?)('?)\(n\)in/gu, (_, ad: string, kesme: string) => {
    const unlu = /.*([aıeəiouöü])/u.exec(ad.toLocaleLowerCase("tr"));
    const ek = !unlu || "eəi".includes(unlu[1]) ? "in" : "aı".includes(unlu[1]) ? "ın" : "ou".includes(unlu[1]) ? "un" : "ün";
    return ad + kesme + (unlu?.[0].length === ad.length ? "n" : "") + ek;
  });

/** Korece ekin iki biçimi: ünsüzle biten sesten sonra | ünlüyle biten sesten sonra. */
const KORECE: Record<string, readonly [string, string]> = {
  "이(가)": ["이", "가"],
  "을(를)": ["을", "를"],
  "은(는)": ["은", "는"],
  "과(와)": ["과", "와"],
  "(으)로": ["으로", "로"],
  "이에요(예요)": ["이에요", "예요"],
};
const KORECE_EK = /([\p{L}\p{N}]+)([^\p{L}\p{N}\s(]*)(이\(가\)|을\(를\)|은\(는\)|과\(와\)|\(으\)로|이에요\(예요\))/gu;

/** Sözcüğün son sesi Korecede ünsüz mü ("yok" ünlü, "l" ㄹ, "var" öbürleri); okunuşu bilinmeyen yazıda null. */
function koreceSon(sozcuk: string): "yok" | "l" | "var" | null {
  const h = sozcuk.at(-1)!;
  const kod = h.codePointAt(0)! - 0xac00;
  if (kod >= 0 && kod <= 11171) return kod % 28 === 0 ? "yok" : kod % 28 === 8 ? "l" : "var";
  if (/\d/.test(h)) return "178".includes(h) ? "l" : "036".includes(h) ? "var" : "yok"; // 일 칠 팔 · 영 삼 육 · 이 사 오 구
  if (!/\p{Script=Latin}/u.test(h)) return null;
  if (/(l|[^aeiou]le)$/i.test(sozcuk)) return "l";
  return /([mn]|ng|[aeiou][bckpt]|ck|tt|pp)$/i.test(sozcuk) ? "var" : "yok"; // Orion, WhatsApp, TikTok · Selene, Plus
}

const UNLU = /^[aeiouáéíóöőúüűàâèêëîïôùûœæ]/i;

/** Macarca "a(z)": ünlüyle başlayan sözcükten ve öyle okunan sayıdan (egy, öt, ezer) önce "az". */
const macarca = (s: string) =>
  s.replace(/([Aa])\(z\)(?=\s+[^\p{L}\p{N}]*([\p{L}\p{N}]+))/gu, (_, a: string, sonraki: string) => {
    const az = /^\d/.test(sonraki) ? sonraki[0] === "5" || (sonraki[0] === "1" && /^\d+/.exec(sonraki)![0].length % 3 === 1) : sonraki === "X" || UNLU.test(sonraki);
    return az ? `${a}z` : a;
  });

/** Ünlüyle okunan günden önce harfitarif kısalır: İtalyanca 8 ve 11 (otto, undici), Katalanca 1 ve 11 (u, onze). */
const GUN_TARIFI = {
  it: { yer: /\b(il|al|dal|del) (?=(?:8|11)(?!\d))/gi, kisa: { il: "l'", al: "all'", dal: "dall'", del: "dell'" } },
  ca: { yer: /\b(el|al|del) (?=11?(?!\d))/gi, kisa: { el: "l'", al: "a l'", del: "de l'" } },
} satisfies Record<string, { yer: RegExp; kisa: Record<string, string> }>;

const gunTarifi = (s: string, { yer, kisa }: { yer: RegExp; kisa: Record<string, string> }) =>
  s.replace(yer, (_, a: string) => (a === a.toLowerCase() ? kisa[a] : buyut(kisa[a.toLowerCase()])));

/** Fransızca ve Katalanca "d(e)", İtalyanca "d(i)": ünlüyle başlayan addan önce "d'". */
const deEdati = (s: string) =>
  s.replace(/\bd\(([ei])\) (?=[^\p{L}\p{N}]*(\p{L}?))/giu, (tum, unlu: string, sonraki: string) => tum[0] + (UNLU.test(sonraki) ? "'" : `${unlu} `));

/** Yazısı bu dilin yazısı olan ada ek tiresiz bitişir ("Աննայի", "ანას"); Latin yazılı adda tire kalır ("Nova-ს"). */
const ermenice = (s: string) =>
  s.replace(/([\p{L}\p{M}]+)[-֊](ը|ին|ի|ից|ով)(?=([\s,.:։՝]*)(\p{L}?))(?!\p{L})/gu, (_, ad: string, ek: string, ara: string, sonraki: string) => {
    const yerli = /[ա-և]$/i.test(ad);
    const acik = yerli ? /[աեէըիոօ]$|ու$/i.test(ad) : /[aeiouy]$/i.test(ad);
    let e = ek;
    if (ek === "ը") e = acik || (/^\s+$/.test(ara) && /[աեէըիոօ]/i.test(sonraki)) ? "ն" : "ը";
    else if (/[աո]$/i.test(ad)) e = `յ${ek}`;
    return `${ad}${yerli ? "" : "-"}${e}`;
  });

const gurcuce = (s: string) =>
  s.replace(/([\p{L}\p{M}]+)-(ის|თან|ს)(?!\p{L})/gu, (_, ad: string, ek: string) => {
    const yerli = /[ა-ჰ]$/.test(ad);
    // Latin yazılı adda sondaki e çoğu kez okunmaz (Google, Apple), Selene'de okunur.
    const acik = yerli ? /[აეიოუ]$/.test(ad) : /([aiouy]|Selene)$/i.test(ad);
    return `${ad}${yerli ? "" : "-"}${acik ? (ek === "თან" ? "სთან" : "ს") : ek}`;
  });

/** Ada ve sayıya bakan ekleri okunuşa indirir; yer tutucular doldurulduktan sonra çağrılır. */
export function okunusaUydur(s: string, dil: string): string {
  if (HARFITARIF_YERI[dil] && s.includes("(")) s = harfitarifli(s, dil);
  switch (dil) {
    case "tr":
    case "az":
      return tamlayan(s);
    case "bg":
      return s.replace(/в\(ъв\)(?= ([вф])?)/giu, (tum, sonraki?: string) => (sonraki ? `${tum[0]}ъв` : tum[0]));
    case "ko":
      return s.replace(KORECE_EK, (tum, sozcuk: string, ara: string, ek: string) => {
        const son = koreceSon(sozcuk);
        return son ? sozcuk + ara + KORECE[ek][son === "yok" || (son === "l" && ek === "(으)로") ? 1 : 0] : tum;
      });
    case "hu":
      return macarca(s);
    case "fr":
      return deEdati(s);
    case "ca":
      return deEdati(gunTarifi(s, GUN_TARIFI.ca));
    case "it":
      return deEdati(gunTarifi(s, GUN_TARIFI.it));
    case "hy":
      return ermenice(s);
    case "ka":
      return gurcuce(s);
    default:
      return s;
  }
}
