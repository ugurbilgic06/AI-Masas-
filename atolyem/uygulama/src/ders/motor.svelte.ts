// Ders motoru: canlı dersin bütün hâlleri tek yerde.
//
//   hazırlık ──Hocayı çağır──▶ bağlanıyor ──hazır──▶ canlı ──sessizlik──▶ bekliyor
//                                  ▲  │kopukluk                   │  konuşunca / Devam et
//                                  └──┴─────────────────────────────┘
//   her hâlden ──bitir──▶ bitti
//
// Ekranlar yalnız buradaki durumu okur ve yöntemleri çağırır; sunucuya, kameraya ve sese
// yalnız motor dokunur. Sunucuyla konuşma biçimi 1.0 ile aynıdır (altyazı olayı eklendi).

import { adimSay } from "../cekirdek/api";
import { ICERIK_DILI, INGILIZCE, t } from "../cekirdek/dil";
import { ETIKET_EN, ETIKET_TR, kisalt, ozetMetni, SATIR_SAYISI, SATIR_UZUNLUK, type Hafiza } from "../cekirdek/hafiza";
import { PLATFORM, SURUM, WS } from "../cekirdek/ortam";
import type { Ayar, Ilerleme } from "../cekirdek/depo";
import { b64, bekle } from "../cekirdek/yardimci";
import { titres, Uyanik } from "../cekirdek/platform";
import { yasDenetle } from "../cekirdek/yas";
import { SERBEST, type Proje } from "../icerik/tipler";
import { teknikBul } from "../icerik/teknikler";
import { BEKLERKEN, SesBirikimi } from "./birikim";
import { Kamera } from "./kamera";
import { hareketVar } from "./hareket";
import { Ses } from "./ses";

export type Hal = "hazirlik" | "baglaniyor" | "canli" | "bekliyor" | "bitti";
export type Alt = "dinliyor" | "bakiyor" | "konusuyor";

export type Sonuc = {
  kod: string;
  neden: string | null;
  sureDk: number;
  ilerlenen: number;
  projeBitti: boolean;
  /** Son karenin JPEG'i (data: adresi); yalnız telefonda saklanır. */
  kare: string | null;
  sonNot: string | null;
  /** Ücretsiz dersler bugünlük kapalı, abone ve ek dakikası olan girebiliyor (sunucu söyler). */
  satinAlinca?: boolean;
};

export type DersBaglami = {
  kisaYol: boolean;
  cihaz: string;
  ayar: Ayar;
  /** Projenin kayıttaki (reaktif) ilerlemesi */
  ilerleme: Ilerleme;
  kalanSn: number;
  kaydet(): void;
  bitti(s: Sonuc): void;
  notEkle(metin: string, adim: number | null): void;
  /** 2.0: projenin hoca hafızası (önceki derslerden not), yoksa null. */
  hafiza?: Hafiza | null;
  /** 2.0: güncel notu telefona yazar. */
  hafizaKaydet?(h: Hafiza): void;
};

const SESSIZ_UYARI_MS = 180_000;
const SESSIZ_BEKLE_MS = 210_000;
const ARKA_PLAN_MS = 45_000;
/** Masa kontrolü ya da mola bu kadar sürerse ders kapanır: kalkıp gidildiyse ekran, kamera ve mikrofon saatlerce açık
 *  kalmasın. Elindeki işe sessizce devam edip sesle dönen de olur, onun için uzundur. */
const MOLA_SON_MS = 30 * 60_000;
const SES_BEKLE_MS = 20_000;
const YANIT_BEKLE_MS = 4_000;
/** Bağlantı yoklaması: sunucu bu kadar susunca sorulur, bu kadar yanıtsız kalırsa kopmuş sayılır. */
const SUNUCU_SUS_MS = 4_000;
const PONG_BEKLE_MS = 6_000;
const BAGLAN_BEKLE_MS = 15_000;
/** Kopan bağlantı en çok bu arayla yeniden denenir: süren derste 40 saniye boyunca (asansör, ağ değişimi), ilk bağlantıda
 *  üç kez. */
const TEKRAR_ARA_MS = 4_000;
const TEKRAR_MS = 40_000;
const ALTYAZI_UZUNLUK = 170;

/** Uzun metnin sonunu cümle ya da kelime başından keser: "…aynı ilmeğe ikinci sık iğneyi yap." */
export function altyaziKirp(metin: string, n = ALTYAZI_UZUNLUK): string {
  const t = metin.replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const son = t.slice(-n);
  const cumle = son.search(/[.!?]\s+\S/);
  if (cumle >= 0 && cumle < n * 0.6) return son.slice(cumle + 1).trim();
  const bosluk = son.indexOf(" ");
  return "…" + (bosluk >= 0 ? son.slice(bosluk + 1) : son);
}

type Olay = {
  type: string;
  delta?: string;
  d?: string;
  kare_ms?: number;
  kare_esik?: number;
  kare_max_ms?: number;
  kalan_sn?: number;
  kota?: boolean;
  nabiz?: number;
  kod?: string;
  neden?: string;
  satin_alinca?: boolean;
  ad?: string;
  n?: number;
  metin?: string;
  sira?: number;
  ilmek?: number;
  teknik?: string;
  kare?: number;
};

