// Bir kişinin doğum bilgisinden bütün haritalar: Batı (tropikal), Vedik, Çin (BaZi, burç), Nine Star Ki,
// numeroloji, Maya, Tay rengi, Kelt ağacı. Ekranlar ve canlı rehber buradan okur. Saat bilinmiyorsa öğlen
// alınır; yükselen, evler ve saat sütunu yoktur, Ay o gün burç değiştiriyorsa belirsiz işaretlenir.

import type { Dogum } from "../cekirdek/depo";
import { bazi, cinBurcu, dokuzYildiz, gunesBoylami, type Bazi, type Sutun } from "./cin";
import { ayBurcuBelirsiz, haritaHesapla, type EvSistemi, type Harita } from "./harita";
import { adSayilari, dogumGunuSayisi, keltAgaci, tayGunu, tzolkin, yasamYolu, type KeltAgaci, type MayaGunu, type TayGunu } from "./sayi";
import { dereceDakika, GEZEGENLER, isaretBul, ISARETLER, type Isaret } from "./temel";
import { vedikOzet, type VedikOzet } from "./vedik";
import { tarihCoz, tzFarkiMs, utcdenYerel, yereldenUtc } from "./zaman";

export type KisiHaritasi = {
  an: Date;
  saatBilinmiyor: boolean;
  harita: Harita;
  ayBelirsiz: boolean;
  vedik: VedikOzet;
  bazi: Bazi;
  cin: { yil: number; sutun: Sutun };
  dokuzYildiz: { yil: number; ay: number };
  sayilar: { yasamYolu: number; dogumGunu: number; ad: { ifade: number; ruh: number; kisilik: number } | null };
  maya: { ton: number; isaret: MayaGunu };
  tay: TayGunu;
  kelt: KeltAgaci;
};

export type KisiAyari = { evSistemi?: EvSistemi; gunesSaati?: boolean };

export function kisiHesapla(d: Dogum, ayar: KisiAyari = {}, dogumAdi?: string): KisiHaritasi | null {
  const tarih = tarihCoz(d.tarih);
  if (!tarih) return null;
  const saatBilinmiyor = !d.saat;
  const an = yereldenUtc(d.tarih, d.saat ?? "12:00", d.yer.tz);
  const harita = haritaHesapla({ an, enlem: d.yer.enlem, boylam: d.yer.boylam, saatBilinmiyor, evSistemi: ayar.evSistemi ?? "placidus" });
  const ayBelirsiz = saatBilinmiyor && ayBurcuBelirsiz(yereldenUtc(d.tarih, "00:00", d.yer.tz), yereldenUtc(d.tarih, "23:59", d.yer.tz));
  const lam = gunesBoylami(an);
  const yerel = utcdenYerel(an, d.yer.tz);
  return {
    an,
    saatBilinmiyor,
    harita,
    ayBelirsiz,
    vedik: vedikOzet(an, { gunes: harita.cisimler.sun.boylam, ay: harita.cisimler.moon.boylam, asc: harita.asc }),
    bazi: bazi({ an, boylam: d.yer.boylam, tzDakika: Math.round(tzFarkiMs(d.yer.tz, an.getTime()) / 60000), saatBilinmiyor, gunesSaati: ayar.gunesSaati ?? true }),
    cin: cinBurcu(tarih.yil, tarih.ay, tarih.gun, lam),
    dokuzYildiz: dokuzYildiz(tarih.yil, tarih.ay, lam),
    sayilar: { yasamYolu: yasamYolu(tarih.yil, tarih.ay, tarih.gun), dogumGunu: dogumGunuSayisi(tarih.gun), ad: dogumAdi ? adSayilari(dogumAdi) : null },
    maya: tzolkin(tarih.yil, tarih.ay, tarih.gun),
    tay: tayGunu(yerel.haftaGunu, saatBilinmiyor ? null : yerel.saat),
    kelt: keltAgaci(tarih.ay, tarih.gun),
  };
}

/** Güneş, Ay ve yükselen burçları ("büyük üçlü"). */
export const buyukUclu = (k: KisiHaritasi): { gunes: Isaret; ay: Isaret; yukselen: Isaret | null } => ({
  gunes: k.harita.cisimler.sun.isaret,
  ay: k.harita.cisimler.moon.isaret,
  yukselen: k.harita.asc == null ? null : ISARETLER[Math.floor(k.harita.asc / 30) % 12],
});

const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const yer = (lon: number) => {
  const { derece } = dereceDakika(lon);
  return `${derece}° ${bas(ISARETLER[Math.floor(lon / 30) % 12])}`;
};

