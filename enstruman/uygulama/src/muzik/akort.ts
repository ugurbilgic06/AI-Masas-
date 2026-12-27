// Akort aleti: duyulan perde hangi telin ve kaç yarım ses uzakta?
//
// Kullanılmamış bir çalgıda teller iki üç yarım ses pes olabilir (kalın Mi teli Re'ye düşer). Bu yüzden perde, çalgının
// aralığındayken olduğu gibi en yakın tele bağlanır: oktavı katlanırsa kalın telin pes sesi başka bir telin "akortlu"
// sesi sanılır. Katlama yalnız en ince telin belirgin üstündeki seslerde yapılır (tel oraya gerilmeden kopar; o ses
// dedektörün oktav hatası ya da bir doğuşkandır). Gerçek kayıtlarla ölçüm: test/olcum/nsynth.test.ts.

import { sinifFarki } from "./nota";

/** Dedektörün en kalın telin altına baktığı ek pay (yarım ses): gevşek tel de duyulsun. */
export const GEVSEK_PAY = 4;

/** En ince telin bu kadar üstüne kadar (yarım ses) ses gerçek sayılır. */
const TIZ_PAY = 3.5;

/** fark: yarım ses; eksi pes, artı tiz. */
export type TelKarari = { tel: number; fark: number };

/**
 * midi: duyulan perde. tel verilirse yalnız o tel ölçülür (öğrenci dokunup seçti), verilmezse en yakın tel bulunur.
 * oktavsiz: telin yanında oktav teli var (bağlama), yalnız nota adına bakılır.
 */
export function telBul(midi: number, teller: number[], ek: { oktavsiz?: boolean; tel?: number | null } = {}): TelKarari | null {
  if (!teller.length) return null;
  if (ek.tel != null) {
    const hedef = teller[ek.tel];
    if (hedef == null) return null;
    if (ek.oktavsiz) return { tel: ek.tel, fark: sinifFarki(midi, hedef) };
    const d = midi - hedef;
    return { tel: ek.tel, fark: d > 9 ? d - 12 * Math.round(d / 12) : d };
  }
  let m = midi;
  if (!ek.oktavsiz) {
    const ust = Math.max(...teller) + TIZ_PAY;
    while (m > ust) m -= 12;
  }
  let en: TelKarari | null = null;
  teller.forEach((hedef, tel) => {
    const fark = ek.oktavsiz ? sinifFarki(m, hedef) : m - hedef;
    if (!en || Math.abs(fark) < Math.abs(en.fark)) en = { tel, fark };
  });
  return en;
}

/** Yeni vuruş sayılan düzey artışı (bu sesin en sessiz anına göre). */
const VURUS_ORANI = 1.5;
/** Oktavın oylandığı ilk kareler (16 ms'lik; ~0,4 sn). */
const OY_KARE = 24;

/**
 * Süren sesin oktavını kilitler. Kalın tel sönerken temel ses kaybolur (telefon mikrofonu onu zaten zor duyar) ve
 * dedektör ikinci doğuşkanı, yani bir oktav tizi okur; oysa çalınmış bir tel yeni vuruş olmadan bir oktav sıçrayamaz.
 * Oktav sesin ilk 0,4 saniyesinde çoğunlukla belirlenir, yeni vuruşta baştan başlar. Tel burulurken perde kayar: izlenir.
 */
export class OktavKilidi {
  private dip = Infinity;
  private ilkler: number[] = [];
  private capa: number | null = null;

  sifirla() {
    this.dip = Infinity;
    this.ilkler = [];
    this.capa = null;
  }

  /** midi: karede okunan perde, rms: karenin düzeyi. Oktavı düzeltilmiş perdeyi döndürür. */
  ekle(midi: number, rms: number): number {
    if (rms > VURUS_ORANI * this.dip) this.sifirla();
    this.dip = Math.min(this.dip, rms);
    if (this.ilkler.length < OY_KARE) {
      this.ilkler.push(midi);
      this.capa = [...this.ilkler].sort((a, b) => a - b)[this.ilkler.length >> 1];
    }
    const d = midi - this.capa!;
    const m = Math.abs(Math.abs(d) - 12) < 0.6 ? midi - 12 * Math.sign(d) : midi;
    if (this.ilkler.length >= OY_KARE && Math.abs(m - this.capa!) < 0.6) this.capa = m;
    return m;
  }
}
