// Sürekli dinleme: akort göstergesi ve "notayı bul" alıştırması. Mikrofon açıkken her 16 ms'lik karede perde
// ölçülür; son karelerin ortancası gösterilir (tek tük yanlış kare ibreyi oynatmasın).

import { OktavKilidi } from "../muzik/akort";
import { ortanca } from "../muzik/olaylar";
import { Cozumleyici, EN_AZ, enstrumanAyari } from "../muzik/ozellik";
import { frekMidi } from "../muzik/nota";
import { sesMotoru } from "./ses";

export class Dinleme {
  /** Duyulan perde (MIDI, kesirli); ses yoksa null. */
  midi = $state<number | null>(null);
  /** Ses düzeyi (0-1, gösterge için). */
  duzey = $state(0);
  acik = $state(false);
  izinYok = $state(false);
  /** Perde yerinde dururken (±35 sent) kesintisiz duyulan süre (sn); nota adından bağımsız, akortsuz telde de işler. */
  sabit = $state(0);

  private c: Cozumleyici | null = null;
  private son: number[] = [];
  private sessiz = 0;
  private gurultu = 0.002;
  private sabitPerde: number | null = null;
  private sabitBas = 0;
  private readonly alt: number;
  private readonly ust: number;
  private readonly guvenEsik: number;
  private readonly kilit: OktavKilidi | null;

  /** oktavKilidi: çalınıp sönen telin oktavı ses bitene dek sabit kalır (akort aleti). */
  constructor(alt: number, ust: number, guvenEsik = 0.75, oktavKilidi = false) {
    this.alt = alt;
    this.ust = ust;
    this.guvenEsik = guvenEsik;
    this.kilit = oktavKilidi ? new OktavKilidi() : null;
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
    // iPhone'da hoca konuşurken mikrofona ara verilir: ibre son okuduğu sesi göstermesin.
    motor.onAra = () => this.sustur();
    this.acik = true;
    return true;
  }

  private sustur() {
    this.kilit?.sifirla();
    this.son = [];
    this.midi = null;
    this.sabitPerde = null;
    this.sabit = 0;
    this.duzey = 0;
  }

  private kare() {
    const c = this.c;
    if (!c) return;
    const { f0, guven, rms, t } = c.canli;
    this.duzey = Math.min(1, Math.sqrt(rms) * 4);
    // Gürültü tabanı yavaşça izlenir (sessizken düşer, sesli karelerde çok az yükselir).
    this.gurultu = rms < this.gurultu ? 0.9 * this.gurultu + 0.1 * rms : this.gurultu * 1.0015;
    const sesli = f0 > 0 && guven >= this.guvenEsik && rms > Math.max(EN_AZ.nota, 2.5 * this.gurultu);
    if (sesli) {
      this.sessiz = 0;
      const okunan = frekMidi(f0);
      this.son.push(this.kilit ? this.kilit.ekle(okunan, rms) : okunan);
      if (this.son.length > 5) this.son.shift();
      const m = ortanca(this.son);
      this.midi = m;
      if (this.sabitPerde != null && Math.abs(m - this.sabitPerde) <= 0.35) this.sabit = t - this.sabitBas;
      else {
        this.sabitPerde = m;
        this.sabitBas = t;
        this.sabit = 0;
      }
    } else if (++this.sessiz > 9) {
      // ~150 ms sessizlik: ibre bırakılır.
      this.kilit?.sifirla();
      this.son = [];
      this.midi = null;
      this.sabitPerde = null;
      this.sabit = 0;
    }
  }

  kapat() {
    if (!this.acik) return;
    const motor = sesMotoru();
    if (motor.cozumleyici === this.c) motor.cozumleyici = null;
    motor.onKare = null;
    motor.onAra = null;
    this.c = null;
    this.acik = false;
    this.midi = null;
    this.sabit = 0;
  }
}
