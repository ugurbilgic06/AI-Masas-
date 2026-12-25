// Kare kare ses özellikleri: perde (YIN), güven, enerji ve vuruş akısı. Mikrofondan gelen 16 kHz sesi 16 ms'lik
// adımlarla işler. Kayıt açıkken kareler ve ham ses saklanır (alıştırma bitince değerlendirilir); kapalıyken yalnız
// son değerler tutulur (akort ve "notayı bul" göstergesi).

import { genlikSpektrumu } from "./fft";
import { yin } from "./yin";

export const SR = 16000;
/** Adım: 256 örnek = 16 ms. */
export const ADIM = 256;
/**
 * En düşük düzeyler (RMS). Mikrofonun duyarlılığı telefondan telefona 20-30 dB oynar ve kısık çalan çalgı, uzak duran
 * telefon da vardır: ses sayılmanın asıl ölçüsü o kaydın gürültü tabanıdır. Bunlar yalnız mikrofonun kendi hışırtısının
 * üstünde kalmak içindir.
 */
export const EN_AZ = { perde: 0.0003, nota: 0.0007, calis: 0.0012 };
const AKI_N = 512;

export type Kareler = {
  n: number;
  /** Karenin orta anı (AudioContext saati, sn). */
  t: Float64Array;
  rms: Float32Array;
  /** Temel frekans (Hz), perdesiz karede 0. */
  f0: Float32Array;
  guven: Float32Array;
  /** Alçak bant (60-2000 Hz) spektral akı: enstrüman vuruşları. */
  aki: Float32Array;
  /** Yüksek bant (2,2-5 kHz) akı: metronom tıkları. */
  tik: Float32Array;
};

export type CozumleyiciAyar = {
  /** YIN penceresi: bas için 2048, diğerleri 1024. */
  pencere: number;
  fmin: number;
  fmax: number;
  /** YIN'in kısa periyot payı (bkz. yin.ts). */
  pay: number;
};

export function enstrumanAyari(enAltMidi: number, enUstMidi: number): CozumleyiciAyar {
  const fmin = Math.max(28, 440 * 2 ** ((enAltMidi - 69 - 3) / 12));
  const fmax = Math.min(2400, 440 * 2 ** ((enUstMidi - 69 + 5) / 12));
  // Bas ve çelloda ikinci doğuşkan temel sesten güçlü olabilir: dar pay oktav tiz hatasını azaltır (basta %4,6'dan
  // %0,8'e, NSynth, telefon mikrofonu benzetimi). Uzun pencerede oktav pes hatası artmıyor.
  const uzun = fmin < 60;
  return { pencere: uzun ? 2048 : 1024, fmin, fmax, pay: uzun ? 0.05 : 0.1 };
}

function bos(): Kareler {
  const n = 4096;
  return { n: 0, t: new Float64Array(n), rms: new Float32Array(n), f0: new Float32Array(n), guven: new Float32Array(n), aki: new Float32Array(n), tik: new Float32Array(n) };
}

function buyut(k: Kareler): Kareler {
  const m = k.t.length * 2;
  const yeni = <T extends Float32Array | Float64Array>(a: T): T => {
    const b = new (a.constructor as { new (n: number): T })(m);
    b.set(a);
    return b;
  };
  return { n: k.n, t: yeni(k.t), rms: yeni(k.rms), f0: yeni(k.f0), guven: yeni(k.guven), aki: yeni(k.aki), tik: yeni(k.tik) };
}

/** 4. derece Butterworth alçak geçiren (iki biquad): perde ve enerji metronom tıkından (3,6 kHz) etkilenmesin. */
class AlcakGecir {
  private k: number[][] = [];
  private d = [0, 0, 0, 0];
  constructor(fc: number, sr: number) {
    const w = (2 * Math.PI * fc) / sr;
    for (const q of [0.5412, 1.3066]) {
      const al = Math.sin(w) / (2 * q);
      const c = Math.cos(w);
      const a0 = 1 + al;
      this.k.push([(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, (-2 * c) / a0, (1 - al) / a0]);
    }
  }
  /** Yerinde süzer (doğrudan biçim II, yer değiştirmeli). */
  suz(x: Float32Array, y: Float32Array) {
    const [p, q] = this.k;
    let [z1, z2, z3, z4] = this.d;
    for (let i = 0; i < x.length; i++) {
      const u = p[0] * x[i] + z1;
      z1 = p[1] * x[i] - p[3] * u + z2;
      z2 = p[2] * x[i] - p[4] * u;
      const v = q[0] * u + z3;
      z3 = q[1] * u - q[3] * v + z4;
      z4 = q[2] * u - q[4] * v;
      y[i] = v;
    }
    this.d = [z1, z2, z3, z4];
  }
}

export class Cozumleyici {
  readonly ayar: CozumleyiciAyar;
  /** Son 4096 örnek (en yenisi sonda). */
  private son = new Float32Array(4096);
  /** Aynısı, alçak geçirenden geçmiş (perde ve enerji için). */
  private suzulmus = new Float32Array(4096);
  private ag = new AlcakGecir(1900, SR);
  private agBuf = new Float32Array(0);
  /** Halka dolduktan sonraki toplam örnek sayısı. */
  private toplam = 0;
  /** Son karenin işlendiği örnek sayısı. */
  private islenen = 0;
  /** son[] dizisinin son örneğinin saati. */
  private sonT = 0;
  private yinCalisma: Float32Array;
  private pencereBuf: Float32Array;
  private sp = new Float32Array(AKI_N / 2 + 1);
  private re = new Float32Array(AKI_N);
  private im = new Float32Array(AKI_N);
  private oncekiLog = new Float32Array(AKI_N / 2 + 1);
  private ilkSpektrum = true;

