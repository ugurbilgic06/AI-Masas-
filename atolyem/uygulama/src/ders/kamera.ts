// Kamera ve mikrofon akışı, hocaya gidecek kareler ve masa kontrolü için ışık ölçümü.

export type Yon = "user" | "environment";

const goruntu = (yon: Yon) => ({ facingMode: yon, width: { ideal: 1280 }, height: { ideal: 720 } });

export class Kamera {
  akis: MediaStream | null = null;
  yon: Yon = "user";
  private video: HTMLVideoElement | null = null;
  private tuval = document.createElement("canvas");
  private kucuk = document.createElement("canvas");

  async ac(yon: Yon) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("medya yok");
    this.akis = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      video: goruntu(yon),
    });
    this.yon = yon;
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
      const vid = await navigator.mediaDevices.getUserMedia({ video: goruntu(yeni) });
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
    // Hocaya kamera görüntüsü olduğu gibi gider (1.0 ile aynı); ön kameradaki ayna yalnız ekrandadır.
    g.drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", kalite).split(",")[1] ?? null;
  }

  /** Ortalama parlaklık (0-255). Masa kontrolünde ışık yeterli mi diye bakılır. */
  isik(): number | null {
    const v = this.video;
    if (!v || !v.videoWidth) return null;
    const c = this.kucuk;
    c.width = 32;
    c.height = 18;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(v, 0, 0, 32, 18);
    const d = g.getImageData(0, 0, 32, 18).data;
    let t = 0;
    for (let i = 0; i < d.length; i += 4) t += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return t / (d.length / 4);
  }

  kapat() {
    try {
      this.akis?.getTracks().forEach((t) => t.stop());
    } catch {}
    if (this.video) this.video.srcObject = null;
    this.akis = null;
  }
}
