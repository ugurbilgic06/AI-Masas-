// Uygulamanın durumu: kayıt (telefonda), katalog, sunucu durumu ve hangi ekranın açık olduğu.
// Ekranlar yalnız buradaki durumu okur ve yöntemleri çağırır.

import { katalogGetir, durumGetir, ilkDurum, acilisSay, adimSay, ekAdimMi, type Durum, type HocaAdimi } from "./api";
import { kayitYukle, kayitYaz, katalogOnbellek, katalogOnbellekYaz, type BekleyenOdeme, type Kayit, type Ilerleme } from "./depo";
import { gunAnahtari, seri } from "./yardimci";
import { dil, t } from "../dil/dil";
import { varsayilanAdlandirma, type Adlandirma } from "../muzik/nota";
import { katalogKur, type Katalog, type Enstruman, type Ders } from "../icerik/tipler";
import { birlestir, ekYukle, paketYukle, type DersPaketi, type EkKatalog } from "../icerik/ek";
import { dersleri } from "../icerik/katalog";
import { yerellestir } from "../icerik/ceviri";
import type { Koleksiyon } from "../icerik/kesif";
import * as magaza from "./magaza";
import { PLATFORM } from "./ortam";
import { disAc } from "./platform";
import yedekEnstruman from "../../../web/enstrumanlar.json";
import yedekDers from "../../../web/dersler.json";

/**
 * Canlı hoca onay metninin sürümü (artınca yeniden sorulur). 2: 18 yaş sınırı ve Google'ın 55 günlük saklaması;
 * 3: ses ve görüntünün gittiği yerler adıyla (OpenRouter ve Google, yurt dışı) ve gizlilik politikası bağlantısı (21 Ara 2026).
 */
export const ONAY_SURUMU = 3;

export type Ekran =
  | { ad: "karsilama" }
  | { ad: "calis" }
  | { ad: "kesfet" }
  | { ad: "koleksiyon"; k: Koleksiyon }
  | { ad: "test"; ilk?: boolean }
  | { ad: "enstruman"; id: string }
  /** canli: hoca çağrılır. donus: başka ekrandan geri gelindi, hoca kendiliğinden çağrılmaz. */
  | { ad: "ders"; id: string; adim?: number; canli?: boolean; donus?: boolean }
  | { ad: "araclar"; sekme?: "akort" | "metronom"; enst?: string }
  | { ad: "hesap" }
  | { ad: "abonelik"; ek?: boolean };

/** Satın almadan sonra hakkın sunucuya düşmesi en çok bu kadar beklenir. */
const HAK_BEKLE_MS = 22_000;
/** Bekleyen satın alma bu süre sorulur (nakit ödeme ve aile onayı birkaç gün sürebilir). */
const ODEME_TAKIP_MS = 7 * 86400e3;
/** Uygulama açık kaldıkça bekleyen satın alma en seyrek bu aralıkla sorulur. */
const ODEME_ARALIK_MS = 5 * 60e3;
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Sekme = "calis" | "kesfet" | "araclar" | "hesap";

class Uygulama {
  kayit = $state<Kayit>(kayitYukle());
  /** Seçili dile yerelleştirilmiş katalog (önbelleğe ham hâli yazılır; dil değişince uygulama yeniden açılır). */
  private temel = $state.raw<Katalog>(yerellestir(katalogOnbellek() ?? katalogKur(yedekEnstruman as never, yedekDers as never)));
  private ek = $state.raw<EkKatalog | null>(null);
  private paketler = $state.raw<Record<string, DersPaketi>>({});
  private istekler = new Map<string, Promise<void>>();
  katalog = $derived(birlestir(this.temel, this.ek, this.paketler));
  durum = $state<Durum>(ilkDurum());
  ekran = $state<Ekran>({ ad: "calis" });
  bildirim = $state<string | null>(null);
  private gecmis: Ekran[] = [];
  private bildirimZ = 0;
  private sayiliyor = false;
  private adimGidiyor = false;
  // Eski sunucunun tanımadığı adım sırayı tıkamasın. Yeni açılışta yeniden denenir.
  private desteklenmeyen = new Set<HocaAdimi>();
  private odemeSorusu = 0;
  private durumSorusu = 0;
  private sonYanit = 0;
  /** Sunucunun durumu gelmeden ulaşılan ek adımlar: sayacın açık olup olmadığı belli olunca sayılır ya da unutulur. */
  private erkenAdim: HocaAdimi[] = [];

