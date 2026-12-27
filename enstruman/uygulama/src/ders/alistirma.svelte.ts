// Alıştırma motoru: bir çalışın (sayım, metronom, kayıt, değerlendirme) ve örnek çalmanın bütün hâlleri.
//
//   hazir ──Çal──▶ sayim (4 tık) ──▶ caliyor ──süre dolunca / Bitir──▶ degerlendiriliyor ──▶ sonuc
//   hazir ──Birlikte çal──▶ sayim ──▶ caliyor (rehber ses + imleç, kayıt yok) ──▶ hazir (ya da önceki sonuc)
//   Örnek: rehber ses + imleç (konum), hâl değişmez.
//
// Akort ve "notayı bul" alıştırmaları zamanlı değildir: Gosterge sürekli dinler (gosterge.svelte.ts).
// Ekranlar ve canlı hoca yalnız buradaki durumu okur ve baslat/durdur/ornekCal'ı çağırır.

import { dil, t } from "../dil/dil";
import { ui } from "../cekirdek/uygulama.svelte";
import { titres, Uyanik } from "../cekirdek/platform";
import { sesAraligi } from "../icerik/katalog";
import type { Adim, Enstruman } from "../icerik/tipler";
import { akorNotalari, degerlendir, gecikmeBul, planKur, planSuresi, type Plan, type Sonuc } from "../muzik/degerlendir";
import { Cozumleyici, enstrumanAyari } from "../muzik/ozellik";
import { akorSesi, notaSesi, tiniBul } from "../muzik/sentez";
import { notaMidi, notalar as notaListesi } from "../muzik/nota";
import { vurusSesi } from "../muzik/vurmali";
import { sesMotoru } from "./ses";

export type AlistirmaHali = "hazir" | "sayim" | "caliyor" | "degerlendiriliyor" | "sonuc";

export class Alistirma {
  hal = $state<AlistirmaHali>("hazir");
  /** Sayımda kalan tık (4, 3, 2, 1). */
  sayim = $state(0);
  /** Çalarken şu anki vuruş (0'dan; sayımda -1). Örnekte ve birlikte çalarken de ilerler. */
  vurus = $state(-1);
  /** Vuruşun kesirli konumu (imleç: vurmalı desende bölüm bölüm). */
  konum = $state(-1);
  /** Birlikte çalma (rehber sesle, değerlendirmesiz) sürüyor. */
  birlikteMi = $state(false);
  /** Çalışın ilerlemesi (0-1). */
  ilerleme = $state(0);
  sonuc = $state<Sonuc | null>(null);
  /** Kullanıcının seçtiği tempo (yoksa dersteki). */
  tempo = $state<number | null>(null);
  metronomAcik = $state(true);
  /** Örnek çalıyor mu. */
  ornekCaliyor = $state(false);
  /** Mikrofon izni yok. */
  izinYok = $state(false);
  /** Son çalışın planı (ekrandaki dizide vuruş vurgusu için). */
  plan = $state<Plan | null>(null);

  private readonly enst: Enstruman | undefined;
  private readonly adim: () => Adim | undefined;
  private cozumleyici: Cozumleyici | null = null;
  private z = 0;
  private t0 = 0;
  /** t0'ın saati: kesintiden sonra ses bağlamı yenilenirse süren çalış iptal edilir. */
  private saat: AudioContext | null = null;
  private tiklar: number[] = [];
  private bitis = 0;
  private cozum: ((s: Sonuc | null) => void) | null = null;
  private ornekZ = 0;
  private ornekA = 0;
  private birlikteCozum: ((sure: number | null) => void) | null = null;
  private readonly uyanik = new Uyanik();
  private baslaT = 0;

  constructor(enst: Enstruman | undefined, adim: () => Adim | undefined) {
    this.enst = enst;
    this.adim = adim;
  }

  get zamanli(): boolean {
    const a = this.adim();
    return !!a && (a.tur === "nota" || a.tur === "akor" || a.tur === "ritim" || a.tur === "serbest" || a.tur === "vurmali");
  }

  /** Ölçülen çalışta metronom tıkı çalar mı (yalnız kulaklıkla; hoparlörde susar). */
  get tikOlcumde(): boolean {
    return this.metronomAcik && !!ui.kayit.ayar.kulaklik;
  }

