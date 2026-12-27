// Vurmalı desenler: yazım çözümü, hazır ritimler, sentez sesi ve uçtan uca değerlendirme (zamanlama, düm/tek tınısı).
import { describe, expect, it } from "vitest";
import { ADIM, Cozumleyici, enstrumanAyari, SR } from "../src/muzik/ozellik";
import { degerlendir, planKur, type Plan } from "../src/muzik/degerlendir";
import { ekle, tikSesi } from "../src/muzik/sentez";
import { bolumle, desenCoz, desenVurusu, desenYazimi, hazirKimligi, olcuVurusu, vurusSesi } from "../src/muzik/vurmali";
import type { Adim, Enstruman, Katalog } from "../src/icerik/tipler";

const DARBUKA: Enstruman = {
  id: "darbuka", ad: "Darbuka", en: "Darbuka", aile: "davul", bolge: "anadolu", sistem: "makam", katman: "baslangic", dinleme: "vurmali", etiket: [], ulke: [], alt: "", alt_en: "", tanit: "",
  hedef: [], zorluk: 1, butce: 1, sessiz: false, tasinir: true, akortlar: [],
};
const KATALOG: Pick<Katalog, "sekiller" | "piyano_akor"> = { sekiller: {}, piyano_akor: {} };
const adim = (a: Partial<Adim>): Adim => ({ tur: "vurmali", baslik: "Deneme", anlatim: "", ...a });

describe("desen yazımı", () => {
  it("hazır ritimler adla ve takma adla bulunur", () => {
    expect(hazirKimligi("Maksum")).toBe("maksum");
    expect(hazirKimligi("maqsum")).toBe("maksum");
    expect(hazirKimligi("Çiftetelli")).toBe("ciftetelli");
    expect(hazirKimligi("karşılama")).toBe("karsilama");
    expect(hazirKimligi("DT-TD-T-")).toBeNull();
  });
  it("maksum: 8 bölüm, 4 vuruş, 4/4", () => {
    const d = desenCoz("maksum")!;
    expect(d.bolmeler.length).toBe(8);
    expect(desenVurusu(d)).toBe(4);
    expect(olcuVurusu(d)).toBe(4);
    expect(desenYazimi(d)).toBe("DT-TD-T-");
  });
  it("karşılama 9/8: her sekizlik bir vuruş, ölçü başı 9'da bir", () => {
    const d = desenCoz("karsilama")!;
    expect(desenVurusu(d)).toBe(9);
    expect(olcuVurusu(d)).toBe(9);
  });
  it("hocanın yazdığı desen: ölçü çizgisi ve boşluklu çoklu vuruş", () => {
    expect(bolumle("DT-T|D-T-")!.length).toBe(8);
    const b = bolumle("DH H TH H")!;
    expect(b[0]).toEqual(["D", "H"]);
    expect(b[1]).toEqual(["H"]);
    expect(bolumle("DXT")).toBeNull();
    const d = desenCoz("D-T-D-TT-", { bolum: 1, olcu: "9/8", ad: "Deneme 9" })!;
    expect(d.olcu).toBe("9/8");
    expect(d.ad).toBe("Deneme 9");
    expect(desenCoz("----")).toBeNull();
    expect(desenCoz("")).toBeNull();
  });
});

describe("sentez", () => {
  it("düm pes, tek tiz: ses var ve tepe güç sınırında", () => {
    const d = vurusSesi(["D"], SR, "darbuka", 0.7);
    const t = vurusSesi(["T"], SR, "darbuka", 0.7);
    for (const y of [d, t]) {
      let m = 0;
      for (const v of y) m = Math.max(m, Math.abs(v));
      expect(m).toBeGreaterThan(0.3);
      expect(m).toBeLessThanOrEqual(0.701);
    }
    // Sıfır geçiş sayısı (kaba frekans): tek, dümden çok daha sık.
    const zc = (y: Float32Array) => {
      let n = 0;
      for (let i = 1; i < Math.min(y.length, 800); i++) if (y[i - 1] < 0 !== y[i] < 0) n++;
      return n;
    };
    expect(zc(t)).toBeGreaterThan(zc(d) * 4);
  });
  it("her vurmalı ailesinde her vuruş ses üretir", () => {
    for (const e of ["darbuka", "bendir", "def", "davul", "taiko", "djembe", "konga", "cajon", "bateri", "tabla", "kudum", "bilinmeyen"])
      for (const h of ["D", "T", "K", "S", "H"]) {
        const y = vurusSesi([h], 44100, e, 0.6);
        let m = 0;
        for (const v of y) m = Math.max(m, Math.abs(v));
        expect(Number.isFinite(m)).toBe(true);
        expect(m).toBeGreaterThan(0.05);
      }
  });
});

const T_BAS = 10;
const GECIKME = 0.12;

