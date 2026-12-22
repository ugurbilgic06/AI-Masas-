// Gerçek enstrüman kayıtlarıyla ölçüm (NSynth test kümesi, Google Magenta, CC BY 4.0). Yalnız OLCUM=1 ile çalışır:
//   OLCUM=1 NSYNTH=/yol/nsynth-test npx vitest run test/olcum
// Veri depoda değildir; sonuçlar /mnt/project-files/enstruman/test/ altına yazılır.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { yin } from "../../src/muzik/yin";
import { kromaHesapla, akorKarari, notaVarligi } from "../../src/muzik/kroma";
import { frekMidi, akorCoz, notaMidi } from "../../src/muzik/nota";
import { GEVSEK_PAY, OktavKilidi, telBul } from "../../src/muzik/akort";
import { ortanca } from "../../src/muzik/olaylar";
import { ADIM, Cozumleyici, EN_AZ, enstrumanAyari } from "../../src/muzik/ozellik";

const VERI = process.env.NSYNTH || "/home/user/muzik-test/veri/nsynth-test";
const calis = process.env.OLCUM === "1" && existsSync(join(VERI, "examples.json"));
const SR = 16000;

type Ornek = { pitch: number; velocity: number; instrument_family_str: string; instrument_source_str: string; instrument_str: string };

function wav(ad: string): Float32Array {
  const b = readFileSync(join(VERI, "audio", ad + ".wav"));
  let p = 12;
  while (p < b.length) {
    const id = b.toString("ascii", p, p + 4);
    const boy = b.readUInt32LE(p + 4);
    if (id === "data") {
      const n = boy / 2;
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) y[i] = b.readInt16LE(p + 8 + 2 * i) / 32768;
      return y;
    }
    p += 8 + boy + (boy & 1);
  }
  throw new Error("data yok");
}

