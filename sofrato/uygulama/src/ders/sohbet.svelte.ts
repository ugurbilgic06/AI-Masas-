// Şefe sor: pişirmeden önce şefle sesli sohbet. Kamera açılmaz, yalnız mikrofon. Şef katalogdan önerdiği tarifleri
// ekrana getirir (goster); kullanıcı seçince tarif açılır (ac) ya da şef yeni tarif yazdırır (yeni). Süre canlı şef
// süresinden düşer; sunucu sohbeti birkaç dakikayla sınırlar. Sohbet bitince uygulama sonucu açar (sohbetBitti).
import { PLATFORM, SURUM, WS } from "../cekirdek/ortam";
import type { Ayar } from "../cekirdek/depo";
import { b64 } from "../cekirdek/yardimci";
import { titres, Uyanik } from "../cekirdek/platform";
import { yasDenetle, yasMesaji } from "../cekirdek/yas";
import { profilGonder, type Profil } from "../icerik/profil";
import { dil, t } from "../dil/dil";
import { olcuSistemi } from "../icerik/olcu";
import { sefBul } from "../icerik/sefler";
import { ACILMA_MS, altyaziKirp, KOPUK_MS } from "./motor.svelte";
import { Ses } from "./ses";

export type SohbetHal = "baglaniyor" | "canli" | "bitti";
export type SohbetAlt = "dinliyor" | "dusunuyor" | "konusuyor";
export type SohbetSonu =
  | { tur: "ac"; id: string }
  | { tur: "yeni"; baslik: string; alt: string }
  | { tur: "kapat"; kod: string; neden: string | null; odemeli?: boolean };

export type SohbetBaglami = {
  cihaz: string;
  ayar: Ayar;
  kalanSn: number;
  profil?: Profil;
  /** Dolap listesi: şef öncelikle bunlarla yapılabilecekleri önerir (sunucuda saklanmaz). */
  dolap: string[];
  hafizaAcik(): boolean;
  hafiza(): string;
  hatirla(not: string): boolean;
  bitti(s: SohbetSonu, sureSn: number): void;
};

/** Kimse konuşmazsa sohbet kendiliğinden biter: süre boşa gitmesin. */
const SESSIZ_MS = 75_000;
/** Şef tarifi açarken vedalaşır; sözü bu kadar uzarsa beklemeden açılır. */
const VEDA_EN_GEC_MS = 7_000;
const EN_COK_DENEME = 2;
/** Bu kadar yaşayan bağlantı sağlam sayılır: sonra koparsa denemeler baştan sayılır. */
const SAGLAM_MS = 20_000;

type Olay = { type: string; delta?: string; d?: string; kalan_sn?: number; ad?: string; idler?: string[]; id?: string; baslik?: string; alt?: string; not?: string; satir?: string; kod?: string; neden?: string | null; odemeli?: boolean };

export class Sohbet {
  hal = $state<SohbetHal>("baglaniyor");
  alt = $state<SohbetAlt>("dinliyor");
  altyazi = $state("");
  /** Şefin ekrana getirdiği tarifler (kimlik), en yeni öneri listesi. */
  oneriler = $state<string[]>([]);
  mikrofonAcik = $state(true);
  /** Şef tarifi açıyor ya da yazdırıyor: vedalaşma bitince sohbet kapanır. */
  kapanis = $state<SohbetSonu | null>(null);

  private readonly b: SohbetBaglami;
  private ses: Ses | null = null;
  private akis: MediaStream | null = null;
  private ws: WebSocket | null = null;
  private hazir = false;
  private deneme = 0;
  /** Bu bağlantıda şefin hazır olduğu an. */
  private hazirT = 0;
  private yanitVar = false;
  private susturuldu = false;
  private yeniYanit = true;
  private tamAltyazi = "";
  private taban = 0.01;
  private sonSes = Date.now();
  private baslaT = 0;
  private iz: string[] = [];
  private bitirildi = false;
  private kuyrukZ = 0;
  private vedaZ = 0;
  private sessizZ = 0;
  private kanalZ = 0;
  private readonly uyanik = new Uyanik();

  constructor(b: SohbetBaglami) {
    this.b = b;
  }

  get sef() {
    return sefBul(this.b.ayar.sef);
  }

  /** Bir dokunuşun içinde çağrılmalı: iOS sesi ancak böyle açar. */
  sesiAc() {
    this.ses ??= new Ses();
  }

