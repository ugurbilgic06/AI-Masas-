import { describe, expect, it } from "vitest";
import { kapak, kartEtiketi, kartIsaretleri, kartSeridi, satirlaraBol } from "../src/tasarim/paylasimKarti";
import { ISARETLER } from "../src/tasarim/simgeler";
import type { Proje } from "../src/icerik/tipler";

import veri from "../../web/projeler.json";
import atolyeler from "../../web/atolyeler.json";

const projeler = veri.projeler as Proje[];
const olc = (s: string) => s.length * 10;

describe("paylaşım kartı", () => {
  it("başlığı en çok iki satıra böler, sığmazsa null döner", () => {
    expect(satirlaraBol("Bardak altı", olc, 200)).toEqual(["Bardak altı"]);
    expect(satirlaraBol("Büyükanne karesi", olc, 100)).toEqual(["Büyükanne", "karesi"]);
    expect(satirlaraBol("Çok uzun bir proje adı burada", olc, 100)).toBeNull();
    expect(satirlaraBol("Amigurumiçilekçiklerimiz", olc, 100)).toBeNull();
  });

  it("fotoğrafı kutuyu dolduracak biçimde ortadan kırpar", () => {
    // Dikey kare (720×1280) yataya yakın kutuya: üstten ve alttan kırpılır
    const k = kapak(720, 1280, 952, 840);
    expect(k.x).toBeCloseTo(0);
    expect(k.gen).toBeCloseTo(720);
    expect(k.yuk / k.gen).toBeCloseTo(840 / 952);
    expect(k.y).toBeCloseTo((1280 - k.yuk) / 2);
    // Yatay fotoğraf dikey kutuya: yanlardan kırpılır
    const y = kapak(4000, 3000, 900, 1000);
    expect(y.y).toBeCloseTo(0);
    expect(y.yuk).toBeCloseTo(3000);
    expect(y.x).toBeCloseTo((4000 - 2700) / 2);
  });

  it("etiket projenin durumunu söyler", () => {
    expect(kartEtiketi(true, 10, 10)).toBe("BİTİRDİM");
    expect(kartEtiketi(false, 4, 10)).toBe("ATÖLYEMDE · 4/10 ADIM");
    expect(kartEtiketi(false, 0, 0)).toBe("ATÖLYEMDE");
  });

  it("her proje için şerit işaretleri çıkar", () => {
    for (const p of projeler) {
      const is = kartIsaretleri(p);
      expect(is).toHaveLength(17);
      for (const x of is) expect(Object.keys(ISARETLER)).toContain(x);
    }
    const sis = projeler.find((p) => p.id.startsWith("sis-"))!;
    expect(kartIsaretleri({ ...sis, adimlar: [] }).slice(0, 4)).toEqual(["duz", "duz", "ters", "ters"]);
  });

  it("örgü dışındaki işlerin kartında tığ ve şiş işareti çıkmaz", () => {
    const p = projeler.find((x) => x.id === "tig-ilk-adim")!;
    expect(kartSeridi(p)).toEqual(kartIsaretleri(p).map((i) => ISARETLER[i]));
    const orgu = Object.values(ISARETLER).map((x) => JSON.stringify(x));
    for (const { id } of atolyeler.atolyeler.filter((a) => a.id !== "orgu" && a.durum !== "kapali")) {
      const s = kartSeridi({ ...p, atolye: id });
      expect(s.length, id).toBeGreaterThan(1);
      for (const x of s) expect(orgu, id).not.toContain(JSON.stringify(x));
    }
  });
});
