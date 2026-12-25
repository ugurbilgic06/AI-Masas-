// Duruş resimleri: her "durus" adımının uygulamada bir resmi olmalı; kullanılmayan ya da bozuk çizim kalmamalı.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Ders } from "../src/icerik/tipler";
import { DURUS_ADLARI, durusResmi } from "../src/tasarim/durus";

const { dersler } = JSON.parse(readFileSync(new URL("../../web/dersler.json", import.meta.url), "utf8")) as { dersler: Ders[] };
const adimlar = dersler.flatMap((d) => d.adimlar.map((a) => ({ yer: d.id, enst: d.enstruman, a })));

describe("duruş resimleri", () => {
  it("her duruş adımında bilinen bir resim var, başka adımda yok", () => {
    const durus = adimlar.filter(({ a }) => a.tur === "durus");
    expect(durus.length).toBeGreaterThan(0);
    for (const { yer, a } of durus) expect(durusResmi(a.cizim), `${yer} ${a.baslik}`).not.toBeNull();
    expect(adimlar.filter(({ a }) => a.tur !== "durus" && a.cizim)).toEqual([]);
  });

  it("çizilen her resim bir derste kullanılıyor", () => {
    const kullanilan = new Set(adimlar.map(({ a }) => a.cizim));
    expect(DURUS_ADLARI.filter((ad) => !kullanilan.has(ad))).toEqual([]);
  });

  it("yalnız piyano ve keman solakta aynalanmaz", () => {
    for (const { yer, enst, a } of adimlar) if (a.cizim) expect(!!durusResmi(a.cizim)!.aynasiz, yer).toBe(enst === "piyano" || enst === "keman");
  });

  it("çizimler sağlam: etiketler kapanıyor, sayılar geçerli", () => {
    for (const ad of DURUS_ADLARI) {
      const { svg, solKose, sagKose, rozetler = [], sayilar = [] } = durusResmi(ad)!;
      expect(svg, ad).not.toMatch(/NaN|undefined|null|Infinity/);
      const acik: string[] = [];
      for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)[^<>]*?(\/?)>/g)) {
        if (m[1]) expect(acik.pop(), ad).toBe(m[2]);
        else if (!m[3]) acik.push(m[2]!);
      }
      expect(acik, ad).toEqual([]);
      expect(solKose === null || solKose !== sagKose, ad).toBe(true);
      for (const r of [...rozetler, ...sayilar]) expect(r.x > 8 && r.x < 352 && r.y > 8 && r.y < 224, `${ad} ${r.yazi}`).toBe(true);
    }
  });

  it("bilinmeyen adda resim gösterilmez", () => {
    expect(durusResmi(undefined)).toBeNull();
    expect(durusResmi("toString")).toBeNull();
    expect(durusResmi("yeni-cizim")).toBeNull();
  });
});