  /** Dersteki ya da seçilen tempo. */
  get gecerliTempo(): number {
    const a = this.adim();
    if (this.tempo) return this.tempo;
    if (a?.tur === "vurmali") return planKur(a, this.enst, ui.katalog, { tekrar: 1 })?.tempo ?? 70;
    return a?.hedef?.tempo ?? 60;
  }

  /** Çalışı başlatır; değerlendirme bitince sonuç döner (iptal edilirse null). ek: hocanın tempo ve tekrar isteği. */
  async baslat(ek: { tempo?: number | null; tekrar?: number | null } = {}): Promise<Sonuc | null> {
    if (this.enst?.puansiz || this.hal === "sayim" || this.hal === "caliyor" || this.hal === "degerlendiriliyor") return null;
    this.ornekDurdur();
    const a = this.adim();
    const plan = a ? planKur(a, this.enst, ui.katalog, { tempo: ek.tempo ?? this.tempo, tekrar: ek.tekrar }) : null;
    if (!plan) return null;
    const motor = sesMotoru();
    try {
      await motor.mikrofonAc();
      this.izinYok = false;
    } catch {
      this.izinYok = true;
      return null;
    }
    const [alt, ust] = sesAraligi(this.enst);
    this.cozumleyici = new Cozumleyici(enstrumanAyari(alt, ust));
    motor.cozumleyici = this.cozumleyici;
    this.cozumleyici.kayitBaslat();
    this.plan = plan;
    this.sonuc = null;
    const b = 60 / plan.tempo;
    const simdi = motor.simdi;
    this.t0 = simdi + 0.4 + plan.sayim * b;
    this.saat = motor.ctx;
    this.tiklar = [];
    const ses = ui.kayit.ayar.metronom ?? 0.8;
    for (let i = 0; i < plan.sayim; i++) {
      const c = this.t0 - (plan.sayim - i) * b;
      this.tiklar.push(c);
      motor.tik(c, i === 0, ses);
    }
    // Ölçülen çalışta tık yalnız kulaklıkta: hoparlörden gelen tık mikrofona girer ve vuruş ya da nota sanılır
    // (darbukasız denemede telefon tıkları "zamanında vuruş" diye raporlamıştı). Sayım tıkları kalır.
    if (plan.tur !== "serbest" && this.tikOlcumde)
      for (let v = 0; v < plan.vurusSayisi; v++) motor.tik(this.t0 + v * b, v % (plan.olcu ?? 4) === 0, ses * 0.7);
    this.bitis = plan.tur === "serbest" ? this.t0 + plan.sureSn : this.t0 + planSuresi(plan) - plan.sayim * b;
    this.hal = plan.sayim ? "sayim" : "caliyor";
    this.sayim = plan.sayim;
    this.vurus = -1;
    this.ilerleme = 0;
    this.baslaT = Date.now();
    void this.uyanik.iste();
    titres("hafif");
    clearInterval(this.z);
    this.z = window.setInterval(() => this.tur(), 30);
    return new Promise((c) => (this.cozum = c));
  }

  private tur() {
    const motor = sesMotoru();
    const simdi = motor.simdi;
    const p = this.plan;
    if (!p) return;
    if (motor.ctx !== this.saat) return this.iptal();
    const b = 60 / p.tempo;
    if (simdi < this.t0) {
      this.hal = "sayim";
      // İlk tıktan önceki 0,4 sn de ilk sayı görünür (4'lük sayımda "5" çıkmasın).
      this.sayim = Math.min(p.sayim, Math.max(1, Math.ceil((this.t0 - simdi) / b)));
      return;
    }
    this.hal = "caliyor";
    this.sayim = 0;
    this.konum = (simdi - this.t0) / b;
    this.vurus = Math.floor(this.konum);
    this.ilerleme = Math.min(1, (simdi - this.t0) / Math.max(0.1, this.bitis - this.t0));
    if (simdi >= this.bitis) {
      if (this.birlikteMi) this.birlikteBitti(true);
      else this.bitir();
    }
  }

