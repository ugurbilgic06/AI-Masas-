// Sürekli dinleme: akort göstergesi ve "notayı bul" alıştırması. Mikrofon açıkken her 16 ms'lik karede perde
// ölçülür; son karelerin ortancası gösterilir (tek tük yanlış kare ibreyi oynatmasın).

import { ortanca } from "../muzik/olaylar";
import { Cozumleyici, enstrumanAyari } from "../muzik/ozellik";
import { frekMidi } from "../muzik/nota";
import { sesMotoru } from "./ses";

export class Dinleme {
  /** Duyulan perde (MIDI, kesirli); ses yoksa null. */
  midi = $state<number | null>(null);
  /** Ses düzeyi (0-1, gösterge için). */
  duzey = $state(0);
  acik = $state(false);
  izinYok = $state(false);
  /** Aynı yarım ses çevresinde (±35 sent) kesintisiz duyulan süre (sn). */
  sabit = $state(0);

  private c: Cozumleyici | null = null;
  private son: number[] = [];
  private sessiz = 0;
  private gurultu = 0.002;
  private sabitNota: number | null = null;
  private sabitBas = 0;
  private readonly alt: number;
  private readonly ust: number;
  private readonly guvenEsik: number;

  constructor(alt: number, ust: number, guvenEsik = 0.75) {
    this.alt = alt;
    this.ust = ust;
    this.guvenEsik = guvenEsik;
  }

  async ac(): Promise<boolean> {
    if (this.acik) return true;
    const motor = sesMotoru();
    try {
      await motor.mikrofonAc();
    } catch {
      this.izinYok = true;
      return false;
    }
    this.izinYok = false;
    this.c = new Cozumleyici(enstrumanAyari(this.alt, this.ust));
    motor.cozumleyici = this.c;
    motor.onKare = () => this.kare();
    this.acik = true;
    return true;
  }

  private kare() {
    const c = this.c;
    if (!c) return;
    const { f0, guven, rms, t } = c.canli;
    this.duzey = Math.min(1, Math.sqrt(rms) * 4);
    // Gürültü tabanı yavaşça izlenir (sessizken düşer, sesli karelerde çok az yükselir).
    this.gurultu = rms < this.gurultu ? 0.9 * this.gurultu + 0.1 * rms : this.gurultu * 1.0015;
    const sesli = f0 > 0 && guven >= this.guvenEsik && rms > Math.max(0.0035, 2.5 * this.gurultu);
    if (sesli) {
      this.sessiz = 0;
      this.son.push(frekMidi(f0));
      if (this.son.length > 5) this.son.shift();
      const m = ortanca(this.son);
      this.midi = m;
      const yuvarlak = Math.round(m);
      if (this.sabitNota === yuvarlak && Math.abs(m - yuvarlak) <= 0.35) this.sabit = t - this.sabitBas;
      else {
        this.sabitNota = Math.abs(m - yuvarlak) <= 0.35 ? yuvarlak : null;
        this.sabitBas = t;
        this.sabit = 0;
      }
    } else if (++this.sessiz > 9) {
      // ~150 ms sessizlik: ibre bırakılır.
      this.son = [];
      this.midi = null;
      this.sabitNota = null;
      this.sabit = 0;
    }
  }

  kapat() {
    if (!this.acik) return;
    const motor = sesMotoru();
    if (motor.cozumleyici === this.c) motor.cozumleyici = null;
    motor.onKare = null;
    this.c = null;
    this.acik = false;
    this.midi = null;
    this.sabit = 0;
  }
}
