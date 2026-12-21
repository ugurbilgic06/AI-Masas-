// Kamera ve mikrofon akışı, rehbere gidecek kareler ve masa kontrolü için ışık ölçümü.

export type Yon = "user" | "environment";

const IZ_G = 32;
const IZ_Y = 18;

const goruntu = (yon: Yon, net: boolean) => ({ facingMode: yon, width: { ideal: net ? 1920 : 1280 }, height: { ideal: net ? 1080 : 720 } });

export class Kamera {
  akis: MediaStream | null = null;
  yon: Yon = "user";
  private video: HTMLVideoElement | null = null;
  /** Yüksek çözünürlük: avuçtaki ince çizgiler 720p'de seçilmez. */
  private net = false;
  private tuval = document.createElement("canvas");
  private kucuk = document.createElement("canvas");

  /** Mikrofon ve (video ise) kamera açılır. Harita sohbetinde yalnız mikrofon açılır. */
  async ac(yon: Yon, video = true, net = false) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("medya yok");
    this.net = net;
    this.akis = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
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
