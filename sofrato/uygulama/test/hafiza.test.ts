import { describe, expect, it } from "vitest";
import { gunOnce, hafizaMetni, IZ_OMRU_MS, IZ_SATIR, izEkle, izGecerli, izOzeti, NOT_SINIRI, notuEkle } from "../src/icerik/hafiza";
import type { DefterKaydi } from "../src/icerik/defter";
import type { HafizaNotu } from "../src/cekirdek/depo";

const gun = (y: number, a: number, g: number, s = 19) => new Date(y, a - 1, g, s).getTime();
const simdi = gun(2026, 12, 21, 12);

describe("konuşma izi", () => {
  it("en yeni 24 satırı tutar, boşlukları sadeleştirir", () => {
    let iz: string[] | undefined;
    for (let i = 0; i < 30; i++) iz = izEkle(iz, `  Satır   ${i} `);
    expect(iz).toHaveLength(IZ_SATIR);
    expect(iz![0]).toBe("Satır 6");
    expect(iz![IZ_SATIR - 1]).toBe("Satır 29");
    expect(izEkle(iz, "   ")).toBe(iz);
  });

  it("24 saatten eski ya da boş iz geçersizdir", () => {
    expect(izGecerli({ iz: ["a"], izT: simdi - 1000 }, simdi)).toBe(true);
    expect(izGecerli({ iz: ["a"], izT: simdi - IZ_OMRU_MS - 1 }, simdi)).toBe(false);
    expect(izGecerli({ iz: [], izT: simdi }, simdi)).toBe(false);
    expect(izGecerli({ iz: ["a"] }, simdi)).toBe(false);
    expect(izGecerli(undefined, simdi)).toBe(false);
  });

  it("özet en yeni 14 satırı alır ve adres sınırını geçmez", () => {
    const iz = Array.from({ length: 24 }, (_, i) => `Şef: "Soğanları pembeleşene kadar kavur, şimdi salçayı ekle ${i}"`);
    const o = izOzeti(iz);
    const satirlar = o.split("\n");
    expect(satirlar).toHaveLength(14);
    expect(satirlar[13]).toContain(" 23\"");
    expect(satirlar.every((s) => s.startsWith("- "))).toBe(true);
    // Uzun satırlarda (Türkçe harfler kodlanınca büyür) eski satırlar düşer.
    const uzun = Array.from({ length: 24 }, (_, i) => `${"çğşıöü".repeat(40)} ${i}`);
    const u = izOzeti(uzun);
    expect(encodeURIComponent(u).length).toBeLessThanOrEqual(3600);
    expect(u.endsWith(" 23")).toBe(true);
    expect(izOzeti(undefined)).toBe("");
  });
});

describe("şefin hafızası", () => {
  const not = (metin: string, t: number, id = metin): HafizaNotu => ({ id, metin, t });
  const kayit = (baslik: string, zaman: number, ek: Partial<DefterKaydi> = {}): DefterKaydi => ({ id: baslik, tarif: baslik, baslik, zaman, dk: 25, ...ek });

  it("gün farkını yerel günle yazar", () => {
    expect(gunOnce(gun(2026, 12, 21, 8), simdi)).toBe("bugün");
    expect(gunOnce(gun(2026, 12, 20, 23), simdi)).toBe("dün");
    expect(gunOnce(gun(2026, 12, 14, 9), simdi)).toBe("7 gün önce");
  });

  it("notları ve son pişirmeleri tek metinde verir", () => {
    const m = hafizaMetni(
      [not("Acıyı az seviyor.", gun(2026, 12, 19))],
      [kayit("Menemen", gun(2026, 12, 20), { puan: 4, not: "Biraz sulu oldu,\ngelecek sefer domatesi süz." }), kayit("Sütlaç", gun(2026, 12, 18), { dk: 0 })],
      simdi,
    );
    expect(m).toBe(
      [
        "Şefin önceki notları:",
        "- Acıyı az seviyor. (2 gün önce)",
        "Son pişirmeleri:",
        '- Menemen: dün, 25 dk, puanı 4/5, notu: "Biraz sulu oldu, gelecek sefer domatesi süz."',
        "- Sütlaç: 3 gün önce",
      ].join("\n"),
    );
  });

  it("boşsa boş döner, uzunsa sınırda keser", () => {
    expect(hafizaMetni(undefined, undefined, simdi)).toBe("");
    expect(hafizaMetni([], [], simdi)).toBe("");
    const cok = Array.from({ length: 20 }, (_, i) => not(`${"çok uzun bir mutfak notu ".repeat(6)}${i}`, simdi - i * 60000, `n${i}`));
    const m = hafizaMetni(cok, Array.from({ length: 6 }, (_, i) => kayit(`Tarif ${i}`, simdi)), simdi);
    expect(m.length).toBeLessThanOrEqual(1400);
    expect(encodeURIComponent(m).length).toBeLessThanOrEqual(3600);
    expect(m.startsWith("Şefin önceki notları:\n- ")).toBe(true);
  });

  it("aynı notu iki kez eklemez, en çok 20 not tutar", () => {
    let liste: HafizaNotu[] | undefined;
    liste = notuEkle(liste, "Acıyı az seviyor.", "a", "menemen", simdi)!;
    expect(liste).toEqual([{ id: "a", metin: "Acıyı az seviyor.", t: simdi, tarif: "menemen" }]);
    expect(notuEkle(liste, "  acıyı AZ seviyor ", "b", undefined, simdi)).toBeNull();
    expect(notuEkle(liste, "   ", "c", undefined, simdi)).toBeNull();
    for (let i = 0; i < 25; i++) liste = notuEkle(liste, `Not ${i}`, `n${i}`, undefined, simdi + i)!;
    expect(liste).toHaveLength(NOT_SINIRI);
    expect(liste[0].metin).toBe("Not 24");
  });
});
