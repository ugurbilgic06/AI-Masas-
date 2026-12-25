// "Önündeki yıl" takvimi: aylar eksiksiz, günler kesin, saat bilinmiyorsa ev bilgisi yok.
import * as A from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { yilTakvimi, yilTakvimim, hazirYil } from "../src/gok/yil";
import { ACILAR, cisimBoylami, evBul, haritaHesapla } from "../src/gok/harita";
import { aciFarki } from "../src/gok/temel";

const harita = (saatBilinmiyor = false) => haritaHesapla({ an: new Date("1994-08-21T06:45:00Z"), enlem: 51.5074, boylam: -0.1278, saatBilinmiyor, evSistemi: "placidus" });
const BAS = new Date(2026, 11, 25);
const yer = (c: Parameters<typeof cisimBoylami>[0], d: Date) => cisimBoylami(c, A.MakeTime(d));

describe("önündeki yıl", () => {
  const h = harita();
  const y = yilTakvimi(h, BAS);
  const olaylar = y.aylar.flatMap((a) => a.olaylar);

  it("aylar bu aydan başlar, sırayla ve atlamadan gider", () => {
    expect(y.aylar.length).toBeGreaterThanOrEqual(12);
    y.aylar.forEach((a, i) => expect(a.bas.getTime()).toBe(new Date(2026, 11 + i, 1).getTime()));
    for (const a of y.aylar) {
      const t = a.olaylar.map((o) => o.an.getTime());
      expect(t).toEqual([...t].sort((p, q) => p - q));
      for (const o of a.olaylar) expect(o.an.getMonth()).toBe(a.bas.getMonth());
    }
  });

  it("transit günlerinde açı tamdır", () => {
    const t = olaylar.filter((o) => o.tur === "transit");
    expect(t.length).toBeGreaterThan(5);
    for (const o of t) {
      const nl = o.yt.natal === "asc" ? h.asc! : o.yt.natal === "mc" ? h.mc! : h.cisimler[o.yt.natal].boylam;
      const hedef = ACILAR.find((a) => a.tur === o.yt.tur)!.derece;
      for (const d of o.gunler) expect(Math.abs(aciFarki(yer(o.yt.transit, d), nl) - hedef)).toBeLessThan(0.01);
    }
  });

  it("ev girişi kesin andır: bir saat önce başka evdedir", () => {
    const e = olaylar.filter((o) => o.tur === "ev");
    expect(y.simdi.map((x) => x.cisim)).toEqual(["jupiter", "saturn"]);
    expect(e.length).toBeGreaterThan(0);
    for (const o of e) {
      expect(evBul(yer(o.cisim, o.an), h.evler!)).toBe(o.ev);
      expect(evBul(yer(o.cisim, new Date(o.an.getTime() - 3600e3)), h.evler!)).not.toBe(o.ev);
    }
  });

  it("2027 tutulmaları", () => {
    expect(olaylar.filter((o) => o.tur === "tutulma").map((o) => o.an.toISOString().slice(0, 10))).toEqual(["2027-02-06", "2027-02-20", "2027-07-18", "2027-08-02", "2027-08-17"]);
  });

  it("doğum saati yoksa ev, yükselen, tepe noktası ve Ay yoktur", () => {
    const s = yilTakvimi(harita(true), BAS);
    const o = s.aylar.flatMap((a) => a.olaylar);
    expect(s.simdi).toEqual([]);
    expect(o.some((x) => x.tur === "ev" || (x.tur === "tutulma" && x.ev != null))).toBe(false);
    expect(o.some((x) => x.tur === "transit" && ["asc", "mc", "moon"].includes(x.yt.natal))).toBe(false);
  });

  it("gün ve harita başına bir kez hesaplanır", async () => {
    expect(hazirYil(h, new Date(2026, 11, 25, 9))).toBeNull();
    const a = await yilTakvimim(h, new Date(2026, 11, 25, 9));
    expect(await yilTakvimim(h, new Date(2026, 11, 25, 22))).toBe(a);
    expect(hazirYil(h, new Date(2026, 11, 25, 23))).toBe(a);
    expect(hazirYil(h, new Date(2026, 11, 26))).toBeNull();
    expect(await yilTakvimim(harita(), new Date(2026, 11, 25))).not.toBe(a);
  });
});
