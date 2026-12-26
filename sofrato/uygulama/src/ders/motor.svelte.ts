// Ders motoru: canlı dersin bütün hâlleri tek yerde.
//
//   hazırlık ──Şefi çağır──▶ bağlanıyor ──hazır──▶ canlı ──sessizlik / bekleyen zamanlayıcı──▶ bekliyor
//                                  ▲  │kopukluk (3-8 deneme)      │  konuşunca / Şefi çağır / süre dolunca
//                                  └──┴─────────────────────────────┘
//   her hâlden ──bitir──▶ bitti
//
// Bekliyor hâlinde bağlantı kapalıdır: süre ve model maliyeti işlemez, kamera ve mikrofon açık kalır.
// Zamanlayıcılar telefonda çalışır; şef kurar (sofrato.arac zamanlayici) ya da kullanıcı kurar
// (sunucuya zaman_kur gider). Süre dolunca canlıysa sunucuya zaman gider, şef bekliyorsa uyandi ile
// yeniden bağlanılır. Elle verilen molada ses ve süre sonu şefi çağırmaz, yalnız Devam et çağırır.
//
// Kaldığı yerden devam: sunucu şefin sözlerini ve uygulama olaylarını (sofrato.iz) telefona da yollar;
// telefon bunları tarifin ilerlemesinde saklar (iz, 24 saat). Her yeniden bağlanmada ve aynı tarife
// dönüşte bu iz ozet olarak gider, şef konuşulanı hatırlar. Uygulama arka plana geçince şef hemen
// beklemeye alınır (süre işlemez); 45 sn'de dönülmezse pişirme duraklatılır (telefon uygulamayı uyutmuşsa
// dönüş anında), dönüşte tek dokunuşla iz sürer.
// Şefin hafızası (notlar ve defter özeti) DersBaglami'ndan gelir; şef hatirla ile not ekler.

import { PLATFORM, SURUM, WS } from "../cekirdek/ortam";
import type { Ayar, Ilerleme } from "../cekirdek/depo";
import { b64, bekle } from "../cekirdek/yardimci";
import { titres, Uyanik, zamanBildirimiIptal, zamanBildirimiKur } from "../cekirdek/platform";
import { yasDenetle, yasMesaji } from "../cekirdek/yas";
import { ACIL, ACIL_SN, adimsizMi, type Tarif } from "../icerik/tipler";
import { profilGonder, type Profil } from "../icerik/profil";
import { Kamera } from "./kamera";
import { hareketVar } from "./hareket";
import { Ses } from "./ses";

import { dil, t } from "../dil/dil";
import { olcuSistemi } from "../icerik/olcu";
import { sefBul } from "../icerik/sefler";
import { adimFoto } from "../icerik/gorseller";
import { izEkle, izGecerli, izOzeti } from "../icerik/hafiza";
export type Hal = "hazirlik" | "baglaniyor" | "canli" | "bekliyor" | "bitti";
type Mola = "sessiz" | "arka_plan" | "ses" | "elle";
export type Alt = "dinliyor" | "bakiyor" | "konusuyor";

export type Sonuc = {
  kod: string;
  neden: string | null;
  sureDk: number;
  ilerlenen: number;
  tarifBitti: boolean;
  /** Son karenin JPEG'i (data: adresi); yalnız telefonda saklanır. */
  kare: string | null;
  sonNot: string | null;
  /** Ücretsiz deneme günlük sınıra takıldı ama şef parası ödenmiş süreye açık (sunucu söyler). */
  odemeli?: boolean;
};

export type DersBaglami = {
  cihaz: string;
  ayar: Ayar;
  /** Tarifin kayıttaki (reaktif) ilerlemesi */
  ilerleme: Ilerleme;
  kalanSn: number;
  /** Kaç kişilik pişiriliyor (tarifte kişi yoksa 0). */
  kisi: number;
  /** Mutfak profili: şef diyete, kaçınılan malzemelere ve seviyeye göre konuşur. */
  profil?: Profil;
  kaydet(): void;
  bitti(s: Sonuc): void;
  notEkle(metin: string, adim: number | null): void;
  /** Şefin hafızası açık mı (kapalıysa hafıza gitmez, şef not alamaz). */
  hafizaAcik(): boolean;
  /** Şefe giden hafıza metni (notlar ve son pişirmeler); boş olabilir. */
  hafiza(): string;
  /** Şefin aldığı notu kaydeder; eklendiyse true (boş ya da aynısı varsa false). */
  hatirla(not: string): boolean;
  /** Şef bağlanmayı beklemeden çağrılsın (duraklatılan pişirmeye dönüş). */
  hemen?: boolean;
};

const SESSIZ_UYARI_MS = 180_000;
const SESSIZ_BEKLE_MS = 210_000;
const ARKA_PLAN_MS = 45_000;
/** Mola ya da hazırlık bu kadar sürerse kalkıp gidilmiştir: ekran, kamera ve mikrofon saatlerce açık kalmasın, pişirme
 *  duraklar. Sessizce pişirip sesle dönen de olur, onun için uzundur. Şefin dönüp bakacağı zamanlayıcı en çok MOLA_ZAMAN_MS
 *  içinde doluyorsa beklenir; daha uzunda telefonun bildirimi haber verir. */
