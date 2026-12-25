// Gök günleri ve takvim dosyası (.ics, RFC 5545): yeni ay, dolunay, tutulmalar ve kişinin Güneş dönüşü. Hepsi telefonda
// hesaplanır. "Takvime ekle" ve gök bildirimleri aynı günleri kullanır.

import { gunesDonusu, sonrakiEvreler, tutulmalar, type Tutulma } from "../gok/gunluk";
import type { Harita } from "../gok/harita";
import type { Isaret } from "../gok/temel";
import { duz } from "./yardimci";

const GUN = 864e5;

/** tutulma: o yeni ayda ya da dolunayda tutulma da varsa. isaret: Ay'ın (Güneş dönüşünde Güneş'in) burcu. */
export type GokGunu = { tur: "new" | "full" | "donus"; an: Date; isaret: Isaret; tutulma?: Tutulma };

/** Önümüzdeki günlerin (varsayılan bir yıl) olayları, tarih sırasıyla. Harita verilirse Güneş dönüşü de girer. */
export function gokGunleri(bas: Date, harita?: Harita | null, gun = 365): GokGunu[] {
  const son = bas.getTime() + gun * GUN;
  const sonuc: GokGunu[] = [];
  const tutulan = tutulmalar(bas, gun + 1);
  // Ana evreler yaklaşık 7,4 günde bir gelir.
  for (const e of sonrakiEvreler(bas, Math.ceil(gun / 7) + 2)) {
    if ((e.tur !== "new" && e.tur !== "full") || e.an.getTime() > son) continue;
    const tutulma = tutulan.find((x) => x.tur === (e.tur === "new" ? "solar" : "lunar") && Math.abs(x.an.getTime() - e.an.getTime()) < GUN);
    sonuc.push({ tur: e.tur, an: e.an, isaret: e.isaret, ...(tutulma ? { tutulma } : {}) });
  }
  const donus = harita && gunesDonusu(harita, bas);
  if (donus && donus.getTime() <= son) sonuc.push({ tur: "donus", an: donus, isaret: harita.cisimler.sun.isaret });
  return sonuc.sort((a, b) => a.an.getTime() - b.an.getTime());
}

/** Bildirimin saati: olayın yerel gününde, verilen dakikada (gece yarısından); olay gece olsa da kişi uyandırılmaz. */
export function gokBildirimZamani(an: Date, dk: number): Date {
  const z = new Date(an);
  z.setHours(Math.floor(dk / 60), dk % 60, 0, 0);
  return z;
}

/** Bildirimi kurulacak günler: saati geçmemiş ilk `enCok` gün. */
export const kurulacakGunler = (gunler: GokGunu[], simdi: number, dk: number, enCok: number) =>
  gunler.map((g) => ({ g, zaman: gokBildirimZamani(g.an, dk) })).filter((x) => x.zaman.getTime() > simdi + 60_000).slice(0, enCok);

export type TakvimOlayi = { kimlik: string; an: Date; baslik: string; aciklama?: string };

/** Metin değerindeki özel işaretler (RFC 5545, 3.3.11). */
export const icsKacis = (s: string) => duz(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");

/** Satır en çok 75 sekizli olur; devamı bir boşlukla başlar (3.1). Harfin baytları ikiye bölünmez. */
export function icsKatla(satir: string): string {
  const say = new TextEncoder();
  let sonuc = "", boy = 0;
  for (const harf of satir) {
    const n = say.encode(harf).length;
    if (boy + n > 75) {
      sonuc += "\r\n ";
      boy = 1;
    }
    sonuc += harf;
    boy += n;
  }
  return sonuc;
}

/** UTC an: 20270103T041500Z. */
export const icsAn = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** Takvim dosyası. Aynı olay yeniden eklenince kimliği aynı kaldığı için ikinci kez yazılmaz. Olay takvimde kişiyi meşgul göstermez. */
export function icsYaz(olaylar: TakvimOlayi[], ad: string, simdi = new Date()): string {
  const satirlar = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mantia//Sky//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsKacis(ad)}`,
    ...olaylar.flatMap((o) => [
      "BEGIN:VEVENT",
      `UID:${o.kimlik}@mantia.vardan.systems`,
      `DTSTAMP:${icsAn(simdi)}`,
      `DTSTART:${icsAn(o.an)}`,
      `DTEND:${icsAn(new Date(o.an.getTime() + 30 * 60_000))}`,
      `SUMMARY:${icsKacis(o.baslik)}`,
      ...(o.aciklama ? [`DESCRIPTION:${icsKacis(o.aciklama)}`] : []),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return satirlar.map(icsKatla).join("\r\n") + "\r\n";
}
