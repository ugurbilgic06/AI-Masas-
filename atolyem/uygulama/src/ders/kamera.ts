// Kamera ve mikrofon akışı, hocaya gidecek kareler ve masa kontrolü için ışık ölçümü.

export type Yon = "user" | "environment";

const IZ_G = 32;
const IZ_Y = 18;

const goruntu = (yon: Yon) => ({ facingMode: yon, width: { ideal: 1280 }, height: { ideal: 720 } });
const MIKROFON = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
const durdur = (izler?: MediaStreamTrack[]) => izler?.forEach((t) => t.stop());

/** Ders sürerken kamerayı ya da mikrofonu yeniden açar. Görüşme sürerken iOS isteği yanıtsız bırakabiliyor: 8 saniyede
 *  gelmezse vazgeçilir, geç gelen akış kapatılır. */
const yenidenAc = (k: MediaStreamConstraints) =>
  new Promise<MediaStream>((ver, red) => {
    let gec = false;
    const z = setTimeout(() => {
      gec = true;
      red(new Error("medya yanıt vermedi"));
    }, 8000);
    navigator.mediaDevices
      .getUserMedia(k)
      .then((a) => (gec ? durdur(a.getTracks()) : ver(a)), red)
      .finally(() => clearTimeout(z));
  });

export class Kamera {
  akis: MediaStream | null = null;
  yon: Yon = "user";
  private video: HTMLVideoElement | null = null;
  private tuval = document.createElement("canvas");
  private kucuk = document.createElement("canvas");
  private donuk = 0;
  private sinir = 3;
  private sonT = -1;
  private yenileniyor = false;

  async ac(yon: Yon) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("medya yok");
    this.akis = await navigator.mediaDevices.getUserMedia({ audio: MIKROFON, video: goruntu(yon) });
    this.yon = yon;
  }

  async bagla(v: HTMLVideoElement) {
    this.video = v;
    v.srcObject = this.akis;
    v.muted = true;
    v.playsInline = true;
    await v.play().catch(() => {});
  }

  /** Saniyede bir çağrılır. Arama ya da uygulama değişiminden sonra iOS görüntüyü durdurabiliyor (video duraklar, iz susar ya da
   *  biter): 3 saniye üst üste donuksa kamera yeniden açılır, açılmazsa giderek seyrek denenir. Yoksa hocaya hep aynı eski kare
   *  giderdi. */
  async denetle() {
    const v = this.video;
    if (!v || !this.akis || this.yenileniyor) return;
    if (v.paused) void v.play().catch(() => {});
    const izler = this.akis.getVideoTracks();
    const canli = v.currentTime !== this.sonT && izler.some((t) => t.readyState === "live" && !t.muted);
    this.sonT = v.currentTime;
    if (canli) {
      this.donuk = 0;
      this.sinir = 3;
      return;
    }
    if (++this.donuk < this.sinir) return;
    this.donuk = 0;
    this.sinir = Math.min(24, this.sinir * 2);
    this.yenileniyor = true;
    try {
      durdur(izler);
      const yeni = (await yenidenAc({ video: goruntu(this.yon) })).getVideoTracks();
      // Beklerken ders kapandıysa ya da kamera çevrildiyse yenisi kullanılmaz.
      if (this.akis?.getVideoTracks()[0] !== izler[0]) return durdur(yeni);
      this.akis = new MediaStream([...yeni, ...this.akis!.getAudioTracks()]);
      await this.bagla(v);
    } catch {
    } finally {
      this.yenileniyor = false;
    }
  }

  /** Biten ya da susan mikrofonun yerine yenisini açar; görüntü izi aynı kalır. Ders bu arada kapandıysa null. */
  async mikrofonYenile(): Promise<MediaStream | null> {
    durdur(this.akis?.getAudioTracks());
    const yeni = (await yenidenAc({ audio: MIKROFON })).getAudioTracks();
    if (!this.akis) {
      durdur(yeni);
      return null;
    }
    this.akis = new MediaStream([...this.akis.getVideoTracks(), ...yeni]);
    return this.akis;
  }

  /** Ön ↔ arka kamera. Ses izi aynı kalır. */
  async cevir(): Promise<boolean> {
    if (!this.akis) return false;
    const yeni: Yon = this.yon === "user" ? "environment" : "user";
    try {
      const vid = await navigator.mediaDevices.getUserMedia({ video: goruntu(yeni) });
      if (!this.akis) {
        durdur(vid.getTracks());
        return false;
      }
      durdur(this.akis.getVideoTracks());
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
      durdur(this.akis?.getTracks());
    } catch {}
    if (this.video) this.video.srcObject = null;
    this.akis = null;
  }
}