const MOLA_SON_MS = 30 * 60_000;
const MOLA_ZAMAN_MS = 120 * 60_000;
/** Telefon sesi bu kadar kesik kalırsa (görüşme sürüyordur) şef beklemeye alınır, süre işlemez. */
const SES_BEKLE_MS = 20_000;
/** Bağlantı bu aralıkla yoklanır; karşıdan KOPUK_MS boyunca hiçbir şey gelmezse ölmüş sayılır (tünel, ağ değişimi). */
const YOKLA_MS = 8000;
export const KOPUK_MS = 20_000;
/** Ağ yeni dönerken başlayan deneme takılı kalabiliyor: henüz açılmamış bağlantı bu kadar beklenir, sonra yenisi denenir. */
export const ACILMA_MS = 10_000;
/** Kopan bağlantı bu aralıklarla (sn) yeniden denenir. Şef hiç bağlanmadıysa yalnız ilk üçü: hata çabuk görünsün. */
const TEKRAR_SN = [1.2, 2.4, 3.6, 5, 6, 7, 8, 8];
/** Şef zamanlayıcı kurup beklemeye geçeceğini söyledikten sonra en geç bu kadar konuşur. */
const BEKLET_EN_GEC_MS = 15_000;
/** Zamanlayıcı beklemesinde sesle uyandırmak için gereken net konuşma (mutfak gürültüsü yüzünden uzun). */
const ZAMAN_UYANDIR_MS = 600;

/** Telefonda çalışan zamanlayıcı. bitis: bitiş anı (ms), sn: toplam süre. */
export type Zamanlayici = { id: number; etiket: string; bitis: number; sn: number; bekle: boolean };
const ALTYAZI_UZUNLUK = 170;

/** Uzun metnin sonunu cümle ya da kelime başından keser: "…soğanı pembeleşene kadar kavur." */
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
  acil?: boolean;
  kod?: string;
  neden?: string;
  ad?: string;
  n?: number;
  metin?: string;
  sn?: number;
  etiket?: string;
  bekle?: boolean;
  satir?: string;
  not?: string;
  odemeli?: boolean;
};

/** Konuşma izi kayda en çok bu aralıkla yazılır (bitişte hemen). */
const IZ_YAZ_MS = 8000;

export class Ders {
  readonly tarif: Tarif;
  readonly kamera = new Kamera();
  private readonly b: DersBaglami;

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
  /** Şef ilk kez bağlandı mı (hazırlık bitti mi) */
  basladi = $state(false);
  /** Ön kamerada önizleme aynalı gösterilir (şefe giden kare aynalı değildir) */
  ayna = $state(true);
  /** Çalışan zamanlayıcılar, en yakın biten önce. Biten listeden çıkar. */
  zamanlayicilar = $state<Zamanlayici[]>([]);
  /** Şef bir zamanlayıcı bitene dek bekliyor (hal "bekliyor"). null ise mola türüne bakılır. */
  bekleme = $state<{ etiket: string; bitis: number } | null>(null);
  /** Geri sayımlar için saniyede bir güncellenen zaman. */
  simdi = $state(Date.now());
  /** Elle durdurulmuşken süresi dolan zamanlayıcılar: mola ekranında Devam et'e dek yazılı kalır. */
  dolanlar = $state<string[]>([]);
  /** Zamanlayıcı dışında bekleme nedeni. */
  mola = $state<Mola | null>(null);
  /** Bu tarifte yakın zamanda şefle konuşuldu: şef kaldığı yerden sürdürür. */
  kaldigiYer = $state(false);
  /** Şefin az önce aldığı not (kısa süre gösterilir). */
  hatirlandi = $state<string | null>(null);
  /** Şefin ekranda açtığı gösterim fotoğrafı: n adım sırası, s her açışta artar (aynı adımı yeniden açabilsin). */
  gosterim = $state<{ n: number; s: number } | null>(null);

  private ses: Ses | null = null;
  private ws: WebSocket | null = null;
  private hazir = false;
  private deneme = 0;
  private sonGelen = 0;
  private yoklamaT = 0;
  /** Sunucu yoklamayı yanıtlıyor (0.16.1 ve sonrası). */
  private yanitliyor = false;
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
  private baslaT = 0;
  private readonly baslangicTamam: number;
  private araliklar: number[] = [];
  private kareZ = 0;
  private notZ = 0;
  private uyariZ = 0;
  private altyaziZ = 0;
  private kuyrukZ = 0;
  private gizliZ = 0;
  private sessizUyarildi = false;
  private devamSes = 0;
  private bitirildi = false;
  private zamanNo = 0;
  /** Şefin kurduğu bekleyen zamanlayıcı: şef sözünü bitirince beklemeye geçilir. */
  private bekletilecek: { z: Zamanlayici; t: number } | null = null;
  /** Yeniden bağlanırken sunucuya söylenecek, süresi dolan zamanlayıcı. */
  private uyandiran: string | null = null;
  /** Bağlantı yokken süresi dolan zamanlayıcılar: ilki bir sonraki bağlantıyla, kalanı şef hazır olunca söylenir. */
  private bitenler: string[] = [];
  /** Bir sonraki bağlantıda şefe "kaç dakika sonra dönüldü" söylenir; şef ilk sözünü bitirince silinir. */
  private dondu: number | null = null;
  /** Ara verilmedi, telefonun interneti kısa süre koptu: şef dönünce bunu söyler. */
  private koptu = false;
  /** Şef bu pişirmede en az bir sözünü bitirdi (sesli: bu bağlantıda sesi geldi). Karşılaması yarıda kesilen şef yeniden
   *  bağlanınca susup beklemez, baştan karşılar. */
  private konustu = false;
  private sesli = false;
  /** Uygulamanın arka plana geçtiği an (arka plan molası). */
  private araT = 0;
  /** Molanın ya da hazırlığın başladığı an (MOLA_SON_MS). */
  private molaT = 0;
  /** Uygulamadan çıkılan an; dönünce sıfırlanır. */
  private cikisT = 0;
  /** Bağlantı uygulamadan çıkılmışken koptu: dönünce kurulur. */
  private disarida = false;
  private tekrarZ = 0;
  /** Saniye sayacının son işlediği an. Telefon uygulamayı uyutunca sayaç durur: iOS çıkışı ancak dönüşte haber
   *  verse de ne zaman çıkıldığı buradan bilinir. */
  private saniyeT = 0;
  private izYazZ = 0;
  private izYazT = 0;
  private hatirlaZ = 0;
  private readonly uyanik = new Uyanik();

