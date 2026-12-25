// Metronom: tıklar ses saatinde önceden planlanır (her 25 ms'de önümüzdeki 150 ms; ekran
// gizliyken tarayıcı zamanlayıcıyı saniyede bire düşürdüğü için 2,5 saniye), ekrandaki vuruş saatle eşlenir.

import { sesMotoru } from "./ses";
import { Uyanik } from "../cekirdek/platform";
import { ui } from "../cekirdek/uygulama.svelte";

export class Metronom {
  tempo = $state(80);
  olcu = $state(4);
  calisiyor = $state(false);
  /** Ekranda yanan vuruş (0'dan), durunca -1. */
  vurus = $state(-1);

  private z = 0;
  private sonraki = 0;
  private sayac = 0;
  private planlanan: { t: number; i: number }[] = [];
  private dokunuslar: number[] = [];
  private readonly uyanik = new Uyanik();

  baslat() {
    if (this.calisiyor) return;
    const motor = sesMotoru();
    this.sonraki = motor.simdi + 0.12;
    this.sayac = 0;
    this.planlanan = [];
    this.calisiyor = true;
    void this.uyanik.iste();
    this.z = window.setInterval(() => this.planla(), 25);
    this.planla();
    document.addEventListener("visibilitychange", this.gizlenince);
  }

  private readonly gizlenince = () => this.planla();

  private planla() {
    const motor = sesMotoru();
    const simdi = motor.simdi;
    const ses = ui.kayit.ayar.metronom ?? 0.8;
    // Kesintiden sonra ses saati baştan başlamış olabilir.
    if (this.sonraki > simdi + 5) this.sonraki = simdi + 0.12;
    // Arka planda zamanlayıcı durup ses saati yürüdüyse kaçan vuruşlar üst üste çalınmaz: atlanır, ölçü yerinde kalır.
    if (simdi - this.sonraki > 0.06) {
      const kacan = Math.ceil((simdi - this.sonraki) / (60 / this.tempo));
      this.sonraki += kacan * (60 / this.tempo);
      this.sayac += kacan;
      this.planlanan = [];
    }
    while (this.sonraki < simdi + (document.hidden ? 2.5 : 0.15)) {
      const i = this.sayac % Math.max(1, this.olcu);
      motor.tik(this.sonraki, i === 0 && this.olcu > 1, ses);
      this.planlanan.push({ t: this.sonraki, i });
      this.sonraki += 60 / this.tempo;
      this.sayac++;
    }
    while (this.planlanan.length && this.planlanan[0].t <= simdi) this.vurus = this.planlanan.shift()!.i;
  }

  durdur() {
    clearInterval(this.z);
    document.removeEventListener("visibilitychange", this.gizlenince);
    if (this.calisiyor) {
      sesMotoru().planliDurdur();
      this.uyanik.birak();
    }
    this.calisiyor = false;
    this.vurus = -1;
    this.planlanan = [];
  }

  degistir(tempo: number) {
    this.tempo = Math.max(30, Math.min(240, Math.round(tempo)));
  }

  /** Dokunarak tempo: son dört dokunuşun ortalama aralığı. */
  dokun() {
    const s = performance.now();
    if (this.dokunuslar.length && s - this.dokunuslar[this.dokunuslar.length - 1] > 2000) this.dokunuslar = [];
    this.dokunuslar.push(s);
    if (this.dokunuslar.length > 5) this.dokunuslar.shift();
    if (this.dokunuslar.length >= 2) {
      const n = this.dokunuslar.length - 1;
      const ara = (this.dokunuslar[n] - this.dokunuslar[0]) / n;
      this.degistir(60000 / ara);
    }
  }
}