  /** Çalışı bitirir ve değerlendirir (serbest çalmada erken bitirme). */
  bitir() {
    if (this.hal !== "caliyor" && this.hal !== "sayim") return;
    if (this.birlikteMi) return this.birlikteBitti(false);
    clearInterval(this.z);
    const motor = sesMotoru();
    motor.planliDurdur();
    const c = this.cozumleyici;
    const p = this.plan;
    if (!c || !p) return;
    c.kayitBitir();
    motor.cozumleyici = null;
    this.hal = "degerlendiriliyor";
    this.uyanik.birak();
    // Ekran "değerlendiriliyor"u göstersin diye bir kare sonra.
    window.setTimeout(() => {
      const ayar = ui.kayit.ayar;
      const kayit = { kareler: c.kareler, ses: c.ses, sesN: c.sesN, sesT0: c.sesT0, t0: this.t0, tiklar: this.tiklar, gecikme: ayar.kulaklik ? null : (ayar.gecikme ?? null) };
      let s: Sonuc;
      try {
        s = degerlendir(p, kayit, { enst: this.enst, dil: dil(), ad: ui.adlandirma });
      } catch (e) {
        console.error(e);
        s = { basarili: false, puan: 0, baslik: t("Değerlendirilemedi"), satirlar: [{ durum: "kotu", metin: t("Bir sorun oldu. Tekrar dene.") }], rapor: "Telefon bu çalışı değerlendiremedi (uygulama hatası)." };
      }
      // Hoparlörden duyulan sayım tıklarından cihaz gecikmesi öğrenilir (kulaklıkta tık mikrofona gelmez).
      const g = gecikmeBul(c.kareler, this.tiklar);
      if (g != null && !ayar.kulaklik) {
        ui.kayit.ayar.gecikme = Math.round(g * 1000) / 1000;
        ui.kaydet();
      }
      this.cozumleyici = null;
      this.sonuc = s;
      this.hal = "sonuc";
      this.vurus = -1;
      this.konum = -1;
      ui.calismaEkle((Date.now() - this.baslaT) / 1000);
      titres(s.basarili ? "basari" : "hafif");
      const cz = this.cozum;
      this.cozum = null;
      cz?.(s);
    }, 30);
  }

  /** Çalışı değerlendirmeden durdurur. */
  iptal() {
    if (this.birlikteMi) return this.birlikteBitti(false);
    clearInterval(this.z);
    const motor = sesMotoru();
    motor.planliDurdur();
    if (motor.cozumleyici === this.cozumleyici) motor.cozumleyici = null;
    this.cozumleyici?.kayitBitir();
    this.cozumleyici = null;
    this.uyanik.birak();
    if (this.hal !== "sonuc") this.hal = this.sonuc ? "sonuc" : "hazir";
    this.vurus = -1;
    this.konum = -1;
    const cz = this.cozum;
    this.cozum = null;
    cz?.(null);
  }

  sifirla() {
    this.iptal();
    this.sonuc = null;
    this.hal = "hazir";
  }

  // ---------- örnek çalma ve birlikte çalma ----------

