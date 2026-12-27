// Alıştırma planı ve değerlendirme. Plan: dersteki hedeften (notalar, akorlar, vuruş deseni, tempo) beklenen
// olayların zaman çizelgesi. Değerlendirme: kayıttaki kareler ve ham sesle karşılaştırma; ekrandaki satırlar ve
// hocaya giden "telefon raporu" metni. Hocanın notalar hakkındaki her yorumu yalnız bu rapora dayanır.

import { t } from "../dil/dil";
import { adimMetni } from "../icerik/katalog";
import type { Adim, Enstruman, Katalog } from "../icerik/tipler";
import { akorKarari, kromaHesapla, notaVarligi } from "./kroma";
import { adCevir, akorCoz, notaAdi, notaMidi, notalar as notaListesi, sureler as sureListesi, type Adlandirma } from "./nota";
import { dogru, hizala, ortanca, parcalar, tepeler, yuzdelik, type Beklenen, type NotaParcasi } from "./olaylar";
import { EN_AZ, SR, type Kareler } from "./ozellik";
import { genlikSpektrumu } from "./fft";
import { bolmeAdi, desenCoz, desenVurusu, olcuVurusu, vurusAdi } from "./vurmali";

export type Vurus = { vurus: number; tur: string };
export type AkorYeri = { ad: string; bas: number; sure: number; notalar: number[]; teller: string[] };

export type Plan = {
  tur: "nota" | "akor" | "ritim" | "serbest" | "vurmali";
  tempo: number;
  /** Sayım vuruşu (alıştırmadan önce). */
  sayim: number;
  /** Alıştırmanın vuruş sayısı (sayım hariç). */
  vurusSayisi: number;
  /** Beklenen notalar (t ve sure: vuruş). */
  notalar: Beklenen[];
  eslik: Beklenen[];
  akorlar: AkorYeri[];
  vuruslar: Vurus[];
  sureSn: number;
  /** Ekrandaki ve rapordaki adı. */
  baslik: string;
  /** Bir ölçüdeki vuruş (metronomun ölçü başı vurgusu; yoksa 4). */
  olcu?: number;
  /** Vurmalı desen: bir vuruştaki bölüm, bir turdaki bölüm ve vuruş sayısı, yazımı. */
  bolum?: number;
  desenBoy?: number;
  desenVurus?: number;
  desenYazi?: string;
};

const VURUS_TURU = new Set(["A", "Y", "V", "X"]);

/** Dersteki hedeften plan. ek: hocanın dinle aracıyla verdiği tempo ve tekrar. */
export function planKur(adim: Adim, enst: Enstruman | undefined, katalog: Pick<Katalog, "sekiller" | "piyano_akor">, ek: { tempo?: number | null; tekrar?: number | null } = {}): Plan | null {
  const h = adim.hedef ?? {};
  const tempo = Math.max(30, Math.min(200, Math.round(ek.tempo || h.tempo || 60)));
  const bos: Plan = { tur: "nota", tempo, sayim: 4, vurusSayisi: 0, notalar: [], eslik: [], akorlar: [], vuruslar: [], sureSn: 0, baslik: adimMetni(adim, "baslik") };
  if (adim.tur === "nota" && h.notalar) {
    const n = notaListesi(h.notalar);
    const s = sureListesi(h.sureler, n.length);
    const tekrar = Math.max(1, Math.min(4, ek.tekrar || 1));
    let v = 0;
    const notalar: Beklenen[] = [];
    for (let r = 0; r < tekrar; r++)
      n.forEach((m, i) => {
        notalar.push({ midi: m, t: v, sure: s[i] });
        v += s[i];
      });
    let eslik: Beklenen[] = [];
    if (h.eslik) {
      const e = notaListesi(h.eslik);
      // Eşlik notaları ezgiyle aynı uzunluğa eşit bölünür (her biri bir ölçü ya da iki vuruş).
      const her = v / Math.max(1, e.length * tekrar);
      let ev = 0;
      for (let r = 0; r < tekrar; r++)
        for (const m of e) {
          eslik.push({ midi: m, t: ev, sure: her });
          ev += her;
        }
    }
    return { ...bos, tur: "nota", vurusSayisi: v, notalar, eslik };
  }
  if (adim.tur === "akor" && h.akorlar) {
    const adlar = h.akorlar.split(/\s+/).filter(Boolean);
    const olcu = Math.max(1, h.olcu || 4);
    const desen = (h.vurus || "A A A A").split(/\s+/).filter(Boolean);
    const tekrar = Math.max(1, Math.min(8, ek.tekrar || h.tekrar || 1));
    const adimSure = olcu / desen.length;
    const akorlar: AkorYeri[] = [];
    const vuruslar: Vurus[] = [];
    let v = 0;
    for (let r = 0; r < tekrar; r++)
      for (const ad of adlar) {
        const { notalar, teller } = akorNotalari(ad, enst, katalog);
        akorlar.push({ ad, bas: v, sure: olcu, notalar, teller });
        desen.forEach((d, i) => {
          if (VURUS_TURU.has(d)) vuruslar.push({ vurus: v + i * adimSure, tur: d });
        });
        v += olcu;
      }
    return { ...bos, tur: "akor", vurusSayisi: v, akorlar, vuruslar };
  }
  if (adim.tur === "ritim" && h.vurus) {
    const olcu = Math.max(1, h.olcu || 4);
    const desen = h.vurus.split(/\s+/).filter(Boolean);
    const tekrar = Math.max(1, Math.min(8, ek.tekrar || h.tekrar || 4));
    const adimSure = olcu / desen.length;
    const vuruslar: Vurus[] = [];
    for (let r = 0; r < tekrar; r++) desen.forEach((d, i) => VURUS_TURU.has(d) && vuruslar.push({ vurus: r * olcu + i * adimSure, tur: d }));
    return { ...bos, tur: "ritim", vurusSayisi: tekrar * olcu, vuruslar };
  }
  if (adim.tur === "serbest") return { ...bos, tur: "serbest", sayim: 0, sureSn: Math.max(10, Math.min(300, h.sure_sn || 60)) };
  if (adim.tur === "vurmali" && h.desen) {
    const d = desenCoz(h.desen, { bolum: h.bolum, olcu: h.olcu_yazi });
    if (!d) return null;
    const tempo = Math.max(30, Math.min(260, Math.round(ek.tempo || h.tempo || d.tempo)));
    const tekrar = Math.max(1, Math.min(8, ek.tekrar || h.tekrar || 2));
    const turVurus = desenVurusu(d);
    const vuruslar: Vurus[] = [];
    for (let r = 0; r < tekrar; r++) d.bolmeler.forEach((bl, i) => bl.length && vuruslar.push({ vurus: r * turVurus + i / d.bolum, tur: bl.join("") }));
    const yazi = d.bolmeler.map((bl) => (bl.length ? bl.join("") : "-")).join(d.bolmeler.some((bl) => bl.length > 1) ? " " : "");
    return {
      ...bos,
      tempo,
      tur: "vurmali",
      vurusSayisi: Math.round(tekrar * turVurus * 1000) / 1000,
      vuruslar,
      olcu: olcuVurusu(d),
      bolum: d.bolum,
      desenBoy: d.bolmeler.length,
      desenVurus: vuruslar.length / tekrar,
      desenYazi: yazi,
    };
  }
  return null;
}

/** Akorun beklenen notaları: gitar ve ukulelede şekil + akort, piyanoda ders notaları. */
export function akorNotalari(ad: string, enst: Enstruman | undefined, katalog: Pick<Katalog, "sekiller" | "piyano_akor">): { notalar: number[]; teller: string[] } {
  if (!enst) return { notalar: [], teller: [] };
  const sekil = katalog.sekiller[enst.id]?.[ad];
  const akort = enst.akortlar?.[0];
  if (sekil && akort && sekil.perde.length === akort.teller.length) {
    const notalar: number[] = [];
    const teller: string[] = [];
    const say = akort.teller.length;
    sekil.perde.split("").forEach((c, i) => {
      const acik = notaMidi(akort.teller[i]);
      if (c === "x" || acik == null) return;
      notalar.push(acik + parseInt(c, 10));
      teller.push(String(say - i));
    });
    return { notalar, teller };
  }
  const p = katalog.piyano_akor[ad];
  if (enst.id === "piyano" && p) {
    const notalar = notaListesi(p).filter((x): x is number => x != null);
    return { notalar, teller: [] };
  }
  return { notalar: [], teller: [] };
}

