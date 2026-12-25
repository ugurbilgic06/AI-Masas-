// Günün göğü: Ay evresi ve burcu, dolunay adları, geri gitmeler ve duruşlar, burç girişleri, tutulmalar,
// boşta Ay, gökteki açılar ve kişinin doğum haritasına transitler. Günlük yorum ve canlı danışmana giden
// özet buradan çıkar (İngilizce, kısa). Hesaplar telefonda yapılır; sunucu günlük burç için aylık gök dosyalarını (web/gok, araclar/gok-verisi.ts) okur.

import * as A from "astronomy-engine";
import { ACILAR, cisimBoylami, evBul, type AciTuru, type Harita } from "./harita";
import { aciFarki, dereceDakika, isaretBul, isaretNo, ISARETLER, norm180, norm360, type Cisim, type Isaret } from "./temel";

const GUN = 864e5;
const saatEkle = (d: Date, saat: number) => new Date(d.getTime() + saat * 3600e3);
const boylam = (c: Cisim, d: Date) => cisimBoylami(c, A.MakeTime(d));
/** Günlük hız (derece/gün), yarım gün öncesi ve sonrasından. */
const hiz = (c: Cisim, d: Date) => norm180(boylam(c, saatEkle(d, 12)) - boylam(c, saatEkle(d, -12)));

/** f(a) ve f(b) işaret değiştiriyorsa kökü ikiye bölerek bulur (dakika hassasiyeti). */
function kokBul(f: (d: Date) => number, a: Date, b: Date): Date {
  let fa = f(a);
  let lo = a.getTime(), hi = b.getTime();
  while (hi - lo > 60e3) {
    const orta = (lo + hi) / 2;
    const fm = f(new Date(orta));
    if (Math.sign(fm) === Math.sign(fa)) {
      lo = orta;
      fa = fm;
    } else hi = orta;
  }
  return new Date((lo + hi) / 2);
}

/** [bas, bit] aralığını adim saatlik örnekleyip f'nin sıfırdan geçtiği anları bulur. Açı farkı fonksiyonlarında
 *  ±180 sıçraması kök sayılmaz. */
function kokler(f: (d: Date) => number, bas: Date, bit: Date, adimSaat: number): Date[] {
  const sonuc: Date[] = [];
  let a = bas, fa = f(a);
  while (a.getTime() < bit.getTime()) {
    const b = new Date(Math.min(a.getTime() + adimSaat * 3600e3, bit.getTime()));
    const fb = f(b);
    if (fa !== 0 && Math.sign(fb) !== Math.sign(fa) && Math.abs(fb - fa) < 90) sonuc.push(kokBul(f, a, b));
    a = b;
    fa = fb;
  }
  return sonuc;
}

// --- Ay ---

export type AyEvresi = "new" | "waxing-crescent" | "first-quarter" | "waxing-gibbous" | "full" | "waning-gibbous" | "last-quarter" | "waning-crescent";

/** Ay'ın o andaki evresi (sekiz evre; ana evreler ±1 gün kadar geniş), aydınlık oranı ve burcu. */
export function ayDurumu(an: Date): { evre: AyEvresi; aci: number; aydinlik: number; isaret: Isaret; boylam: number } {
  const t = A.MakeTime(an);
  const aci = A.MoonPhase(t);
  const evreler: AyEvresi[] = ["new", "waxing-crescent", "first-quarter", "waxing-gibbous", "full", "waning-gibbous", "last-quarter", "waning-crescent"];
  const evre = evreler[Math.floor(norm360(aci + 22.5) / 45) % 8];
  const lon = A.EclipticGeoMoon(t).lon;
  return { evre, aci, aydinlik: A.Illumination(A.Body.Moon, t).phase_fraction, isaret: isaretBul(lon), boylam: lon };
}

export type DolunayAdi = "wolf" | "snow" | "worm" | "pink" | "flower" | "strawberry" | "buck" | "sturgeon" | "corn" | "harvest" | "hunters" | "beaver" | "cold";
const AY_ADLARI: DolunayAdi[] = ["wolf", "snow", "worm", "pink", "flower", "strawberry", "buck", "sturgeon", "corn", "hunters", "beaver", "cold"];

export type AnaEvre = { tur: "new" | "first-quarter" | "full" | "last-quarter"; an: Date; isaret: Isaret; ad?: DolunayAdi; super?: boolean; mavi?: boolean };

