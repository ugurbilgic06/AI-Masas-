import type { Enstruman, Katalog } from "./tipler";

type AltTur = { aile: string; id: string; ad: string; calgilar: string[] };

const dosyalar = import.meta.glob<AltTur[]>("../veri/altturler*.json", { eager: true, import: "default" });
// Telliler rafındaki ilk kartlar. Diğer türler dosyadaki sırada kalır.
const oncelik = [
  "gitarlar-ve-baslar", "uzun-sapli-lavtalar", "kisa-sapli-lavtalar", "kanunlar-ve-kutu-ziterler",
  "arplar", "banjolar-ve-deri-kapakli-lavtalar", "kucuk-gitarlar-ve-vihuelalar",
];
const sira = (tur: AltTur) => oncelik.indexOf(tur.id) + 1 || oncelik.length + 1;
const turler = (dosyalar["../veri/altturler.json"] ?? []).slice().sort((a, b) => sira(a) - sira(b));
const turDizini = new Map(turler.map((tur) => [tur.id, tur]));
const calgiTurleri = new Map<string, AltTur>();
for (const tur of turler) {
  for (const id of tur.calgilar) calgiTurleri.set(id, tur);
}

export const altTur = (id: string) => turDizini.get(id);
export function calgiTuru(e: Enstruman) {
  const tur = calgiTurleri.get(e.id);
  return tur?.aile === e.aile ? tur : undefined;
}

/** Yalnız güncel katalogda üyesi bulunan türler. Ailenin tamamı her zaman katalogdan gelir. */
export function aileTurleri(k: Katalog, aile: string) {
  const uyeler = new Map(k.enstrumanlar.filter((e) => e.aile === aile).map((e) => [e.id, e]));
  return turler.filter((tur) => tur.aile === aile)
    .map((tur) => ({ tur, liste: tur.calgilar.map((id) => uyeler.get(id)).filter((e) => !!e) }))
    .filter(({ liste }) => liste.length);
}

// Katalogda bölge çalgıya aittir. Bir ülkenin çalgıları farklı bölgelerde kayıtlı olabilir.
// Ülke kartını coğrafi bölgesine, yeni bir kodu ilk görüldüğü bölgeye yerleştir.
const bolgeKodlari: Record<string, string> = {
  anadolu: "TR AZ GE AM",
  arap: "EG MA DZ AE IQ JO LB SY SA",
  iran: "IR AF KG KZ MN TJ TM UZ",
  "guney-asya": "IN LK NP PK",
  cin: "CN TW",
  "japonya-kore": "JP KR",
  "guneydogu-asya": "BN ID LA MY PH SG TH VN",
  avrupa: "AD AL AT BA BG CH CY CZ DE EE ES FI FR GB GR HR HU IE IT LT LV ME MK NO PL PT RO RS RU SE SI SK UA",
  latin: "BR AR BO CO CU DO GT MX PE PR PY TT UY VE",
  afrika: "BF BJ CV ER ET GH GM GN ML MR NG SN TG UG ZW ZA",
  "kuzey-amerika": "US CA AU",
};

export function ulkeGruplari(k: Katalog) {
  const ulkeler = new Map<string, Enstruman[]>();
  const bolgeler = new Map<string, string>();
  for (const b of k.bolgeler) {
    for (const kod of bolgeKodlari[b.id]?.split(" ") ?? []) bolgeler.set(kod, b.id);
  }
  for (const e of k.enstrumanlar) {
    for (const kod of new Set(e.ulke)) {
      if (!kod) continue;
      if (!bolgeler.has(kod) && e.bolge) bolgeler.set(kod, e.bolge);
      if (!ulkeler.has(kod)) ulkeler.set(kod, []);
      ulkeler.get(kod)!.push(e);
    }
  }
  return Array.from(bolgeler, ([kod, bolge]) => ({ kod, bolge, liste: ulkeler.get(kod) ?? [] }))
    .filter(({ liste }) => liste.length);
}
