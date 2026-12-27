// Dolap: malzeme sözlüğü ve "elindekilerle ne pişirebilirim" eşleştirmesi. Saf işlevler, telefonda çalışır.
//
// Tarif malzemeleri serbest yazıdır ("tereyağı ya da zeytinyağı", "tuz, karabiber, kimyon"). Her malzeme
// "ya da" ile seçeneklere ayrılır; bir seçenekteki bütün kalemler elde varsa malzeme tamamdır. Kalemler bu
// sözlükteki adlara çevrilir; sözlükte olmayan yazı olduğu gibi karşılaştırılır.

import { t, yerel } from "../dil/dil";
import { sadelestir } from "./kesfet";
import { malzemeOku, SERBEST, teknikDersMi, type Malzeme, type Tarif } from "./tipler";

export type Grup = "sebze" | "et" | "sut" | "kiler" | "yesil" | "tatli" | "temel";

export const GRUP_ADLARI: Record<Grup, string> = {
  sebze: t("Sebze"),
  et: t("Et, tavuk, balık"),
  sut: t("Süt ve yumurta"),
  kiler: t("Kiler"),
  yesil: t("Meyve ve yeşillik"),
  tatli: t("Tatlı ve fırın"),
  temel: t("Yağ ve baharat"),
};

/** Sözlük kalemi: ad ekranda görünür; kelimeler tarif yazısında aranır (Türkçe harfler sade yazılabilir). */
type KalemTanimi = { ad: string; grup: Grup; kelimeler?: string[]; haric?: string[]; temel?: boolean };

/** Dolapta kalemin kendisi sayılan ama markette ayrı ürün olan çeşitler: alışveriş listesinde kendi satırında durur
 *  ("domates salçası" ile "biber salçası" tek satırda toplanmaz). Bir satırdaki yazılar aynı çeşittir. */
const CESITLER: Record<string, string[][]> = {
  domates: [["konserve"], ["çeri domates", "kiraz domates", "cherry domates"], ["kurutulmuş domates", "kuru domates"]],
  biber: [["kapya"], ["dolmalık biber"]],
  soğan: [["taze soğan", "yeşil soğan"], ["kırmızı soğan", "mor soğan"], ["arpacık"], ["frenk soğanı"]],
  patates: [["tatlı patates"]],
  lahana: [["kırmızı lahana", "mor lahana"], ["kara lahana", "karalahana"]],
  "dana eti": [["antrikot"], ["bonfile"], ["biftek"], ["kuşbaşı"], ["kontrfile"]],
  tavuk: [["göğüs", "göğsü"], ["baget"], ["but", "budu"], ["kanat"], ["bütün"]],
  balık: [["balık sosu"], ["palamut"], ["levrek"], ["çipura"], ["hamsi"], ["istavrit"], ["somon"], ["uskumru"], ["lüfer"], ["mezgit"], ["alabalık"], ["ton balığı"]],
  "füme et": [["pancetta", "guanciale"], ["bacon"], ["jambon"]],
  süt: [["hindistan cevizi sütü"], ["badem sütü"], ["yoğunlaştırılmış süt"], ["süt tozu"]],
  yoğurt: [["süzme yoğurt"]],
  krema: [["ekşi krema"]],
  "beyaz peynir": [["lor"], ["tulum"]],
  kaşar: [["mozzarella"], ["cheddar"], ["gravyer"]],
  pirinç: [["erişte"], ["risotto", "arborio"], ["yasemin", "basmati"]],
  bulgur: [["köftelik", "ince bulgur"]],
  makarna: [["spagetti"], ["penne"], ["fettuccine"], ["linguine"], ["tagliatelle"], ["erişte"], ["burgu"]],
  mercimek: [["yeşil mercimek"]],
  "kuru fasulye": [["barbunya"]],
  ekmek: [["galeta"]],
  nişasta: [["pirinç unu"]],
  bisküvi: [["kedi dili"], ["petibör"]],
  "et suyu": [["tavuk suyu"], ["sebze suyu"]],
  "kuru maya": [["yaş maya"]],
  köri: [["garam masala"]],
  çikolata: [["beyaz çikolata"], ["sütlü çikolata"]],
  "kuş üzümü": [["kuru üzüm"]],
  "pul biber": [["toz biber", "toz kırmızı biber"]],
  "sıvı yağ": [["susam yağı"], ["hindistan cevizi yağı"]],
  "toz şeker": [["esmer şeker"]],
  un: [["tam buğday unu"]],
  salça: [["biber salçası"]],
  sirke: [["elma sirkesi"], ["şarap sirkesi"], ["pirinç sirkesi"], ["balzamik"]],
};
/** Kaleminden başka reyonda duran çeşitler. */
const CESIT_REYONU: Record<string, Grup> = { konserve: "kiler", "kurutulmuş domates": "kiler", "balık sosu": "kiler", "hindistan cevizi sütü": "kiler", "yoğunlaştırılmış süt": "kiler", "süt tozu": "kiler" };
/** Temel malzemenin temel sayılan çeşitleri. Ötekiler (susam yağı, esmer şeker, biber salçası) "Temel malzemeler evimde
 *  var" açıkken de eksik sayılır ve listeye yazılır. */