/** Planın toplam süresi (sn): sayım + alıştırma + kuyruk. */
export function planSuresi(p: Plan): number {
  const b = 60 / p.tempo;
  if (p.tur === "serbest") return p.sureSn;
  return (p.sayim + p.vurusSayisi) * b + 1.6;
}

// ---------------------------------------------------------------- değerlendirme

export type Satir = { durum: "iyi" | "orta" | "kotu" | "bilgi"; metin: string };
export type NotaIsareti = "dogru" | "oktav" | "yanlis" | "eksik";

export type Sonuc = {
  basarili: boolean;
  puan: number;
  baslik: string;
  satirlar: Satir[];
  rapor: string;
  /** Nota alıştırmasında her beklenen notanın sonucu (ekrandaki dizide renk). */
  isaretler?: NotaIsareti[];
  /** Akor alıştırmasında her akor yerinin sonucu. */
  akorIsaretleri?: ("dogru" | "yakin" | "yanlis" | "sessiz")[];
};

export type Kayit = {
  kareler: Kareler;
  ses: Float32Array;
  sesN: number;
  sesT0: number;
  /** Alıştırmanın ilk vuruşunun saati (AudioContext). */
  t0: number;
  /** Sayım tıklarının saatleri. */
  tiklar: number[];
  /** Kayıtlı cihaz gecikmesi (sn), yoksa null. */
  gecikme: number | null;
};

export type Baglam = { enst?: Enstruman; dil: string; ad: Adlandirma };

const R = (dil: string, tr: string, en: string) => (dil === "tr" ? tr : en);
const ms = (sn: number) => Math.round(sn * 1000);
const yuz = (x: number) => Math.round(100 * x);

function oktavsizMi(enst?: Enstruman) {
  return !!enst?.akortlar?.[0]?.oktavsiz;
}
const piyanoMu = (enst?: Enstruman) => enst?.aile === "klavyeli";
/** tepeler'in gucluPay ayarı (gerçek gitar ve bas kayıtlarında ölçüldü): tel tınlarken gelen vuruş da duyulur. */
const GUCLU = 0.4;
const gucluPay = (enst?: Enstruman) => (enst?.aile === "telli" || enst?.aile === "klavyeli" ? GUCLU : 0);

/**
 * Kaydın sessizlik ölçüleri (RMS). gurultu: çalmaya başlamadan önceki enerjinin %20'lik değeri; calis: çalış sayılan en düşük
 * düzey. Sayımda öğrenci daha çalmaz, o sıradaki en yüksek düzey metronom tıkının alçak banda sızanıdır: tık mikrofona
 * güçlü giriyorsa ölçüler yükselir (en çok 0,0008 ve 0,004), kaçan vuruşun yerini tık doldurmasın.
 */
function sessizlik(k: Kareler, t0: number, sayimli = true): { gurultu: number; calis: number } {
  let n = 0;
  let tepe = 0;
  for (; n < k.n && k.t[n] < t0 - 0.15; n++) if (sayimli) tepe = Math.max(tepe, k.rms[n]);
  const v = n >= 10 ? yuzdelik(k.rms, n, 0.2) : yuzdelik(k.rms, k.n, 0.05);
  const gurultu = Math.max(0.0002, v, Math.min(0.0008, 0.4 * tepe));
  return { gurultu, calis: Math.max(EN_AZ.calis, 4 * gurultu, Math.min(0.004, 1.2 * tepe)) };
}

/** Cihaz gecikmesi: sayım tıklarının mikrofona dönüşü (hoparlörden çalıyorsa). */
export function gecikmeBul(k: Kareler, tiklar: number[]): number | null {
  if (tiklar.length < 3) return null;
  const bas = k.t.findIndex((x) => x >= tiklar[0] - 0.05);
  if (bas < 0) return null;
  let bit = bas;
  while (bit < k.n && k.t[bit] < tiklar[tiklar.length - 1] + 0.5) bit++;
  const tp = tepeler(k.tik, bas, bit, { delta: 0.2, enAzAraKare: 8 }).map((i) => k.t[i]);
  const farklar: number[] = [];
  for (const c of tiklar) {
    const aday = tp.filter((x) => x >= c - 0.01 && x <= c + 0.4).sort((a, b) => a - b)[0];
    if (aday != null) farklar.push(aday - c);
  }
  if (farklar.length < 3) return null;
  const o = ortanca(farklar);
  const sapma = ortanca(farklar.map((x) => Math.abs(x - o)));
  return sapma < 0.02 ? o : null;
}

type Zaman = { sapmalar: number[]; kaydirma: number; ortMutlak: number; tempoOran: number };

/** Eşlenen olayların zaman sapması. gecikme biliniyorsa çıkarılır; yoksa ortanca kayma çıkarılır (en çok 0,35 sn). */
function zamanlama(beklenen: number[], duyulan: number[], gecikme: number | null): Zaman {
  if (!beklenen.length) return { sapmalar: [], kaydirma: 0, ortMutlak: 0, tempoOran: 1 };
  const ham = beklenen.map((b, i) => duyulan[i] - b);
  const kaydirma = gecikme ?? Math.max(-0.15, Math.min(0.35, ortanca(ham)));
  const sapmalar = ham.map((x) => x - kaydirma);
  const ortMutlak = sapmalar.reduce((s, x) => s + Math.abs(x), 0) / sapmalar.length;
  const d = beklenen.length >= 4 ? dogru(beklenen, duyulan) : { b: 1 };
  return { sapmalar, kaydirma, ortMutlak, tempoOran: d.b > 0 ? 1 / d.b : 1 };
}

function tempoCumlesi(z: Zaman, tempo: number, dil: string): string | null {
  if (Math.abs(z.tempoOran - 1) < 0.08) return null;
  const yeni = Math.round(tempo * z.tempoOran);
  return z.tempoOran > 1 ? R(dil, `tempo hızlandı (ortalama ${yeni}, hedef ${tempo})`, `tempo rushed (about ${yeni}, target ${tempo})`) : R(dil, `tempo yavaşladı (ortalama ${yeni}, hedef ${tempo})`, `tempo dragged (about ${yeni}, target ${tempo})`);
}

/** Kaydı değerlendirir. */
export function degerlendir(p: Plan, kayit: Kayit, b: Baglam): Sonuc {
  if (p.tur === "nota") return notaDegerlendir(p, kayit, b);
  if (p.tur === "akor") return akorDegerlendir(p, kayit, b);
  if (p.tur === "ritim") return ritimDegerlendir(p, kayit, b);
  if (p.tur === "vurmali") return vurmaliDegerlendir(p, kayit, b);
  return serbestDegerlendir(p, kayit, b);
}

function sessizMi(k: Kareler, esik: number, bas: number, bit: number): boolean {
  let say = 0;
  let top = 0;
  for (let i = 0; i < k.n; i++)
    if (k.t[i] >= bas && k.t[i] <= bit) {
      top++;
      if (k.rms[i] > esik) say++;
    }
  return top > 0 && say / top < 0.04;
}

const sessizSonuc = (dil: string, baslik: string): Sonuc => ({
  basarili: false,
  puan: 0,
  baslik: t("Ses duyulmadı"),
  satirlar: [{ durum: "kotu", metin: t("Telefon neredeyse hiç ses duymadı. Telefonu enstrümana yaklaştır ve tekrar dene.") }],
  rapor: R(dil, `Alıştırma "${baslik}": telefon çalma süresince neredeyse hiç ses duymadı (öğrenci çalmadı ya da telefon çok uzakta).`, `Exercise "${baslik}": the phone heard almost no sound while it listened (the student did not play or the phone is too far away).`),
});

