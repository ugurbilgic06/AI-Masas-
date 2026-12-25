// Ses motoru: tek AudioContext. Mikrofon (yankı giderme, gürültü bastırma ve otomatik kazanç KAPALI: bunlar
// enstrümanın uzun seslerini "gürültü" sayıp keser) public/dinleyici.js ile 16 kHz'e iner; Cozumleyici notaları
// ölçer, canlı derste aynı sesten hocaya 100 ms'lik 16 bit parçalar çıkar. Metronom tıkları, örnek çalma ve hocanın
// 24 kHz sesi aynı saatle çalar: vuruş zamanlaması bu saate göre ölçülür.
// AudioContext iOS'ta yalnız bir dokunuşun içinde açılabildiği için ilk dokunuşta kurulur (sesMotoru()).
// iOS arka plandan, telefon görüşmesinden ya da Siri'den dönüşte ses saatini durdurabiliyor, mikrofon izini susturabiliyor
// ya da bitirebiliyor (WebKit 263627, 276016): ekrana dönünce ve mikrofon açıkken 2 saniyede bir toparla() bakar.

import { b64Bayt } from "../cekirdek/yardimci";
import { Cozumleyici, SR } from "../muzik/ozellik";
import { tikSesi } from "../muzik/sentez";

const BEKCI_MS = 2000;

const uyu = (ms: number) => new Promise<void>((c) => setTimeout(c, ms));
/** Sözün sonucunu en çok ms bekler (iOS'ta resume() hiç dönmeyebiliyor). */
const enCok = (p: Promise<unknown>, ms: number) => Promise.race([p.catch(() => {}), uyu(ms)]);
const durdur = (a: MediaStream) => a.getTracks().forEach((iz) => iz.stop());

/** Ders sürerken mikrofonu ya da kamerayı yeniden açar. Görüşme sürerken iOS isteği yanıtsız bırakabiliyor: 8 saniyede
 *  gelmezse vazgeçilir (sonra yeniden denenir), geç gelen akış kapatılır. */
export async function yenidenAc(k: MediaStreamConstraints): Promise<MediaStream> {
  const istek = navigator.mediaDevices.getUserMedia(k);
  const akis = await Promise.race([istek, uyu(8000)]);
  if (akis) return akis;
  istek.then(durdur, () => {});
  throw new Error("medya yanıt vermedi");
}

/** iOS ses oturumu: mikrofon kapalıyken "playback" (medya sesi, hoparlör), açıkken "play-and-record". */
function oturumTuru(tur: "playback" | "play-and-record") {
  try {
    const o = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (o && o.type !== tur) o.type = tur;
  } catch {}
}

export class SesMotoru {
  ctx!: AudioContext;
  private akis: MediaStream | null = null;
  private kaynak: MediaStreamAudioSourceNode | null = null;
  private dugum: AudioWorkletNode | null = null;
  private modulHazir: Promise<void> | null = null;
  private acilis: Promise<void> | null = null;
  /** Mikrofon açık kalmalı: iz kendiliğinden biterse yeniden açılır. */
  private istenen = false;
  /** Hoparlörden hoca ya da örnek çalarken mikrofona ara verildi (mikrofonAra). */
  private ara = false;
  /** mikrofonAc() sözünü bekleyen çağrı sayısı: onlar sürerken ara verilmez (alıştırma mikrofonsuz başlamasın). */
  private bekleyen = 0;
  /** Mikrofona ara verilince (gösterge son okuduğunda kalmasın). */
  onAra: (() => void) | null = null;
  private bekciZ = 0;
  private toparlaniyor = false;
  private durukTur = 0;
  /** Ses saatinin ya da mikrofonun kesildiği an (0: sorun yok). */
  private kesikT = 0;
  private sonraki = 0;
  private calan = new Set<AudioBufferSourceNode>();
  private planli = new Set<AudioBufferSourceNode>();
  private tikler = new Map<string, AudioBuffer>();
  private pcm = new Int16Array(1600);
  private pcmN = 0;
  private pcmE = 0;
  private cikis!: GainNode;