const TEMEL_CESITLER = new Set(["toz biber", "elma sirkesi"]);
/** Adı kalemden gelse de başka bir ürün olan çeşitler: tarif balık sosu isteyince balık yetmez, alınınca dolaba "balık"
 *  değil kendi adıyla girer. Temel malzemenin temel sayılmayan çeşitleri de böyledir. */
const BASKA_URUN = new Set(["kurutulmuş domates", "frenk soğanı", "tatlı patates", "balık sosu", "hindistan cevizi sütü", "badem sütü", "yoğunlaştırılmış süt", "süt tozu", "ekşi krema", "pirinç:erişte", "galeta", "pirinç unu"]);
/** Dolap sözlüğünde olmayan baharatlar: birkaç ürünlü yazıda ("tarçın, yenibahar, karabiber") kaybolmamaları için. */
const SOZLUKSUZ = ["yenibahar", "sumak", "muskat", "kişniş", "defne", "safran", "rezene", "anason"];

const TANIMLAR: KalemTanimi[] = [
  // sebze
  { ad: "domates", grup: "sebze", haric: ["domates salçası", "domates suyu"] },
  { ad: "biber", grup: "sebze", kelimeler: ["biber", "sivri biber", "yeşil biber", "kapya", "çarliston", "dolmalık biber"], haric: ["pul biber", "toz biber", "kırmızı biber", "biber salçası", "isot"] },
  { ad: "soğan", grup: "sebze", kelimeler: ["soğan", "arpacık"] },
  { ad: "sarımsak", grup: "sebze" },
  { ad: "patates", grup: "sebze" },
  { ad: "havuç", grup: "sebze" },
  { ad: "kabak", grup: "sebze", haric: ["bal kabağı"] },
  { ad: "patlıcan", grup: "sebze" },
  { ad: "karnabahar", grup: "sebze" },
  { ad: "brokoli", grup: "sebze" },
  { ad: "ıspanak", grup: "sebze" },
  { ad: "mantar", grup: "sebze" },
  { ad: "salatalık", grup: "sebze", kelimeler: ["salatalık", "hıyar"] },
  { ad: "marul", grup: "sebze", kelimeler: ["marul", "kıvırcık"] },
  { ad: "lahana", grup: "sebze" },
  { ad: "pırasa", grup: "sebze" },
  { ad: "bezelye", grup: "sebze" },
  { ad: "taze fasulye", grup: "sebze" },
  { ad: "mısır", grup: "sebze", haric: ["mısır unu", "mısır nişastası"] },
  { ad: "fasulye filizi", grup: "sebze", kelimeler: ["fasulye filizi", "filiz"] },
  { ad: "pancar", grup: "sebze", kelimeler: ["pancar", "kırmızı pancar"] },
  { ad: "zencefil", grup: "sebze" },
  // et, tavuk, balık
  { ad: "kıyma", grup: "et" },
  { ad: "dana eti", grup: "et", kelimeler: ["dana eti", "dana", "antrikot", "bonfile", "biftek", "kuşbaşı", "kontrfile"], haric: ["dana füme", "dana kıyma", "dana jambon"] },
  { ad: "kuzu eti", grup: "et", kelimeler: ["kuzu eti", "kuzu"] },
  { ad: "tavuk", grup: "et", kelimeler: ["tavuk", "piliç", "tavuk göğsü", "tavuk but", "baget"], haric: ["tavuk suyu"] },
  { ad: "balık", grup: "et", kelimeler: ["balık", "palamut", "levrek", "çipura", "hamsi", "istavrit", "somon", "uskumru", "lüfer", "mezgit", "alabalık", "ton balığı"] },
  { ad: "karides", grup: "et" },
  { ad: "ördek", grup: "et" },
  { ad: "sucuk", grup: "et" },
  { ad: "pastırma", grup: "et" },
  { ad: "füme et", grup: "et", kelimeler: ["füme", "pancetta", "guanciale", "bacon", "jambon"] },
  // süt ve yumurta
  { ad: "yumurta", grup: "sut" },
  { ad: "süt", grup: "sut" },
  { ad: "yoğurt", grup: "sut" },
  { ad: "tereyağı", grup: "sut" },
  { ad: "krema", grup: "sut" },
  { ad: "beyaz peynir", grup: "sut", kelimeler: ["beyaz peynir", "lor", "tulum", "ezine", "feta"] },
  { ad: "kaşar", grup: "sut", kelimeler: ["kaşar", "mozzarella", "cheddar", "gravyer"] },
  { ad: "parmesan", grup: "sut", kelimeler: ["parmesan", "pecorino", "grana"] },
  { ad: "labne", grup: "sut", kelimeler: ["labne", "krem peynir"] },
  { ad: "mascarpone", grup: "sut" },
  // kiler
  { ad: "pirinç", grup: "kiler", haric: ["pirinç unu", "pirinç sirkesi"] },
  { ad: "bulgur", grup: "kiler" },
  { ad: "makarna", grup: "kiler", kelimeler: ["makarna", "spagetti", "penne", "fettuccine", "linguine", "tagliatelle", "erişte", "burgu"], haric: ["pirinç eriştesi"] },
  { ad: "mercimek", grup: "kiler" },
  { ad: "nohut", grup: "kiler" },
  { ad: "kuru fasulye", grup: "kiler", kelimeler: ["kuru fasulye", "barbunya"] },
  { ad: "ekmek", grup: "kiler", kelimeler: ["ekmek", "galeta"] },
  { ad: "yufka", grup: "kiler" },
  { ad: "nişasta", grup: "kiler", kelimeler: ["nişasta", "pirinç unu"] },
  { ad: "kabartma tozu", grup: "kiler" },
  { ad: "bisküvi", grup: "kiler", kelimeler: ["bisküvi", "kedi dili"] },
  { ad: "zeytin", grup: "kiler", haric: ["zeytin yağı"] },
  { ad: "et suyu", grup: "kiler", kelimeler: ["et suyu", "tavuk suyu", "sebze suyu", "bulyon"] },
  { ad: "kuru maya", grup: "kiler", kelimeler: ["kuru maya", "yaş maya", "maya"] },
  { ad: "irmik", grup: "kiler" },
  { ad: "soya sosu", grup: "kiler" },
  { ad: "tahin", grup: "kiler" },
  { ad: "nar ekşisi", grup: "kiler" },
  { ad: "susam", grup: "kiler", haric: ["susam yağı"] },
  { ad: "çörek otu", grup: "kiler" },
  { ad: "asma yaprağı", grup: "kiler" },
  { ad: "demirhindi", grup: "kiler" },
  { ad: "köri", grup: "kiler", kelimeler: ["köri", "garam masala"] },
  { ad: "zerdeçal", grup: "kiler" },
  { ad: "karanfil", grup: "kiler" },
  { ad: "şarap", grup: "kiler", haric: ["şarap sirkesi"] },
  // meyve ve yeşillik
  { ad: "limon", grup: "yesil", haric: ["limon kabuğu"] },
  { ad: "maydanoz", grup: "yesil" },
  { ad: "dereotu", grup: "yesil" },
  { ad: "taze nane", grup: "yesil" },
  { ad: "roka", grup: "yesil" },
  { ad: "fesleğen", grup: "yesil" },
  { ad: "biberiye", grup: "yesil" },
  { ad: "elma", grup: "yesil", haric: ["elma sirkesi"] },
  { ad: "ayva", grup: "yesil" },
  { ad: "muz", grup: "yesil" },
  { ad: "çilek", grup: "yesil" },
  { ad: "portakal", grup: "yesil" },
  // tatlı ve fırın
  { ad: "pudra şekeri", grup: "tatli" },
  { ad: "bal", grup: "tatli", haric: ["bal kabağı"] },
  { ad: "kakao", grup: "tatli" },
  { ad: "çikolata", grup: "tatli" },
  { ad: "vanilin", grup: "tatli", kelimeler: ["vanilin", "vanilya"] },
  { ad: "tarçın", grup: "tatli" },
  { ad: "ceviz", grup: "tatli" },
  { ad: "fındık", grup: "tatli" },
  { ad: "kahve", grup: "tatli", kelimeler: ["kahve", "espresso"] },
  { ad: "dolmalık fıstık", grup: "tatli", kelimeler: ["dolmalık fıstık", "çam fıstığı"] },
  { ad: "yer fıstığı", grup: "tatli" },
  { ad: "kuş üzümü", grup: "tatli", kelimeler: ["kuş üzümü", "kuru üzüm"] },
  { ad: "dondurma", grup: "tatli" },
  // temel: "Temel malzemeler var" açıkken elde sayılır
  { ad: "su", grup: "temel", temel: true, haric: ["et suyu", "tavuk suyu", "sebze suyu", "balık suyu", "limon suyu", "domates suyu"] },
  { ad: "tuz", grup: "temel", temel: true },
  { ad: "karabiber", grup: "temel", temel: true },
  { ad: "pul biber", grup: "temel", temel: true, kelimeler: ["pul biber", "isot", "toz biber", "kırmızı biber"] },
  { ad: "kimyon", grup: "temel", temel: true },
  { ad: "kekik", grup: "temel", temel: true },
  { ad: "nane", grup: "temel", temel: true, haric: ["taze nane"] },
  { ad: "sıvı yağ", grup: "temel", temel: true, kelimeler: ["sıvı yağ", "yağ", "ayçiçek", "kanola"], haric: ["zeytin yağı"] },
  { ad: "zeytinyağı", grup: "temel", temel: true, kelimeler: ["zeytinyağı", "zeytin yağı"] },
  { ad: "toz şeker", grup: "temel", temel: true, kelimeler: ["toz şeker", "şeker"], haric: ["pudra şekeri"] },
  { ad: "un", grup: "temel", temel: true, kelimeler: ["un", "buğday unu"], haric: ["pirinç unu", "mısır unu"] },
  { ad: "salça", grup: "temel", temel: true },
  { ad: "sirke", grup: "temel", temel: true },
];

