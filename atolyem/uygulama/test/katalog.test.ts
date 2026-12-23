import { describe, expect, it } from "vitest";
import { semaCikar } from "../src/icerik/sema";
import { projeFoto, projeGorseli } from "../src/icerik/gorseller";
import { yeniMi, type Proje } from "../src/icerik/tipler";

import veri from "../../web/projeler.json";

const projeler = veri.projeler as Proje[];
const gun = (s: string) => new Date(`${s}T12:00:00`).getTime();

describe("proje kataloğu", () => {
  it("kimlikler tekil, her projede adım ve malzeme var", () => {
    const kimlikler = projeler.map((p) => p.id);
    expect(new Set(kimlikler).size).toBe(kimlikler.length);
    for (const p of projeler) {
      expect(p.adimlar.length, p.id).toBeGreaterThan(0);
      expect(p.malzemeler.length, p.id).toBeGreaterThan(0);
      for (const a of p.adimlar) expect(a.baslik && a.anlatim, `${p.id}: ${a.baslik}`).toBeTruthy();
      if (p.eklendi) expect(p.eklendi, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("ilk ders projesi listenin başında kalır", () => {
    expect(projeler[0].id).toBe("tig-ilk-adim");
  });
  it("yılbaşı yıldızının şeması: 10 sık iğne ve 4 zincir; kol adımlarında şema yok", () => {
    const p = projeler.find((x) => x.id === "tig-yilbasi-yildizi")!;
    expect(semaCikar(p.adimlar[1], p.id)).toMatchObject({ birim: ["sik"], tekrar: 10 });
    expect(semaCikar(p.adimlar[2], p.id)).toMatchObject({ birim: ["zincir"], tekrar: 4 });
    expect(semaCikar(p.adimlar[3], p.id)).toBeNull();
    expect(semaCikar(p.adimlar[4], p.id)).toBeNull();
  });
});

describe("yeni etiketi", () => {
  it("eklendiği günden 14 gün boyunca yeni", () => {
    const p = { eklendi: "2026-12-20" };
    expect(yeniMi(p, gun("2026-12-20"))).toBe(true);
    expect(yeniMi(p, gun("2027-01-02"))).toBe(true);
    expect(yeniMi(p, gun("2027-01-04"))).toBe(false);
    expect(yeniMi(p, gun("2026-12-19"))).toBe(false);
  });
  it("tarih yoksa ya da bozuksa yeni değil", () => {
    expect(yeniMi({}, gun("2026-12-20"))).toBe(false);
    expect(yeniMi({ eklendi: "20.12.2026" }, gun("2026-12-20"))).toBe(false);
  });
});

describe("proje fotoğrafı", () => {
  it("paketli kesim sahneye, kişisel kare doğrudan karta gelir", () => {
    const p = { id: "amigurumi-cilek", foto: true };
    expect(projeGorseli(p)).toEqual({ kesim: true, kaynak: expect.stringMatching(/amigurumi-cilek\.webp/) });
    expect(projeGorseli(p, "kare")).toEqual({ kesim: false, kaynak: "kare" });
  });
  it("kesimsiz katalog ve kişisel desen fotoğrafları sahneye girmez", () => {
    expect(projeGorseli({ id: "sashiko-onarim", foto: true })).toEqual({ kesim: false, kaynak: "/projeler/sashiko-onarim.jpg" });
    expect(projeGorseli({ id: "yeni" })).toEqual({ kesim: false, kaynak: null });
    expect(projeGorseli({ id: "desen", desen: true }, "kapak")).toEqual({ kesim: false, kaynak: "kapak" });
  });
  it("paketteki fotoğraf önce gelir", () => {
    expect(projeFoto({ id: "tig-ilk-adim" })).toMatch(/tig-ilk-adim/);
  });
  it("pakette yoksa ve foto: true ise sunucudan, değilse desen", () => {
    expect(projeFoto({ id: "yeni-proje", foto: true })).toBe("/projeler/yeni-proje.jpg");
    expect(projeFoto({ id: "yeni-proje" })).toBeNull();
  });
});
