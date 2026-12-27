// Çeviri ekranla tutarlı kalsın: sayının yeri kaybolmasın (Vietnamcada "{0} kalem" yalnız "{" kalmıştı), yönlendirmede
// geçen ad ekrandaki düğmenin adıyla aynı olsun, şefin süresi mutfak zamanlayıcısı gibi okunmasın, plan adı mağazadaki
// adla aynı olsun, bir dilde sen ve siz karışmasın.
import { expect, it } from "vitest";
import { alisverisUrunleri, anahtarAdlari, malzemeAdi, malzemeSozluguKur, tarifEslestir, type DilSozlugu } from "../src/icerik/malzemeler";
import { aramaAdi } from "../src/icerik/market";
import { malzemeOku, type Tarif } from "../src/icerik/tipler";

type Ceviri = string | Record<string, string>;

const sozlukler = Object.entries(
  import.meta.glob<Record<string, Ceviri>>("../src/diller/*.json", { eager: true, import: "default" }),
)
  .map(([yol, s]) => ({ dil: yol.match(/diller\/([a-zA-Z-]+)\.json/)![1], s }))
  .filter((x) => x.dil !== "kaynak");

const bul = (s: Record<string, Ceviri>, bas: string) => {
  const v = s[bas] ?? s[Object.keys(s).find((k) => k.startsWith(bas)) ?? ""];
  return (typeof v === "string" ? v : Object.values(v ?? {}).join(" ")).toLowerCase();
};

const yazilar = (x: unknown): string[] =>
  typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(yazilar) : [];

const CIKTIN = "Uygulamadan çıktığın için şefi beklemeye aldım";
const BASLAR = "Süren şef bağlanınca işlemeye başlar";

it("çeviride sayının yeri kaybolmuyor", () => {
  const yerler = (x: string) => [...new Set(x.match(/\{\d\}/g) ?? [])].sort().join(" ");
  const eksik: string[] = [];
  for (const { dil, s } of sozlukler) {
    const kural = new Intl.PluralRules(dil);
    const adet: Record<string, number> = {};
    for (let i = 0; i <= 200; i++) adet[kural.select(i)] = (adet[kural.select(i)] ?? 0) + 1;
    for (const [k, v] of Object.entries(s))
      for (const [bicim, x] of typeof v === "string" ? [["", v]] : Object.entries(v)) {
        // Tek bir sayıya karşılık gelen biçim onu sözcükle yazabilir ("une minute"); ötekiler sayıyı göstermek zorunda.
        if (bicim && (adet[bicim] ?? 0) <= 1) continue;
        if (yerler(x) !== yerler(k)) eksik.push(`${dil}: ${k} → ${x}`);
      }
  }
  expect(eksik).toEqual([]);
});

it("yönlendirmede geçen ad düğmenin adıyla aynı", () => {
  const ciftler = [
    ["Devam et", "Bir süredir sessizdin, şefi beklemeye aldım"],
    ["Devam et", CIKTIN],
    ["Devam et", "Süren işlemiyor. Devam et"],
    ["Satın alımları geri yükle", "Ödemen alındı, abonelik birkaç dakika içinde görünür"],
    ["Favorilere ekle", 'Beğendiğin bir tarifte "Favorilere ekle"ye dokun'],
  ];
  const farkli: string[] = [];
  for (const { dil, s } of sozlukler)
    for (const [dugme, metin] of ciftler)
      if (!bul(s, metin).includes(bul(s, dugme))) farkli.push(`${dil}: ${bul(s, dugme)} → ${bul(s, metin)}`);
  expect(farkli).toEqual([]);
});

it("şefin süresi mutfak zamanlayıcısı gibi okunmuyor", () => {
  const karisan: string[] = [];
  for (const { dil, s } of sozlukler)
    for (const metin of [CIKTIN, BASLAR])
      if (bul(s, metin).includes(bul(s, "zamanlayıcı"))) karisan.push(`${dil}: ${bul(s, metin)}`);
  expect(karisan).toEqual([]);
});

