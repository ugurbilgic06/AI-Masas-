import { describe, expect, it } from "vitest";
import { boySec, kirp, satirla, tekSatir } from "../src/paylasim/satir";

// Her harf 10 birim; birleşen işaretler ve görünmez karakterler yer tutmaz.
const x = { measureText: (s: string) => ({ width: Array.from(s.replace(/[\p{M}\p{Cf}]/gu, "")).length * 10 }) };

describe("paylaşım kartında satırlar", () => {
  it("noktayla ayrılan adlar satıra sığdıkça bölünmez", () => {
    expect(satirla(x, "The Fool · Three of Cups · The Star", 180)).toEqual(["The Fool ·", "Three of Cups ·", "The Star"]);
    expect(satirla(x, "달: 처녀자리 · 태양: 사수자리", 120)).toEqual(["달: 처녀자리 ·", "태양: 사수자리"]);
    expect(satirla(x, "Königin der Schwerter · Mond", 150)).toEqual(["Königin der", "Schwerter ·", "Mond"]);
    expect(satirla(x, "El mapa estel·lar de la Lluna", 160)).toEqual(["El mapa", "estel·lar de la", "Lluna"]);
  });

  it("Japonca ve Çincede sözcük bölünmez, noktalama satır başına gelmez", () => {
    const ja = "月の光が静かな明るみを連れてきます。「急がなくていい」と、カードは言っています。";
    for (let w = 60; w <= 200; w += 10) {
      const s = satirla(x, ja, w);
      expect(s.join("")).toBe(ja);
      for (const a of s) {
        expect(a).not.toMatch(/^[。、」ーっゃゅょ]/);
        expect(a).not.toMatch(/「$/);
        expect(a.length * 10).toBeLessThanOrEqual(w + 10);
      }
      expect(s.some((a) => /(明|連|言っ|急)$/.test(a))).toBe(false);
    }
  });

  it("Taycada harf işaretinden ayrılmaz, bağlı sözcük bölünmez", () => {
    const th = "อ่านดูด\u2060วงสดกับไกด์ที่ใช้ปัญญาประดิษฐ์เพื่อความบันเทิงและการสำรวจตัวเอง";
    for (let w = 60; w <= 240; w += 10) {
      const s = satirla(x, th, w);
      expect(s.join("")).toBe(th.replace("\u2060", ""));
      for (const a of s) expect(a).not.toMatch(/^\p{M}/u);
      expect(s.some((a) => a.endsWith("ดูด"))).toBe(false);
    }
  });

  it("Fransızca bölünmez boşluk satır başına noktalama bırakmaz", () => {
    expect(satirla(x, "Une question\u00a0: et maintenant\u00a0?", 130)).toEqual(["Une", "question\u00a0: et", "maintenant\u00a0?"]);
  });

  it("satırdan uzun sözcük harf harf bölünür", () => {
    expect(satirla(x, "Geburts\u00adhoroskop", 80)).toEqual(["Geburtsh", "oroskop"]);
  });

  it("yazı boyu sözcükler ve adlar bölünmeyecek kadar küçülür", () => {
    let harf = 10;
    const olcer = { measureText: (s: string) => ({ width: Array.from(s).length * harf }) };
    const sec = (metin: string, w: number) => boySec(olcer, metin, [10, 8, 6], 3, w, (b) => (harf = b));
    expect(sec("Mein Geburts\u00adhoroskop", 150)).toBe(10);
    expect(sec("Mein Geburts\u00adhoroskop", 120)).toBe(8);
    expect(sec("Aurinko: Leijona · Kuu: Neitsyt · Nouseva merkki: Kauris", 180)).toBe(8);
    // Ad hiçbir boyda sığmıyorsa sözcüklerin sığdığı en büyük boy.
    expect(sec("Kuu · Nouseva merkki: Kauris ja vielä paljon muuta", 180)).toBe(10);
    expect(sec("Donaudampfschifffahrtsgesellschaft", 100)).toBe(6);
  });

  it("kesilen satır üç noktayla biter, ayraç bırakmaz", () => {
    expect(tekSatir(x, "The Fool · The Star", 120)).toBe("The Fool…");
    expect(kirp(x, ["bir", "iki,", "üç"], 2, 100)).toEqual(["bir", "iki…"]);
    expect(kirp(x, ["bir", "iki"], 2, 100)).toEqual(["bir", "iki"]);
    expect(tekSatir(x, "", 100)).toBe("");
  });

  it("kesilen metinde noktanın ardına üç nokta binmez", () => {
    expect(kirp(x, ["Take it slow.", "Next line"], 1, 200)).toEqual(["Take it slow…"]);
  });

  it("uzun kart adları kesilmek yerine küçülür", () => {
    let boy = 0;
    const olcer = { measureText: (s: string) => ({ width: s.length * boy * 0.5 }) };
    const ad = "Queen of Pentacles (reversed) · Wheel of Fortune (reversed) · Knight of Pentacles (reversed)";
    const b = boySec(olcer, ad, [60, 52], 3, 900, (n) => (boy = n));
    boy = b;
    expect(satirla(olcer, ad, 900)).toHaveLength(3);
  });
});