  constructor(tarif: Tarif, b: DersBaglami) {
    this.tarif = tarif;
    this.b = b;
    // Acil şefte sayaç kalan canlı şef süresini değil, 3 dakikalık kurtarma süresini gösterir.
    this.kalan = this.kalanBaz = tarif.acil ? Math.min(b.kalanSn, ACIL_SN) : b.kalanSn;
    this.baslangicTamam = b.ilerleme.tamam.length;
    const il = b.ilerleme;
    const simdi = Date.now();
    if (izGecerli(il, simdi)) {
      this.kaldigiYer = true;
      this.dondu = Math.max(0, Math.round((simdi - il.izT!) / 60000));
    } else if (il.iz || il.izT) {
      delete il.iz;
      delete il.izT;
    }
    // Önceki pişirmeden kalan zamanlayıcılar geri gelir (telefon bildirimleri zaten kurulu). Arada süresi
    // dolan varsa şef ilk bağlantıda onu kontrol eder.
    const zamanlar = il.zaman ?? [];
    delete il.zaman;
    for (const z of zamanlar) this.zamanNo = Math.max(this.zamanNo, z.id);
    if (this.kaldigiYer) {
      const biten = zamanlar.filter((z) => z.bitis <= simdi).sort((a, c) => c.bitis - a.bitis)[0];
      if (biten) this.uyandiran = biten.etiket;
    }
    this.zamanlayicilar = zamanlar
      .filter((z) => z.bitis > simdi + 1000)
      .map((z) => ({ id: z.id, etiket: z.etiket, bitis: z.bitis, sn: Math.round((z.bitis - simdi) / 1000), bekle: false }))
      .sort((a, c) => a.bitis - c.bitis);
  }

  get ilerleme() {
    return this.b.ilerleme;
  }
  /** Adımsız oturum: serbest pişirme ya da acil şef. */
  get serbest() {
    return adimsizMi(this.tarif);
  }
  get acil() {
    return this.tarif.id === ACIL;
  }
  get kulaklik() {
    return this.b.ayar.kulaklik;
  }
  get kisi() {
    return this.b.kisi;
  }

  /** Bir dokunuşun içinde çağrılmalı: iOS sesi ancak böyle açar. */
  sesiAc() {
    this.ses ??= new Ses();
  }

  /** Kamera ve mikrofon açılır, masa kontrolü başlar. Şef henüz bağlı değildir. */
  async hazirla(video: HTMLVideoElement) {
    try {
      await (this.izin = this.kamera.ac(this.b.ayar.kamera));
      if (this.bitirildi) return this.kamera.kapat();
      await this.kamera.bagla(video);
      this.ayna = this.kamera.yon === "user";
      this.sesiAc();
      this.ses!.onParca = (pcm, rms) => this.mikrofonParcasi(pcm, rms);
      this.ses!.onCalma = (c) => this.calma(c);
      this.ses!.mikrofonAc = () => this.kamera.mikrofonYenile();
      await this.ses!.mikrofonBagla(this.kamera.akis!);
    } catch {
      this.bitir(t("Kamera ve mikrofon izni olmadan canlı şef başlamaz. Telefonun ayarlarından Sofrato'ya kamera ve mikrofon izni verip tekrar dene."), "izin");
      return;
    }
    void this.uyanik.iste();
    this.saniyeT = this.molaT = Date.now();
    this.araliklar.push(
      window.setInterval(() => {
        if (this.hal === "hazirlik" || this.hal === "bekliyor") this.isik = this.kamera.isik();
      }, 500),
      window.setInterval(() => this.saniye(), 1000),
      window.setInterval(() => this.sesBekcisi(), 2000),
    );
    // Duraklatılan pişirmeye dönüşte masa kontrolü beklenmez: şef hemen kaldığı yerden sürdürür.
    if (this.b.hemen && !document.hidden) void this.sefiCagir();
  }

  /** Kamera ve mikrofon izni: pencere yanıtlanana kadar bekler. */
  private izin: Promise<unknown> = Promise.resolve();

