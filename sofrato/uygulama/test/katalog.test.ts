import { describe, expect, it } from "vitest";
import { tarifFoto } from "../src/icerik/gorseller";
import { miktarYaz, oran, sayiYaz, yuvarla } from "../src/icerik/olcu";
import { raftaMi, SERBEST, yeniMi, type Katalog } from "../src/icerik/tipler";

import veri from "../../web/tarifler.json";

const katalog = veri as unknown as Katalog;
const tarifler = katalog.tarifler;
const gun = (s: string) => new Date(`${s}T12:00:00`).getTime();

describe("tarif kataloğu", () => {
  it("kimlikler tekil, her tarifte adım var, malzemeler yapılı", () => {
    const kimlikler = tarifler.map((p) => p.id);
    expect(new Set(kimlikler).size).toBe(kimlikler.length);
    for (const p of tarifler) {
      expect(p.adimlar.length, p.id).toBeGreaterThan(0);
      if (p.id !== SERBEST) expect(p.malzemeler.length, p.id).toBeGreaterThan(0);
      for (const m of p.malzemeler) {
        expect(typeof m.ad, p.id).toBe("string");
        if (m.miktar != null) expect(m.miktar, `${p.id}: ${m.ad}`).toBeGreaterThan(0);
      }
      for (const a of p.adimlar) {
        expect(a.baslik && a.anlatim, `${p.id}: ${a.baslik}`).toBeTruthy();
        if (a.bekle_dk != null) expect(a.bekle_dk, `${p.id}: ${a.baslik}`).toBeGreaterThan(0);
      }
      if (p.eklendi) expect(p.eklendi, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (p.renk) expect(p.renk, p.id).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("raflar tekil, her tarifin rafı listede", () => {
    const raflar = katalog.raflar.map((r) => r.id);
    expect(new Set(raflar).size).toBe(raflar.length);
    for (const p of tarifler.filter((x) => x.id !== SERBEST)) {
      expect(raflar, p.id).toContain(p.raf);
      for (const r of p.raflar ?? []) expect(raflar, `${p.id}: ${r}`).toContain(r);
    }
  });

  it("serbest pişirme var ve hiçbir rafta görünmez", () => {
    const s = tarifler.find((p) => p.id === SERBEST)!;
    expect(s).toBeTruthy();
    for (const r of katalog.raflar) expect(raftaMi(s, r.id)).toBe(false);
  });
});

describe("porsiyon", () => {
  it("oran tarifin kişi sayısına göre", () => {
    expect(oran({ kisi: 2 }, 4)).toBe(2);
    expect(oran({ kisi: 4 }, 2)).toBe(0.5);
    expect(oran({}, 3)).toBe(1);
  });
  it("mutfakta ölçülebilir değerlere yuvarlar", () => {
    expect(yuvarla(330, "g")).toBe(330);
    expect(yuvarla(333.3, "g")).toBe(330);
    expect(yuvarla(66.6, "g")).toBe(65);
    expect(yuvarla(1.33, "su bardağı")).toBe(1.25);
    expect(yuvarla(1.5, "adet")).toBe(1.5);
    expect(yuvarla(4.5, "adet")).toBe(5);
  });
  it("kesirleri mutfak diliyle yazar", () => {
    expect(sayiYaz(1.5)).toBe("1½");
    expect(sayiYaz(0.75)).toBe("¾");
    expect(sayiYaz(200)).toBe("200");
    expect(sayiYaz(0.3)).toBe("0,3");
  });
  it("miktar ve birim, ölçeklenmeyenler aynen", () => {
    expect(miktarYaz({ ad: "yumurta", miktar: 4, birim: "adet" }, 1.5)).toBe("6 adet");
    expect(miktarYaz({ ad: "süt", miktar: 0.75, birim: "su bardağı" })).toBe("¾ su bardağı");
    expect(miktarYaz({ ad: "palamut", miktar: 2, birim: "adet", olcekleme: false }, 2)).toBe("2 adet");
    expect(miktarYaz({ ad: "tuz", not: "göz kararı" }, 2)).toBe("");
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

describe("tarif fotoğrafı", () => {
  it("foto: true ise sunucudan, değilse yok (yazılı yüzey çizilir)", () => {
    expect(tarifFoto({ id: "yeni-tarif", foto: true })).toBe("/tarifler/yeni-tarif.jpg");
    expect(tarifFoto({ id: "yok-boyle-tarif" })).toBeNull();
    // İlk tariflerin fotoğrafı pakette gelir.
    for (const t of katalog.tarifler.filter((t) => t.id !== "serbest")) expect(tarifFoto(t), t.id).toMatch(/\.jpg/);
  });
});