  constructor() {
    if (!this.kayit.karsilandi) this.ekran = { ad: "karsilama" };
  }

  /** Açılışta: katalog ve sunucu durumu (bağlantı yoksa paketteki katalog kalır). */
  async yukle() {
    void this.gunlukSay();
    void this.hocaAdimi();
    const ek = ekYukle((v) => (this.ek = v));
    const [k] = await Promise.all([katalogGetir(), this.durumYenile()]);
    if (k) {
      this.temel = yerellestir(k);
      katalogOnbellekYaz(k);
    }
    void this.odemeTamamla();
    await ek;
  }

  /** Aynı çalgı açılırken tek istek. Geç gelen yanıt yeni sürümü ezemez. */
  async dersleriYukle(id: string) {
    const surum = this.enstruman(id)?.ekDersSurumu;
    if (!surum || this.paketler[id]?.surum === surum) return;
    const anahtar = id + "/" + surum;
    const bekleyen = this.istekler.get(anahtar);
    if (bekleyen) return bekleyen;
    const guncel = () => this.enstruman(id)?.ekDersSurumu === surum;
    const istek = paketYukle(id, surum, guncel).then((paket) => {
      if (paket && guncel() && paket.surum !== this.paketler[id]?.surum) this.paketler = { ...this.paketler, [id]: paket };
    }).finally(() => this.istekler.delete(anahtar));
    this.istekler.set(anahtar, istek);
    return istek;
  }

  /**
   * Kimliksiz günlük açılış sayacı (Vardan paneli): Türkiye gününde bir kez, açılışta ve uygulama öne gelince.
   * Gitmezse (bağlantı yok) bir sonraki açılışta yeniden denenir; "yeni" yalnız bu kurulumun ilk sayımında.
   */
  async gunlukSay() {
    const bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
    if (this.sayiliyor || this.kayit.sayac_gun === bugun) return;
    this.sayiliyor = true;
    try {
      if (!(await acilisSay(!!this.kayit.sayac_yeni))) return;
      this.kayit.sayac_gun = bugun;
      delete this.kayit.sayac_yeni;
      this.kaydet();
    } finally {
      this.sayiliyor = false;
    }
  }

  /**
   * Canlı hocaya giden yolun adımları (gizlilik metninde "Canlı hocaya giden adımlar"): 18 yaş onayı verildi, mikrofon izni
   * verildi ya da reddedildi. Her adım bu kurulumda bir kez, kimliksiz sayılır; gitmezse sonraki açılışta yeniden denenir.
   * Ek adımlar sunucu sayacı açmadıysa ne işaretlenir ne gönderilir.
   */
  async hocaAdimi(a?: HocaAdimi) {
    const k = this.kayit;
    if (a && ekAdimMi(a) && !this.durum.adim_say) {
      if (!this.durum.ok) this.erkenAdim.push(a);
      return;
    }
    if (a && k.hoca_adim?.[a] == null) {
      k.hoca_adim = { ...k.hoca_adim, [a]: 0 };
      this.kaydet();
    }
    if (this.adimGidiyor) return;
    this.adimGidiyor = true;
    try {
      let bekleyen: HocaAdimi | undefined;
      while ((bekleyen = (Object.keys(this.kayit.hoca_adim ?? {}) as HocaAdimi[]).find((x) => !this.desteklenmeyen.has(x) && !this.kayit.hoca_adim![x] && (this.durum.adim_say || !ekAdimMi(x))))) {
        const sonuc = await adimSay(bekleyen);
        if (sonuc === "desteklenmiyor") {
          this.desteklenmeyen.add(bekleyen);
          continue;
        }
        if (!sonuc) return;
        this.kayit.hoca_adim = { ...this.kayit.hoca_adim, [bekleyen]: 1 };
        this.kaydet();
      }
    } finally {
      this.adimGidiyor = false;
    }
  }

