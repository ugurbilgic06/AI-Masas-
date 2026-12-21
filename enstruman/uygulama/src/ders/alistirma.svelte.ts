// Alıştırma motoru: bir çalışın (sayım, metronom, kayıt, değerlendirme) ve örnek çalmanın bütün hâlleri.
//
//   hazir ──Çal──▶ sayim (4 tık) ──▶ caliyor ──süre dolunca / Bitir──▶ degerlendiriliyor ──▶ sonuc
//
// Akort ve "notayı bul" alıştırmaları zamanlı değildir: Gosterge sürekli dinler (gosterge.svelte.ts).
// Ekranlar ve canlı hoca yalnız buradaki durumu okur ve baslat/durdur/ornekCal'ı çağırır.

import { dil, t } from "../dil/dil";
import { ui } from "../cekirdek/uygulama.svelte";
import { titres, Uyanik } from "../cekirdek/platform";
import { sesAraligi } from "../icerik/katalog";
import type { Adim, Enstruman } from "../icerik/tipler";
import { degerlendir, gecikmeBul, planKur, planSuresi, type Plan, type Sonuc } from "../muzik/degerlendir";
import { Cozumleyici, enstrumanAyari } from "../muzik/ozellik";
import { akorSesi, notaSesi, tiniBul } from "../muzik/sentez";
import { notaMidi, notalar as notaListesi } from "../muzik/nota";
import { sesMotoru } from "./ses";

export type AlistirmaHali = "hazir" | "sayim" | "caliyor" | "degerlendiriliyor" | "sonuc";

export class Alistirma {
  hal = $state<AlistirmaHali>("hazir");
  /** Sayımda kalan tık (4, 3, 2, 1). */
  sayim = $state(0);
  /** Çalarken şu anki vuruş (0'dan; sayımda -1). */
  vurus = $state(-1);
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
  private readonly adim: () => Adim;
  private cozumleyici: Cozumleyici | null = null;
  private z = 0;
  private t0 = 0;
  private tiklar: number[] = [];
  private bitis = 0;
  private cozum: ((s: Sonuc | null) => void) | null = null;
  private ornekZ = 0;
  private readonly uyanik = new Uyanik();
  private baslaT = 0;

  constructor(enst: Enstruman | undefined, adim: () => Adim) {
    this.enst = enst;
    this.adim = adim;
  }

  get zamanli(): boolean {
    const a = this.adim();
    return a.tur === "nota" || a.tur === "akor" || a.tur === "ritim" || a.tur === "serbest";
  }

  /** Dersteki ya da seçilen tempo. */
  get gecerliTempo(): number {
    return this.tempo ?? this.adim().hedef?.tempo ?? 60;
  }

  /** Çalışı başlatır; değerlendirme bitince sonuç döner (iptal edilirse null). ek: hocanın tempo ve tekrar isteği. */
  async baslat(ek: { tempo?: number | null; tekrar?: number | null } = {}): Promise<Sonuc | null> {
    if (this.hal === "sayim" || this.hal === "caliyor" || this.hal === "degerlendiriliyor") return null;
    this.ornekDurdur();
    const plan = planKur(this.adim(), this.enst, ui.katalog, { tempo: ek.tempo ?? this.tempo, tekrar: ek.tekrar });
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
    this.tiklar = [];
    const ses = ui.kayit.ayar.metronom ?? 0.8;
    for (let i = 0; i < plan.sayim; i++) {
      const c = this.t0 - (plan.sayim - i) * b;
      this.tiklar.push(c);
      motor.tik(c, i === 0, ses);
    }
    if (plan.tur !== "serbest" && this.metronomAcik)
      for (let v = 0; v < plan.vurusSayisi; v++) motor.tik(this.t0 + v * b, v % 4 === 0, ses * 0.7);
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
    const b = 60 / p.tempo;
    if (simdi < this.t0) {
      this.hal = "sayim";
      // İlk tıktan önceki 0,4 sn de ilk sayı görünür (4'lük sayımda "5" çıkmasın).
      this.sayim = Math.min(p.sayim, Math.max(1, Math.ceil((this.t0 - simdi) / b)));
      return;
    }
    this.hal = "caliyor";
    this.sayim = 0;
    this.vurus = Math.floor((simdi - this.t0) / b);
    this.ilerleme = Math.min(1, (simdi - this.t0) / Math.max(0.1, this.bitis - this.t0));
    if (simdi >= this.bitis) this.bitir();
  }