// ---------------------------------------------------------------- nota

function notaDegerlendir(p: Plan, kayit: Kayit, ba: Baglam): Sonuc {
  const { kareler: k } = kayit;
  const { dil, ad, enst } = ba;
  const b = 60 / p.tempo;
  const { gurultu, calis } = sessizlik(k, kayit.t0);
  const bitis = kayit.t0 + (p.vurusSayisi + 1.4) * b;
  if (sessizMi(k, calis, kayit.t0 - 0.2, bitis)) return sessizSonuc(dil, p.baslik);
  const gecikme = gecikmeBul(k, kayit.tiklar) ?? kayit.gecikme;
  const L = gecikme ?? 0.08;
  const i0 = Math.max(0, k.t.findIndex((x) => x >= kayit.t0 - b * 0.5));
  let i1 = i0;
  while (i1 < k.n && k.t[i1] <= bitis) i1++;
  const vur = tepeler(k.aki, i0, i1, { enAzAraKare: Math.max(4, Math.round((b * 0.3) / 0.016)), enerji: k.rms, enAzEnerji: gurultu * 2.5, gucluPay: gucluPay(enst) });
  const piyano = piyanoMu(enst);
  const duyulan = parcalar(k, { guvenEsik: piyano ? 0.6 : 0.78, gurultu, vuruslar: vur, oktavKatla: !piyano }, i0, i1);
  // Parçanın başını en yakın vuruş anına çek: YIN perdeyi 30-60 ms, piyanoda çekicin sesi yüzünden 250 ms'ye kadar geç bulur.
  let onceki = -Infinity;
  for (const d of duyulan) {
    const enErken = Math.max(d.bas - (piyano ? 0.28 : 0.12), onceki + 0.05);
    const v = vur.map((i) => k.t[i]).filter((x) => x >= enErken && x <= d.bas + 0.03).pop();
    if (v != null) d.bas = v;
    onceki = d.bas;
  }
  const beklenen = p.notalar.filter((x) => x.midi != null).map((x) => ({ ...x, t: kayit.t0 + L + x.t * b, sure: x.sure * b }));
  const oktavsiz = oktavsizMi(enst);
  const tol = oktavsiz ? 45 : 50;
  const es = hizala(beklenen, duyulan, b, oktavsiz, tol);
  const isaretler: NotaIsareti[] = beklenen.map(() => "eksik");
  const eslenen: { bi: number; p: NotaParcasi; tur: string }[] = [];
  let fazla = 0;
  for (const e of es) {
    if (e.b == null) {
      const d = duyulan[e.p];
      if (d.bit - d.bas > 0.12) fazla++;
      continue;
    }
    const tur = e.tur === "oktav" && !piyano ? "dogru" : e.tur;
    isaretler[e.b] = tur as NotaIsareti;
    if (e.p != null) eslenen.push({ bi: e.b, p: duyulan[e.p], tur });
  }
  const n = beklenen.length;
  const dogruSay = isaretler.filter((x) => x === "dogru").length;
  const oktavSay = isaretler.filter((x) => x === "oktav").length;
  const eksik = isaretler.filter((x) => x === "eksik").length;
  const yanlislar = eslenen.filter((x) => x.tur === "yanlis");
  // Zamanlama (bütün eşlenenler).
  const z = zamanlama(
    eslenen.map((x) => beklenen[x.bi].t - L),
    eslenen.map((x) => x.p.bas),
    gecikme != null ? gecikme : null,
  );
  const tolZaman = Math.min(0.16, 0.1 + 0.05 * b);
  const zamaninda = z.sapmalar.filter((x) => Math.abs(x) <= tolZaman).length;
  // Perde (doğru notalarda, sent).
  const sentler = eslenen
    .filter((x) => x.tur === "dogru")
    .map((x) => {
      let d = (x.p.midi - (beklenen[x.bi].midi as number)) * 100;
      while (d > 600) d -= 1200;
      while (d < -600) d += 1200;
      return { bi: x.bi, d };
    });
  const ortSent = sentler.length ? sentler.reduce((s, x) => s + x.d, 0) / sentler.length : 0;
  const sentEsik = enst?.aile === "yayli" ? 20 : 25;
  const kaymis = sentler.filter((x) => Math.abs(x.d) > sentEsik);
  // Uzun notalar (2 vuruş ve üstü): süreklilik ve denge.
  const uzun = eslenen.filter((x) => p.notalar.filter((y) => y.midi != null)[x.bi]?.sure >= 2 && x.tur === "dogru");
  const dogruOran = (dogruSay + (piyano ? 0 : oktavSay)) / Math.max(1, n);
  const zamanOran = eslenen.length ? zamaninda / eslenen.length : 0;
  const basarili = dogruOran >= 0.85 && z.ortMutlak <= 0.15;
  const puan = Math.round(100 * (0.7 * dogruOran + 0.3 * zamanOran));
  const notaAd = (m: number) => notaAdi(m, ad);
  // ---- ekran satırları
  const satirlar: Satir[] = [];
  satirlar.push({ durum: dogruOran >= 0.85 ? "iyi" : dogruOran >= 0.6 ? "orta" : "kotu", metin: t("{0}/{1} nota doğru", dogruSay, n) });
  for (const y of yanlislar.slice(0, 3)) satirlar.push({ durum: "kotu", metin: t("{0} yerine {1} duyuldu", notaAd(beklenen[y.bi].midi as number), notaAd(y.p.midi)) });
  if (oktavSay && piyano) satirlar.push({ durum: "orta", metin: t("{0} notada oktav farklı", oktavSay) });
  if (eksik) satirlar.push({ durum: "kotu", metin: t("{0} nota duyulmadı", eksik) });
  if (eslenen.length >= 2) satirlar.push({ durum: z.ortMutlak <= 0.1 ? "iyi" : z.ortMutlak <= 0.16 ? "orta" : "kotu", metin: t("Zamanlama: ortalama {0} ms sapma", ms(z.ortMutlak)) });
  const tc = tempoCumlesi(z, p.tempo, "tr");
  if (tc && eslenen.length >= 4) satirlar.push({ durum: "orta", metin: z.tempoOran > 1 ? t("Tempo hızlandı") : t("Tempo yavaşladı") });
  if (kaymis.length) satirlar.push({ durum: "orta", metin: t("{0} nota hafif {1}", kaymis.length, ortSent > 0 ? t("tiz") : t("pes")) });
  for (const u of uzun.slice(0, 2)) {
    const bek = beklenen[u.bi];
    const surme = (u.p.bit - u.p.bas) / bek.sure;
    if (surme < 0.75) satirlar.push({ durum: "orta", metin: t("{0} beklenenden kısa sürdü", notaAd(bek.midi as number)) });
    if (u.p.oynama > 15) satirlar.push({ durum: "orta", metin: t("Uzun {0} notasında perde oynadı", notaAd(bek.midi as number)) });
    if (u.p.gucOynama > 0.45) satirlar.push({ durum: "orta", metin: t("Uzun {0} notasında ses düzeyi dalgalandı", notaAd(bek.midi as number)) });
  }
  // ---- hoca raporu
  const parca: string[] = [];
  parca.push(R(dil, `Alıştırma "${p.baslik}": hedef ${n} nota, tempo ${p.tempo}.`, `Exercise "${p.baslik}": ${n} target notes, tempo ${p.tempo}.`));
  parca.push(R(dil, `Doğru: ${dogruSay}/${n}.`, `Correct: ${dogruSay}/${n}.`));
  const detay: string[] = [];
  beklenen.forEach((x, i) => {
    const m = x.midi as number;
    const e = eslenen.find((y) => y.bi === i);
    if (isaretler[i] === "eksik") detay.push(R(dil, `${i + 1}. ${notaAd(m)} duyulmadı`, `${i + 1}. ${notaAd(m)} not heard`));
    else if (isaretler[i] === "yanlis" && e) detay.push(R(dil, `${i + 1}. ${notaAd(m)} yerine ${notaAd(e.p.midi)} (${Math.round((e.p.midi - m) * 100)} sent)`, `${i + 1}. ${notaAd(e.p.midi)} instead of ${notaAd(m)} (${Math.round((e.p.midi - m) * 100)} cents)`));
    else if (isaretler[i] === "oktav" && e) detay.push(R(dil, `${i + 1}. ${notaAd(m)} bir oktav ${e.p.midi > m ? "tiz" : "pes"} çalındı`, `${i + 1}. ${notaAd(m)} played an octave ${e.p.midi > m ? "higher" : "lower"}`));
  });
  if (detay.length) parca.push(R(dil, "Hatalar: ", "Errors: ") + detay.slice(0, 8).join("; ") + (detay.length > 8 ? R(dil, ` ve ${detay.length - 8} hata daha`, ` and ${detay.length - 8} more`) : "") + ".");
  else if (n) parca.push(R(dil, "Bütün notalar doğru sırada.", "All notes in the right order."));
  if (fazla) parca.push(R(dil, `Fazladan ${fazla} nota duyuldu.`, `${fazla} extra notes heard.`));
  if (eslenen.length >= 2) {
    const gec = z.sapmalar.map((x, i) => ({ x, i })).filter((o) => Math.abs(o.x) > tolZaman);
    let zc = R(dil, `Zamanlama: ortalama ${ms(z.ortMutlak)} ms sapma, ${zamaninda}/${eslenen.length} nota zamanında (±${ms(tolZaman)} ms)`, `Timing: average deviation ${ms(z.ortMutlak)} ms, ${zamaninda}/${eslenen.length} notes on time (±${ms(tolZaman)} ms)`);
    if (gec.length && gec.length <= 3) zc += R(dil, `; geç/erken: ${gec.map((o) => `${eslenen[o.i].bi + 1}. nota ${o.x > 0 ? "+" : ""}${ms(o.x)} ms`).join(", ")}`, `; off: ${gec.map((o) => `note ${eslenen[o.i].bi + 1} ${o.x > 0 ? "+" : ""}${ms(o.x)} ms`).join(", ")}`);
    const tcc = tempoCumlesi(z, p.tempo, dil);
    if (tcc) zc += "; " + tcc;
    parca.push(zc + ".");
  }
  if (sentler.length) {
    let pc = R(dil, `Perde: doğru notalarda ortalama ${ortSent > 0 ? "+" : ""}${Math.round(ortSent)} sent`, `Pitch: average ${ortSent > 0 ? "+" : ""}${Math.round(ortSent)} cents on correct notes`);
    if (kaymis.length) pc += R(dil, `; ${kaymis.length} notada ${sentEsik} sentten büyük sapma (${kaymis.slice(0, 4).map((x) => `${notaAd(beklenen[x.bi].midi as number)} ${x.d > 0 ? "+" : ""}${Math.round(x.d)}`).join(", ")})`, `; ${kaymis.length} notes off by more than ${sentEsik} cents (${kaymis.slice(0, 4).map((x) => `${notaAd(beklenen[x.bi].midi as number)} ${x.d > 0 ? "+" : ""}${Math.round(x.d)}`).join(", ")})`);
    parca.push(pc + ".");
  }
  for (const u of uzun.slice(0, 3)) {
    const bek = beklenen[u.bi];
    const surme = Math.min(1.2, (u.p.bit - u.p.bas) / bek.sure);
    parca.push(R(dil, `${notaAd(bek.midi as number)} uzun nota: beklenen sürenin %${yuz(surme)}'i boyunca sürdü, perde oynaması ±${Math.round(u.p.oynama)} sent, ses düzeyi ${u.p.gucOynama > 0.45 ? "dalgalı" : u.p.gucOynama > 0.25 ? "biraz dalgalı" : "dengeli"}.`, `${notaAd(bek.midi as number)} long note: sustained ${yuz(surme)}% of the expected length, pitch wobble ±${Math.round(u.p.oynama)} cents, volume ${u.p.gucOynama > 0.45 ? "uneven" : u.p.gucOynama > 0.25 ? "slightly uneven" : "steady"}.`));
  }
  if (p.eslik.length) parca.push(R(dil, "Not: iki el birlikteyken telefon yalnız ezgiyi (sağ el) değerlendirdi; sol el ayrıca ölçülmedi.", "Note: with both hands, the phone evaluated only the melody (right hand); the left hand was not measured separately."));
  if (gecikme == null) parca.push(R(dil, "(Zamanlama, cihaz gecikmesi bilinmediği için öğrencinin kendi ortalamasına göre.)", "(Timing is relative to the student's own average because the device latency is unknown.)"));
  return {
    basarili,
    puan,
    baslik: basarili ? t("Çok iyi") : dogruOran >= 0.6 ? t("Yaklaştın") : t("Bir daha deneyelim"),
    satirlar,
    rapor: parca.join(" "),
    isaretler,
  };
}

