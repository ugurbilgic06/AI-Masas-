<script lang="ts">
  // Ders: alıştırmalar sırayla. Her alıştırmada anlatım, görsel (nota dizisi, akor şekli, klavye, sap, vuruş deseni),
  // tempo ve örnek; "Birlikte çal" rehber sesle (ölçmeden), "Çal" ile telefon dinler ve değerlendirir. Canlı hoca açıksa
  // üstte sahne şeridi: hoca göster (örnek), birlikte çal, sen çal (dinle) düzeniyle yürütür, telefonun raporuyla
  // düzeltir. "tanis-<enstrüman>" dersinde listede alıştırma yok: hoca desen ya da notalar verdikçe ekranda
  // "Hocanın alıştırması" açılır (derste de bir parçayı ayrıca göstermek için).
  import { onMount, tick, untrack } from "svelte";
  import { dil, t, turkceMi } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { yasDenetle } from "../cekirdek/yas";
  import { PLATFORM, yasalAdres } from "../cekirdek/ortam";
  import { ayarlarAcilir, ayarlariAc, calisirkenAcik, disAc } from "../cekirdek/platform";
  import { adimMetni, adimYeri, dersBasligi, enstrumanAdi, tanitMetin } from "../icerik/katalog";
  import { hafizaMetni, notEkle } from "../icerik/hafiza";
  import { planKur, type Sonuc } from "../muzik/degerlendir";
  import { akorOkunusu, notaAdi, notaMidi, notalar as notaListesi } from "../muzik/nota";
  import { bosTeller, konumlar, sapTuru, yerMetni } from "../muzik/sap";
  import { notaSesi, tiniBul } from "../muzik/sentez";
  import { desenCoz, desenYazimi, vurusAdi, vurusSesi, vurusTarifi } from "../muzik/vurmali";
  import type { Adim } from "../icerik/tipler";
  import { Alistirma } from "../ders/alistirma.svelte";
  import { CanliHoca, type AracSonucu, type HocaAlistirmasi } from "../ders/canli.svelte";
  import { Metronom } from "../ders/metronom.svelte";
  import { mikrofonBirak, sesMotoru } from "../ders/ses";
  import AkortPaneli from "../ders/AkortPaneli.svelte";
  import BulPaneli from "../ders/BulPaneli.svelte";
  import CanliKatman from "../ders/CanliKatman.svelte";
  import AkorSekli from "../tasarim/bilesenler/AkorSekli.svelte";
  import DurusResmi from "../tasarim/bilesenler/DurusResmi.svelte";
  import ElResmi from "../tasarim/bilesenler/ElResmi.svelte";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import { durusAynali } from "../tasarim/durus";
  import Klavye from "../tasarim/bilesenler/Klavye.svelte";
  import NotaDizisi from "../tasarim/bilesenler/NotaDizisi.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import RitimDeseni from "../tasarim/bilesenler/RitimDeseni.svelte";
  import SapResmi from "../tasarim/bilesenler/SapResmi.svelte";
  import VurusDeseni from "../tasarim/bilesenler/VurusDeseni.svelte";
  import VurusRehberi from "../tasarim/bilesenler/VurusRehberi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AnaSayfaDugmesi from "../tasarim/bilesenler/AnaSayfaDugmesi.svelte";
  import SonucKarti from "../tasarim/bilesenler/SonucKarti.svelte";

  let { id, adim: ilkAdim, canli: canliIste = false, donus = false }: { id: string; adim?: number; canli?: boolean; donus?: boolean } = $props();

  // Ekran ders kimliğiyle anahtarlıdır (App.svelte): kimlik değişince bileşen baştan kurulur.
  // svelte-ignore state_referenced_locally
  const dersId = id;
  const tanis = dersId.startsWith("tanis-");
  const ders = ui.ders(dersId);
  const e = ui.enstruman(tanis ? dersId.slice(6) : ders?.enstruman);
  // Ek çalgıların akort, bul ve serbest adımları da puansız. Hocanın
  // verdiği geçici alıştırma bu kuralı değiştirmez.
  const puansiz = !!e?.puansiz;
  const il = ui.ilerleme(dersId);
  const adimlar = ders?.adimlar ?? [];
  // svelte-ignore state_referenced_locally
  let no = $state(Math.max(0, Math.min(Math.max(0, adimlar.length - 1), ilkAdim ?? il.adim ?? 0)));
  /** Hocanın derste verdiği alıştırma (tanışmada ve bir parçayı ayrıca göstermek için); adım değişince kalkar. */
  let gecici = $state<Adim | null>(null);
  const adim = $derived<Adim | undefined>(gecici ?? adimlar[no]);
  const h = $derived(adim?.hedef ?? {});
  const alistirma = new Alistirma(e, () => gecici ?? adimlar[no]);
  const metronom = new Metronom();
  let ekranda = true;
  let digerSonuc = $state<Sonuc | null>(null);
  let bitti = $state(false);
  let hoca = $state<CanliHoca | null>(null);
  let hocaNeden = $state<string | null>(null);
  /** Son canlı dersin bitiş kodu (canli.svelte.ts ya da sunucu): bilgi kartının düğmeleri buna göre seçilir. */
  let kapanis = $state<string | null>(null);
  /** Ücretsiz dersler bugünlük dolu; dakikası ya da aboneliği olan girebiliyor (canli.svelte.ts). */
  let satinAlinca = $state<boolean | undefined>();
  const bugunDolu = $derived((kapanis === "ip_tavan" && satinAlinca !== false) || (kapanis === "gunluk_tavan" && !!satinAlinca));
  /** Kendi süresi ya da bugünün ücretsiz süresi doldu: satış açıksa dakika seçeneği görünür. */
  const sureBitti = $derived(kapanis === "kota" || bugunDolu);
  /** Mikrofon izni verilmediği için başlamadı. */
  const izinYok = $derived(kapanis === "izin");
  let onayPaneli = $state(false);
  /** Biten canlı derste telefonun saydığı kalan süre: sunucu dersin son yarım dakikasını geç yazabilir. */
  let hocaKalan = $state(Infinity);
  const kalanDk = $derived(ui.durum.kalan_sn != null ? Math.floor(Math.min(ui.durum.kalan_sn, hocaKalan) / 60) : null);
  const ucretsizDk = $derived(Math.min(ui.ucretsizDk, kalanDk ?? 0));
  let takilirsan = $state(false);
  let video = $state<HTMLVideoElement>();
  let akortPaneli = $state<ReturnType<typeof AkortPaneli>>();
  let cubukBoyu = $state(0);
  let kaydirici = $state<HTMLElement>();
  /** Hoca "dinle" dediğinde akort ve bul alıştırmalarında ölçüm bitince raporu bekleyen. */
  let bekleyenRapor: ((r: string | null) => void) | null = null;
  /** Hocanın resimli rehberde gösterdiği vuruş (no her vuruşta artar: halka yeniden yayılır). */
  let rehberGoster = $state<{ h: string; no: number } | null>(null);
  const vurmali = e?.dinleme === "vurmali";
  const solak = $derived(ui.kayit.ayar.el === "sol");

  const piyano = e?.aile === "klavyeli";
  const sekiller = $derived(e ? (ui.katalog.sekiller[e.id] ?? {}) : {});
  const goruntuPlan = $derived(adim && e ? planKur(adim, e, ui.katalog, { tempo: alistirma.tempo, tekrar: 1 }) : null);
  const calisPlan = $derived(alistirma.hal !== "hazir" && alistirma.plan ? alistirma.plan : goruntuPlan);
  const sonuc = $derived(alistirma.sonuc ?? digerSonuc);
  const calisiyor = $derived(alistirma.hal === "sayim" || alistirma.hal === "caliyor");
  const zamanli = $derived(!!adim && (adim.tur === "nota" || adim.tur === "akor" || adim.tur === "ritim" || adim.tur === "serbest" || adim.tur === "vurmali"));
  // Ek akorlarda çalgıya özgü akor sesleri yok. Genel bir sesi örnek diye çalma.
  const rehber = $derived(zamanli && adim?.tur !== "serbest" && !(puansiz && adim?.tur === "akor"));
  const vDesen = $derived(adim?.tur === "vurmali" && adim.hedef?.desen ? desenCoz(adim.hedef.desen, { bolum: adim.hedef.bolum, olcu: adim.hedef.olcu_yazi, ad: adimMetni(adim, "baslik") }) : null);
  const akorAdlari = $derived(h.akorlar ? [...new Set(h.akorlar.split(/\s+/).filter(Boolean))] : []);
  const tekAkor = $derived(adim?.tur === "akor" && akorAdlari.length === 1 && !!sekiller[akorAdlari[0]] && !!h.vurus && h.vurus.trim().split(/\s+/).length <= 4);
  const etkinAkor = $derived.by(() => {
    const p = calisPlan;
    if (!p || alistirma.vurus < 0) return null;
    return p.akorlar.find((a) => alistirma.vurus >= a.bas && alistirma.vurus < a.bas + a.sure)?.ad ?? null;
  });
  /** Çalınan notanın dizideki sırası (çalmıyorken -1). */
  const notaSirasi = $derived.by(() => {
    const v = alistirma.konum;
    return v < 0 ? -1 : (calisPlan?.notalar.findIndex((n) => v >= n.t && v < n.t + n.sure) ?? -1);
  });
  // Telli çalgıda sap resmi: her notanın teli ve yeri. Birlikte çalmada dizi iki tur döner, yerler aynı kalır.
  const sapYerleri = $derived(adim?.tur === "nota" || adim?.tur === "bul" ? konumlar(notaListesi(h.notalar), e, h.konum) : []);
  const sapVar = $derived(sapYerleri.some(Boolean));
  const sapYeri = (i: number) => sapYerleri[i % sapYerleri.length] ?? null;
  const etkinYer = $derived(notaSirasi < 0 ? null : sapYeri(notaSirasi));
  const sonrakiYer = $derived.by(() => {
    if (alistirma.hal !== "sayim" && notaSirasi < 0) return null;
    for (let i = notaSirasi + 1; i < (calisPlan?.notalar.length ?? 0); i++) if (sapYeri(i)) return sapYeri(i);
    return null;
  });
  // Ritim ve serbest alıştırmanın resmi: akor şekilleri ya da çalınacak teller.
  const resimAkorlari = $derived(h.resim?.akorlar?.split(/\s+/).filter((ad) => sekiller[ad]) ?? []);
  const resimYerleri = $derived(konumlar(notaListesi(h.resim?.notalar), e, h.resim?.konum).filter((k) => !!k));
  const ritimTeli = $derived.by(() => {
    const v = alistirma.konum;
    const kutular = h.vurus?.split(/\s+/).filter(Boolean) ?? [];
    if (adim?.tur !== "ritim" || v < 0 || !kutular.length || !resimYerleri.length) return null;
    const olcu = h.olcu ?? 4;
    const no = Math.floor((v * kutular.length) / olcu + 1e-6);
    if (kutular[no % kutular.length] === "-") return null;
    return { no, yerler: h.resim?.birlikte ? resimYerleri : [resimYerleri[Math.floor(v / olcu) % resimYerleri.length]] };
  });
  const akorDurumu = $derived.by(() => {
    const s = alistirma.sonuc;
    const p = alistirma.plan;
    const d: Record<string, "dogru" | "yakin" | "yanlis" | "sessiz"> = {};
    if (!s?.akorIsaretleri || !p) return d;
    const sira = { dogru: 0, yakin: 1, sessiz: 2, yanlis: 3 } as const;
    p.akorlar.forEach((a, i) => {
      const x = s.akorIsaretleri![i];
      if (x && (!d[a.ad] || sira[x] > sira[d[a.ad]])) d[a.ad] = x;
    });
    return d;
  });
  const TUR_ADI: Record<string, string> = { durus: t("Hazırlık"), akort: t("Akort"), nota: t("Notalar"), bul: t("Notayı bul"), akor: t("Akorlar"), ritim: t("Ritim"), serbest: t("Serbest çal"), vurmali: t("Ritim deseni") };

  onMount(() => {
    let gizliydi = document.hidden;
    const gorunurluk = () => {
      // iOS çıkışı bazen ancak dönüşte, sayfa yeniden görünürken haber verir: yine de çıkılmıştır.
      if (document.hidden || !gizliydi) {
        hoca?.gorunurluk(true);
        alistirma.iptal();
        metronom.durdur();
      }
      gizliydi = document.hidden;
      if (!gizliydi) hoca?.gorunurluk(false);
    };
    document.addEventListener("visibilitychange", gorunurluk);
    const ekraniBirak = calisirkenAcik();
    // Açılan alıştırma kalınan yer olur (Çalış'taki "Devam et" ve hocanın kaldığı yerden devamı buna bakar).
    if (!tanis && no !== il.adim) ui.adimYaz(dersId, no);
    if (canliIste || tanis) {
      if (!donus) void hocaHazirla();
      else {
        donusKartiniYenile();
        if (kapanis === "kota") void sureyeBak();
      }
    }
    return () => {
      ekranda = false;
      document.removeEventListener("visibilitychange", gorunurluk);
      ekraniBirak();
      hoca?.bitir(null, "istemci_kapatti");
      alistirma.kapat();
      metronom.durdur();
      sesMotoru().mikrofonKapat();
    };
  });

  // ---------- alıştırma ----------

  function sonucKaydet(s: Sonuc, adimNo: number) {
    if (!s.basarili) return;
    const tamam = ui.adimTamam(dersId, adimNo, s.puan || null);
    // Hoca varken ilerlemeyi hoca yürütür; yalnızken son alıştırma başarılıysa ders biter.
    if (tamam && !hoca && adimNo === adimlar.length - 1) window.setTimeout(() => (bitti = true), 900);
  }

  async function calistir(tempo: number | null, tekrar: number | null): Promise<Sonuc | null> {
    metronom.durdur();
    const adimNo = no;
    const hocadan = !!gecici;
    resimGorunsun();
    const s = await alistirma.baslat({ tempo, tekrar });
    mikrofonSal();
    if (s && !hocadan) sonucKaydet(s, adimNo);
    return s;
  }

  async function cal() {
    sesMotoru();
    hoca?.calmayaBasladi();
    const s = await calistir(null, null);
    if (hoca) hoca.raporGonder(s ? s.rapor : "Öğrenci çalışı yarıda kesti; telefon değerlendirmedi.");
  }

  function olcumBitti(rapor: string, basarili: boolean, baslik: string) {
    const s: Sonuc = { basarili, puan: basarili ? 100 : 0, baslik, satirlar: [{ durum: basarili ? "iyi" : "orta", metin: rapor }], rapor };
    digerSonuc = s;
    if (!gecici) sonucKaydet(s, no);
    if (bekleyenRapor) {
      bekleyenRapor(rapor);
      bekleyenRapor = null;
    } else hoca?.raporGonder(rapor);
  }

  function hazirim() {
    if (puansiz) alistirma.ornekDurdur();
    ui.adimTamam(dersId, no, null);
    if (no + 1 < adimlar.length) adimaGit(no + 1);
    else bitti = true;
  }

  function adimaGit(n: number, hocadan = false) {
    if (gecici && n === no) {
      // Hocanın alıştırmasından dersteki adıma dönüş.
      geciciKaldir();
      return;
    }
    if (n === no && !bitti) return;
    if (n >= adimlar.length) {
      bitti = true;
      return;
    }
    alistirma.kapat();
    alistirma.sifirla();
    alistirma.tempo = null;
    metronom.durdur();
    digerSonuc = null;
    takilirsan = false;
    gecici = null;
    bekleyenRapor?.(null);
    bekleyenRapor = null;
    if (hocadan && !il.tamam.includes(no)) ui.adimTamam(dersId, no, null);
    no = Math.max(0, n);
    bitti = false;
    mikrofonSal();
    ui.adimYaz(dersId, no);
    if (!hocadan) hoca?.adimDegisti(no);
    if (hoca?.hal !== "canli" || !adimlar[no]?.cizim) kaydirici?.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Telefon dinlemiyorsa mikrofonu bırakır: iPhone'da örnekler görüşme sesiyle değil medya sesiyle çalar, mikrofon işareti yanık kalmaz. */
  function mikrofonSal() {
    if (ekranda && !hoca && !calisiyor && adim?.tur !== "akort" && adim?.tur !== "bul") mikrofonBirak();
  }

  // ---------- resimli vuruş rehberi ----------

  /** Bir vuruşun sesini çalar (rehberde dokunulan ya da hocanın gösterdiği). */
  function vurusCal(harf: string) {
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    motor.zamanla(vurusSesi([harf], sr, e?.id, 0.75, 3), sr, motor.simdi + 0.03);
  }

  /** Öğrenci rehberde bir vuruşa dokundu: sesi çalar; canlı hoca o sesi öğrencinin vuruşu sanmasın. */
  function rehberDokun(harf: string) {
    if (calisiyor || alistirma.hal === "degerlendiriliyor") return;
    vurusCal(harf);
    hoca?.yerelSes(1200);
  }

  /** Öğrenci sap resminde bir notaya dokundu: sesi çalar; canlı hoca o sesi öğrencinin çalışı sanmasın. */
  function notaCal(midi: number) {
    if (calisiyor || alistirma.hal === "degerlendiriliyor" || !e) return;
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    motor.zamanla(notaSesi(midi, 1.6, sr, tiniBul(e.id, e.aile), 0.7, midi), sr, motor.simdi + 0.03);
    hoca?.yerelSes(1800);
  }

  // Duraklatma ve izin kartlarıyla açılan kamera, orta bölümün en üstünde.
  $effect(() => {
    if (hocaNeden || hoca?.hal === "bekliyor" || hoca?.hal === "hazirlik" || hoca?.kameraAcik || (bitti && !gecici)) {
      kaydirici?.scrollTo({ top: 0 });
    }
  });

  // Canlı derste duruş anlatılırken resmi görünür alana getir.
  $effect(() => {
    if (hoca?.hal !== "canli" || gecici || !adimlar[no]?.cizim) return;
    const z = setTimeout(resimGorunsun, 350);
    return () => clearTimeout(z);
  });

  // Başlık ve alt denetimler kaydırıcının dışında kalır.
  function resimGorunsun() {
    const el = kaydirici?.querySelector<HTMLElement | SVGElement>(".durus, .gorsel :is(.bul, .rehber, .sap, .akorlar, .klavye), .tanis-rehber :is(.rehber, .sap)");
    if (!el || !kaydirici) return;
    const kutu = kaydirici.getBoundingClientRect();
    const { top: ust, bottom: alt } = kutu;
    const r = el.getBoundingClientRect();
    if (r.top >= ust + 8 && r.bottom <= alt - 8) return;
    kaydirici.scrollBy({ top: r.top - ust - 12, behavior: "smooth" });
  }

  /** Hocanın vurus_goster aracı: rehberde vuruşun yeri ve eli yanar, ses tekrar kez çalar. */
  async function vurusGoster(harf: string, tekrar: number | null): Promise<AracSonucu> {
    const h = harf.trim().toUpperCase().slice(0, 1);
    if (!vurmali || !e) return { hata: "Bu enstrümanda resimli vuruş rehberi yok." };
    if (!vurusTarifi(h, e.id)) return { hata: `Bu enstrümanda "${harf}" vuruşu yok. D, T, K, S ya da H kullan (enstrümanda olanı).` };
    if (calisiyor || alistirma.hal === "degerlendiriliyor") return { hata: "Öğrenci şu an çalıyor; vuruş gösterilmedi." };
    metronom.durdur();
    if (alistirma.ornekCaliyor) alistirma.ornekDurdur();
    const n = Math.max(1, Math.min(6, Math.round(tekrar ?? 3)));
    resimGorunsun();
    await new Promise((c) => setTimeout(c, 450));
    const bas = Date.now();
    for (let i = 0; i < n; i++) {
      rehberGoster = { h, no: i + 1 };
      vurusCal(h);
      await new Promise((c) => setTimeout(c, 1000));
    }
    const sure = (Date.now() - bas) / 1000;
    // Yer ve el bir süre daha yanık kalsın (öğrenci baksın), sonra rehber dinlenmeye döner.
    const son = rehberGoster;
    setTimeout(() => {
      if (rehberGoster === son) rehberGoster = null;
    }, 2500);
    const r = vurusTarifi(h, e.id, solak);
    return { sure: Math.round(sure * 10) / 10, ozet: `${vurusAdi(h, e.id)} (${h}) resimli rehberde gösterildi ve ${n} kez çalındı: ${r ? `${r.el}, ${r.nasil}, ${r.nerede}` : ""}` };
  }

  /** Öğrenci örneği ya da birlikte çalmayı kendisi başlattı (hocanın aracı değil); canlı hoca açıksa ona haber verilir. */
  let kendiGosterim: "ornek" | "birlikte" | null = null;

  function ornek() {
    sesMotoru();
    if (alistirma.ornekCaliyor) {
      alistirma.ornekDurdur();
      return;
    }
    const sure = alistirma.ornekCal();
    if (sure) resimGorunsun();
    if (!sure || !hoca) return;
    kendiGosterim = "ornek";
    hoca.ogrenciGosterimi("ornek", true);
    const bas = Date.now();
    const bak = () => {
      if (kendiGosterim !== "ornek") return;
      if (alistirma.ornekCaliyor && Date.now() - bas < sure * 1000 + 3000) return void setTimeout(bak, 150);
      kendiGosterim = null;
      hoca?.ogrenciGosterimi("ornek", false, alistirmaOzeti(null, 1));
    };
    setTimeout(bak, 150);
  }

  async function birlikteCal() {
    sesMotoru();
    metronom.durdur();
    if (alistirma.ornekCaliyor) alistirma.ornekDurdur();
    resimGorunsun();
    if (hoca) {
      kendiGosterim = "birlikte";
      hoca.ogrenciGosterimi("birlikte", true);
    }
    const sure = await alistirma.birlikte({});
    if (kendiGosterim === "birlikte") {
      kendiGosterim = null;
      hoca?.ogrenciGosterimi("birlikte", false, sure != null ? alistirmaOzeti(null, 2) : "yarıda kesildi");
    }
  }

  // ---------- hocanın alıştırması ----------

  /** Hocanın verdiği desen ya da notalardan alıştırma; okunamazsa null. */
  function hocaAlistirmasi(x: HocaAlistirmasi | null): Adim | null {
    if (!x || !e) return null;
    const baslik = String(x.baslik ?? "").replace(/\s+/g, " ").trim().slice(0, 48);
    if (x.desen) {
      const d = desenCoz(x.desen, { bolum: x.bolum, olcu: x.olcu, ad: baslik });
      if (!d) return null;
      return { tur: "vurmali", baslik: baslik || d.ad, anlatim: "", hocadan: true, hedef: { desen: d.id === "ozel" ? desenYazimi(d) : d.id, bolum: d.bolum, olcu_yazi: d.olcu || undefined, tempo: d.tempo } };
    }
    if (x.notalar) {
      const parca = String(x.notalar).trim().split(/\s+/).filter(Boolean).slice(0, 24);
      if (!parca.length || parca.some((p) => p !== "-" && notaMidi(p) == null) || parca.every((p) => p === "-")) return null;
      const tempo = undefined;
      return { tur: "nota", baslik: baslik || t("Hocanın ezgisi"), anlatim: "", hocadan: true, hedef: { notalar: parca.join(" "), sureler: x.sureler ? String(x.sureler).slice(0, 120) : undefined, tempo } };
    }
    return null;
  }

  /** Hoca yeni bir alıştırma verdiyse ekranda açar. Okunamazsa hata metni döner. */
  function geciciUygula(x: HocaAlistirmasi | null): string | null {
    if (!x || (!x.desen && !x.notalar)) return null;
    const yeni = hocaAlistirmasi(x);
    if (!yeni) return x.desen ? "Desen okunamadı: yalnız D, T, K, S, H ve - kullan ya da hazır ritim adı ver." : "Notalar okunamadı: bilimsel ad kullan (C4, F#3, Bb4), sus için -.";
    const ayni = gecici && JSON.stringify(gecici.hedef) === JSON.stringify(yeni.hedef) && gecici.baslik === yeni.baslik;
    if (!ayni) {
      alistirma.kapat();
      alistirma.sifirla();
      alistirma.tempo = null;
      metronom.durdur();
      digerSonuc = null;
      gecici = yeni;
      kaydirici?.scrollTo({ top: 0, behavior: "smooth" });
    }
    return null;
  }

  function geciciKaldir() {
    alistirma.kapat();
    alistirma.sifirla();
    alistirma.tempo = null;
    digerSonuc = null;
    gecici = null;
  }

  /** Ekrandaki alıştırmanın hocaya giden kısa tanımı. */
  function alistirmaOzeti(tempo: number | null, tekrar: number | null): string {
    const a = adim;
    if (!a) return "";
    const baslik = a.baslik;
    if (a.tur === "vurmali" && vDesen) return `"${baslik}" deseni ${desenYazimi(vDesen)}${vDesen.olcu ? ` (${vDesen.olcu})` : ""}, tempo ${tempo ?? alistirma.gecerliTempo}, ${tekrar ?? 1} tur; ekranda imleçle gösterildi`;
    if (a.tur === "nota" && a.hedef?.notalar) return `"${baslik}" notaları ${a.hedef.notalar}, tempo ${tempo ?? alistirma.gecerliTempo}; ekranda ${sapVar && e ? `sapın resminde yerleri yandı (${yerMetni(sapYerleri, e)})` : "gösterildi"}`;
    return `"${baslik}" (${a.tur})`;
  }

  async function ornekBekle(tempo: number | null, tekrar: number | null): Promise<AracSonucu> {
    if (alistirma.hal === "sayim" || alistirma.hal === "caliyor" || alistirma.hal === "degerlendiriliyor") return { hata: "Öğrenci şu an çalıyor; örnek çalınmadı." };
    metronom.durdur();
    const sure = alistirma.ornekCal(tempo, tekrar);
    if (!sure) return { hata: tanis || !adimlar.length ? "Ekranda çalınacak alıştırma yok. ornek_cal aracına desen (vurmalıda) ya da notalar ver." : "Bu alıştırmanın çalınacak örneği yok (duruş ya da hazırlık)." };
    const bas = Date.now();
    while (alistirma.ornekCaliyor && Date.now() - bas < sure * 1000 + 3000) await new Promise((c) => setTimeout(c, 100));
    const gecen = (Date.now() - bas) / 1000;
    if (gecen + 0.6 < sure) return { durduruldu: true };
    return { sure: Math.round(sure * 10) / 10, ozet: alistirmaOzeti(tempo, tekrar) };
  }

  function tempoDegistir(d: number) {
    alistirma.tempo = Math.max(30, Math.min(200, alistirma.gecerliTempo + d));
  }

  // ---------- canlı hoca ----------

  let yasBekliyor = false;

  // Mağazadan dönüş ve sonradan gelen hak aynı kartı günceller. Hoca kendiliğinden bağlanmaz.
  function donusKartiniYenile() {
    const d = ui.durum;
    if (d.kalan_sn != null && d.kalan_sn < 15) {
      hocaNeden = ui.aboneMi ? t("Bu ayki canlı hoca süren doldu.") : t("Ücretsiz canlı hoca süren doldu.");
      kapanis = "kota";
    } else if (ui.bugunDolu) {
      hocaNeden = ui.bugunDolu;
      kapanis = d.ag_dolu ? "ip_tavan" : "gunluk_tavan";
      satinAlinca = d.satin_alinca;
    } else {
      hocaNeden = kapanis = null;
      hocaKalan = Infinity;
      if (ui.onayYeter(puansiz)) void hocaHazirla(false);
    }
  }

  // Kart açılırken eldeki eski bakiye kartı kapatmasın. Yalnız yeni yanıtı izle.
  $effect(() => {
    const d = ui.durum;
    untrack(() => {
      if (ekranda && !hoca && d.kalan_sn != null && kapanis && ["kota", "ip_tavan", "gunluk_tavan"].includes(kapanis)) donusKartiniYenile();
    });
  });

  // Mağaza ekranından ödeme izi olmadan dönüldüyse geç gelen dakikalar için kısa süre daha bak.
  async function sureyeBak() {
    for (let i = 0; i < 12 && ekranda && !hoca && sureBitti && !ui.kayit.odeme; i++) {
      await ui.durumYenile();
      if (i < 11 && sureBitti) await new Promise((r) => setTimeout(r, 10_000));
    }
  }

  /** Hocayı çağırır (önce gerekirse onay ve yaş). Başka ekrandan geri dönünce çağırmaz, yalnız şeridi açar. */
  async function hocaHazirla(cagir = true) {
    if (!e || hoca || yasBekliyor) return;
    if (!ui.onayYeter(puansiz)) {
      onayPaneli = true;
      return;
    }
    if (cagir) sesMotoru(); // iOS'ta ses ancak dokunuşun içinde açılır; aşağıda mağazanın yaş penceresi beklenebilir
    hocaNeden = null;
    kapanis = null;
    // ABD gibi mağazanın yaş güvencesi istediği yerlerde: 18 yaş altına canlı hoca kapalı (Google Gemini şartı).
    yasBekliyor = true;
    const yasK = await yasDenetle().finally(() => (yasBekliyor = false));
    if (yasK === "kucuk") {
      hocaNeden = t("Canlı hoca 18 yaş ve üstü içindir. Telefonun dinlediği alıştırmalar, akort ve metronom açık.");
      return;
    }
    if (yasK === "dogrulama") {
      hocaNeden = t("Canlı hoca için mağazanın yaş doğrulaması gerekiyor. Yaşını {0} üzerinden paylaşınca yeniden dene.", PLATFORM === "ios" ? "App Store" : "Google Play");
      return;
    }
    if (!ekranda || !e || hoca) return;
    hoca = new CanliHoca(
      {
        cihaz: ui.kayit.cihaz,
        enstruman: e.id,
        ders: dersId,
        seviye: ders?.seviye ?? "Çırak",
        el: ui.kayit.ayar.el ?? "sag",
        kulaklik: ui.kayit.ayar.kulaklik,
        adlandirma: ui.adlandirma,
        kamera: ui.kayit.ayar.kamera ?? "user",
        kameraAcik: !!ui.kayit.ayar.kamera_acik,
        kameraSecildi: (acik) => {
          ui.kayit.ayar.kamera_acik = acik;
          ui.kaydet();
        },
        mikrofonIzni: (verildi) => void ui.hocaAdimi(verildi ? "mikrofon" : "mikrofon_yok"),
        ilerleme: il,
        adim: () => no,
        kaydet: () => ui.kaydet(),
        adimaGec: (n) => adimaGit(n, true),
        dersBitti: () => {
          adimlar.forEach((_, i) => il.tamam.includes(i) || ui.adimTamam(dersId, i, null));
          bitti = true;
        },
        dinle: puansiz ? undefined : async (tempo, tekrar, ek) => {
          const hata = geciciUygula(ek);
          if (hata) return `Telefon dinlemedi: ${hata}`;
          if (adim?.tur === "akort" || adim?.tur === "bul") {
            digerSonuc = null;
            return new Promise((c) => (bekleyenRapor = c));
          }
          if (!zamanli) return "Bu alıştırma hazırlık; telefon ölçmez. Kameradan bak ya da öğrenciye sor.";
          if (tempo) alistirma.tempo = tempo;
          const s = await calistir(tempo, tekrar);
          return s ? s.rapor : null;
        },
        ornek: async (tempo, tekrar, ek) => {
          const hata = geciciUygula(ek);
          if (hata) return { hata };
          if (puansiz && !rehber) return { hata: "Bu adımda hazır örnek yok. Sözle anlat." };
          // Hocanın temposu ekranda da görünsün (öğrenci sonra aynı tempoda çalar).
          if (tempo && zamanli) alistirma.tempo = tempo;
          resimGorunsun();
          return ornekBekle(tempo, tekrar);
        },
        birlikte: async (tempo, tekrar, ek) => {
          const hata = geciciUygula(ek);
          if (hata) return { hata };
          if (!rehber) return { hata: "Bu alıştırmada birlikte çalma yok (yalnız notalı, akorlu, ritim ve vurmalı alıştırmalarda)." };
          metronom.durdur();
          if (tempo) alistirma.tempo = tempo;
          resimGorunsun();
          const bas = Date.now();
          const sure = await alistirma.birlikte({ tempo, tekrar });
          if (sure == null) {
            if (alistirma.hal === "sayim" || alistirma.hal === "caliyor" || alistirma.hal === "degerlendiriliyor") return { hata: "Öğrenci şu an çalıyor; birlikte çalma başlamadı." };
            return Date.now() - bas < 400 ? { hata: "Bu alıştırmanın birlikte çalınacak notası ya da vuruşu yok." } : { durduruldu: true };
          }
          return { sure: Math.round(sure), ozet: alistirmaOzeti(tempo, tekrar ?? 2) };
        },
        vurusGoster: vurmali ? vurusGoster : undefined,
        sapVar: !!sapTuru(e),
        metronom: (acik, tempo) => {
          if (tempo) metronom.degistir(tempo);
          else if (alistirma.tempo || h.tempo) metronom.degistir(alistirma.gecerliTempo);
          if (acik && !calisiyor) metronom.baslat();
          else metronom.durdur();
        },
        caliyorMu: () => alistirma.hal === "sayim" || alistirma.hal === "caliyor",
        durakla: () => {
          if (alistirma.hal === "sayim" || alistirma.hal === "caliyor") alistirma.iptal();
          metronom.durdur();
          bekleyenRapor?.(null);
          bekleyenRapor = null;
        },
        hafizaAcik: () => ui.kayit.ayar.hafiza !== false,
        hafiza: () => {
          const son = Object.entries(ui.kayit.ilerleme)
            .filter(([k, v]) => !k.startsWith("tanis-") && v.son)
            .sort((a, b) => (b[1].son ?? 0) - (a[1].son ?? 0))
            .slice(0, 5)
            .map(([k, v]) => {
              const d = ui.ders(k);
              return d ? { baslik: `${enstrumanAdi(ui.enstruman(d.enstruman) ?? e)}: ${d.baslik}`, t: v.son!, tamam: v.tamam.length, toplam: d.adimlar.length } : null;
            })
            .filter((x) => !!x);
          return hafizaMetni(ui.kayit.hafiza, son);
        },
        hatirla: (not) => {
          const yeni = notEkle(ui.kayit.hafiza, not, dersId);
          if (!yeni) return false;
          ui.kayit.hafiza = yeni;
          ui.kaydet();
          return true;
        },
        bitti: (neden, kod) => {
          const basladi = !!hoca?.basladi;
          satinAlinca = hoca?.satinAlinca;
          if (basladi) hocaKalan = hoca!.kalan;
          hoca = null;
          metronom.durdur();
          mikrofonSal();
          if (neden && kod !== "istemci_kapatti" && kod !== "istemci_bitirdi") hocaNeden = neden;
          kapanis = kod;
          if (!basladi && (kod === "baglanti" || kod === "yogun")) void ui.hocaAdimi("baglanamadi");
          if (kod === "kota" && !ui.aboneMi) void ui.hocaAdimi("sure_bitti");
          void ui.durumYenile();
        },
      },
      ui.durum.kalan_sn ?? 0,
    );
    if (!cagir) return;
    await tick(); // şeritteki video öğesi yerini alsın
    hocayiCagir();
  }

  function hocayiCagir() {
    sesMotoru();
    void hoca?.baslat(video ?? null);
  }

  function hocayiKapat() {
    const cagrildi = hoca?.hal !== "hazirlik";
    hoca?.bitir(null, "istemci_bitirdi");
    hoca = null;
    if (!cagrildi) kapanis = null;
  }

  function yasOnayla() {
    sesMotoru();
    ui.onayVer(puansiz);
    onayPaneli = false;
    void hocaHazirla();
  }
</script>

<!-- Tek akorda yanına hangi parmakların bastığını gösteren el. -->
{#snippet parmaklar(ad: string)}
  <div class="parmaklar">
    <ElResmi yanan={sekiller[ad].parmak.split("").map(Number)} ayna={solak} />
    <span class="kucuk soluk-yazi">{t("Parmaklar: 1 işaret, 2 orta, 3 yüzük, 4 serçe")}</span>
  </div>
{/snippet}

{#snippet dakikaDugmesi()}
  <button type="button" class="dugme hoca-dugme" onclick={() => ui.git({ ad: "abonelik", ek: true })}><Simge ad="hoca" boyut={20} /> {ui.aboneMi ? t("Ek dakika al") : t("Dakika al")}</button>
{/snippet}

{#snippet ilerleme()}
  {#if digerSonuc}
    <button type="button" class="dugme" onclick={() => (no + 1 < adimlar.length ? adimaGit(no + 1) : (bitti = true))}>{no + 1 < adimlar.length ? t("Sonraki") : t("Dersi bitir")} <Simge ad="ileri" boyut={18} /></button>
  {:else if gecici}
    <button type="button" class="dugme ince" onclick={geciciKaldir}>{t("Kapat")}</button>
  {:else}
    <button type="button" class="dugme ince" onclick={() => (no + 1 < adimlar.length ? adimaGit(no + 1) : (bitti = true))}>{t("Bu alıştırmayı geç")}</button>
  {/if}
{/snippet}

{#snippet tempoAyari()}
  <section class="ayarlar">
    <div class="tempo">
      <button type="button" class="ikon-dugme" aria-label={t("Yavaşlat")} disabled={calisiyor} onclick={() => tempoDegistir(-5)}><Simge ad="eksi" /></button>
      <span class="tempo-sayi"><b class="sayi">{alistirma.gecerliTempo}</b> <small>{t("vuruş/dk")}</small></span>
      <button type="button" class="ikon-dugme" aria-label={t("Hızlandır")} disabled={calisiyor} onclick={() => tempoDegistir(5)}><Simge ad="arti" /></button>
    </div>
    <button type="button" class={["cip", { sec: alistirma.metronomAcik }]} aria-pressed={alistirma.metronomAcik} disabled={calisiyor} onclick={() => (alistirma.metronomAcik = !alistirma.metronomAcik)}><Simge ad="metronom" boyut={16} /> {t("Metronom")}</button>
  </section>
{/snippet}

{#snippet resim()}
  {#if resimAkorlari.length}
    <div class="akorlar">
      {#each resimAkorlari as ad (ad)}<AkorSekli {ad} sekil={sekiller[ad]} {solak} boyut={resimAkorlari.length > 2 ? 104 : 132} />{/each}
      {#if resimAkorlari.length === 1}{@render parmaklar(resimAkorlari[0])}{/if}
    </div>
  {:else if e && resimYerleri.length}
    <SapResmi enst={e} ad={ui.adlandirma} yerler={resimYerleri} etkin={ritimTeli?.yerler} vurusNo={ritimTeli?.no ?? 0} {solak} cal={notaCal} kilitli={calisiyor || alistirma.hal === "degerlendiriliyor"} />
  {/if}
{/snippet}

<main class={["ekran ders", { "canli": !!hoca }]} style:--denetimler={hoca?.hal === "canli" ? cubukBoyu + "px" : "var(--alt)"}>
  <div class="ust-cubuk">
    <!-- Canlı derste başlık dar (süre ve kapatma düğmesi yanında): çıkış tek düğme olur ve ana sayfaya götürür. -->
    <button type="button" class="ikon-dugme cerceveli" aria-label={t("Dersten çık")} onclick={() => (hoca ? ui.anaSayfa() : ui.geri())}><Simge ad={hoca ? "ev" : "geri"} /></button>
    <span class="orta-baslik">{ders && e ? `${enstrumanAdi(e)} · ${t("Ders {0}", ders.sira)}` : e ? t("{0} ile tanış", enstrumanAdi(e)) : ""}</span>
    {#if !hoca}
      {#if e}<button type="button" class="ikon-dugme hoca-simge" aria-label={t("Canlı hocayla çal")} onclick={() => hocaHazirla()}><Simge ad="hoca" /></button>{/if}
      <AnaSayfaDugmesi />
    {:else}
      <span class="bosluk"></span>
    {/if}
  </div>

  <div class={["sayfa", { "calisma": !!adim && (gecici || (!tanis && !bitti)) }]} bind:this={kaydirici}>
    {#if hoca}
      <CanliKatman {hoca} bind:cubukBoyu bind:video cagir={hocayiCagir} kapat={hocayiKapat} />
    {/if}
    {#if hocaNeden}
      <div class="kart bilgi-kart" role="status">
        <p>{hocaNeden}{#if bugunDolu && ui.satisMumkun}{" "}{t("Dakikası ya da aboneliği olanlar bugün de derse girebilir.")}{/if}</p>
        {#if sureBitti && ui.satisMumkun}
          {@render dakikaDugmesi()}
        {:else if izinYok}
          <button type="button" class="dugme hoca-dugme" onclick={() => hocaHazirla()}><Simge ad="mik" boyut={20} /> {t("Tekrar dene")}</button>
          {#if ayarlarAcilir}<button type="button" class="dugme ikincil" onclick={ayarlariAc}>{t("Ayarları aç")}</button>{/if}
        {:else if kapanis && ["baglanti", "yogun", "anahtar_yok", "ders"].includes(kapanis)}
          <button type="button" class="dugme hoca-dugme" onclick={() => hocaHazirla()}><Simge ad="tekrar" boyut={20} /> {t("Tekrar dene")}</button>
        {:else if kapanis === "arka_plan" || kapanis === "mola"}
          <button type="button" class="dugme hoca-dugme" onclick={() => hocaHazirla()}><Simge ad="hoca" boyut={20} /> {t("Hocayı çağır")}</button>
        {/if}
      </div>
    {:else if !hoca && kapanis === "istemci_bitirdi" && !ui.aboneMi && kalanDk != null && kalanDk > 0}
      <div class="kart bilgi-kart" role="status">
        <p class="kalan"><Simge ad="saat" boyut={18} /> <b class="sayi">{t("{0} dk kaldı", kalanDk)}</b>{#if !ui.durum.paket_sn}{" · "}{t("Ücretsiz")}{/if}</p>
        <button type="button" class="dugme hoca-dugme" onclick={() => hocaHazirla()}><Simge ad="hoca" boyut={20} /> {t("Hocayı çağır")}</button>
        {#if ui.satisMumkun}<button type="button" class="dugme ikincil" onclick={() => ui.git({ ad: "abonelik" })}>{t("Planları gör")}</button>{/if}
      </div>
    {:else if !hoca && kapanis === "istemci_bitirdi" && kalanDk === 0}
      <div class="kart bilgi-kart" role="status">
        <p>{t("Canlı hoca süren bitti")}</p>
        {#if ui.satisMumkun}{@render dakikaDugmesi()}{/if}
      </div>
    {/if}

    {#if tanis && e && !gecici}
      <section class="tanis">
        <div class={["tanis-resim", "alan", `aile-${e.aile}`]}><EnstrumanResmi {e} olcek={0.78} /></div>
        <span class="rozet tam">{t("Hocayla tanış")}</span>
        <h1 class="h1">{enstrumanAdi(e)}</h1>
        <p class="tanit">{tanitMetin(e)}</p>
        {#if vurmali}
          <div class="tanis-rehber">
            <h2 class="h3">{t("Vuruşlar: dokun, yerini gör, sesini duy")}</h2>
            <VurusRehberi enstId={e.id} {solak} cal={rehberDokun} etkin={rehberGoster ? [rehberGoster.h] : null} vurusNo={rehberGoster?.no ?? 0} />
          </div>
        {:else if sapTuru(e)}
          <div class="tanis-rehber">
            <h2 class="h3">{t("Teller: dokun, adını gör, sesini duy")}</h2>
            <SapResmi enst={e} ad={ui.adlandirma} yerler={bosTeller(e)} {solak} cal={notaCal} />
          </div>
        {/if}
        <div class="sorular">
          <h2 class="h3">{t("Hocaya sorabileceklerin")}</h2>
          <ul>
            <li>{t("Nasıl tutulur, nasıl çalınır?")}</li>
            <li>{t("Sesi nasıl çıkar?")}</li>
            <li>{t("Hangi müziklerde duyulur?")}</li>
            <li>{t("Başlamak için ne gerekir?")}</li>
          </ul>
        </div>
      </section>
    {:else if bitti && ders && !gecici}
      <section class="bitti">
        {#if e}<div class="kutlama"><EnstrumanResmi {e} /></div>{/if}
        <h1 class="gosteri">{t("Ders bitti!")}</h1>
        <p class="ozet">{t("{0}: {1}/{2} alıştırma tamam.", dersBasligi(ders), il.tamam.length, adimlar.length)}</p>
      </section>
    {:else if adim && e}
      {#if gecici}
        <section class="adim hocadan">
          <p class="adim-ust"><span class="rozet hoca-rozet"><Simge ad="hoca" boyut={14} /> {t("Hocanın alıştırması")}</span> <span class="kucuk soluk-yazi">{TUR_ADI[adim.tur] ?? ""}</span></p>
          <h1 class="h1 adim-baslik">{adim.baslik}</h1>
          <p class="anlatim">{t("Önce dinle, sonra hocayla birlikte çal, en son tek başına çal.")}</p>
          <button type="button" class="bag geri-bag" disabled={calisiyor} onclick={geciciKaldir}><Simge ad="geri" boyut={16} /> {tanis ? t("Tanışmaya dön") : bitti ? t("Ders sonuna dön") : t("Dersteki alıştırmaya dön")}</button>
        </section>
      {:else}
      <nav class="adimlar" aria-label={t("Alıştırmalar")}>
        {#each adimlar as a, i (i)}
          <button type="button" class={["adim-nokta", { simdiki: i === no, tamam: il.tamam.includes(i) }]} aria-label={t("{0}. alıştırma: {1}", i + 1, adimMetni(a, "baslik"))} aria-current={i === no ? "step" : undefined} disabled={calisiyor} onclick={() => adimaGit(i)}>
            {#if il.tamam.includes(i)}<Simge ad="tamam" boyut={14} kalinlik={2.6} />{:else}{i + 1}{/if}
          </button>
        {/each}
      </nav>

      <section class="adim">
        <p class="adim-ust"><span class="rozet tam sayi">{t("Adım {0}/{1}", no + 1, adimlar.length)}</span> <span class="kucuk soluk-yazi">{TUR_ADI[adim.tur] ?? ""}</span></p>
        <h1 class="h1 adim-baslik">{adimMetni(adim, "baslik")}</h1>
        {#if adim.cizim}
          <DurusResmi ad={adim.cizim} etiket={adimMetni(adim, "baslik")} {solak} />
          {#if solak && durusAynali(adim.cizim)}<p class="kucuk soluk-yazi solak-notu">{t("Solak düzen açık: resim sana göre çevrildi. Yazıdaki sağ ve solu ters oku.")}</p>{/if}
        {/if}
      </section>
      {/if}

      <section class={["gorsel", { "durus-adimi": adim.tur === "durus" }]}>
        {#if alistirma.hal === "sayim"}
          <!-- Resmin köşesinde: öğrenci sayarken ilk notanın yerini görüp parmağını hazırlasın. -->
          <div class="sayim" aria-live="assertive">{#key alistirma.sayim}<span>{alistirma.sayim}</span>{/key}</div>
        {/if}

        {#if adim.tur === "nota" && calisPlan}
          {#if piyano}
            <Klavye notalar={[...new Set(calisPlan.notalar.map((n) => n.midi).filter((m) => m != null))]} etkin={calisPlan.notalar[notaSirasi]?.midi ?? null} ad={ui.adlandirma} />
          {:else if sapVar}
            <SapResmi enst={e} ad={ui.adlandirma} yerler={sapYerleri} isaretler={alistirma.sonuc?.isaretler} etkin={etkinYer ? [etkinYer] : null} vurusNo={notaSirasi} sonraki={sonrakiYer} {solak} cal={notaCal} kilitli={calisiyor || alistirma.hal === "degerlendiriliyor"} />
          {/if}
          <NotaDizisi notalar={calisPlan.notalar} ad={ui.adlandirma} vurus={alistirma.konum} isaretler={alistirma.sonuc?.isaretler} />
          {#if h.eslik}<p class="kucuk soluk-yazi">{t("Sol el eşliği: {0}", notaListesi(h.eslik).map((m) => (m == null ? "·" : notaAdi(m, ui.adlandirma))).join(" "))}</p>{/if}
        {:else if adim.tur === "akor"}
          {#if tekAkor && h.vurus}
            {const ad = $derived(akorAdlari[0])}
            <div class="akorlar tek-akor kart">
              <AkorSekli {ad} sekil={sekiller[ad]} {solak} durum={akorDurumu[ad]} etkin={etkinAkor === ad} />
              <div class="ritim">
                <RitimDeseni desen={h.vurus} olcu={h.olcu ?? 4} vurus={alistirma.konum} />
                {@render tempoAyari()}
              </div>
            </div>
            {@render parmaklar(ad)}
          {:else}
            <div class="akorlar">
              {#each akorAdlari as ad (ad)}
                {#if sekiller[ad]}
                  <AkorSekli {ad} sekil={sekiller[ad]} {solak} durum={akorDurumu[ad]} etkin={etkinAkor === ad} />
                {:else if piyano && ui.katalog.piyano_akor[ad]}
                  <div class={["piyano-akor", akorDurumu[ad], { etkin: etkinAkor === ad }]}>
                    <b>{ad}</b>
                    <Klavye notalar={notaListesi(ui.katalog.piyano_akor[ad]).filter((m) => m != null)} ad={ui.adlandirma} aralik={[48, 71]} />
                  </div>
                {:else}
                  <span class="akor-adi">{ad}</span>
                {/if}
              {/each}
              {#if akorAdlari.length === 1 && sekiller[akorAdlari[0]]}{@render parmaklar(akorAdlari[0])}{/if}
            </div>
          {/if}
          {#if akorAdlari.length > 1 || etkinAkor}
            <p class="akor-sirasi" aria-label={t("Akor sırası")}>
              {#each h.akorlar?.split(/\s+/).filter(Boolean) ?? [] as ad, i (i)}
                {#if i > 0}<span aria-hidden="true">→</span>{/if}<b class={{ etkin: etkinAkor === ad }}>{ad}</b>
              {/each}
              <span class="soluk-yazi">· {akorAdlari.map((a) => akorOkunusu(a, ui.adlandirma, dil())).join(", ")}</span>
            </p>
          {/if}
          {#if h.vurus && !tekAkor}<RitimDeseni desen={h.vurus} olcu={h.olcu ?? 4} vurus={alistirma.konum} />{/if}
        {:else if adim.tur === "vurmali" && vDesen}
          <VurusDeseni desen={vDesen} konum={alistirma.konum} enstId={e.id} tempo={alistirma.gecerliTempo} {solak} cal={rehberDokun} kilitli={calisiyor || alistirma.hal === "degerlendiriliyor"} zorla={rehberGoster} />
        {:else if adim.tur === "ritim" && h.vurus}
          {@render resim()}
          <RitimDeseni desen={h.vurus} olcu={h.olcu ?? 4} vurus={alistirma.konum} />
        {:else if !puansiz && adim.tur === "akort"}
          <AkortPaneli bind:this={akortPaneli} enst={e} bitir={(r, b) => olcumBitti(r, b, b ? t("Akort tamam") : t("Akort ölçüldü"))} />
        {:else if !puansiz && adim.tur === "bul" && h.notalar}
          {#key no}
            <BulPaneli enst={e} hedefler={h.notalar.split(/\s+/).filter(Boolean)} konum={h.konum} {solak} duyuldu={resimGorunsun} bitir={(r, b) => olcumBitti(r, b, b ? t("Buldun!") : t("Bir dahaki sefere"))} />
          {/key}
        {:else if adim.tur === "serbest"}
          {@render resim()}
          {#if !puansiz || h.sure_sn}
            <div class="serbest">
              <span class="sure sayi">{calisiyor ? Math.max(0, Math.ceil((1 - alistirma.ilerleme) * (h.sure_sn ?? 60))) : (h.sure_sn ?? 60)}</span>
              <span class="soluk-yazi">{t("saniye")}</span>
            </div>
          {/if}
        {/if}

        {#if h.yer && (adim.tur === "nota" || adim.tur === "akor" || adim.tur === "bul") && (!sapVar || (puansiz && adim.tur === "bul"))}
          <p class="yer"><b>{t("Nerede:")}</b> {adimYeri(adim)}</p>
        {/if}

        {#if alistirma.hal === "caliyor"}
          <div class="cubuk" aria-hidden="true"><i style:width="{alistirma.ilerleme * 100}%"></i></div>
        {/if}
      </section>

      {#if rehber}
        {#if !tekAkor}{@render tempoAyari()}{/if}
        {#if !puansiz && alistirma.metronomAcik && !ui.kayit.ayar.kulaklik}
          <!-- Hoparlörden gelen tık mikrofona girip vuruş sanılıyordu (Uğur, 21 Ara); ölçülen çalışta tık yalnız kulaklıkta. -->
          <p class="tik-not">{t("Sen çalarken tık yalnız kulaklıkta duyulur; hoparlörden gelen tık vuruş sanılır. Başlangıç sayımı her zaman duyulur.")}</p>
        {/if}
      {/if}

      {#if alistirma.izinYok}
        <p class="kart bilgi-kart" role="alert">{t("Telefonun seni duyabilmesi için mikrofon izni gerekiyor. Telefonun ayarlarından izin verip tekrar dene.")}</p>
      {/if}

      {#if alistirma.hal === "degerlendiriliyor"}
        <p class="kart bilgi-kart" aria-live="polite">{t("Dinlediklerim değerlendiriliyor…")}</p>
      {:else if !puansiz && sonuc}
        <SonucKarti {sonuc} />
      {/if}

      {#if !gecici}
        <p class="anlatim">{adimMetni(adim, "anlatim")}</p>
        {#if puansiz}<p class="kucuk soluk-yazi">{t("Telefon bu derste puan vermez. Hazır olduğunda sonraki adıma geç.")}</p>{/if}
        {#if adim.ipucu}<p class="ipucu"><Simge ad="bilgi" boyut={18} /> <span>{adimMetni(adim, "ipucu")}</span></p>{/if}
      {/if}
      {#if adim.bak || adim.kurtarma}
        <section class="kendine">
          {#if adim.bak}<p><b>{t("Kendini kontrol et:")}</b> {adimMetni(adim, "bak")}</p>{/if}
          {#if adim.kurtarma}
            <button type="button" class="bag" aria-expanded={takilirsan} onclick={() => (takilirsan = !takilirsan)}>{t("Takılırsan")} <Simge ad="asagi" boyut={16} /></button>
            {#if takilirsan}<p>{adimMetni(adim, "kurtarma")}</p>{/if}
          {/if}
        </section>
      {/if}
    {/if}
  </div>

  {#if adim && e && (gecici || (!bitti && !tanis))}
    <div class="alt-alan eylem">
      <div class="eylem-ic">
        {#if puansiz && !calisiyor}
          {#if rehber}
            <div class="iki">
              <button type="button" class="dugme ikincil" onclick={ornek}>{alistirma.ornekCaliyor ? t("Durdur") : t("Dinle")}</button>
              <button type="button" class="dugme ikincil" onclick={birlikteCal}>{t("Birlikte çal")}</button>
            </div>
          {/if}
          {#if gecici}
            <button type="button" class="dugme" onclick={geciciKaldir}>{t("Tamam")}</button>
          {:else}
            <button type="button" class="dugme" onclick={hazirim}>{no + 1 < adimlar.length ? t("Hazırım") : t("Dersi bitir")} <Simge ad="ileri" boyut={18} /></button>
          {/if}
        {:else if adim.tur === "akort"}
          <div class="iki">
            <button type="button" class={["dugme", { ikincil: !!digerSonuc }]} onclick={() => akortPaneli?.olcumuBitir()}>{t("Ölçümü bitir")}</button>
            {@render ilerleme()}
          </div>
        {:else if zamanli}
          {#if calisiyor}
            {#if adim.tur === "serbest"}
              <button type="button" class="dugme" onclick={() => alistirma.bitir()}>{t("Bitir")}</button>
            {:else}
              {#if alistirma.birlikteMi}<p class="birlikte-not kucuk" aria-live="polite">{t("Birlikte çalıyoruz: imleci takip et. Bu turda telefon ölçmez.")}</p>{/if}
              <button type="button" class="dugme ikincil" onclick={() => alistirma.iptal()}><Simge ad="dur" boyut={18} /> {t("Durdur")}</button>
            {/if}
          {:else if alistirma.hal === "sonuc" && sonuc}
            <div class="iki">
              <button type="button" class={["dugme", { ikincil: sonuc.basarili }]} onclick={cal}><Simge ad="tekrar" boyut={18} /> {t("Tekrar çal")}</button>
              {#if gecici}
                <button type="button" class={["dugme", { ikincil: !sonuc.basarili }]} onclick={geciciKaldir}>{t("Tamam")} <Simge ad="tamam" boyut={18} /></button>
              {:else}
                <button type="button" class={["dugme", { ikincil: !sonuc.basarili }]} onclick={() => (no + 1 < adimlar.length ? adimaGit(no + 1) : (bitti = true))}>{no + 1 < adimlar.length ? t("Sonraki") : t("Dersi bitir")} <Simge ad="ileri" boyut={18} /></button>
              {/if}
            </div>
            {#if adim.tur !== "serbest"}
              <div class="yol-alt">
                <button type="button" class="bag" onclick={ornek}><Simge ad={alistirma.ornekCaliyor ? "dur" : "hoparlor"} boyut={16} /> {alistirma.ornekCaliyor ? t("Durdur") : t("Dinle")}</button>
                <button type="button" class="bag" onclick={birlikteCal}><Simge ad="birlikte" boyut={16} /> {t("Birlikte çal")}</button>
              </div>
            {/if}
          {:else if adim.tur === "serbest"}
            <button type="button" class="dugme" disabled={alistirma.hal === "degerlendiriliyor"} onclick={cal}><Simge ad="cal" boyut={18} /> {t("Çal")}</button>
          {:else}
            <div class="yol" role="group" aria-label={t("Dinle, birlikte çal, sen çal")}>
              <button type="button" class="dugme ikincil yol-adim" disabled={alistirma.hal === "degerlendiriliyor"} onclick={ornek}>
                <span class="yol-no sayi" aria-hidden="true">1</span><Simge ad={alistirma.ornekCaliyor ? "dur" : "hoparlor"} boyut={18} /> <span>{alistirma.ornekCaliyor ? t("Durdur") : t("Dinle")}</span>
              </button>
              <button type="button" class="dugme ikincil yol-adim" disabled={alistirma.hal === "degerlendiriliyor"} onclick={birlikteCal}>
                <span class="yol-no sayi" aria-hidden="true">2</span><Simge ad="birlikte" boyut={18} /> <span>{t("Birlikte")}</span>
              </button>
              <button type="button" class="dugme yol-adim" disabled={alistirma.hal === "degerlendiriliyor"} onclick={cal}>
                <span class="yol-no sayi" aria-hidden="true">3</span><Simge ad="cal" boyut={18} /> <span>{t("Sen çal")}</span>
              </button>
            </div>
          {/if}
        {:else if adim.tur === "durus"}
          <button type="button" class="dugme" onclick={hazirim}>{t("Hazırım")} <Simge ad="ileri" boyut={18} /></button>
        {:else}
          {@render ilerleme()}
        {/if}
        {#if !hoca && !calisiyor}
          <button type="button" class="hocaya-sor" onclick={() => hocaHazirla()}><Simge ad="hoca" boyut={18} />{t("Canlı hocaya sor")}</button>
        {/if}
      </div>
    </div>
  {:else if tanis && e && !gecici && !hoca}
    <div class="alt-alan eylem">
      <div class="eylem-ic">
        <button type="button" class="dugme hoca-dugme" onclick={() => hocaHazirla()}><Simge ad="hoca" boyut={20} /> {t("Canlı hocayla tanış")}</button>
      </div>
    </div>
  {:else if bitti && ders && !gecici && !tanis}
    <div class="alt-alan eylem">
      <div class="eylem-ic bitis-dugmeleri">
        {#if e}
          {const sonraki = $derived(ui.dersleri(e.id).find((d) => d.sira === ders.sira + 1))}
          {#if sonraki}
            <button type="button" class="dugme" onclick={() => ui.git({ ad: "ders", id: sonraki.id })}>{t("Sonraki ders: {0}", dersBasligi(sonraki))}</button>
          {/if}
        {/if}
        <button type="button" class="dugme ikincil" onclick={() => ui.sekme("calis")}>{t("Çalış ekranına dön")}</button>
        <button type="button" class="dugme ince" onclick={() => adimaGit(0)}>{t("Dersi baştan al")}</button>
      </div>
    </div>
  {/if}
</main>

{#if onayPaneli}
  <Panel baslik={t("Canlı hoca")} kapat={() => (onayPaneli = false)}>
    <div class="onay">
      <p class="onay-davet">
        <b>{t("Hocan seni bekliyor.")}</b>
        {#if ucretsizDk > 0}{t("Canlı hocayla ilk {0} dakika ücretsiz.", ucretsizDk)}{/if}
        {t("Telefon sorunca mikrofona izin ver: hoca seni ancak öyle duyar.")}
      </p>
      {#if puansiz}
        <p>{t("Canlı hoca, Google'ın yapay zekâ modeli Gemini ile çalışır. Ders sırasında sesin ve kamera karelerin yurt dışına, OpenRouter (ABD) ve Google sunucularına gider; Müzik Hocam bunları kaydetmez. Google, gönderilenleri kötüye kullanımı önlemek için kendi koşullarına göre 55 güne kadar saklayabilir. Bu derste telefon puan vermez; mikrofon açıkken çaldığın da hocaya gider. Mikrofonu kapatabilirsin.")}</p>
      {:else}
        <p>{t("Canlı hoca, Google'ın yapay zekâ modeli Gemini ile çalışır. Ders sırasında sesin ve kamera karelerin yurt dışına, OpenRouter (ABD) ve Google sunucularına gider; Müzik Hocam bunları kaydetmez. Google, gönderilenleri kötüye kullanımı önlemek için kendi koşullarına göre 55 güne kadar saklayabilir. Alıştırmayı çalarken seni yalnız telefon dinler; hocaya ölçüm sonucu gider.")}</p>
      {/if}
      <button type="button" class="bag" onclick={() => disAc(yasalAdres("gizlilik", turkceMi()))}>{t("Gizlilik politikası")}</button>
      <p class="yas-satir"><span class="rozet yas">18+</span><b>{t("Canlı hocayı kullanmak için 18 yaşından büyük olmalısın.")}</b></p>
    </div>
    {#snippet ayak()}
      <button type="button" class="dugme" onclick={yasOnayla}>{t("18 yaşından büyüğüm, kabul ediyorum")}</button>
      <button type="button" class="dugme ince" onclick={() => (onayPaneli = false)}>{t("Vazgeç")}</button>
    {/snippet}
  </Panel>
{/if}

<style>
  /* Dar ekranda ana sayfa düğmesiyle sığmayan başlık kesilmesin, iki satıra insin. */
  .ust-cubuk .orta-baslik { white-space: normal; line-height: 1.2; text-wrap: balance; }
  .ders {
    display: flex;
    flex-direction: column;
    padding-bottom: var(--denetimler);
    overflow: hidden;
  }
  .ders > .ust-cubuk {
    flex: none;
    min-height: 58px;
    padding-block: 5px;
    background: var(--serit);
    border-bottom: 1px solid var(--cizgi);
  }
  .ders.canli .ust-cubuk { padding-right: 179px; gap: 5px; }
  /* Canlı derste süre ve düğmeler yanında dar kalır: başlık en çok iki satır, sözcük ortadan bölünmez. */
  .ders.canli .orta-baslik { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; text-align: start; white-space: normal; overflow-wrap: break-word; -webkit-hyphens: auto; hyphens: auto; font-size: 13px; line-height: 1.15; }
  .ders > .sayfa {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    overflow-anchor: none;
    padding-bottom: 18px;
  }
  .sayfa > :global(*) { flex: none; min-width: 0; }
  .calisma > :global(.sahne:not(.bekle):not(.kamerali)) { order: 2; }
  .calisma > .adimlar, .calisma > .adim, .calisma > .gorsel { order: 1; }
  .calisma > .ayarlar, .calisma > .tik-not, .calisma > .anlatim, .calisma > .ipucu,
  .calisma > .kendine { order: 3; }
  .calisma > :global(.sonuc), .calisma > .bilgi-kart:not([role="status"]) { order: 2; }
  .bosluk { width: 0; }

  .bilgi-kart {
    margin-top: 12px;
    padding: 12px 14px;
    color: var(--ikincil);
    font-size: 15px;
  }

  .bilgi-kart .dugme {
    width: 100%;
    margin-top: 12px;
  }

  .bilgi-kart .dugme + .dugme {
    margin-top: 8px;
  }
  .bilgi-kart .kalan :global(svg) {
    display: inline-block;
    margin-right: 4px;
    vertical-align: -3px;
  }

  .onay .bag {
    justify-self: start;
    margin: -6px 0 -4px;
  }

  .adimlar { display: flex; gap: 3px; overflow-x: auto; margin-block: 4px; }
  .adim-nokta {
    position: relative;
    flex: 0 0 48px;
    display: grid;
    place-items: center;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
  }
  .adim-nokta::after {
    content: "";
    position: absolute;
    bottom: 3px;
    width: 90%;
    height: 4px;
    border-radius: 4px;
    background: var(--kenarlik);
  }
  .adim-nokta.tamam { color: var(--basari); }
  .adim-nokta.simdiki { color: var(--vurgu-yazi); background: var(--keten); border-radius: 12px; }
  .adim-nokta.tamam::after, .adim-nokta.simdiki::after { background: currentColor; }
  .adim-ust { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .adim-ust .tam { background: transparent; color: var(--vurgu-yazi); font-size: 14px; padding: 0; }
  .adim-baslik { margin-top: 6px; font-size: 29px; line-height: 1.13; }
  .hoca-simge {
    background: var(--hoca-zemin);
    color: var(--murekkep);
  }

  .hocaya-sor {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 48px;
    margin-top: 6px;
    color: var(--vurgu-yazi);
    font-size: 14.5px;
    font-weight: 700;
  }

  .solak-notu {
    margin-top: 8px;
  }

  .anlatim {
    margin-top: 12px;
    font-size: 16px;
    line-height: 1.5;
  }

  .ipucu {
    display: flex;
    gap: 10px;
    margin-top: 12px;
    padding: 14px 15px;
    border-radius: 18px;
    background: var(--vurgu-zemin);
    color: var(--murekkep);
    font-size: 14.5px;
    font-weight: 560;
    line-height: 1.4;
  }

  .ipucu :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }

  .ipucu :global(svg) {
    margin-top: 2px;
  }

  .gorsel {
    position: relative;
    display: grid;
    gap: 12px;
    margin-top: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .gorsel.durus-adimi { margin-top: 0; }

  .sayim {
    position: absolute;
    z-index: 5;
    top: -16px;
    right: -6px;
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    border: 3px solid var(--vurgu-ustu);
    border-radius: 50%;
    background: var(--vurgu);
    color: var(--vurgu-ustu);
  }

  .sayim span {
    font-family: var(--baslik);
    font-size: 38px;
    font-weight: 600;
    line-height: 1;
    animation: sayim-vur 200ms ease-out;
  }

  @keyframes sayim-vur {
    from {
      transform: scale(1.35);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sayim span {
      animation: none;
    }
  }

  .akorlar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .parmaklar {
    display: grid;
    flex: 1;
    align-content: center;
    justify-items: center;
    gap: 8px;
    min-width: 120px;
    max-width: 200px;
    text-align: center;
  }

  .tek-akor {
    display: grid;
    grid-template-columns: 136px minmax(0, 1fr);
    align-items: center;
    padding: 9px;
    gap: 8px;
  }
  .tek-akor :global(.sekil) { box-shadow: none; border-color: transparent; }
  .tek-akor :global(.sekil.etkin) { border-color: var(--vurgu-yazi); }
  .ritim .ayarlar { margin-top: 6px; gap: 2px; }
  .ritim .tempo { gap: 0; padding: 0; width: 100%; border-radius: 15px; border-color: var(--cizgi); }
  .ritim .tempo-sayi { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.1; }
  .ritim .tempo-sayi small { display: block; }
  .ritim .cip { width: 100%; justify-content: center; padding: 4px; white-space: normal; font-size: 13px; }
  .gorsel > .parmaklar {
    grid-template-columns: 90px 1fr;
    align-items: center;
    max-width: none;
    text-align: start;
  }
  @media (max-width: 350px) {
    .tek-akor { padding: 5px; gap: 4px; }
    .ritim .tempo-sayi b { font-size: 15px; }
  }

  .piyano-akor {
    display: grid;
    gap: 4px;
    width: min(100%, 260px);
    padding: 8px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--beyaz);
  }

  .piyano-akor b {
    font-family: var(--baslik);
    font-size: 24px;
    font-weight: 600;
  }

  .piyano-akor.etkin {
    border: 2px solid var(--vurgu-yazi);
    padding: 7px;
  }

  .piyano-akor.dogru {
    border-color: var(--basari);
  }

  .piyano-akor.yanlis,
  .piyano-akor.sessiz {
    border-color: var(--tehlike);
  }

  .akor-adi {
    font-family: var(--baslik);
    font-size: 40px;
    font-weight: 600;
  }

  .akor-sirasi {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
    font-size: 17px;
  }

  .akor-sirasi b.etkin {
    color: var(--vurgu-ustu);
    background: var(--vurgu);
    border-radius: 6px;
    padding: 0 6px;
  }

  .serbest {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .sure {
    font-family: var(--baslik);
    font-size: 72px;
    font-weight: 600;
    line-height: 1;
  }

  .yer {
    padding: 10px 12px;
    border: 1px dashed var(--kontrol-cizgi);
    border-radius: 12px;
    font-size: 15px;
  }

  .cubuk {
    height: 6px;
    overflow: hidden;
    border-radius: 99px;
    background: var(--keten);
  }

  .cubuk i {
    display: block;
    height: 100%;
    background: var(--vurgu-yazi);
  }

  .ayarlar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 16px;
  }

  .tempo {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 2px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 99px;
    background: var(--beyaz);
  }

  .tik-not {
    margin: 8px 2px 0;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
  }

  .tempo-sayi {
    min-width: 92px;
    text-align: center;
  }

  .tempo-sayi b {
    font-size: 18px;
  }

  .tempo-sayi small {
    color: var(--ikincil);
    font-size: 12px;
  }

  .kendine {
    display: grid;
    gap: 6px;
    margin-top: 18px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .kendine .bag {
    justify-self: start;
  }

  .sayfa > :global(.sonuc) {
    margin-top: 16px;
  }

  .tanis,
  .bitti {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    overflow-wrap: anywhere;
    justify-items: start;
    gap: 12px;
    margin-top: 18px;
  }

  .tanis-resim {
    display: grid;
    place-items: center;
    width: 100%;
    height: 170px;
    border-radius: 25px;
  }

  .tanis-resim :global(svg) {
    width: 150px;
    height: 150px;
  }

  .tanit {
    font-size: 17px;
    line-height: 1.5;
  }

  .tanis-rehber {
    display: grid;
    gap: 10px;
    width: 100%;
  }

  .tanis-rehber h2 {
    margin: 0;
  }

  .sorular {
    width: 100%;
    padding: 16px 18px;
    border-radius: 22px;
    background: var(--hoca-zemin);
  }

  .sorular ul {
    display: grid;
    gap: 6px;
    margin-top: 8px;
    padding-inline-start: 20px;
    font-size: 15.5px;
    line-height: 1.4;
    list-style: disc;
  }

  .bitis-dugmeleri {
    display: grid;
    gap: 6px;
  }

  .bitti {
    justify-items: stretch;
    text-align: center;
  }

  .kutlama {
    height: clamp(160px, 28vh, 300px);
    border-radius: var(--r-kart);
    overflow: hidden;
    box-shadow: var(--golge-kart);
  }

  .bitti .gosteri {
    margin-top: 6px;
  }

  .ozet {
    color: var(--ikincil);
    font-size: 16px;
  }

  .eylem {
    padding-block: 10px 13px;
    background: var(--serit);
  }
  .eylem .dugme { padding-inline: 10px; }
  @media (max-height: 770px) {
    .eylem { padding-block: 6px 9px; }
    .eylem .dugme { min-height: 50px; font-size: 14px; }
    .adim-baslik { font-size: 26px; }
    .sayfa > .anlatim { font-size: 14px; margin-top: 6px; }

  }

  .eylem-ic {
    max-width: 640px;
    margin-inline: auto;
  }

  .iki {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  /* Dinle → birlikte çal → sen çal: üç adım tek sırada, numaralı. */
  .yol {
    display: flex;
    gap: 8px;
  }
  .yol-adim {
    flex: 1 1 auto;
    position: relative;
    flex-direction: column;
    gap: 2px;
    min-height: 56px;
    padding: 10px 4px 8px;
    font-size: 14.5px;
    line-height: 1.15;
  }
  .yol .yol-adim { padding-inline: 4px; }
  /* Uzun adlar sözcük arasından iki satıra iner; kesilmez. */
  .yol-adim > span:last-child {
    max-width: 100%;
    overflow-wrap: normal;
    text-align: center;
    line-height: 1.15;
  }
  .yol-adim:last-child {
    flex-grow: 1.6;
  }
  .yol-no {
    position: absolute;
    top: 5px;
    left: 7px;
    font-size: 12px;
    font-weight: 600;

  }
  .yol-alt {
    display: flex;
    justify-content: center;
    gap: 20px;
    margin-top: 2px;
  }
  .yol-alt .bag {
    font-size: 14px;
  }
  .birlikte-not {
    margin: 0 0 8px;
    color: var(--murekkep);
    text-align: center;
  }
  .hocadan {
    padding: 14px 16px;
    border: 1.5px solid var(--hoca);
    border-radius: var(--r-kart);
    background: var(--hoca-zemin);
  }
  .hoca-rozet {
    background: var(--yesim);
    color: #fffbec;
  }
  .geri-bag {
    min-height: 48px;
    font-size: 14px;
  }

  .onay {
    display: grid;
    gap: 12px;
    padding-bottom: 8px;
    font-size: 16px;
    line-height: 1.5;
  }

  .onay > p:not(.onay-davet) {
    padding: 14px;
    border: 1px solid var(--cizgi);
    border-radius: 17px;
    background: var(--beyaz);
  }
  .onay-davet {
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--yesim);
    color: #fffbec;
  }

  .rozet.yas {
    flex: none;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 14px;
  }

  .yas-satir {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--keten);
  }
</style>
