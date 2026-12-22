// Okuma motoru: canlı okumanın bütün hâlleri tek yerde.
//
//   hazırlık ──Rehberi çağır──▶ bağlanıyor ──hazır──▶ canlı ──sessizlik / bekleyen zamanlayıcı──▶ bekliyor
//                                   ▲  │kopukluk (7 deneme)        │  konuşunca / Devam / süre dolunca
//                                   └──┴─────────────────────────────┘
//   her hâlden ──bitir──▶ bitti
//
// Bekliyor hâlinde bağlantı kapalıdır: süre ve model maliyeti işlemez, kamera ve mikrofon açık kalır. Uygulamadan
// çıkınca da rehber hemen bekler; 45 sn içinde dönülmezse okuma biter ve 30 dk boyunca kaldığı yerden sürdürülebilir
// (konuşma izi, bulunanlar ve zamanlayıcılar telefonda durur, devam eden rehbere gider).
// Rehber araçlarla ekrana yazar, yakından bakmak ister, zamanlayıcı kurar (kahvenin soğuması), bulduğu
// sembolleri, kartları ve I Ching çizgilerini kaydeder, okuma bitince özet yazar. Ekranlar yalnız buradaki
// durumu okur ve yöntemleri çağırır.

import { PLATFORM, SURUM, WS } from "../cekirdek/ortam";
import type { Ayar } from "../cekirdek/depo";
import { b64, bekle, ilkBuyuk, jsonCoz } from "../cekirdek/yardimci";
import { titres, Uyanik, zamanBildirimiIptal, zamanBildirimiKur } from "../cekirdek/platform";
import { Kamera } from "./kamera";
import { hareketVar } from "./hareket";
import { hatAc, type Hat } from "./hat";
import { Ses } from "./ses";
import type { Kutu, YorumBolumu } from "./dayanak";
import { altigram, altigramOzeti, type Altigram, type Cizgi } from "./iching";
import { DESTE, kartAdi } from "./tarot";
import { fincanMi, type TurBilgisi } from "./turler";
import { rehberBul } from "./rehberler";
import { dil, t } from "../dil/dil";

export type Hal = "hazirlik" | "baglaniyor" | "canli" | "bekliyor" | "bitti";
export type Alt = "dinliyor" | "bakiyor" | "konusuyor";

export type Sembol = { ad: string; anlam?: string };
export type Kart = { kart: string; ters: boolean; pozisyon?: string };

/** Anlatılan yerin net fotoğraftaki karşılığı, fotoğrafın binde biriyle: avuçta çizginin noktaları [x, y], fincanda şeklin
 * kutusu [sol, üst, sağ, alt]. */
export type FotoYeri = { iz: [number, number][] } | { kutu: Kutu };

export type Sonuc = {
  kod: string;
  neden: string | null;
  sureDk: number;
  /** Okumanın fotoğrafı, JPEG (data: adresi): fincan ya da son kare. Yalnız telefonda saklanır. */
  kare: string | null;
  sonNot: string | null;
  /** Rehberin okuma sonunda yazdığı özet. */
  ozet: string | null;
  semboller: Sembol[];
  kartlar: Kart[];
  cizgiler: Cizgi[];
  /** Rehberin anlattığı yorum, bölüm bölüm. */
  bolumler: YorumBolumu[];
  /** Konuşma izinin sunucuya gidecek kısmı (defterde "bu okumaya devam et" için durur). */
  iz: string[];
};

/** Devam kaydının okumadan gelen kısmı (uygulama türü, rehberi, niyeti ve zamanı ekler). */
export type DevamAnlik = {
  iz: string[];
  semboller: Sembol[];
  kartlar: Kart[];
  cizgiler: Cizgi[];
  bolumler?: YorumBolumu[];
  ozet: string | null;
  zaman: { id: number; etiket: string; bitis: number }[];
  dk: number;
  bitti: boolean;
};

/** Kaldığın yerden devam: önceki okumanın izi, bulunanları, zamanlayıcıları ve süresi. araDk: aradan geçen süre. */
export type DevamTohumu = Omit<DevamAnlik, "bitti"> & { araDk: number };

export type OkumaBaglami = {
  cihaz: string;
  ayar: Ayar;
  kalanSn: number;
  /** Kullanıcının sorusu ya da niyeti (isteğe bağlı). */
  niyet: string;
  /** Doğum haritası ve günün göğü özeti (rehberin bildiği kişisel bağlam). */
  baglam: string;
  /** Rehberin hafızası: defterdeki önceki okumaların kısa notları (boşsa gönderilmez). */
  hafiza?: string;
  /** Tarot: tek kart ya da üçlü açılım. */
  acilim?: "tek" | "uclu";
  /** Uygulamanın çektiği kartlar ya da attığı paralar (kullanıcının destesi/parası yoksa). */
  cekilen?: Kart[];
  atilan?: Cizgi[];
  /** Okumanın rehberi (devamda öncekiyle aynı kalır); yoksa ayardaki rehber. */
  rehber?: string;
  /** El falı onayı verildi mi (sunucu el falını onaysız açmaz). */
  elOnay?: boolean;
  /** Kahve ve çay: kişi fincanının hazır olduğunu söyledi (rehber hazırlığı anlatmaz, net fotoğraf kendiliğinden çekilir). */
  fincanHazir?: boolean;
  /** Kaldığın yerden devam ediliyorsa önceki okumadan gelenler. */
  devam?: DevamTohumu;
  /** Devam kaydını telefona yazar: rehber katılınca, okuma sürerken ara ara, arka plana geçince ve bitince. */
  devamYaz?(x: DevamAnlik): void;
  kaydet(): void;
  bitti(s: Sonuc): void;
  notEkle(metin: string): void;
};

const SESSIZ_UYARI_MS = 180_000;
const SESSIZ_BEKLE_MS = 210_000;
const ARKA_PLAN_MS = 45_000;
/** Kişi rehberi bekletip kalktıysa okuma bu kadar sonra kapanır: ekran, kamera ve mikrofon saatlerce açık kalmasın. */
const MOLA_SON_MS = 600_000;
/** Rehber zamanlayıcı kurup beklemeye geçeceğini söyledikten sonra en geç bu kadar konuşur. */
const BEKLET_EN_GEC_MS = 15_000;
/** Zamanlayıcı beklemesinde sesle uyandırmak için gereken net konuşma. */
const ZAMAN_UYANDIR_MS = 600;