  kayitta = false;
  kareler: Kareler = bos();
  /** Kayıttaki ham ses ve ilk örneğin saati. */
  ses = new Float32Array(0);
  sesN = 0;
  sesT0 = 0;

  /** Son kare (canlı göstergeler için). */
  canli = { t: 0, f0: 0, guven: 0, rms: 0 };

  constructor(ayar: CozumleyiciAyar) {
    this.ayar = ayar;
    this.yinCalisma = new Float32Array(ayar.pencere / 2 + 2);
    this.pencereBuf = new Float32Array(ayar.pencere);
  }

  /** Kaydı başlatır: kareler ve ham ses baştan tutulur. */
  kayitBaslat() {
    this.kareler = bos();
    this.ses = new Float32Array(SR * 20);
    this.sesN = 0;
    this.sesT0 = 0;
    this.kayitta = true;
  }

  kayitBitir() {
    this.kayitta = false;
  }

  /** Mikrofon parçası: d (16 kHz), t: ilk örneğin AudioContext saati. Her tamamlanan adım için kare çıkarır. */
  ekle(d: Float32Array, t: number) {
    const n = d.length;
    if (this.agBuf.length < n) this.agBuf = new Float32Array(n);
    const f = this.agBuf.subarray(0, n);
    this.ag.suz(d, f);
    const kaydir = (hedef: Float32Array, kaynak: Float32Array) => {
      if (n >= hedef.length) hedef.set(kaynak.subarray(n - hedef.length));
      else {
        hedef.copyWithin(0, n);
        hedef.set(kaynak, hedef.length - n);
      }
    };
    kaydir(this.son, d);
    kaydir(this.suzulmus, f);
    this.toplam += n;
    this.sonT = t + (n - 1) / SR;
    if (this.kayitta) {
      if (this.sesN === 0) this.sesT0 = t;
      if (this.sesN + n > this.ses.length) {
        const b = new Float32Array(Math.max(this.ses.length * 2, this.sesN + n));
        b.set(this.ses.subarray(0, this.sesN));
        this.ses = b;
      }
      this.ses.set(d, this.sesN);
      this.sesN += n;
    }
    while (this.toplam - this.islenen >= ADIM) {
      this.islenen += ADIM;
      const geride = this.toplam - this.islenen; // henüz işlenmemiş örnek
      this.kare(geride);
    }
  }

  /** son[] içinde sonundan `geride` örnek önce biten pencereyi işler. */
  private kare(geride: number) {
    const L = this.son.length;
    const bitis = L - geride;
    const W = this.ayar.pencere;
    if (bitis - W < 0 || this.toplam < W) return;
    this.pencereBuf.set(this.suzulmus.subarray(bitis - W, bitis));
    // Enerji (süzülmüş) ve akı (süzülmemiş): son 512 örnek.
    const a0 = bitis - AKI_N;
    let e = 0;
    for (let i = a0; i < bitis; i++) e += this.suzulmus[i] * this.suzulmus[i];
    const r = Math.sqrt(e / AKI_N);
    const p = r > EN_AZ.perde ? yin(this.pencereBuf, SR, this.ayar.fmin, this.ayar.fmax, this.ayar.pay, this.yinCalisma) : { f0: 0, guven: 0 };
    genlikSpektrumu(this.son, a0, AKI_N, this.sp, this.re, this.im);
    let aki = 0;
    let tik = 0;
    for (let k = 2; k <= 160; k++) {
      const l = Math.log1p(100 * this.sp[k]);
      const fark = this.ilkSpektrum ? 0 : l - this.oncekiLog[k];
      if (fark > 0) {
        if (k <= 64) aki += fark;
        else if (k >= 70) tik += fark;
      }
      this.oncekiLog[k] = l;
    }
    this.ilkSpektrum = false;
    const t = this.sonT - (geride + AKI_N / 2) / SR;
    this.canli = { t, f0: p.f0, guven: p.guven, rms: r };
    if (!this.kayitta) return;
    if (this.kareler.n >= this.kareler.t.length) this.kareler = buyut(this.kareler);
    const k = this.kareler;
    const i = k.n++;
    k.t[i] = t;
    k.rms[i] = r;
    k.f0[i] = p.f0;
    k.guven[i] = p.guven;
    k.aki[i] = aki;
    k.tik[i] = tik;
  }
}