/** "Temel malzemeler var" anahtarının kapsadığı kalemler (ekranda anlatmak için). */
export const TEMEL_ADLAR = TANIMLAR.filter((k) => k.temel).map((k) => k.ad);

// Türkçe ekler: "domatesi", "biberler", "salçası" kalemin kendisi sayılır.
const EK = "(?:lar|ler|lari|leri|i|u|si|su|in|un|nin|nun)?";
const kacis = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const kelimeDeseni = (liste: string[]) => new RegExp(`(?:^| )(?:${liste.map((k) => kacis(sadelestir(k))).join("|")})${EK}(?= |$)`, "g");

type Kalem = {
  ad: string;
  anahtar: string;
  grup: Grup;
  temel: boolean;
  desen: RegExp;
  haric: RegExp | null;
  /** Kelimelerin sade biçimi ve ekranda yazılışı (aynı sırada). */
  kelimeler: string[];
  yazilis: string[];
  cesitler: { anahtar: string; grup: Grup; temel: boolean; baska: boolean; desen: RegExp }[];
};

const KALEMLER: Kalem[] = TANIMLAR.map((t) => {
  const yazilis = t.kelimeler ?? [t.ad];
  const kelimeler = yazilis.map(sadelestir);
  const cesitler = (CESITLER[t.ad] ?? []).map((c) => {
    const temel = !!t.temel && TEMEL_CESITLER.has(c[0]);
    const baska = t.temel ? !temel : BASKA_URUN.has(c[0]) || BASKA_URUN.has(`${t.ad}:${c[0]}`);
    return { anahtar: `${sadelestir(t.ad)}:${sadelestir(c[0])}`, grup: CESIT_REYONU[c[0]] ?? t.grup, temel, baska, desen: kelimeDeseni(c) };
  });
  return { ad: t.ad, anahtar: sadelestir(t.ad), grup: t.grup, temel: !!t.temel, desen: kelimeDeseni(yazilis), haric: t.haric ? kelimeDeseni(t.haric) : null, kelimeler, yazilis, cesitler };
});
const SOZLUKSUZ_DESEN = kelimeDeseni(SOZLUKSUZ);
const KALEM_AD = new Map(KALEMLER.map((k) => [k.anahtar, k]));
const tekKelime = (k: string) => new RegExp(`^${kacis(k)}${EK}$`);