  async durumYenile(yokla = false) {
    const soru = ++this.durumSorusu;
    const d = await durumGetir(this.kayit.cihaz, yokla);
    // Dersten geç dönen yanıt, satın alma sonrası gelen yeni bakiyeyi ve sayaç ayarını ezmesin.
    if (!d || soru < this.sonYanit) return;
    this.sonYanit = soru;
    this.durumYaz(d);
  }

  /** Açılış ve yenilemede aynı yanıt hem erken adımları hem bekleyen ödemeleri sonuçlandırır. */
  private durumYaz(d: Durum) {
    this.durum = d;
    for (const a of this.erkenAdim.splice(0)) void this.hocaAdimi(a);
    if (d.adim_say) void this.hocaAdimi();
    const { plan, ek } = this.kayit.odeme ?? {};
    const sn = d.paket_sn ?? 0;
    if (plan && this.aboneMi) this.odemeYaz("plan");
    const kalan = (ek?.adet ?? 1) - 1; // biri geldi; onay bekleyen başka alım varsa onun izi sürer
    if (ek && sn > ek.paket_sn) this.odemeYaz("ek", kalan ? { ...ek, paket_sn: sn, adet: kalan } : undefined);
    else if (ek && sn < ek.paket_sn) this.odemeYaz("ek", { ...ek, paket_sn: sn });
  }

  private odemeYaz(tur: "plan" | "ek", o?: BekleyenOdeme) {
    const yeni = { ...this.kayit.odeme };
    if (o) yeni[tur] = o;
    else delete yeni[tur];
    if (yeni.plan || yeni.ek) this.kayit.odeme = yeni;
    else delete this.kayit.odeme;
    this.kaydet();
  }

  kaydet() {
    kayitYaz($state.snapshot(this.kayit) as Kayit);
  }

  git(e: Ekran) {
    if (this.ekran.ad !== e.ad || JSON.stringify(this.ekran) !== JSON.stringify(e)) {
      // Hocasız açılan derste de sonradan hoca çağrılıp dakika alınabilir.
      const onceki = this.ekran;
      this.gecmis.push(onceki.ad === "ders" ? { ...onceki, donus: true, canli: onceki.canli || e.ad === "abonelik" } : onceki);
    }
    if (this.gecmis.length > 20) this.gecmis.shift();
    this.ekran = e;
    window.scrollTo?.(0, 0);
  }

  /** Alt menü: sekmeye geçerken geçmiş sıfırlanır. */
  sekme(s: Sekme) {
    this.gecmis = [];
    this.ekran = s === "araclar" ? { ad: "araclar" } : ({ ad: s } as Ekran);
    window.scrollTo?.(0, 0);
  }

  /** Alt menüsüz ekranlardaki "Ana sayfa" düğmesi: Çalış sekmesi. Karşılama yarıda bırakıldıysa bitmiş sayılır. */
  anaSayfa() {
    if (!this.kayit.karsilandi) {
      this.kayit.karsilandi = true;
      this.kaydet();
    }
    this.sekme("calis");
  }

  /** Karşılamada kategoriden dersi olmayan bir enstrüman seçildi: sayfası açılır, geri tuşu Keşfet'e götürür. */
  karsilaGor(enstId: string) {
    this.enstrumanSec(enstId);
    void this.hocaAdimi("secim");
    this.kayit.karsilandi = true;
    this.kaydet();
    this.gecmis = [{ ad: "kesfet" }];
    this.ekran = { ad: "enstruman", id: enstId };
    window.scrollTo?.(0, 0);
  }

  geri(): boolean {
    const o = this.gecmis.pop();
    if (!o) {
      if (this.ekran.ad !== "calis" && this.ekran.ad !== "karsilama") {
        this.ekran = { ad: "calis" };
        return true;
      }
      return false;
    }
    this.ekran = o;
    return true;
  }

  get aktifSekme(): Sekme {
    const a = this.ekran.ad;
    if (a === "kesfet" || a === "enstruman" || a === "koleksiyon" || a === "test") return "kesfet";
    if (a === "araclar") return "araclar";
    if (a === "hesap" || a === "abonelik") return "hesap";
    return "calis";
  }

