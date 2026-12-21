import { describe, expect, it } from "vitest";
import { GECE_ZEMIN, GUNDUZ_ZEMIN, VARSAYILAN_VURGU, karsitlik, vurguRenkleri } from "../src/cekirdek/yardimci";

import veri from "../../web/tarifler.json";

// Katalogdaki her tarif rengi iki görünümde de okunur kalmalı (WCAG AA 4,5:1).
const katalog = veri as unknown as { tarifler: { id: string; renk?: string }[] };
const renkler = [VARSAYILAN_VURGU, ...katalog.tarifler.map((t) => t.renk ?? VARSAYILAN_VURGU)];
const TERS = "#FFFDF9";
const enAz = (renk: string, zeminler: string[]) => Math.min(...zeminler.map((z) => karsitlik(renk, z)));

describe("tarif vurgu renkleri", () => {
  it("gündüz: dolgu üstündeki yazı ve vurgu yazısı okunur", () => {
    for (const renk of renkler) {
      const v = vurguRenkleri(renk, false);
      expect(karsitlik(v.vurgu, TERS), `${renk} dolgu`).toBeGreaterThanOrEqual(4.5);
      expect(enAz(v.yazi, [GUNDUZ_ZEMIN, TERS, v.zemin]), `${renk} yazı`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gece: dolgu üstündeki yazı ve vurgu yazısı okunur", () => {
    for (const renk of renkler) {
      const v = vurguRenkleri(renk, true);
      expect(karsitlik(v.vurgu, TERS), `${renk} dolgu`).toBeGreaterThanOrEqual(4.5);
      expect(enAz(v.yazi, [GECE_ZEMIN, "#211B16", v.zemin]), `${renk} yazı`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("yeterince koyu renk olduğu gibi kalır", () => {
    expect(vurguRenkleri("#7A2E2A").vurgu).toBe("#7A2E2A");
    expect(vurguRenkleri("zzz").vurgu).toBe(vurguRenkleri(VARSAYILAN_VURGU).vurgu);
  });
});
