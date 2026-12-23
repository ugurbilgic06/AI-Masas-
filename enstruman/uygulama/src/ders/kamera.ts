// Kamera akışı (yalnız görüntü: ses SesMotoru'nda, enstrüman için yankı giderme kapalı), hocaya giden kareler.

import { bekle } from "../cekirdek/yardimci";
import { yenidenAc } from "./ses";

export type Yon = "user" | "environment";

const IZ_G = 32;
const IZ_Y = 18;

const goruntu = (yon: Yon) => ({ facingMode: yon, width: { ideal: 1280 }, height: { ideal: 720 } });

export class Kamera {
  akis: MediaStream | null = null;
  yon: Yon = "user";
  private video: HTMLVideoElement | null = null;
  private tuval = document.createElement("canvas");
  private kucuk = document.createElement("canvas");
  private donuk = 0;
  private sonT = -1;
  private yenileniyor = false;

  async ac(yon: Yon) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("medya yok");
    this.akis = await navigator.mediaDevices.getUserMedia({ video: goruntu(yon) });
    this.yon = yon;
  }

  async bagla(v: HTMLVideoElement) {
    this.video = v;
    v.srcObject = this.akis;
    v.muted = true;
    v.playsInline = true;
    // Oynatma sözü hiç dönmezse ders beklemesin; kare() görüntü gelene kadar zaten boş döner.
    await Promise.race([v.play().catch(() => {}), bekle(1500)]);
  }

  /** Saniyede bir bakılır: iOS arka plandan ya da görüşmeden dönünce görüntü durmuş olabilir (video duraklar, iz susar ya da
   *  biter). 3 saniye üst üste donuksa kamera yeniden açılır; yoksa hocaya hep aynı eski kare giderdi. */
  async denetle() {
    const v = this.video;
    if (!v || !this.akis || this.yenileniyor) return;
    if (v.paused) void v.play().catch(() => {});
    const canli = v.currentTime !== this.sonT && this.akis.getVideoTracks().some((t) => t.readyState === "live" && !t.muted);
    this.sonT = v.currentTime;
    this.donuk = canli ? 0 : this.donuk + 1;
    if (this.donuk < 3) return;
    this.donuk = 0;
    this.yenileniyor = true;
    const eski = this.akis;
    try {
      eski.getTracks().forEach((t) => t.stop());
      const yeni = await yenidenAc({ video: goruntu(this.yon) });
      // Beklerken ders kapandıysa ya da kamera çevrildiyse yeni akış kullanılmaz.
      if (this.akis !== eski) yeni.getTracks().forEach((t) => t.stop());
      else {
        this.akis = yeni;
        await this.bagla(v);
      }
    } catch {
    } finally {
      this.yenileniyor = false;
    }
  }

  /** Ön ↔ arka kamera. */
  async cevir(): Promise<boolean> {
    if (!this.akis) return false;
    const yeni: Yon = this.yon === "user" ? "environment" : "user";
    try {
      const vid = await navigator.mediaDevices.getUserMedia({ video: goruntu(yeni) });
      this.akis.getVideoTracks().forEach((t) => t.stop());
      this.akis = vid;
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
    // Hocaya kamera görüntüsü olduğu gibi gider; ön kameradaki ayna yalnız ekrandadır.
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

  /** Ortalama parlaklık (0-255). */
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
