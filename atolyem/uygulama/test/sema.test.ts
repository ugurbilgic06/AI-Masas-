import { describe, expect, it } from "vitest";
import { semaCikar, semaPencere, serit } from "../src/icerik/sema";
import type { Proje } from "../src/icerik/tipler";

import veri from "../../web/projeler.json";

const projeler = veri.projeler as Proje[];
const adim = (id: string, n: number) => {
  const p = projeler.find((x) => x.id === id)!;
  return semaCikar(p.adimlar[n - 1], id);
};

describe("örgü şeması", () => {
  it("arttırma turlarını ve tekrar sayısını çıkarır", () => {
    expect(adim("amigurumi-cilek", 4)).toEqual({ birim: ["sik", "sik", "sik", "artir"], tekrar: 3, okunus: "3 sık, 1 arttırma" });
    expect(adim("amigurumi-top", 3)).toMatchObject({ birim: ["artir"], tekrar: 6 });
    expect(adim("amigurumi-top", 7)).toMatchObject({ birim: ["sik", "sik", "eksilt"], tekrar: 6 });
    expect(adim("amigurumi-cilek", 8)).toMatchObject({ birim: ["sik", "eksilt"], tekrar: 6 });
  });
  it("çubuk iğneli bardak altını okur", () => {
    expect(adim("tig-bardak-alti", 3)).toMatchObject({ birim: ["cubuk"], tekrar: 12 });
    expect(adim("tig-bardak-alti", 4)).toMatchObject({ birim: ["artir"], tekrar: 12, okunus: "her ilmeğe 2 çubuk" });
    expect(adim("tig-bardak-alti", 5)).toMatchObject({ birim: ["cubuk", "artir"], tekrar: 12 });
    expect(adim("tig-bardak-alti", 6)).toMatchObject({ birim: ["sik"], tekrar: 36 });
  });
  it("zincir ve sık iğne sıralarını okur", () => {
    expect(adim("tig-ilk-adim", 3)).toMatchObject({ birim: ["zincir"], tekrar: 15 });
    expect(adim("tig-ilk-adim", 4)).toMatchObject({ birim: ["sik"], tekrar: 14 });
    expect(adim("tig-ilk-adim", 6)).toMatchObject({ birim: ["sik"], tekrar: 14 });
    expect(adim("amigurumi-cilek", 1)).toMatchObject({ birim: ["sik"], tekrar: 6 });
  });
  it("şişte düz, ters ve lastik örgüyü ayırır", () => {
    expect(adim("sis-ilk-orgu", 4)).toMatchObject({ birim: ["duz"], tekrar: 20 });
    expect(adim("sis-lastik-orgu", 3)).toMatchObject({ birim: ["ters"], tekrar: 20 });
    expect(adim("sis-lastik-orgu", 5)).toMatchObject({ birim: ["duz", "ters"], tekrar: 10 });
    expect(adim("sis-lastik-orgu", 6)).toMatchObject({ birim: ["duz", "ters"], tekrar: null });
  });
  it("anlamadığı adımda şema vermez", () => {
    expect(adim("tig-ilk-adim", 1)).toBeNull();
    expect(adim("amigurumi-top", 1)).toBeNull();
    expect(adim("sis-ilk-orgu", 2)).toBeNull();
    expect(adim("sis-lastik-orgu", 7)).toBeNull();
    expect(adim("tig-buyukanne-karesi", 2)).toBeNull();
    expect(adim("amigurumi-cilek", 10)).toBeNull();
  });
  it("şerit birimi bozmadan kısaltır", () => {
    const s = adim("amigurumi-cilek", 4)!;
    expect(serit(s, 10)).toEqual(["sik", "sik", "sik", "artir", "sik", "sik", "sik", "artir"]);
    expect(serit(adim("tig-ilk-adim", 3)!, 10)).toHaveLength(10);
  });
  it("sayaca göre sıradaki ilmeği bulur", () => {
    const cilek = adim("amigurumi-cilek", 4)!; // 3 sık, 1 arttırma × 3 = 15 ilmek
    expect(semaPencere(cilek).simdi).toBe(-1);
    expect(semaPencere(cilek, 0).simdi).toBe(0);
    expect(semaPencere(cilek, 3).simdi).toBe(3); // sıradaki arttırma
    expect(semaPencere(cilek, 4).simdi).toBe(3); // arttırmanın ilk ilmeği yapıldı
    expect(semaPencere(cilek, 7).simdi).toBe(6);
    expect(semaPencere(cilek, 12).simdi).toBe(6); // pencere bir birim kaydı
    expect(semaPencere(cilek, 15).simdi).toBe(8); // tur bitti
    const sira = adim("tig-ilk-adim", 4)!; // 14 sık
    expect(semaPencere(sira, 2).simdi).toBe(2);
    expect(semaPencere(sira, 8).simdi).toBe(4); // pencere sona dayandı
    expect(semaPencere(sira, 13).simdi).toBe(9);
    expect(semaPencere(sira, 14).simdi).toBe(10);
  });
});