/** Hızlı ekleme düğmeleri: temel kalemler hariç, gruplara göre. */
export const GRUPLAR: { grup: Grup; ad: string; kalemler: string[] }[] = (Object.keys(GRUP_ADLARI) as Grup[])
  .filter((g) => g !== "temel")
  .map((g) => ({ grup: g, ad: GRUP_ADLARI[g], kalemler: KALEMLER.filter((k) => k.grup === g).map((k) => k.ad) }));

/** Yazıda geçen sözlük kalemleri (sade biçimde). */
function kalemleriBul(sade: string): Kalem[] {
  return KALEMLER.filter((k) => {
    const metin = k.haric ? sade.replace(k.haric, " ") : sade;
    k.desen.lastIndex = 0;
    return k.desen.test(metin);
  });
}

/** Yazının anlattığı çeşit ("tavuk göğsü" → tavuğun göğsü), yoksa undefined. */
const cesidi = (k: Kalem, sade: string) => k.cesitler.find((c) => sade.search(c.desen) >= 0);

/** Yazının anlattığı ürün: çeşit başka bir ürünse (balık sosu) çeşidin, değilse kalemin anahtarı. */
function urunu(k: Kalem, sade: string): { anahtar: string; temel: boolean; baska: boolean } {
  const c = cesidi(k, sade);
  return c?.baska ? c : { anahtar: k.anahtar, temel: (c ?? k).temel, baska: false };
}

