// Ses hattı: mikrofonu 16 kHz PCM parçalarına çevirir (public/mikrofon.js), hocanın 24 kHz sesini çalar.
// AudioContext iOS'ta yalnız bir dokunuşun içinde açılabildiği için ders başlatılırken kurulur.
// Telefon araması, Siri ya da uygulama değişimi iOS'ta ses saatini durdurabiliyor, mikrofon izini susturabiliyor ya da
// bitirebiliyor (WebKit 263627, 276016): hoca duymaz, sesi de çalmaz, süre ise işler. Motor 2 saniyede bir toparla() çağırır.

import { b64Bayt } from "../cekirdek/yardimci";

type Ctx = AudioContext;

const uyu = (ms: number) => new Promise<void>((c) => setTimeout(c, ms));
/** Sözün sonucunu en çok ms bekler (iOS'ta resume() hiç dönmeyebiliyor). */
const enCok = (p: Promise<unknown>, ms: number) => Promise.race([p.catch(() => {}), uyu(ms)]);

export class Ses {
  ctx!: Ctx;
  private modul: Promise<void> | null = null;
  private isleyici: AudioWorkletNode | null = null;
  private kaynak: MediaStreamAudioSourceNode | null = null;
  private akis: MediaStream | null = null;
  private sonraki = 0;
  private calan = new Set<AudioBufferSourceNode>();
  private kapandi = false;
  /** Son mikrofon parçasının zamanı: ses saati ve mikrofon işlediği sürece 100 ms'de bir yenilenir. */
  private parcaT = 0;
  private bozukT = 0;
  private tur = 0;
  private toparlaniyor = false;
  /** Her 100 ms'lik mikrofon parçası: PCM ve ses düzeyi (rms). */
  onParca: (pcm: ArrayBuffer, rms: number) => void = () => {};
  /** Hocanın sesi çalmaya başladı / kuyruk boşaldı. */
  onCalma: (caliyor: boolean) => void = () => {};
  /** Biten mikrofonun yerine yenisini açar (iz kameranınkiyle aynı akışta durur); ders kapandıysa null. */
  mikrofonAc: () => Promise<MediaStream | null> = async () => null;

  constructor() {
    this.kur();
  }

