// Ses hattı: mikrofonu 16 kHz PCM parçalarına çevirir (public/mikrofon.js), rehberin 24 kHz sesini çalar.
// AudioContext iOS'ta yalnız bir dokunuşun içinde açılabildiği için ders başlatılırken kurulur.

import { b64Bayt } from "../cekirdek/yardimci";

type Ctx = AudioContext;

export class Ses {
  readonly ctx: Ctx;
  private isleyici: AudioWorkletNode | null = null;
  private kaynak: MediaStreamAudioSourceNode | null = null;
  private sonraki = 0;
  private calan = new Set<AudioBufferSourceNode>();
  /** Her 100 ms'lik mikrofon parçası: PCM ve ses düzeyi (rms). */
  onParca: (pcm: ArrayBuffer, rms: number) => void = () => {};
  /** Rehberin sesi çalmaya başladı / kuyruk boşaldı. */
  onCalma: (caliyor: boolean) => void = () => {};

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    void this.ctx.resume();
    try {
      const n = navigator as Navigator & { audioSession?: { type: string } };
      if (n.audioSession) n.audioSession.type = "play-and-record";
    } catch {}
  }

  uyandir() {
    if (this.ctx.state !== "running") void this.ctx.resume();
  }

  async mikrofonBagla(akis: MediaStream) {
    await this.ctx.audioWorklet.addModule("mikrofon.js");
    this.kaynak = this.ctx.createMediaStreamSource(new MediaStream(akis.getAudioTracks()));
    this.isleyici = new AudioWorkletNode(this.ctx, "mikrofon");
    this.kaynak.connect(this.isleyici);
    // Çalışması için hedefe bağlı olmalı; sesi duyulmasın diye sıfır kazançla.
    const sifir = this.ctx.createGain();
    sifir.gain.value = 0;
    this.isleyici.connect(sifir).connect(this.ctx.destination);
    this.isleyici.port.onmessage = (e: MessageEvent<{ pcm: ArrayBuffer; rms: number }>) => this.onParca(e.data.pcm, e.data.rms);
  }

  get caliyor() {
    return this.calan.size > 0;
  }

  /** Rehberin sesinden bir parça (base64, 24 kHz 16 bit mono) kuyruğa eklenir. */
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
    k.connect(this.ctx.destination);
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

  /** Rehberin sözünü keser (kulaklıkla konuşunca ya da "sustur"). */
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
    try {
      this.kaynak?.disconnect();
      this.isleyici?.disconnect();
    } catch {}
    void this.ctx.close().catch(() => {});
  }
}