/** Hasat Ayı: Eylül ekinoksuna en yakın dolunay. */
function hasatDolunayi(yil: number): Date {
  const ekinoks = A.Seasons(yil).sep_equinox.date;
  const once = A.SearchMoonPhase(180, A.MakeTime(new Date(ekinoks.getTime() - 20 * GUN)), 40)!.date;
  const sonra = A.SearchMoonPhase(180, A.MakeTime(new Date(once.getTime() + GUN)), 40)!.date;
  return Math.abs(once.getTime() - ekinoks.getTime()) <= Math.abs(sonra.getTime() - ekinoks.getTime()) ? once : sonra;
}

function dolunayAdi(an: Date): DolunayAdi {
  const hasat = hasatDolunayi(an.getUTCFullYear());
  const fark = (an.getTime() - hasat.getTime()) / GUN;
  if (Math.abs(fark) < 2) return "harvest";
  if (fark > 25 && fark < 33) return "hunters";
  const ay = an.getUTCMonth();
  return AY_ADLARI[ay];
}

/** Sonraki ana evreler (yeni ay, ilk dördün, dolunay, son dördün). Dolunaylarda ad, süper ay ve mavi ay. */
export function sonrakiEvreler(an: Date, adet = 4): AnaEvre[] {
  const sonuc: AnaEvre[] = [];
  let t = A.MakeTime(an);
  for (let i = 0; i < adet; i++) {
    const q = A.SearchMoonQuarter(t);
    const d = q.time.date;
    const tur = (["new", "first-quarter", "full", "last-quarter"] as const)[q.quarter];
    const e: AnaEvre = { tur, an: d, isaret: isaretBul(A.EclipticGeoMoon(q.time).lon) };
    if (tur === "full") {
      e.ad = dolunayAdi(d);
      e.super = A.GeoMoon(q.time).Length() * A.KM_PER_AU < 361000;
      const onceki = A.SearchMoonPhase(180, A.MakeTime(new Date(d.getTime() - 32 * GUN)), 31);
      e.mavi = !!onceki && onceki.date.getUTCMonth() === d.getUTCMonth() && onceki.date.getUTCFullYear() === d.getUTCFullYear() && d.getTime() - onceki.date.getTime() > 20 * GUN;
    }
    sonuc.push(e);
    t = A.MakeTime(new Date(d.getTime() + 3600e3));
  }
  return sonuc;
}

/** Ay'ın bir sonraki burç girişi. */
export function ayGirisi(an: Date): { an: Date; isaret: Isaret } {
  const no = isaretNo(boylam("moon", an));
  const hedef = (no + 1) * 30;
  const d = kokBul((x) => norm180(boylam("moon", x) - hedef), an, saatEkle(an, 72));
  return { an: d, isaret: ISARETLER[(no + 1) % 12] };
}