  bildir(metin: string, ms = 2600) {
    this.bildirim = metin;
    clearTimeout(this.bildirimZ);
    this.bildirimZ = window.setTimeout(() => (this.bildirim = null), ms);
  }

  get adlandirma(): Adlandirma {
    return this.kayit.ayar.ad ?? varsayilanAdlandirma(dil());
  }

  enstruman(id: string | undefined): Enstruman | undefined {
    return id ? this.katalog.enstrumanlar.find((e) => e.id === id) : undefined;
  }

  ders(id: string | undefined): Ders | undefined {
    return id ? this.katalog.dersler.find((d) => d.id === id) : undefined;
  }

  dersleri(enstId: string): Ders[] {
    return dersleri(this.katalog, enstId);
  }

  get seciliEnstruman(): Enstruman | undefined {
    return this.enstruman(this.kayit.secili ?? this.kayit.enstrumanlar[0]);
  }

  /** Enstrümanı "benim enstrümanlarım"a ekler ve seçer. */
  enstrumanSec(id: string) {
    this.kayit.enstrumanlar = [id, ...this.kayit.enstrumanlar.filter((x) => x !== id)].slice(0, 12);
    this.kayit.secili = id;
    this.kaydet();
  }

  ilerleme(dersId: string): Ilerleme {
    let il = this.kayit.ilerleme[dersId];
    if (!il) {
      il = { adim: 0, tamam: [] };
      this.kayit.ilerleme[dersId] = il;
    }
    return this.kayit.ilerleme[dersId];
  }

  /** Enstrümanın kaldığı ders: tamamlanmamış ilk ders (yoksa son ders). */
  siradakiDers(enstId: string): Ders | undefined {
    const d = this.dersleri(enstId);
    return d.find((x) => (this.kayit.ilerleme[x.id]?.tamam.length ?? 0) < x.adimlar.length) ?? d[d.length - 1];
  }

  dersTamamMi(d: Ders): boolean {
    return (this.kayit.ilerleme[d.id]?.tamam.length ?? 0) >= d.adimlar.length;
  }

  /** Çalışma süresi ekle (sn). */
  calismaEkle(sn: number) {
    if (!(sn > 0)) return;
    const g = gunAnahtari();
    this.kayit.sure[g] = (this.kayit.sure[g] ?? 0) + Math.round(sn);
    if (!this.kayit.gunler.includes(g)) this.kayit.gunler = [...this.kayit.gunler, g].slice(-90);
    this.kaydet();
  }

  /** Bugünkü çalışma süresi (sn) ve kesintisiz gün serisi. */
  get bugun(): number {
    return this.kayit.sure[gunAnahtari()] ?? 0;
  }

  get seri(): number {
    return seri(this.kayit.gunler);
  }

  /** Alıştırma başarıyla geçildi: puan ve kalınan yer yazılır. Ders bitti mi döner. */
  adimTamam(dersId: string, adim: number, puan: number | null): boolean {
    const d = this.ders(dersId);
    const il = this.ilerleme(dersId);
    if (!il.tamam.includes(adim)) il.tamam = [...il.tamam, adim].sort((a, b) => a - b);
    if (puan != null && !this.enstruman(d?.enstruman)?.puansiz) il.puan = { ...(il.puan ?? {}), [adim]: Math.max(puan, il.puan?.[adim] ?? 0) };
    il.son = Date.now();
    if (d) il.adim = Math.min(adim + 1, d.adimlar.length - 1);
    this.kayit.son_ders = dersId;
    this.kaydet();
    return !!d && il.tamam.length >= d.adimlar.length;
  }

  /** Kalınan alıştırma (derse dönüşte). */
  adimYaz(dersId: string, adim: number) {
    const il = this.ilerleme(dersId);
    il.adim = adim;
    il.son = Date.now();
    this.kayit.son_ders = dersId;
    this.kaydet();
  }

  /** Dil değişince uygulama yeniden açılır (sözlük ve biçimler baştan yüklenir). */
  dilDegistir(kod: string) {
    if (kod === dil()) return;
    this.kayit.ayar.dil = kod;
    this.kaydet();
    location.reload();
  }