  /** Çalışı bitirir ve değerlendirir (serbest çalmada erken bitirme). */
  bitir() {
    if (this.hal !== "caliyor" && this.hal !== "sayim") return;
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
      ui.calismaEkle((Date.now() - this.baslaT) / 1000);
      titres(s.basarili ? "basari" : "hafif");
      const cz = this.cozum;
      this.cozum = null;
      cz?.(s);
    }, 30);
  }

  /** Çalışı değerlendirmeden durdurur. */
  iptal() {
    clearInterval(this.z);
    const motor = sesMotoru();
    motor.planliDurdur();
    if (motor.cozumleyici === this.cozumleyici) motor.cozumleyici = null;
    this.cozumleyici?.kayitBitir();
    this.cozumleyici = null;
    this.uyanik.birak();
    if (this.hal !== "sonuc") this.hal = this.sonuc ? "sonuc" : "hazir";
    this.vurus = -1;
    const cz = this.cozum;
    this.cozum = null;
    cz?.(null);
  }

  sifirla() {
    this.iptal();
    this.sonuc = null;
    this.hal = "hazir";
  }

  // ---------- örnek çalma ----------

  /** Alıştırmanın örneğini sentez sesle çalar (tempo: hocanın isteği ya da seçilen). Süresini (sn) döndürür. */
  ornekCal(tempo?: number | null): number {
    this.ornekDurdur();
    const a = this.adim();
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    const tini = tiniBul(this.enst?.id, this.enst?.aile);
    const ses = 0.7;
    let t = motor.simdi + 0.15;
    const bas = t;
    const h = a.hedef ?? {};
    if (a.tur === "akort" || (a.tur === "durus" && this.enst?.akortlar?.length)) {
      for (const n of this.enst?.akortlar?.[0]?.teller ?? []) {
        const m = notaMidi(n);
        if (m == null) continue;
        motor.zamanla(notaSesi(m, 1.4, sr, tini, ses, m), sr, t);
        t += 1.1;
      }
    } else if (a.tur === "bul" || (a.tur === "nota" && h.notalar)) {
      const plan = a.tur === "nota" ? planKur(a, this.enst, ui.katalog, { tempo: tempo ?? this.tempo }) : null;
      if (plan) {
        const b = 60 / plan.tempo;
        for (const n of plan.notalar) if (n.midi != null) motor.zamanla(notaSesi(n.midi, Math.max(0.25, n.sure * b * 0.98), sr, tini, ses, n.midi), sr, t + n.t * b);
        for (const n of plan.eslik) if (n.midi != null) motor.zamanla(notaSesi(n.midi, Math.max(0.25, n.sure * b * 0.98), sr, tini, ses * 0.6, n.midi + 3), sr, t + n.t * b);
        t += plan.vurusSayisi * b;
      } else {
        for (const m of notaListesi(h.notalar)) {
          if (m == null) continue;
          motor.zamanla(notaSesi(m, 1.6, sr, tini, ses, m), sr, t);
          t += 1.3;
        }
      }
    } else if (a.tur === "akor" || a.tur === "ritim") {
      const plan = planKur(a, this.enst, ui.katalog, { tempo: tempo ?? this.tempo, tekrar: 1 });
      if (plan) {
        const b = 60 / plan.tempo;
        const ritimNotasi = this.ritimNotasi();
        for (const v of plan.vuruslar) {
          const akor = plan.akorlar.find((x) => v.vurus >= x.bas - 1e-6 && v.vurus < x.bas + x.sure);
          const notalar = akor?.notalar.length ? akor.notalar : ritimNotasi;
          const sure = Math.max(0.2, (plan.akorlar.length ? 1 : 0.9) * b);
          const y = notalar.length > 1 ? akorSesi(notalar, sure, sr, tini, v.tur, v.tur === "Y" ? ses * 0.8 : ses) : notaSesi(notalar[0], sure, sr, tini, ses);
          motor.zamanla(y, sr, t + v.vurus * b);
        }
        // Örnekte metronom da duyulsun.
        for (let i = 0; i < plan.vurusSayisi; i++) motor.tik(t + i * b, i % 4 === 0, 0.35);
        t += plan.vurusSayisi * b;
      }
    }
    const sure = Math.max(0, t - bas);
    this.ornekCaliyor = sure > 0;
    clearTimeout(this.ornekZ);
    this.ornekZ = window.setTimeout(() => (this.ornekCaliyor = false), sure * 1000 + 400);
    return sure;
  }

  /** Ritim alıştırmasının telinin sesi (hedef.tel'deki ilk nota adı ya da en kalın tel). */
  private ritimNotasi(): number[] {
    const teller = this.enst?.akortlar?.[0]?.teller ?? [];
    const tel = this.adim().hedef?.tel ?? "";
    const m = /(\d)\. tel/.exec(tel);
    if (m && teller.length) {
      const i = teller.length - parseInt(m[1], 10);
      const n = notaMidi(teller[i] ?? "");
      if (n != null) return [n];
    }
    if (/dört|four|boş tellerle|birlikte/i.test(tel) && teller.length) return teller.map((x) => notaMidi(x)!).filter((x) => x != null);
    const ilk = notaMidi(teller[0] ?? "");
    return [ilk ?? 52];
  }

  ornekDurdur() {
    if (!this.ornekCaliyor) return;
    sesMotoru().planliDurdur();
    this.ornekCaliyor = false;
    clearTimeout(this.ornekZ);
  }

  kapat() {
    this.iptal();
    this.ornekDurdur();
  }
}
