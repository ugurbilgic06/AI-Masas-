// Ses hattı: mikrofonu 16 kHz PCM parçalarına çevirir (public/mikrofon.js), rehberin 24 kHz sesini çalar.
// AudioContext iOS'ta yalnız bir dokunuşun içinde açılabildiği için okuma başlatılırken kurulur.
// iOS telefon görüşmesinden, Siri'den ya da arka plandan dönüşte ses saatini durdurabiliyor, mikrofon izini
// susturabiliyor ya da bitirebiliyor (WebKit 263627, 276016): motor mikrofon açıkken 2 saniyede bir toparla() der.

import { b64Bayt, bekle } from "../cekirdek/yardimci";

/** Sözün sonucunu en çok ms bekler (iOS'ta resume() hiç dönmeyebiliyor). */
const enCok = (p: Promise<unknown>, ms: number) => Promise.race([p.catch(() => {}), bekle(ms)]);

export class Ses {
  private ctx!: AudioContext;
  private akis: MediaStream | null = null;
  private modul: Promise<void> | null = null;
  private isleyici: AudioWorkletNode | null = null;
  private kaynak: MediaStreamAudioSourceNode | null = null;
  private sonraki = 0;
  private calan = new Set<AudioBufferSourceNode>();
  private toparlaniyor = false;
  private durukTur = 0;
  private kapali = false;
  /** Her 100 ms'lik mikrofon parçası: PCM ve ses düzeyi (rms). */
  onParca: (pcm: ArrayBuffer, rms: number) => void = () => {};
  /** Rehberin sesi çalmaya başladı / kuyruk boşaldı. */
  onCalma: (caliyor: boolean) => void = () => {};
  /** Rehber duyulmuyor: ses saati üst üste iki bakışta açılamadı (telefon görüşmesi sürüyor olabilir). */
  onSustu: () => void = () => {};
  /** Biten ya da susan mikrofonun yerine yenisini açar. */
  mikrofonIste: () => Promise<MediaStream> = () => Promise.reject(new Error("mikrofon yok"));

  constructor() {
    this.kur();
  }

  private kur() {
    try {
      const n = navigator as Navigator & { audioSession?: { type: string } };
      if (n.audioSession) n.audioSession.type = "play-and-record";
    } catch {}
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    this.uyandir();
  }

  uyandir() {
    if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
  }

  async mikrofonBagla(akis: MediaStream) {
    this.birak();
    this.akis = akis;
    const { ctx } = this;
    await (this.modul ??= ctx.audioWorklet.addModule("mikrofon.js"));
    // Beklerken okuma bitti ya da ses bağlamı yenilendi.
    if (this.kapali || ctx !== this.ctx) return;
    this.kaynak = ctx.createMediaStreamSource(new MediaStream(akis.getAudioTracks()));
    this.isleyici = new AudioWorkletNode(ctx, "mikrofon");
    this.kaynak.connect(this.isleyici);
    // Çalışması için hedefe bağlı olmalı; sesi duyulmasın diye sıfır kazançla.
    const sifir = ctx.createGain();
    sifir.gain.value = 0;
    this.isleyici.connect(sifir).connect(ctx.destination);
    this.isleyici.port.onmessage = (e: MessageEvent<{ pcm: ArrayBuffer; rms: number }>) => this.onParca(e.data.pcm, e.data.rms);
  }

  private birak() {
    try {
      this.kaynak?.disconnect();
      this.isleyici?.disconnect();
      if (this.isleyici) this.isleyici.port.onmessage = null;
    } catch {}
    this.kaynak = null;
    this.isleyici = null;
  }

  // ---------- kesintiden sonra toparlanma ----------

  private async saatDurdu() {
    const t = this.ctx.currentTime;
    await bekle(400);
    return this.ctx.currentTime === t;
  }

  /** Mikrofon izi bitmiş ya da sistem susturmuş. */
  private get sagir() {
    return !this.akis?.getAudioTracks().some((iz) => iz.readyState === "live" && !iz.muted);
  }

  /** Ses saati ya da mikrofon durduysa yeniden çalıştırır (çoğu kesintiden sistem kendisi döner; ona önce fırsat verilir). */
  async toparla() {
    const bos = () => this.kapali || document.hidden;
    if (this.toparlaniyor || bos()) return;
    this.toparlaniyor = true;
    try {
      this.uyandir();
      if (!(await this.saatDurdu())) this.durukTur = 0;
      else if (!bos()) {
        // Durum "running" görünürken saat donmuş olabilir: durdurup sürdürmek çoğu kez açar.
        await enCok(this.ctx.suspend(), 500);
        await enCok(this.ctx.resume(), 800);
        if ((await this.saatDurdu()) && !bos()) {
          this.durukTur++;
          // Görüşme sürerken de saat durur: bağlam ancak birkaç bakıştan sonra, giderek seyrek yenilenir (3., 6., 12. ...).
          if (Number.isInteger(Math.log2(this.durukTur / 3))) this.yenidenKur();
          else if (this.durukTur > 1) this.onSustu();
        }
      }
      if (!this.sagir) return;
      await bekle(1200);
      // Görüşme sürerken mikrofon açılamaz: sonraki bakışta yeniden denenir.
      if (this.sagir && !bos()) await enCok(this.mikrofonIste().then((akis) => this.mikrofonBagla(akis)), 8000);
    } finally {
      this.toparlaniyor = false;
    }
  }

  private yenidenKur() {
    const eski = this.ctx;
    this.birak();
    this.kes();
    this.akis = null;
    this.modul = null;
    this.kur();
    void eski.close().catch(() => {});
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
    this.kapali = true;
    this.kes();
    this.birak();
    void this.ctx.close().catch(() => {});
  }
}