const ANA_ACILAR = [0, 60, 90, 120, 180];
const AY_HEDEFLERI: Cisim[] = ["sun", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

/** Boşta Ay: Ay'ın burcundaki son ana açısından (Güneş-Plüton) burcu terk edene kadar. Ay'ın şu anki
 *  burcundaki boşluk döner; simdi: şu an boşta mı. */
export function bostaAy(an: Date): { bas: Date; bit: Date; simdi: boolean } {
  const giris = ayGirisi(an);
  const no = isaretNo(boylam("moon", an));
  const oncekiGiris = kokBul((x) => norm180(boylam("moon", x) - no * 30), saatEkle(an, -72), an);
  let son = oncekiGiris;
  // Ay ile gezegen arasındaki fark iki saatte bir, bir kez örneklenir; her açının kökü aynı örneklerden aranır.
  const anlar: Date[] = [];
  for (let x = oncekiGiris.getTime(); x < giris.an.getTime(); x += 2 * 3600e3) anlar.push(new Date(x));
  anlar.push(giris.an);
  const ayYolu = anlar.map((x) => boylam("moon", x));
  for (const c of AY_HEDEFLERI) {
    const fark = anlar.map((x, i) => ayYolu[i] - boylam(c, x));
    for (const a of ANA_ACILAR) {
      for (const yon of a === 0 || a === 180 ? [1] : [1, -1]) {
        for (let i = 1; i < anlar.length; i++) {
          const fa = norm180(fark[i - 1] - yon * a), fb = norm180(fark[i] - yon * a);
          if (fa === 0 || Math.sign(fb) === Math.sign(fa) || Math.abs(fb - fa) >= 90) continue;
          const k = kokBul((x) => norm180(boylam("moon", x) - boylam(c, x) - yon * a), anlar[i - 1], anlar[i]);
          if (k.getTime() > son.getTime()) son = k;
        }
      }
    }
  }
  return { bas: son, bit: giris.an, simdi: an.getTime() >= son.getTime() };
}

// --- Gezegenler ---

const YAVAS: Cisim[] = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

/** Şu an geri giden gezegenler. */
export const geriGidenler = (an: Date) => YAVAS.filter((c) => hiz(c, an) < 0);

export type Durus = { cisim: Cisim; tur: "retrograde" | "direct"; an: Date; isaret: Isaret; derece: number };

/** Pencere içindeki duruşlar (geri ve ileri dönüşler). */
export function duruslar(bas: Date, gun: number, cisimler: Cisim[] = YAVAS): Durus[] {
  const bit = new Date(bas.getTime() + gun * GUN);
  const sonuc: Durus[] = [];
  for (const c of cisimler) {
    for (const k of kokler((x) => hiz(c, x), bas, bit, 24)) {
      const lon = boylam(c, k);
      sonuc.push({ cisim: c, tur: hiz(c, saatEkle(k, 24)) < 0 ? "retrograde" : "direct", an: k, isaret: isaretBul(lon), derece: Math.floor(norm360(lon) % 30) });
    }
  }
  return sonuc.sort((a, b) => a.an.getTime() - b.an.getTime());
}

export type Giris = { cisim: Cisim; isaret: Isaret; an: Date; geri: boolean };

/** Pencere içinde gezegenlerin (Güneş'ten Plüton'a) burç girişleri. Ay dahil değil (ayGirisi). */
export function girisler(bas: Date, gun: number, cisimler: Cisim[] = ["sun", ...YAVAS]): Giris[] {
  const sonuc: Giris[] = [];
  for (const c of cisimler) {
    let onceki = bas;
    let lo = boylam(c, onceki);
    for (let i = 1; i <= gun; i++) {
      const d = new Date(bas.getTime() + i * GUN);
      const l = boylam(c, d);
      const a = isaretNo(lo), b = isaretNo(l);
      if (a !== b) {
        const geri = norm180(l - lo) < 0;
        const sinir = geri ? a * 30 : b * 30;
        const k = kokBul((x) => norm180(boylam(c, x) - sinir), onceki, d);
        sonuc.push({ cisim: c, isaret: ISARETLER[b], an: k, geri });
      }
      onceki = d;
      lo = l;
    }
  }
  return sonuc.sort((a, b) => a.an.getTime() - b.an.getTime());
}

export type Tutulma = { tur: "solar" | "lunar"; cesit: string; an: Date; isaret: Isaret };

/** Pencere içindeki Güneş ve Ay tutulmaları. */
export function tutulmalar(bas: Date, gun: number): Tutulma[] {
  const son = bas.getTime() + gun * GUN;
  const sonuc: Tutulma[] = [];
  for (let e = A.SearchLunarEclipse(bas); e.peak.date.getTime() <= son; e = A.NextLunarEclipse(e.peak)) {
    sonuc.push({ tur: "lunar", cesit: e.kind, an: e.peak.date, isaret: isaretBul(A.EclipticGeoMoon(e.peak).lon) });
  }
  for (let e = A.SearchGlobalSolarEclipse(bas); e.peak.date.getTime() <= son; e = A.NextGlobalSolarEclipse(e.peak)) {
    sonuc.push({ tur: "solar", cesit: e.kind, an: e.peak.date, isaret: isaretBul(A.SunPosition(e.peak).elon) });
  }
  return sonuc.sort((a, b) => a.an.getTime() - b.an.getTime());
}

/** Gökte o an birbirine açı yapan gezegenler (Güneş-Plüton; Ay hariç), dar orb. */
export function goktekiAcilar(an: Date, orb = 1): { a: Cisim; b: Cisim; tur: AciTuru; orb: number }[] {
  const cisimler: Cisim[] = ["sun", ...YAVAS];
  const lon = Object.fromEntries(cisimler.map((c) => [c, boylam(c, an)])) as Record<Cisim, number>;
  const sonuc: { a: Cisim; b: Cisim; tur: AciTuru; orb: number }[] = [];
  for (let i = 0; i < cisimler.length; i++)
    for (let j = i + 1; j < cisimler.length; j++) {
      const fark = aciFarki(lon[cisimler[i]], lon[cisimler[j]]);
      for (const a of ACILAR) if (Math.abs(fark - a.derece) <= orb) sonuc.push({ a: cisimler[i], b: cisimler[j], tur: a.tur, orb: Math.abs(fark - a.derece) });
    }
  return sonuc.sort((x, y) => x.orb - y.orb);
}

// --- Kişiye özel: transitler ve dönüşler ---

export type Transit = { transit: Cisim; natal: Cisim | "asc" | "mc"; tur: AciTuru; orb: number; yaklasiyor: boolean };

const TRANSIT_ORB: Partial<Record<Cisim, number>> = { moon: 3, sun: 1.5, mercury: 1.5, venus: 1.5, mars: 1.5, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5 };
const NATAL_NOKTALAR: (Cisim | "asc" | "mc")[] = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "asc", "mc"];