/** Telefonda çalışan zamanlayıcı. bitis: bitiş anı (ms), sn: toplam süre. */
export type Zamanlayici = { id: number; etiket: string; bitis: number; sn: number; bekle: boolean };
const ALTYAZI_UZUNLUK = 170;
/** Rehber yorumunu anlatırken altyazı kısa durur: fotoğraf, kartlar, çark ve sayılar görünsün. */
const ALTYAZI_KISA = 105;
/** Haritanın, günün göğünün ve yılın özeti sunucuya en çok bu kadar harfle gider (sunucunun sınırıyla aynı). */
const BAGLAM_BOYU = 3400;
/** Bir okumada saklanan yorum bölümü (devamlarla birlikte). */
const BOLUM_EN_COK = 24;
/** Net fotoğraf: uzun kenar ve sunucuya gidebilecek en uzun metin (base64); aşarsa daha küçük çekilir. */
const FOTO = { kenar: 1600, boy: 640_000 };
/** Deftere giden küçük fotoğraf (yalnız telefonda saklanır). */
const KARE = { kenar: 720, kalite: 0.72 };
/** Konuşma izinde en çok bu kadar satır durur; sunucuya giden özet adres boyuyla da sınırlıdır. */
const IZ_EN_COK = 24;
const IZ_ADRES_BOYU = 3600;
/** Ağ değişince bağlantı haber vermeden ölebilir: sunucu bu aralıkla yoklanır, bu kadar susarsa yeniden bağlanılır. */
const YOKLAMA_MS = 8000;
const KOPUK_MS = 20_000;
/** Kopan bağlantıda denemeler arası bekleme: sürmekte olan okuma 40 sn (asansör, tünel, kablosuz ağdan mobil ağa geçiş),
 *  hiç başlamamış olan ilk 5 denemeyle 19 sn beklenir. */
const TEKRAR_SN = [1.2, 2.4, 3.6, 5, 7, 9, 12];
/** Okuma sürerken devam kaydı en sık bu aralıkla yazılır. */
const DEVAM_YAZ_MS = 8000;

/** Uzun metnin sonunu cümle ya da kelime başından keser: "…the bird near the rim means news." */
export function altyaziKirp(metin: string, n = ALTYAZI_UZUNLUK): string {
  const t = metin.replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const son = t.slice(-n);
  const cumle = son.search(/[.!?]\s+\S/);
  if (cumle >= 0 && cumle < n * 0.6) return son.slice(cumle + 1).trim();
  const bosluk = son.indexOf(" ");
  return "…" + (bosluk >= 0 ? son.slice(bosluk + 1) : son);
}

const sayi = (n: unknown) => typeof n === "number" && n >= 0 && n <= 1000;
const nokta = (n: unknown): n is [number, number] => Array.isArray(n) && n.length === 2 && n.every(sayi);
/** Sunucunun bölümle gönderdiği yer; tanınmayan biçim atlanır (fotoğraf aydınlık kalır). */
function fotoYeriCoz(x: { iz?: unknown; kutu?: unknown }): FotoYeri | null {
  if (Array.isArray(x.iz) && x.iz.length >= 2 && x.iz.length <= 8 && x.iz.every(nokta)) return { iz: x.iz };
  if (Array.isArray(x.kutu) && x.kutu.length === 4 && x.kutu.every(sayi)) return { kutu: x.kutu as Kutu };
  return null;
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
  kod?: string;
  neden?: string;
  ad?: string;
  n?: number;
  metin?: string;
  sn?: number;
  etiket?: string;
  bekle?: boolean;
  anlam?: string;
  kart?: string;
  ters?: boolean;
  pozisyon?: string;
  deger?: number;
  an?: string;
  tip?: string;
  baslik?: string;
  yer?: string;
  konu?: string;
  sol?: boolean;
  iz?: unknown;
  kutu?: unknown;
  notlu?: boolean;
};

export class Okuma {
  readonly tur: TurBilgisi;
  /** Bu okumanın rehberi (okuma boyunca değişmez). */
  readonly rehberId: string;
  /** Kaldığın yerden devam eden okuma mı. */
  readonly devamMi: boolean;
  /** Kameraya gerek yok: harita, sayılar, uygulamanın çektiği kartlar ve attığı paralar (kişi isterse kamerayı açar). */
  readonly sesli: boolean;
  readonly kamera = new Kamera();
  private readonly b: OkumaBaglami;

  hal = $state<Hal>("hazirlik");
  alt = $state<Alt>("dinliyor");
  mikrofonAcik = $state(true);
  altyazi = $state("");
  not = $state<string | null>(null);
  uyari = $state<string | null>(null);
  kalan = $state(0);
  yakinSayim = $state(0);
  flas = $state(false);
  /** Masa kontrolü: ortalama parlaklık (0-255) ve mikrofon düzeyi (0-1) */
  isik = $state<number | null>(null);
  sesDuzeyi = $state(0);
  sesDuyuldu = $state(false);
  /** Rehber ilk kez bağlandı mı (hazırlık bitti mi) */
  basladi = $state(false);
  /** Ön kamerada önizleme aynalı gösterilir (rehbere giden kare aynalı değildir) */
  ayna = $state(true);
  /** Görüntü açık mı (sesli okumalar kamerasız başlar). */
  kameraAcik = $state(true);
  zamanlayicilar = $state<Zamanlayici[]>([]);
  /** Rehber bir zamanlayıcı bitene dek bekliyor (hal "bekliyor"). null ise sessizlik molası. */
  bekleme = $state<{ etiket: string; bitis: number } | null>(null);
  simdi = $state(Date.now());
  /** Okumada bulunanlar: semboller (fincan, yaprak), kartlar, I Ching çizgileri. */
  semboller = $state<Sembol[]>([]);
  kartlar = $state<Kart[]>([]);
  cizgiler = $state<Cizgi[]>([]);
  altigram = $state<Altigram | null>(null);
  ozet = $state<string | null>(null);
  /** Rehberin yorumu: hazırlanıyor ("yaziliyor") ya da anlatılıyor ("anlatiyor"). null: rehber kendi konuşuyor. */
  yorumHali = $state<"yaziliyor" | "anlatiyor" | null>(null);
  /** Anlatılan bölümler, en yeni sonda (devam eden okumada öncekilerle birlikte). */
  bolumler = $state<YorumBolumu[]>([]);
  /** Rehberin baktığı net fotoğraf (avuç, fincan). Yalnız bellekte durur, okuma bitince silinir. */
  foto = $state<string | null>(null);
  /** Şimdi anlatılan yerin fotoğraftaki karşılığı. Saklanmaz. */
  fotoYeri = $state<FotoYeri | null>(null);
  /** Uygulamanın çektiği kartlardan açılanlar: rehber anlatmaya başlayınca çevrilir. */
  private acilan = $state<string[]>([]);
  /** Fincan okunmaya hazır: kişi söyledi, soğuma süresi doldu ya da daha önce okundu. */
  fincanHazir = $state(false);
  /** Mola nedeni (zamanlayıcı beklemesi değilse): sessizlik ya da uygulamadan çıkma. */
  molaNedeni = $state<"sessiz" | "arka_plan" | null>(null);