export class Ders {
  readonly proje: Proje;
  readonly kamera = new Kamera();
  private readonly b: DersBaglami;

  hal = $state<Hal>("hazirlik");
  alt = $state<Alt>("dinliyor");
  mikrofonAcik = $state(true);
  altyazi = $state("");
  not = $state<string | null>(null);
  uyari = $state<string | null>(null);
  sayac = $state<{ sira?: number; ilmek?: number }>({});
  kalan = $state(0);
  yakinSayim = $state(0);
  flas = $state(false);
  /** Masa kontrolü: ortalama parlaklık (0-255) ve mikrofon düzeyi (0-1) */
  isik = $state<number | null>(null);
  sesDuzeyi = $state(0);
  sesDuyuldu = $state(false);
  /** Hoca ilk kez bağlandı mı (hazırlık bitti mi) */
  basladi = $state(false);
  /** Ön kamerada önizleme aynalı gösterilir (hocaya giden kare aynalı değildir) */
  ayna = $state(true);
  /** Beklemeye neden alındı: kullanıcı sessizdi ya da telefon sesi kesti (arama gibi) */
  mola = $state<"sessiz" | "ses">("sessiz");
  /** 2.0.1: açık teknik gösterimi (hoca goster aracıyla açar ya da kullanıcı Göster'e dokunur); kare 0'dan başlar. */
  gosterim = $state<{ teknik: string; kare: number } | null>(null);

  // Yalnız ekranda: adım değişirken sıfırlanan sayacın kısa süreli görüntüsü.
  tamamlanan = $state<{ adim: number; ilmek?: number; sira?: number } | null>(null);
  private tamamZ = 0;
  private hocaMetni = $state<string | null>(null);

  private ses: Ses | null = null;
  private ws: WebSocket | null = null;
  private hazir = false;
  private deneme = 0;
  private kopukT = 0;
  private tekrarZ = 0;
  /** Bağlantı uygulamadan çıkılmışken koptu: dönünce kurulur. */
  private disarida = false;
  private kareMs = 2000;
  // Hareket algılama (sunucu ayarı): eşik 0 ise her kare gider (1.0 davranışı).
  private kareEsik = 0;
  private kareMaxMs = 6000;
  private sonIz: Uint8Array | null = null;
  private sonKareT = 0;
  private kalanBaz = 0;
  private kalanT = Date.now();
  private sonKonusma = Date.now();
  private taban = 0.01;
  private yanitVar = false;
  private susturuldu = false;
  private yeniYanit = true;
  private tamAltyazi = "";
  private notT = 0;
  private bekleyenNot: string | null = null;
  private sonNot: string | null = null;
  // Kutlama ekranında otomatik bitiş notundan önce hocanın verdiği son ipucunu göster.
  private sonHocaNotu: string | null = null;
  private baslaT = 0;
  private readonly baslangicTamam: number;
  private araliklar: number[] = [];
  private kareZ = 0;
  private notZ = 0;
  private uyariZ = 0;
  private altyaziZ = 0;
  private kuyrukZ = 0;
  /** Uygulamadan çıkılan an; dönünce sıfırlanır. */
  private cikisT = 0;
  private sessizUyarildi = false;
  private devamSes = 0;
  /** Yeniden bağlanınca ilk söz kimin (sunucu 0.13.9; hoca konuşunca "yok" olur): "mola" dokunarak dönüldü, "yarim" hocanın
   *  sözü sürerken koptu, ikisinde de hoca konuşur; "ses" konuşarak dönüldü, birikim gider ve hoca ona yanıt verir. */
  private donus: "yok" | "mola" | "ses" | "yarim" = "yok";
  private readonly birikim = new SesBirikimi();
  private hazirT = 0;
  /** Son denemede sunucuya ulaşıldı ama hoca bağlanamadı (model yoğun ya da kapalı): sorun telefonun internetinde değil. */
  private hocaYok = false;
  /** Sunucu yoklamaya yanıt veriyor mu (0.13.9), son iletisi, yanıt beklenen yoklama, bağlanmanın başı, son saniye(). */
  private nabiz = false;
  private iletiT = 0;
  private pingT = 0;
  private baglanT = 0;
  private saniyeT = 0;
  /** Masa kontrolünün ya da molanın başladığı an. */
  private araT = 0;
  /** Hoca bu dersteki ilk sözünü bitirdi mi; ondan önce kopan bağlantı dersi baştan açar, hoca yine selamlar. */
  private hocaKonustu = false;
  private bitirildi = false;
  private satinAlinca = false;
  private readonly uyanik = new Uyanik();
  // Hoca hafızası (2.0): önceki dersin ve bu dersin son sözleri, son not, ders sayısı. Bağlanırken sunucuya gider.
  private satirlar: string[] = [];
  private hafizaNot: string | null = null;
  private hafizaT = 0;
  private dersNo = 0;
  private yanitSozu = false;