/** O an doğum haritasına yapılan transit açılar (en dar önce). */
export function transitler(natal: Harita, an: Date, ayDahil = true): Transit[] {
  const sonra = saatEkle(an, 6);
  const sonuc: Transit[] = [];
  for (const t of Object.keys(TRANSIT_ORB) as Cisim[]) {
    if (t === "moon" && !ayDahil) continue;
    const l1 = boylam(t, an), l2 = boylam(t, sonra);
    for (const n of NATAL_NOKTALAR) {
      const nl = n === "asc" ? natal.asc : n === "mc" ? natal.mc : natal.cisimler[n].boylam;
      if (nl == null) continue;
      // Dış gezegenler yalnız dış ve kişisel noktalara: Plüton'un natal Plüton'a açısı herkes için aynı kuşaktır.
      if (["uranus", "neptune", "pluto"].includes(t) && ["uranus", "neptune", "pluto"].includes(n)) continue;
      const f1 = aciFarki(l1, nl), f2 = aciFarki(l2, nl);
      for (const a of ACILAR) {
        const orb = Math.abs(f1 - a.derece);
        if (orb <= TRANSIT_ORB[t]!) sonuc.push({ transit: t, natal: n, tur: a.tur, orb, yaklasiyor: Math.abs(f2 - a.derece) < orb });
      }
    }
  }
  return sonuc.sort((a, b) => a.orb - b.orb);
}

/** Transit cismin doğum haritasındaki konumuna döndüğü anlar (geri gitmeyle 1-3 geçiş). Satürn dönüşü,
 *  Jüpiter dönüşü gibi. Pencere günlük örneklenir. */
export function donusAnlari(natal: Harita, c: Cisim, bas: Date, gun: number): Date[] {
  const hedef = natal.cisimler[c].boylam;
  return kokler((x) => norm180(boylam(c, x) - hedef), bas, new Date(bas.getTime() + gun * GUN), c === "moon" ? 6 : 24);
}

/** Sonraki Güneş dönüşü: Güneş'in doğumdaki boylamına döndüğü ilk an (doğum günü haritası). */
export function gunesDonusu(natal: Harita, an: Date): Date | null {
  const hedef = natal.cisimler.sun.boylam;
  // Bir yıldan uzun aralıkta iki dönüş olabilir ve arama yakındakini atlar: yalnız beklenen günün çevresine bakılır.
  const kalan = (norm360(hedef - cisimBoylami("sun", A.MakeTime(an))) / 360) * 365.2422;
  const t = A.SearchSunLongitude(hedef, A.MakeTime(new Date(an.getTime() + Math.max(0, kalan - 5) * GUN)), 12);
  return t ? t.date : null;
}

export type SaturnDonusu = { kacinci: 1 | 2 | 3; gecisler: Date[]; durum: "approaching" | "active" | "recent" };

/** Satürn dönüşü (~29,5, ~59 ve ~88 yaş): tam geçişlerden bir yıl önce "yaklaşıyor", ilk geçişten altı ay
 *  öncesinden son geçişten altı ay sonrasına "içinde", sonraki bir yıl "yeni bitti". Dışında null. */