  // ---------- abonelik ve ek dakika ----------
  /** Mağaza uygulamasında, sunucu satışı açtıysa ve RevenueCat anahtarı geldiyse. */
  get satisMumkun(): boolean {
    return !!(this.durum.satis && magaza.magazaVar() && this.durum.rc?.[PLATFORM as "ios" | "android"]);
  }

  /** Ücretsiz canlı ders bugün açılamıyorsa nedeni: derse girmeden söylenir. */
  get bugunDolu(): string | null {
    if (this.durum.servis === false && this.durum.servis_neden === "yogun") return t("Canlı hoca bugün çok yoğun. Yarın tekrar dene.");
    return this.durum.ag_dolu ? t("Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene.") : null;
  }

  get aboneMi(): boolean {
    return !!this.durum.plan && this.durum.plan !== "ucretsiz";
  }

  /** Yalnız davet metninde en çok 5 dakika gösterilir. Ek paket ve abonelik bu süreye girmez. */
  get ucretsizDk(): number {
    const d = this.durum;
    const sn = d.taban_kalan_sn ?? (d.kalan_sn ?? 0) - (d.paket_sn ?? 0);
    return this.aboneMi ? 0 : Math.min(5, Math.max(0, Math.floor(sn / 60)));
  }

  get rcAnahtari(): string | undefined {
    return this.durum.rc?.[PLATFORM as "ios" | "android"];
  }

  private async hakBekle(geldi: () => boolean): Promise<boolean> {
    for (const son = Date.now() + HAK_BEKLE_MS; ; await bekle(1700)) {
      await this.durumYenile(true);
      if (geldi()) return true;
      if (Date.now() > son) break;
    }
    void this.odemeTamamla(); // "birkaç dakika içinde" dendi: uygulama açık kaldıkça sorulur
    return false;
  }

  /** Satın alma ya da geri yüklemeden sonra planın sunucuya düşmesini bekler. */
  planBekle(): Promise<boolean> {
    return this.hakBekle(() => this.aboneMi);
  }

  /** Ek dakika alındıktan sonra bakiyenin artmasını bekler. */
  ekBekle(onceki: number): Promise<boolean> {
    return this.hakBekle(() => (this.durum.paket_sn ?? 0) > onceki);
  }

  /**
   * Satın alma. İşaret mağaza penceresinden ÖNCE yazılır: uygulama ödeme sırasında kapanırsa ya da onay sonra gelirse
   * odemeTamamla() sürdürür. Mağaza hesabında etkin abonelik varsa ikincisi satılmaz.
   */
  async satinAl(p: magaza.Paket, ek: boolean): Promise<magaza.SatinAlma> {
    if (!ek && (await magaza.magazadaEtkin())) return "sahip";
    const tur = ek ? "ek" : "plan";
    const onceki = $state.snapshot(this.kayit.odeme)?.[tur];
    this.odemeYaz(tur, { t: Date.now(), paket_sn: this.durum.paket_sn ?? 0, ...(ek && onceki ? { adet: (onceki.adet ?? 1) + 1 } : {}) });
    const s = await magaza.satinAl(p, () => void this.hocaAdimi("magaza"));
    if (s === "vazgecti" || (s === "hata" && onceki)) this.odemeYaz(tur, onceki);
    if (s === "sahip" && ek) await magaza.geriYukle(); // önceki alım mağazada bitirilmemiş: yeniden gönderilir
    if (s === "bekliyor" || s === "belirsiz") void this.odemeTamamla();
    return s;
  }

  /** Geri yükleme; ardından sunucu mağazaya yeniden sorar. acildi: abonelik açıldı, bulundu: mağazada var, henüz açılmadı. */
  async geriYukle(bulununca?: () => void): Promise<"acildi" | "bulundu" | "yok" | "hata"> {
    const s = await magaza.geriYukle();
    if (s === "bulundu") {
      bulununca?.();
      this.odemeYaz("plan", { t: Date.now(), paket_sn: this.durum.paket_sn ?? 0 });
      return (await this.planBekle()) ? "acildi" : "bulundu";
    }
    if (s === "yok") await this.durumYenile(true); // yarım kalmış ek dakika gelmiş olabilir
    return s;
  }

