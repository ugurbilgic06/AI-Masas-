// Defterde arama ve örüntü sayımı.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { DefterKaydi } from "../src/cekirdek/depo";
import { aramaMetni, aramaUyar, oruntuler, sade } from "../src/cekirdek/defterArama";
import { dilKur } from "../src/dil/dil";
import tr from "../src/diller/tr.json";
import de from "../src/diller/de.json";

let n = 0;
const kayit = (ek: Partial<DefterKaydi>): DefterKaydi => ({ id: `k${n++}`, tur: "tarot", zaman: 1, ...ek });
const kart = (...k: string[]) => k.map((x) => ({ kart: x.replace("-", x.startsWith("-") ? "" : "-"), ters: x.startsWith("-") }));

beforeEach(() => dilKur("en", {}));
afterAll(() => dilKur("en", {}));

describe("arama", () => {
  it("büyük-küçük harf ve aksan ayırmaz, Türkçe I ve İ birdir", () => {
    for (const [a, b] of [["IŞIK", "ışık"], ["İzmir", "izmir"], ["IZMIR", "İZMİR"], ["Çağrı", "cagri"], ["Élan", "ELAN"], ["Straße", "strasse"], ["ΣΟΦΟΣ", "σοφός"], ["שָׁלוֹם", "שלום"]]) expect(sade(a)).toBe(sade(b));
    // Hint ve Tay yazısında ünlü işareti anlam değiştirir.
    expect(sade("कि")).not.toBe(sade("का"));
  });

  it("soru, özet, not, sembol ve kart adında; sözcüklerin sırası önemsiz", () => {
    const m = aramaMetni(kayit({ niyet: "Yeni işe geçsem mi?", ozet: "A hopeful rebuild", not: "İstanbul'dan aradılar", semboller: [{ ad: "Bird" }], kartlar: kart("star") }));
    for (const s of ["ISE", "hopeful", "istanbul", "bird", "THE STAR", "rebuild hopeful", "  "]) expect(aramaUyar(m, s)).toBe(true);
    for (const s of ["moon", "bird moon"]) expect(aramaUyar(m, s)).toBe(false);
  });

  it("kart ekrandaki dildeki adıyla ve İngilizce adıyla bulunur", () => {
    const k = kayit({ kartlar: kart("high-priestess", "three-of-cups") });
    dilKur("tr", tr as never);
    const m = aramaMetni(k);
    expect(aramaUyar(m, "azize") || aramaUyar(m, "rahibe")).toBe(true);
    expect(aramaUyar(m, "three of cups")).toBe(true);
    // Almanca adın içinde görünmez tire vardır.
    dilKur("de", de as never);
    expect(aramaUyar(aramaMetni(k), "hohepriesterin")).toBe(true);
  });
});

describe("örüntüler", () => {
  it("beş okumadan azsa yok; notlar okuma sayılmaz", () => {
    const d = Array.from({ length: 4 }, () => kayit({ kartlar: kart("star") }));
    expect(oruntuler([...d, kayit({ tur: "not", ozet: "x" })])).toBeNull();
    expect(oruntuler([...d, kayit({ tur: "kahve" })])!.kartlar[0]).toMatchObject({ kart: "star", adet: 4 });
  });

  it("yinelenen kart, takım, ters kart ve sembolleri sayar", () => {
    n = 0;
    const s = oruntuler([
      kayit({ kartlar: kart("tower", "star", "-three-of-cups") }),
      kayit({ kartlar: kart("-star", "two-of-cups", "ace-of-cups") }),
      kayit({ tur: "kahve", semboller: [{ ad: "Kuş" }, { ad: "kus" }, { ad: "Ring" }] }),
      kayit({ tur: "kahve", semboller: [{ ad: "KUŞ" }] }),
      kayit({ tur: "iching" }),
    ])!;
    expect(s.okuma).toBe(5);
    expect(s.kartlar.map((x) => [x.kart, x.adet, [...x.ids]])).toEqual([["star", 2, ["k0", "k1"]]]);
    expect([s.takim!.takim, s.takim!.adet, [...s.takim!.ids]]).toEqual(["cups", 3, ["k0", "k1"]]);
    expect([s.ters!.adet, s.ters!.ids.size]).toEqual([2, 2]);
    expect(s.semboller.map((x) => [x.adet, [...x.ids]])).toEqual([[2, ["k2", "k3"]]]);
  });

  it("yinelenen bir şey yoksa bölüm yok", () => {
    expect(oruntuler(Array.from({ length: 6 }, () => kayit({ tur: "iching" })))).toBeNull();
  });
});