// Sabit tohumlu rastgele sayı (sonuçlar tekrarlanabilir olsun).
let tohum = 12345;
const rnd = () => ((tohum = (tohum * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

/** Yeniden örnekleyerek perde kaydırma (yarım ses). */
function kaydir(y: Float32Array, yarim: number): Float32Array {
  if (!yarim) return y;
  const o = 2 ** (yarim / 12);
  const n = Math.floor(y.length / o);
  const z = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = i * o;
    const a = Math.floor(k);
    const f = k - a;
    z[i] = (y[a] ?? 0) * (1 - f) + (y[a + 1] ?? 0) * f;
  }
  return z;
}

describe.skipIf(!calis)("NSynth ölçümü", () => {
  const ornekler: Record<string, Ornek> = calis ? JSON.parse(readFileSync(join(VERI, "examples.json"), "utf8")) : {};
  const havuz = (aile: string, kaynak: string) => {
    const d = new Map<number, string[]>();
    for (const [k, v] of Object.entries(ornekler))
      if (v.instrument_family_str === aile && v.instrument_source_str === kaynak && [75, 100, 127].includes(v.velocity)) {
        const l = d.get(v.pitch) ?? [];
        l.push(k);
        d.set(v.pitch, l);
      }
    return d;
  };
  const notaSesi = (h: Map<number, string[]>, hedef: number): Float32Array | null => {
    const aday: [number, string][] = [];
    for (const [p, l] of h) if (Math.abs(p - hedef) <= 3) for (const k of l) aday.push([p, k]);
    if (!aday.length) return null;
    aday.sort((a, b) => Math.abs(a[0] - hedef) - Math.abs(b[0] - hedef));
    const [p, k] = aday[Math.floor(rnd() * Math.min(4, aday.length))];
    return kaydir(wav(k), hedef - p);
  };
  const sonuc: Record<string, unknown> = {};

  // Akort aletinin uygulamadaki zinciri: her tel en kalından beş yarım ses pes, en inceden üç yarım ses tize kadar gevşek
  // ya da gergin sayılır; seçilen tel gerçekten en yakın tel mi, uzak tele "akortlu" deniyor mu?
  it("akort aleti: gevşek ve gergin teller", () => {
    const calgilar: [string, string, string, string][] = [
      ["gitar akustik", "guitar", "acoustic", "E2 A2 D3 G3 B3 E4"],
      ["bas elektro", "bass", "electronic", "E1 A1 D2 G2"],
      ["keman", "string", "acoustic", "G3 D4 A4 E5"],
    ];
    const cikti: Record<string, string> = {};
    for (const [ad, aile, kaynak, akort] of calgilar) {
      const teller = akort.split(" ").map((n) => notaMidi(n)!);
      const ayar = enstrumanAyari(teller[0] - GEVSEK_PAY, teller[teller.length - 1] + 20);
      let kare = 0;
      let yanlisTel = 0;
      let yanlisAkortlu = 0;
      for (const [k, v] of Object.entries(ornekler)) {
        if (v.instrument_family_str !== aile || v.instrument_source_str !== kaynak || ![75, 100, 127].includes(v.velocity)) continue;
        if (v.pitch < teller[0] - 5 || v.pitch > teller[teller.length - 1] + 3) continue;
        const uzaklik = teller.map((t) => Math.abs(v.pitch - t));
        const y = wav(k).slice(0, SR * 3);
        const c = new Cozumleyici(ayar);
        const kilit = new OktavKilidi();
        const son: number[] = [];
        for (let i = 0; i + ADIM <= y.length; i += ADIM) {
          c.ekle(y.subarray(i, i + ADIM), i / SR);
          const { f0, guven, rms } = c.canli;
          if (!(f0 > 0 && guven >= 0.8 && rms > EN_AZ.nota)) continue;
          son.push(kilit.ekle(frekMidi(f0), rms));
          if (son.length > 5) son.shift();
          const r = telBul(ortanca(son), teller)!;
          kare++;
          if (uzaklik[r.tel] > Math.min(...uzaklik) + 0.01) yanlisTel++;
          if (Math.abs(r.fark) <= 0.05 && uzaklik[r.tel] >= 1) yanlisAkortlu++;
        }
      }
      cikti[ad] = `${kare} karede yanlış tel %${((100 * yanlisTel) / kare).toFixed(2)}, yanlış "akortlu" %${((100 * yanlisAkortlu) / kare).toFixed(2)}`;
      expect(yanlisTel / kare, ad).toBeLessThan(0.01);
      expect(yanlisAkortlu / kare, ad).toBeLessThan(0.002);
    }
    sonuc["akort aleti"] = cikti;
  }, 600_000);

  it("tek nota (YIN)", () => {
    const aileler: [string, string, string, number, number][] = [
      // Ders aralıkları: gitar Mi2-La5, bas Mi1-Sol3, piyano La2-Do6, keman Sol3-Mi6.
      ["gitar akustik", "guitar", "acoustic", 40, 81],
      ["bas elektro", "bass", "electronic", 28, 55],
      ["piyano akustik", "keyboard", "acoustic", 45, 84],
      ["yaylı akustik", "string", "acoustic", 55, 88],
    ];
    const d = new Float32Array(2048);
    for (const [ad, aile, kaynak, alt, ust] of aileler) {
      let n = 0;
      let dogru = 0;
      let sent10 = 0;
      let oktavsiz = 0;
      const hatalar: string[] = [];
      const sentler: number[] = [];
      for (const [k, v] of Object.entries(ornekler)) {
        if (v.instrument_family_str !== aile || v.instrument_source_str !== kaynak || v.pitch < alt || v.pitch > ust) continue;
        if (n >= 250) break;
        const y = wav(k);
        const pencere = v.pitch < 40 ? 2048 : 1024;
        const fmin = v.pitch < 40 ? 28 : 60;
        // 0,1-0,9 sn arasındaki kareler, güvenli olanların ortancası
        const m: number[] = [];
        for (let s = Math.floor(0.1 * SR); s + pencere < 0.9 * SR; s += 256) {
          const p = yin(y.subarray(s, s + pencere), SR, fmin, 2000, 0.1, d);
          if (p.f0 > 0 && p.guven > (aile === "keyboard" ? 0.6 : 0.8)) m.push(frekMidi(p.f0));
        }
        if (!m.length) {
          n++;
          if (hatalar.length < 10) hatalar.push(`${v.pitch}→sessiz`);
          continue;
        }
        m.sort((a, b) => a - b);
        const med = m[Math.floor(m.length / 2)];
        n++;
        if (Math.abs(med - v.pitch) < 0.5 || (aile !== "keyboard" && Math.abs(Math.abs(med - v.pitch) - 12) < 0.5)) oktavsiz++;
        if (Math.abs(med - v.pitch) < 0.5) {
          dogru++;
          if (Math.abs(med - v.pitch) * 100 <= 10) sent10++;
          sentler.push(Math.abs(med - v.pitch) * 100);
        } else if (hatalar.length < 10) hatalar.push(`${v.pitch}→${med.toFixed(1)}`);
      }
      sentler.sort((a, b) => a - b);
      sonuc[`nota: ${ad}`] = { n, dogru_yuzde: +((100 * dogru) / n).toFixed(1), ders_dogru_yuzde: +((100 * oktavsiz) / n).toFixed(1), sent10_yuzde: +((100 * sent10) / Math.max(1, dogru)).toFixed(1), sent_ortanca: +(sentler[Math.floor(sentler.length / 2)] ?? 0).toFixed(1), hatalar };
    }
    console.log(sonuc);
    expect(Object.keys(sonuc).length).toBe(4);
  }, 600_000);

  it("akor adı (kroma şablonu)", () => {
    const gitar = havuz("guitar", "acoustic");
    const piyano = havuz("keyboard", "acoustic");
    const yap = (h: Map<number, string[]>, notalar: number[], gecikmeMs: number): Float32Array | null => {
      const toplam = new Float32Array(Math.floor(2.5 * SR));
      for (let i = 0; i < notalar.length; i++) {
        const y = notaSesi(h, notalar[i]);
        if (!y) return null;
        const bas = Math.floor((i * gecikmeMs * SR) / 1000);
        for (let j = 0; j < y.length && bas + j < toplam.length; j++) toplam[bas + j] += y[j];
      }
      let m = 0;
      for (const v of toplam) m = Math.max(m, Math.abs(v));
      for (let i = 0; i < toplam.length; i++) toplam[i] = (0.8 * toplam[i]) / (m + 1e-9);
      return toplam;
    };
    const HARF = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const dene = (ad: string, h: Map<number, string[]>, uret: () => { notalar: number[]; akor: string }, adet: number, gecikme: number, uzunlukSn = 1.0) => {
      let n = 0;
      let dogru = 0;
      let yakin = 0;
      let yanlisAlarm = 0;
      let denetlenen = 0;
      const hatalar: string[] = [];
      for (let i = 0; i < adet; i++) {
        const { notalar, akor } = uret();
        const y = yap(h, notalar, gecikme);
        if (!y) continue;
        const r = kromaHesapla(y, SR, Math.floor(0.06 * SR), Math.floor(uzunlukSn * SR));
        const k = akorKarari(r.kroma, akor);
        n++;
        if (k.dogru) dogru++;
        else if (k.yakin) yakin++;
        else if (hatalar.length < 12) hatalar.push(`${akor}→${k.enIyi}`);
        for (const v of notaVarligi(r.spektrum, r.n, SR, notalar, r.kayma)) {
          if (!v.denetlenir) continue;
          denetlenen++;
          if (v.zayif) yanlisAlarm++;
        }
      }
      sonuc[`akor: ${ad}`] = { n, dogru_yuzde: +((100 * dogru) / n).toFixed(1), yakin, boguk_yanlis_alarm_yuzde: +((100 * yanlisAlarm) / Math.max(1, denetlenen)).toFixed(1), ornek_hatalar: hatalar };
    };
    const gitarAkoru = () => {
      const kok = 40 + Math.floor(rnd() * 16);
      const minor = rnd() < 0.5;
      const ucuncu = minor ? 3 : 4;
      const tel = 4 + Math.floor(rnd() * 3);
      const notalar = [kok, kok + 7, kok + 12, kok + 12 + ucuncu, kok + 19, kok + 24].slice(0, tel);
      return { notalar, akor: HARF[kok % 12] + (minor ? "m" : "") };
    };
    const piyanoAkoru = () => {
      const kok = 48 + Math.floor(rnd() * 19);
      const minor = rnd() < 0.5;
      const notalar = [kok, kok + (minor ? 3 : 4), kok + 7];
      if (rnd() < 0.5) notalar.push(kok + 12);
      return { notalar, akor: HARF[kok % 12] + (minor ? "m" : "") };
    };
    const sekil = (perde: string, teller: string[]) =>
      perde
        .split("")
        .map((c, i) => (c === "x" ? null : notaMidi(teller[i])! + parseInt(c, 10)))
        .filter((x): x is number => x != null);
    const GITAR = ["E2", "A2", "D3", "G3", "B3", "E4"];
    const UKULELE = ["G4", "C4", "E4", "A4"];
    const dersAkorlari: [string, number[]][] = [
      ["Em", sekil("022000", GITAR)],
      ["Am", sekil("x02210", GITAR)],
      ["C", sekil("x32010", GITAR)],
      ["G", sekil("320003", GITAR)],
      ["D", sekil("xx0232", GITAR)],
    ];
    const ukuleleAkorlari: [string, number[]][] = [
      ["C", sekil("0003", UKULELE)],
      ["Am", sekil("2000", UKULELE)],
      ["F", sekil("2010", UKULELE)],
      ["G", sekil("0232", UKULELE)],
    ];
    const piyanoDers: [string, number[]][] = [
      ["C", [48, 52, 55]],
      ["G7", [47, 53, 55]],
      ["F", [48, 53, 57]],
    ];
    let sira = 0;
    dene("gitar rastgele (tel tel 15 ms)", gitar, gitarAkoru, 120, 15);
    dene("piyano rastgele blok", piyano, piyanoAkoru, 120, 0);
    sira = 0;
    dene("gitar ders akorları (Em Am C G D)", gitar, () => { const [a, n] = dersAkorlari[sira++ % dersAkorlari.length]; return { akor: a, notalar: n }; }, 100, 15);
    sira = 0;
    dene("ukulele ders akorları (gitar sesiyle)", gitar, () => { const [a, n] = ukuleleAkorlari[sira++ % ukuleleAkorlari.length]; return { akor: a, notalar: n }; }, 80, 15);
    sira = 0;
    dene("piyano ders akorları (C G7 F)", piyano, () => { const [a, n] = piyanoDers[sira++ % piyanoDers.length]; return { akor: a, notalar: n }; }, 60, 0);
    sira = 0;
    dene("gitar ders akorları, yarım vuruş (0,45 sn)", gitar, () => { const [a, n] = dersAkorlari[sira++ % dersAkorlari.length]; return { akor: a, notalar: n }; }, 100, 15, 0.45);
    console.log(JSON.stringify(sonuc, null, 1));
    if (existsSync("/mnt/project-files/enstruman/test")) writeFileSync("/mnt/project-files/enstruman/test/uygulama-olcum-sonuc.json", JSON.stringify(sonuc, null, 1));
    expect(akorCoz("Em")).toBeTruthy();
  }, 600_000);
});
