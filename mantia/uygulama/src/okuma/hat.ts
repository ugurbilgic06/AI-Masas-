// Canlı okumanın sunucuyla hattı. Olağan yol tarayıcının WebSocket'idir.
//
// iOS 26'dan beri web görünümünde, uygulama arkadan dönünce yeni WebSocket "bağlanıyor"da kalabiliyor: istek telefondan
// hiç çıkmaz, sonraki denemeler de takılır (WebKit 308073; 22 Ara 2026'da iPadOS 26.5'te görüldü). O zaman aynı adres
// uygulamanın kendi ağ katmanından açılır (store-kit/ios/App/App/Kanal.swift). Hat bir kez takıldıysa uygulama kapanana
// kadar hep oradan gidilir.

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

/** Bu sürede açılmayan WebSocket takılmış sayılır (açılması olağan ağda 1 sn'yi bulmaz). */
export const ASKI_MS = 4500;
/** Tarayıcının hattı takıldı: sonraki bağlantılar doğrudan uygulamanın hattından. O da açılamazsa yine tarayıcı denenir. */
let takildi = false;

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
    if (e.an === "acildi") return void (this.readyState = 1);
    this.birak();
    this.onclose?.();
  }

  private birak() {
    if (this.readyState === 0) takildi = false;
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

/** Önce tarayıcının WebSocket'i; takılırsa aynı adres uygulamanın hattından. */
class YedekliHat implements Hat {
  onmessage: Hat["onmessage"] = null;
  onclose: Hat["onclose"] = null;
  private hat: Hat;
  private sayac: number;

  constructor(kanal: Kanal, adres: string) {
    this.hat = this.bagla(tarayicidan(adres));
    this.sayac = window.setTimeout(() => {
      if (this.hat.readyState !== 0) return;
      takildi = true;
      this.hat.onclose = this.hat.onmessage = null;
      this.hat.close();
      this.hat = this.bagla(new KanalHatti(kanal, adres));
    }, ASKI_MS);
  }

  private bagla(h: Hat): Hat {
    h.onmessage = (e) => this.onmessage?.(e);
    h.onclose = () => {
      clearTimeout(this.sayac);
      this.onclose?.();
    };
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
  if (!kanal) return tarayicidan(adres);
  return takildi ? new KanalHatti(kanal, adres) : new YedekliHat(kanal, adres);
}
