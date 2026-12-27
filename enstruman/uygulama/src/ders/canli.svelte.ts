// Canlı hoca: derse eşlik eden sesli yapay zekâ hoca.
//
//   hazirlik ──baslat──▶ baglaniyor ──hoca.hazir──▶ canli ──sessizlik / arka plan──▶ bekliyor
//                            ▲  │ kopukluk (3-6 deneme)      │ konuşunca / Devam / dönüşte
//                            └──┴────────────────────────────┘
//   her hâlden ──bitir──▶ bitti
//
// Notaları hoca duymaz: telefon dinler ve ölçer (Alistirma), hocaya yalnız "(Telefon raporu) ..." metni gider.
// Öğrenci çalarken (sayım ve çalış), örnek ve birlikte çalma sürerken ve hoca konuşurken (kulaklıksız) mikrofon
// hocaya gitmez. Hoca araçlarla uygulamayı sürer: ornek (göster: ekranda göster ve çal), birlikte (rehber sesle
// birlikte çal), dinle (sen çal: telefon ölçer), metronom, yaz, yakin (yakın fotoğraf), adim, ders_bitti, hatirla.
// ornek ve birlikte bitince (ya da çalınamazsa) uygulama "arac_bitti" yollar; hoca o zamana kadar susar.
// Hoca desen ya da notalar verirse ekranda yeni (dersin listesinde olmayan) bir alıştırma açılır. Kaldığı yerden devam: sunucunun yolladığı iz satırları dersin ilerlemesinde saklanır,
// yeniden bağlanırken özet olarak gider. Hocanın notları (hafıza) yalnız telefonda durur.
//
// Başlarken yalnız mikrofon izni istenir: hoca bir an önce konuşsun. Kamerayı öğrenci derste "Kamerayı aç" ile açar (hoca da
// önerir); bir kez açtıysa sonraki dersler kamerayla başlar.

import { PLATFORM, SURUM, WS } from "../cekirdek/ortam";
import { b64, bekle } from "../cekirdek/yardimci";
import { titres, Uyanik } from "../cekirdek/platform";
import type { Ilerleme } from "../cekirdek/depo";
import { dil, t } from "../dil/dil";
import { izEkle, izGecerli, izOzeti } from "../icerik/hafiza";
import { hareketVar } from "./hareket";
import { hatAc, type Hat } from "./hat";
import { Kamera } from "./kamera";
import { sesMotoru } from "./ses";

export type CanliHal = "hazirlik" | "baglaniyor" | "canli" | "bekliyor" | "bitti";
export type CanliAlt = "dinliyor" | "dusunuyor" | "konusuyor" | "caliyor" | "gosteriyor" | "birlikte";

/** Hocanın araçla verdiği alıştırma: vurmalı desen ya da ezgi (notalar). */
export type HocaAlistirmasi = { desen?: string; bolum?: number; olcu?: string; notalar?: string; sureler?: string; baslik?: string };
/** Örnek ve birlikte çalmanın sonucu: çalınan süre ve ne çalındığı, ya da neden çalınamadığı. */
export type AracSonucu = { sure: number; ozet: string } | { hata: string } | { durduruldu: true };

export type CanliBaglam = {
  cihaz: string;
  enstruman: string;
  ders: string;
  seviye: string;
  el: "sag" | "sol";
  kulaklik: boolean;
  /** Ekrandaki nota adları (solfej ya da harf): hoca da aynı adları söyler. */
  adlandirma?: "solfej" | "harf";
  kamera: "user" | "environment";
  /** Kamera ders başlarken açılsın: öğrenci onu daha önceki bir derste açmıştı. */
  kameraAcik: boolean;
  /** Öğrenci kamerayı açtı (ya da artık açılamıyor): sonraki derste nasıl başlanacağı buna göre. */
  kameraSecildi(acik: boolean): void;
  /** Mikrofon izni verildi ya da reddedildi. */
  mikrofonIzni(verildi: boolean): void;
  ilerleme: Ilerleme;
  /** Şu anki alıştırma. */
  adim(): number;
  kaydet(): void;
  /** Hoca sıradaki alıştırmaya geçti (öncekini tamamladı). */
  adimaGec(n: number): void;
  dersBitti(): void;
  /** Hoca dinle dedi: çalış başlar; telefon raporu döner (iptalde null). ek: yeni alıştırma. */
  dinle?(tempo: number | null, tekrar: number, ek: HocaAlistirmasi | null): Promise<string | null>;
  /** Göster: alıştırmayı ekranda gösterip çalar; örnek bitince sonuç. */
  ornek(tempo: number | null, tekrar: number | null, ek: HocaAlistirmasi | null): Promise<AracSonucu>;
  /** Birlikte çal: sayım, rehber ses ve imleç; telefon ölçmez. */
  birlikte(tempo: number | null, tekrar: number | null, ek: HocaAlistirmasi | null): Promise<AracSonucu>;
  /** Vuruş göster: resimli rehberde vuruşun yeri ve eli yanar, ses birkaç kez çalar (yalnız vurmalıda). */
  vurusGoster?(vurus: string, tekrar: number | null): Promise<AracSonucu>;
  /** Telli çalgı: ekranda sapın resmi var, hoca yeri anlatırken ona baktırır. */
  sapVar?: boolean;
  metronom(acik: boolean, tempo: number | null): void;
  /** Öğrenci çalıyor mu (sayım dahil): mikrofon hocaya gitmez. */
  caliyorMu(): boolean;
  /** Öğrenci duraklattı: süren çalış ve metronom durur, bekleyen ölçüm iptal olur. */
  durakla?(): void;
  hafizaAcik(): boolean;
  hafiza(): string;
  hatirla(not: string): boolean;
  bitti(neden: string | null, kod: string): void;
};

