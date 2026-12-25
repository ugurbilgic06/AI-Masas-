// Mikrofon sesini alçak geçirenden geçirip 16 kHz'e indirir; 256 örneklik (16 ms) Float32 parçalar hâlinde, ilk
// örneğin AudioContext saatiyle gönderir. Uygulama aynı sesten hem notaları ölçer hem (canlı derste) hocaya
// 100 ms'lik 16 bit parçalar çıkarır.
class Dinleyici extends AudioWorkletProcessor {
  constructor() {
    super();
    this.adim = sampleRate / 16000;
    this.konum = 0;
    this.onceki = 0;
    this.tampon = new Float32Array(256);
    this.i = 0;
    this.t0 = -1;
    this.sayac = 0; // gönderilen 16 kHz örnek
    // 7 kHz'te 2. derece alçak geçiren (16 kHz'e inerken katlanmayı azaltır).
    const w = (2 * Math.PI * Math.min(7000, sampleRate * 0.4)) / sampleRate;
    const al = Math.sin(w) / (2 * 0.7071);
    const c = Math.cos(w);
    const a0 = 1 + al;
    this.b0 = (1 - c) / 2 / a0;
    this.b1 = (1 - c) / a0;
    this.b2 = this.b0;
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - al) / a0;
    this.z1 = 0;
    this.z2 = 0;
  }
  process(girdiler) {
    const kanal = girdiler[0] && girdiler[0][0];
    if (!kanal) return true;
    if (this.t0 < 0) this.t0 = currentTime;
    const n = kanal.length;
    const s = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const x = kanal[j];
      const y = this.b0 * x + this.z1;
      this.z1 = this.b1 * x - this.a1 * y + this.z2;
      this.z2 = this.b2 * x - this.a2 * y;
      s[j] = y;
    }
    let k = this.konum;
    while (k < n) {
      const i0 = Math.floor(k);
      const f = k - i0;
      const a = i0 >= 0 ? s[i0] : this.onceki;
      const b = i0 + 1 < n ? s[i0 + 1] : a;
      this.tampon[this.i++] = a + (b - a) * f;
      if (this.i === this.tampon.length) {
        // İlk örneğin saati: işlem saati, 16 kHz sayacından (kayma birikmesin diye her seferinde yeniden).
        const t = currentTime + (k + 1 - this.tampon.length * this.adim) / sampleRate;
        this.port.postMessage({ d: this.tampon, t }, [this.tampon.buffer]);
        this.tampon = new Float32Array(256);
        this.i = 0;
        this.sayac += 256;
      }
      k += this.adim;
    }
    this.onceki = s[n - 1];
    this.konum = k - n;
    return true;
  }
}
registerProcessor("dinleyici", Dinleyici);