// ---------------------------------------------------------------- vuruş eşleme (akor ve ritim)

function vuruslariEsle(p: Plan, kayit: Kayit, gurultu: number): { beklenenT: number[]; duyulanT: (number | null)[]; fazla: number; gecikme: number | null } {
  const k = kayit.kareler;
  const b = 60 / p.tempo;
  const gecikme = gecikmeBul(k, kayit.tiklar) ?? kayit.gecikme;
  const L = gecikme ?? 0.08;
  const i0 = Math.max(0, k.t.findIndex((x) => x >= kayit.t0 - b * 0.5));
  let i1 = i0;
  const bitis = kayit.t0 + (p.vurusSayisi + 0.8) * b;
  while (i1 < k.n && k.t[i1] <= bitis) i1++;
  const enAz = Math.max(4, Math.round((Math.min(b, ...aralik(p.vuruslar).map((x) => x * b)) * 0.45) / 0.016));
  const tp = tepeler(k.aki, i0, i1, { enAzAraKare: enAz, enerji: k.rms, enAzEnerji: gurultu * 2.5, gucluPay: GUCLU }).map((i) => k.t[i]);
  const beklenenT = p.vuruslar.map((v) => kayit.t0 + L + v.vurus * b);
  // Sırayla eşle; kayma (öğrencinin hızlanması ya da yavaşlaması) izlenir, pencere tahmin edilen anın çevresidir.
  const kullanildi = new Set<number>();
  let kayma = 0;
  const duyulanT = beklenenT.map((bt, i) => {
    const onceki = i > 0 ? beklenenT[i - 1] : bt - b;
    const sonraki = i + 1 < beklenenT.length ? beklenenT[i + 1] : bt + b;
    const pencere = Math.min(0.3, 0.45 * Math.min(bt - onceki, sonraki - bt));
    const tahmin = bt + kayma;
    let en: number | null = null;
    let enJ = -1;
    tp.forEach((x, j) => {
      if (kullanildi.has(j) || Math.abs(x - tahmin) > pencere) return;
      if (en == null || Math.abs(x - tahmin) < Math.abs(en - tahmin)) {
        en = x;
        enJ = j;
      }
    });
    if (enJ >= 0) {
      kullanildi.add(enJ);
      kayma = 0.5 * kayma + 0.5 * ((en as unknown as number) - bt);
    }
    return en;
  });
  const fazla = tp.filter((x, j) => !kullanildi.has(j) && x > beklenenT[0] - b * 0.5 && x < beklenenT[beklenenT.length - 1] + b * 0.6 && beklenenT.every((bt) => Math.abs(bt - x) > 0.12)).length;
  return { beklenenT: beklenenT.map((x) => x - L), duyulanT, fazla, gecikme };
}

function aralik(v: Vurus[]): number[] {
  const a: number[] = [];
  for (let i = 1; i < v.length; i++) a.push(v[i].vurus - v[i - 1].vurus);
  return a.length ? a : [1];
}

// ---------------------------------------------------------------- ritim

