import { describe, expect, it } from "vitest";
import { hareketVar } from "../src/okuma/hareket";

const N = 32 * 18;
const duz = (deger: number) => new Uint8Array(N).fill(deger);
// Hafif kamera gürültüsü: her hücrede ±2
const gurultulu = (deger: number, tohum = 1) => {
  let t = tohum;
  return Uint8Array.from({ length: N }, () => {
    t = (t * 1103515245 + 12345) % 2147483648;
    return deger + ((t >> 16) % 5) - 2;
  });
};

describe("hareket algılama", () => {
  it("eşik 0 ya da önceki resim yoksa her kare gider", () => {
    expect(hareketVar(duz(100), duz(100), 0)).toBe(true);
    expect(hareketVar(null, duz(100), 3)).toBe(true);
    expect(hareketVar(duz(100), null, 3)).toBe(true);
    expect(hareketVar(duz(100), new Uint8Array(10), 3)).toBe(true);
  });
  it("durgun görüntü ve kamera gürültüsü hareket sayılmaz", () => {
    expect(hareketVar(duz(120), duz(120), 3)).toBe(false);
    expect(hareketVar(gurultulu(120, 1), gurultulu(120, 7), 3)).toBe(false);
  });
  it("ışığın genel olarak değişmesi hareket sayılır", () => {
    expect(hareketVar(duz(120), duz(126), 3)).toBe(true);
  });
  it("küçük ama belirgin değişim (tığ ucu, parmak) hareket sayılır", () => {
    const b = duz(120);
    for (let i = 0; i < 6; i++) b[200 + i] = 180; // 6 hücre (%1)
    expect(hareketVar(duz(120), b, 3)).toBe(true);
  });
  it("tek tük belirgin hücre (yansıma, toz) hareket sayılmaz", () => {
    const b = duz(120);
    b[10] = 200;
    b[300] = 40;
    expect(hareketVar(duz(120), b, 3)).toBe(false);
  });
});