  private ses: Ses | null = null;
  /** Konuşma izi: rehberin sözleri ve uygulama olayları (en yeni sonda). Yeniden bağlanan ya da devam eden
   * rehber nerede kalındığını buradan bilir. Kullanıcının sesi yazıya dökülmez. */
  private iz: string[] = [];
  private oncekiDk = 0;
  /** Devamın ilk bağlantısında rehbere aradan geçen dakika söylenir (selamlamadan "tekrar hoş geldin"). */
  private donusDk: number | null = null;
  private devamZ = 0;
  private ws: Hat | null = null;
  private hazir = false;
  private deneme = 0;
  /** Son kopuklukta sunucu modele bağlanamadığını bildirdi (yoğunluk): denemeler bitince kişiye internet değil yoğunluk söylenir. */
  private modelYogun = false;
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
  /** Kişinin sorduğu ek konu anlatılırken: o konunun bölümleri buna bağlanır. */
  private konu: string | null = null;
  /** Fincan: son net fotoğrafın küçüğü ve yorumu yapılan ilk fotoğrafın küçüğü (deftere giden). */
  private kucukFoto: string | null = null;
  private okunanFoto: string | null = null;
  private baslaT = 0;
  private araliklar: number[] = [];
  private kareZ = 0;
  private notZ = 0;
  private uyariZ = 0;
  private altyaziZ = 0;
  private kuyrukZ = 0;
  private gizliZ = 0;
  /** Saniye sayacının son işlediği an. Telefon arka plandaki uygulamayı uyutunca sayaçlar durur: çıkışın gerçek anı budur. */
  private saniyeT = 0;
  private cikisT = 0;
  /** Bağlantı uygulamadan çıkılmışken koptu: dönünce kurulur. */
  private disarida = false;
  /** Rehberin beklemeye geçtiği an. */
  private molaT = 0;
  private sessizUyarildi = false;
  private devamSes = 0;
  /** Bekleyen rehberi kişi geri çağırdı (bağlantı kurulana dek durur): rehber bir sözle karşılar, sessiz kalmaz. */
  private cagrildi = false;
  /** Sunucudan son ileti, son yoklama ve sunucunun yoklamaya yanıt verip vermediği. */
  private sonGelen = 0;
  private yoklamaT = 0;
  private nabizVar = false;
  private bitirildi = false;
  private zamanNo = 0;
  /** Rehberin kurduğu bekleyen zamanlayıcı: rehber sözünü bitirince beklemeye geçilir. */
  private bekletilecek: { z: Zamanlayici; t: number } | null = null;
  /** Yeniden bağlanırken sunucuya söylenecek, süresi dolan zamanlayıcı. */
  private uyandiran: string | null = null;
  /** Rehberin bağlantı adresinde giden zamanlayıcı haberi. */
  private soylenen: string | null = null;
  private readonly uyanik = new Uyanik();

  constructor(tur: TurBilgisi, b: OkumaBaglami) {
    this.tur = tur;
    this.b = b;
    this.rehberId = b.rehber ?? rehberBul(b.ayar.rehber).id;
    this.devamMi = !!b.devam;
    this.kalan = this.kalanBaz = b.kalanSn;
    this.sesli = !tur.kamera || !!b.cekilen?.length || b.atilan?.length === 6;
    this.kameraAcik = !this.sesli;
    if (b.cekilen?.length) this.kartlar = b.cekilen.map((k, i) => ({ ...k, pozisyon: k.pozisyon ?? (b.acilim === "uclu" ? ["past", "present", "future"][i] : "guidance") }));
    if (b.atilan?.length === 6) {
      this.cizgiler = b.atilan.slice();
      this.altigram = altigram(this.cizgiler);
    }
    const d = b.devam;
    if (d) {
      this.iz = d.iz.slice(-IZ_EN_COK);
      this.semboller = d.semboller.slice(0, 12);
      if (d.kartlar.length) this.kartlar = d.kartlar.slice(0, 10);
      if (d.cizgiler.length) {
        this.cizgiler = d.cizgiler.slice(0, 6);
        if (this.cizgiler.length === 6) this.altigram = altigram(this.cizgiler);
      }
      this.bolumler = (d.bolumler ?? []).slice(-BOLUM_EN_COK);
      this.ozet = d.ozet;
      // Önceki okumada anlatılan kartlar açık başlar; rehber kendi okuduysa hepsi açılmıştı.
      if (d.ozet || !this.bolumler.length) this.kartlariAc("hepsi");
      else for (const x of this.bolumler) if (x.kart) this.kartlariAc(x.kart);
      this.oncekiDk = Math.max(0, d.dk);
      this.donusDk = Math.max(0, Math.round(d.araDk));
      // Süresi dolmamış zamanlayıcılar aynı bildirim kimliğiyle sürer (silinirse telefonun bildirimi de silinir).
      const simdi = Date.now();
      this.zamanlayicilar = d.zaman
        .filter((z) => z.bitis > simdi + 3000)
        .slice(0, 3)
        .map((z) => ({ id: z.id, etiket: z.etiket, bitis: z.bitis, sn: Math.round((z.bitis - simdi) / 1000), bekle: false }));
      this.zamanNo = Math.max(0, ...d.zaman.map((z) => z.id));
      // Ara sırasında dolan zamanlayıcıyı (kahvenin soğuması gibi) dönen rehber bilir.
      if (!d.ozet) this.uyandiran = d.zaman.filter((z) => z.bitis <= simdi + 3000).at(-1)?.etiket ?? null;
    }
    this.fincanHazir = fincanMi(tur.id) && (!!b.fincanHazir || this.bolumler.length > 0 || (tur.id === "kahve" && !!this.uyandiran));
  }

  /** Bu okumanın rehberi. */
  get rehber() {
    return rehberBul(this.rehberId);
  }

  get kulaklik() {
    return this.b.ayar.kulaklik;
  }

  /** Kartın yüzü görünüyor mu. Kişinin kendi destesinden kaydedilen kart zaten açıktır. */
  acikMi(kart: string): boolean {
    return !this.b.cekilen?.length || this.acilan.includes(kart);
  }

  private kartlariAc(kart: string) {
    const yeni = kart === "hepsi" ? this.kartlar.map((k) => k.kart) : [kart];
    if (yeni.some((k) => !this.acilan.includes(k))) this.acilan = [...new Set([...this.acilan, ...yeni])];
  }

  /** Bir dokunuşun içinde çağrılmalı: iOS sesi ancak böyle açar. */
  sesiAc() {
    this.ses ??= new Ses();
  }