function ritimDegerlendir(p: Plan, kayit: Kayit, ba: Baglam): Sonuc {
  const { dil, enst } = ba;
  const k = kayit.kareler;
  const b = 60 / p.tempo;
  const { gurultu, calis } = sessizlik(k, kayit.t0);
  if (sessizMi(k, calis, kayit.t0 - 0.2, kayit.t0 + (p.vurusSayisi + 0.8) * b)) return sessizSonuc(dil, p.baslik);
  const e = vuruslariEsle(p, kayit, gurultu);
  const idx = e.duyulanT.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0);
  const z = zamanlama(
    idx.map((i) => e.beklenenT[i]),
    idx.map((i) => e.duyulanT[i] as number),
    e.gecikme,
  );
  const tol = enst?.id === "bas-gitar" ? 0.06 : 0.08;
  const zamaninda = z.sapmalar.filter((x) => Math.abs(x) <= tol).length;
  const n = p.vuruslar.length;
  const eksik = n - idx.length;
  const oran = zamaninda / Math.max(1, n);
  const basarili = oran >= 0.85;
  // Aşağı / yukarı vuruşların eğilimi.
  const turEgilim = (tur: string) => {
    const s = idx.map((i, j) => ({ tur: p.vuruslar[i].tur, x: z.sapmalar[j] })).filter((o) => o.tur === tur);
    return s.length >= 3 ? s.reduce((a, o) => a + o.x, 0) / s.length : null;
  };
  const yukari = turEgilim("Y");
  const asagi = turEgilim("A");
  const satirlar: Satir[] = [{ durum: basarili ? "iyi" : oran >= 0.6 ? "orta" : "kotu", metin: t("{0}/{1} vuruş zamanında", zamaninda, n) }];
  if (eksik) satirlar.push({ durum: "kotu", metin: t("{0} vuruş duyulmadı", eksik) });
  if (e.fazla) satirlar.push({ durum: "orta", metin: t("{0} fazladan vuruş", e.fazla) });
  if (idx.length >= 4 && Math.abs(z.tempoOran - 1) >= 0.08) satirlar.push({ durum: "orta", metin: z.tempoOran > 1 ? t("Tempo hızlandı") : t("Tempo yavaşladı") });
  if (yukari != null && Math.abs(yukari) > 0.06) satirlar.push({ durum: "orta", metin: yukari < 0 ? t("Yukarı vuruşlar erken") : t("Yukarı vuruşlar geç") });
  const parca: string[] = [R(dil, `Ritim alıştırması "${p.baslik}", tempo ${p.tempo}: ${n} vuruştan ${zamaninda}'i zamanında (±${ms(tol)} ms).`, `Rhythm exercise "${p.baslik}", tempo ${p.tempo}: ${zamaninda} of ${n} strokes on time (±${ms(tol)} ms).`)];
  if (idx.length) parca.push(R(dil, `Ortalama sapma ${ms(z.ortMutlak)} ms.`, `Average deviation ${ms(z.ortMutlak)} ms.`));
  if (eksik) parca.push(R(dil, `${eksik} vuruş duyulmadı.`, `${eksik} strokes not heard.`));
  if (e.fazla) parca.push(R(dil, `${e.fazla} fazladan vuruş (susması gereken yerde).`, `${e.fazla} extra strokes (where there should be a rest).`));
  const tc = idx.length >= 4 ? tempoCumlesi(z, p.tempo, dil) : null;
  if (tc) parca.push(tc.charAt(0).toUpperCase() + tc.slice(1) + ".");
  if (yukari != null && asagi != null) parca.push(R(dil, `Aşağı vuruşlar ortalama ${ms(asagi) > 0 ? "+" : ""}${ms(asagi)} ms, yukarı vuruşlar ${ms(yukari) > 0 ? "+" : ""}${ms(yukari)} ms.`, `Down strokes average ${ms(asagi) > 0 ? "+" : ""}${ms(asagi)} ms, up strokes ${ms(yukari) > 0 ? "+" : ""}${ms(yukari)} ms.`));
  // Ölçü ölçü (dört ölçüye kadar) zamanında sayısı: hangi ölçüde bozulduğu.
  const olcuVurus = Math.max(1, Math.round(p.vurusSayisi / Math.max(1, Math.ceil(p.vurusSayisi / 4))));
  void olcuVurus;
  if (e.gecikme == null) parca.push(R(dil, "(Zamanlama, cihaz gecikmesi bilinmediği için öğrencinin kendi ortalamasına göre.)", "(Timing is relative to the student's own average because the device latency is unknown.)"));
  return { basarili, puan: Math.round(100 * oran), baslik: basarili ? t("Ritim yerinde") : oran >= 0.6 ? t("Yaklaştın") : t("Bir daha deneyelim"), satirlar, rapor: parca.join(" ") };
}

// ---------------------------------------------------------------- vurmalı (darbuka, def, cajón...)

/** Vuruşun parlaklığı (log10): 0,9-3,3 kHz enerjisinin 50-300 Hz enerjisine oranı. Düm (derinin ortası) pes, tek ve
 *  ka (kenar) tiz. Üst sınır 3,3 kHz: metronom tıkları (3,6 ve 4,2 kHz) karışmasın. */
function parlaklik(kayit: Kayit, t: number, is: { re: Float32Array; im: Float32Array; c: Float32Array }): number | null {
  const N = 512;
  const bas = Math.round((t - 0.012 - kayit.sesT0) * SR);
  if (bas < 0 || bas + N > kayit.sesN) return null;
  const m = genlikSpektrumu(kayit.ses, bas, N, is.c, is.re, is.im);
  const hz = SR / N;
  let alt = 0;
  let ust = 0;
  for (let i = Math.ceil(50 / hz); i <= Math.floor(300 / hz); i++) alt += m[i] * m[i];
  for (let i = Math.ceil(900 / hz); i <= Math.floor(3300 / hz); i++) ust += m[i] * m[i];
  return Math.log10((ust + 1e-12) / (alt + 1e-12));
}

export type TiniOlcumu = { ayri: boolean; fark: number; pesTiz: number; tizPes: number; pesN: number; tizN: number };

/** Pes (D) ve tiz (T, K, S, H) vuruşların tınısı: ikisi de en az ikişer kez duyulduysa ölçülür. */
function tiniOlc(p: Plan, kayit: Kayit, duyulanT: (number | null)[]): TiniOlcumu | null {
  const is = { re: new Float32Array(512), im: new Float32Array(512), c: new Float32Array(257) };
  const pes: number[] = [];
  const tiz: number[] = [];
  duyulanT.forEach((x, i) => {
    if (x == null) return;
    const tur = p.vuruslar[i].tur;
    // Bateride bas davul + hi-hat gibi karışık bölümler ayrılamaz.
    const pesMi_ = tur === "D";
    const tizMi = !tur.includes("D");
    if (!pesMi_ && !tizMi) return;
    const v = parlaklik(kayit, x, is);
    if (v == null) return;
    (pesMi_ ? pes : tiz).push(v);
  });
  if (pes.length < 2 || tiz.length < 2) return null;
  const mP = ortanca(pes);
  const mT = ortanca(tiz);
  const fark = mT - mP;
  if (fark < 0.35) return { ayri: false, fark, pesTiz: 0, tizPes: 0, pesN: pes.length, tizN: tiz.length };
  const esik = (mP + mT) / 2;
  return { ayri: true, fark, pesTiz: pes.filter((x) => x > esik).length, tizPes: tiz.filter((x) => x < esik).length, pesN: pes.length, tizN: tiz.length };
}