  /** Mikrofonu açar ve şefi bağlar. */
  async baslat() {
    // Mağaza 18 yaş altı diyorsa (ya da yaşı paylaşmadıysa) mikrofon açılmaz, şefe bağlanılmaz.
    const yas = await yasDenetle();
    if (this.bitirildi) return;
    if (yas !== "serbest") return this.bitir({ tur: "kapat", kod: `yas_${yas}`, neden: yasMesaji(yas) });
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("medya yok");
      this.akis = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
      if (this.bitirildi) return this.akisiKapat();
      this.sesiAc();
      this.ses!.onParca = (pcm, rms) => this.mikrofonParcasi(pcm, rms);
      this.ses!.onCalma = (c) => this.calma(c);
      await this.ses!.mikrofonBagla(this.akis);
    } catch {
      this.bitir({ tur: "kapat", kod: "izin", neden: t("Mikrofon izni olmadan şefle konuşulamaz. Telefonun ayarlarından Sofrato'ya mikrofon izni verip tekrar dene.") });
      return;
    }
    void this.uyanik.iste();
    this.ses?.uyandir();
    this.baglan(false);
    this.sessizKur();
  }

  private baglan(devam: boolean) {
    if (this.bitirildi) return;
    this.hal = "baglaniyor";
    this.hazir = false;
    this.kanaliKapat();
    const q = new URLSearchParams({
      cihaz: this.b.cihaz,
      tarif: "sor",
      adim: "0",
      devam: devam ? "1" : "0",
      platform: PLATFORM,
      surum: SURUM,
      dil: dil(),
      olcu: olcuSistemi(),
      sef: this.sef.id,
      saat: String(new Date().getHours()),
    });
    for (const [k, v] of Object.entries(profilGonder(this.b.profil) ?? {})) q.set(k, v);
    const dolap = this.b.dolap
      .map((m) => m.replace(/,/g, " ").trim())
      .filter(Boolean)
      .slice(0, 30)
      .join(",");
    if (dolap) q.set("dolap", dolap);
    if (devam && this.iz.length) q.set("ozet", this.iz.slice(-12).join("\n"));
    if (this.b.hafizaAcik()) {
      const h = this.b.hafiza();
      if (h) q.set("hafiza", h);
      q.set("hatirla", "1");
    }
    const ws = new WebSocket(`${WS}/api/canli?${q}`);
    this.ws = ws;
    ws.onmessage = (e) => {
      if (this.ws === ws) this.mesaj(e.data);
    };
    ws.onclose = () => this.kanalKapandi(ws);
    // Açılmayan ya da açılıp susan bağlantı sonsuza dek beklenmez (süreler pişirmedekiyle aynı).
    this.kanalZ = window.setTimeout(() => this.kanalKapandi(ws), ACILMA_MS);
    ws.onopen = () => {
      if (this.ws !== ws) return;
      clearTimeout(this.kanalZ);
      this.kanalZ = window.setTimeout(() => this.kanalKapandi(ws), KOPUK_MS);
    };
  }

  /** Bağlantı koptu ya da süresinde kurulamadı: birkaç kez yeniden denenir, olmazsa sohbet biter. */
  private kanalKapandi(ws: WebSocket) {
    if (this.ws !== ws || this.bitirildi) return;
    this.kanaliKapat();
    this.hazir = false;
    if (this.kapanis) return this.bitir(this.kapanis);
    this.yanitVar = this.susturuldu = false; // yarım kalan söz bitmez: yeni bağlantıda sessizlik yeniden sayılır
    if (this.hazirT && Date.now() - this.hazirT > SAGLAM_MS) this.deneme = 0;
    this.hazirT = 0;
    if (this.deneme++ < EN_COK_DENEME) window.setTimeout(() => this.baglan(true), 600);
    else this.bitir({ tur: "kapat", kod: "baglanti", neden: t("Bağlantı koptu. İnternetini kontrol edip yeniden sorabilirsin.") });
  }

  private kanaliKapat() {
    clearTimeout(this.kanalZ);
    const ws = this.ws;
    this.ws = null;
    if (ws && ws.readyState <= 1) {
      try {
        ws.close(1000, "bitti");
      } catch {
        /* zaten kapalı */
      }
    }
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
      case "sofrato.hazir":
        clearTimeout(this.kanalZ);
        this.hazir = true;
        this.hazirT = Date.now();
        this.baslaT ||= Date.now();
        this.hal = "canli";
        this.alt = "dinliyor";
        this.sonSes = Date.now();
        break;
      case "response.created":
        this.yanitVar = true;
        this.susturuldu = false;
        this.yeniYanit = true;
        if (!this.ses?.caliyor) this.alt = "dusunuyor";
        break;
      case "response.done":
        this.yanitVar = false;
        this.susturuldu = false;
        this.sonSes = Date.now();
        if (!this.ses?.caliyor) this.konusmaBitti(300);
        break;
      case "speech_started":
        this.sonSes = Date.now();
        if (this.ses?.caliyor && this.b.ayar.kulaklik) this.sesiKes();
        break;
      case "sofrato.altyazi":
        this.altyaziEkle(x.d || "");
        break;
      case "sofrato.iz":
        if (x.satir) {
          this.iz.push(x.satir);
          if (this.iz.length > 24) this.iz.splice(0, this.iz.length - 24);
        }
        break;
      case "sofrato.arac":
        this.arac(x);
        break;
      case "sofrato.durdu":
        if (x.kod === "yenile" && !this.kapanis) {
          // Eski kanalın kapanışı ikinci bir deneme başlatmasın.
          this.kanaliKapat();
          this.hazir = this.yanitVar = this.susturuldu = false;
          this.hazirT = 0;
          this.deneme = 0;
          window.setTimeout(() => this.baglan(true), 300);
        } else if (this.ws && /^(yukari|sunucu$|acik_oturum$|kopuk$)/.test(x.kod || "")) this.kanalKapandi(this.ws); // pişirmedeki gibi: şefle bağlantı koptu
        else if (this.kapanis) this.bitir(this.kapanis);
        else this.bitir({ tur: "kapat", kod: x.kod || "durdu", neden: x.neden ? t(x.neden) : null, odemeli: x.odemeli });
        break;
    }
  }

  private arac(x: Olay) {
    if (x.ad === "goster" && Array.isArray(x.idler)) {
      const idler = [...new Set(x.idler.filter((i) => typeof i === "string"))].slice(0, 4);
      if (idler.length) {
        this.oneriler = idler;
        titres("hafif");
      }
    } else if (x.ad === "ac" && x.id) {
      this.vedalas({ tur: "ac", id: x.id });
    } else if (x.ad === "yeni" && x.baslik) {
      this.vedalas({ tur: "yeni", baslik: x.baslik, alt: x.alt || "" });
    } else if (x.ad === "hatirla" && x.not) {
      this.b.hatirla(x.not);
    }
  }

  /** Şef tarifi açıyor ya da yazdırıyor: sözünü bitirince sohbet kapanır. */
  private vedalas(s: SohbetSonu) {
    if (this.kapanis) return;
    this.kapanis = s;
    titres("basari");
    clearTimeout(this.vedaZ);
    this.vedaZ = window.setTimeout(() => this.bitir(s), VEDA_EN_GEC_MS);
  }

  /** Kullanıcı ekrandaki bir öneriye dokundu: şefin sözü kesilir, tarif açılır. */
  sec(id: string) {
    this.bitir({ tur: "ac", id });
  }

  private calma(caliyor: boolean) {
    clearTimeout(this.kuyrukZ);
    if (caliyor) {
      this.alt = "konusuyor";
      this.sonSes = Date.now();
      return;
    }
    this.konusmaBitti(this.yanitVar ? 2500 : 350);
  }

  private konusmaBitti(ms: number) {
    clearTimeout(this.kuyrukZ);
    this.kuyrukZ = window.setTimeout(() => {
      if (this.ses?.caliyor) return;
      this.sonSes = Date.now();
      if (this.kapanis && !this.yanitVar) return this.bitir(this.kapanis);
      if (this.hal === "canli") this.alt = "dinliyor";
    }, ms);
  }

  /** Şefin sözünü keser. */
  sesiKes() {
    this.ses?.kes();
    this.susturuldu = this.yanitVar;
    if (this.hal === "canli") this.alt = "dinliyor";
  }

  mikrofonDegistir() {
    this.mikrofonAcik = !this.mikrofonAcik;
    this.sonSes = Date.now();
    titres("hafif");
  }

  private mikrofonParcasi(pcm: ArrayBuffer, rms: number) {
    const konusma = rms > Math.max(0.018, this.taban * 3);
    if (konusma && this.mikrofonAcik) this.sonSes = Date.now();
    else this.taban = this.taban * 0.97 + rms * 0.03;
    if (!this.hazir || !this.mikrofonAcik || this.kapanis || document.hidden) return;
    if (this.alt === "konusuyor" && !this.b.ayar.kulaklik) return; // yankı olmasın diye şef konuşurken dinlemeyiz
    this.gonder({ type: "ses", d: b64(pcm) });
  }

  private altyaziEkle(d: string) {
    if (this.yeniYanit) {
      this.tamAltyazi = "";
      this.yeniYanit = false;
    }
    this.tamAltyazi += d;
    this.altyazi = altyaziKirp(this.tamAltyazi, 220);
  }

  /** Uzun sessizlikte (kimse konuşmuyor) sohbet kendiliğinden biter. */
  private sessizKur() {
    clearInterval(this.sessizZ);
    this.sessizZ = window.setInterval(() => {
      if (this.bitirildi || this.hal !== "canli") return;
      if (this.ses?.caliyor || this.yanitVar) return;
      if (Date.now() - this.sonSes > SESSIZ_MS) this.bitir({ tur: "kapat", kod: "sessiz", neden: null });
    }, 5000);
  }

  /** Uygulama arka plana geçerse sohbet biter (şef kamera görmüyor; dönüşte yeniden sorulur). */
  gorunurluk(gizli: boolean) {
    if (gizli && !this.bitirildi && !this.kapanis) this.bitir({ tur: "kapat", kod: "arka_plan", neden: null });
  }

  bitir(s: SohbetSonu = { tur: "kapat", kod: "kullanici", neden: null }) {
    if (this.bitirildi) return;
    this.bitirildi = true;
    this.hal = "bitti";
    [this.kuyrukZ, this.vedaZ].forEach(clearTimeout);
    clearInterval(this.sessizZ);
    this.kanaliKapat();
    this.ses?.kapat();
    this.ses = null;
    this.akisiKapat();
    this.uyanik.birak();
    const sureSn = this.baslaT ? Math.round((Date.now() - this.baslaT) / 1000) : 0;
    this.b.bitti(s, sureSn);
  }

  private akisiKapat() {
    this.akis?.getTracks().forEach((k) => k.stop());
    this.akis = null;
  }
}
