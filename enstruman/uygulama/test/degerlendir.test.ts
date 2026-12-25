// Uçtan uca dinleme denemesi: sentez sesle bir alıştırma kaydı kurulur (sayım tıkları, cihaz gecikmesi, zamanlama
// sapması, gürültü), Cozumleyici'den geçirilir ve değerlendirme sonucu beklenenle karşılaştırılır.
import { describe, expect, it } from "vitest";
import { Cozumleyici, enstrumanAyari, SR, ADIM } from "../src/muzik/ozellik";
import { degerlendir, planKur, type Plan } from "../src/muzik/degerlendir";
import { akorSesi, ekle, notaSesi, tikSesi, type Tini } from "../src/muzik/sentez";
import { notaMidi } from "../src/muzik/nota";
import type { Adim, Enstruman, Katalog } from "../src/icerik/tipler";

const GITAR: Enstruman = {
  id: "gitar", ad: "Gitar", en: "Guitar", aile: "telli", bolge: "avrupa", sistem: "bati", katman: "tam", dinleme: "cok", etiket: [], ulke: [], alt: "", alt_en: "", tanit: "",
  hedef: [], zorluk: 2, butce: 1, sessiz: true, tasinir: true,
  akortlar: [{ id: "standart", ad: "Standart", en: "Standard", teller: ["E2", "A2", "D3", "G3", "B3", "E4"] }],
};
const PIYANO: Enstruman = { ...GITAR, id: "piyano", aile: "klavyeli", akortlar: [] };
const KEMAN: Enstruman = { ...GITAR, id: "keman", aile: "yayli", akortlar: [{ id: "standart", ad: "Standart", en: "Standard", teller: ["G3", "D4", "A4", "E5"] }] };
const KATALOG: Pick<Katalog, "sekiller" | "piyano_akor"> = {
  sekiller: { gitar: { Em: { perde: "022000", parmak: "023000" }, Am: { perde: "x02210", parmak: "x02310" }, C: { perde: "x32010", parmak: "x32010" } } },
  piyano_akor: { C: "C3 E3 G3" },
};

const T_BAS = 10; // kaydın ilk örneğinin AudioContext saati
const GECIKME = 0.12; // hoparlör + mikrofon gecikmesi

type Olay = { vurus: number; ses: Float32Array; sapma?: number };

/**
 * Kayıt kurar: sayım tıkları, alıştırma boyunca metronom, olaylar (vuruş zamanında + gecikme + sapma), gürültü.
 * kazanc < 1: uzaktaki çalgı ya da duyarlılığı düşük mikrofon (her şey birlikte kısılır, mikrofonun kendi hışırtısı kalır).
 */
function kayitKur(p: Plan, olaylar: Olay[], tikAcik = true, kazanc = 1, gurultu = 0.002) {
  const b = 60 / p.tempo;
  const t0 = T_BAS + 1.0 + p.sayim * b; // ilk vuruşun saati
  const sure = 1.0 + (p.sayim + p.vurusSayisi) * b + 2.0;
  const y = new Float32Array(Math.ceil(sure * SR));
  const tiklar: number[] = [];
  for (let i = 0; i < p.sayim; i++) tiklar.push(t0 - (p.sayim - i) * b);
  const ornek = (t: number) => Math.round((t - T_BAS) * SR);
  for (const c of tiklar) ekle(y, tikSesi(SR, false, 0.25), ornek(c + GECIKME));
  if (tikAcik) for (let v = 0; v < p.vurusSayisi; v++) ekle(y, tikSesi(SR, v % 4 === 0, 0.12), ornek(t0 + v * b + GECIKME));
  for (const o of olaylar) ekle(y, o.ses, ornek(t0 + o.vurus * b + GECIKME + (o.sapma ?? 0)));
  let tohum = 99;
  for (let i = 0; i < y.length; i++) {
    tohum = (tohum * 1664525 + 1013904223) >>> 0;
    const r = (tohum / 0xffffffff) * 2 - 1;
    y[i] = kazanc * (y[i] + gurultu * r) + (kazanc < 1 ? 0.00017 * r : 0);
  }
  return { y, t0, tiklar };
}

