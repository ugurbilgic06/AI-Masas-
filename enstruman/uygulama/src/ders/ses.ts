// Ses motoru: tek AudioContext. Mikrofon (yankı giderme, gürültü bastırma ve otomatik kazanç KAPALI: bunlar
// enstrümanın uzun seslerini "gürültü" sayıp keser) public/dinleyici.js ile 16 kHz'e iner; Cozumleyici notaları
// ölçer, canlı derste aynı sesten hocaya 100 ms'lik 16 bit parçalar çıkar. Metronom tıkları, örnek çalma ve hocanın
// 24 kHz sesi aynı saatle çalar: vuruş zamanlaması bu saate göre ölçülür.
// AudioContext iOS'ta yalnız bir dokunuşun içinde açılabildiği için ilk dokunuşta kurulur (sesMotoru()).

import { b64Bayt } from "../cekirdek/yardimci";
import { Cozumleyici, SR } from "../muzik/ozellik";
import { tikSesi } from "../muzik/sentez";

export class SesMotoru {
  readonly ctx: AudioContext;
  private akis: MediaStream | null = null;
  private kaynak: MediaStreamAudioSourceNode | null = null;
  private dugum: AudioWorkletNode | null = null;
  private modulHazir: Promise<void> | null = null;
  private sonraki = 0;
  private calan = new Set<AudioBufferSourceNode>();
  private planli = new Set<AudioBufferSourceNode>();
  private tikler = new Map<string, AudioBuffer>();
  private pcm = new Int16Array(1600);
  private pcmN = 0;
  private pcmE = 0;
  private cikis: GainNode;