/** Bir malzemenin alışveriş listesindeki satırı. */
export type AlisverisUrunu = {
  /** Aynı anahtarla gelen malzemeler tek satırda toplanır. */
  anahtar: string;
  grup: Grup | null;
  temel: boolean;
  /** Sözlükteki genel ad: farklı yazılışlar ("olgun domates", "domates") birleşince görünür. Çeşitte null, ilk yazılış kalır. */
  genelAd: string | null;
  /** Birkaç ürünlü yazının ("tuz, karabiber, maydanoz") bir ürünü: genel adıyla görünür. */
  parca: boolean;
};

/** Bir seçeneğin alışveriş satırları. sade: seçeneğin sade yazısı, ham: tarifteki yazısı (virgülü ve "ve"si durur). */
function secenekUrunleri(sade: string, ham: string): AlisverisUrunu[] {
  const kalemler = kalemleriBul(sade);
  const [k] = kalemler;
  if (!k) return [{ anahtar: sade, grup: null, temel: false, genelAd: null, parca: false }];
  if (COK_URUN.test(ham)) {
    if (sade.search(SOZLUKSUZ_DESEN) >= 0) return [{ anahtar: sade, grup: k.grup, temel: false, genelAd: null, parca: false }];
    if (kalemler.length > 1) return kalemler.map((x) => ({ anahtar: x.anahtar, grup: x.grup, temel: x.temel, genelAd: x.ad, parca: true }));
  }
  const cesit = cesidi(k, sade);
  return [{ anahtar: (cesit ?? k).anahtar, grup: (cesit ?? k).grup, temel: (cesit ?? k).temel, genelAd: cesit ? null : k.ad, parca: false }];
}

/** Malzemenin alışveriş satırları (ilk seçeneğe göre). Çoğu malzeme tek satırdır; "roka ve kırmızı soğan" gibi bir
 *  yazı içindeki her ürün için bir satır verir. İçinde sözlükte olmayan baharat varsa yazı olduğu gibi tek satırdır. */
export function alisverisUrunleri(ad: string): AlisverisUrunu[] {
  const sade = sadelestir(ad);
  return sade ? secenekUrunleri(secenekler(sade)[0] ?? sade, ad.split(SECENEK_ARASI)[0]) : [];
}

/** Malzemenin seçeneklerinden biri bu satırlarla karşılanıyor mu ("tatlı patates ya da patates": patates alındıysa evet). */
export function satirlarKarsilar(ad: string, satirlar: ReadonlySet<string>): boolean {
  const ham = ad.split(SECENEK_ARASI);
  return satirlar.size > 0 && secenekler(sadelestir(ad)).some((s, i) => secenekUrunleri(s, ham[i] ?? "").every((u) => satirlar.has(u.anahtar)));
}

/** Markette ayrı ürün olan çeşitleri bulunan kalem mi (tavuk: göğüs, baget, but). */
export const cesitliMi = (ad: string): boolean => !!KALEM_AD.get(sadelestir(ad))?.cesitler.length;