type Olay = {
  type: string;
  delta?: string;
  d?: string;
  kare_ms?: number;
  kare_esik?: number;
  kare_max_ms?: number;
  kalan_sn?: number;
  kota?: boolean;
  kod?: string;
  neden?: string | null;
  satin_alinca?: boolean;
  ad?: string;
  n?: number;
  metin?: string;
  tempo?: number | null;
  tekrar?: number;
  acik?: boolean;
  satir?: string;
  not?: string;
  adim?: number;
  ek?: HocaAlistirmasi | null;
  cagri?: string;
  vurus?: string;
};

const SESSIZ_BEKLE_MS = 180_000;
/** Telefonun sesi bu kadar kesik kalırsa (görüşme sürüyordur) sessizlik molası hemen başlar: süre boşa işlemesin. */
const KESIK_BEKLE_MS = 20_000;
const ARKA_PLAN_MS = 45_000;
/** Bu kadar süren mola dersi kapatır: öğrenci kalkıp gittiyse ekran, kamera ve mikrofon saatlerce açık kalmasın. */
const MOLA_SON_MS = 600_000;
const IZ_YAZ_MS = 8000;
/** Bağlantı bu aralıkla yoklanır; karşıdan KOPUK_MS boyunca hiçbir şey gelmezse ölmüş sayılır (tünel, ağ değişimi). */
const YOKLA_MS = 8000;
const KOPUK_MS = 20_000;
/** Hoca hiç bağlanamadıysa çağrı en geç bu kadar sürer: sonra neden ve "Tekrar dene" görünür. */
const ILK_BAGLANTI_MS = 30_000;
/** Kopan bağlantı bu aralıklarla (sn) yeniden denenir. Hiç başlamamış derste yalnız ilk üçü: hata çabuk görünsün. */
const TEKRAR_SN = [1.2, 2.4, 3.6, 6, 10, 15];
const ALTYAZI_UZUNLUK = 170;

/** Uzun metnin sonunu cümle ya da kelime başından keser. */
export function altyaziKirp(metin: string, n = ALTYAZI_UZUNLUK): string {
  const s = metin.replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const son = s.slice(-n);
  const cumle = son.search(/[.!?]\s+\S/);
  if (cumle >= 0 && cumle < n * 0.6) return son.slice(cumle + 1).trim();
  const bosluk = son.indexOf(" ");
  return "…" + (bosluk >= 0 ? son.slice(bosluk + 1) : son);
}

