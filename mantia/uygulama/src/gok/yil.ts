// "Önündeki yıl" ekranının takvimi: yavaş gezegenlerin haritaya tam açıları, Jüpiter ve Satürn'ün ev girişleri ve
// tutulmalar, ay ay. Hesaplar gunluk.ts'te; burada kesin günleriyle aylara dağıtılır.

import * as A from "astronomy-engine";
import { tutulmalar, YIL_CISIMLERI, yilEvleri, yilTransitleri, type Tutulma, type YilTransiti } from "./gunluk";
import { cisimBoylami, evBul, type Harita } from "./harita";
import type { Cisim } from "./temel";

/** Aya düşen olay. transit: o aydaki geçişler (günler) ve bütün yılınkiler (yt.anlar). */
export type YilOlayi =
  | { tur: "transit"; an: Date; gunler: Date[]; yt: YilTransiti }
  | { tur: "ev"; an: Date; cisim: Cisim; ev: number }
  | { tur: "tutulma"; an: Date; tutulma: Tutulma; ev: number | null };

export type YilTakvimi = {
  /** Jüpiter ve Satürn'ün bugünkü evi; doğum saati bilinmiyorsa boş. */
  simdi: { cisim: Cisim; ev: number }[];
  /** Bu aydan başlayarak bütün aylar, olaysız olanlar da. */
  aylar: { bas: Date; olaylar: YilOlayi[] }[];
};

const GUN = 864e5;
const YIL = 365;
const boylam = (c: Cisim, d: Date) => cisimBoylami(c, A.MakeTime(d));

/** Cismin eve girdiği an. yilEvleri beş günde bir bakar: giriş, verdiği günle beş gün öncesi arasındadır. */
function evGirisi(natal: Harita, c: Cisim, ev: number, goruldu: Date): Date {
  let once = goruldu.getTime() - 5 * GUN;
  let sonra = goruldu.getTime();
  while (sonra - once > 60e3) {
    const orta = (once + sonra) / 2;
    if (evBul(boylam(c, new Date(orta)), natal.evler!) === ev) sonra = orta;
    else once = orta;
  }
  return new Date(sonra);
}

/** Takvim adım adım: her `yield` arasında ekran bir kare çizebilir. */
function* yilAdimlari(natal: Harita, bas: Date): Generator<void, YilTakvimi> {
  const olaylar: YilOlayi[] = [];
  const ayNo = (d: Date) => d.getFullYear() * 12 + d.getMonth();

  const transitler: YilTransiti[] = [];
  for (const c of YIL_CISIMLERI) {
    transitler.push(...yilTransitleri(natal, bas, YIL, [c]));
    yield;
  }
  for (const yt of transitler.sort((x, y) => y.agirlik - x.agirlik)) {
    // Geri gitmeyle aynı ay içinde iki kez geçerse tek satır.
    const aylik = new Map<number, Date[]>();
    for (const d of yt.anlar) aylik.set(ayNo(d), [...(aylik.get(ayNo(d)) ?? []), d]);
    for (const gunler of aylik.values()) olaylar.push({ tur: "transit", an: gunler[0], gunler, yt });
  }

  const simdi: YilTakvimi["simdi"] = [];
  for (const cisim of ["jupiter", "saturn"] as const)
    for (const e of yilEvleri(natal, cisim, bas, YIL)) {
      if (e.bas) olaylar.push({ tur: "ev", an: evGirisi(natal, cisim, e.ev, e.bas), cisim, ev: e.ev });
      else simdi.push({ cisim, ev: e.ev });
    }
  yield;

  for (const x of tutulmalar(bas, YIL))
    olaylar.push({ tur: "tutulma", an: x.an, tutulma: x, ev: natal.evler ? evBul(boylam(x.tur === "solar" ? "sun" : "moon", x.an), natal.evler) : null });

  yield;
  olaylar.sort((a, b) => a.an.getTime() - b.an.getTime());
  const aylar = Array.from({ length: 13 }, (_, i) => new Date(bas.getFullYear(), bas.getMonth() + i, 1)).map((b) => ({ bas: b, olaylar: olaylar.filter((o) => ayNo(o.an) === ayNo(b)) }));
  // Son ay yarımdır (yıl bugünün tarihinde biter): olayı yoksa yazılmaz.
  if (!aylar[12].olaylar.length) aylar.pop();
  return { simdi, aylar };
}

/** Bütün adımlar ara vermeden. */
export function yilTakvimi(natal: Harita, bas: Date): YilTakvimi {
  const g = yilAdimlari(natal, bas);
  for (;;) {
    const a = g.next();
    if (a.done) return a.value;
  }
}

/** Olayın ağırlığı: kadranda ayın tek işareti en ağır olayındır. */
export const olayAgirligi = (o: YilOlayi): number => (o.tur === "tutulma" ? 100 : o.tur === "transit" ? o.yt.agirlik : o.cisim === "saturn" ? 12 : 8);

let onbellek: { natal: Harita; gun: number; takvim: YilTakvimi } | null = null;
/** Bugünden başlayan takvim. Hesap telefonda belirgin sürer: harita ve gün başına bir kez, ekranı kilitlemeden yapılır. */
export async function yilTakvimim(natal: Harita, simdi = new Date()): Promise<YilTakvimi> {
  const bas = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  const hazir = hazirYil(natal, simdi);
  if (hazir) return hazir;
  const g = yilAdimlari(natal, bas);
  for (;;) {
    const a = g.next();
    if (a.done) {
      onbellek = { natal, gun: bas.getTime(), takvim: a.value };
      return a.value;
    }
    await new Promise((s) => setTimeout(s, 16));
  }
}

/** Takvim hazırsa beklemeden verir (ekrana dönünce iskelet görünmesin). */
export const hazirYil = (natal: Harita, simdi = new Date()): YilTakvimi | null =>
  onbellek?.natal === natal && onbellek.gun === new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()).getTime() ? onbellek.takvim : null;