  /** Notaları ölçen çözümleyici (enstrümana göre kurulur). */
  cozumleyici: Cozumleyici | null = null;
  /** Hocaya giden 100 ms'lik parça (canlı derste). */
  onParca: ((pcm: ArrayBuffer, rms: number) => void) | null = null;
  /** Her mikrofon parçasından sonra (göstergeler için). */
  onKare: (() => void) | null = null;
  /** Hocanın sesi çalmaya başladı / kuyruk boşaldı. */
  onCalma: (caliyor: boolean) => void = () => {};

  constructor() {
    this.kur();
    document.addEventListener("visibilitychange", () => void this.toparla());
  }

  private kur() {
    oturumTuru(this.istenen && !this.ara ? "play-and-record" : "playback");
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    this.cikis = this.ctx.createGain();
    this.cikis.connect(this.ctx.destination);
    this.modulHazir = null;
    void this.ctx.resume().catch(() => {});
  }

  uyandir() {
    if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
  }

  get simdi() {
    return this.ctx.currentTime;
  }

  get mikrofonAcik() {
    return !!this.akis;
  }

  /** Açık mikrofonun sesi kaç ms'dir gelmiyor (görüşme sürüyordur). */
  get kesikMs() {
    return this.kesikT && Date.now() - this.kesikT;
  }

  /** Mikrofonu açar; açıksa bir şey yapmaz, izi bittiyse yeniden açar. İzin verilmezse hata fırlatır. */
  async mikrofonAc(): Promise<void> {
    this.bekleyen++;
    try {
      await this.yenidenDinle();
    } finally {
      this.bekleyen--;
    }
  }

  private yenidenDinle(): Promise<void> {
    this.uyandir();
    this.istenen = true;
    this.ara = false;
    if (this.akis?.getAudioTracks().some((iz) => iz.readyState === "live")) return Promise.resolve();
    // Süren bir açılışın arasına ara girmiş olabilir: oturum yeniden kayda alınır.
    oturumTuru("play-and-record");
    this.acilis ??= this.ac().finally(() => (this.acilis = null));
    return this.acilis;
  }