/** Alışveriş satırının dolaptaki karşılığı: sözlük adları (çeşit kendi kalemine döner; sözlükte yoksa ya da başka bir
 *  ürünse boş). Satırın ekrandaki adı başka dilde olabilir, anahtar her dilde Türkçe sözlükten gelir. */
export function anahtarAdlari(anahtar: string): string[] {
  const k = KALEM_AD.get(anahtar.split(":")[0]);
  if (!k) return kalemleriBul(secenekler(anahtar)[0] ?? anahtar).map((x) => x.ad);
  return k.cesitler.some((c) => c.baska && c.anahtar === anahtar) ? [] : [k.ad];
}

/** Dolapta olan sözlük kalemlerinin anahtarları. */
export const eldekiler = (elde: string[]): Set<string> => new Set(elde.map(sadelestir).filter(Boolean).flatMap((s) => eldeKalemleri(s).map((k) => urunu(k, s).anahtar)));

/** Kullanıcının yazdığı malzemenin kaydedilecek adı. Yazı tek bir sözlük kelimesiyse (ekiyle) o kelimenin düzgün
 *  yazılışı ("Domatesler" → "domates", "somon" → "somon"); değilse yazdığı, küçük harfle ve kısaltılmış. */
export function malzemeAdi(yazi: string): string {
  const sade = sadelestir(yazi);
  if (!sade) return "";
  // Önce işaretleriyle aynı yazılış: Vietnamcada "bơ" tereyağı, "bò" dana etidir; işaretsiz ikisi de "bo".
  const tam = tamYazi(yazi);
  const dilde = dilAra.find((x) => x.tam === tam) ?? dilAra.find((x) => x.sade === sade);
  if (dilde) return dilde.tr;
  for (const k of KALEMLER) {
    const i = k.kelimeler.findIndex((w) => tekKelime(w).test(sade));
    if (i >= 0) return k.yazilis[i];
  }
  return serbestAd(yazi);
}

/** Sözlüğe bakmadan kaydedilecek ad: yazıldığı gibi, küçük harfle, en çok 40 harf (sunucu da o kadar okur). Uzunsa
 *  sözcüğün ortasından değil sonundan kesilir: kesik sözcük tarifte bulunmaz. */
export function serbestAd(yazi: string): string {
  const s = yazi.replace(/\s+/g, " ").trim().toLocaleLowerCase(yerel());
  return s.length > 40 ? s.slice(0, 41).replace(/\s\S*$/, "").slice(0, 40) : s;
}

/** Yazarken öneriler: sorguyla başlayan sözlük adları ve kelimeleri (eklenmiş olanlar hariç). */
export function malzemeOner(sorgu: string, elde: string[], n = 6): string[] {
  const q = sadelestir(sorgu);
  if (!q) return [];
  const var_ = new Set(elde.map(sadelestir));
  if (dilAra.length) {
    // Türkçe dışında: seçili dilin adları ve eş anlamlıları; dönen değer Türkçe sözlük adı (ekranda malzemeGoster).
    const p = new Map<string, number>();
    for (const x of dilAra) {
      if (var_.has(sadelestir(x.tr))) continue;
      const puan = x.sade.startsWith(q) ? 2 : x.sade.includes(" " + q) ? 1 : 0;
      if (puan > (p.get(x.tr) ?? 0)) p.set(x.tr, puan);
    }
    return [...p].sort((a, b) => b[1] - a[1] || malzemeGoster(a[0]).localeCompare(malzemeGoster(b[0]), yerel())).slice(0, n).map((x) => x[0]);
  }
  const puanli = new Map<string, number>();
  for (const k of KALEMLER) {
    k.kelimeler.forEach((w, i) => {
      const ad = k.yazilis[i];
      if (var_.has(w) || puanli.has(ad)) return;
      const p = (w.startsWith(q) ? 2 : w.includes(" " + q) ? 1 : 0) + (w === k.anahtar ? 0.5 : 0);
      if (p >= 1) puanli.set(ad, p);
    });
  }
  return [...puanli].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr")).slice(0, n).map((x) => x[0]);
}

/** Elde olan bir yazının karşılığı sözlük kalemleri (yoksa boş: serbest yazı olarak karşılaştırılır). */
function eldeKalemleri(sade: string): Kalem[] {
  const tam = KALEM_AD.get(sade);
  return tam ? [tam] : kalemleriBul(sade);
}