it("plan adları mağazadaki adlarla aynı", () => {
  // Mağazada abonelikler Türkçe dışında her dilde "Chef" ve "Head Chef".
  const farkli: string[] = [];
  for (const { dil, s } of sozlukler) {
    if (s["Şef"] !== "Chef" || s["Baş Şef"] !== "Head Chef") farkli.push(`${dil}: ${s["Şef"]}, ${s["Baş Şef"]}`);
    for (const metin of ["Baş Şef planında", "Şef ve Baş Şef planlarında"])
      if (!/Head[ -]Chef/.test(String(s[metin]))) farkli.push(`${dil}: ${metin} → ${s[metin]}`);
  }
  expect(farkli).toEqual([]);
});

it("Bengalce, Tamilce, Telugu ve Marathi hep siz diyor", () => {
  // Çeviri bu dört dilde ekrandan ekrana sen ve siz arasında gidip geliyordu.
  const SEN: Record<string, string> = {
    bn: "তুমি|তুমিও|তোমার|তোমারই|তোমাকে|তোমাদের|তোমরা|করো|দাও|রাখো|দেখো|বলো|যাও",
    ta: "நீ|உன்|உனக்கு|உன்னை|உன்னிடம்|உன்னுடைய",
    te: "నువ్వు|నీవు|నీ|నీకు|నిన్ను|నీతో|నీలో",
    mr: "तू|तुला|तुझा|तुझी|तुझे|तुझ्या|तुझं",
  };
  // Rıza ve gizlilik metinleri onaylandığı gibi durur.
  const ONAYLI = /açık rıza|yurt dışı|<b>kaydetmez<\/b>|birkaç saniyede bir kare/;
  const tarifler = import.meta.glob("../../web/diller/{bn,ta,te,mr}/tarifler.json", { eager: true, import: "default" });
  const kalan: string[] = [];
  for (const [dil, sozcukler] of Object.entries(SEN)) {
    const sen = new RegExp(`(^|[^\\p{L}\\p{M}])(${sozcukler})(?![\\p{L}\\p{M}])`, "u");
    const s = sozlukler.find((x) => x.dil === dil)!.s;
    for (const [k, v] of Object.entries(s)) if (!ONAYLI.test(k)) for (const x of yazilar(v)) if (sen.test(x)) kalan.push(`${dil}: ${x}`);
    for (const x of yazilar(tarifler[`../../web/diller/${dil}/tarifler.json`])) if (sen.test(x)) kalan.push(`${dil} tarif: ${x}`);
  }
  expect(kalan).toEqual([]);
});

it("Slav dillerinde tarifler uygulama gibi sen diyor, İbranice tarifler hep çoğul", () => {
  // Hitabı farklı çevrilen bir tarif bu fiillerden en az birini kullanır. İbranicede tekil emir yalnız erkeğe seslenir.
  const SIZ: Record<string, string> = {
    ru: "добавьте|нарежьте|перемешайте|обжарьте|обжаривайте|выложите|подавайте|посыпьте|разогрейте|варите|накройте|оставьте|снимите|влейте|смешайте|покажите",
    uk: "додайте|додавайте|наріжте|перемішайте|обсмажте|обсмажуйте|викладіть|подавайте|посипте|розігрійте|варіть|накрийте|залиште|зніміть|влийте|змішайте|покажіть|використовуйте",
    cs: "přidejte|nakrájejte|promíchejte|nechte|pečte|podávejte|posypte|rozpalte|přikryjte|smíchejte|ukažte|vložte",
    sk: "pridajte|nakrájajte|premiešajte|nechajte|pečte|podávajte|posypte|rozpáľte|prikryte|zmiešajte|ukážte|vložte|oprite",
    bg: "добавете|нарежете|разбъркайте|запържете|оставете|варете|сервирайте|поръсете|загрейте|похлупете|покажете|сложете",
    hr: "dodajte|narežite|promiješajte|ostavite|pecite|poslužite|pospite|zagrijte|poklopite|pokažite|stavite|ispecite",
    sl: "dodajte|narežite|premešajte|pustite|pecite|postrezite|potresite|segrejte|pokrijte|pokažite|uporabite|popecite",
    pl: "dodajcie|pokrójcie|wymieszajcie|smażcie|pieczcie|podawajcie|odstawcie",
    he: "ערבב|הנמך|חמם|העבר|הנח|טגן|כסה|הראה|המתן|הסר",
  };
  const tarifler = import.meta.glob("../../web/diller/{ru,uk,cs,sk,bg,hr,sl,pl,he}/tarifler.json", { eager: true, import: "default" });
  const kalan: string[] = [];
  for (const [dil, fiiller] of Object.entries(SIZ)) {
    const siz = new RegExp(`(?<!\\p{L})(?:${fiiller})(?!\\p{L})`, "iu");
    for (const x of yazilar(tarifler[`../../web/diller/${dil}/tarifler.json`])) if (siz.test(x)) kalan.push(`${dil} tarif: ${x}`);
    if (dil === "he") continue;
    const s = sozlukler.find((q) => q.dil === dil)!.s;
    for (const v of Object.values(s)) for (const x of yazilar(v)) if (siz.test(x)) kalan.push(`${dil}: ${x}`);
  }
  expect(kalan).toEqual([]);
});