/** Kayıt kurar: sayım tıkları, metronom, desenin vuruşları (sapma ve tını değiştirilebilir), gürültü. */
function calistir(p: Plan, vurus: (i: number, tur: string) => { harf: string | null; sapma?: number }, tikAcik = true) {
  const b = 60 / p.tempo;
  const t0 = T_BAS + 1.0 + p.sayim * b;
  const y = new Float32Array(Math.ceil((1.0 + (p.sayim + p.vurusSayisi) * b + 2.0) * SR));
  const ornek = (t: number) => Math.round((t - T_BAS) * SR);
  const tiklar: number[] = [];
  for (let i = 0; i < p.sayim; i++) tiklar.push(t0 - (p.sayim - i) * b);
  for (const c of tiklar) ekle(y, tikSesi(SR, false, 0.25), ornek(c + GECIKME));
  if (tikAcik) for (let v = 0; v < p.vurusSayisi; v++) ekle(y, tikSesi(SR, v % 4 === 0, 0.12), ornek(t0 + v * b + GECIKME));
  p.vuruslar.forEach((v, i) => {
    const o = vurus(i, v.tur);
    if (!o.harf) return;
    ekle(y, vurusSesi([...o.harf], SR, "darbuka", 0.6, 3 + i), ornek(t0 + v.vurus * b + GECIKME + (o.sapma ?? 0)));
  });
  let tohum = 7;
  for (let i = 0; i < y.length; i++) {
    tohum = (tohum * 1664525 + 1013904223) >>> 0;
    y[i] += 0.002 * ((tohum / 0xffffffff) * 2 - 1);
  }
  const c = new Cozumleyici(enstrumanAyari(40, 88));
  c.kayitBaslat();
  for (let i = 0; i < y.length; i += ADIM) c.ekle(y.subarray(i, Math.min(y.length, i + ADIM)), T_BAS + i / SR);
  c.kayitBitir();
  return degerlendir(p, { kareler: c.kareler, ses: c.ses, sesN: c.sesN, sesT0: c.sesT0, t0, tiklar, gecikme: null }, { enst: DARBUKA, dil: "tr", ad: "solfej" });
}

describe("vurmalı değerlendirme", () => {
  const p = planKur(adim({ hedef: { desen: "maksum", tempo: 80 } }), DARBUKA, KATALOG, { tekrar: 3 })!;
  it("plan: maksum 3 tur = 15 vuruş, 12 vuruş süre, ölçü 4", () => {
    expect(p.tur).toBe("vurmali");
    expect(p.vuruslar.length).toBe(15);
    expect(p.vurusSayisi).toBe(12);
    expect(p.olcu).toBe(4);
    expect(p.desenYazi).toBe("DT-TD-T-");
  });
  it("kusursuz çalış: hepsi zamanında, tını ayrı ve doğru", () => {
    const s = calistir(p, (i, tur) => ({ harf: tur, sapma: [0.01, -0.012, 0.006, 0, -0.008][i % 5] }));
    expect(s.basarili).toBe(true);
    expect(s.rapor).toContain("15 vuruştan 15'i zamanında");
    expect(s.rapor).toMatch(/ayrı ve doğru duyuldu/);
  });
  it("dümler tek gibi vurulursa tını raporda", () => {
    const s = calistir(p, (_, tur) => ({ harf: tur === "D" ? "T" : tur }));
    expect(s.rapor).toMatch(/Tını: Düm ile Tek birbirine çok benziyor/);
  });
  it("bazı dümler tiz: sayı raporda", () => {
    let dSay = 0;
    const s = calistir(p, (_, tur) => {
      if (tur !== "D") return { harf: tur };
      dSay++;
      return { harf: dSay === 2 || dSay === 5 ? "T" : "D" };
    });
    expect(s.rapor).toMatch(/6 Düm vuruşunun 2'i tiz duyuldu/);
  });
  it("eksik ve geç vuruş: en zor yer bulunur", () => {
    // Her turun 3. vuruşu (Tek) 100 ms geç; 2. turda 5. vuruş yok.
    const s = calistir(p, (i, tur) => (i === 9 ? { harf: null } : { harf: tur, sapma: i % 5 === 2 ? 0.1 : 0 }));
    expect(s.basarili).toBe(false);
    expect(s.rapor).toMatch(/1 vuruş duyulmadı/);
    expect(s.rapor).toMatch(/En çok zorlanılan yer: desenin 3\. vuruşu \(Tek\), genelde \d+ ms geç/);
  });
  it("sessiz kayıt", () => {
    const s = calistir(p, () => ({ harf: null }));
    expect(s.basarili).toBe(false);
    expect(s.rapor).toMatch(/neredeyse hiç ses/);
  });
  it("karşılama 9/8 (tempo 150): zamanında", () => {
    const pp = planKur(adim({ hedef: { desen: "karşılama" } }), DARBUKA, KATALOG, { tekrar: 2 })!;
    expect(pp.tempo).toBe(150);
    expect(pp.olcu).toBe(9);
    const s = calistir(pp, (_, tur) => ({ harf: tur }));
    expect(s.rapor).toContain("12 vuruştan 12'i zamanında");
  });
});