  /**
   * Planın rehber sesini t0'dan başlayarak zamanlar (nota, akor, ritim, vurmalı); metronom tıkı isteğe bağlı.
   * Bitiş saatini döndürür.
   */
  private rehberKur(plan: Plan, t0: number, kazanc: number, tikSes: number): number {
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    const tini = tiniBul(this.enst?.id, this.enst?.aile);
    const b = 60 / plan.tempo;
    if (plan.tur === "nota") {
      for (const n of plan.notalar) if (n.midi != null) motor.zamanla(notaSesi(n.midi, Math.max(0.25, n.sure * b * 0.98), sr, tini, kazanc, n.midi), sr, t0 + n.t * b);
      for (const n of plan.eslik) if (n.midi != null) motor.zamanla(notaSesi(n.midi, Math.max(0.25, n.sure * b * 0.98), sr, tini, kazanc * 0.6, n.midi + 3), sr, t0 + n.t * b);
    } else if (plan.tur === "akor" || plan.tur === "ritim") {
      const ritim = this.ritimNotalari();
      const olcu = Math.max(1, this.adim()?.hedef?.olcu ?? 4);
      for (const v of plan.vuruslar) {
        const akor = plan.akorlar.find((x) => v.vurus >= x.bas - 1e-6 && v.vurus < x.bas + x.sure);
        const notalar = akor?.notalar.length ? akor.notalar : ritim[Math.floor(v.vurus / olcu + 1e-6) % ritim.length];
        const sure = Math.max(0.2, (plan.akorlar.length ? 1 : 0.9) * b);
        const y = notalar.length > 1 ? akorSesi(notalar, sure, sr, tini, v.tur, v.tur === "Y" ? kazanc * 0.8 : kazanc) : notaSesi(notalar[0], sure, sr, tini, kazanc);
        motor.zamanla(y, sr, t0 + v.vurus * b);
      }
    } else if (plan.tur === "vurmali") {
      plan.vuruslar.forEach((v, i) => motor.zamanla(vurusSesi([...v.tur], sr, this.enst?.id, kazanc, 3 + (i % 4)), sr, t0 + v.vurus * b));
    }
    if (tikSes > 0) for (let i = 0; i < plan.vurusSayisi; i++) motor.tik(t0 + i * b, i % (plan.olcu ?? 4) === 0, tikSes);
    return t0 + plan.vurusSayisi * b;
  }

  /** İmleç: rehber çalarken konum ve vuruş (örnekte; birlikte çalmada tur() günceller). */
  private imlecSur(t0: number, b: number, bitis: number) {
    clearInterval(this.ornekA);
    this.ornekA = window.setInterval(() => {
      const simdi = sesMotoru().simdi;
      if (simdi >= bitis || !this.ornekCaliyor) {
        clearInterval(this.ornekA);
        if (this.hal !== "sayim" && this.hal !== "caliyor") {
          this.konum = -1;
          this.vurus = -1;
        }
        return;
      }
      this.konum = simdi < t0 ? -1 : (simdi - t0) / b;
      this.vurus = this.konum < 0 ? -1 : Math.floor(this.konum);
    }, 30);
  }

  /**
   * Alıştırmanın örneğini sentez sesle çalar (tempo: hocanın isteği ya da seçilen; tekrar: zamanlı alıştırmada tur).
   * Süresini (sn) döndürür; çalınacak bir şey yoksa 0.
   */
  ornekCal(tempo?: number | null, tekrar?: number | null): number {
    this.ornekDurdur();
    const a = this.adim();
    if (!a) return 0;
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    const tini = tiniBul(this.enst?.id, this.enst?.aile);
    const ses = 0.7;
    let t = motor.simdi + 0.15;
    const bas = t;
    const h = a.hedef ?? {};
    const plan = a.tur === "nota" || a.tur === "akor" || a.tur === "ritim" || a.tur === "vurmali" ? planKur(a, this.enst, ui.katalog, { tempo: tempo ?? this.tempo, tekrar: tekrar ?? 1 }) : null;
    if (plan && (plan.vuruslar.length || plan.notalar.length)) {
      // Zamanlı alıştırma: rehber ses + hafif metronom, imleç ekranda ilerler.
      const tikSes = plan.tur === "nota" ? 0 : plan.tur === "vurmali" ? 0.3 : 0.35;
      t = this.rehberKur(plan, bas, plan.tur === "vurmali" ? 0.75 : ses, tikSes);
      this.ornekCaliyor = true;
      this.imlecSur(bas, 60 / plan.tempo, t);
    } else if (a.tur === "akort" || (a.tur === "durus" && this.enst?.akortlar?.length)) {
      for (const n of this.enst?.akortlar?.[0]?.teller ?? []) {
        const m = notaMidi(n);
        if (m == null) continue;
        motor.zamanla(notaSesi(m, 1.4, sr, tini, ses, m), sr, t);
        t += 1.1;
      }
    } else if (a.tur === "bul" || (a.tur === "nota" && h.notalar)) {
      for (const m of notaListesi(h.notalar)) {
        if (m == null) continue;
        motor.zamanla(notaSesi(m, 1.6, sr, tini, ses, m), sr, t);
        t += 1.3;
      }
    }
    const sure = Math.max(0, t - bas);
    this.ornekCaliyor = sure > 0;
    clearTimeout(this.ornekZ);
    this.ornekZ = window.setTimeout(() => (this.ornekCaliyor = false), sure * 1000 + 400);
    return sure;
  }