function vurmaliDegerlendir(p: Plan, kayit: Kayit, ba: Baglam): Sonuc {
  const { dil, enst } = ba;
  const k = kayit.kareler;
  const b = 60 / p.tempo;
  const { gurultu, calis } = sessizlik(k, kayit.t0);
  if (sessizMi(k, calis, kayit.t0 - 0.2, kayit.t0 + (p.vurusSayisi + 0.8) * b)) return sessizSonuc(dil, p.baslik);
  const e = vuruslariEsle(p, kayit, gurultu);
  const idx = e.duyulanT.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0);
  const z = zamanlama(
    idx.map((i) => e.beklenenT[i]),
    idx.map((i) => e.duyulanT[i] as number),
    e.gecikme,
  );
  const enKisa = Math.min(...aralik(p.vuruslar)) * b;
  const tol = Math.min(0.08, Math.max(0.04, 0.35 * enKisa));
  const n = p.vuruslar.length;
  const sapma = new Map<number, number>();
  idx.forEach((i, j) => sapma.set(i, z.sapmalar[j]));
  const zamaninda = z.sapmalar.filter((x) => Math.abs(x) <= tol).length;
  const eksik = n - idx.length;
  const oran = zamaninda / Math.max(1, n);
  const tini = tiniOlc(p, kayit, e.duyulanT);
  const tiniHata = tini && tini.ayri ? tini.pesTiz + tini.tizPes : 0;
  // Ses var ama desene neredeyse hiç uymuyor: konuşma, başka bir ses ya da elinde enstrüman olmayan biri olabilir.
  // Hoca bunu bir çalış gibi notlamasın, önce sorsun (Uğur, 21 Ara: elinde darbuka yokken hoca onu çalıyor sandı).
  const supheli = oran < 0.35 && (idx.length < 0.4 * n || e.fazla >= Math.max(2, 0.3 * n));
  const basarili = oran >= 0.8 && !(tini && tini.ayri && tiniHata > 0.3 * (tini.pesN + tini.tizN));
  const enstId = enst?.id;
  const adD = vurusAdi("D", enstId);
  const adT = vurusAdi("T", enstId);

  // Desendeki en zor yer: aynı sıradaki vuruşların turlar boyunca ortalama sapması ve eksikliği.
  const turBoy = Math.max(1, Math.round(p.desenVurus ?? n));
  let zor: { j: number; eksik: number; ort: number; adet: number } | null = null;
  if (n >= turBoy * 2) {
    for (let j = 0; j < turBoy; j++) {
      const hepsi = p.vuruslar.map((_, i) => i).filter((i) => i % turBoy === j);
      const s = hepsi.map((i) => sapma.get(i)).filter((x): x is number => x != null);
      const ek = hepsi.length - s.length;
      const ort = s.length ? s.reduce((a, x) => a + x, 0) / s.length : 0;
      const kotu = ek / hepsi.length >= 0.5 || (s.length >= 2 && Math.abs(ort) > tol);
      if (kotu && (!zor || ek > zor.eksik || (ek === zor.eksik && Math.abs(ort) > Math.abs(zor.ort)))) zor = { j, eksik: ek, ort, adet: hepsi.length };
    }
  }

  const satirlar: Satir[] = [{ durum: basarili ? "iyi" : oran >= 0.6 ? "orta" : "kotu", metin: t("{0}/{1} vuruş zamanında", zamaninda, n) }];
  if (supheli) satirlar.push({ durum: "orta", metin: t("Duyulan sesler desene pek uymuyor") });
  if (eksik) satirlar.push({ durum: "kotu", metin: t("{0} vuruş duyulmadı", eksik) });
  if (e.fazla) satirlar.push({ durum: "orta", metin: t("{0} fazladan vuruş", e.fazla) });
  if (idx.length >= 4 && Math.abs(z.tempoOran - 1) >= 0.08) satirlar.push({ durum: "orta", metin: z.tempoOran > 1 ? t("Tempo hızlandı") : t("Tempo yavaşladı") });
  if (tini && !tini.ayri) satirlar.push({ durum: "orta", metin: t("{0} ile {1} birbirine çok benziyor", adD, adT) });
  else if (tini && tini.pesTiz) satirlar.push({ durum: "orta", metin: t("{0} vuruşlarının {1} tanesi tiz çıktı", adD, tini.pesTiz) });
  if (tini && tini.ayri && tini.tizPes) satirlar.push({ durum: "orta", metin: t("{0} vuruşlarının {1} tanesi pes çıktı", adT, tini.tizPes) });

  const turSayisi = Math.max(1, Math.round(n / turBoy));
  const parca: string[] = [
    R(
      dil,
      `Vurmalı alıştırma "${p.baslik}" (desen ${p.desenYazi ?? "?"}), tempo ${p.tempo}, ${turSayisi} tur: ${n} vuruştan ${zamaninda}'i zamanında (±${ms(tol)} ms).`,
      `Percussion exercise "${p.baslik}" (pattern ${p.desenYazi ?? "?"}), tempo ${p.tempo}, ${turSayisi} rounds: ${zamaninda} of ${n} strokes on time (±${ms(tol)} ms).`,
    ),
  ];
  if (supheli)
    parca.push(
      R(
        dil,
        "DİKKAT: duyulan seslerin çoğu desene uymuyor. Öğrenci konuşmuş, ortamda başka bir ses olmuş ya da enstrüman elinde olmayabilir: bunu bir çalış gibi notlama, övme; önce enstrümanın elinde olup olmadığını sor.",
        "NOTE: most of the sounds heard do not fit the pattern. The student may have been talking, there may be other noise, or the instrument may not be at hand: do not grade or praise this as a performance; first ask whether the instrument is at hand.",
      ),
    );
  if (idx.length) parca.push(R(dil, `Ortalama sapma ${ms(z.ortMutlak)} ms.`, `Average deviation ${ms(z.ortMutlak)} ms.`));
  if (eksik) parca.push(R(dil, `${eksik} vuruş duyulmadı.`, `${eksik} strokes not heard.`));
  if (e.fazla) parca.push(R(dil, `${e.fazla} fazladan vuruş (susması gereken yerde).`, `${e.fazla} extra strokes (where there should be a rest).`));
  const tc = idx.length >= 4 ? tempoCumlesi(z, p.tempo, dil) : null;
  if (tc) parca.push(tc.charAt(0).toUpperCase() + tc.slice(1) + ".");
  if (zor) {
    const ad = bolmeAdi([...p.vuruslar[zor.j].tur], enstId);
    const ne =
      zor.eksik / zor.adet >= 0.5
        ? R(dil, `${zor.adet} turun ${zor.eksik}'inde duyulmadı`, `not heard in ${zor.eksik} of ${zor.adet} rounds`)
        : zor.ort > 0
          ? R(dil, `genelde ${ms(zor.ort)} ms geç`, `usually ${ms(zor.ort)} ms late`)
          : R(dil, `genelde ${ms(-zor.ort)} ms erken`, `usually ${ms(-zor.ort)} ms early`);
    parca.push(R(dil, `En çok zorlanılan yer: desenin ${zor.j + 1}. vuruşu (${ad}), ${ne}.`, `Hardest spot: stroke ${zor.j + 1} of the pattern (${ad}), ${ne}.`));
  }
  if (tini) {
    if (!tini.ayri)
      parca.push(
        R(
          dil,
          `Tını: ${adD} ile ${adT} birbirine çok benziyor, telefon ayırt edemedi (${adD} derinin ortasından pes, ${adT} kenardan tiz çıkmalı).`,
          `Tone: ${adD} and ${adT} sound very alike; the phone could not tell them apart (${adD} should be deep from the middle of the head, ${adT} bright from the edge).`,
        ),
      );
    else {
      const ek: string[] = [];
      if (tini.pesTiz) ek.push(R(dil, `${tini.pesN} ${adD} vuruşunun ${tini.pesTiz}'i tiz duyuldu (${adT} gibi)`, `${tini.pesTiz} of ${tini.pesN} ${adD} strokes sounded bright (like ${adT})`));
      if (tini.tizPes) ek.push(R(dil, `${tini.tizN} tiz vuruşun ${tini.tizPes}'i pes duyuldu (${adD} gibi)`, `${tini.tizPes} of ${tini.tizN} bright strokes sounded deep (like ${adD})`));
      parca.push(ek.length ? R(dil, `Tını: ${ek.join("; ")}.`, `Tone: ${ek.join("; ")}.`) : R(dil, `Tını: ${adD} ve tiz vuruşlar ayrı ve doğru duyuldu.`, `Tone: ${adD} and the bright strokes were clearly different and correct.`));
    }
  }
  if (e.gecikme == null) parca.push(R(dil, "(Zamanlama, cihaz gecikmesi bilinmediği için öğrencinin kendi ortalamasına göre.)", "(Timing is relative to the student's own average because the device latency is unknown.)"));
  return { basarili, puan: Math.round(100 * oran), baslik: basarili ? t("Ritim yerinde") : oran >= 0.6 ? t("Yaklaştın") : t("Bir daha deneyelim"), satirlar, rapor: parca.join(" ") };
}