  constructor(proje: Proje, b: DersBaglami) {
    this.proje = proje;
    this.b = b;
    this.kalan = this.kalanBaz = b.kalanSn;
    this.baslangicTamam = b.ilerleme.tamam.length;
    const h = b.hafiza;
    if (h) {
      this.satirlar = h.satirlar.slice(-SATIR_SAYISI);
      this.hafizaNot = h.not ?? null;
      this.hafizaT = h.t;
      this.dersNo = h.ders || 0;
      // Sayaç yalnız aynı adımda kaldığı yerden sürer.
      const sy = h.sayac;
      if (sy && sy.adim === b.ilerleme.adim && (typeof sy.sira === "number" || typeof sy.ilmek === "number")) this.sayac = { sira: sy.sira, ilmek: sy.ilmek };
    }
  }

  get kisaYol() {
    return this.b.kisaYol;
  }
  get ilerleme() {
    return this.b.ilerleme;
  }
  get serbest() {
    return this.proje.id === SERBEST;
  }
  get kulaklik() {
    return this.b.ayar.kulaklik;
  }

  /** Bir dokunuşun içinde çağrılmalı: iOS sesi ancak böyle açar. */
  sesiAc() {
    this.ses ??= new Ses();
  }

  /** Kamera ve mikrofon açılır, masa kontrolü başlar. Hoca henüz bağlı değildir. */
  async hazirla(video: HTMLVideoElement) {
    adimSay("hazirlik");
    try {
      await (this.izin = this.kamera.ac(this.b.ayar.kamera));
      if (this.bitirildi) return this.kamera.kapat();
      adimSay("izin");
      await this.kamera.bagla(video);
      if (this.bitirildi) return;
      this.ayna = this.kamera.yon === "user";
      this.sesiAc();
      this.ses!.onParca = (pcm, rms) => this.mikrofonParcasi(pcm, rms);
      this.ses!.onCalma = (c) => this.calma(c);
      this.ses!.mikrofonAc = () => this.kamera.mikrofonYenile();
      await this.ses!.mikrofonBagla(this.kamera.akis!);
    } catch (hata) {
      if (this.bitirildi) return;
      if (!this.kamera.akis) adimSay("izin_yok");
      // Akış alındıktan sonraki ses ve video hataları izin reddi sayılmaz.
      if (!this.kamera.akis && typeof hata === "object" && hata && "name" in hata && hata.name === "NotAllowedError") {
        const yol = PLATFORM === "ios"
          ? t("Ayarlar’da Atölyem’i bul. Kamera ve Mikrofon izinlerini aç. Sonra buraya dönüp “Tekrar dene” düğmesine dokun.")
          : t("Kamera ve mikrofon izni olmadan canlı ders başlamaz. Telefonun ayarlarından Atölyem'e kamera ve mikrofon izni verip tekrar dene.");
        this.bitir(yol, "izin");
      } else {
        this.bitir(t("Kamerayı veya mikrofonu kullanan başka bir uygulama varsa kapatıp tekrar dene."), "medya");
      }
      return;
    }
    if (this.bitirildi) return;
    void this.uyanik.iste();
    this.araliklar.push(
      window.setInterval(() => {
        if (this.hal === "hazirlik" || this.hal === "bekliyor") this.isik = this.kamera.isik();
      }, 500),
      window.setInterval(() => this.saniye(), 1000),
      window.setInterval(() => this.sesBekcisi(), 2000),
    );
    this.saniyeT = this.araT = Date.now();
  }

  /** Kamera ve mikrofon izni: pencere yanıtlanana kadar bekler. */
  private izin: Promise<unknown> = Promise.resolve();

  async hocayiCagir() {
    if (this.hal !== "hazirlik") return;
    adimSay("cagir");
    this.ses?.uyandir();
    this.hal = "baglaniyor";
    // ABD eyalet yaş yasaları: mağaza yaş aralığını paylaştıysa 13 yaş altına canlı ders açılmaz.
    const yas = await yasDenetle();
    if (this.bitirildi) return;
    if (yas === "kucuk") {
      this.bitir(t("Uygulama mağazası hesabındaki yaş bilgisine göre canlı derse katılamıyorsun. Projeleri yine inceleyebilirsin."), "yas_kucuk");
      return;
    }
    if (yas === "dogrulama") {
      this.bitir(t("Canlı dersten önce uygulama mağazasının yaş aralığını paylaşması gerekiyor. Mağaza hesabındaki yaş ayarına bakıp uygulamayı yeniden aç."), "yas_dogrulama");
      return;
    }
    // İzin penceresi açıkken bağlanılmaz: hoca görmeden ve duymadan süre işlemesin. İzin verilmezse hazirla() dersi bitirir.
    await this.izin.catch(() => {});
    if (this.bitirildi) return;
    this.deneme = 0;
    this.baglan(false);
  }

