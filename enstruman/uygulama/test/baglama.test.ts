// Bağlama: bozuk düzen (alt La3, orta Re3, üst Sol3; altta ve üstte bir oktav pes bam teli) ve gerçek sazın ölçümü.
// Tel grubu bamla birlikte çınlayınca sesin periyodu bam telinindir: dinleme aralığı bama inmezse doğru nota yanlış
// sayılır (en alt nota Sol3 iken yedi notalık dizide 1-2 nota doğru çıkıyordu).
import { describe, expect, it } from "vitest";
import { katalogKur } from "../src/icerik/tipler";
import { dersleri, sesAraligi } from "../src/icerik/katalog";
import { degerlendir, planKur, type Plan } from "../src/muzik/degerlendir";
import { notaMidi, notalar } from "../src/muzik/nota";
import { ADIM, Cozumleyici, enstrumanAyari, SR } from "../src/muzik/ozellik";
import { konumlar, type Konum } from "../src/muzik/sap";
import { ekle, notaSesi, tikSesi } from "../src/muzik/sentez";
import enstrumanlar from "../../web/enstrumanlar.json";
import dersler from "../../web/dersler.json";

const k = katalogKur(enstrumanlar as never, dersler as never);
const saz = k.enstrumanlar.find((e) => e.id === "baglama")!;
const [enAlt, enUst] = sesAraligi(saz);

/** Tel gruplarında bam var mı (alt, orta, üst). */
const BAM = [true, false, true];
const T_BAS = 10;
const GECIKME = 0.12;

/** Bir tel grubunun sesi: asıl teller ve (varsa) bir oktav pes bam teli. */
function grupSesi(y: Konum, sure: number, bam: number, tohum: number): Float32Array {
  const m = notaMidi(saz.akortlar![0].teller[y.tel])! + y.perde;
  const ses = notaSesi(m, sure, SR, "baglama", 0.5, tohum);
  if (!BAM[y.tel] || !bam) return ses;
  const pes = notaSesi(m - 12, sure, SR, "bas", 0.5 * bam, tohum + 7);
  return ses.map((v, i) => (v + pes[i]) / (1 + bam));
}

/** Planı sazda çalınmış gibi üretir, telefonun yaptığı gibi dinleyip puanlar: doğru sayılan nota sayısı. */
function dogruSayisi(p: Plan, yerler: (Konum | null)[], bam: number): number {
  const b = 60 / p.tempo;
  const t0 = T_BAS + 1 + p.sayim * b;
  const y = new Float32Array(Math.ceil((3 + (p.sayim + p.vurusSayisi) * b) * SR));
  const orada = (t: number) => Math.round((t - T_BAS + GECIKME) * SR);
  const tiklar = Array.from({ length: p.sayim }, (_, i) => t0 - (p.sayim - i) * b);
  for (const c of tiklar) ekle(y, tikSesi(SR, false, 0.25), orada(c));
  p.notalar.forEach((n, i) => {
    if (n.midi != null) ekle(y, grupSesi(yerler[i]!, Math.max(0.2, n.sure * b * 0.95), bam, 31 + i), orada(t0 + n.t * b + ((i * 37) % 7) * 0.008 - 0.024));
  });
  let tohum = 99;
  for (let i = 0; i < y.length; i++) {
    tohum = (tohum * 1664525 + 1013904223) >>> 0;
    y[i] += 0.002 * ((tohum / 0xffffffff) * 2 - 1);
  }
  const c = new Cozumleyici(enstrumanAyari(enAlt, enUst));
  c.kayitBaslat();
  for (let i = 0; i < y.length; i += ADIM) c.ekle(y.subarray(i, Math.min(y.length, i + ADIM)), T_BAS + i / SR);
  c.kayitBitir();
  const s = degerlendir(p, { kareler: c.kareler, ses: c.ses, sesN: c.sesN, sesT0: c.sesT0, t0, tiklar, gecikme: null }, { enst: saz, dil: "tr", ad: "solfej" });
  return s.isaretler!.filter((x) => x === "dogru").length;
}

describe("bağlama", () => {
  it("orta tel alt telin beşlisi altında, üst tel tam sesi altında; dinleme aralığı bam teline iner", () => {
    const [alt, orta, ust] = saz.akortlar![0].teller.map((n) => notaMidi(n)!);
    expect(alt - orta).toBe(7);
    expect(alt - ust).toBe(2);
    expect(enAlt).toBe(ust - 12);
    expect(enUst).toBeGreaterThanOrEqual(alt + 12);
  });

  it("notalar kendi sesinin çıktığı telde gösterilir", () => {
    // La'dan pes notalar orta telde, La ve üstü alt telde: oktavı yanlış bir tel gösterilmez.
    for (const d of dersleri(k, "baglama"))
      for (const a of d.adimlar) {
        const h = a.hedef;
        const liste = h?.notalar ? notalar(h.notalar) : [];
        konumlar(liste, saz, h?.konum).forEach((y, i) => {
          if (y && liste[i]! < 55) expect(y.tel, `${d.id}: ${a.baslik}`).toBe(1);
          if (y && liste[i]! >= 57) expect(y.tel, `${d.id}: ${a.baslik}`).toBe(0);
        });
      }
  });

  it("gerçek sazı (bam telli) doğru duyar", () => {
    const cal = (n: string, tempo: number, sureler?: string) => planKur({ tur: "nota", baslik: "", anlatim: "", hedef: { notalar: n, tempo, sureler } } as never, saz, k)!;
    const ALT = "A3 B3 C4 D4 C4 B3 A3";
    const ORTA = "D3 E3 F3 E3 D3";
    const SEKIZLIK = "A3 A3 B3 B3 C4 C4 D4 D4 C4 C4 B3 B3 A3 A3";
    for (const bam of [0, 0.6, 1.2]) {
      expect(dogruSayisi(cal(ALT, 60), konumlar(notalar(ALT), saz), bam), `alt tel, bam ${bam}`).toBe(7);
      expect(dogruSayisi(cal(ORTA, 60), konumlar(notalar(ORTA), saz), bam), `orta tel, bam ${bam}`).toBe(5);
      const s = cal(SEKIZLIK, 70, Array(14).fill("0.5").join(" "));
      expect(dogruSayisi(s, konumlar(notalar(SEKIZLIK), saz), bam), `sekizlik, bam ${bam}`).toBeGreaterThanOrEqual(12);
    }
  }, 60000);
});
