import { describe, expect, it } from "vitest";
import { davetKoduTemizle } from "../src/cekirdek/yardimci";

describe("davet kodu", () => {
  it("büyük harfe çevirir, boşluk ve işaretleri atar", () => {
    expect(davetKoduTemizle(" k7m-2qx ")).toBe("K7M2QX");
  });
  it("Türkçe klavyedeki i ve ı harflerini I yapar (kodlarda I yok, eşleşmez)", () => {
    expect(davetKoduTemizle("abcdei")).toBe("ABCDEI");
    expect(davetKoduTemizle("abcdeı")).toBe("ABCDEI");
  });
  it("en çok 6 karakter alır", () => {
    expect(davetKoduTemizle("ABCDEFGH")).toBe("ABCDEF");
  });
});