function calistir(p: Plan, enst: Enstruman, olaylar: Olay[], tikAcik = true, kazanc = 1) {
  const { y, t0, tiklar } = kayitKur(p, olaylar, tikAcik, kazanc);
  const alt = Math.min(...(enst.akortlar?.[0]?.teller.map((x) => notaMidi(x)!) ?? [48]));
  const c = new Cozumleyici(enstrumanAyari(Math.min(alt, 48), 90));
  c.kayitBaslat();
  for (let i = 0; i < y.length; i += ADIM) c.ekle(y.subarray(i, Math.min(y.length, i + ADIM)), T_BAS + i / SR);
  c.kayitBitir();
  return degerlendir(p, { kareler: c.kareler, ses: c.ses, sesN: c.sesN, sesT0: c.sesT0, t0, tiklar, gecikme: null }, { enst, dil: "tr", ad: "solfej" });
}

const adim = (a: Partial<Adim>): Adim => ({ tur: "nota", baslik: "Deneme", anlatim: "", ...a });

function notaOlaylari(p: Plan, tini: Tini, degis: (i: number, m: number) => number | null = (_, m) => m, sapma: (i: number) => number = () => 0): Olay[] {
  const b = 60 / p.tempo;
  const o: Olay[] = [];
  p.notalar.forEach((n, i) => {
    if (n.midi == null) return;
    const m = degis(i, n.midi);
    if (m == null) return;
    o.push({ vurus: n.t, ses: notaSesi(m, Math.max(0.2, n.sure * b * 0.95), SR, tini, 0.5, 31 + i), sapma: sapma(i) });
  });
  return o;
}

describe("nota alıştırması", () => {
  const p = planKur(adim({ hedef: { notalar: "E2 A2 D3 G3 B3 E4", tempo: 60 } }), GITAR, KATALOG)!;
  it("kusursuz çalış: 6/6, başarılı", () => {
    const s = calistir(p, GITAR, notaOlaylari(p, "telli", undefined, (i) => [0.02, -0.03, 0.01, 0.04, -0.02, 0][i]));
    expect(s.isaretler).toEqual(["dogru", "dogru", "dogru", "dogru", "dogru", "dogru"]);
    expect(s.basarili).toBe(true);
    expect(s.rapor).toContain("Doğru: 6/6");
    expect(s.rapor).not.toContain("cihaz gecikmesi bilinmediği");
  });
  it("yanlış ve eksik nota raporda", () => {
    const s = calistir(p, GITAR, notaOlaylari(p, "telli", (i, m) => (i === 2 ? m + 1 : i === 4 ? null : m)));
    expect(s.isaretler?.[2]).toBe("yanlis");
    expect(s.isaretler?.[4]).toBe("eksik");
    expect(s.basarili).toBe(false);
    expect(s.rapor).toMatch(/3\. Re3 yerine Re♯3/);
    expect(s.rapor).toMatch(/5\. Si3 duyulmadı/);
  });
  it("tekrarlanan notalı ezgi (piyano, süreli)", () => {
    const pp = planKur(adim({ hedef: { notalar: "C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4", tempo: 70, sureler: "1 1 1 1 1 1 2 1 1 1 1 1 1 2" } }), PIYANO, KATALOG)!;
    const s = calistir(pp, PIYANO, notaOlaylari(pp, "piyano", undefined, (i) => ((i * 37) % 7) * 0.01 - 0.03));
    const dogru = s.isaretler!.filter((x) => x === "dogru").length;
    expect(dogru).toBeGreaterThanOrEqual(13);
    expect(s.basarili).toBe(true);
  });
  it("keman uzun nota: sürme ve perde", () => {
    const pp = planKur(adim({ hedef: { notalar: "G3 D4 A4 E5", tempo: 60, sureler: "4 4 4 4" } }), KEMAN, KATALOG)!;
    const s = calistir(pp, KEMAN, notaOlaylari(pp, "yayli"), false);
    expect(s.isaretler).toEqual(["dogru", "dogru", "dogru", "dogru"]);
    expect(s.rapor).toMatch(/uzun nota/);
  });
  it("sessiz kayıt", () => {
    const s = calistir(p, GITAR, []);
    expect(s.basarili).toBe(false);
    expect(s.rapor).toMatch(/neredeyse hiç ses/);
  });
});