  /**
   * Açılışta, uygulama öne gelince ve sonucu belli olmayan satın almadan sonra: hakkı henüz görünmemiş satın alma varsa mağaza
   * kitaplığını açar (yarım kalan alımı RevenueCat'e o gönderir) ve sunucuya sorar. Uygulama önde kaldıkça, hak gelene dek
   * seyrekleşen aralıkla sürer; yeni çağrı bekleyişi baştan başlatır. Bekleyen yoksa hiçbir şey yapmaz.
   */
  async odemeTamamla() {
    const soru = ++this.odemeSorusu;
    for (const tur of ["plan", "ek"] as const) if (Date.now() - (this.kayit.odeme?.[tur]?.t ?? Date.now()) > ODEME_TAKIP_MS) this.odemeYaz(tur);
    for (let ara = 0; this.kayit.odeme; ara = Math.min(ara * 2 || 5000, ODEME_ARALIK_MS)) {
      if (ara) {
        await bekle(ara);
        if (soru !== this.odemeSorusu || !this.kayit.odeme || globalThis.document?.hidden) return;
      }
      if ((await magaza.hazirla(this.rcAnahtari, this.kayit.cihaz)) && ara) await magaza.tazele();
      await this.durumYenile(true);
    }
  }

  async abonelikYonet() {
    disAc(await magaza.yonetimAdresi());
  }

  // ---------- onay ----------
  /** Canlı hoca onayı güncel mi (18 yaş ve gizlilik; metin değişince sürüm artar, yeniden sorulur). */
  get onayli(): boolean {
    return !!this.kayit.yas && (this.kayit.onay_surum ?? 0) >= ONAY_SURUMU;
  }

  /**
   * Bu ders için onay yeterli mi. Puanlı derste alıştırmayı yalnız telefon dinler; puansız derste öğrencinin çaldığı da
   * hocaya gider. Puanlı metni kabul eden puansız derste ayrıca sorulur, puansız metni kabul eden ikisini de kabul etmiştir.
   */
  onayYeter(puansiz: boolean): boolean {
    return this.onayli && (!puansiz || !!this.kayit.onay_puansiz);
  }

  onayVer(puansiz = false) {
    this.kayit.yas = Date.now();
    this.kayit.onay_surum = ONAY_SURUMU;
    if (puansiz) this.kayit.onay_puansiz = true;
    this.kaydet();
    void this.hocaAdimi("onay");
  }

  /** Onayı geri alır: bir sonraki canlı derste yeniden sorulur, o zamana kadar ses ve görüntü gitmez. */
  onayGeriAl() {
    delete this.kayit.yas;
    delete this.kayit.onay_surum;
    delete this.kayit.onay_puansiz;
    this.kaydet();
  }

  // ---------- görünüm ----------
  /** Açık tema varsayılan; koyu yalnız Hesap > Görünüm'den seçilir (cihazın gece modunu izlemez). */
  get koyu(): boolean {
    return this.kayit.ayar.gorunum === "koyu";
  }

  gorunumSec(g: "acik" | "koyu") {
    this.kayit.ayar.gorunum = g;
    this.kaydet();
  }

  /** İlk açılış bitti. İndirilecek dersler için çalgıyı, paketli içerikte ilk dersi ya da tanışmayı aç. */
  karsila(enstId: string | null) {
    if (enstId) {
      this.enstrumanSec(enstId);
      void this.hocaAdimi("secim");
    }
    this.kayit.karsilandi = true;
    this.kaydet();
    this.gecmis = [];
    if (enstId && this.enstruman(enstId)?.ekDersSurumu) {
      this.ekran = { ad: "enstruman", id: enstId };
      return;
    }
    this.ekran = enstId ? { ad: "ders", id: this.siradakiDers(enstId)?.id ?? `tanis-${enstId}`, canli: true } : { ad: "kesfet" };
  }
}

export const ui = new Uygulama();

// Yerel denemede (vite dev) ekran betikleri durumu buradan okur; mağaza paketinde yoktur.
if (import.meta.env.DEV) (window as unknown as { __enstruman: unknown }).__enstruman = { ui };