// ---------------------------------------------------------------- akor

function akorDegerlendir(p: Plan, kayit: Kayit, ba: Baglam): Sonuc {
  const { dil, ad, enst } = ba;
  const k = kayit.kareler;
  const b = 60 / p.tempo;
  const { gurultu, calis } = sessizlik(k, kayit.t0);
  if (sessizMi(k, calis, kayit.t0 - 0.2, kayit.t0 + (p.vurusSayisi + 0.8) * b)) return sessizSonuc(dil, p.baslik);
  const e = vuruslariEsle(p, kayit, gurultu);
  const L = e.gecikme ?? 0.08;
  const isaretler: ("dogru" | "yakin" | "yanlis" | "sessiz")[] = [];
  const yanlis: { ad: string; duyulan: string }[] = [];
  const zayifTel = new Map<string, number>();
  const akorSay = new Map<string, number>();
  for (const a of p.akorlar) {
    const bas = kayit.t0 + L + a.bas * b + 0.08;
    const bit = kayit.t0 + L + (a.bas + a.sure) * b - 0.04;
    const s0 = Math.max(0, Math.round((bas - kayit.sesT0) * SR));
    const s1 = Math.min(kayit.sesN, Math.round((bit - kayit.sesT0) * SR));
    if (s1 - s0 < 1600 || sessizMi(k, calis, bas, bit)) {
      isaretler.push("sessiz");
      continue;
    }
    const r = kromaHesapla(kayit.ses.subarray(0, kayit.sesN), SR, s0, s1);
    const karar = akorKarari(r.kroma, a.ad);
    isaretler.push(karar.dogru ? "dogru" : karar.yakin ? "yakin" : "yanlis");
    if (!karar.dogru && !karar.yakin) yanlis.push({ ad: a.ad, duyulan: karar.enIyi });
    akorSay.set(a.ad, (akorSay.get(a.ad) ?? 0) + 1);
    if (a.notalar.length && (karar.dogru || karar.yakin)) {
      const v = notaVarligi(r.spektrum, r.n, SR, a.notalar, r.kayma);
      v.forEach((x, i) => {
        if (!x.zayif) return;
        const anahtar = `${a.ad}|${a.teller[i] ?? notaAdi(x.midi, ad)}`;
        zayifTel.set(anahtar, (zayifTel.get(anahtar) ?? 0) + 1);
      });
    }
  }
  const n = p.akorlar.length;
  const dogruSay = isaretler.filter((x) => x === "dogru" || x === "yakin").length;
  const sessiz = isaretler.filter((x) => x === "sessiz").length;
  // Vuruş zamanlaması.
  const idx = e.duyulanT.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0);
  const z = zamanlama(
    idx.map((i) => e.beklenenT[i]),
    idx.map((i) => e.duyulanT[i] as number),
    e.gecikme,
  );
  const zamaninda = z.sapmalar.filter((x) => Math.abs(x) <= 0.1).length;
  const vOran = zamaninda / Math.max(1, p.vuruslar.length);
  // Akor değişiminde boşluk: değişimden sonraki ilk vuruş eksik ya da 250 ms'den geç.
  const gecisler: string[] = [];
  p.akorlar.forEach((a, i) => {
    if (i === 0 || p.akorlar[i - 1].ad === a.ad) return;
    const ilk = p.vuruslar.findIndex((v) => v.vurus >= a.bas - 1e-6);
    if (ilk < 0) return;
    const d = e.duyulanT[ilk];
    const j = idx.indexOf(ilk);
    if (d == null) gecisler.push(R(dil, `${p.akorlar[i - 1].ad}→${a.ad} geçişinde ilk vuruş kaçtı`, `first strum missed on the ${p.akorlar[i - 1].ad}→${a.ad} change`));
    else if (j >= 0 && z.sapmalar[j] > 0.25) gecisler.push(R(dil, `${p.akorlar[i - 1].ad}→${a.ad} geçişinde ${ms(z.sapmalar[j])} ms gecikme`, `${ms(z.sapmalar[j])} ms late on the ${p.akorlar[i - 1].ad}→${a.ad} change`));
  });
  // Bir akorun yerlerinin en az yarısında zayıf duyulan tel.
  const zayiflar: { akor: string; tel: string }[] = [];
  for (const [anahtar, say] of zayifTel) {
    const [akor, tel] = anahtar.split("|");
    if (say / Math.max(1, akorSay.get(akor) ?? 1) >= 0.5) zayiflar.push({ akor, tel });
  }
  const akorOran = dogruSay / Math.max(1, n);
  const basarili = akorOran >= 0.8 && vOran >= 0.75;
  const satirlar: Satir[] = [{ durum: akorOran >= 0.8 ? "iyi" : akorOran >= 0.5 ? "orta" : "kotu", metin: t("{0}/{1} akor tanındı", dogruSay, n) }];
  const ilkYanlis = new Map<string, string>();
  for (const y of yanlis) if (!ilkYanlis.has(y.ad)) ilkYanlis.set(y.ad, y.duyulan);
  for (const [a, d] of [...ilkYanlis].slice(0, 2)) satirlar.push({ durum: "kotu", metin: t("{0} yerine {1} gibi duyuldu", a, d.replace("#", "♯")) });
  if (sessiz) satirlar.push({ durum: "kotu", metin: t("{0} ölçüde ses duyulmadı", sessiz) });
  for (const z2 of zayiflar.slice(0, 2)) satirlar.push({ durum: "orta", metin: enst?.id === "piyano" ? t("{0} akorunda {1} zayıf", z2.akor, z2.tel) : t("{0} akorunda {1}. tel zayıf ya da boğuk", z2.akor, z2.tel) });
  satirlar.push({ durum: vOran >= 0.8 ? "iyi" : vOran >= 0.6 ? "orta" : "kotu", metin: t("{0}/{1} vuruş zamanında", zamaninda, p.vuruslar.length) });
  if (gecisler.length) satirlar.push({ durum: "orta", metin: t("Akor geçişlerinde gecikme") });
  const akorListesi = [...new Set(p.akorlar.map((a) => a.ad))].join(" ");
  const parca: string[] = [R(dil, `Akor alıştırması "${p.baslik}" (${akorListesi}), tempo ${p.tempo}: ${n} ölçünün ${dogruSay}'inde hedef akor tanındı.`, `Chord exercise "${p.baslik}" (${akorListesi}), tempo ${p.tempo}: the target chord was recognised in ${dogruSay} of ${n} bars.`)];
  if (ilkYanlis.size) parca.push(R(dil, `Tanınmayanlar: ${[...ilkYanlis].map(([a, d]) => `${a} yerine ${d} gibi`).join("; ")}.`, `Not recognised: ${[...ilkYanlis].map(([a, d]) => `${a} sounded like ${d}`).join("; ")}.`));
  if (sessiz) parca.push(R(dil, `${sessiz} ölçüde ses duyulmadı.`, `No sound in ${sessiz} bars.`));
  if (zayiflar.length) parca.push(R(dil, `Zayıf ya da boğuk: ${zayiflar.map((x) => (enst?.id === "piyano" ? `${x.akor} akorunda ${x.tel}` : `${x.akor} akorunda ${x.tel}. tel`)).join(", ")}.`, `Weak or muted: ${zayiflar.map((x) => (enst?.id === "piyano" ? `${x.tel} in ${x.akor}` : `string ${x.tel} in ${x.akor}`)).join(", ")}.`));
  else if (dogruSay) parca.push(R(dil, "Denetlenebilen tellerin hepsi net duyuldu.", "All strings that could be checked sounded clearly."));
  parca.push(R(dil, `Vuruşlar: ${p.vuruslar.length} vuruştan ${zamaninda}'i zamanında (±100 ms), ortalama sapma ${ms(z.ortMutlak)} ms.`, `Strums: ${zamaninda} of ${p.vuruslar.length} on time (±100 ms), average deviation ${ms(z.ortMutlak)} ms.`));
  if (gecisler.length) parca.push(gecisler.slice(0, 3).join("; ") + ".");
  const tc = idx.length >= 4 ? tempoCumlesi(z, p.tempo, dil) : null;
  if (tc) parca.push(tc.charAt(0).toUpperCase() + tc.slice(1) + ".");
  return { basarili, puan: Math.round(100 * (0.6 * akorOran + 0.4 * vOran)), baslik: basarili ? t("Akorlar yerinde") : akorOran >= 0.5 ? t("Yaklaştın") : t("Bir daha deneyelim"), satirlar, rapor: parca.join(" "), akorIsaretleri: isaretler };
}

