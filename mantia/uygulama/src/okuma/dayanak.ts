// Rehberin yorumunun bölümleri ve her birinin neye dayandığı. Sunucu dayanağı İngilizce, haritadaki ve sayılardaki adlarla
// yazar ("Moon, Pluto", "Life Path 7, Soul Urge 3", "HEART", "LINE 3"); ekran buradan çizimi vurgular ve kişinin dilinde
// etiket yazar.

import type { AciTuru } from "../gok/harita";
import type { Cisim } from "../gok/temel";

export type Kutu = [number, number, number, number];

/**
 * Rehberin anlattığı yorumun bir bölümü. Metni sunucudaki yazar model hazırlar, rehber sesli anlatır; ekranda başlığı ve
 * neye dayandığı görünür, metni deftere girer.
 */
export type YorumBolumu = {
  tip: "ilk" | "parca" | "son";
  metin: string;
  baslik?: string;
  /** El falı ve fincan: bulunan özelliğin ya da şeklin kısa anlamı. */
  anlam?: string;
  /** Dayandığı yer (İngilizce): el "HEART", harita "Moon, Pluto", sayılar "Life Path 7, Soul Urge 3", I Ching "LINE 3". */
  yer?: string;
  /** Tarot: anlatılan kartın kimliği ya da "hepsi". */
  kart?: string;
  /** Kişinin okuma sırasında sorduğu konu (asıl yorumun bölümü değilse). */
  konu?: string;
  /** El falı: fotoğraftaki el sol ise çizim de sol eli gösterir. */
  sol?: boolean;
  /** Fincan: şeklin, okumayla saklanan fotoğraftaki kutusu [sol, üst, sağ, alt], binde bir. */
  kutu?: Kutu;
};

/** Yazılı yorum için sıra: önce asıl yorum, arkasından okuma sırasında sorulan konular (soruldukları sırayla). */
export function konularaBol(bolumler: YorumBolumu[]): { konu: string | null; bolumler: YorumBolumu[] }[] {
  const gruplar = new Map<string | null, YorumBolumu[]>([[null, []]]);
  for (const b of bolumler) {
    const g = gruplar.get(b.konu ?? null);
    if (g) g.push(b);
    else gruplar.set(b.konu ?? null, [b]);
  }
  return [...gruplar].map(([konu, x]) => ({ konu, bolumler: x })).filter((g) => g.bolumler.length);
}

export type HaritaNoktasi = Cisim | "asc" | "mc";

const NOKTA: [RegExp, HaritaNoktasi][] = [
  [/\bsun\b/i, "sun"], [/\bmoon\b/i, "moon"], [/\bmercury\b/i, "mercury"], [/\bvenus\b/i, "venus"], [/\bmars\b/i, "mars"],
  [/\bjupiter\b/i, "jupiter"], [/\bsaturn\b/i, "saturn"], [/\buranus\b/i, "uranus"], [/\bneptune\b/i, "neptune"], [/\bpluto\b/i, "pluto"],
  [/\bnode\b/i, "node"], [/\b(?:ascendant|rising|asc)\b/i, "asc"], [/\b(?:midheaven|mc)\b/i, "mc"],
];

/** "Moon, Pluto" → ["moon", "pluto"]: metindeki sırayla, en çok dört. */
export function haritaNoktalari(yer: string | undefined): HaritaNoktasi[] {
  if (!yer) return [];
  return NOKTA.map(([ad, id]) => ({ id, i: yer.search(ad) }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i)
    .slice(0, 4)
    .map((x) => x.id);
}

const ACILAR: AciTuru[] = ["conjunction", "sextile", "square", "trine", "opposition"];

/** Portrenin dayanak kodu: "moon" bir nokta, "venus:trine:mc" bir açı. Tanınmayan kod atlanır. */
export function portreDayanagi(kod: string): { a: HaritaNoktasi; aci?: AciTuru; b?: HaritaNoktasi } | null {
  const [a, aci, b] = kod.split(":");
  const bul = (x: string | undefined) => (x ? (NOKTA.find(([, id]) => id === x)?.[1] ?? null) : null);
  const ilk = bul(a);
  if (!ilk) return null;
  if (!aci) return { a: ilk };
  const ikinci = bul(b);
  return ikinci && ACILAR.includes(aci as AciTuru) ? { a: ilk, aci: aci as AciTuru, b: ikinci } : null;
}

export type SayiAdi = "yasamYolu" | "dogumGunu" | "ifade" | "ruh" | "kisilik" | "yil" | "ay" | "gun";

const SAYI: [RegExp, SayiAdi][] = [
  [/life path/i, "yasamYolu"], [/birthday/i, "dogumGunu"], [/expression/i, "ifade"], [/soul urge/i, "ruh"], [/personality/i, "kisilik"],
  [/personal year/i, "yil"], [/personal month/i, "ay"], [/personal day/i, "gun"],
];

/** "Life Path 7, Soul Urge 3" → yasamYolu 7, ruh 3: metindeki sırayla. */
export function sayiDayanaklari(yer: string | undefined): { ad: SayiAdi; sayi: number | null }[] {
  if (!yer) return [];
  return SAYI.map(([ad, id]) => ({ ad: id, m: ad.exec(yer) }))
    .filter((x) => x.m)
    .sort((a, b) => a.m!.index - b.m!.index)
    .map(({ ad, m }) => {
      const n = /^\D{0,12}?(\d{1,2})\b/.exec(yer.slice(m!.index + m![0].length).split(",")[0]);
      return { ad, sayi: n ? +n[1] : null };
    });
}

export type ElBolgesi = "HEART" | "HEAD" | "LIFE" | "FATE" | "THUMB" | "FINGERS" | "MOUNT";

/** Avuçtaki yer: "HEART" ya da "HEART, HEAD" (ilk tanınan). */
export const elBolgesi = (yer: string | undefined): ElBolgesi | null => (yer?.match(/\b(HEART|HEAD|LIFE|FATE|THUMB|FINGERS|MOUNT)\b/)?.[1] as ElBolgesi | undefined) ?? null;

/** I Ching'de anlatılan yer: altıgramın bir çizgisi (1 en altta), dönüştüğü altıgram ya da altıgramın kendisi. */
export type AltigramYeri = number | "donusen" | "butun";

/** "LINE 3" → 3, "SECOND" → "donusen", "HEXAGRAM" → "butun". */
export function altigramYeri(yer: string | undefined): AltigramYeri | null {
  const m = /\bLINE\s*([1-6])\b|\b(SECOND)\b|\b(HEXAGRAM)\b/i.exec(yer ?? "");
  return m ? (m[1] ? +m[1] : m[2] ? "donusen" : "butun") : null;
}
