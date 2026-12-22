import { afterEach, describe, expect, it } from "vitest";
import { ilkBuyuk } from "../src/cekirdek/yardimci";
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