// ---------------------------------------------------------------- serbest

function serbestDegerlendir(p: Plan, kayit: Kayit, ba: Baglam): Sonuc {
  const { dil, ad, enst } = ba;
  const k = kayit.kareler;
  const { gurultu, calis } = sessizlik(k, k.n ? k.t[0] + 1 : 0, false);
  const bas = k.n ? k.t[0] : 0;
  const bit = k.n ? k.t[k.n - 1] : 0;
  if (sessizMi(k, calis, bas, bit)) return sessizSonuc(dil, p.baslik);
  const vur = tepeler(k.aki, 0, k.n, { enAzAraKare: 6, enerji: k.rms, enAzEnerji: gurultu * 2.5, gucluPay: gucluPay(enst) });
  const piyano = piyanoMu(enst);
  const d = parcalar(k, { guvenEsik: piyano ? 0.6 : 0.78, gurultu, vuruslar: vur, oktavKatla: !piyano });
  let aktif = 0;
  let enUzunSessiz = 0;
  let sessizBas = bas;
  for (let i = 0; i < k.n; i++) {
    if (k.rms[i] > calis) {
      aktif++;
      enUzunSessiz = Math.max(enUzunSessiz, k.t[i] - sessizBas);
      sessizBas = k.t[i];
    }
  }
  const aktifOran = aktif / Math.max(1, k.n);
  const vt = vur.map((i) => k.t[i]);
  const ara: number[] = [];
  for (let i = 1; i < vt.length; i++) if (vt[i] - vt[i - 1] < 2) ara.push(vt[i] - vt[i - 1]);
  const ortAra = ara.length ? ara.reduce((s, x) => s + x, 0) / ara.length : 0;
  const sapAra = ara.length ? Math.sqrt(ara.reduce((s, x) => s + (x - ortAra) ** 2, 0) / ara.length) : 0;
  const duzen = ortAra > 0 ? sapAra / ortAra : 1;
  const sentler = d.map((x) => (x.midi - Math.round(x.midi)) * 100);
  const ortSapma = sentler.length ? sentler.reduce((s, x) => s + Math.abs(x), 0) / sentler.length : 0;
  const notalarSet = [...new Set(d.map((x) => Math.round(x.midi)))].sort((a, b) => a - b);
  const satirlar: Satir[] = [
    { durum: aktifOran >= 0.6 ? "iyi" : "orta", metin: t("Sürenin %{0} kadarında çaldın", yuz(aktifOran)) },
    { durum: "bilgi", metin: t("{0} vuruş, {1} farklı nota", vur.length, notalarSet.length) },
  ];
  if (ara.length >= 6) satirlar.push({ durum: duzen < 0.25 ? "iyi" : "orta", metin: duzen < 0.25 ? t("Tempo düzenli") : t("Tempo değişken") });
  const parca = [
    R(dil, `Serbest çalma "${p.baslik}" (${Math.round(bit - bas)} sn): sürenin %${yuz(aktifOran)}'inde ses var, en uzun ara ${enUzunSessiz.toFixed(1)} sn.`, `Free play "${p.baslik}" (${Math.round(bit - bas)} s): sound during ${yuz(aktifOran)}% of the time, longest pause ${enUzunSessiz.toFixed(1)} s.`),
    R(dil, `${vur.length} vuruş algılandı`, `${vur.length} strokes detected`) + (ara.length >= 6 ? R(dil, `, vuruş araları ${duzen < 0.25 ? "düzenli" : duzen < 0.45 ? "biraz değişken" : "değişken"} (değişkenlik %${yuz(duzen)})`, `, intervals ${duzen < 0.25 ? "steady" : duzen < 0.45 ? "slightly uneven" : "uneven"} (variation ${yuz(duzen)}%)`) : "") + ".",
  ];
  if (d.length) parca.push(R(dil, `Duyulan notalar: ${notalarSet.slice(0, 12).map((m) => notaAdi(m, ad)).join(" ")}; perde ortalama ±${Math.round(ortSapma)} sent.`, `Notes heard: ${notalarSet.slice(0, 12).map((m) => notaAdi(m, ad)).join(" ")}; pitch ±${Math.round(ortSapma)} cents on average.`));
  else parca.push(R(dil, "Tek tek nota ayırt edilmedi (akor çalınmış olabilir).", "No single notes were separated (probably chords)."));
  return { basarili: aktifOran >= 0.6, puan: Math.round(100 * Math.min(1, aktifOran / 0.8)), baslik: aktifOran >= 0.6 ? t("Güzel çalıştın") : t("Biraz daha çal"), satirlar, rapor: parca.join(" ") };
}

// ---------------------------------------------------------------- akort ve bulma raporları

export type TelOlcumu = { ad: string; hedef: string; sent: number | null };

export function akortRaporu(teller: TelOlcumu[], adl: Adlandirma, dil: string): string {
  const parca = teller.map((x) => {
    const hedef = adCevir(x.hedef, adl);
    if (x.sent == null) return R(dil, `${x.ad} (${hedef}): ölçülmedi`, `${x.ad} (${hedef}): not measured`);
    const s = Math.round(x.sent);
    const durum = Math.abs(s) <= 10 ? R(dil, "doğru", "in tune") : s > 0 ? R(dil, "tiz", "sharp") : R(dil, "pes", "flat");
    return `${x.ad} ${hedef}: ${s > 0 ? "+" : ""}${s} ${R(dil, "sent", "cents")}, ${durum}`;
  });
  return R(dil, "Akort ölçümü: ", "Tuning measurement: ") + parca.join("; ") + ".";
}

export type BulOlcumu = { hedef: string; bulundu: boolean; sent: number | null; tutmaSn: number; enYakin?: string | null; enYakinSent?: number | null };

export function bulRaporu(o: BulOlcumu[], adl: Adlandirma, dil: string): string {
  return (
    o
      .map((x) => {
        const h = adCevir(x.hedef, adl);
        if (x.bulundu) return R(dil, `${h} bulundu: ${x.sent != null ? `${x.sent > 0 ? "+" : ""}${Math.round(x.sent)} sent` : ""}, ${x.tutmaSn.toFixed(1)} sn sabit tutuldu`, `${h} found: ${x.sent != null ? `${x.sent > 0 ? "+" : ""}${Math.round(x.sent)} cents` : ""}, held steady for ${x.tutmaSn.toFixed(1)} s`);
        if (x.enYakin) return R(dil, `${h} aranırken en çok ${x.enYakin} duyuldu (${x.enYakinSent != null ? `${x.enYakinSent > 0 ? "+" : ""}${Math.round(x.enYakinSent)} sent` : ""}); hedef bulunamadı`, `while looking for ${h}, mostly ${x.enYakin} was heard (${x.enYakinSent != null ? `${x.enYakinSent > 0 ? "+" : ""}${Math.round(x.enYakinSent)} cents` : ""}); target not found`);
        return R(dil, `${h} aranırken net bir nota duyulmadı`, `no clear note was heard while looking for ${h}`);
      })
      .join("; ") + "."
  );
}

/** Akor adının dile göre okunuşu (yalnız ekranda). */
export { akorCoz, notaMidi };
