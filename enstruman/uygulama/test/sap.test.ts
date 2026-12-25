// Sap resmi: dersteki her notanın teli ve yeri akorttan doğru hesaplanır, derste yazılı tarifle uyuşur.
import { describe, expect, it } from "vitest";
import { katalogKur } from "../src/icerik/tipler";
import { notaMidi, notalar, sinifFarki } from "../src/muzik/nota";
import { bosTeller, konumlar, perdeler, sapOrani, sapTuru, yerMetni, yerMidi, yerYazisi } from "../src/muzik/sap";
import enstrumanlar from "../../web/enstrumanlar.json";
import dersler from "../../web/dersler.json";

const k = katalogKur(enstrumanlar as never, dersler as never);
const enst = (id: string) => k.enstrumanlar.find((e) => e.id === id)!;
const adim = (ders: string, no: number) => k.dersler.find((d) => d.id === ders)!.adimlar[no];
const telliler = k.enstrumanlar.filter((e) => sapTuru(e));

/** Notaları olan her telli çalgı alıştırması: notalar ve derste yazılı yerler. */
const alistirmalar = k.dersler.flatMap((d) =>
  d.adimlar.flatMap((a, no) => {
    const e = enst(d.enstruman);
    if (!sapTuru(e)) return [];
    const h = a.hedef ?? {};
    return [
      ...(h.notalar && (a.tur === "nota" || a.tur === "bul") ? [{ ad: `${d.id} ${no + 1}`, e, liste: notalar(h.notalar), konum: h.konum, yer: h.yer }] : []),
      ...(h.resim?.notalar ? [{ ad: `${d.id} ${no + 1} resmi`, e, liste: notalar(h.resim.notalar), konum: h.resim.konum, yer: undefined }] : []),
    ];
  }),
);