  async sefiCagir() {
    if (this.hal !== "hazirlik") return;
    this.ses?.uyandir();
    titres("hafif");
    this.hal = "baglaniyor";
    // Mağaza 18 yaş altı diyorsa (ya da yaşı paylaşmadıysa) şefe hiç bağlanılmaz.
    const yas = await yasDenetle();
    if (this.bitirildi) return;
    if (yas !== "serbest") return this.bitir(yasMesaji(yas), `yas_${yas}`);
    // İzin penceresi açıkken bağlanılmaz: şef görmeden ve duymadan süre işlemesin. İzin verilmezse hazirla() dersi bitirir.
    await this.izin.catch(() => {});
    if (this.bitirildi) return;
    this.deneme = 0;
    this.baglan();
  }

  durdur() {
    if (!this.basladi) return;
    // Şef zaten beklerken (zamanlayıcı ya da sessizlik) de durdurulabilir: ses ve süre sonu artık çağırmaz.
    if (this.hal === "bekliyor") {
      this.bekleme = null;
      this.mola = "elle";
      this.devamSes = 0;
      return;
    }
    if (this.hal !== "canli" && this.hal !== "baglaniyor") return;
    clearTimeout(this.tekrarZ);
    this.disarida = false;
    this.bekletilecek = null;
    this.molaBaslat(null, "elle");
  }

  devamEt() {
    if (this.hal !== "bekliyor") return;
    this.ses?.uyandir();
    // Uygulamadan bir dakikadan uzun çıkıldıysa (ya da görüşme sürdüyse) şef "tekrar hoş geldin" der, nerede kalındığını hatırlatır;
    // kısa arada sessizce kaldığı yerden sürer.
    if (this.mola === "elle" && Date.now() - this.molaT > 60_000) {
      this.dondu = Math.round((Date.now() - this.molaT) / 60_000);
      this.koptu = false;
    } else if ((this.mola === "arka_plan" || this.mola === "ses") && this.araT) {
      const dk = Math.round((Date.now() - this.araT) / 60000);
      if (dk >= 1) this.dondu = dk;
    }
    this.araT = 0;
    this.bekleme = null;
    this.mola = null;
    this.dolanlar = [];
    this.sonKonusma = Date.now();
    this.deneme = 0;
    this.baglan();
  }

  private baglan() {
    if (this.bitirildi) return;
    // Bu pişirmede ya da bu tarifte yakın zamanda konuşulduysa şef baştan başlamaz: iz ve ara süresiyle bağlanır.
    const devam = this.konustu || this.kaldigiYer || (this.dondu ?? 0) >= 1;
    clearTimeout(this.tekrarZ);
    this.disarida = false;
    this.sesli = false;
    this.hal = "baglaniyor";
    this.hazir = false;
    this.kapatKanal(false);
    const q = new URLSearchParams({
      cihaz: this.b.cihaz,
      tarif: this.tarif.id,
      adim: String(this.ilerleme.adim),
      devam: devam ? "1" : "0",
      platform: PLATFORM,
      surum: SURUM,
      dil: dil(),
      olcu: olcuSistemi(),
      sef: sefBul(this.b.ayar.sef).id,
      // Bu sürüm şefin açtırdığı gösterim fotoğrafını kendisi büyütür; eski sürümde şef küçük fotoğrafa dokunmayı söyler.
      gosterim: "1",
    });
    if (this.b.kisi > 0) q.set("kisi", String(this.b.kisi));
    if (this.tarif.acil) q.set("sorun", this.tarif.acil);
    if (this.tarif.sofra) {
      // Sofra: sunucu adımları bu plandan kurar (sıra iki yanda aynı), servis saatini ve kişi sayısını şefe söyler.
      q.set("sofra", this.tarif.sofra.plan);
      q.set("servis", this.tarif.sofra.servis);
      q.set("kisi", String(this.tarif.sofra.kisi));
    }
    for (const [k, v] of Object.entries(profilGonder(this.b.profil) ?? {})) q.set(k, v);
    this.uyandiran ??= this.bitenler.shift() ?? null;
    if (this.uyandiran) q.set("uyandi", this.uyandiran);
    if (devam) {
      const ozet = izOzeti(this.ilerleme.iz);
      if (ozet) q.set("ozet", ozet);
      if (this.dondu != null) q.set("dondu", String(this.dondu));
      if (this.koptu) q.set("koptu", "1");
    }
    if (this.b.hafizaAcik()) {
      const h = this.b.hafiza();
      if (h) q.set("hafiza", h);
      q.set("hatirla", "1");
    }
    // Yeniden bağlanan şef çalışan zamanlayıcıları bilsin: "etiket|kalan_sn;…" (en çok 3).
    const zaman = this.zamanlayicilar
      .slice(0, 3)
      .map((z) => `${z.etiket.replace(/[|;]/g, " ")}|${Math.max(0, Math.round((z.bitis - Date.now()) / 1000))}`)
      .join(";");
    if (zaman) q.set("zaman", zaman);
    const ws = new WebSocket(`${WS}/api/canli?${q}`);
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
        this.sesli = true;
        if (!this.susturuldu && x.delta) this.ses?.cal(x.delta);
        break;
      case "sofrato.nabiz":
        this.yanitliyor = true;
        break;
      case "sofrato.hazir":
        this.hazir = true;
        this.deneme = 0;
        this.kareMs = x.kare_ms || 2000;
        this.kareEsik = typeof x.kare_esik === "number" && x.kare_esik > 0 ? x.kare_esik : 0;
        this.kareMaxMs = Math.max(this.kareMs, x.kare_max_ms || 6000);
        this.sonIz = null; // yeni bağlantıda ilk kare hemen gider
        if (typeof x.kalan_sn === "number") this.kalan = this.kalanBaz = this.tarif.acil ? Math.min(x.kalan_sn, ACIL_SN) : x.kalan_sn;
        this.kalanT = Date.now();
        this.baslaT ||= Date.now();
        this.basladi = true;
        this.sonKonusma = Date.now();
        this.hal = "canli";
        this.alt = "dinliyor";
        this.mola = null;
        for (const etiket of this.bitenler.splice(0)) this.gonder({ type: "zaman", etiket });
        this.kareDongusu();
        // Bağlantı kurulurken uygulamadan çıkıldıysa şef hemen beklemeye geçer (süre işlemesin).
        if (document.hidden) this.arkaPlanMolasi();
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
        if (this.sesli) {
          this.konustu = true;
          this.dondu = null;
          this.koptu = false;
          this.uyandiran = null;
        }
        if (!this.ses?.caliyor) this.konusmaBitti(300);
        this.altyaziSil(9000);
        break;
      case "speech_started":
        if (this.ses?.caliyor && this.kulaklik) this.sesiKes();
        break;
      case "sofrato.altyazi":
        this.altyaziEkle(x.d || "");
        break;
      case "sofrato.arac":
        this.arac(x);
        break;
      case "sofrato.iz":
        if (x.satir) this.izYaz(x.satir);
        break;
      case "sofrato.uyari":
        // Süre uyarısı gösterilir; oturum yenilemesi sessizdir (uygulama 300 ms'de kaldığı yerden bağlanır).
        if (x.kota) this.uyar(t("Canlı şef sürenin son 30 saniyesi."));
        else if (x.acil) this.uyar(t("Acil şefin son 30 saniyesi."));
        break;
      case "sofrato.durdu":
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

  /** Şefin sözünü keser. */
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
      if (document.hidden || this.mola === "elle") return;
      // Eller meşgulken sesle geri dönülür: 0,3 sn net konuşma yeter.
      const net = rms > Math.max(0.03, this.taban * 4);
      this.devamSes = net && this.mikrofonAcik ? this.devamSes + 100 : 0;
      if (this.devamSes >= (this.bekleme ? ZAMAN_UYANDIR_MS : 300)) this.devamEt();
      return;
    }
    if (!this.hazir || !this.mikrofonAcik || document.hidden) return;
    if (this.alt === "konusuyor" && !this.kulaklik) return; // yankı olmasın diye şef konuşurken dinlemeyiz
    this.gonder({ type: "ses", d: b64(pcm) });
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