export function saturnDonusu(natal: Harita, an: Date): SaturnDonusu | null {
  const dogum = new Date(natal.an).getTime();
  const yil = 365.2422 * GUN;
  const yas = (an.getTime() - dogum) / yil;
  for (const [k, merkez] of [[1, 29.4], [2, 58.9], [3, 88.3]] as const) {
    if (Math.abs(yas - merkez) > 4) continue;
    // Altı yılın her günü hesaplanmaz: Satürn on günde en çok 1,3° gider, uzaktaysa o on gün atlanır.
    const bas = dogum + (merkez - 3) * yil;
    const uzak = (i: number) => Math.abs(norm180(boylam("saturn", new Date(bas + i * GUN)) - natal.cisimler.saturn.boylam)) > 3;
    const gecisler: Date[] = [];
    for (let i = 0; i < 2191; i += 10) if (!uzak(i)) gecisler.push(...donusAnlari(natal, "saturn", new Date(bas + i * GUN), Math.min(10, 2191 - i)));
    if (!gecisler.length) return null;
    const ilk = gecisler[0].getTime(), son = gecisler[gecisler.length - 1].getTime(), simdi = an.getTime();
    const ay = 30.44 * GUN;
    if (simdi >= ilk - 6 * ay && simdi <= son + 6 * ay) return { kacinci: k, gecisler, durum: "active" };
    if (simdi < ilk - 6 * ay && simdi >= ilk - 18 * ay) return { kacinci: k, gecisler, durum: "approaching" };
    if (simdi > son + 6 * ay && simdi <= son + 18 * ay) return { kacinci: k, gecisler, durum: "recent" };
    return null;
  }
  return null;
}

// --- Önümüzdeki yıl: "bu yıl beni ne bekliyor" sorusunun gerçek takvimi ---

export type YilTransiti = { transit: Cisim; natal: Cisim | "asc" | "mc"; tur: AciTuru; anlar: Date[]; agirlik: number };

export const YIL_CISIMLERI: Cisim[] = ["jupiter", "saturn", "uranus", "neptune", "pluto"];
const YIL_AGIRLIK: Partial<Record<Cisim, number>> = { jupiter: 2.4, saturn: 4, uranus: 4, neptune: 3.4, pluto: 4 };
const NATAL_AGIRLIK: Partial<Record<Cisim | "asc" | "mc", number>> = { sun: 5, moon: 5, asc: 4.5, mc: 4, venus: 3.4, mars: 3, mercury: 2.6, saturn: 1.6, jupiter: 1.4 };
const ACI_AGIRLIK: Record<AciTuru, number> = { conjunction: 1.35, opposition: 1.1, square: 1.1, trine: 0.8, sextile: 0.5 };

/** Yavaş gezegenlerin kişinin noktalarına önümüzdeki bir yılda yaptığı tam açılar (geri gitmeyle 1-3 geçiş), en ağırdan
 *  hafife. Konumlar üç günde bir örneklenir, kesin gün kök aramayla bulunur. */
export function yilTransitleri(natal: Harita, bas: Date, gun = 365, cisimler = YIL_CISIMLERI): YilTransiti[] {
  const adim = 3;
  const anlar = Array.from({ length: Math.ceil(gun / adim) + 1 }, (_, i) => new Date(bas.getTime() + Math.min(i * adim, gun) * GUN));
  const sonuc: YilTransiti[] = [];
  for (const c of cisimler) {
    const yol = anlar.map((d) => boylam(c, d));
    for (const n of Object.keys(NATAL_AGIRLIK) as (Cisim | "asc" | "mc")[]) {
      const nl = n === "asc" ? natal.asc : n === "mc" ? natal.mc : natal.cisimler[n].boylam;
      // Saat bilinmiyorsa Ay gün içinde ~13° yol alır: ona kesin gün verilemez.
      if (nl == null || (n === "moon" && natal.saatBilinmiyor)) continue;
      for (const a of ACILAR) {
        const gecisler: Date[] = [];
        for (const yon of a.derece === 0 || a.derece === 180 ? [1] : [1, -1]) {
          const hedef = nl + yon * a.derece;
          const f = (l: number) => norm180(l - hedef);
          for (let i = 1; i < yol.length; i++) {
            const x = f(yol[i - 1]), y = f(yol[i]);
            if (x !== 0 && Math.sign(x) !== Math.sign(y) && Math.abs(x - y) < 90) gecisler.push(kokBul((d) => f(boylam(c, d)), anlar[i - 1], anlar[i]));
          }
        }
        if (gecisler.length)
          sonuc.push({ transit: c, natal: n, tur: a.tur, anlar: gecisler.sort((p, q) => p.getTime() - q.getTime()), agirlik: YIL_AGIRLIK[c]! * NATAL_AGIRLIK[n]! * ACI_AGIRLIK[a.tur] });
      }
    }
  }
  return sonuc.sort((x, y) => y.agirlik - x.agirlik);
}