// "domates ya da biber salçası" = "domates salçası ya da biber salçası": baş ad öndeki tek kelimelere de eklenir.
const BAS_AD = new Set(["salcasi", "yagi", "unu", "peyniri", "sekeri", "suyu", "sirkesi"]);
const SECENEK_ARASI = /\s+(?:ya da|veya)\s+/i;
function secenekler(sade: string): string[] {
  const s = sade.split(/ (?:ya da|veya) /).map((x) => x.trim()).filter(Boolean);
  if (s.length > 1) {
    const son = s[s.length - 1].split(" ");
    const bas = son[son.length - 1];
    if (son.length >= 2 && BAS_AD.has(bas) && s.slice(0, -1).every((x) => !x.includes(" "))) {
      return [...s.slice(0, -1).map((x) => `${x} ${bas}`), s[s.length - 1]];
    }
  }
  return s;
}

/** İlk seçeneğin markette aranacak tam adı: "domates ya da biber salçası" → "domates salçası". `eksik`: baş ad
 *  sonradan eklendi, yani yazıdaki ilk seçenek tek başına başka bir ürünü anlatıyor ("domates"). */
export function ilkSecenek(ad: string): { ad: string; eksik: boolean } {
  const s = ad.split(SECENEK_ARASI).map((x) => x.trim());
  const son = s[s.length - 1].split(/\s+/);
  const bas = son[son.length - 1];
  const eksik = s.length > 1 && son.length >= 2 && BAS_AD.has(sadelestir(bas)) && s.slice(0, -1).every((x) => !/\s/.test(x));
  return { ad: eksik ? `${s[0]} ${bas}` : s[0], eksik };
}

export type Eslesme = {
  tarif: Tarif;
  /** Eksik ana malzemeler (tarifteki yazısıyla). */
  eksik: string[];
  /** Eksik süs ve tat malzemeleri (porsiyonla ölçeklenmeyenler: limon dilimi, maydanoz, kakao). */
  yanEksik: string[];
  /** Dolaptan bu tarifte kullanılanlar (temel malzemeler hariç). */
  kullanilan: string[];
  /** 0-1: ağırlıklı tamamlık. */
  oran: number;
};

// Bir yazıda birkaç ürün: "roka ve kırmızı soğan", "tuz, karabiber".
const COK_URUN = /,|\sve\s/i;

/** Dolaba yazılan ad ("scallion") yazıda geçiyor mu ("fresh scallions"): sözcükler sırayla aynı, sonda iki harfe kadar
 *  ek olabilir (çoğul). */
const ayniSozcuk = (a: string, b: string) => a === b || (Math.min(a.length, b.length) > 3 && Math.abs(a.length - b.length) < 3 && (a.startsWith(b) || b.startsWith(a)));
function yazidaGecer(yazi: string[], aranan: string): boolean {
  const kelimeler = aranan.split(" ");
  return yazi.some((_, i) => kelimeler.every((w, j) => i + j < yazi.length && ayniSozcuk(yazi[i + j], w)));
}

/** Bir tarifin dolapla eşleşmesi. elde: malzemeAdi ile kaydedilmiş adlar. alinan: alışveriş listesinden girenlerin
 *  satırları (sade ad → satır anahtarları). */