  private async ac() {
    this.birak();
    oturumTuru("play-and-record");
    this.modulHazir ??= this.ctx.audioWorklet.addModule("dinleyici.js");
    const k = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } };
    let istek: Promise<MediaStream> | undefined;
    let akis: MediaStream;
    try {
      istek = this.bekciZ ? yenidenAc(k) : navigator.mediaDevices.getUserMedia(k);
      [akis] = await Promise.all([istek, this.modulHazir]);
    } catch (e) {
      this.modulHazir = null;
      istek?.then(durdur, () => {});
      // Açıkken kesilen mikrofonda bekçi yeniden dener; ilk açılışta (izin yok) vazgeçilir.
      if (!this.bekciZ) this.mikrofonKapat();
      throw e;
    }
    // İzin beklenirken ekrandan çıkıldı ya da hoca konuşmaya başladı.
    if (!this.istenen || this.ara) {
      if (this.ara) oturumTuru("playback");
      return durdur(akis);
    }
    this.akis = akis;
    for (const iz of akis.getAudioTracks()) iz.addEventListener("ended", () => void this.toparla());
    this.kaynak = this.ctx.createMediaStreamSource(akis);
    this.dugum = new AudioWorkletNode(this.ctx, "dinleyici");
    this.kaynak.connect(this.dugum);
    // Çalışması için hedefe bağlı olmalı; sesi duyulmasın diye sıfır kazançla.
    const sifir = this.ctx.createGain();
    sifir.gain.value = 0;
    this.dugum.connect(sifir).connect(this.ctx.destination);
    this.dugum.port.onmessage = (e: MessageEvent<{ d: Float32Array; t: number }>) => this.parca(e.data.d, e.data.t);
    if (!this.bekciZ) this.bekciZ = window.setInterval(() => void this.toparla(), BEKCI_MS);
  }

  /**
   * iPhone'da mikrofon açıkken hocanın sesi ve örnekler çok kısılabiliyor ya da hoparlör yerine ahizeden gelebiliyor
   * (WebKit 236219, 326286). Kulaklık yoksa o sürede mikrofon hocaya zaten gitmez: bırakılır, ses medya sesi olarak
   * hoparlörden çalar. mikrofonDon() ya da mikrofonAc() geri açar.
   */
  mikrofonAra() {
    if (!this.istenen || this.ara || this.bekleyen) return;
    this.ara = true;
    this.birak();
    oturumTuru("playback");
    this.onAra?.();
  }

  /** Ses bitti: ara verilen mikrofon yeniden açılır (açılamazsa bekçi yeniden dener). */
  mikrofonDon() {
    if (this.ara && this.istenen) void this.yenidenDinle().catch(() => {});
  }

  mikrofonKapat() {
    this.istenen = false;
    this.ara = false;
    clearInterval(this.bekciZ);
    this.bekciZ = this.kesikT = 0;
    this.birak();
    oturumTuru("playback");
  }

  private birak() {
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

  // ---------- kesintiden sonra toparlanma ----------

  private async saatDurdu() {
    const t = this.ctx.currentTime;
    await uyu(400);
    return this.ctx.currentTime === t;
  }

  /** Mikrofon isteniyor ama iz yok, bitmiş ya da sistem susturmuş. */
  private get sagir() {
    return this.istenen && !this.ara && !this.akis?.getAudioTracks().some((iz) => iz.readyState === "live" && !iz.muted);
  }

  /** Ses saati ya da mikrofon durduysa yeniden çalıştırır (çoğu kesintiden sistem kendisi döner; ona önce fırsat verilir). */
  private async toparla() {
    if (this.toparlaniyor || document.hidden || this.ctx.state === "closed") return;
    this.toparlaniyor = true;
    try {
      this.uyandir();
      const durdu = await this.saatDurdu();
      this.kesikT = this.istenen && (durdu || this.sagir) ? this.kesikT || Date.now() : 0;
      if (!durdu) this.durukTur = 0;
      else if (!document.hidden) {
        // Durum "running" görünürken saat donmuş olabilir: durdurup sürdürmek çoğu kez açar.
        this.durukTur++;
        await enCok(this.ctx.suspend(), 500);
        await enCok(this.ctx.resume(), 800);
        // Görüşme sürerken de saat durur: bağlam ancak birkaç tur sonra, giderek seyrek yenilenir (3., 6., 12. tur...).
        if (!document.hidden && Number.isInteger(Math.log2(this.durukTur / 3)) && (await this.saatDurdu())) this.yenidenKur();
        if (!this.bekciZ) window.setTimeout(() => void this.toparla(), BEKCI_MS);
      }
      if (!this.sagir || this.acilis) return;
      await uyu(1200);
      if (this.sagir && !this.acilis && !document.hidden) {
        this.birak();
        await this.mikrofonAc().catch(() => {});
      }
    } finally {
      this.toparlaniyor = false;
    }
  }

  private yenidenKur() {
    const eski = this.ctx;
    this.birak();
    this.kes();
    this.planliDurdur();
    this.kur();
    void eski.close().catch(() => {});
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
    // Mikrofona yeni ara verildiyse ses yolu hoparlöre geçerken ilk hece kesilmesin.
    const t = Math.max(this.sonraki, this.ctx.currentTime + (this.ara ? 0.25 : 0.08));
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

/** Dinleme bitti: mikrofonu bırakır (motor hiç kurulmadıysa kurmaz). */
export function mikrofonBirak() {
  tek?.mikrofonKapat();
}

export { SR };