/** Yavaş gezegenlerin (Jüpiter, Satürn) yıl içinde kişinin evlerinde gezdiği yer: şimdiki ev ve girişler. */
export function yilEvleri(natal: Harita, c: Cisim, bas: Date, gun = 365): { ev: number; bas: Date | null }[] {
  if (!natal.evler) return [];
  const sonuc: { ev: number; bas: Date | null }[] = [{ ev: evBul(norm360(boylam(c, bas)), natal.evler), bas: null }];
  for (let i = 5; i <= gun; i += 5) {
    const d = new Date(bas.getTime() + i * GUN);
    const ev = evBul(norm360(boylam(c, d)), natal.evler);
    if (ev !== sonuc[sonuc.length - 1].ev) sonuc.push({ ev, bas: d });
  }
  return sonuc;
}

// --- Özetler (canlı danışman ve günlük yorum için; İngilizce, kısa) ---

const ad = (c: string) => c.charAt(0).toUpperCase() + c.slice(1);
const yer = (lon: number) => {
  const { derece, dakika } = dereceDakika(lon);
  return `${derece}°${String(dakika).padStart(2, "0")}' ${ad(isaretBul(lon))}`;
};
const tarihSaat = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
const tarih = (d: Date) => d.toISOString().slice(0, 10);

/** Günün göğü (herkes için aynı): Güneş, Ay, geri gidenler, yakın duruşlar, girişler, evreler, tutulmalar. */
export function gokOzeti(an: Date): string {
  const satirlar: string[] = [];
  const gunes = boylam("sun", an);
  const ay = ayDurumu(an);
  satirlar.push(`Sky at ${tarihSaat(an)}: Sun ${yer(gunes)}; Moon ${yer(ay.boylam)}, ${ay.evre.replace("-", " ")} (${Math.round(ay.aydinlik * 100)}% lit).`);
  const yg = ayGirisi(an);
  satirlar.push(`Moon enters ${ad(yg.isaret)} ${tarihSaat(yg.an)}.`);
  const bos = bostaAy(an);
  if (bos.simdi) satirlar.push(`Moon void of course until ${tarihSaat(bos.bit)}.`);
  const geri = geriGidenler(an);
  satirlar.push(geri.length ? `Retrograde: ${geri.map(ad).join(", ")}.` : "No planets retrograde.");
  const durus = duruslar(an, 14);
  if (durus.length) satirlar.push(`Stations soon: ${durus.map((d) => `${ad(d.cisim)} ${d.tur === "retrograde" ? "turns retrograde" : "turns direct"} ${d.derece}° ${ad(d.isaret)} ${tarih(d.an)}`).join("; ")}.`);
  const gir = girisler(an, 14);
  if (gir.length) satirlar.push(`Ingresses soon: ${gir.map((g) => `${ad(g.cisim)} enters ${ad(g.isaret)}${g.geri ? " (retrograde)" : ""} ${tarih(g.an)}`).join("; ")}.`);
  const acilar = goktekiAcilar(an, 1.5);
  if (acilar.length) satirlar.push(`Aspects: ${acilar.slice(0, 6).map((a) => `${ad(a.a)} ${a.tur} ${ad(a.b)} (${a.orb.toFixed(1)}°)`).join("; ")}.`);
  const evre = sonrakiEvreler(an, 2);
  satirlar.push(`Next: ${evre.map((e) => `${e.tur === "full" ? `Full Moon${e.ad ? ` (${ad(e.ad)} Moon${e.super ? ", supermoon" : ""}${e.mavi ? ", blue moon" : ""})` : ""}` : e.tur === "new" ? "New Moon" : ad(e.tur.replace("-", " "))} in ${ad(e.isaret)} ${tarih(e.an)}`).join("; ")}.`);
  const tut = tutulmalar(an, 45);
  if (tut.length) satirlar.push(`Eclipses: ${tut.map((t) => `${t.cesit} ${t.tur} eclipse in ${ad(t.isaret)} ${tarih(t.an)}`).join("; ")}.`);
  return satirlar.join("\n");
}