export function tarifEslestir(p: Tarif, elde: string[], temel: boolean, alinan: Record<string, string[]> = {}): Eslesme {
  const eldeKalem = new Set<string>();
  const serbest: string[] = [];
  for (const s of elde.map(sadelestir).filter(Boolean)) {
    // Listeden kendi adıyla giren malzeme (balık sosu, taze kişniş) o adla her dilde ve her tarifte tanınır.
    alinan[s]?.forEach((x) => eldeKalem.add(x));
    const k = eldeKalemleri(s);
    k.forEach((x) => eldeKalem.add(urunu(x, s).anahtar));
    // Başka dilde yazılan ad Türkçe bir sözcüğe benzeyebilir (Malaycada "garam kasar" iri tuzdur, kaşar değil): sözlük
    // adı değilse tarifte kendi yazısıyla da aranır.
    if (!KALEM_AD.has(s)) serbest.push(s);
  }
  const kullanilan = new Set<string>();
  const eksik: string[] = [];
  const yanEksik: string[] = [];
  let toplam = 0;
  let tamam = 0;

  for (const ham of p.malzemeler as (Malzeme | string)[]) {
    const m = malzemeOku(ham);
    const yan = m.olcekleme === false;
    const agirlik = yan ? 0.35 : 1;
    toplam += agirlik;
    let karsilandi = false;
    // Dolaba başka dilde yazılan ad ("fish sauce", "scallions") tarifin o dildeki yazısında aranır.
    const dilAdi = m.ad_tr ? sadelestir(m.ad).split(" ") : [];
    const dildeVar = serbest.some((s) => yazidaGecer(dilAdi, s));
    const hamlar = (m.ad_tr ?? m.ad).split(SECENEK_ARASI);
    for (const [i, secenek] of secenekler(sadelestir(m.ad_tr ?? m.ad)).entries()) {
      const kalemler = kalemleriBul(secenek).map((k) => ({ k, u: urunu(k, secenek) }));
      const sozlukten = kalemler.length > 0 && kalemler.every(({ u }) => eldeKalem.has(u.anahtar) || (temel && u.temel) || (u.baska && dildeVar));
      // Birkaç ürünlü yazıda dolaptaki adın hangisi olduğu bilinmez.
      const adiyla = !sozlukten && dildeVar && !(kalemler.length && COK_URUN.test(hamlar[i] ?? ""));
      const sozluksuz = !kalemler.length && (eldeKalem.has(secenek) || serbest.some((s) => (" " + secenek + " ").includes(" " + s + " ") || (" " + s + " ").includes(" " + secenek + " ")));
      if (sozlukten || adiyla || sozluksuz) {
        karsilandi = true;
        if (sozlukten)
          for (const { k, u } of kalemler) {
            if (u.baska) kullanilan.add(m.ad);
            else if (eldeKalem.has(u.anahtar) && !k.temel) kullanilan.add(k.ad);
          }
        else kullanilan.add(m.ad);
        break;
      }
    }
    if (karsilandi) tamam += agirlik;
    else (yan ? yanEksik : eksik).push(m.ad);
  }
  return { tarif: p, eksik, yanEksik, kullanilan: [...kullanilan], oran: toplam ? tamam / toplam : 0 };
}

/** Dolaptaki malzemelerle yapılabilecek tarifler: en az bir malzemen kullanılıyor ve en çok `enCokEksik` ana
 *  malzeme eksik. Sıra: az eksik, çok kullanılan, yüksek oran. */
export function eslestir(tarifler: Tarif[], elde: string[], temel: boolean, alinan: Record<string, string[]> = {}, enCokEksik = 3): Eslesme[] {
  if (!elde.length) return [];
  return tarifler
    .filter((p) => p.id !== SERBEST && p.malzemeler.length > 0 && !teknikDersMi(p))
    .map((p) => tarifEslestir(p, elde, temel, alinan))
    .filter((e) => e.kullanilan.length > 0 && e.eksik.length <= enCokEksik)
    .sort((a, b) => a.eksik.length - b.eksik.length || b.kullanilan.length - a.kullanilan.length || b.oran - a.oran);
}

// ---------- diğer diller ----------
/** Seçili dilin dolap sözlüğü (web/diller/<dil>/malzemeler.json): Türkçe sözlük adı → dildeki adı ve eş anlamlıları.
 *  Dolapta adlar Türkçe saklanır (tarif eşleştirmesi ve şef isteği Türkçe sözlükle çalışır); ekranda çevrilir. */
export type DilSozlugu = Record<string, { ad: string; es?: string[] }>;
let dilAd = new Map<string, string>();
let dilAra: { tr: string; sade: string; tam: string }[] = [];
const tamYazi = (s: string) => s.replace(/\s+/g, " ").trim().toLocaleLowerCase(yerel()).normalize("NFC");

export function malzemeSozluguKur(s: DilSozlugu | null): void {
  dilAd = new Map();
  dilAra = [];
  if (!s) return;
  for (const [tr, v] of Object.entries(s)) {
    if (!v || typeof v.ad !== "string" || !v.ad) continue;
    dilAd.set(tr, v.ad);
    for (const w of [v.ad, ...(Array.isArray(v.es) ? v.es : [])]) {
      const sd = typeof w === "string" ? sadelestir(w) : "";
      if (sd) dilAra.push({ tr, sade: sd, tam: tamYazi(w) });
    }
  }
}

/** Dolaptaki adın ekrandaki yazısı (sözlükte çevirisi yoksa olduğu gibi). */
export const malzemeGoster = (ad: string): string => dilAd.get(ad) ?? ad;