  /** Notaları ölçen çözümleyici (enstrümana göre kurulur). */
  cozumleyici: Cozumleyici | null = null;
  /** Hocaya giden 100 ms'lik parça (canlı derste). */
  onParca: ((pcm: ArrayBuffer, rms: number) => void) | null = null;
  /** Her mikrofon parçasından sonra (göstergeler için). */
  onKare: (() => void) | null = null;
  /** Hocanın sesi çalmaya başladı / kuyruk boşaldı. */
  onCalma: (caliyor: boolean) => void = () => {};

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    this.cikis = this.ctx.createGain();
    this.cikis.connect(this.ctx.destination);
    void this.ctx.resume();
    try {
      const n = navigator as Navigator & { audioSession?: { type: string } };
      if (n.audioSession) n.audioSession.type = "play-and-record";
    } catch {}
  }

  uyandir() {
    if (this.ctx.state !== "running") void this.ctx.resume();
  }

  get simdi() {
    return this.ctx.currentTime;
  }

  get mikrofonAcik() {
    return !!this.akis;
  }

  /** Mikrofonu açar. İzin verilmezse hata fırlatır. */
  async mikrofonAc(): Promise<void> {
    if (this.akis) return;
    this.uyandir();
    this.modulHazir ??= this.ctx.audioWorklet.addModule("dinleyici.js");
    const [akis] = await Promise.all([
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }),
      this.modulHazir,
    ]);
    this.akis = akis;
    this.kaynak = this.ctx.createMediaStreamSource(akis);
    this.dugum = new AudioWorkletNode(this.ctx, "dinleyici");
    this.kaynak.connect(this.dugum);
    // Çalışması için hedefe bağlı olmalı; sesi duyulmasın diye sıfır kazançla.
    const sifir = this.ctx.createGain();
    sifir.gain.value = 0;
    this.dugum.connect(sifir).connect(this.ctx.destination);
    this.dugum.port.onmessage = (e: MessageEvent<{ d: Float32Array; t: number }>) => this.parca(e.data.d, e.data.t);
  }

  mikrofonKapat() {
    try {
      this.kaynak?.disconnect();
      this.dugum?.disconnect();
      if (this.dugum) this.dugum.port.onmessage = null;
    } catch {}
    for (const tr of this.akis?.getTracks() ?? []) tr.stop();
    this.akis = null;
    this.kaynak = null;
    this.dugum = null;
  }

  private parca(d: Float32Array, t: number) {
    this.cozumleyici?.ekle(d, t);
    if (this.onParca) {
      for (let i = 0; i < d.length; i++) {
        const v = Math.max(-1, Math.min(1, d[i]));
        this.pcm[this.pcmN++] = v * 0x7fff;
        this.pcmE += v * v;
        if (this.pcmN === this.pcm.length) {
          const rms = Math.sqrt(this.pcmE / this.pcmN);
          this.onParca(this.pcm.buffer.slice(0), rms);
          this.pcmN = 0;
          this.pcmE = 0;
        }
      }
    }
    this.onKare?.();
  }

  // ---------- zamanlanmış sesler (metronom, örnek çalma) ----------

  private tampon(y: Float32Array, sr: number): AudioBuffer {
    const b = this.ctx.createBuffer(1, y.length, sr);
    b.copyToChannel(y as Float32Array<ArrayBuffer>, 0);
    return b;
  }

  /** Sesi verilen saatte çalar (y: sr örnekleme hızında). */
  zamanla(y: Float32Array, sr: number, zaman: number, kazanc = 1): AudioBufferSourceNode {
    const k = this.ctx.createBufferSource();
    k.buffer = this.tampon(y, sr);
    if (kazanc !== 1) {
      const g = this.ctx.createGain();
      g.gain.value = kazanc;
      k.connect(g).connect(this.cikis);
    } else k.connect(this.cikis);
    k.start(Math.max(this.ctx.currentTime, zaman));
    this.planli.add(k);
    k.onended = () => this.planli.delete(k);
    return k;
  }

  /** Metronom tıkı. */
  tik(zaman: number, vurgulu: boolean, ses = 1) {
    const anahtar = vurgulu ? "v" : "n";
    let b = this.tikler.get(anahtar);
    if (!b) {
      b = this.tampon(tikSesi(this.ctx.sampleRate, vurgulu, 0.55), this.ctx.sampleRate);
      this.tikler.set(anahtar, b);
    }
    const k = this.ctx.createBufferSource();
    k.buffer = b;
    const g = this.ctx.createGain();
    g.gain.value = ses;
    k.connect(g).connect(this.cikis);
    k.start(Math.max(this.ctx.currentTime, zaman));
    this.planli.add(k);
    k.onended = () => this.planli.delete(k);
  }

  /** Zamanlanmış bütün tıkları ve örnekleri durdurur. */
  planliDurdur() {
    for (const k of this.planli) {
      try {
        k.onended = null;
        k.stop();
      } catch {}
    }
    this.planli.clear();
  }

  // ---------- hocanın sesi ----------

  get caliyor() {
    return this.calan.size > 0;
  }

  /** Hocanın sesinden bir parça (base64, 24 kHz 16 bit mono) kuyruğa eklenir. */
  cal(veri: string) {
    const bayt = b64Bayt(veri);
    const n = bayt.length >> 1;
    if (!n) return;
    const tampon = this.ctx.createBuffer(1, n, 24000);
    const kanal = tampon.getChannelData(0);
    const dv = new DataView(bayt.buffer, bayt.byteOffset, n * 2);
    for (let i = 0; i < n; i++) kanal[i] = dv.getInt16(i * 2, true) / 32768;
    const k = this.ctx.createBufferSource();
    k.buffer = tampon;
    k.connect(this.cikis);
    const t = Math.max(this.sonraki, this.ctx.currentTime + 0.08);
    k.start(t);
    this.sonraki = t + tampon.duration;
    const ilk = this.calan.size === 0;
    this.calan.add(k);
    if (ilk) this.onCalma(true);
    k.onended = () => {
      this.calan.delete(k);
      if (!this.calan.size) this.onCalma(false);
    };
  }

  /** Hocanın sözünü keser. */
  kes() {
    for (const k of this.calan) {
      try {
        k.onended = null;
        k.stop();
      } catch {}
    }
    const vardi = this.calan.size > 0;
    this.calan.clear();
    this.sonraki = 0;
    if (vardi) this.onCalma(false);
  }

  kapat() {
    this.kes();
    this.planliDurdur();
    this.mikrofonKapat();
    void this.ctx.close().catch(() => {});
  }
}

let tek: SesMotoru | null = null;
/** Uygulamanın tek ses motoru (ilk dokunuşta kurulur). */
export function sesMotoru(): SesMotoru {
  if (!tek || tek.ctx.state === "closed") tek = new SesMotoru();
  tek.uyandir();
  return tek;
}

export { SR };
