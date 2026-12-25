import { describe, expect, it } from "vitest";
import { usMetin, usYazim } from "../src/icerik/yazim";
import atolyeler from "../../web/atolyeler.json";
import akis from "../../web/akis.json";
import nakis from "../../web/atolyeler/nakis.en.json";
import boncuk from "../../web/atolyeler/boncuk.en.json";
import kil from "../../web/atolyeler/kil.en.json";
import uygulamadaki from "../src/icerik/yazim.ts?raw";
import sunucudaki from "../../sunucu/worker.js?raw";

/** Çeviri satırları; TypeScript'e özgü tür notları çıkarılmış. */
const satirlar = (s: string) => s.match(/const US_YAZIM[^\n]*\[\n([\s\S]*?)\n\];/)?.[1].replace(/\((\{[^}]*\}) as Record<string, string>\)/g, "$1");

describe("ABD yazımı", () => {
  it("uygulamadaki liste sunucudakinin aynısı", () => {
    expect(satirlar(uygulamadaki)).toBeTruthy();
    expect(satirlar(uygulamadaki)).toBe(satirlar(sunucudaki));
    const atla = /const US_ATLA = new Set\((\[.*\])\);/;
    expect(uygulamadaki.match(atla)?.[1]).toBe(sunucudaki.match(atla)?.[1]);
  });

  it("metinler çevrilir, kimlikler kalır", () => {
    expect(usMetin("Beads and jewellery, centre bead, grey colour")).toBe("Beads and jewelry, center bead, gray color");
    expect(usYazim({ id: "grey-colour", ad_en: "Colour", ne: ["jewellery"], raflar: [{ id: "centre", baslik: "Centre" }] })).toEqual({
      id: "grey-colour",
      ad_en: "Color",
      ne: ["jewellery"],
      raflar: [{ id: "centre", baslik: "Center" }],
    });
  });

  it("paketteki İngilizce metinlerde İngiliz yazımı kalmaz", () => {
    // Yalnız uygulamanın gösterdiği İngilizce alanlar: _en ile bitenler ve İngilizce kataloglar.
    const en = (v: unknown, ad = ""): unknown =>
      Array.isArray(v) ? v.map((x) => en(x, ad)) : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => (typeof x === "string" && !k.endsWith("_en") ? "" : en(x, k))) : v;
    const metin = JSON.stringify([en(usYazim(atolyeler)), en(usYazim(akis)), usYazim(nakis), usYazim(boncuk), usYazim(kil)]);
    expect(metin.match(/[a-z]*(?:jeweller|colour|centre|grey|favour|aluminium)[a-z]*/gi) ?? []).toEqual([]);
  });
});
