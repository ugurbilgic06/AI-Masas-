import { describe, expect, it } from "vitest";
import { BEKLERKEN, SesBirikimi } from "../src/ders/birikim";

const parca = (n: number) => new Uint8Array([n]).buffer;
const sayilar = (p: ArrayBuffer[]) => p.map((x) => new Uint8Array(x)[0]);

describe("hoca yokken söylenenler", () => {
  it("söz, başından önceki yarım saniyeyle ve sırasıyla verilir", () => {
    const b = new SesBirikimi();
    for (let i = 0; i < 100; i++) b.ekle(parca(i), i >= 60 && i < 80);
    const p = sayilar(b.al());
    expect(p[0]).toBe(55);
    expect(p.at(-1)).toBe(99);
    expect(p).toHaveLength(45);
  });

  it("konuşulmadıysa ya da tek bir tıkırtı duyulduysa boş döner", () => {
    const b = new SesBirikimi();
    for (let i = 0; i < 40; i++) b.ekle(parca(i), i === 5 || i === 6);
    expect(b.soz).toBe(false);
    expect(b.al()).toEqual([]);
  });

  it("hoca beklerken yalnız son iki saniye tutulur; eski gürültü söze karışmaz", () => {
    const b = new SesBirikimi();
    for (let i = 0; i < 100; i++) b.ekle(parca(i), i < 10 || i > 96, BEKLERKEN);
    for (let i = 100; i < 110; i++) b.ekle(parca(i), true);
    const p = sayilar(b.al());
    expect(p[0]).toBe(92);
    expect(p.at(-1)).toBe(109);
  });

  it("verince boşalır; çok uzun sözün sonu tutulur", () => {
    const b = new SesBirikimi();
    for (let i = 0; i < 200; i++) b.ekle(parca(i), true);
    const p = sayilar(b.al());
    expect(p).toHaveLength(150);
    expect(p.at(-1)).toBe(199);
    expect(b.al()).toEqual([]);
  });
});
