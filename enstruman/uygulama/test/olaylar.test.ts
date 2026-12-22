// Vuruş anları: akı tepeleri. Dizi 16 ms'lik kareler; akı ve enerji elle kurulur.
import { describe, expect, it } from "vitest";
import { tepeler } from "../src/muzik/olaylar";

const N = 300;
/** Düz boş akı; verilen karelere tepe konur. */
function akiKur(tepe: Record<number, number>): Float32Array {
  const x = new Float32Array(N).fill(0.3);
  for (const [i, v] of Object.entries(tepe)) x[+i] = v;
  return x;
}
/** Verilen karelerde yükselip sönen enerji (tel tınlaması): [kare, düzey]. */
function enerjiKur(vurus: [number, number][], sonme = 0.995): Float32Array {
  const e = new Float32Array(N).fill(0.0005);
  let d = 0;
  for (let i = 0; i < N; i++) {
    const v = vurus.find(([k]) => k === i);
    d = v ? Math.max(d, v[1]) : d * sonme;
    e[i] = Math.max(e[i], d);
  }
  return e;
}

describe("vuruş anları", () => {
  it("vuruştan az önceki zayıf tepe asıl vuruşu yutmaz", () => {
    const x = akiKur({ 40: 20, 90: 2, 100: 20, 160: 20 });
    expect(tepeler(x, 0, N, { enAzAraKare: 28 })).toEqual([40, 100, 160]);
    // Vuruşun ardından gelen zayıf tepe ayrı vuruş sayılmaz.
    expect(tepeler(akiKur({ 40: 20, 52: 5, 100: 20 }), 0, N, { enAzAraKare: 28 })).toEqual([40, 100]);
  });
  it("tel tınlarken gelen yumuşak vuruş: telli çalgıda sayılır, yayda sayılmaz", () => {
    const x = akiKur({ 40: 20, 100: 12, 160: 20 });
    const enerji = enerjiKur([[40, 0.3], [160, 0.4]]); // 100. karede enerji artmıyor
    expect(tepeler(x, 0, N, { enAzAraKare: 10, enerji, gucluPay: 0.4 })).toEqual([40, 100, 160]);
    expect(tepeler(x, 0, N, { enAzAraKare: 10, enerji })).toEqual([40, 160]);
    // Tını dalgalanması (olağan vuruşun beşte biri) telli çalgıda da vuruş değildir.
    expect(tepeler(akiKur({ 40: 20, 100: 4, 160: 20 }), 0, N, { enAzAraKare: 10, enerji, gucluPay: 0.4 })).toEqual([40, 160]);
  });
  it("boştaki hışırtı vuruş sayılmaz", () => {
    const x = akiKur({ 40: 20, 250: 8 });
    const enerji = enerjiKur([[40, 0.3]], 0.9);
    enerji[251] = 0.0009; // hışırtı: enerji neredeyse iki kat ama gürültü tabanına yakın
    expect(tepeler(x, 0, N, { enerji, enAzEnerji: 0.00125 })).toEqual([40]);
  });
});
