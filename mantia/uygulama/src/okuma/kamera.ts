// Kamera ve mikrofon akışı, rehbere gidecek kareler ve masa kontrolü için ışık ölçümü.

import { bekle } from "../cekirdek/yardimci";

export type Yon = "user" | "environment";

const IZ_G = 32;
const IZ_Y = 18;

const SES = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };

const goruntu = (yon: Yon, net: boolean) => ({ facingMode: yon, width: { ideal: net ? 1920 : 1280 }, height: { ideal: net ? 1080 : 720 } });

/** Okuma sürerken kamerayı ya da mikrofonu yeniden açar. Telefon görüşmesi sürerken iOS isteği yanıtsız bırakabiliyor:
 *  8 saniyede gelmezse vazgeçilir (sonra yeniden denenir), geç gelen akış kapatılır. */
async function yenidenAc(k: MediaStreamConstraints): Promise<MediaStream> {
  const istek = navigator.mediaDevices.getUserMedia(k);
  const akis = await Promise.race([istek, bekle(8000)]);
  if (akis) return akis;
  istek.then((a) => a.getTracks().forEach((t) => t.stop()), () => {});
  throw new Error("medya yanıt vermedi");
}

export class Kamera {
  akis: MediaStream | null = null;
  yon: Yon = "user";
  private video: HTMLVideoElement | null = null;
  /** Yüksek çözünürlük: avuçtaki ince çizgiler 720p'de seçilmez. */
  private net = false;
  private tuval = document.createElement("canvas");
  private kucuk = document.createElement("canvas");
  private donuk = 0;
  private sonT = -1;
  private yenileniyor = false;

  /** Mikrofon ve (video ise) kamera açılır. Harita sohbetinde yalnız mikrofon açılır. */
  async ac(yon: Yon, video = true, net = false) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("medya yok");
    this.net = net;
    this.akis = await navigator.mediaDevices.getUserMedia({
      audio: SES,
      video: video ? goruntu(yon, net) : false,
    });
    this.yon = yon;
  }

  /** Görüntü var mı (yalnız sesli okumada yok). */
  get videoVar() {
    return !!this.akis?.getVideoTracks().length;
  }

  /** Sesli okumada kamerayı sonradan açar (bir şey göstermek için). */
  async videoAc(yon: Yon): Promise<boolean> {
    if (!this.akis || this.videoVar) return this.videoVar;
    try {
      const vid = await navigator.mediaDevices.getUserMedia({ video: goruntu(yon, this.net) });
      this.akis = new MediaStream([...vid.getVideoTracks(), ...this.akis.getAudioTracks()]);
      this.yon = yon;
      if (this.video) await this.bagla(this.video);
      return true;
    } catch {
      return false;
    }
  }

  async bagla(v: HTMLVideoElement) {
    this.video = v;
    v.srcObject = this.akis;
    v.muted = true;
    v.playsInline = true;
    await v.play().catch(() => {});
  }

  /** Ön ↔ arka kamera. Ses izi aynı kalır. */
  async cevir(): Promise<boolean> {
    if (!this.akis) return false;
    const yeni: Yon = this.yon === "user" ? "environment" : "user";
    try {
      const vid = await navigator.mediaDevices.getUserMedia({ video: goruntu(yeni, this.net) });
      this.akis.getVideoTracks().forEach((t) => t.stop());
      this.akis = new MediaStream([...vid.getVideoTracks(), ...this.akis.getAudioTracks()]);
      this.yon = yeni;
      if (this.video) await this.bagla(this.video);
      return true;
    } catch {
      return false;
    }
  }

  /** Biten ya da susan mikrofon izinin yerine yenisi (iOS'ta telefon görüşmesi, Siri). Görüntü izi aynı kalır. */
  async sesYenile(): Promise<MediaStream> {
    this.akis?.getAudioTracks().forEach((t) => t.stop());
    const ses = await yenidenAc({ audio: SES });
    // Beklerken okuma kapandıysa mikrofon açık kalmaz.
    if (!this.akis) {
      ses.getTracks().forEach((t) => t.stop());
      throw new Error("kamera kapandı");
    }
    this.akis.getAudioTracks().forEach((t) => this.akis!.removeTrack(t));
    ses.getAudioTracks().forEach((t) => this.akis!.addTrack(t));
    return this.akis;
  }

  /** Saniyede bir bakılır: iOS görüşmeden ya da arka plandan dönünce görüntü durmuş olabilir (video duraklar, iz susar ya
   *  da biter). 3 saniye üst üste donuksa kamera yeniden açılır; yoksa rehbere hep aynı eski kare giderdi. */
  async denetle() {
    const v = this.video;
    if (!v || !this.videoVar || this.yenileniyor) return;
    if (v.paused) void v.play().catch(() => {});
    const eski = this.akis!.getVideoTracks();
    const canli = v.currentTime !== this.sonT && eski.some((t) => t.readyState === "live" && !t.muted);
    this.sonT = v.currentTime;
    this.donuk = canli ? 0 : this.donuk + 1;
    if (this.donuk < 3) return;
    this.donuk = 0;
    this.yenileniyor = true;
    try {
      eski.forEach((t) => t.stop());
      const vid = await yenidenAc({ video: goruntu(this.yon, this.net) });
      // Beklerken okuma kapandıysa ya da kamera çevrildiyse yeni görüntü kullanılmaz.
      if (this.akis?.getVideoTracks()[0] !== eski[0]) vid.getTracks().forEach((t) => t.stop());
      else {
        this.akis = new MediaStream([...vid.getVideoTracks(), ...this.akis.getAudioTracks()]);
        await this.bagla(v);
      }
    } catch {
      // Görüşme sürerken kamera açılamaz: 3 saniye sonra yeniden denenir.
    } finally {
      this.yenileniyor = false;
    }
  }

  /** Karenin JPEG'i (base64, başlıksız). Uzun kenar en çok `maks` piksel. */
  kare(maks: number, kalite: number): string | null {
    const v = this.video;
    if (!v || !v.videoWidth) return null;
    const o = Math.min(1, maks / Math.max(v.videoWidth, v.videoHeight));
    const c = this.tuval;
    c.width = Math.round(v.videoWidth * o);
    c.height = Math.round(v.videoHeight * o);
    const g = c.getContext("2d");
    if (!g) return null;
    // Rehbere kamera görüntüsü olduğu gibi gider; ön kameradaki ayna yalnız ekrandadır.
    g.drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", kalite).split(",")[1] ?? null;
  }

  /** Görüntünün 32×18 gri küçük resmi (0-255): ışık ölçümü ve hareket algılama için. */
  iz(): Uint8Array | null {
    const v = this.video;
    if (!v || !v.videoWidth) return null;
    const c = this.kucuk;
    c.width = IZ_G;
    c.height = IZ_Y;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(v, 0, 0, IZ_G, IZ_Y);
    const d = g.getImageData(0, 0, IZ_G, IZ_Y).data;
    const iz = new Uint8Array(IZ_G * IZ_Y);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) iz[j] = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return iz;
  }

  /** Ortalama parlaklık (0-255). Masa kontrolünde ışık yeterli mi diye bakılır. */
  isik(): number | null {
    const iz = this.iz();
    if (!iz) return null;
    let t = 0;
    for (const x of iz) t += x;
    return t / iz.length;
  }

  kapat() {
    try {
      this.akis?.getTracks().forEach((t) => t.stop());
    } catch {}
    if (this.video) this.video.srcObject = null;
    this.akis = null;
  }
}