it("tariflerdeki şef uygulamadaki şefle aynı sözcük", () => {
  // Aynı sözcüğün ikinci yazılışı: uygulama Teluguca "షెఫ్", Hintçe noktalı "शेफ़", Almanca "Chef" der.
  const IKINCI: Record<string, RegExp> = { te: /చెఫ్/, hi: /शेफ(?!\u093c)/, de: /Chefkoch/ };
  const metinler = import.meta.glob("../../web/diller/{te,hi,de}/tarifler.json", { eager: true, query: "?raw", import: "default" });
  for (const [dil, ikinci] of Object.entries(IKINCI)) {
    expect(metinler[`../../web/diller/${dil}/tarifler.json`], dil).not.toMatch(ikinci);
    expect(JSON.stringify(sozlukler.find((x) => x.dil === dil)!.s), dil).not.toMatch(ikinci);
  }
});

// ---------- dolap sözlüğü ----------
const dolaplar = Object.entries(
  import.meta.glob<DilSozlugu>("../../web/diller/*/malzemeler.json", { eager: true, import: "default" }),
)
  .map(([yol, s]) => ({ dil: yol.match(/diller\/([a-zA-Z-]+)\/malzemeler/)![1], s }))
  .filter((x) => x.dil !== "kaynak");
const kataloglar = Object.fromEntries(
  Object.entries(import.meta.glob<{ tarifler: Tarif[] }>("../../web/diller/*/tarifler.json", { eager: true, import: "default" })).map(([yol, k]) => [yol.match(/diller\/([a-zA-Z-]+)\/tarifler/)![1], k.tarifler]),
);

it("dolapta bir sözcük iki ayrı malzemeyi göstermiyor", () => {
  // Taze ve kuru nane, taze ve pul biber, pastırma ve füme et birçok dilde aynı sözcükle söylenir.
  const ayniSayilan = [["taze nane", "nane"], ["biber", "pul biber"], ["pastırma", "füme et"]];
  const karisan: string[] = [];
  for (const { dil, s } of dolaplar) {
    const yer = new Map<string, string>();
    for (const [kalem, v] of Object.entries(s))
      for (const w of [v.ad, ...(v.es ?? [])].map((x) => x.toLowerCase().normalize("NFC"))) {
        const onceki = yer.get(w);
        if (onceki && onceki !== kalem && !ayniSayilan.some((c) => c.includes(onceki) && c.includes(kalem))) karisan.push(`${dil}: ${w} = ${onceki} / ${kalem}`);
        if (!onceki) yer.set(w, kalem);
      }
  }
  expect(karisan).toEqual([]);
});

it("dolaba yazılan başka ürün benzer genel ada dönmez (biber salçası domates salçası olmaz)", () => {
  const donen: string[] = [];
  for (const { dil, s } of dolaplar) {
    malzemeSozluguKur(s);
    for (const ham of kataloglar[dil].flatMap((p) => p.malzemeler)) {
      const m = malzemeOku(ham);
      const anahtar = alisverisUrunleri(m.ad_tr ?? m.ad)[0]?.anahtar ?? "";
      if (!anahtar.includes(":") || anahtarAdlari(anahtar).length) continue;
      const ad = malzemeAdi(aramaAdi(m.ad));
      if (s[ad]) donen.push(`${dil}: ${m.ad} → ${ad}`);
    }
  }
  malzemeSozluguKur(null);
  expect(donen).toEqual([]);
});