describe("sapta yerler", () => {
  it("telli çalgılar tanınır", () => {
    expect(telliler.map((e) => e.id).sort()).toEqual(["baglama", "banjo", "bas-gitar", "cello", "gitar", "keman", "kontrbas", "mandolin", "ukulele", "viyola"]);
    expect(sapTuru(enst("piyano"))).toBeNull();
    expect(alistirmalar.length).toBeGreaterThan(50);
  });

  it("her notanın yeri var ve sesi tutuyor", () => {
    for (const a of alistirmalar) {
      const yerler = konumlar(a.liste, a.e, a.konum);
      a.liste.forEach((m, i) => {
        if (m == null) return expect(yerler[i], a.ad).toBeNull();
        const y = yerler[i];
        expect(y, `${a.ad}: ${i + 1}. nota`).not.toBeNull();
        const fark = yerMidi(y!, a.e) - m;
        expect(a.e.akortlar![0].oktavsiz ? fark % 12 : fark, `${a.ad}: ${i + 1}. nota`).toBe(0);
        expect(y!.perde, a.ad).toBeLessThanOrEqual(12);
      });
    }
  });

  it("derste yazılı her yer kullanılır (bozuk yazım en yakın yere düşmesin)", () => {
    for (const a of alistirmalar.filter((x) => x.konum)) {
      const parca = a.konum!.split(/\s+/);
      expect(parca.length, a.ad).toBe(a.liste.length);
      const yerler = konumlar(a.liste, a.e, a.konum);
      parca.forEach((p, i) => p !== "-" && expect(`${yerler[i]?.tel}:${yerler[i]?.perde}`, `${a.ad}: ${i + 1}. nota`).toBe(p.split(":").slice(0, 2).join(":")));
    }
  });

  it("derste anlatılan tel ve perdeyle aynı", () => {
    let bakilan = 0;
    for (const a of alistirmalar) {
      const yerler = konumlar(a.liste, a.e, a.konum).map((y) => y && yerYazisi({ ...y, parmak: null }, a.e, "solfej"));
      for (const m of (a.yer ?? "").matchAll(/(\d)\. tel (?:(\d+)\. perde|boş)/g)) {
        expect(yerler, a.ad).toContain(m[0]);
        bakilan++;
      }
    }
    expect(bakilan).toBeGreaterThan(40);
  });

  it("ukulelede ezgi tiz Sol telinde çalınmaz, dört boş telde o tel de çalar", () => {
    const u = enst("ukulele");
    expect(konumlar([notaMidi("D4"), notaMidi("G4")], u)).toEqual([{ tel: 1, perde: 2, parmak: 2 }, { tel: 2, perde: 3, parmak: 3 }]);
    const dort = adim("ukulele-1", 4).hedef!.resim!;
    expect(konumlar(notalar(dort.notalar), u).map((y) => `${y!.tel}:${y!.perde}`)).toEqual(["0:0", "1:0", "2:0", "3:0"]);
  });

  it("bağlamada La Si Do Re alt telde; parmak iddiası yok", () => {
    const b = enst("baglama");
    const h = adim("baglama-3", 2).hedef!;
    const yerler = konumlar(notalar(h.notalar), b, h.konum);
    expect(yerler.every((y) => y!.tel === 0 && y!.parmak === null)).toBe(true);
    expect(yerler.slice(0, 4).map((y) => y!.perde)).toEqual([0, 2, 3, 5]);
    // Yazılı yer olmadan da: Mi alt telde Re'nin ilerisinde, La'nın altındaki notalar orta telde.
    const yer = (n: string) => konumlar(notalar(n), b).map((y) => `${y!.tel}:${y!.perde}`);
    expect(yer("A3 D4 E4")).toEqual(["0:0", "0:5", "0:7"]);
    expect(yer("D3 E3 F3 A3")).toEqual(["1:0", "1:2", "1:3", "0:0"]);
    // Bir oktavda 12 ses + 5 ara (koma) perde.
    expect(perdeler("baglama", 12)).toHaveLength(17);
    expect(perdeler("yayli", 12)).toEqual([]);
  });

  it("parmaklar: kemanda birinci konum, gitarda sapın başı", () => {
    const parmak = (id: string, n: string) => konumlar(notalar(n), enst(id)).map((y) => y!.parmak);
    expect(parmak("keman", "A4 B4 C#5 D5 E5 F#5")).toEqual([null, 1, 2, 3, null, 1]);
    expect(parmak("gitar", "C4 D4 E4 F4 G4")).toEqual([1, 3, null, 1, 3]);
    expect(parmak("cello", "A3 B3 C#4 D4")).toEqual([null, 1, 3, 4]);
    // El sapın başında kalmıyorsa parmak söylenmez.
    expect(parmak("bas-gitar", "G1 C3")).toEqual([null, null]);
  });

  it("hocaya giden yer listesi", () => {
    const g = enst("gitar");
    expect(yerMetni(konumlar(notalar("C4 E4 C4"), g), g)).toBe("Do: 2. tel 1. perde, 1. parmak; Mi: 1. tel boş");
    const v = enst("keman");
    expect(yerMetni(konumlar(notalar("A4 B4"), v), v)).toBe("La: La teli boş; Si: La teli, 1. parmak");
    expect(yerMetni(bosTeller(enst("baglama")).slice(0, 1), enst("baglama"))).toMatch(/^La: Alt tel\S* boş$/);
  });

  it("perde aralıkları sapın ortasında oktavı verir", () => {
    expect(sapOrani(0)).toBe(0);
    expect(sapOrani(12)).toBeCloseTo(0.5);
    expect(sapOrani(5)).toBeCloseTo(0.25, 2);
  });
});

describe("oktavsız fark", () => {
  it("yarım ses döner (akort ve notayı bul göstergesi 100 ile çarpar)", () => {
    expect(sinifFarki(58, 59)).toBeCloseTo(-1);
    expect(sinifFarki(69.03, 57)).toBeCloseTo(0.03);
    expect(sinifFarki(56, 45)).toBeCloseTo(-1);
    expect(sinifFarki(45, 56)).toBeCloseTo(1);
  });
});