  /** Kamera ve mikrofon açılır, masa kontrolü başlar. Rehber henüz bağlı değildir. */
  async hazirla(video: HTMLVideoElement) {
    try {
      await this.kamera.ac(this.b.ayar.kamera, !this.sesli, this.tur.netFoto);
      if (this.bitirildi) return this.kamera.kapat();
      await this.kamera.bagla(video);
      this.ayna = this.kamera.yon === "user";
      this.sesiAc();
      this.ses!.onParca = (pcm, rms) => this.mikrofonParcasi(pcm, rms);
      this.ses!.onCalma = (c) => this.calma(c);
      this.ses!.mikrofonIste = () => this.kamera.sesYenile();
      // Telefon görüşmesi sesi kesti: rehber bekler, dakikalar işlemez.
      this.ses!.onSustu = () => this.beklemeyeAl(null, "arka_plan");
      await this.ses!.mikrofonBagla(this.kamera.akis!);
    } catch {
      this.bitir(
        this.sesli
          ? t("A voice reading needs microphone access. Allow it for Mantia in your phone's settings and try again.")
          : t("A live reading needs camera and microphone access. Allow both for Mantia in your phone's settings and try again."),
        "izin",
      );
      return;
    }
    void this.uyanik.iste();
    this.saniyeT = Date.now();
    this.araliklar.push(
      window.setInterval(() => {
        if (this.hal === "hazirlik" || this.hal === "bekliyor") this.isik = this.kamera.isik();
      }, 500),
      window.setInterval(() => this.saniye(), 1000),
      window.setInterval(() => void this.ses?.toparla(), 2000),
    );
  }

  /** Sesli okumada kamerayı açar (bir şey göstermek için). */
  async kameraAc() {
    if (this.kamera.videoVar) return;
    if (await this.kamera.videoAc(this.b.ayar.kamera)) {
      this.kameraAcik = true;
      this.ayna = this.kamera.yon === "user";
      this.sonIz = null;
    } else this.uyar(t("Couldn't turn on the camera."));
  }

  rehberiCagir() {
    if (this.hal !== "hazirlik") return;
    this.ses?.uyandir();
    titres("hafif");
    this.deneme = 0;
    this.baglan(this.devamMi);
  }

  devamEt() {
    // Arka plandayken bağlanılmaz (dakikalar işlemesin); uygulama öne gelince sürer.
    if (this.hal !== "bekliyor" || document.hidden) return;
    this.cagrildi = true;
    this.ses?.uyandir();
    this.bekleme = null;
    this.sonKonusma = Date.now();
    this.deneme = 0;
    this.baglan(true);
  }