  /** Şefe işin net bir fotoğrafı: 3 sn geri sayım, çekim, flaş. */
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
    titres("hafif");
    window.setTimeout(() => (this.flas = false), 350);
    const goster = this.bekleyenNot ?? not;
    this.bekleyenNot = null;
    if (goster) this.notCiz(goster);
    if (foto) {
      this.gonder({ type: "yakin", d: foto });
      // Şef net fotoğrafı az önce gördü: sıradaki olağan kare yeniden hareket ya da süre bekler.
      this.sonIz = this.kareEsik > 0 ? this.kamera.iz() : null;
      this.sonKareT = Date.now();
    }
  }

  private arac(x: Olay) {
    if (x.ad === "adim" && typeof x.n === "number") this.adimaGec(x.n, true);
    else if (x.ad === "yaz") this.notGoster(x.metin || "");
    else if (x.ad === "yakin") void this.yakindanBak();
    else if (x.ad === "gosterim" && typeof x.n === "number") {
      if (adimFoto(this.tarif, x.n)) this.gosterim = { n: x.n, s: (this.gosterim?.s ?? 0) + 1 };
    }
    else if (x.ad === "zamanlayici" && typeof x.sn === "number" && x.sn > 0) this.zamanlayiciKur(x.sn / 60, x.etiket || "", !!x.bekle, true);
    else if (x.ad === "hatirla" && x.not) {
      if (this.b.hatirla(x.not)) {
        this.hatirlandi = x.not;
        clearTimeout(this.hatirlaZ);
        this.hatirlaZ = window.setTimeout(() => (this.hatirlandi = null), 7000);
      }
    } else if (x.ad === "tarif_bitti") {
      const il = this.ilerleme;
      this.tarif.adimlar.forEach((_, i) => il.tamam.includes(i) || il.tamam.push(i));
      this.b.kaydet();
      titres("basari");
      this.notGoster(t("Tarif tamamlandı!"));
    }
  }

  /** Adım değişir. Şef onaylayınca ya da kullanıcı ileri geçince eski adım tamam sayılır. */
  adimaGec(n: number, şeften: boolean) {
    const il = this.ilerleme;
    const eski = il.adim;
    const son = this.tarif.adimlar.length - 1;
    const istenen = n;
    const yeni = Math.max(0, Math.min(son, n));
    if ((şeften || istenen > eski) && !il.tamam.includes(eski)) il.tamam.push(eski);
    il.adim = yeni;
    this.b.kaydet();
    if (!şeften && istenen > son) {
      this.notGoster(t("Son adım tamam."));
      return;
    }
    if (şeften) {
      const ek = t("{0}. adım tamam.", eski + 1);
      this.notGoster(this.not && Date.now() - this.notT < 4000 ? `${this.not}\n${ek}` : ek);
      titres("orta");
    } else this.gonder({ type: "adim", n: yeni });
  }

  /** Konuşma izine satır ekler; kayıt en çok 8 sn'de bir yazılır. */
  private izYaz(satir: string) {
    const il = this.ilerleme;
    il.iz = izEkle(il.iz, satir);
    il.izT = Date.now();
    if (this.izYazZ) return;
    const bekle = Math.max(0, IZ_YAZ_MS - (Date.now() - this.izYazT));
    this.izYazZ = window.setTimeout(() => {
      this.izYazZ = 0;
      this.izYazT = Date.now();
      if (!this.bitirildi) this.yeriYaz();
    }, bekle);
  }

  /** Kaldığı yeri ve zamanlayıcıları telefona yazar. Yalnız pişirme bitince değil, sürerken, zamanlayıcı kurulunca ve
   *  uygulamadan çıkınca da: telefon arkadaki uygulamayı haber vermeden kapatabilir, iPhone çıkışı geç bildirebilir. */
  private yeriYaz(son = Date.now()) {
    const il = this.ilerleme;
    if (this.baslaT) il.son = son;
    // Süresi dolduğu şefe henüz söylenemeyenler de kalır: dönüşte şef önce onu kontrol eder.
    const dolan = this.uyandiran ? [this.uyandiran, ...this.bitenler] : this.bitenler;
    const zaman = [
      ...this.zamanlayicilar.map((z) => ({ id: z.id, etiket: z.etiket, bitis: z.bitis })),
      ...dolan.map((etiket, i) => ({ id: this.zamanNo + 1 + i, etiket, bitis: son })),
    ];
    if (zaman.length) il.zaman = zaman;
    else delete il.zaman;
    this.b.kaydet();
  }

  private notGoster(metin: string) {
    const m = String(metin).slice(0, 300);
    if (!m) return;
    this.sonNot = m;
    this.b.notEkle(m, this.serbest ? null : this.ilerleme.adim);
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
    this.altyazi = altyaziKirp(this.tamAltyazi);
  }

  private altyaziSil(ms: number) {
    clearTimeout(this.altyaziZ);
    this.altyaziZ = window.setTimeout(() => (this.altyazi = ""), ms);
  }

  // ---------- zamanlayıcılar ----------

  /**
   * Zamanlayıcı kurar. Aynı adlı zamanlayıcı varsa yenisi onun yerine geçer.
   * bekle: şef süre dolana dek beklesin (bağlantı kapanır, süre işlemez). Kullanıcı kurduysa hemen,
   * şef kurduysa şef sözünü bitirince beklemeye geçilir.
   */
  zamanlayiciKur(dk: number, etiket: string, bekle: boolean, şeften = false) {
    if (this.bitirildi || !(dk > 0)) return;
    const sn = Math.round(Math.min(dk, 24 * 60) * 60);
    const e = (etiket.trim() || t("Zamanlayıcı")).slice(0, 40);
    const eski = this.zamanlayicilar.find((x) => x.etiket === e);
    if (eski) void zamanBildirimiIptal(eski.id);
    const z: Zamanlayici = { id: ++this.zamanNo, etiket: e, bitis: Date.now() + sn * 1000, sn, bekle };
    this.zamanlayicilar = [...this.zamanlayicilar.filter((x) => x !== eski), z].sort((a, b) => a.bitis - b.bitis);
    this.simdi = Date.now();
    this.yeriYaz();
    titres("hafif");
    void zamanBildirimiKur(z.id, new Date(z.bitis), t("Süre doldu"), `${e} · ${this.tarif.baslik}`);
    if (!şeften) this.gonder({ type: "zaman_kur", sn, etiket: e, bekle });
    if (!bekle) return;
    if (şeften) this.bekletilecek = { z, t: Date.now() };
    else this.zamanlaBekle(z);
  }

  zamanlayiciSil(id: number) {
    const z = this.zamanlayicilar.find((x) => x.id === id);
    if (!z) return;
    this.zamanlayicilar = this.zamanlayicilar.filter((x) => x.id !== id);
    if (this.bekletilecek?.z.id === id) this.bekletilecek = null;
    this.yeriYaz();
    void zamanBildirimiIptal(id);
    if (this.hal === "canli") this.gonder({ type: "zaman_sil", etiket: z.etiket });
    // Beklenen zamanlayıcı silindiyse beklemenin anlamı kalmadı: şef geri gelir.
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
    for (const z of biten) {
      if (this.bekletilecek?.z.id === z.id) this.bekletilecek = null;
      this.notGoster(t("Süre doldu: {0}", z.etiket));
      if (this.hal === "canli") this.gonder({ type: "zaman", etiket: z.etiket });
      else if (this.hal === "baglaniyor") this.bitenler.push(z.etiket);
    }
    const beklenen = this.bekleme && biten.find((z) => z.etiket === this.bekleme!.etiket);
    if (this.hal === "bekliyor" && this.mola === "elle") {
      // Şef ancak Devam et ile döner. İlk süreyi bağlantıyla, kalanları hazır olunca bildir.
      this.bitenler.push(...biten.map((z) => z.etiket));
      this.dolanlar = [...this.dolanlar, ...biten.map((z) => z.etiket)];
      this.uyandiran ??= this.bitenler.shift() ?? null;
    } else if (this.hal === "bekliyor" && beklenen) {
      this.uyandiran = beklenen.etiket;
      this.devamEt();
    } else if (this.hal === "bekliyor" && !this.bekleme) {
      // Molada (sessizlik ya da uygulamadan çıkma) süre doldu: şef gelip kontrol eder; arka plandaysa dönüşte.
      this.uyandiran = biten[biten.length - 1].etiket;
      if (!document.hidden) this.devamEt();
    } else if (this.hal === "hazirlik" && this.kaldigiYer) {
      // Dönülen pişirmede şef bağlanınca önce süresi dolanı kontrol eder.
      this.uyandiran = biten[biten.length - 1].etiket;
    }
  }

  /** Arama, Siri ya da uygulama değişimi sesi durdurabilir: 2 saniyede bir ve ekrana dönünce bakılır. Ses 20 saniyede
   *  açılmadıysa şef bekler; ses hattı beklerken de toparlanır, konuşunca şef geri gelir. */
  private sesBekcisi() {
    void this.ses?.toparla();
    const kesik = this.ses?.bozukMs ?? 0;
    if (document.hidden || this.hal !== "canli" || kesik <= SES_BEKLE_MS) return;
    this.araT = Date.now() - kesik;
    this.beklemeyeAl(null, "ses");
  }

  private saniye() {
    const an = Date.now();
    const onceki = this.saniyeT;
    this.saniyeT = an;
    // Sayaç 45 sn'den uzun durduysa telefon uygulamayı uyutmuştur; çıkış henüz haber verilmemiş olsa da pişirme duraklar.
    if (an - onceki > ARKA_PLAN_MS) return this.duraklat(onceki);
    if (!document.hidden) void this.kamera.denetle();
    this.zamanKontrol();
    if (this.molaUzadi(an)) return this.bitir(t("Pişirmeye kaldığın yerden devam edebilirsin."), "mola", this.molaT);
    if (this.ws && (this.yanitliyor || this.hal === "baglaniyor") && an - this.sonGelen > (this.ws.readyState === 0 ? ACILMA_MS : KOPUK_MS)) {
      this.sustu(Math.round((an - this.sonGelen) / 60000));
      this.kapatKanal(false);
      this.kopukluk();
      return;
    }
    if (this.hal !== "canli") return;
    if (an - this.yoklamaT >= YOKLA_MS) {
      this.yoklamaT = an;
      this.gonder({ type: "ping" });
    }
    this.kalan = Math.max(0, this.kalanBaz - (an - this.kalanT) / 1000);
    const sessiz = an - this.sonKonusma;
    const sefSusuyor = this.alt !== "konusuyor";
    if (sefSusuyor && sessiz > SESSIZ_UYARI_MS && !this.sessizUyarildi) {
      this.sessizUyarildi = true;
      this.uyar(t("Bir süredir sessizsin. Yarım dakika içinde şefi beklemeye alacağım; konuşunca geri gelir."));
    }
    if (this.sessizUyarildi && sessiz < 5000) this.sessizUyarildi = false;
    if (sefSusuyor && sessiz > SESSIZ_BEKLE_MS) this.beklemeyeAl();
  }

  private molaUzadi(an: number) {
    if ((this.hal !== "bekliyor" && this.hal !== "hazirlik") || an - this.molaT <= MOLA_SON_MS) return false;
    const ilk = this.zamanlayicilar[0];
    return !ilk || ilk.bitis - this.molaT > MOLA_ZAMAN_MS;
  }

  /**
   * Şef bekler: bağlantı kapanır (süre ve maliyet işlemez), kamera ve mikrofon açık kalır.
   * bekleme verilirse bir zamanlayıcı bekleniyor demektir; yoksa sessizlik, uygulamadan çıkış ya da ses kesintisi molasıdır.
   */
  beklemeyeAl(bekleme: { etiket: string; bitis: number } | null = null, mola: Exclude<Mola, "elle"> = "sessiz") {
    if (this.hal !== "canli") return;
    this.molaBaslat(bekleme, mola);
  }

  private molaBaslat(bekleme: Ders["bekleme"], mola: Mola) {
    this.bekleme = bekleme;
    this.mola = bekleme ? null : mola;
    this.molaT = Date.now();
    clearTimeout(this.kareZ);
    this.sesiKes();
    this.hazir = false;
    this.kapatKanal(true);
    this.hal = "bekliyor";
    this.uyari = null;
    this.sessizUyarildi = false;
    this.devamSes = 0;
  }

  private durdu(x: Olay) {
    const kod = x.kod || "";
    if (kod === "yenile") {
      this.ws = null; // eski kanalın kapanışı ikinci bir yeniden bağlanma başlatmasın
      this.tekrarZ = window.setTimeout(() => this.baglan(), 300);
      return;
    }
    if (kod.startsWith("yukari") || kod === "sunucu" || kod === "acik_oturum" || kod === "kopuk") {
      this.ws = null;
      if (kod === "kopuk") this.sustu(0);
      this.kopukluk();
      return;
    }
    if (kod === "istemci_bitirdi" || kod === "istemci_kapatti") return;
    this.bitir(x.neden ? t(x.neden) : t("Pişirme bitti."), kod, Date.now(), !!x.odemeli);
  }

  /** Bağlantı kapanmadan sustu (dk dakika): yeniden bağlanan şef ilk sözü kendisi söyler. */
  private sustu(dk: number) {
    if (this.dondu != null) return;
    this.dondu = dk;
    this.koptu = dk < 1;
  }

  private kopukluk() {
    if (this.bitirildi || this.hal === "bekliyor") return;
    this.hazir = false;
    clearTimeout(this.kareZ);
    if (this.cikisT) {
      // Android 15 ve sonrası arka plandaki uygulamanın ağını keser: orada denemek boşuna, kopukluk da telefonun
      // internetinden değil.
      this.disarida = true;
      this.deneme = 0;
      this.hal = "baglaniyor";
      return;
    }
    const sn = TEKRAR_SN[this.deneme];
    if (!sn || (!this.basladi && this.deneme >= 3)) {
      this.bitir(t("Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene."), "baglanti");
      return;
    }
    this.deneme++;
    // Ara uzadıysa kullanıcı ekrana bakıp bekliyordur: dönünce ilk sözü şef söyler.
    if (this.deneme > 3) this.sustu(0);
    this.hal = "baglaniyor";
    this.tekrarZ = window.setTimeout(() => this.baglan(), 1000 * sn);
  }

  mikrofonDegistir() {
    this.mikrofonAcik = !this.mikrofonAcik;
    titres("hafif");
  }

  async kameraCevir() {
    if (!(await this.kamera.cevir())) this.uyar(t("Kamera değiştirilemedi."));
    this.sonIz = null; // yeni kameranın ilk karesi hemen gitsin
    this.ayna = this.kamera.yon === "user";
  }

  /** Arka plana geçince şef hemen bekler: bağlantı kapanır, süre ve maliyet işlemez. */
  private arkaPlanMolasi() {
    if (this.hal !== "canli") return;
    this.araT = this.cikisT || Date.now();
    this.beklemeyeAl(null, "arka_plan");
  }

  /** Uygulamadan uzun süre çıkıldı: kamera ve mikrofon da kapanır, dönüşte tek dokunuşla sürer. Ara, pişirme süresine
   *  yazılmaz. */
  private duraklat(son: number) {
    this.bitir(t("Uygulamadan çıktığın için pişirmeyi duraklattım. Döndüğünde şef kaldığın yerden sürdürür."), "arka_plan", son);
  }

  /** Uygulama arka plana geçti / öne geldi. */
  gorunurluk(gizli: boolean) {
    clearTimeout(this.gizliZ);
    if (this.bitirildi) return;
    if (gizli) {
      this.cikisT = this.saniyeT || Date.now();
      this.arkaPlanMolasi();
      this.yeriYaz(this.cikisT);
      this.gizliZ = window.setTimeout(() => this.duraklat(this.cikisT), ARKA_PLAN_MS);
      return;
    }
    const cikis = this.cikisT;
    this.cikisT = 0;
    // Uyutulan uygulamada yukarıdaki sayaç işlemez, süreye dönüşte de bakılır: telefonu cebine koyup çok sonra dönende
    // kamera ve şef kendiliğinden açılmaz, dakika harcanmaz.
    if (cikis && Date.now() - cikis > ARKA_PLAN_MS) return this.duraklat(cikis);
    void this.uyanik.iste();
    // Uygulamaya dönülünce şef kendiliğinden kaldığı yerden sürer (elleri meşgul kullanıcı bir şeye dokunmasın);
    // arka plandayken süresi dolan zamanlayıcı varsa onu kontrol eder.
    if (this.hal === "bekliyor" && this.mola !== "elle" && (this.mola === "arka_plan" || this.uyandiran)) this.devamEt();
    // Çıkılmışken kopan ya da açılamayan bağlantı beklenmez, yenisi kurulur.
    else if (this.disarida || (this.hal === "baglaniyor" && this.ws?.readyState === 0)) this.baglan();
    this.sesBekcisi();
  }

  /** son: pişirmenin durduğu an (uygulamadan çıkıldıysa çıkış anı). odemeli: şef parası ödenmiş süreye açık (Sonuc). */
  bitir(neden: string | null, kod: string, son = Date.now(), odemeli = false) {
    if (this.bitirildi) return;
    this.bitirildi = true;
    const kare = this.baslaT ? this.kamera.kare(720, 0.72) : null;
    this.araliklar.forEach(clearInterval);
    [this.tekrarZ, this.kareZ, this.notZ, this.uyariZ, this.altyaziZ, this.kuyrukZ, this.gizliZ, this.izYazZ, this.hatirlaZ].forEach(clearTimeout);
    // Zamanlayıcı bildirimleri silinmez: ders bitse de tencere ocakta, süre dolunca telefon haber verir.
    this.bekleme = null;
    this.kapatKanal(true);
    this.ses?.kapat();
    this.kamera.kapat();
    this.uyanik.birak();
    const il = this.ilerleme;
    const tamam = il.tamam.length;
    const tarifBitti = !this.serbest && tamam >= this.tarif.adimlar.length;
    this.yeriYaz(son);
    if (tarifBitti) {
      // Biten tarifte iz ve zamanlayıcı kalmaz: yeniden pişirilince şef baştan başlar.
      delete il.iz;
      delete il.izT;
      delete il.zaman;
      this.b.kaydet();
    }
    this.hal = "bitti";
    this.b.bitti({
      kod,
      neden,
      sureDk: this.baslaT ? Math.max(1, Math.round((son - this.baslaT) / 60000)) : 0,
      ilerlenen: Math.max(0, tamam - this.baslangicTamam),
      tarifBitti,
      kare: kare ? `data:image/jpeg;base64,${kare}` : null,
      sonNot: this.sonNot,
      odemeli,
    });
  }
}