  /**
   * Birlikte çalma: bir ölçü sayım, sonra rehber ses ve metronomla alıştırma (tekrar tur); imleç ekranda ilerler,
   * telefon ölçmez. Bitince süresini (sn), durdurulursa ya da çalınacak bir şey yoksa null döndürür.
   */
  async birlikte(ek: { tempo?: number | null; tekrar?: number | null } = {}): Promise<number | null> {
    if (this.hal === "sayim" || this.hal === "caliyor" || this.hal === "degerlendiriliyor") return null;
    this.ornekDurdur();
    const a = this.adim();
    const plan = a && (a.tur === "nota" || a.tur === "akor" || a.tur === "ritim" || a.tur === "vurmali") ? planKur(a, this.enst, ui.katalog, { tempo: ek.tempo ?? this.tempo, tekrar: ek.tekrar ?? 2 }) : null;
    if (!plan || !(plan.vuruslar.length || plan.notalar.length)) return null;
    const motor = sesMotoru();
    const b = 60 / plan.tempo;
    const sayim = Math.max(2, Math.min(plan.olcu ?? 4, 4));
    this.plan = plan;
    this.t0 = motor.simdi + 0.4 + sayim * b;
    this.saat = motor.ctx;
    const ses = ui.kayit.ayar.metronom ?? 0.8;
    for (let i = 0; i < sayim; i++) motor.tik(this.t0 - (sayim - i) * b, i === 0, ses);
    this.bitis = this.rehberKur(plan, this.t0, plan.tur === "vurmali" ? 0.7 : 0.6, this.metronomAcik ? ses * 0.6 : 0) + 0.3;
    this.birlikteMi = true;
    this.hal = "sayim";
    this.sayim = sayim;
    this.vurus = -1;
    this.konum = -1;
    this.ilerleme = 0;
    this.baslaT = Date.now();
    void this.uyanik.iste();
    titres("hafif");
    clearInterval(this.z);
    this.z = window.setInterval(() => this.tur(), 30);
    return new Promise((c) => (this.birlikteCozum = c));
  }

  /** Birlikte çalma bitti (tamam: süre doldu) ya da durduruldu. */
  private birlikteBitti(tamam: boolean) {
    clearInterval(this.z);
    if (!tamam) sesMotoru().planliDurdur();
    this.uyanik.birak();
    this.birlikteMi = false;
    this.hal = this.sonuc ? "sonuc" : "hazir";
    this.sayim = 0;
    this.vurus = -1;
    this.konum = -1;
    if (tamam) ui.calismaEkle((Date.now() - this.baslaT) / 1000);
    const cz = this.birlikteCozum;
    this.birlikteCozum = null;
    cz?.(tamam ? Math.max(0, (Date.now() - this.baslaT) / 1000) : null);
  }

  /** Ritim alıştırmasında çalınan sesler, ölçü ölçü (alıştırmanın resmindeki akor ya da teller); resmi yoksa en kalın tel. */
  private ritimNotalari(): number[][] {
    const r = this.adim()?.hedef?.resim;
    const akor = r?.akorlar ? akorNotalari(r.akorlar.split(/\s+/)[0], this.enst, ui.katalog).notalar : [];
    if (akor.length) return [akor];
    const notalar = notaListesi(r?.notalar).filter((x): x is number => x != null);
    if (notalar.length) return r?.birlikte ? [notalar] : notalar.map((x) => [x]);
    return [[notaMidi(this.enst?.akortlar?.[0]?.teller[0] ?? "") ?? 52]];
  }

  ornekDurdur() {
    clearInterval(this.ornekA);
    if (!this.ornekCaliyor) return;
    sesMotoru().planliDurdur();
    this.ornekCaliyor = false;
    clearTimeout(this.ornekZ);
    if (this.hal !== "sayim" && this.hal !== "caliyor") {
      this.konum = -1;
      this.vurus = -1;
    }
  }

  kapat() {
    this.iptal();
    this.ornekDurdur();
  }
}