  private kur() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    this.modul = null;
    void this.ctx.resume().catch(() => {});
    try {
      const n = navigator as Navigator & { audioSession?: { type: string } };
      if (n.audioSession) n.audioSession.type = "play-and-record";
    } catch {}
  }

  uyandir() {
    if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
  }

  /** Mikrofonu bağlar; yeni akışla yeniden çağrılabilir. */
  async mikrofonBagla(akis: MediaStream) {
    const ctx = this.ctx;
    await (this.modul ??= ctx.audioWorklet.addModule("mikrofon.js"));
    // Beklerken ders kapandıysa ya da ses hattı yenilendiyse bağlanmaz.
    if (this.kapandi || ctx !== this.ctx) return;
    this.cozul();
    this.akis = akis;
    this.kaynak = ctx.createMediaStreamSource(new MediaStream(akis.getAudioTracks()));
    this.isleyici = new AudioWorkletNode(ctx, "mikrofon");
    this.kaynak.connect(this.isleyici);
    // Çalışması için hedefe bağlı olmalı; sesi duyulmasın diye sıfır kazançla.
    const sifir = ctx.createGain();
    sifir.gain.value = 0;
    this.isleyici.connect(sifir).connect(ctx.destination);
    this.isleyici.port.onmessage = (e: MessageEvent<{ pcm: ArrayBuffer; rms: number }>) => {
      this.parcaT = Date.now();
      this.onParca(e.data.pcm, e.data.rms);
    };
  }

  private cozul() {
    try {
      this.kaynak?.disconnect();
      this.isleyici?.disconnect();
      if (this.isleyici) this.isleyici.port.onmessage = null;
    } catch {}
    this.kaynak = null;
    this.isleyici = null;
  }

  // ---------- kesintiden sonra toparlanma ----------

  private get iz() {
    return this.akis?.getAudioTracks()[0];
  }

  /** Mikrofondan ses gelmediği süre (ms); ses hattı sağlamsa 0. */
  get bozukMs() {
    return this.bozukT ? Date.now() - this.bozukT : 0;
  }

  private async saatDurdu() {
    const t = this.ctx.currentTime;
    await uyu(400);
    return this.ctx.currentTime === t;
  }

  /** Ses hattı durduysa yeniden çalıştırır. Çoğu kesintiden sistem kendisi döner; ona önce fırsat verilir. */
  async toparla() {
    if (document.hidden) this.tur = this.bozukT = 0;
    if (this.toparlaniyor || this.kapandi || !this.akis || document.hidden) return;
    if (this.iz?.readyState === "live" && !this.iz.muted && Date.now() - this.parcaT < 1500) {
      this.tur = this.bozukT = 0;
      // Çalma sırası çoktan bitti ama bitiş olayı kesintide kayboldu: hoca "konuşuyor" kalırsa mikrofon hiç gönderilmez.
      if (this.calan.size && this.ctx.currentTime > this.sonraki + 1) this.kes();
      return;
    }
    this.toparlaniyor = true;
    this.bozukT ||= Date.now();
    await enCok(this.onar(++this.tur), 15_000); // yanıtsız kalan bir adım sonraki turları durdurmasın
    this.toparlaniyor = false;
  }

  private async onar(tur: number) {
    const birak = () => this.kapandi || document.hidden;
    this.uyandir();
    const durdu = await this.saatDurdu();
    if (durdu) {
      if (birak()) return;
      // Durum "running" görünürken saat donmuş olabilir: durdurup sürdürmek çoğu kez açar.
      await enCok(this.ctx.suspend(), 500);
      await enCok(this.ctx.resume(), 800);
      // Görüşme sürerken de saat durur: ses hattı ancak birkaç turdan sonra, giderek seyrek yenilenir (3., 6., 12. tur...).
      if (!birak() && Number.isInteger(Math.log2(tur / 3)) && (await this.saatDurdu()) && !birak()) await this.yenidenKur();
    }
    if (birak()) return;
    // Biten iz hemen, susan iz 3. turda yenilenir; olmazsa 10 saniyede bir yeniden denenir (görüşme sürüyor olabilir).
    const bitti = this.iz?.readyState !== "live";
    if ((bitti && tur <= 3) || ((bitti || this.iz?.muted) && (tur === 3 || tur % 5 === 0))) {
      const yeni = await this.mikrofonAc().catch(() => null);
      if (yeni) await this.mikrofonBagla(yeni);
    } else if (!bitti && !durdu && tur % 5 === 4) {
      await this.yenidenKur(); // saat işliyor, iz canlı ama parça gelmiyor
    }
  }

  private async yenidenKur() {
    const eski = this.ctx;
    this.kes();
    this.cozul();
    this.kur();
    void eski.close().catch(() => {});
    await this.mikrofonBagla(this.akis!);
  }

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

  /** tahta.bitti: aynı çıkışa ayrı bir kol. Hoca kuyruğuna ve onCalma'ya girmez. */
  adimBitti() {
    const c = this.ctx;
    if (this.kapandi || c.state !== "running") return;
    function ton(t: number, frekans: number, sure: number, guc: number) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(frekans, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(guc, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + sure + 0.05);
    }
    function tik(t: number, frekans: number) {
      const n = Math.floor(c.sampleRate * 0.07);
      const b = c.createBuffer(1, n, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12));
      const s = c.createBufferSource();
      const q = c.createBiquadFilter();
      const g = c.createGain();
      s.buffer = b;
      q.type = "bandpass";
      q.frequency.value = frekans;
      q.Q.value = 9;
      g.gain.value = 2.6;
      s.connect(q).connect(g).connect(c.destination);
      s.start(t);
      ton(t, frekans * 0.5, 0.05, 2.6 * 0.05);
    }
    try {
      const t = c.currentTime;
      tik(t, 900);
      tik(t + 0.13, 1350);
      ton(t + 0.13, 330, 0.18, 0.12);
    } catch {
      // Ses hattı kapanırken efekt çalınamasa da ders ilerler.
    }
  }

  /** Hocanın sözünü keser (kulaklıkla konuşunca ya da "sustur"). */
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
    this.kapandi = true;
    this.kes();
    this.cozul();
    this.akis = null;
    void this.ctx.close().catch(() => {});
  }
}