  private baglan(devam: boolean) {
    if (this.bitirildi) return;
    this.disarida = false;
    this.hal = "baglaniyor";
    this.hazir = false;
    this.kapatKanal(false);
    const q = new URLSearchParams({
      cihaz: this.b.cihaz,
      tur: this.tur.id,
      devam: devam ? "1" : "0",
      platform: PLATFORM,
      surum: SURUM,
      dil: dil(),
      rehber: this.rehberId,
    });
    if (this.b.niyet.trim()) q.set("niyet", this.b.niyet.trim().slice(0, 240));
    if (this.b.baglam) q.set("baglam", this.b.baglam.slice(0, BAGLAM_BOYU));
    if (this.b.hafiza) q.set("hafiza", this.b.hafiza);
    if (this.tur.id === "el" && this.b.elOnay) q.set("el_onay", "1");
    if (this.fincanHazir) q.set("fincan", "hazir");
    if (this.tur.id === "tarot") q.set("acilim", this.b.acilim ?? "uclu");
    // Uygulamanın çektiği kartlar ve attığı paralar: rehber bunları okur (kendisi uydurmaz).
    if (this.b.cekilen?.length) q.set("cekilen", this.kartlar.map((k) => `${k.kart}:${k.ters ? 1 : 0}:${k.pozisyon ?? ""}`).join(","));
    if (this.altigram) q.set("heksagram", altigramOzeti(this.altigram));
    else if (this.cizgiler.length) q.set("cizgiler", this.cizgiler.join(""));
    // Yeniden bağlanan rehber bulunanları bilsin.
    if (devam && this.semboller.length) q.set("semboller", this.semboller.map((x) => x.ad).join(", ").slice(0, 400));
    if (devam && !this.b.cekilen?.length && this.kartlar.length) q.set("kartlar", this.kartlar.map((k) => `${k.kart}:${k.ters ? 1 : 0}:${k.pozisyon ?? ""}`).join(","));
    if (this.ozet) q.set("bitti", "1");
    if (this.uyandiran) q.set("uyandi", this.uyandiran);
    else if (this.cagrildi) q.set("cagri", "1");
    this.soylenen = this.uyandiran;
    // Yeniden bağlanan ya da devam eden rehber konuşmanın nerede kaldığını bilsin (kısa iz, yalnız rehberin sözleri ve olaylar).
    if (devam) {
      const iz = this.izOzeti();
      if (iz) q.set("ozet", iz);
      if (this.donusDk != null) q.set("dondu", String(this.donusDk));
    }
    // Yeniden bağlanan rehber çalışan zamanlayıcıları bilsin: "etiket|kalan_sn;…" (en çok 3).
    const zaman = this.zamanlayicilar
      .slice(0, 3)
      .map((z) => `${z.etiket.replace(/[|;]/g, " ")}|${Math.max(0, Math.round((z.bitis - Date.now()) / 1000))}`)
      .join(";");
    if (zaman) q.set("zaman", zaman);
    const ws = hatAc(`${WS}/api/canli?${q}`);
    this.ws = ws;
    this.sonGelen = Date.now();
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      this.sonGelen = Date.now();
      this.mesaj(e.data);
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
    if (typeof veri !== "string") return;
    let x: Olay;
    try {
      x = jsonCoz(veri);
    } catch {
      return;
    }
    switch (x.type) {
      case "response.output_audio.delta":
        if (!this.susturuldu && x.delta) this.ses?.cal(x.delta);
        break;
      case "mantia.nabiz":
        this.nabizVar = true;
        break;
      case "mantia.hazir":
        this.hazir = true;
        this.cagrildi = false;
        // Dolan zamanlayıcının haberi ancak rehber katılınca silinir; bağlantı kurulurken dolan şimdi söylenir.
        if (this.uyandiran && this.uyandiran !== this.soylenen) this.gonder({ type: "zaman", etiket: this.uyandiran });
        this.uyandiran = null;
        this.deneme = 0;
        this.modelYogun = false;
        this.kareMs = x.kare_ms || 2000;
        this.kareEsik = typeof x.kare_esik === "number" && x.kare_esik > 0 ? x.kare_esik : 0;
        this.kareMaxMs = Math.max(this.kareMs, x.kare_max_ms || 6000);
        this.sonIz = null; // yeni bağlantıda ilk kare hemen gider
        if (typeof x.kalan_sn === "number") this.kalan = this.kalanBaz = x.kalan_sn;
        this.kalanT = Date.now();
        this.baslaT ||= Date.now();
        this.basladi = true;
        this.donusDk = null;
        this.sonKonusma = Date.now();
        this.hal = "canli";
        this.alt = "dinliyor";
        this.kareDongusu();
        // Yorum yarıdayken bağlantı koptuysa rehber aynı fotoğrafa bakar: el ya da fincan yeniden istenmez.
        this.yorumHali = null;
        if (this.foto && !this.ozet) this.gonder({ type: "yakin", d: this.foto, devam: true });
        // Yazılı yorum yoksa rehber kartları kendi sırasıyla okur: hepsi açık durur.
        if (!x.notlu) this.kartlariAc("hepsi");
        // Rehber katıldı: bu okuma artık sürdürülebilir (önceki yarım okumanın kaydının yerine geçer).
        this.devamYazSimdi(false);
        // Bağlantı arka plandayken kurulduysa rehber hemen bekler (dakikalar işlemesin).
        if (document.hidden) this.beklemeyeAl(null, "arka_plan");
        break;
      case "response.created":
        this.yanitVar = true;
        this.susturuldu = false;
        this.yeniYanit = true;
        if (!this.ses?.caliyor) this.alt = "bakiyor";
        break;
      case "response.done":
        this.yanitVar = false;
        this.susturuldu = false;
        // Yanıtın tam yazısı ize girer; sonraki yanıt yeni yazıyla başlar.
        if (!this.yeniYanit && this.tamAltyazi) this.rehberSozu(this.tamAltyazi);
        this.yeniYanit = true;
        if (!this.ses?.caliyor) this.konusmaBitti(300);
        this.altyaziSil(9000);
        break;
      case "speech_started":
        if (this.ses?.caliyor && this.kulaklik) this.sesiKes();
        break;
      case "mantia.altyazi":
        this.altyaziEkle(x.d || "");
        break;
      case "mantia.arac":
        this.arac(x);
        break;
      case "mantia.yorum":
        this.yorum(x);
        break;
      case "mantia.uyari":
        // Süre uyarısı gösterilir; oturum yenilemesi sessizdir (uygulama 300 ms'de kaldığı yerden bağlanır).
        if (x.kota) this.uyar(t("Last 30 seconds of your live minutes."));
        break;
      case "mantia.durdu":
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
      if (this.bekletilecek && !this.yanitVar) this.bekletileniBeklet();
    }, ms);
  }

  /** Kullanıcı rehberin sözünü ekrandan kesti: sunucu da bilir (kesilen bölüm yinelenmez, kişiye konuşacak zaman kalır). */
  sozunuKes() {
    this.sesiKes();
    this.gonder({ type: "kesildi" });
  }

  /** Rehberin sesini keser. */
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
    if (this.hal === "bekliyor") {
      if (document.hidden) {
        this.devamSes = 0;
        return;
      }
      // Eller meşgulken sesle geri dönülür: 0,3 sn net konuşma yeter.
      const net = rms > Math.max(0.03, this.taban * 4);
      this.devamSes = net && this.mikrofonAcik ? this.devamSes + 100 : 0;
      if (this.devamSes >= (this.bekleme ? ZAMAN_UYANDIR_MS : 300)) this.devamEt();
      return;
    }
    if (!this.hazir || !this.mikrofonAcik || document.hidden) return;
    if (this.alt === "konusuyor" && !this.kulaklik) return; // yankı olmasın diye rehber konuşurken dinlemeyiz
    this.gonder({ type: "ses", d: b64(pcm) });
  }

  private kareDongusu() {
    clearTimeout(this.kareZ);
    const tur = () => {
      if (this.bitirildi || this.hal !== "canli") return;
      const konusuyor = Date.now() - this.sonKonusma < 2500;
      if (this.hazir && !document.hidden && !this.yakinSayim && this.kamera.videoVar) {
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

  /** Rehbere net bir fotoğraf: 3 sn geri sayım, çekim, flaş. */
  async yakindanBak() {
    if (this.yakinSayim || !this.hazir || this.hal !== "canli" || !this.kamera.videoVar) return;
    const not = this.not;
    this.bekleyenNot = null;
    clearTimeout(this.notZ);
    this.not = null;
    for (let i = 3; i > 0; i--) {
      this.yakinSayim = i;
      await bekle(800);
      if (this.bitirildi) return;
    }
    const foto = this.netFoto();
    this.yakinSayim = 0;
    this.flas = true;
    titres("hafif");
    window.setTimeout(() => (this.flas = false), 350);
    const goster = this.bekleyenNot ?? not;
    this.bekleyenNot = null;
    if (goster) this.notCiz(goster);
    if (foto) {
      if (this.tur.netFoto) this.foto = foto;
      if (this.tur.netFoto && !this.tur.kareSaklanmaz) this.kucukFoto = this.kamera.kare(KARE.kenar, KARE.kalite);
      this.gonder({ type: "yakin", d: foto });
      this.izEkle("- The person sent a sharp close-up photo.");
      // Rehber net fotoğrafı az önce gördü: sıradaki olağan kare yeniden hareket ya da süre bekler.
      this.sonIz = this.kareEsik > 0 ? this.kamera.iz() : null;
      this.sonKareT = Date.now();
    }
  }

  /** Rehbere gidecek net fotoğraf; çok yer tutarsa daha küçük çekilir (sunucunun boy sınırı). */
  private netFoto(): string | null {
    let k: string | null = null;
    for (const [kenar, kalite] of [[FOTO.kenar, 0.85], [1280, 0.82], [1280, 0.65]]) {
      k = this.kamera.kare(kenar, kalite);
      if (!k || k.length <= FOTO.boy) return k;
    }
    return k;
  }

  /** Rehberin yorumu: hazırlanıyor, sıradaki bölüm anlatılmaya başladı ya da yorum yazılamadı (rehber kendi okur). */
  private yorum(x: Olay) {
    if (x.an === "basladi") {
      this.yorumHali = "yaziliyor";
      this.fotoYeri = null;
    } else if (x.an === "yok") {
      this.yorumHali = null;
      this.kartlariAc("hepsi");
    } else if (x.an === "bolum" && x.metin) {
      const tip = x.tip === "ilk" || x.tip === "son" ? x.tip : "parca";
      if (tip === "ilk") this.konu = x.konu?.slice(0, 240) ?? null;
      const kisa = (y: string | undefined, n: number) => y?.replace(/\s+/g, " ").trim().slice(0, n) || undefined;
      const b: YorumBolumu = { tip, metin: x.metin.trim().slice(0, 1500) };
      const [baslik, anlam, yer] = [kisa(x.baslik, 60), kisa(x.anlam, 100), kisa(x.yer, 100)];
      if (baslik) b.baslik = ilkBuyuk(baslik);
      if (anlam) b.anlam = anlam;
      if (yer) b.yer = yer;
      if (x.kart === "hepsi" || (x.kart && DESTE.includes(x.kart))) b.kart = x.kart;
      if (this.konu) b.konu = this.konu;
      if (x.sol === true) b.sol = true;
      this.fotoYeri = fotoYeriCoz(x);
      this.okunanFoto ??= this.kucukFoto;
      if (this.fotoYeri && "kutu" in this.fotoYeri && this.okunanFoto && this.okunanFoto === this.kucukFoto) b.kutu = this.fotoYeri.kutu;
      if (b.kart || (tip === "son" && !this.konu)) this.kartlariAc(b.kart ?? "hepsi");
      if (tip === "son") this.konu = null;
      this.yorumHali = "anlatiyor";
      this.bolumler = [...this.bolumler, b].slice(-BOLUM_EN_COK);
      // Ekranda rehberin eski notu değil, şimdi anlattığı bölüm durur.
      clearTimeout(this.notZ);
      this.not = this.bekleyenNot = null;
      if (baslik) titres("hafif");
      this.devamYazGec();
    }
  }

  private arac(x: Olay) {
    if (x.ad === "yaz") {
      // Bölümün başlığı ekranda zaten duruyor (sunucu onu eski sürümler için ayrıca yazdırır).
      if (this.yorumHali === "anlatiyor" && x.metin && ilkBuyuk(x.metin) === this.bolumler.at(-1)?.baslik) return;
      this.notGoster(x.metin || "");
      if (x.metin) this.izEkle(`- Shown on screen: "${x.metin.slice(0, 120)}"`);
    } else if (x.ad === "yakin") void this.yakindanBak();
    else if (x.ad === "zamanlayici" && typeof x.sn === "number" && x.sn > 0) this.zamanlayiciKur(x.sn / 60, x.etiket || "", !!x.bekle, true);
    else if (x.ad === "sembol" && x.metin) this.sembolEkle(x.metin, x.anlam);
    else if (x.ad === "kart" && x.kart) this.kartEkle(x.kart, !!x.ters, x.pozisyon);
    else if (x.ad === "cizgi" && typeof x.deger === "number") this.cizgiEkle(x.deger);
    else if (x.ad === "bitti") {
      this.ozet = (x.metin || "").slice(0, 1200) || this.ozet;
      this.izEkle("- The reading was saved to the journal.");
      this.devamYazSimdi(false);
      titres("basari");
      // Bölüm bölüm anlatılan yorumda kapanış sözü ekrandadır, "kaydedildi" yazısı onun altında durur (Canli.svelte).
      if (!this.bolumler.length) this.notGoster(t("Your reading is saved. Ask anything else, or tap Finish."));
    }
  }

  private sembolEkle(ad: string, anlam?: string) {
    const a = ilkBuyuk(ad.trim().slice(0, 40));
    if (!a || this.semboller.some((s) => s.ad.toLowerCase() === a.toLowerCase())) return;
    this.semboller = [...this.semboller, { ad: a, ...(anlam ? { anlam: anlam.slice(0, 160) } : {}) }].slice(-12);
    this.izEkle(`- Symbol saved: ${a}${anlam ? ` (${anlam.slice(0, 100)})` : ""}.`);
    titres("hafif");
  }

  private kartEkle(kart: string, ters: boolean, pozisyon?: string) {
    if (!DESTE.includes(kart)) return;
    const diger = this.kartlar.filter((k) => k.kart !== kart);
    this.kartlar = [...diger, { kart, ters, ...(pozisyon ? { pozisyon: pozisyon.slice(0, 30) } : {}) }].slice(-10);
    this.izEkle(`- Card saved: ${kart}${ters ? " (reversed)" : ""}${pozisyon ? ` in the ${pozisyon.slice(0, 30)} position` : ""}.`);
    titres("hafif");
    this.notGoster(`${kartAdi(kart)}${ters ? ` (${t("reversed")})` : ""}`);
  }

  private cizgiEkle(deger: number) {
    if (![6, 7, 8, 9].includes(deger) || this.cizgiler.length >= 6) return;
    this.cizgiler = [...this.cizgiler, deger as Cizgi];
    this.izEkle(`- Line ${this.cizgiler.length} saved: ${deger}.`);
    titres("hafif");
    if (this.cizgiler.length === 6) {
      this.altigram = altigram(this.cizgiler);
      // Rehber altıgramı uydurmasın: numarası ve değişen çizgiler buradan gider.
      this.gonder({ type: "heksagram", metin: altigramOzeti(this.altigram) });
      this.izEkle(`- The app built the hexagram: ${altigramOzeti(this.altigram)}.`);
      titres("basari");
    }
  }

  /** Kullanıcı yanlış kaydedilen son çizgiyi siler. */
  cizgiGeriAl() {
    if (!this.cizgiler.length || this.b.atilan?.length) return;
    this.cizgiler = this.cizgiler.slice(0, -1);
    this.altigram = null;
    this.gonder({ type: "cizgi_sil", n: this.cizgiler.length });
    this.izEkle(`- The person removed the last line; ${this.cizgiler.length} saved now.`);
  }

  private notGoster(metin: string) {
    const m = String(metin).slice(0, 300);
    if (!m) return;
    this.sonNot = m;
    this.b.notEkle(m);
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
    this.altyazi = altyaziKirp(this.tamAltyazi, this.yorumHali ? ALTYAZI_KISA : ALTYAZI_UZUNLUK);
  }

  private altyaziSil(ms: number) {
    clearTimeout(this.altyaziZ);
    this.altyaziZ = window.setTimeout(() => (this.altyazi = ""), ms);
  }

  // ---------- zamanlayıcılar ----------

  /**
   * Zamanlayıcı kurar. Aynı adlı zamanlayıcı varsa yenisi onun yerine geçer.
   * bekle: rehber süre dolana dek beklesin (bağlantı kapanır, süre işlemez). Kullanıcı kurduysa hemen,
   * rehber kurduysa sözünü bitirince beklemeye geçilir.
   */
  zamanlayiciKur(dk: number, etiket: string, bekle: boolean, rehberden = false) {
    if (this.bitirildi || !(dk > 0)) return;
    const sn = Math.round(Math.min(dk, 24 * 60) * 60);
    const e = (etiket.trim() || t("Timer")).slice(0, 40);
    const eski = this.zamanlayicilar.find((x) => x.etiket === e);
    if (eski) void zamanBildirimiIptal(eski.id);
    const z: Zamanlayici = { id: ++this.zamanNo, etiket: e, bitis: Date.now() + sn * 1000, sn, bekle };
    this.zamanlayicilar = [...this.zamanlayicilar.filter((x) => x !== eski), z].sort((a, b) => a.bitis - b.bitis);
    this.simdi = Date.now();
    titres("hafif");
    void zamanBildirimiKur(z.id, new Date(z.bitis), t("Time's up"), `${e} · ${this.tur.ad()}`);
    if (!rehberden) this.gonder({ type: "zaman_kur", sn, etiket: e, bekle });
    this.izEkle(`- Timer "${e}" set for ${Math.round(sn / 60) || 1} min${bekle ? "; the guide waits until it ends" : ""}.`);
    if (!bekle) return;
    if (rehberden) this.bekletilecek = { z, t: Date.now() };
    else this.zamanlaBekle(z);
  }

  zamanlayiciSil(id: number) {
    const z = this.zamanlayicilar.find((x) => x.id === id);
    if (!z) return;
    this.zamanlayicilar = this.zamanlayicilar.filter((x) => x.id !== id);
    if (this.bekletilecek?.z.id === id) this.bekletilecek = null;
    void zamanBildirimiIptal(id);
    if (this.hal === "canli") this.gonder({ type: "zaman_sil", etiket: z.etiket });
    // Beklenen zamanlayıcı silindiyse beklemenin anlamı kalmadı: rehber geri gelir.
    if (this.hal === "bekliyor" && this.bekleme?.etiket === z.etiket) this.devamEt();
  }

  private bekletileniBeklet() {
    const b = this.bekletilecek;
    this.bekletilecek = null;
    if (b) this.zamanlaBekle(b.z);
  }

  private zamanlaBekle(z: Zamanlayici) {
    if (this.hal !== "canli" || !this.zamanlayicilar.some((x) => x.id === z.id)) return;
    this.beklemeyeAl({ etiket: z.etiket, bitis: z.bitis });
  }

  private zamanKontrol() {
    const simdi = Date.now();
    this.simdi = simdi;
    if (this.bekletilecek && simdi - this.bekletilecek.t > BEKLET_EN_GEC_MS && !this.ses?.caliyor) this.bekletileniBeklet();
    const biten = this.zamanlayicilar.filter((z) => z.bitis <= simdi);
    if (!biten.length) return;
    this.zamanlayicilar = this.zamanlayicilar.filter((z) => z.bitis > simdi);
    titres("basari");
    if (this.tur.id === "kahve") this.fincanHazir = true;
    for (const z of biten) {
      if (this.bekletilecek?.z.id === z.id) this.bekletilecek = null;
      this.notGoster(t("Time's up: {0}", z.etiket));
      if (this.hal === "canli") this.gonder({ type: "zaman", etiket: z.etiket });
      else if (this.hal === "baglaniyor") this.uyandiran = z.etiket;
      this.izEkle(`- The "${z.etiket}" timer ended.`);
    }
    const beklenen = this.bekleme && biten.find((z) => z.etiket === this.bekleme!.etiket);
    if (this.hal === "bekliyor" && beklenen) {
      this.uyandiran = beklenen.etiket;
      this.devamEt();
    }
  }

  private saniye() {
    const simdi = Date.now();
    const son = this.saniyeT;
    this.saniyeT = simdi;
    if (simdi - son > ARKA_PLAN_MS) return this.uzunCikis(son);
    if (this.hal === "bekliyor" && !this.bekleme && simdi - this.molaT > MOLA_SON_MS) return this.uzunCikis(this.molaT);
    this.zamanKontrol();
    if (!document.hidden) {
      void this.kamera.denetle();
      if (this.disarida) this.baglan(true); // dönüş haberi gelmediyse
    }
    this.baglantiYokla();
    if (this.hal !== "canli") return;
    this.kalan = Math.max(0, this.kalanBaz - (Date.now() - this.kalanT) / 1000);
    const sessiz = Date.now() - this.sonKonusma;
    const rehberSusuyor = this.alt !== "konusuyor";
    if (rehberSusuyor && sessiz > SESSIZ_UYARI_MS && !this.sessizUyarildi) {
      this.sessizUyarildi = true;
      this.uyar(t("It's been quiet for a while. I'll pause your guide in half a minute; just speak to bring them back."));
    }
    if (this.sessizUyarildi && sessiz < 5000) this.sessizUyarildi = false;
    if (rehberSusuyor && sessiz > SESSIZ_BEKLE_MS) this.beklemeyeAl();
  }

  /**
   * Rehber bekler: bağlantı kapanır (süre ve maliyet işlemez), kamera ve mikrofon açık kalır.
   * bekleme verilirse bir zamanlayıcı bekleniyor demektir; yoksa sessizlik molasıdır.
   */
  beklemeyeAl(bekleme: { etiket: string; bitis: number } | null = null, neden: "sessiz" | "arka_plan" = "sessiz") {
    if (this.hal !== "canli") return;
    this.bekleme = bekleme;
    this.molaNedeni = bekleme ? null : neden;
    clearTimeout(this.kareZ);
    this.sesiKes();
    this.hazir = false;
    this.kapatKanal(true);
    this.hal = "bekliyor";
    this.molaT = Date.now();
    this.uyari = null;
    this.sessizUyarildi = false;
    this.devamSes = 0;
  }

  private durdu(x: Olay) {
    const kod = x.kod || "";
    if (kod === "yenile") {
      this.ws = null; // eski kanalın kapanışı ikinci bir yeniden bağlanma başlatmasın
      window.setTimeout(() => !this.bitirildi && this.baglan(true), 300);
      return;
    }
    if (kod.startsWith("yukari") || kod === "sunucu" || kod === "acik_oturum") {
      this.ws = null;
      this.modelYogun = /^yukari_(0|402|429|5\d\d)$/.test(kod);
      this.kopukluk();
      return;
    }
    if (kod === "istemci_bitirdi" || kod === "istemci_kapatti") return;
    this.bitir(x.neden ? t(x.neden) : t("Your reading has ended."), kod);
  }

  private baglantiYokla() {
    if (!this.ws || (this.hal !== "canli" && this.hal !== "baglaniyor")) return;
    const simdi = Date.now();
    // Yoklamaya yanıt vermeyen sunucuda yalnız bağlanma süresi sınırlanır.
    if (simdi - this.sonGelen > KOPUK_MS && (this.nabizVar || this.hal === "baglaniyor")) {
      this.kapatKanal(false);
      this.kopukluk();
    } else if (simdi - this.yoklamaT >= YOKLAMA_MS) {
      this.yoklamaT = simdi;
      this.gonder({ type: "ping" });
    }
  }

  private kopukluk() {
    if (this.bitirildi || this.hal === "bekliyor") return;
    this.hazir = false;
    clearTimeout(this.kareZ);
    if (document.hidden) {
      // Android 15'ten beri sistem arkadaki uygulamanın ağını keser: orada denemek boşuna, dönünce hemen bağlanılır.
      this.disarida = true;
      this.deneme = 0;
      this.hal = "baglaniyor";
      return;
    }
    const sira = this.basladi ? TEKRAR_SN : TEKRAR_SN.slice(0, 5);
    if (this.deneme >= sira.length) {
      if (this.modelYogun) this.bitir(t("Live readings are very busy right now. Please try again in a few minutes."), "yogun");
      else this.bitir(t("Couldn't connect. Check your internet and try again."), "baglanti");
      return;
    }
    const sn = sira[this.deneme++];
    this.hal = "baglaniyor";
    window.setTimeout(() => !this.bitirildi && this.baglan(true), sn * 1000);
  }

  mikrofonDegistir() {
    this.mikrofonAcik = !this.mikrofonAcik;
    titres("hafif");
  }

  async kameraCevir() {
    if (!(await this.kamera.cevir())) this.uyar(t("Couldn't switch the camera."));
    this.sonIz = null; // yeni kameranın ilk karesi hemen gitsin
    this.ayna = this.kamera.yon === "user";
  }

  /** Uygulama arka plana geçti / öne geldi. */
  gorunurluk(gizli: boolean) {
    clearTimeout(this.gizliZ);
    if (this.bitirildi) return;
    if (gizli) {
      // Rehber hemen bekler: bağlantı kapanır, dakikalar durur. 45 sn içinde dönülmezse kamera ve mikrofon da
      // kapanır, okuma kaydedilir ve 30 dk boyunca kaldığı yerden sürdürülebilir.
      this.cikisT = this.saniyeT || Date.now();
      if (this.hal === "canli") this.beklemeyeAl(null, "arka_plan");
      this.devamYazSimdi(false);
      this.gizliZ = window.setTimeout(() => this.uzunCikis(this.cikisT), ARKA_PLAN_MS);
    } else {
      const cikis = this.cikisT;
      this.cikisT = 0;
      if (cikis && Date.now() - cikis > ARKA_PLAN_MS) return this.uzunCikis(cikis);
      void this.uyanik.iste();
      void this.ses?.toparla();
      if (this.disarida) this.baglan(true);
      // Arka plandayken biten zamanlayıcının rehberi şimdi gelir.
      if (this.hal === "bekliyor" && this.uyandiran) this.devamEt();
    }
  }

  /** Kişi uzun süre yok: okuma kaydedilir, kamera ve mikrofon kapanır, isterse kendisi sürdürür. Telefon uyurken `gizliZ`
   *  de durduğu için süreye dönüşte ve saniye sayacında da bakılır; yoksa saatler sonra kamera ve rehber kendiliğinden açılırdı. */
  private uzunCikis(son: number) {
    this.bitir(t("You were away, so I saved your reading and stopped your minutes. You can pick up where you left off for the next 30 minutes."), "arka_plan", son);
  }

  /** son: okumanın gerçekten bittiği an (uzun çıkışta uygulamadan çıkılan an). */
  bitir(neden: string | null, kod: string, son = Date.now()) {
    if (this.bitirildi) return;
    this.bitirildi = true;
    this.foto = null;
    const kare = this.defterFotosu();
    this.araliklar.forEach(clearInterval);
    [this.kareZ, this.notZ, this.uyariZ, this.altyaziZ, this.kuyrukZ, this.gizliZ].forEach(clearTimeout);
    // Konuşurken bitirildiyse yarım yanıt da ize girer.
    if (!this.yeniYanit && this.tamAltyazi) this.rehberSozu(this.tamAltyazi);
    this.yeniYanit = true;
    this.devamYazSimdi(true, son);
    // Zamanlayıcı bildirimleri silinmez: okuma bitse de süre dolunca telefon haber verir.
    this.bekleme = null;
    this.kapatKanal(true);
    this.ses?.kapat();
    this.kamera.kapat();
    this.uyanik.birak();
    this.b.kaydet();
    this.hal = "bitti";
    this.b.bitti({
      kod,
      neden,
      sureDk: this.baslaT ? Math.max(1, Math.round(this.toplamDk(son))) : 0,
      kare: kare ? `data:image/jpeg;base64,${kare}` : null,
      sonNot: this.sonNot,
      ozet: this.ozet,
      semboller: $state.snapshot(this.semboller) as Sembol[],
      kartlar: $state.snapshot(this.kartlar) as Kart[],
      cizgiler: $state.snapshot(this.cizgiler) as Cizgi[],
      bolumler: $state.snapshot(this.bolumler) as YorumBolumu[],
      iz: this.izOzeti().split("\n").filter(Boolean),
    });
  }

  /** Deftere girecek fotoğraf: fincanda yorumu yapılan net fotoğraf, ötekilerde okumanın son karesi. */
  private defterFotosu(): string | null {
    if (!this.baslaT || this.tur.kareSaklanmaz) return null;
    if (this.okunanFoto) return this.okunanFoto;
    // Devam eden okumada fincan yeniden gösterilmediyse defterdeki fotoğraf kalır.
    if (!this.kamera.videoVar || (this.tur.netFoto && this.devamMi)) return null;
    return this.kamera.kare(KARE.kenar, KARE.kalite);
  }

  // ---------- konuşma izi ve devam kaydı ----------

  /** Okumanın toplam süresi (dk): devamda öncekiyle birlikte. */
  private toplamDk(son = Date.now()) {
    return this.oncekiDk + (this.baslaT ? Math.max(0, son - this.baslaT) / 60000 : 0);
  }

  private izEkle(satir: string) {
    const s = satir.replace(/\s+/g, " ").trim();
    if (!s) return;
    this.iz.push(s);
    if (this.iz.length > IZ_EN_COK) this.iz.splice(0, this.iz.length - IZ_EN_COK);
    this.devamYazGec();
  }

  /** Rehberin bir yanıtı: uzunsa başı ve sonu kalır. */
  private rehberSozu(metin: string) {
    const m = metin.replace(/\s+/g, " ").trim();
    if (!m) return;
    const kisa = m.length > 260 ? `${m.slice(0, 110).trimEnd()} … ${m.slice(-140).trimStart()}` : m;
    this.izEkle(`- Guide: "${kisa}"`);
  }

  /** Sunucuya giden iz: en yeni en çok 14 satır; adreste (URL kodlu) 3600 baytı geçmez. */
  izOzeti(): string {
    const satirlar: string[] = [];
    let boy = 0;
    for (let i = this.iz.length - 1; i >= 0 && satirlar.length < 14; i--) {
      const n = encodeURIComponent(this.iz[i]).length + 3;
      if (boy + n > IZ_ADRES_BOYU) break;
      satirlar.unshift(this.iz[i]);
      boy += n;
    }
    return satirlar.join("\n");
  }

  private devamYazGec() {
    if (!this.b.devamYaz || this.devamZ || this.bitirildi) return;
    this.devamZ = window.setTimeout(() => {
      this.devamZ = 0;
      if (!this.bitirildi) this.devamYazSimdi(false);
    }, DEVAM_YAZ_MS);
  }

  /** Rehber hiç katılmadıysa yazılmaz: sürdürülecek bir şey yoktur (varsa önceki yarım okumanın kaydı kalır). */
  private devamYazSimdi(bitti: boolean, son = Date.now()) {
    clearTimeout(this.devamZ);
    this.devamZ = 0;
    if (!this.b.devamYaz || !this.baslaT) return;
    this.b.devamYaz({
      iz: this.iz.slice(),
      semboller: $state.snapshot(this.semboller) as Sembol[],
      kartlar: $state.snapshot(this.kartlar) as Kart[],
      cizgiler: $state.snapshot(this.cizgiler) as Cizgi[],
      ...(this.bolumler.length ? { bolumler: $state.snapshot(this.bolumler) as YorumBolumu[] } : {}),
      ozet: this.ozet,
      zaman: this.zamanlayicilar.map((z) => ({ id: z.id, etiket: z.etiket, bitis: z.bitis })),
      dk: Math.round(this.toplamDk(son) * 10) / 10,
      bitti,
    });
  }
}