/** Kişinin haritası ve bugünkü transitler: canlı danışmanın bildiği kişisel bağlam. */
export function transitOzeti(natal: Harita, an: Date): string {
  const t = transitler(natal, an).slice(0, 8);
  const satirlar = t.map((x) => `Transit ${ad(x.transit)} ${x.tur} natal ${x.natal === "asc" ? "Ascendant" : x.natal === "mc" ? "Midheaven" : ad(x.natal)} (${x.orb.toFixed(1)}°, ${x.yaklasiyor ? "applying" : "separating"})`);
  const s = saturnDonusu(natal, an);
  if (s) satirlar.push(`Saturn return #${s.kacinci} ${s.durum === "active" ? "in progress" : s.durum === "approaching" ? "approaching" : "recently completed"} (exact ${s.gecisler.map(tarih).join(", ")})`);
  const gd = gunesDonusu(natal, an);
  if (gd) satirlar.push(`Next solar return ${tarih(gd)}`);
  return satirlar.length ? satirlar.join("\n") : "No close transits today.";
}

const noktaAdi = (n: Cisim | "asc" | "mc") => (n === "asc" ? "Ascendant" : n === "mc" ? "Midheaven" : ad(n));
const ayYil = (d: Date) => d.toISOString().slice(0, 7);

/** Kişinin önümüzdeki on iki ayı (İngilizce, ~900 karakter): en ağır yavaş transitler ay ay, Jüpiter ve Satürn'ün evleri,
 *  haritaya değen tutulmalar, Güneş ve Satürn dönüşü. Rehber "bu yıl" sorusunu buradan yanıtlar. */
export function yilOzeti(natal: Harita, an: Date): string {
  const satirlar: string[] = [];
  const t = yilTransitleri(natal, an).slice(0, 8).sort((a, b) => a.anlar[0].getTime() - b.anlar[0].getTime());
  if (t.length) satirlar.push(`Slow transits, exact months: ${t.map((x) => `${ad(x.transit)} ${x.tur} natal ${noktaAdi(x.natal)} ${[...new Set(x.anlar.map(ayYil))].join(", ")}`).join("; ")}.`);
  for (const c of ["jupiter", "saturn"] as const) {
    const e = yilEvleri(natal, c, an);
    if (e.length) satirlar.push(`${ad(c)} by house: ${e.slice(0, 4).map((x) => `H${x.ev}${x.bas ? ` from ${ayYil(x.bas)}` : " now"}`).join(", ")}.`);
  }
  const tut = tutulmalar(an, 365).map((x) => {
    const lon = boylam(x.tur === "solar" ? "sun" : "moon", x.an);
    const yakin = (["sun", "moon", "mercury", "venus", "mars", "asc", "mc"] as const).filter((n) => {
      const nl = n === "asc" ? natal.asc : n === "mc" ? natal.mc : natal.cisimler[n].boylam;
      return nl != null && !(n === "moon" && natal.saatBilinmiyor) && [0, 180].some((h) => Math.abs(aciFarki(lon, nl) - h) <= 4);
    });
    const ev = natal.evler ? ` H${evBul(norm360(lon), natal.evler)}` : "";
    return `${x.tur} ${ayYil(x.an)} in ${ad(x.isaret)}${ev}${yakin.length ? ` touching natal ${yakin.map(noktaAdi).join(" and ")}` : ""}`;
  });
  if (tut.length) satirlar.push(`Eclipses: ${tut.slice(0, 5).join("; ")}.`);
  return satirlar.join("\n");
}

/** Tarihi belli gök olayları tek listede. */
export type GokOlayi = { an: Date } & ({ ne: "durus"; x: Durus } | { ne: "evre"; x: AnaEvre } | { ne: "giris"; x: Giris } | { ne: "tutulma"; x: Tutulma });

/** Yaklaşan olaylar zaman sırasıyla. */
export function olayListesi(o: { durus: Durus[]; evre: AnaEvre[]; gir: Giris[]; tutulma: Tutulma[] }): GokOlayi[] {
  return [
    ...o.durus.map((x): GokOlayi => ({ ne: "durus", an: x.an, x })),
    ...o.evre.map((x): GokOlayi => ({ ne: "evre", an: x.an, x })),
    ...o.gir.map((x): GokOlayi => ({ ne: "giris", an: x.an, x })),
    ...o.tutulma.map((x): GokOlayi => ({ ne: "tutulma", an: x.an, x })),
  ].sort((a, b) => a.an.getTime() - b.an.getTime());
}
