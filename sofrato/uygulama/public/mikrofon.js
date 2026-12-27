// Mikrofon sesini 16 kHz, 16 bit mono PCM'e çevirip 100 ms'lik parçalar hâlinde gönderir.
class Mikrofon extends AudioWorkletProcessor {
  constructor() {
    super();
    this.adim = sampleRate / 16000;
    this.konum = 0;
    this.onceki = 0;
    this.tampon = new Int16Array(1600);
    this.i = 0;
    this.enerji = 0;
  }
  process(girdiler) {
    const kanal = girdiler[0] && girdiler[0][0];
    if (!kanal) return true;
    let k = this.konum;
    while (k < kanal.length) {
      const i0 = Math.floor(k);
      const f = k - i0;
      const a = i0 >= 0 ? kanal[i0] : this.onceki;
      const b = i0 + 1 < kanal.length ? kanal[i0 + 1] : a;
      let v = a + (b - a) * f;
      if (v > 1) v = 1;
      else if (v < -1) v = -1;
      this.enerji += v * v;
      this.tampon[this.i++] = v * 0x7fff;
      if (this.i === this.tampon.length) {
        const rms = Math.sqrt(this.enerji / this.i);
        this.port.postMessage({ pcm: this.tampon.buffer, rms }, [this.tampon.buffer]);
        this.tampon = new Int16Array(1600);
        this.i = 0;
        this.enerji = 0;
      }
      k += this.adim;
    }
    this.onceki = kanal[kanal.length - 1];
    this.konum = k - kanal.length;
    return true;
  }
}
registerProcessor("mikrofon", Mikrofon);
