import { describe, expect, it } from "vitest";
import { olcek } from "../src/cekirdek/yardimci";
import { desenMi } from "../src/icerik/tipler";

describe("olcek", () => {
  it("uzun kenarı sınıra indirir, oranı korur", () => {
    expect(olcek(4032, 3024, 1600)).toEqual([1600, 1200]);
    expect(olcek(3024, 4032, 1600)).toEqual([1200, 1600]);
  });
  it("küçük resmi büyütmez", () => {
    expect(olcek(800, 600, 1600)).toEqual([800, 600]);
  });
  it("bozuk boyutta sıfır döner", () => {
    expect(olcek(0, 600, 1600)).toEqual([0, 0]);
    expect(olcek(Number.NaN, 600, 1600)).toEqual([0, 0]);
  });
});

describe("desen tarifleri", () => {
  it("desen kimliği ya da alanıyla tanınır", () => {
    expect(desenMi({ id: "desen-abc123def456" })).toBe(true);
    expect(desenMi({ id: "x", desen: true })).toBe(true);
    expect(desenMi({ id: "menemen" })).toBe(false);
  });
});