describe("ritim ve akor", () => {
  it("düz vuruş: 16/16 zamanında; hızlanma yakalanır", () => {
    const p = planKur(adim({ tur: "ritim", hedef: { vurus: "A A A A", tempo: 60, olcu: 4 } }), GITAR, KATALOG)!;
    expect(p.vuruslar.length).toBe(16);
    const vurus = (sapma: (i: number) => number) => p.vuruslar.map((v, i) => ({ vurus: v.vurus, ses: notaSesi(40, 0.8, SR, "telli", 0.5, 5 + i), sapma: sapma(i) }));
    const iyi = calistir(p, GITAR, vurus((i) => ((i * 13) % 5) * 0.008 - 0.016));
    expect(iyi.basarili).toBe(true);
    expect(iyi.rapor).toMatch(/16 vuruştan 16'i zamanında|16 vuruştan 15'i zamanında/);
    // Öğrenci hızlanıyor: vuruş arası 0,925 sn (tempo ~65).
    const hizli = calistir(p, GITAR, vurus((i) => -i * 0.075));
    expect(hizli.rapor).toMatch(/hızlandı/);
  });
  it("akor: Em ve Am tanınır; Am yerine C yanlış", () => {
    const p = planKur(adim({ tur: "akor", hedef: { akorlar: "Em Am", olcu: 4, vurus: "A A A A", tempo: 60, tekrar: 2 } }), GITAR, KATALOG)!;
    expect(p.akorlar.map((a) => a.ad)).toEqual(["Em", "Am", "Em", "Am"]);
    expect(p.akorlar[0].notalar).toEqual([40, 47, 52, 55, 59, 64]);
    const sekil = (ad: string) => p.akorlar.find((a) => a.ad === ad)!.notalar;
    const C = [48, 52, 55, 60, 64];
    const olay = (hangi: (ad: string) => number[]) => p.vuruslar.map((v, i) => ({ vurus: v.vurus, ses: akorSesi(hangi(p.akorlar[Math.floor(v.vurus / 4)].ad), 0.95, SR, "telli", v.tur, 0.5, 14, 3 + i) }));
    const iyi = calistir(p, GITAR, olay(sekil));
    expect(iyi.akorIsaretleri).toEqual(["dogru", "dogru", "dogru", "dogru"]);
    expect(iyi.basarili).toBe(true);
    const kotu = calistir(p, GITAR, olay((ad) => (ad === "Am" ? C : sekil(ad))));
    expect(kotu.akorIsaretleri).toEqual(["dogru", "yanlis", "dogru", "yanlis"]);
    expect(kotu.rapor).toMatch(/Am yerine C gibi/);
  });
});

describe("kısık ses: uzaktaki çalgı, duyarlılığı düşük mikrofon (30 dB aşağıda)", () => {
  const KISIK = 0.03;
  const nota = planKur(adim({ hedef: { notalar: "E2 A2 D3 G3 B3 E4", tempo: 60 } }), GITAR, KATALOG)!;
  const ritim = planKur(adim({ tur: "ritim", hedef: { vurus: "A A A A", tempo: 60, olcu: 4 } }), GITAR, KATALOG)!;
  const vuruslar = (yok: number[] = []) =>
    ritim.vuruslar.map((v, i) => ({ vurus: v.vurus, ses: notaSesi(40, 0.8, SR, "telli", 0.5, 5 + i) })).filter((_, i) => !yok.includes(i));
  it("notalar duyulur", () => {
    const s = calistir(nota, GITAR, notaOlaylari(nota, "telli"), true, KISIK);
    expect(s.rapor).toContain("Doğru: 6/6");
  });
  it("vuruşlar duyulur; kaçan vuruşun yerini metronom tıkı doldurmaz", () => {
    expect(calistir(ritim, GITAR, vuruslar(), true, KISIK).basarili).toBe(true);
    for (const kazanc of [1, KISIK]) expect(calistir(ritim, GITAR, vuruslar([2, 5, 7]), true, kazanc).rapor, String(kazanc)).toMatch(/3 vuruş duyulmadı/);
  });
  it("akorlar tanınır", () => {
    const p = planKur(adim({ tur: "akor", hedef: { akorlar: "Em Am", olcu: 4, vurus: "A A A A", tempo: 60, tekrar: 2 } }), GITAR, KATALOG)!;
    const o = p.vuruslar.map((v, i) => ({ vurus: v.vurus, ses: akorSesi(p.akorlar[Math.floor(v.vurus / 4)].notalar, 0.95, SR, "telli", v.tur, 0.5, 14, 3 + i) }));
    expect(calistir(p, GITAR, o, true, KISIK).akorIsaretleri).toEqual(["dogru", "dogru", "dogru", "dogru"]);
  });
  it("çalınmayan kayıtta metronom tıkı çalış sayılmaz", () => {
    const p = planKur(adim({ hedef: { notalar: "E2 A2 D3 G3 B3 E4 E2 A2 D3 G3 B3 E4", tempo: 140 } }), GITAR, KATALOG)!;
    for (const kazanc of [1, 0.3, KISIK]) expect(calistir(p, GITAR, [], true, kazanc).rapor, String(kazanc)).toMatch(/neredeyse hiç ses/);
  });
});
