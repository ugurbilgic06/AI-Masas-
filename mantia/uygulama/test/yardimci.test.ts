import { afterEach, describe, expect, it } from "vitest";
import { ilkBuyuk, numaralar } from "../src/cekirdek/yardimci";
import { dilKur } from "../src/dil/dil";

afterEach(() => dilKur("en", {}));

describe("bölüm başlığı", () => {
  it("büyük harfle başlar, kalanı değişmez", () => {
    expect(ilkBuyuk("a small ring")).toBe("A small ring");
    expect(ilkBuyuk("The Quiet pour")).toBe("The Quiet pour");
    expect(ilkBuyuk("élan au bord")).toBe("Élan au bord");
    expect(ilkBuyuk("三个圆圈")).toBe("三个圆圈");
    expect(ilkBuyuk("")).toBe("");
  });
  it("Türkçede i, İ olur; Gürcücede harf değişmez", () => {
    dilKur("tr", {});
    expect(ilkBuyuk("iki kuş")).toBe("İki kuş");
    dilKur("ka", {});
    expect(ilkBuyuk("პატარა ბეჭედი")).toBe("პატარა ბეჭედი");
  });
});

describe("cümledeki telefon numaraları", () => {
  it("numarayı ayırır, iki haneli sayıyı metin bırakır", () => {
    expect(numaralar("Text 988, or call 116 123 (24 hours).")).toEqual([
      ["Text ", null],
      ["988", "988"],
      [", or call ", null],
      ["116 123", "116123"],
      [" (", null],
      ["24", null],
      [" hours).", null],
    ]);
    expect(numaralar("「0120-279-338（24時間）」").filter(([, n]) => n)).toEqual([["0120-279-338", "0120279338"]]);
  });
  it("numarasız cümleye dokunmaz", () => {
    expect(numaralar("Call for help.")).toEqual([["Call for help.", null]]);
  });
});