/** Model bir aracı işlev çağrısı yerine yazıyla "çağırınca" ayraçlı parça ({vurus:D}) söze karışıyor: ekrana yazılmaz. */
export function sozTemizle(metin: string): string {
  return metin.replace(/\{[^{}]*\}/g, " ").replace(/\{[^{}]*$/, "").replace(/ {2,}/g, " ");
}

export class CanliHoca {
  readonly kamera = new Kamera();
  private readonly b: CanliBaglam;

  /** "Hocayı bildir" için ders, adım ve hocanın son sözleri (iz satırları ve ekrandaki altyazı ya da not). */
  bildirimBilgisi(): { ders: string; adim: number; sozler: string[] } {
    const sozler = [...(this.b.ilerleme.iz ?? [])];
    for (const s of [this.altyazi, this.not]) if (s && !sozler.includes(s)) sozler.push(s);
    return { ders: this.b.ders, adim: this.b.adim(), sozler };
  }

  hal = $state<CanliHal>("hazirlik");
  /** Hoca çağrıldı, telefon mikrofon izni için öğrencinin yanıtını bekliyor olabilir. */
  cagriliyor = $state(false);
  alt = $state<CanliAlt>("dinliyor");
  altyazi = $state("");
  not = $state<string | null>(null);
  uyari = $state<string | null>(null);
  kalan = $state(0);
  mikrofonAcik = $state(true);
  kameraAcik = $state(false);
  kameraAciliyor = $state(false);
  ayna = $state(true);
  yakinSayim = $state(0);
  flas = $state(false);
  hatirlandi = $state<string | null>(null);
  /** Bu derste yakın zamanda konuşuldu: hoca kaldığı yerden sürdürür. */
  kaldigiYer = $state(false);
  /** Hocanın örneği ya da birlikte çalma sürüyor: mikrofon hocaya gitmez. */
  private gosterim: "gosteriyor" | "birlikte" | null = null;
  /** Bekleme nedeni: sessizlik, uygulama arka planda ya da öğrenci "Duraklat"a bastı (konuşunca kendiliğinden dönmez). */
  mola = $state<"sessiz" | "arka_plan" | "elle" | null>(null);
  /** Hoca "dinle" dedi, sayım hocanın susmasını bekliyor: bu arada mikrofon sesi gitmez. */
  private dinlemeBekliyor = false;

  private ws: Hat | null = null;
  private hazir = false;
  private deneme = 0;
  /** Bu derste hoca en az bir kez hazır oldu. */
  basladi = false;
  /** Hocanın çağrıldığı an. */
  private cagriT = 0;
  /** Ücretsiz dersler bugünlük dolu, dakikası olan girebiliyor (sunucu ret yanıtında söyler; eski sunucuda boş). */
  satinAlinca: boolean | undefined;
  private sonGelen = 0;
  private yoklamaT = 0;
  /** Kesinti sırasında biten çalışın raporu: hoca yeniden hazır olunca gider. */
  private bekleyenRapor = "";
  /** Sunucu yoklamayı yanıtlıyor (0.3.7 ve sonrası). */
  private yanitliyor = false;
  private kareMs = 4000;
  private kareEsik = 0;
  private kareMaxMs = 8000;
  /** Bu bağlantıda sunucu kameranın açık olduğunu biliyor. */
  private kameraBildi = false;
  private sonIz: Uint8Array | null = null;
  private sonKareT = 0;
  private kalanBaz = 0;
  private kalanT = Date.now();
  private sonKonusma = Date.now();
  private taban = 0.01;
  private yanitVar = false;
  private susturuldu = false;
  /** Örnek, birlikte çalma ya da vuruş gösterimi hoparlörden çalıyor (hoca susunca başlar, bitince kapanır). */
  private gosterimCaliyor = false;
  /** Bu yanıt öğrenci çalarken ya da gösterim çalarken geldi: sesi ve altyazısı verilmez. */
  private calimdaSustu = false;
  /** Öğrenci rehberde bir vuruşa dokundu: o ses bitene dek mikrofon hocaya gitmez (hoca onu öğrencinin vuruşu sanmasın). */
  private yerelSesBitis = 0;
  private yeniYanit = true;
  private tamAltyazi = "";
  private dondu: number | null = null;
  private araT = 0;
  /** Saniye sayacının son işlediği an. Telefon arka plandaki uygulamayı uyutunca sayaçlar durur: çıkışın gerçek anı budur. */
  private saniyeT = 0;
  private cikisT = 0;
  private devamSes = 0;
  private bitirildi = false;
  private araliklar: number[] = [];
  private kareZ = 0;
  private notZ = 0;
  private uyariZ = 0;
  private altyaziZ = 0;
  private kuyrukZ = 0;
  private gizliZ = 0;
  private izYazZ = 0;
  private izYazT = 0;
  private hatirlaZ = 0;
  private readonly uyanik = new Uyanik();

  constructor(b: CanliBaglam, kalanSn: number) {
    this.b = b;
    this.kalan = this.kalanBaz = kalanSn;
    const il = b.ilerleme;
    const simdi = Date.now();
    if (izGecerli(il, simdi)) {
      this.kaldigiYer = true;
      this.dondu = Math.max(0, Math.round((simdi - il.izT!) / 60000));
    } else if (il.iz || il.izT) {
      delete il.iz;
      delete il.izT;
    }
  }

  get kulaklik() {
    return this.b.kulaklik;
  }

  /** Bir dokunuşun ardından çağrılır (iOS'ta ses ancak böyle açılır). Mikrofon açılır, hoca bağlanır. */
  async baslat(video: HTMLVideoElement | null) {
    if (this.cagriliyor || this.hal !== "hazirlik") return;
    this.cagriliyor = true;
    const motor = sesMotoru();
    try {
      await motor.mikrofonAc();
    } catch (h) {
      if (!this.bitirildi && h instanceof DOMException && h.name === "NotAllowedError") this.b.mikrofonIzni(false);
      this.bitir(t("Mikrofon izni olmadan canlı hoca başlamaz. Telefonun ayarlarından izin verip tekrar dene."), "izin");
      return;
    }
    // İzin beklenirken dersten çıkıldı.
    if (this.bitirildi) return;
    this.b.mikrofonIzni(true);
    motor.onParca = (pcm, rms) => this.mikrofonParcasi(pcm, rms);
    motor.onCalma = (c) => this.calma(c);
    if (this.b.kameraAcik) await this.kamerayiAc(video);
    if (this.bitirildi) return;
    void this.uyanik.iste();
    this.saniyeT = this.cagriT = Date.now();
    this.araliklar.push(window.setInterval(() => this.saniye(), 1000));
    this.deneme = 0;
    this.baglan(this.kaldigiYer);
  }

  /** Kamerayı açar; ders sürüyorsa hoca haber alır ve kareler hemen gitmeye başlar. Açılamazsa da ders sürer: hoca yalnız konuşur
   *  ve telefon raporlarını değerlendirir. */
  async kamerayiAc(video: HTMLVideoElement | null) {
    if (!video || this.kameraAcik || this.kameraAciliyor || this.bitirildi) return;
    this.kameraAciliyor = true;
    try {
      await this.kamera.ac(this.b.kamera);
      // İzin beklenirken ders bitti.
      if (this.bitirildi) return this.kamera.kapat();
      this.kameraAcik = true;
      this.ayna = this.kamera.yon === "user";
      await this.kamera.bagla(video);
      if (this.bitirildi) return this.kamera.kapat();
      this.b.kameraSecildi(true);
      this.sonIz = null;
      if (this.hazir) this.kameraHaberi();
    } catch {
      this.kameraAcik = false;
      this.b.kameraSecildi(false);
      this.uyar(t("Kamera açılamadı. Hoca seni göremeyecek ama dinleyip yönlendirebilir."));
    } finally {
      this.kameraAciliyor = false;
    }
  }

  /** Kamera ders sürerken açıldı: önce kare, sonra haber gider ki hoca haberi alınca öğrenciyi görüyor olsun. */
  private kameraHaberi() {
    this.kareDongusu();
    this.gonder({ type: "kamera", acik: true });
    this.kameraBildi = true;
  }

  private baglan(devam: boolean) {
    if (this.bitirildi) return;
    // Bağlantı hocanın sözü sürerken koptuysa yeni bağlantıda da ilk sözü hoca alır.
    if (devam && this.yanitVar) this.dondu ??= 0;
    this.yanitVar = this.susturuldu = false;
    this.hal = "baglaniyor";
    this.hazir = false;
    this.kapatKanal(false);
    const q = new URLSearchParams({
      cihaz: this.b.cihaz,
      enstruman: this.b.enstruman,
      ders: this.b.ders,
      adim: String(this.b.adim()),
      devam: devam ? "1" : "0",
      platform: PLATFORM,
      surum: SURUM,
      dil: dil(),
      seviye: this.b.seviye,
      el: this.b.el,
    });
    if (this.b.kulaklik) q.set("kulaklik", "1");
    if (this.b.adlandirma) q.set("adl", this.b.adlandirma);
    if (devam) {
      const ozet = izOzeti(this.b.ilerleme.iz);
      if (ozet) q.set("ozet", ozet);
      if (this.dondu != null) q.set("dondu", String(this.dondu));
    }
    if (this.b.hafizaAcik()) {
      const h = this.b.hafiza();
      if (h) q.set("hafiza", h);
      q.set("hatirla", "1");
    }
    // Örnek ve birlikte çalma bitince "arac_bitti" yollanır: hoca o zamana kadar bekler.
    q.set("gosterim", "1");
    // Resimli vuruş rehberi var: hoca vuruşu resimle gösterebilir (vurus_goster aracı).
    if (this.b.vurusGoster) q.set("rehber", "1");
    if (this.b.sapVar) q.set("sap", "1");
    // Kamera kapalı: hoca öğrenciyi görüyormuş gibi konuşmasın. kamera_ac: öğrenci derste açabilir, hoca önerebilir.
    this.kameraBildi = this.kameraAcik;
    if (!this.kameraAcik) {
      q.set("kamera", "0");
      q.set("kamera_ac", "1");
    }
    const ws = hatAc(`${WS}/api/canli?${q}`);
    this.ws = ws;
    this.sonGelen = this.yoklamaT = Date.now();
    this.yanitliyor = false;
    ws.onmessage = (e) => {
      if (this.ws === ws) this.mesaj(e.data);
    };
    ws.onclose = () => {
      if (this.ws !== ws || this.bitirildi) return;
      this.ws = null;
      this.hazir = false;
      this.kopukluk();
    };
  }

  private kapatKanal(bitir: boolean) {
    const ws = this.ws;
    this.ws = null;
    if (!ws) return;
    try {
      if (bitir && ws.readyState === 1) ws.send(JSON.stringify({ type: "bitir" }));
      ws.close();
    } catch {}
  }

  private gonder(x: unknown) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(x));
  }

  private mesaj(veri: unknown) {
    this.sonGelen = Date.now();
    if (typeof veri !== "string") return;
    let x: Olay;
    try {
      x = JSON.parse(veri);
    } catch {
      return;
    }
    switch (x.type) {
      case "response.output_audio.delta":
        // Öğrenci çalarken ya da örnek çalarken hocanın sesi hoparlörden verilmez: mikrofona girip ölçümü bozar
        // (telefon hocanın sesini öğrencinin vuruşu sanar). O yanıtın kalanı da susar, yarım cümle kalmasın.
        if (this.calimda()) {
          if (this.yanitVar) this.calimdaSustu = this.susturuldu = true;
          break;
        }
        if (!this.susturuldu && x.delta) {
          this.hoparloreAl();
          sesMotoru().cal(x.delta);
        }
        break;
      case "hoca.nabiz":
        this.yanitliyor = true;
        break;
      case "hoca.hazir": {
        const ilk = !this.basladi;
        this.hazir = this.basladi = true;
        this.deneme = 0;
        this.kareMs = x.kare_ms || 4000;
        this.kareEsik = typeof x.kare_esik === "number" && x.kare_esik > 0 ? x.kare_esik : 0;
        this.kareMaxMs = Math.max(this.kareMs, x.kare_max_ms || 8000);
        this.sonIz = null;
        if (typeof x.kalan_sn === "number") this.kalan = this.kalanBaz = x.kalan_sn;
        this.kalanT = Date.now();
        this.sonKonusma = Date.now();
        this.hal = "canli";
        this.alt = this.bosAlt();
        // İlk selamı sunucu ister. Yanıt başlamadan öğrenciyi konuşmaya çağırma.
        if (ilk && this.alt === "dinliyor") this.alt = "dusunuyor";
        this.dondu = null;
        this.mola = null;
        // Kamera bağlantı kurulurken açıldıysa sunucu onu kapalı biliyor.
        if (this.kameraAcik && !this.kameraBildi) this.kameraHaberi();
        else this.kareDongusu();
        if (this.bekleyenRapor) this.gonder({ type: "rapor", metin: this.bekleyenRapor });
        this.bekleyenRapor = "";
        if (document.hidden) this.arkaPlanMolasi();
        break;
      }
      case "response.created":
        this.yanitVar = true;
        this.calimdaSustu = this.calimda();
        this.susturuldu = this.calimdaSustu;
        this.yeniYanit = true;
        if (!sesMotoru().caliyor && !this.b.caliyorMu() && !this.gosterim) this.alt = "dusunuyor";
        break;
      case "response.done":
        this.yanitVar = false;
        this.susturuldu = false;
        if (!sesMotoru().caliyor) this.konusmaBitti(300);
        this.altyaziSil(9000);
        break;
      case "speech_started":
        if (sesMotoru().caliyor && this.kulaklik) this.sesiKes();
        break;
      case "hoca.altyazi":
        if (!this.calimdaSustu) this.altyaziEkle(x.d || "");
        break;
      case "hoca.arac":
        this.arac(x);
        break;
      case "hoca.iz":
        if (x.satir) this.izYaz(x.satir);
        break;
      case "hoca.uyari":
        if (x.kota) this.uyar(t("Canlı hoca sürenin son 30 saniyesi."));
        break;
      case "hoca.hata":
        if (!x.tekrar) this.uyar(t("Hoca bir an takıldı. Bir şey söyle ya da tekrar çal."));
        break;
      case "hoca.durdu":
        this.durdu(x);
        break;
    }
  }

  private calma(caliyor: boolean) {
    clearTimeout(this.kuyrukZ);
    if (caliyor) {
      this.alt = "konusuyor";
      return;
    }
    this.konusmaBitti(this.yanitVar ? 2500 : 350);
  }

  private konusmaBitti(ms: number) {
    clearTimeout(this.kuyrukZ);
    this.kuyrukZ = window.setTimeout(() => {
      if (sesMotoru().caliyor) return;
      if (!this.bitirildi && !this.gosterim) sesMotoru().mikrofonDon();
      this.sonKonusma = Date.now();
      if (this.hal === "canli") this.alt = this.bosAlt();
    }, ms);
  }

  /** iPhone'da kulaklık yokken hoparlörden ses çalacaksa mikrofona ara verilir (ses.ts mikrofonAra). */
  private hoparloreAl() {
    if (PLATFORM === "ios" && !this.kulaklik) sesMotoru().mikrofonAra();
  }

  /** Örnek bitti: hoca konuşmuyorsa mikrofon geri açılır (konuşuyorsa sözü bitince açılır). */
  private dinlemeyeDon() {
    if (!this.bitirildi && !sesMotoru().caliyor) sesMotoru().mikrofonDon();
  }

  /** Hocanın sesi bitene (yanıt tamam, çalma kuyruğu boş, 350 ms sessizlik) ya da en çok 15 sn bekler. */
  private async hocaSussun(enCok = 15000) {
    const motor = sesMotoru();
    const son = Date.now() + enCok;
    let sessiz = 0;
    while (Date.now() < son && this.hal !== "bitti") {
      if (motor.caliyor || this.yanitVar) sessiz = 0;
      else if (!sessiz) sessiz = Date.now();
      else if (Date.now() - sessiz >= 350) return;
      await new Promise((c) => setTimeout(c, 60));
    }
  }

  /** Uygulama hoparlörden kısa bir ses çaldı (rehberde dokunulan vuruş): bu süre boyunca mikrofon hocaya gitmez. */
  yerelSes(ms: number) {
    this.yerelSesBitis = Math.max(this.yerelSesBitis, Date.now() + ms);
  }

  /** Öğrencinin ölçülen çalışı ya da hoparlörden çalan bir gösterim sürüyor. */
  private calimda(): boolean {
    return this.b.caliyorMu() || this.gosterimCaliyor;
  }

  /** Hocanın sözünü keser. */
  sesiKes() {
    sesMotoru().kes();
    this.susturuldu = this.yanitVar;
    if (this.hal === "canli") this.alt = this.bosAlt();
  }

  private mikrofonParcasi(pcm: ArrayBuffer, rms: number) {
    const konusma = rms > Math.max(0.018, this.taban * 3);
    if (konusma) this.sonKonusma = Date.now();
    else this.taban = this.taban * 0.97 + rms * 0.03;
    if (this.b.caliyorMu() || this.dinlemeBekliyor || this.gosterim || Date.now() < this.yerelSesBitis) {
      // Çalarken (ve hoca "dinle" deyip sayım beklenirken, örnek ve birlikte çalma sürerken) ses hocaya gitmez:
      // notaları telefon ölçer, örneğin sesi de hocaya geri gitmesin.
      // Çalış sürdükçe sessizlik molası işlemez.
      this.sonKonusma = Date.now();
      return;
    }
    if (this.hal === "bekliyor") {
      if (document.hidden || this.mola === "arka_plan" || this.mola === "elle") return;
      const net = rms > Math.max(0.03, this.taban * 4);
      this.devamSes = net && this.mikrofonAcik ? this.devamSes + 100 : 0;
      if (this.devamSes >= 400) this.devamEt();
      return;
    }
    if (!this.hazir || !this.mikrofonAcik || document.hidden) return;
    if ((this.alt === "konusuyor" || sesMotoru().caliyor) && !this.kulaklik) return;
    this.gonder({ type: "ses", d: b64(pcm) });
  }

  private kareDongusu() {
    clearTimeout(this.kareZ);
    const tur = () => {
      if (this.bitirildi || this.hal !== "canli") return;
      if (this.hazir && this.kameraAcik && !document.hidden && !this.yakinSayim) {
        const simdi = Date.now();
        const iz = this.kareEsik > 0 ? this.kamera.iz() : null;
        if (hareketVar(this.sonIz, iz, this.kareEsik) || simdi - this.sonKareT >= this.kareMaxMs) {
          const k = this.kamera.kare(640, 0.6);
          if (k) {
            this.gonder({ type: "kare", d: k });
            this.sonIz = iz;
            this.sonKareT = simdi;
          }
        }
      }
      this.kareZ = window.setTimeout(tur, this.kareMs);
    };
    tur();
  }

  /** Hocaya elin ve enstrümanın net fotoğrafı: 3 sn geri sayım, çekim. */
  async yakindanBak() {
    if (this.yakinSayim || !this.hazir || this.hal !== "canli" || !this.kameraAcik) return;
    for (let i = 3; i > 0; i--) {
      this.yakinSayim = i;
      await bekle(800);
      if (this.bitirildi) return;
    }
    const foto = this.kamera.kare(1280, 0.85);
    this.yakinSayim = 0;
    this.flas = true;
    titres("hafif");
    window.setTimeout(() => (this.flas = false), 350);
    if (foto) {
      this.gonder({ type: "yakin", d: foto });
      this.sonIz = this.kareEsik > 0 ? this.kamera.iz() : null;
      this.sonKareT = Date.now();
    }
  }

  /** Öğrenci "Duruşuma bak" dedi. */
  kontrolIste() {
    if (!this.hazir) return;
    this.gonder({ type: "kontrol" });
    titres("hafif");
  }

  /** Öğrenci örneği ya da birlikte çalmayı kendisi başlattı ya da bitirdi: hoca sussun, mikrofon modele gitmesin, sonra haber alsın. */
  ogrenciGosterimi(ad: "ornek" | "birlikte", basladi: boolean, ozet = "") {
    if (basladi) {
      if (this.hazir) this.sesiKes();
      this.gosterim = ad === "birlikte" ? "birlikte" : "gosteriyor";
      this.gosterimCaliyor = true;
      this.hoparloreAl();
      if (this.hal === "canli") this.alt = this.gosterim;
    } else {
      if (!this.gosterim) return;
      this.gosterim = null;
      this.gosterimCaliyor = false;
      this.dinlemeyeDon();
      this.sonKonusma = Date.now();
      if (this.hal === "canli") this.alt = this.bosAlt();
    }
    if (this.hazir) this.gonder({ type: "ogrenci_gosterim", ad, basladi, ozet: ozet.slice(0, 300) });
  }

  /** Öğrenci "Çal"a kendisi bastı: hoca sussun, rapor gelince değerlendirsin. */
  calmayaBasladi() {
    if (!this.hazir) return;
    this.sesiKes();
    this.alt = "caliyor";
    this.gonder({ type: "dinleme_basladi" });
  }

  /** Telefonun ölçümü hocaya. */
  raporGonder(metin: string) {
    if (this.hal === "canli") this.alt = "dinliyor";
    if (this.hal === "baglaniyor" && this.basladi) this.bekleyenRapor = metin;
    else this.gonder({ type: "rapor", metin });
  }

  /** Öğrenci alıştırmayı kendisi değiştirdi. */
  adimDegisti(n: number) {
    this.gonder({ type: "adim", n });
  }

  /** Hoca konuşmuyorken durum: örnek/birlikte, çalış ya da dinleme. */
  private bosAlt(): CanliAlt {
    return this.gosterim ?? (this.b.caliyorMu() || this.dinlemeBekliyor ? "caliyor" : "dinliyor");
  }

  /** Göster, birlikte çal ya da vuruş göster: hoca susunca başlar, bitince sonucu sunucuya yollar (hoca o zamana kadar bekler). */
  private async gosterimYap(x: Olay) {
    const birlikte = x.ad === "birlikte";
    const vurus = x.ad === "vurus";
    this.gosterim = birlikte ? "birlikte" : "gosteriyor";
    if (this.alt !== "konusuyor") this.alt = this.gosterim;
    let r: AracSonucu;
    try {
      await this.hocaSussun();
      if (this.hal === "bitti" || this.hal === "bekliyor") r = { durduruldu: true };
      else {
        if (this.hal === "canli") this.alt = birlikte ? "birlikte" : "gosteriyor";
        this.gosterimCaliyor = true;
        this.hoparloreAl();
        if (vurus) r = this.b.vurusGoster ? await this.b.vurusGoster(String(x.vurus ?? ""), x.tekrar ?? null) : { hata: "Bu sürümde resimli vuruş rehberi yok; vuruşu ornek_cal ile göster." };
        else r = birlikte ? await this.b.birlikte(x.tempo ?? null, x.tekrar ?? null, x.ek ?? null) : await this.b.ornek(x.tempo ?? null, x.tekrar ?? null, x.ek ?? null);
      }
    } catch (e) {
      console.error(e);
      r = { hata: "Uygulama bu örneği çalamadı." };
    }
    this.gosterimCaliyor = false;
    this.gosterim = null;
    this.dinlemeyeDon();
    // Çalarken öğrenci konuşmadı sayılır: sessizlik molası hemen işlemesin.
    this.sonKonusma = Date.now();
    if (this.hal === "canli") this.alt = this.bosAlt();
    if (this.hal === "bitti") return;
    this.gonder({ type: "arac_bitti", ad: x.ad, cagri: x.cagri, ...r });
  }

  private arac(x: Olay) {
    switch (x.ad) {
      case "adim":
        if (typeof x.n === "number") {
          this.b.adimaGec(x.n);
          titres("orta");
        }
        break;
      case "ders_bitti":
        titres("basari");
        this.b.dersBitti();
        break;
      case "dinle":
        if (!this.b.dinle) break; // Puansız derste dinleme ve rapor yok.
        this.dinlemeBekliyor = true;
        // Hoca konuşurken durum "Hoca konuşuyor" kalır; sesi bitince konusmaBitti "Telefon dinliyor"a geçirir.
        if (this.alt !== "konusuyor" && !sesMotoru().caliyor) this.alt = "caliyor";
        // Sayım hoca susunca başlar: tıklar hocanın sesine karışmasın, hoparlörden gelen ses ölçüme girmesin.
        void this.hocaSussun()
          .then(() => {
            // Bu arada ders bittiyse ya da öğrenci duraklattıysa çalış başlamaz.
            if (this.hal === "bitti" || this.hal === "bekliyor") return null;
            const p = this.b.dinle?.(x.tempo ?? null, x.tekrar ?? 1, x.ek ?? null);
            // Sayım başladı (ya da alıştırma ölçmüyor): bundan sonrasını caliyorMu korur.
            this.dinlemeBekliyor = false;
            if (this.hal === "canli" && this.b.caliyorMu()) this.alt = "caliyor";
            return p;
          })
          .then((rapor) => {
            this.dinlemeBekliyor = false;
            if (this.hal === "bitti") return;
            if (rapor) this.raporGonder(rapor);
            else this.raporGonder("Öğrenci çalışı başlatmadı ya da durdurdu; telefon değerlendirmedi.");
          });
        break;
      case "ornek":
      case "birlikte":
      case "vurus":
        void this.gosterimYap(x);
        break;
      case "metronom":
        this.b.metronom(!!x.acik, x.tempo ?? null);
        break;
      case "yaz":
        this.notGoster(x.metin || "");
        break;
      case "yakin":
        void this.yakindanBak();
        break;
      case "hatirla":
        if (x.not && this.b.hatirla(x.not)) {
          this.hatirlandi = x.not;
          clearTimeout(this.hatirlaZ);
          this.hatirlaZ = window.setTimeout(() => (this.hatirlandi = null), 7000);
        }
        break;
    }
  }

  private izYaz(satir: string) {
    const il = this.b.ilerleme;
    il.iz = izEkle(il.iz, satir);
    il.izT = Date.now();
    if (this.izYazZ) return;
    const ms = Math.max(0, IZ_YAZ_MS - (Date.now() - this.izYazT));
    this.izYazZ = window.setTimeout(() => {
      this.izYazZ = 0;
      this.izYazT = Date.now();
      if (!this.bitirildi) this.b.kaydet();
    }, ms);
  }

  private notGoster(metin: string) {
    const m = String(metin).slice(0, 200);
    if (!m) return;
    this.not = m;
    clearTimeout(this.notZ);
    this.notZ = window.setTimeout(() => (this.not = null), 30000);
  }

  private uyar(metin: string) {
    this.uyari = metin;
    clearTimeout(this.uyariZ);
    this.uyariZ = window.setTimeout(() => (this.uyari = null), 8000);
  }

  private altyaziEkle(d: string) {
    if (!d) return;
    clearTimeout(this.altyaziZ);
    if (this.yeniYanit) {
      this.tamAltyazi = "";
      this.yeniYanit = false;
    }
    this.tamAltyazi += d;
    this.altyazi = altyaziKirp(sozTemizle(this.tamAltyazi));
  }

  private altyaziSil(ms: number) {
    clearTimeout(this.altyaziZ);
    this.altyaziZ = window.setTimeout(() => (this.altyazi = ""), ms);
  }

  private saniye() {
    const simdi = Date.now();
    const son = this.saniyeT;
    this.saniyeT = simdi;
    if (simdi - son > ARKA_PLAN_MS) return this.cikti(son);
    if (!this.basladi && !this.cikisT && simdi - this.cagriT > ILK_BAGLANTI_MS) return this.baglanamadi();
    if (this.ws && (this.yanitliyor || this.hal === "baglaniyor") && simdi - this.sonGelen > KOPUK_MS) {
      this.dondu ??= Math.round((simdi - this.sonGelen) / 60000);
      this.kapatKanal(false);
      this.kopukluk();
      return;
    }
    if (this.hal === "bekliyor" && simdi - this.araT > MOLA_SON_MS) return this.bitir(t("Ders bitti."), "mola", this.araT);
    if (this.hal !== "canli") return;
    // İlk yoklamaya kadar yanıt başlamadıysa öğrenci kendisi de söze girebilir.
    if (this.alt === "dusunuyor" && !this.yanitVar && simdi - this.kalanT >= YOKLA_MS) this.alt = this.bosAlt();
    if (simdi - this.yoklamaT >= YOKLA_MS) {
      this.yoklamaT = simdi;
      this.gonder({ type: "ping" });
    }
    if (this.kameraAcik && !document.hidden) void this.kamera.denetle();
    this.kalan = Math.max(0, this.kalanBaz - (simdi - this.kalanT) / 1000);
    const sessiz = simdi - this.sonKonusma;
    const kesik = sesMotoru().kesikMs > KESIK_BEKLE_MS;
    if (!this.b.caliyorMu() && (kesik ? sessiz > KESIK_BEKLE_MS : this.alt !== "konusuyor" && sessiz > SESSIZ_BEKLE_MS)) this.beklemeyeAl("sessiz");
  }

  /** Hoca bekler: bağlantı kapanır (süre ve maliyet işlemez), mikrofon açık kalır; konuşunca ya da Devam'la döner. */
  beklemeyeAl(mola: "sessiz" | "arka_plan" | "elle") {
    if (this.hal !== "canli") return;
    this.mola = mola;
    this.araT = Date.now();
    clearTimeout(this.kareZ);
    this.sesiKes();
    this.hazir = false;
    this.kapatKanal(true);
    this.hal = "bekliyor";
    this.devamSes = 0;
  }

  devamEt() {
    if (this.hal !== "bekliyor") return;
    // Beklerken iz bitmiş olabilir (iOS): mikrofon gerekirse yeniden açılır.
    void sesMotoru().mikrofonAc().catch(() => {});
    // Dönüşte ilk sözü hoca söyler: öğrencinin dönerken söylediği duyulmamış, hocanın sözü yarıda kalmış olabilir.
    this.dondu = Math.round((Date.now() - this.araT) / 60000);
    this.mola = null;
    this.sonKonusma = Date.now();
    this.deneme = 0;
    this.baglan(true);
  }

  private durdu(x: Olay) {
    const kod = x.kod || "";
    if (kod === "yenile") {
      this.ws = null;
      window.setTimeout(() => !this.bitirildi && this.baglan(true), 300);
      return;
    }
    if (kod.startsWith("yukari") || kod === "sunucu" || kod === "acik_oturum" || kod === "kopuk") {
      this.ws = null;
      this.kopukluk();
      return;
    }
    if (kod === "istemci_bitirdi" || kod === "istemci_kapatti") return;
    this.satinAlinca = x.satin_alinca;
    this.bitir(x.neden ? t(x.neden) : t("Ders bitti."), kod);
  }

  private baglanamadi() {
    this.bitir(t("Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene."), "baglanti");
  }

  private kopukluk() {
    if (this.bitirildi || this.hal === "bekliyor") return;
    this.hazir = false;
    clearTimeout(this.kareZ);
    const sn = TEKRAR_SN[this.deneme];
    if (!sn || (!this.basladi && this.deneme >= 3)) {
      return this.baglanamadi();
    }
    this.deneme++;
    // Dönünce ilk sözü hoca söyler: o sırada söylenen ya da hocanın beklediği şey (örneğin bitmesi) ona ulaşmamış olabilir.
    if (this.basladi) this.dondu ??= 0;
    this.hal = "baglaniyor";
    window.setTimeout(() => !this.bitirildi && this.baglan(this.basladi || this.kaldigiYer), 1000 * sn);
  }

  /** Öğrenci dersi duraklatır: bağlantı kapanır, süre işlemez; "Devam"la hoca kaldığı yerden sürer. */
  duraklat() {
    if (this.hal !== "canli") return;
    this.b.durakla?.();
    this.beklemeyeAl("elle");
    titres("hafif");
  }

  mikrofonDegistir() {
    this.mikrofonAcik = !this.mikrofonAcik;
    titres("hafif");
  }

  async kameraCevir() {
    if (!(await this.kamera.cevir())) this.uyar(t("Kamera değiştirilemedi."));
    this.sonIz = null;
    this.ayna = this.kamera.yon === "user";
  }

  private arkaPlanMolasi() {
    if (this.hal !== "canli") return;
    this.beklemeyeAl("arka_plan");
  }

  /** Uygulama arka plana geçti / öne geldi. */
  gorunurluk(gizli: boolean) {
    clearTimeout(this.gizliZ);
    if (this.bitirildi) return;
    if (gizli) {
      this.cikisT ||= this.saniyeT || Date.now();
      this.arkaPlanMolasi();
      this.gizliZ = window.setTimeout(() => this.cikti(), ARKA_PLAN_MS);
      return;
    }
    const cikis = this.cikisT;
    this.cikisT = 0;
    if (cikis && Date.now() - cikis > ARKA_PLAN_MS) return this.cikti(cikis);
    if (this.saniyeT) this.saniyeT = Date.now(); // bu çıkış sayıldı, saniye sayacı bir daha saymasın
    if (cikis) this.cagriT += Date.now() - cikis; // dışarıda geçen süre ilk bağlantının süresinden yemesin
    void this.uyanik.iste();
    if (this.hal === "bekliyor" && this.mola === "arka_plan") this.devamEt();
  }

  /**
   * Uygulamadan 45 saniyeden uzun çıkıldı: ders kapanır, öğrenci isterse kendisi yeniden açar. Telefon uyurken `gizliZ` de
   * durduğu için süreye dönüşte ve saniye sayacında da bakılır; yoksa saatler sonra kamera ve hoca kendiliğinden açılırdı.
   */
  private cikti(son = this.cikisT || Date.now()) {
    this.bitir(t("Uygulamadan çıktığın için dersi duraklattım. Döndüğünde hoca kaldığın yerden sürdürür."), "arka_plan", son);
  }

  /** `son`: dersin gerçekten bittiği an (uzun çıkışta uygulamadan çıkılan an). */
  bitir(neden: string | null, kod: string, son = Date.now()) {
    if (this.bitirildi) return;
    this.bitirildi = true;
    this.araliklar.forEach(clearInterval);
    [this.kareZ, this.notZ, this.uyariZ, this.altyaziZ, this.kuyrukZ, this.gizliZ, this.izYazZ, this.hatirlaZ].forEach(clearTimeout);
    this.kapatKanal(true);
    const motor = sesMotoru();
    motor.kes();
    // Ders, hoca konuşurken bitmiş olabilir: akort gibi adımlar mikrofonsuz kalmasın.
    motor.mikrofonDon();
    motor.onParca = null;
    motor.onCalma = () => {};
    this.kamera.kapat();
    this.kameraAcik = false;
    this.uyanik.birak();
    this.b.ilerleme.izT = this.b.ilerleme.iz?.length ? son : this.b.ilerleme.izT;
    this.b.kaydet();
    this.hal = "bitti";
    this.b.bitti(neden, kod);
  }
}