it("dolaba tarifteki adıyla yazılan malzemeyi tarif tanıyor (her dilde)", () => {
  const taninmayan: string[] = [];
  for (const { dil, s } of dolaplar) {
    malzemeSozluguKur(s);
    for (const p of kataloglar[dil])
      for (const m of p.malzemeler.map(malzemeOku)) {
        // Birkaç ürünlü ("roka ve kırmızı soğan") ve seçenekli yazıda tek ad bütün satırı karşılamayabilir.
        if (/,|\s(?:ve|ya da)\s/.test(m.ad_tr ?? m.ad)) continue;
        const e = tarifEslestir({ ...p, malzemeler: [m] }, [malzemeAdi(aramaAdi(m.ad))], false);
        if (e.eksik.length || e.yanEksik.length) taninmayan.push(`${dil}: ${m.ad}`);
      }
  }
  malzemeSozluguKur(null);
  expect(taninmayan).toEqual([]);
});

it("yazılan adın tekili ve çoğulu aynı malzeme, benzer başka ürün değil", () => {
  const ingilizce = kataloglar.en;
  malzemeSozluguKur(dolaplar.find((x) => x.dil === "en")!.s);
  const eksikMi = (id: string, tr: string, yazilan: string) => {
    const p = ingilizce.find((x) => x.id === id)!;
    const e = tarifEslestir({ ...p, malzemeler: p.malzemeler.filter((m) => malzemeOku(m).ad_tr === tr) }, [malzemeAdi(yazilan)], false);
    return e.eksik.length + e.yanEksik.length > 0;
  };
  expect(eksikMi("tavuklu-pad-thai", "taze soğan", "Scallion")).toBe(false);
  expect(eksikMi("menemen", "sivri biber", "green pepper")).toBe(false);
  expect(eksikMi("tavuklu-pad-thai", "balık sosu ya da soya sosu", "fish")).toBe(true);
  expect(eksikMi("firinda-palamut", "roka ve kırmızı soğan", "arugula")).toBe(true);
  malzemeSozluguKur(null);
});

it("acısız sivri biber hiçbir dilde acı biber diye geçmiyor", () => {
  const ACI: Record<string, RegExp> = {
    ar: /(?<!غير )حار/, az: /acı/, bg: /(?<!не)лют/, cs: /(?<!ne)páliv|chilli/, da: /chili/, de: /peperoni|chili|scharf/, fi: /chili/, he: /(?<!לא )חריף/, hr: /ljut|čili/,
    hu: /erős|csíp|chili/, it: /peperoncin/, ja: /青唐辛子/, nb: /chili|fefferoni/, nl: /peper(?!oni)|chili/, pl: /ostr|chili/, pt: /pimenta/, ro: /iut|chili/, ru: /(?<!не)остр/,
    sv: /chili/, th: /พริกชี้ฟ้า|พริกขี้หนู/, uk: /(?<!не)гостр/, "zh-Hant": /辣椒/, zh: /辣椒/,
  };
  const aci: string[] = [];
  for (const [dil, desen] of Object.entries(ACI))
    for (const m of kataloglar[dil].flatMap((p) => p.malzemeler).map(malzemeOku))
      if (["sivri biber", "yeşil biber"].includes(m.ad_tr ?? "") && desen.test(m.ad.toLowerCase())) aci.push(`${dil}: ${m.ad}`);
  expect(aci).toEqual([]);
});

it("yazılan malzemede önce işaretleriyle aynı sözcük aranır", () => {
  malzemeSozluguKur(dolaplar.find((x) => x.dil === "vi")!.s);
  expect(malzemeAdi("Bơ")).toBe("tereyağı");
  expect(malzemeAdi("thịt bò")).toBe("dana eti");
  malzemeSozluguKur(null);
});
