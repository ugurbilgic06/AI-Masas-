import { describe, expect, it } from "vitest";
import { GECE_ZEMIN, GUNDUZ_ZEMIN, VARSAYILAN_VURGU, karsitlik, vurguRenkleri } from "../src/cekirdek/yardimci";

import veri from "../../web/tarifler.json";

// Katalogdaki her tarif rengi iki görünümde de okunur kalmalı (WCAG AA 4,5:1).
const katalog = veri as unknown as { tarifler: { id: string; renk?: string }[] };
const renkler = [VARSAYILAN_VURGU, "#B93E29", ...katalog.tarifler.map((t) => t.renk ?? VARSAYILAN_VURGU)];
const TERS = "#FFF7E9";
const enAz = (renk: string, zeminler: string[]) => Math.min(...zeminler.map((z) => karsitlik(renk, z)));

describe("tarif vurgu renkleri", () => {
  it("gündüz: dolgu üstündeki yazı ve vurgu yazısı okunur", () => {
    for (const renk of renkler) {
      const v = vurguRenkleri(renk, false);
      expect(enAz(v.vurgu, [TERS, "#FFFDF9"]), `${renk} dolgu`).toBeGreaterThanOrEqual(4.5);
      expect(enAz(v.yazi, [GUNDUZ_ZEMIN, "#FBF7F0", TERS, "#FFFDF9", v.zemin]), `${renk} yazı`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gece: dolgu üstündeki yazı ve vurgu yazısı okunur", () => {
    for (const renk of renkler) {
      const v = vurguRenkleri(renk, true);
      expect(enAz(v.vurgu, [TERS, "#FFFDF9"]), `${renk} dolgu`).toBeGreaterThanOrEqual(4.5);
      expect(enAz(v.yazi, [GECE_ZEMIN, "#16120E", "#30211D", "#211B16", v.zemin]), `${renk} yazı`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("yeterince koyu renk olduğu gibi kalır", () => {
    expect(vurguRenkleri("#7A2E2A").vurgu).toBe("#7A2E2A");
    expect(vurguRenkleri("zzz").vurgu).toBe(vurguRenkleri(VARSAYILAN_VURGU).vurgu);
  });
});

it("Şefin Mutfağı metinleri açık, koyu ve sabit renkli yüzeylerde okunur", () => {
  for (const [yazi, ...zemin] of [
    ["#A33321", "#FFF9EF", "#F8E1CD", "#F2E8DA"],
    ["#FFB294", "#211815", "#4B3126", "#40302A"],
    ["#634E43", "#FFF9EF", "#F8E1CD", "#F2E8DA"],
    ["#D3BDAE", "#211815", "#4B3126", "#40302A"],
    [TERS, "#A33320", "#9B301F", "#301A14", "#211411"],
    ["#FFC3A9", "#301A14"],
    ["#FFDBC2", "#54322A"],
  ]) expect(enAz(yazi, zemin), yazi).toBeGreaterThanOrEqual(4.5);
});

it("abonelik yönetimi, mola uyarısı, şef odağı ve koyu ilerleme zeminden ayrılır", () => {
  expect(karsitlik(TERS, "#8D2B1B")).toBeGreaterThanOrEqual(4.5);
  expect(karsitlik("#FFD38B", "#211713")).toBeGreaterThanOrEqual(4.5);
  expect(karsitlik(TERS, "#9B301F")).toBeGreaterThanOrEqual(3);
  expect(karsitlik("#AE998C", "#40302A")).toBeGreaterThanOrEqual(3);
});