/** Rehbere ve yorum modeline giden kısa İngilizce özet (kimlik bilgisi yok; ad isteğe bağlı). */
export function haritaOzeti(k: KisiHaritasi, ad?: string): string {
  const h = k.harita;
  const s: string[] = [];
  if (ad) s.push(`Name: ${ad.slice(0, 40)}`);
  s.push(`Birth year ${k.an.getUTCFullYear()}${k.saatBilinmiyor ? ", birth time unknown (no ascendant or houses)" : ""}.`);
  const gezegen = (["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as const)
    .map((c) => `${bas(c)} ${yer(h.cisimler[c].boylam)}${h.cisimler[c].ev ? ` H${h.cisimler[c].ev}` : ""}${h.cisimler[c].geri ? " R" : ""}`)
    .join(", ");
  s.push(`Western: ${gezegen}; North Node ${yer(h.cisimler.node.boylam)}${h.asc != null ? `; Ascendant ${yer(h.asc)}; Midheaven ${yer(h.mc!)}` : ""}${k.ayBelirsiz ? "; Moon sign uncertain (changes sign that day)" : ""}.`);
  const acilar = h.acilar.filter((a) => a.orb <= 4).slice(0, 8).map((a) => `${bas(a.a)} ${a.tur} ${bas(a.b)}`).join(", ");
  if (acilar) s.push(`Key aspects: ${acilar}.`);
  s.push(`Vedic (Lahiri): Moon ${bas(k.vedik.ay.isaret)} in ${k.vedik.ay.naksatra.ad} nakshatra${k.vedik.lagna ? `, Lagna ${bas(k.vedik.lagna.isaret)}` : ""}${k.vedik.dasa ? `, ${bas(k.vedik.dasa.efendi)} mahadasha` : ""}.`);
  const b = k.bazi;
  s.push(`Chinese: ${bas(k.cin.sutun.element)} ${bas(k.cin.sutun.hayvan)} year; BaZi ${[b.yil, b.ay, b.gun, b.saat].filter(Boolean).map((x) => x!.hanzi).join(" ")}, Day Master ${b.gunUstasi.yang ? "Yang" : "Yin"} ${bas(b.gunUstasi.element)}.`);
  s.push(`Numerology: Life Path ${k.sayilar.yasamYolu}, Birthday ${k.sayilar.dogumGunu}${k.sayilar.ad ? `, Expression ${k.sayilar.ad.ifade}, Soul Urge ${k.sayilar.ad.ruh}` : ""}. Nine Star Ki ${k.dokuzYildiz.yil}. Maya ${k.maya.ton} ${bas(k.maya.isaret)}.`);
  return s.join("\n");
}

/** Doğum anının yerel zamanı ve ofset (ekranda "Born 14 July 1990, 09:30 (UTC+1)"). */
export function yerelDogum(d: Dogum): { an: Date; ofsetDk: number } | null {
  if (!tarihCoz(d.tarih)) return null;
  const an = yereldenUtc(d.tarih, d.saat ?? "12:00", d.yer.tz);
  return { an, ofsetDk: Math.round(tzFarkiMs(d.yer.tz, an.getTime()) / 60000) };
}

/** Yazılı harita portresi için sunucuya giden yapı: burçlar, dereceler, evler ve açılar (doğum tarihi, saati ve yeri yok).
 *  Sunucu yalnız bu biçimi kabul eder ve modele giden metni kendisi kurar. */
export type PortreGirdisi = {
  ad?: string;
  /** Ay o gün burç değiştiriyor ve saat bilinmiyor: Ay burcu kesin değil. */
  ayBelirsiz: boolean;
  /** Cisim → [burç, derece, ev (saat bilinmiyorsa 0), geri gidiyor (0/1)]. */
  cisim: Record<string, [Isaret, number, number, 0 | 1]>;
  asc: [Isaret, number] | null;
  mc: [Isaret, number] | null;
  /** 1. evden 12. eve ev başlangıçlarının burçları; saat bilinmiyorsa null. */
  evler: Isaret[] | null;
  /** [a, b, açı, orb]: en dar 14 açı. */
  acilar: [string, string, string, number][];
};

export function portreGirdisi(k: KisiHaritasi, ad?: string): PortreGirdisi {
  const h = k.harita;
  const nokta = (lon: number): [Isaret, number] => [isaretBul(lon), dereceDakika(lon).derece];
  const cisimler = [...GEZEGENLER, "node"] as const;
  return {
    ...(ad ? { ad: ad.slice(0, 40) } : {}),
    ayBelirsiz: k.ayBelirsiz,
    cisim: Object.fromEntries(cisimler.map((c) => [c, [...nokta(h.cisimler[c].boylam), h.cisimler[c].ev ?? 0, h.cisimler[c].geri ? 1 : 0]])) as PortreGirdisi["cisim"],
    asc: h.asc == null ? null : nokta(h.asc),
    mc: h.mc == null ? null : nokta(h.mc),
    evler: h.evler ? h.evler.map(isaretBul) : null,
    acilar: h.acilar.slice(0, 14).map((a) => [a.a, a.b, a.tur, Math.round(a.orb * 10) / 10]),
  };
}