  devamEt(donus: "mola" | "ses" = "mola") {
    if (this.hal !== "bekliyor") return;
    this.donus = donus;
    this.ses?.uyandir();
    this.sonKonusma = Date.now();
    this.deneme = 0;
    this.baglan(true);
  }

  private baglan(devam: boolean) {
    if (this.bitirildi) return;
    clearTimeout(this.tekrarZ);
    this.disarida = false;
    if (devam && this.donus === "yok" && this.yanitVar && !this.susturuldu) {
      this.donus = "yarim";
      this.sozEkle(); // söyleyebildiği kadarı özete girer
    } else if (devam && this.deneme > 3 && this.donus !== "yarim") {
      // Uzun kopmada kullanıcı bekliyordur: konuştuysa sözü hocaya gider, konuşmadıysa ilk sözü hoca söyler.
      this.donus = this.birikim.soz ? "ses" : "mola";
    }
    this.yanitVar = this.susturuldu = false;
    this.hal = "baglaniyor";
    this.hazir = false;
    this.kapatKanal(false);
    const q = new URLSearchParams({
      cihaz: this.b.cihaz,
      proje: this.proje.id,
      adim: String(this.ilerleme.adim),
      devam: devam ? "1" : "0",
      platform: PLATFORM,
      surum: SURUM,
    });
    // İngilizce arayüzde hoca ve katalog İngilizce (en-US / en-GB terimleri); Türkçede parametre gitmez.
    if (INGILIZCE) q.set("dil", ICERIK_DILI);
    // 2.0: örgü dışındaki atölyenin katalog projesi o atölyenin hocasıyla açılır (desenlerde sunucu kendisi bilir).
    if (this.proje.atolye && this.proje.atolye !== "orgu" && !this.proje.desen && !this.proje.id.startsWith("desen-")) q.set("atolye", this.proje.atolye);
    this.hafizaParametreleri(q);
    if (devam) q.set("donus", this.donus);
    // 2.0.1: bu uygulama teknik gösterimlerini çizebilir; sunucu hocaya goster aracını yalnız buna verir.
    q.set("yetenek", "goster");
    const ws = new WebSocket(`${WS}/api/canli?${q}`);
    this.ws = ws;
    this.baglanT = Date.now();
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      this.iletiT = Date.now();
      this.pingT = 0;
      this.mesaj(e.data);
    };
    ws.onclose = () => {
      if (this.ws !== ws || this.bitirildi) return;
      this.ws = null;
      this.hazir = this.hocaYok = false;
      this.kopukluk();
    };
  }

  /** 2.0: hoca hafızası bağlanırken gider, sunucu saklamaz: kısa özet, son dersten beri geçen süre, ders sayısı, sayaç. */
  private hafizaParametreleri(q: URLSearchParams) {
    const ozet = ozetMetni(this.satirlar, this.sonNot ?? this.hafizaNot, INGILIZCE ? ETIKET_EN : ETIKET_TR);
    if (ozet) q.set("ozet", ozet);
    if (this.hafizaT) q.set("dondu", String(Math.max(0, Math.round((Date.now() - this.hafizaT) / 1000))));
    if (this.dersNo) q.set("ders", String(this.dersNo));
    if (typeof this.sayac.sira === "number") q.set("sira", String(this.sayac.sira));
    if (typeof this.sayac.ilmek === "number") q.set("ilmek", String(this.sayac.ilmek));
  }

  /** Notu ve dersin yerini telefona yazar (yalnız hoca en az bir kez bağlandıysa). Ders sürerken de yazılır: telefon
   *  arkadaki uygulamayı haber vermeden kapatabilir, "Kaldığın yer" ilk adımda da görünsün. */
  private hafizaKaydet(kod?: string, son = Date.now()) {
    if (!this.basladi) return;
    this.ilerleme.son = son;
    this.b.kaydet();
    if (!this.b.hafizaKaydet) return;
    const h: Hafiza = { t: son, satirlar: this.satirlar.slice(-SATIR_SAYISI), ders: this.dersNo };
    const not = this.sonNot ?? this.hafizaNot;
    if (not) h.not = not;
    const sira = this.sayac.sira, ilmek = this.sayac.ilmek;
    if (typeof sira === "number" || typeof ilmek === "number") {
      h.sayac = { adim: this.ilerleme.adim };
      if (typeof sira === "number") h.sayac.sira = sira;
      if (typeof ilmek === "number") h.sayac.ilmek = ilmek;
    }
    if (kod) h.kod = kod;
    this.hafizaT = h.t;
    this.b.hafizaKaydet(h);
  }

  /** Hocanın biten yanıtı hafızaya bir satır olarak girer. */
  private sozEkle() {
    if (!this.yanitSozu) return;
    this.yanitSozu = false;
    const s = kisalt(this.tamAltyazi, SATIR_UZUNLUK);
    if (!s) return;
    this.satirlar.push((INGILIZCE ? ETIKET_EN : ETIKET_TR).hoca + s);
    if (this.satirlar.length > SATIR_SAYISI) this.satirlar.splice(0, this.satirlar.length - SATIR_SAYISI);
    this.hafizaKaydet();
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
    if (typeof veri !== "string") return;
    let x: Olay;
    try {
      x = JSON.parse(veri);
    } catch {
      return;
    }
    switch (x.type) {
      case "response.output_audio.delta":
        if (!this.susturuldu && x.delta) this.ses?.cal(x.delta);
        break;
      case "atolyem.hazir":
        this.hazir = true;
        this.nabiz = !!x.nabiz;
        this.deneme = 0;
        this.hocaYok = false;
        this.kareMs = x.kare_ms || 2000;
        this.kareEsik = typeof x.kare_esik === "number" && x.kare_esik > 0 ? x.kare_esik : 0;
        this.kareMaxMs = Math.max(this.kareMs, x.kare_max_ms || 6000);
        this.sonIz = null; // yeni bağlantıda ilk kare hemen gider
        if (typeof x.kalan_sn === "number") this.kalan = this.kalanBaz = x.kalan_sn;
        this.kalanT = Date.now();
        if (!this.basladi) {
          this.baslaT = Date.now();
          this.basladi = true;
          // İlk yanıt bitmeden uygulama kapanırsa da "Kaldığın yer" görünsün.
          this.ilerleme.son = this.baslaT;
          this.b.kaydet();
        }
        this.sonKonusma = this.hazirT = Date.now();
        this.hal = "canli";
        this.alt = "dinliyor";
        if (this.donus === "ses" || this.donus === "yok") for (const p of this.birikim.al()) this.gonder({ type: "ses", d: b64(p) });
        this.birikim.bosalt();
        this.kareDongusu();
        break;
      case "response.created":
        this.yanitVar = true;
        this.donus = "yok";
        this.yanitSozu = false;
        this.susturuldu = false;
        this.yeniYanit = true;
        if (!this.ses?.caliyor) this.alt = "bakiyor";
        break;
      case "response.done":
        this.yanitVar = false;
        this.susturuldu = false;
        if (!this.hocaKonustu) {
          this.hocaKonustu = true;
          this.dersNo++;
        }
        this.sozEkle();
        if (!this.ses?.caliyor) this.konusmaBitti(300);
        this.altyaziSil(9000);
        break;
      case "speech_started":
        if (this.ses?.caliyor && this.kulaklik) this.sesiKes();
        break;
      case "atolyem.altyazi":
        this.altyaziEkle(x.d || "");
        break;
      case "atolyem.arac":
        this.arac(x);
        break;
      case "atolyem.uyari":
        this.uyar(x.kota ? t("Canlı ders sürenin son 30 saniyesi.") : t("Bağlantı birazdan tazelenecek, ders sürüyor."));
        break;
      case "atolyem.durdu":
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
      if (this.ses?.caliyor) return;
      this.sonKonusma = Date.now();
      if (this.hal === "canli") this.alt = "dinliyor";
    }, ms);
  }

  /** Hocanın sözünü keser. */
  sesiKes() {
    this.ses?.kes();
    this.susturuldu = this.yanitVar;
    if (this.hal === "canli") this.alt = "dinliyor";
  }

  private mikrofonParcasi(pcm: ArrayBuffer, rms: number) {
    const konusma = rms > Math.max(0.018, this.taban * 3);
    if (konusma) this.sonKonusma = Date.now();
    else this.taban = this.taban * 0.97 + rms * 0.03;

    if (this.hal === "hazirlik") {
      this.sesDuzeyi = Math.min(1, rms * 14);
      if (konusma) this.sesDuyuldu = true;
      return;
    }
    if (!this.mikrofonAcik || document.hidden) return;
    const net = rms > Math.max(0.03, this.taban * 4);
    if (this.hal === "bekliyor") {
      // Eller meşgulken sesle geri dönülür: 0,3 sn net konuşma yeter.
      this.birikim.ekle(pcm, net, BEKLERKEN);
      this.devamSes = net ? this.devamSes + 100 : 0;
      if (this.devamSes >= 300) this.devamEt("ses");
      return;
    }
    if (this.alt === "konusuyor" && !this.kulaklik) return; // yankı olmasın diye hoca konuşurken dinlemeyiz
    if (this.hazir) this.gonder({ type: "ses", d: b64(pcm) });
    else if (this.hocaKonustu) this.birikim.ekle(pcm, net);
  }

  private kareDongusu() {
    clearTimeout(this.kareZ);
    const tur = () => {
      if (this.bitirildi || this.hal !== "canli") return;
      const konusuyor = Date.now() - this.sonKonusma < 2500;
      if (this.hazir && !document.hidden && !this.yakinSayim) {
        // Görüntü durgunsa kare atlanır; konuşurken en geç 3 sn, değilse kare_max_ms'de bir yine gider.
        const simdi = Date.now();
        const iz = this.kareEsik > 0 ? this.kamera.iz() : null;
        const sinir = konusuyor ? Math.min(3000, this.kareMaxMs) : this.kareMaxMs;
        if (hareketVar(this.sonIz, iz, this.kareEsik) || simdi - this.sonKareT >= sinir) {
          const k = this.kamera.kare(640, 0.6);
          if (k) {
            this.gonder({ type: "kare", d: k });
            this.sonIz = iz;
            this.sonKareT = simdi;
          }
        }
      }
      this.kareZ = window.setTimeout(tur, konusuyor ? Math.min(1000, this.kareMs) : this.kareMs);
    };
    tur();
  }

  /** Hocaya işin net bir fotoğrafı: 3 sn geri sayım, çekim, flaş. */
  async yakindanBak() {
    if (this.yakinSayim || !this.hazir || this.hal !== "canli") return;
    const not = this.not;
    this.bekleyenNot = null;
    clearTimeout(this.notZ);
    this.not = null;
    for (let i = 3; i > 0; i--) {
      this.yakinSayim = i;
      await bekle(800);
      if (this.bitirildi) return;
    }
    const foto = this.kamera.kare(1280, 0.85);
    this.yakinSayim = 0;
    this.flas = true;
    window.setTimeout(() => (this.flas = false), 350);
    const goster = this.bekleyenNot ?? not;
    this.bekleyenNot = null;
    if (goster) this.notCiz(goster);
    if (foto) {
      this.gonder({ type: "yakin", d: foto });
      // Hoca net fotoğrafı az önce gördü: sıradaki olağan kare yeniden hareket ya da süre bekler.
      this.sonIz = this.kareEsik > 0 ? this.kamera.iz() : null;
      this.sonKareT = Date.now();
    }
  }

  private arac(x: Olay) {
    if (x.ad === "adim" && typeof x.n === "number") this.adimaGec(x.n, true);
    else if (x.ad === "yaz") this.notGoster(x.metin || "");
    else if (x.ad === "yakin") void this.yakindanBak();
    else if (x.ad === "sayac") {
      this.sayac = {
        sira: typeof x.sira === "number" ? x.sira : this.sayac.sira,
        ilmek: typeof x.ilmek === "number" ? x.ilmek : this.sayac.ilmek,
      };
      this.hafizaKaydet();
    } else if (x.ad === "goster") {
      const tk = teknikBul(x.teknik);
      if (!tk) return;
      const kare = typeof x.kare === "number" ? Math.round(x.kare) - 1 : 0;
      this.gosterim = { teknik: tk.id, kare: Math.max(0, Math.min(tk.kareler.length - 1, kare)) };
    } else if (x.ad === "proje_bitti") {
      const il = this.ilerleme;
      if (!il.tamam.includes(il.adim)) this.adimBitti(il.adim);
      this.proje.adimlar.forEach((_, i) => il.tamam.includes(i) || il.tamam.push(i));
      this.b.kaydet();
      this.notGoster(t("Proje tamamlandı!"), "bitis");
    }
  }

  get hareketNotu() {
    return this.not ? this.hocaMetni : null;
  }

  private adimBitti(adim: number) {
    if (this.serbest || !this.proje.adimlar[adim]) return;
    this.tamamlanan = { adim, ...this.sayac };
    clearTimeout(this.tamamZ);
    this.tamamZ = window.setTimeout(() => (this.tamamlanan = null), 3200);
    this.ses?.adimBitti();
    titres("orta");
  }

  /** Adım değişir. Hoca onaylayınca ya da kullanıcı ileri geçince eski adım tamam sayılır. */
  adimaGec(n: number, hocadan: boolean) {
    const il = this.ilerleme;
    const eski = il.adim;
    const son = this.proje.adimlar.length - 1;
    const istenen = n;
    const yeni = Math.max(0, Math.min(son, n));
    const tamamlandi = (hocadan || istenen > eski) && !il.tamam.includes(eski);
    if (tamamlandi) {
      il.tamam.push(eski);
      this.adimBitti(eski);
    } else if (yeni !== eski) this.tamamlanan = null;
    il.adim = yeni;
    if (yeni !== eski) {
      this.sayac = {};
      this.gosterim = null;
    }
    this.b.kaydet();
    this.hafizaKaydet();
    if (!hocadan && istenen > son) {
      this.notGoster(t("Son adım tamam."), "bitis");
      return;
    }
    if (hocadan) {
      this.notGoster(t("{n}. adım tamam.", { n: eski + 1 }), "adim");
    } else this.gonder({ type: "adim", n: yeni });
  }

  /** 2.0.1: kullanıcı Göster'e dokundu: çizimli gösterim açılır, hoca kareleri anlatıp hareketi birlikte yaptırır. */
  goster(id: string) {
    const tk = teknikBul(id);
    if (!tk) return;
    this.gosterim = { teknik: tk.id, kare: 0 };
    if (this.hazir && this.hal === "canli") this.gonder({ type: "goster", teknik: tk.id });
  }

  gosterimKapat() {
    this.gosterim = null;
  }

  private notGoster(metin: string, tur: "hoca" | "adim" | "bitis" = "hoca") {
    // Kayda onayı da ekle, hareket satırında yalnız hocanın kendi sözleri kalsın.
    const birlestir = tur === "adim" && this.not && Date.now() - this.notT < 4000;
    const m = (birlestir ? `${this.not}\n${metin}` : String(metin)).slice(0, 300);
    if (!m) return;
    if (tur === "hoca") this.sonHocaNotu = this.hocaMetni = m;
    else if (!birlestir) this.hocaMetni = null;
    this.sonNot = m;
    this.b.notEkle(m, this.serbest ? null : this.ilerleme.adim);
    this.hafizaKaydet();
    this.notCiz(m);
  }

  private notCiz(metin: string) {
    if (this.yakinSayim) {
      this.bekleyenNot = metin;
      return;
    }
    this.not = metin;
    this.notT = Date.now();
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
    this.yanitSozu = true;
    this.altyazi = altyaziKirp(this.tamAltyazi);
  }

  private altyaziSil(ms: number) {
    clearTimeout(this.altyaziZ);
    this.altyaziZ = window.setTimeout(() => (this.altyazi = ""), ms);
  }

  /** Arama, Siri ya da uygulama değişimi sesi durdurabilir: 2 saniyede bir ve ekrana dönünce bakılır. Ses 20 saniyede
   *  açılmadıysa (görüşme sürüyordur) hoca bekler, süre işlemez; ses hattı beklerken de toparlanır. */
  private sesBekcisi() {
    if (this.uzunCikis()) return;
    void this.ses?.toparla();
    if (!document.hidden && this.hal === "canli" && (this.ses?.bozukMs ?? 0) > SES_BEKLE_MS) this.beklemeyeAl("ses");
  }

  /** iPhone, ağ değişince kopan bağlantıyı dakikalarca bildirmeyebiliyor: sunucu susunca yoklanır, yanıt gelmezse ya da
   *  bağlanma uzarsa yeniden bağlanılır. */
  private baglantiBak() {
    const simdi = Date.now();
    const uyudu = simdi - this.saniyeT > 3000; // uygulama arka plandaydı: geçen süre bekleme sayılmaz
    if (!this.ws) return;
    let koptu = false;
    if (!this.hazir) {
      if (uyudu) this.baglanT = simdi;
      koptu = simdi - this.baglanT > BAGLAN_BEKLE_MS;
    } else if (this.nabiz && (uyudu || (!this.pingT && simdi - this.iletiT > SUNUCU_SUS_MS))) {
      this.pingT = simdi;
      this.gonder({ type: "ping" });
    } else koptu = !!this.pingT && simdi - this.pingT > PONG_BEKLE_MS;
    if (koptu) {
      this.kapatKanal(false);
      this.hocaYok = false;
      this.kopukluk();
    }
  }

  private saniye() {
    if (this.uzunCikis()) return;
    if (!document.hidden) void this.kamera.denetle();
    this.baglantiBak();
    this.saniyeT = Date.now();
    if ((this.hal === "hazirlik" || this.hal === "bekliyor") && Date.now() - this.araT > MOLA_SON_MS) {
      return this.bitir(t("Yarım saat bekledim, sonra kamerayı ve mikrofonu kapattım. Hazır olunca kaldığın yerden devam et."), "mola", this.araT);
    }
    if (this.hal !== "canli") return;
    this.kalan = Math.max(0, this.kalanBaz - (Date.now() - this.kalanT) / 1000);
    const sessiz = Date.now() - this.sonKonusma;
    // Konuşarak dönüldü ama hoca yanıt vermedi (duyulan söz değildi ya da anlaşılmadı): ilk sözü o söylesin.
    if (this.donus === "ses" && (sessiz > YANIT_BEKLE_MS || Date.now() - this.hazirT > 3 * YANIT_BEKLE_MS)) {
      this.donus = "mola";
      this.gonder({ type: "donus" });
    }
    const hocaSusuyor = this.alt !== "konusuyor";
    if (hocaSusuyor && sessiz > SESSIZ_UYARI_MS && !this.sessizUyarildi) {
      this.sessizUyarildi = true;
      this.uyar(t("Bir süredir sessizsin. Yarım dakika içinde hocayı beklemeye alacağım; konuşunca geri gelir."));
    }
    if (this.sessizUyarildi && sessiz < 5000) this.sessizUyarildi = false;
    if (hocaSusuyor && sessiz > SESSIZ_BEKLE_MS) this.beklemeyeAl();
  }

  /** Hoca bekler: bağlantı kapanır (süre ve maliyet işlemez), kamera ve mikrofon açık kalır. */
  beklemeyeAl(neden: "sessiz" | "ses" = "sessiz") {
    if (this.hal !== "canli") return;
    this.mola = neden;
    this.araT = Date.now();
    clearTimeout(this.kareZ);
    this.sesiKes();
    this.hazir = false;
    this.kapatKanal(true);
    this.hal = "bekliyor";
    this.uyari = null;
    this.sessizUyarildi = false;
    this.devamSes = 0;
    this.birikim.bosalt();
  }

  private durdu(x: Olay) {
    const kod = x.kod || "";
    if (kod === "yenile") {
      this.ws = null; // eski kanalın kapanışı ikinci bir yeniden bağlanma başlatmasın
      this.hazir = false;
      this.tekrarZ = window.setTimeout(() => this.baglan(true), 300);
      return;
    }
    if (kod.startsWith("yukari") || kod === "sunucu" || kod === "acik_oturum") {
      this.ws = null;
      this.hocaYok = true;
      this.kopukluk();
      return;
    }
    if (kod === "istemci_bitirdi" || kod === "istemci_kapatti") return;
    this.satinAlinca = x.satin_alinca === true;
    this.bitir(x.neden || t("Ders bitti."), kod);
  }

  private kopukluk() {
    if (this.bitirildi || this.hal === "bekliyor") return;
    this.hazir = false;
    clearTimeout(this.kareZ);
    if (this.cikisT) {
      // Android 15'ten beri sistem arka plandaki uygulamanın ağını kesiyor: orada denemek boşuna, kopukluk da telefonun
      // internetinden değil.
      this.disarida = true;
      this.deneme = 0;
      this.hal = "baglaniyor";
      return;
    }
    if (!this.deneme) this.kopukT = Date.now();
    if (this.hocaKonustu ? Date.now() - this.kopukT > TEKRAR_MS : this.deneme >= 3) {
      if (this.hocaYok) this.bitir(t("Hoca şu an bağlanamıyor. Biraz sonra tekrar dene."), "hoca_yok");
      else this.bitir(t("Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene."), "baglanti");
      return;
    }
    this.deneme++;
    this.hal = "baglaniyor";
    if (this.deneme === 4) this.uyar(t("Bağlantı koptu, yeniden kuruyorum. Ders kaldığı yerden sürecek."));
    this.tekrarZ = window.setTimeout(() => this.baglan(this.hocaKonustu), Math.min(1200 * this.deneme, TEKRAR_ARA_MS));
  }

  mikrofonDegistir() {
    this.mikrofonAcik = !this.mikrofonAcik;
  }

  async kameraCevir() {
    if (!(await this.kamera.cevir())) this.uyar(t("Kamera değiştirilemedi."));
    this.sonIz = null; // yeni kameranın ilk karesi hemen gitsin
    this.ayna = this.kamera.yon === "user";
  }

  /** Uygulama arka plana geçti / öne geldi. */
  gorunurluk(gizli: boolean) {
    if (this.bitirildi || this.uzunCikis()) return;
    this.cikisT = gizli ? this.saniyeT || Date.now() : 0;
    if (!gizli) {
      void this.uyanik.iste();
      if (this.disarida) this.baglan(this.hocaKonustu);
    }
    this.sesBekcisi();
  }

  /** Uygulamadan 45 saniyeden uzun çıkıldıysa ders duraklar; dönüşte dokununca sürer. Telefon arka plandaki uygulamayı
   *  uyutur, sayaçlar durur, iOS çıkışı ancak dönüşte haber verebilir: çıkış anı o zaman son işleyen saniyedir ve süreye
   *  dönüşte de bakılır, yoksa kamera ve hoca kendiliğinden açılıp süre harcanır. */
  private uzunCikis(): boolean {
    const cikis = this.cikisT || this.saniyeT;
    if (!cikis || Date.now() - cikis < ARKA_PLAN_MS) return false;
    this.bitir(t("Uygulamadan çıktığın için dersi duraklattım. Hoca kaldığın yeri hatırlıyor, hazır olunca devam et."), "arka_plan", cikis);
    return true;
  }

  /** son: dersin durduğu an (uygulamadan çıkıldıysa çıkış anı); arada geçen süre derse yazılmaz. */
  bitir(neden: string | null, kod: string, son = Date.now()) {
    if (this.bitirildi) return;
    this.bitirildi = true;
    const kare = this.baslaT ? this.kamera.kare(720, 0.72) : null;
    this.araliklar.forEach(clearInterval);
    [this.tekrarZ, this.tamamZ, this.kareZ, this.notZ, this.uyariZ, this.altyaziZ, this.kuyrukZ].forEach(clearTimeout);
    this.kapatKanal(true);
    this.ses?.kapat();
    this.kamera.kapat();
    this.uyanik.birak();
    const il = this.ilerleme;
    if (this.baslaT) il.son = son;
    this.b.kaydet();
    if (this.baslaT) {
      this.sozEkle();
      this.hafizaKaydet(kod, son);
    }
    const tamam = il.tamam.length;
    const projeBitti = !this.serbest && tamam >= this.proje.adimlar.length;
    this.hal = "bitti";
    this.b.bitti({
      kod,
      neden,
      sureDk: this.baslaT ? Math.max(1, Math.round((son - this.baslaT) / 60000)) : 0,
      ilerlenen: Math.max(0, tamam - this.baslangicTamam),
      projeBitti,
      kare: kare ? `data:image/jpeg;base64,${kare}` : null,
      sonNot: projeBitti ? this.sonHocaNotu ?? this.sonNot : this.sonNot,
      satinAlinca: this.satinAlinca,
    });
  }
}
