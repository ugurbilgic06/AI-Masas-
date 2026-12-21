import { describe, expect, it } from "vitest";
import { OktavKilidi, telBul } from "../src/muzik/akort";
import { notaMidi } from "../src/muzik/nota";
import katalog from "../../web/enstrumanlar.json";

const M = (s: string) => s.split(" ").map((n) => notaMidi(n)!);
const GITAR = M("E2 A2 D3 G3 B3 E4");
const BAS = M("E1 A1 D2 G2");
const KEMAN = M("G3 D4 A4 E5");

describe("akort aleti: duyulan perde hangi tel", () => {
  it("iki yarım ses pes kalın Mi teli, Re teli akortlu sanılmaz", () => {
    expect(telBul(notaMidi("D2")!, GITAR)).toEqual({ tel: 0, fark: -2 });
    expect(telBul(notaMidi("C2")!, GITAR)).toEqual({ tel: 0, fark: -4 });
    expect(telBul(notaMidi("C1")!, BAS)).toEqual({ tel: 0, fark: -4 });
    expect(telBul(notaMidi("F3")!, KEMAN)).toEqual({ tel: 0, fark: -2 });
  });

  it("fazla gerilmiş Re teli, kalın Mi teli akortlu sanılmaz", () => {
    expect(telBul(notaMidi("E3")!, GITAR)).toEqual({ tel: 2, fark: 2 });
  });

  it("akortlu teller kendi telini bulur (bütün katalog)", () => {
    let n = 0;
    for (const e of katalog.enstrumanlar as { id: string; akortlar?: { id: string; teller: string[]; oktavsiz?: boolean }[] }[])
      for (const a of e.akortlar ?? []) {
        const teller = a.teller.map((x) => notaMidi(x)!);
        teller.forEach((m, i) => {
          const k = telBul(m, teller, { oktavsiz: a.oktavsiz })!;
          expect(Math.abs(k.fark), `${e.id} ${a.id} ${a.teller[i]}`).toBeLessThan(0.001);
          if (!a.oktavsiz) expect(teller[k.tel], `${e.id} ${a.id} ${a.teller[i]}`).toBe(m);
          n++;
        });
      }
    expect(n).toBeGreaterThan(40);
  });

  it("en ince telin çok üstündeki ses oktavı katlanarak bağlanır", () => {
    expect(telBul(notaMidi("E5")!, GITAR)).toEqual({ tel: 5, fark: 0 });
    expect(telBul(notaMidi("B4")!, GITAR)).toEqual({ tel: 4, fark: 0 });
    expect(telBul(notaMidi("F4")!, GITAR)).toEqual({ tel: 5, fark: 1 });
  });

  it("dokunulan tel tek başına ölçülür", () => {
    expect(telBul(notaMidi("F#2")!, GITAR, { tel: 1 })).toEqual({ tel: 1, fark: -3 });
    // Oktav tiz okuma katlanır; çok pes okuma katlanmaz (gevşek tele "gevşet" denmez).
    expect(telBul(notaMidi("E3")!, GITAR, { tel: 0 })).toEqual({ tel: 0, fark: 0 });
    expect(telBul(notaMidi("B2")!, GITAR, { tel: 4 })).toEqual({ tel: 4, fark: -12 });
    expect(telBul(60, GITAR, { tel: 9 })).toBeNull();
  });

  it("bağlamada oktav teli aynı tel sayılır", () => {
    const alt = notaMidi("A2")!;
    expect(telBul(alt + 12, [alt, alt + 5, alt - 2], { oktavsiz: true })).toEqual({ tel: 0, fark: 0 });
    expect(telBul(alt - 0.3, [alt, alt + 5, alt - 2], { oktavsiz: true })!.fark).toBeCloseTo(-0.3, 6);
  });

  it("tel bilgisi yoksa boş döner", () => {
    expect(telBul(60, [])).toBeNull();
  });
});

describe("akort aleti: sönen sesin oktavı", () => {
  const E1 = notaMidi("E1")!;

  it("sönerken bir oktav tiz okunan kareler düzeltilir", () => {
    const k = new OktavKilidi();
    for (let i = 0; i < 40; i++) expect(k.ekle(E1, 0.2 * 0.97 ** i)).toBe(E1);
    for (let i = 40; i < 120; i++) expect(k.ekle(E1 + 12.02, 0.2 * 0.97 ** i)).toBeCloseTo(E1 + 0.02, 6);
  });

  it("başta tek tük yanlış oktav çoğunluğu değiştirmez", () => {
    const k = new OktavKilidi();
    const cikan = Array.from({ length: 30 }, (_, i) => k.ekle(i % 5 === 3 ? E1 + 12 : E1, 0.1));
    expect(cikan.slice(5).every((m) => m === E1)).toBe(true);
  });

  it("yeni vuruşta oktav baştan belirlenir", () => {
    const k = new OktavKilidi();
    for (let i = 0; i < 60; i++) k.ekle(notaMidi("E2")!, 0.2 * 0.95 ** i);
    expect(k.ekle(notaMidi("E4")! - 12, 0.2)).toBe(notaMidi("E3")!);
  });

  it("burgu çevrilirken kayan perde izlenir", () => {
    const k = new OktavKilidi();
    let m = E1 - 3;
    for (let i = 0; i < 30; i++) k.ekle(m, 0.1);
    for (; m < E1 + 0.01; m += 0.05) expect(k.ekle(m, 0.1)).toBeCloseTo(m, 6);
    expect(k.ekle(E1 + 12, 0.1)).toBeCloseTo(E1, 1);
  });
});
