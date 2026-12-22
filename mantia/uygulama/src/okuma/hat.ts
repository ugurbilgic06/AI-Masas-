// Canlı okumanın sunucuyla hattı. Olağan yol tarayıcının WebSocket'idir.
//
// iOS 26'dan beri uygulama arkadan dönünce yeni bağlantı "bağlanıyor"da kalabiliyor: istek telefondan hiç çıkmaz (WebKit
// 308073). Web görünümünde sonraki denemeler de takılır (22 Ara 2026, iPadOS 26.5); uygulamanın kendi ağ katmanında
// (store-kit/ios/App/App/Kanal.swift) ikinci bağlantı hemen açılır (aynı gün, iOS 26.5). iPhone'da sürede açılmayan
// bağlantı bırakılır, aynı adres uygulamanın hattından yeniden açılır. Uygulamanın hattı bir kez açıldıysa sonraki
// bağlantılar da oradan gider.

import { eklenti, PLATFORM } from "../cekirdek/ortam";

/** WebSocket'in okumada kullanılan yüzü. */
export interface Hat {
  readonly readyState: number;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  send(d: string): void;
  close(): void;
}

type Olay = { no: number; an: "acildi" | "ileti" | "kapandi"; d?: string };
type Kanal = {
  ac(o: { no: number; adres: string }): Promise<unknown>;
  gonder(o: { no: number; d: string }): unknown;
  kapat(o: { no: number }): unknown;
  addListener(ad: "hat", f: (e: Olay) => void): unknown;
};

/** Bu sürede açılmayan bağlantı takılmış sayılır (açılması olağan ağda 1 sn'yi bulmaz). */
export const ASKI_MS = 4500;
/** Art arda en çok bu kadar bağlantı; sonuncusu bırakılmaz, yavaş ağda açılması uzun sürebilir (motor 20 sn bekler). */
const EN_COK = 3;
/** Uygulamanın hattı açılabildi: sonraki bağlantılar ondan başlar. O açılamazsa yine tarayıcıdan başlanır. */
let uygulamadan = false;

const tarayicidan = (adres: string) => new WebSocket(adres) as unknown as Hat;

const acik = new Map<number, KanalHatti>();
let sonNo = 0;

class KanalHatti implements Hat {
  readyState = 0;
  onmessage: Hat["onmessage"] = null;
  onclose: Hat["onclose"] = null;
  private no = ++sonNo;

  constructor(
    private kanal: Kanal,
    adres: string,
  ) {
    if (this.no === 1) kanal.addListener("hat", (e) => acik.get(e.no)?.olay(e));
    acik.set(this.no, this);
    kanal.ac({ no: this.no, adres }).catch(() => this.olay({ no: this.no, an: "kapandi" }));
  }

  private olay(e: Olay) {
    if (e.an === "ileti") return this.onmessage?.({ data: e.d });
    if (e.an === "acildi") {
      this.readyState = 1;
      uygulamadan = true;
      return;
    }
    this.birak();
    this.onclose?.();
  }

  private birak() {
    if (this.readyState === 0) uygulamadan = false;
    this.readyState = 3;
    acik.delete(this.no);
  }

  send(d: string) {
    if (this.readyState === 1) this.kanal.gonder({ no: this.no, d });
  }

  close() {
    if (this.readyState === 3) return;
    this.birak();
    this.kanal.kapat({ no: this.no });
  }
}

/** iPhone'un hattı: takılan bağlantıyı bırakır, yenisini uygulamanın kendi ağ katmanından açar. */
class SabirsizHat implements Hat {
  onmessage: Hat["onmessage"] = null;
  onclose: Hat["onclose"] = null;
  private hat: Hat;
  private sayac = 0;
  private kacinci = 0;

  constructor(
    private kanal: Kanal,
    private adres: string,
  ) {
    this.hat = this.dene(!uygulamadan);
  }

  private dene(tarayici: boolean): Hat {
    const h = tarayici ? tarayicidan(this.adres) : new KanalHatti(this.kanal, this.adres);
    h.onmessage = (e) => this.onmessage?.(e);
    h.onclose = () => {
      clearTimeout(this.sayac);
      this.onclose?.();
    };
    if (++this.kacinci < EN_COK)
      this.sayac = window.setTimeout(() => {
        if (h.readyState !== 0) return;
        h.onclose = h.onmessage = null;
        h.close();
        this.hat = this.dene(false);
      }, ASKI_MS);
    return h;
  }

  get readyState() {
    return this.hat.readyState;
  }

  send(d: string) {
    this.hat.send(d);
  }

  close() {
    clearTimeout(this.sayac);
    this.hat.close();
  }
}

/** Canlı okumanın hattını açar. */
export function hatAc(adres: string): Hat {
  const kanal = PLATFORM === "ios" ? eklenti<Kanal>("Kanal") : undefined;
  return kanal ? new SabirsizHat(kanal, adres) : tarayicidan(adres);
}
