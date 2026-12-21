<script lang="ts">
  // Ders: alıştırmalar sırayla. Her alıştırmada anlatım, görsel (nota dizisi, akor şekli, klavye, vuruş deseni),
  // tempo ve örnek; "Çal" ile telefon dinler ve değerlendirir. Canlı hoca açıksa üstte sahne şeridi: hoca
  // alıştırmaları yürütür, telefonun raporuyla düzeltir. "tanis-<enstrüman>" dersinde alıştırma yok, yalnız hoca.
  import { onMount } from "svelte";
  import { dil, t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { yasDenetle } from "../cekirdek/yas";
  import { adimMetni, adimYeri, dersBasligi, enstrumanAdi, tanitMetin } from "../icerik/katalog";
  import { hafizaMetni, notEkle } from "../icerik/hafiza";
  import { planKur, type Sonuc } from "../muzik/degerlendir";
  import { akorOkunusu, notaAdi, notalar as notaListesi } from "../muzik/nota";
  import { Alistirma } from "../ders/alistirma.svelte";
  import { CanliHoca } from "../ders/canli.svelte";
  import { Metronom } from "../ders/metronom.svelte";
  import { sesMotoru } from "../ders/ses";
  import AkortPaneli from "../ders/AkortPaneli.svelte";
  import BulPaneli from "../ders/BulPaneli.svelte";
  import CanliKatman from "../ders/CanliKatman.svelte";
  import AkorSekli from "../tasarim/bilesenler/AkorSekli.svelte";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import { PATLAMA } from "../tasarim/resimler";
  import Klavye from "../tasarim/bilesenler/Klavye.svelte";
  import NotaDizisi from "../tasarim/bilesenler/NotaDizisi.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import RitimDeseni from "../tasarim/bilesenler/RitimDeseni.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SonucKarti from "../tasarim/bilesenler/SonucKarti.svelte";

  let { id, adim: ilkAdim, canli: canliIste = false }: { id: string; adim?: number; canli?: boolean } = $props();

  // Ekran ders kimliğiyle anahtarlıdır (App.svelte): kimlik değişince bileşen baştan kurulur.
  // svelte-ignore state_referenced_locally
  const dersId = id;
  const tanis = dersId.startsWith("tanis-");
  const ders = ui.ders(dersId);
  const e = ui.enstruman(tanis ? dersId.slice(6) : ders?.enstruman);
  const il = ui.ilerleme(dersId);
  const adimlar = ders?.adimlar ?? [];
  // svelte-ignore state_referenced_locally
  let no = $state(Math.max(0, Math.min(Math.max(0, adimlar.length - 1), ilkAdim ?? il.adim ?? 0)));
  const adim = $derived(adimlar[no]);
  const h = $derived(adim?.hedef ?? {});
  const alistirma = new Alistirma(e, () => adimlar[no]);
  const metronom = new Metronom();
  let digerSonuc = $state<Sonuc | null>(null);
  let bitti = $state(false);
  let hoca = $state<CanliHoca | null>(null);
  let hocaNeden = $state<string | null>(null);
  let onayPaneli = $state(false);
  let takilirsan = $state(false);
  let video = $state<HTMLVideoElement>();
  let kaydirici = $state<HTMLElement>();
  /** Hoca "dinle" dediğinde akort ve bul alıştırmalarında ölçüm bitince raporu bekleyen. */
  let bekleyenRapor: ((r: string | null) => void) | null = null;

  const piyano = e?.aile === "klavyeli";
  const sekiller = $derived(e ? (ui.katalog.sekiller[e.id] ?? {}) : {});
  const goruntuPlan = $derived(adim && e ? planKur(adim, e, ui.katalog, { tempo: alistirma.tempo, tekrar: 1 }) : null);
  const calisPlan = $derived(alistirma.hal !== "hazir" && alistirma.plan ? alistirma.plan : goruntuPlan);
  const sonuc = $derived(alistirma.sonuc ?? digerSonuc);
  const calisiyor = $derived(alistirma.hal === "sayim" || alistirma.hal === "caliyor");
  const zamanli = $derived(!!adim && (adim.tur === "nota" || adim.tur === "akor" || adim.tur === "ritim" || adim.tur === "serbest"));
  const akorAdlari = $derived(h.akorlar ? [...new Set(h.akorlar.split(/\s+/).filter(Boolean))] : []);
  const etkinAkor = $derived.by(() => {
    const p = calisPlan;
    if (!p || alistirma.vurus < 0) return null;
    return p.akorlar.find((a) => alistirma.vurus >= a.bas && alistirma.vurus < a.bas + a.sure)?.ad ?? null;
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
  const TUR_ADI: Record<string, string> = { durus: t("Hazırlık"), akort: t("Akort"), nota: t("Notalar"), bul: t("Notayı bul"), akor: t("Akorlar"), ritim: t("Ritim"), serbest: t("Serbest çal") };

  onMount(() => {
    const gorunurluk = () => {
      hoca?.gorunurluk(document.hidden);
      if (document.hidden) {
        alistirma.iptal();
        metronom.durdur();
      }
    };
    document.addEventListener("visibilitychange", gorunurluk);
    // Açılan alıştırma kalınan yer olur (Çalış'taki "Devam et" ve hocanın kaldığı yerden devamı buna bakar).
    if (!tanis && no !== il.adim) ui.adimYaz(dersId, no);
    if (canliIste || tanis) void hocaHazirla();
    return () => {
      document.removeEventListener("visibilitychange", gorunurluk);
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
    const s = await alistirma.baslat({ tempo, tekrar });
    if (s) sonucKaydet(s, adimNo);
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
    sonucKaydet(s, no);
    if (bekleyenRapor) {
      bekleyenRapor(rapor);
      bekleyenRapor = null;
    } else hoca?.raporGonder(rapor);
  }

  function hazirim() {
    ui.adimTamam(dersId, no, null);
    if (no + 1 < adimlar.length) adimaGit(no + 1);
    else bitti = true;
  }

  function adimaGit(n: number, hocadan = false) {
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
    bekleyenRapor?.(null);
    bekleyenRapor = null;
    if (hocadan && !il.tamam.includes(no)) ui.adimTamam(dersId, no, null);
    no = Math.max(0, n);
    bitti = false;
    ui.adimYaz(dersId, no);
    if (!hocadan) hoca?.adimDegisti(no);
    kaydirici?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function ornek() {
    sesMotoru();
    if (alistirma.ornekCaliyor) alistirma.ornekDurdur();
    else alistirma.ornekCal();
  }

  function tempoDegistir(d: number) {
    alistirma.tempo = Math.max(30, Math.min(200, alistirma.gecerliTempo + d));
  }

  // ---------- canlı hoca ----------

  let yasBekliyor = false;

  async function hocaHazirla() {
    if (!e || hoca || yasBekliyor) return;
    if (!ui.onayli) {
      onayPaneli = true;
      return;
    }
    hocaNeden = null;
    // ABD gibi mağazanın yaş güvencesi istediği yerlerde: 18 yaş altına canlı hoca kapalı (Google Gemini şartı).
    yasBekliyor = true;
    const yasK = await yasDenetle().finally(() => (yasBekliyor = false));
    if (yasK === "kucuk") {
      hocaNeden = t("Canlı hoca 18 yaş ve üstü içindir. Telefonun dinlediği alıştırmalar, akort ve metronom açık.");
      return;
    }
    if (yasK === "dogrulama") {
      hocaNeden = t("Canlı hoca için mağazanın yaş doğrulaması gerekiyor. Yaşını App Store ya da Google Play'de paylaşınca yeniden dene.");
      return;
    }
    if (!e || hoca) return;
    hoca = new CanliHoca(
      {
        cihaz: ui.kayit.cihaz,
        enstruman: e.id,
        ders: dersId,
        seviye: ders?.seviye ?? "Çırak",
        el: ui.kayit.ayar.el ?? "sag",
        kulaklik: ui.kayit.ayar.kulaklik,
        kamera: ui.kayit.ayar.kamera ?? "user",
        ilerleme: il,
        adim: () => no,
        kaydet: () => ui.kaydet(),
        adimaGec: (n) => adimaGit(n, true),
        dersBitti: () => {
          adimlar.forEach((_, i) => il.tamam.includes(i) || ui.adimTamam(dersId, i, null));
          bitti = true;
        },
        dinle: async (tempo, tekrar) => {
          if (adim?.tur === "akort" || adim?.tur === "bul") {
            digerSonuc = null;
            return new Promise((c) => (bekleyenRapor = c));
          }
          if (!zamanli) return "Bu alıştırma hazırlık; telefon ölçmez. Kameradan bak ya da öğrenciye sor.";
          const s = await calistir(tempo, tekrar);
          return s ? s.rapor : null;
        },
        ornek: (tempo) => {
          if (!alistirma.ornekCaliyor) alistirma.ornekCal(tempo);
        },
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
          hoca = null;
          metronom.durdur();
          if (neden && kod !== "istemci_kapatti" && kod !== "istemci_bitirdi") hocaNeden = neden;
          void ui.durumYenile();
        },
      },
      ui.durum.kalan_sn ?? 0,
    );
  }

  function hocayiCagir() {
    sesMotoru();
    void hoca?.baslat(video ?? null);
  }

  function hocayiKapat() {
    hoca?.bitir(null, "istemci_bitirdi");
    hoca = null;
  }

  function yasOnayla() {
    ui.onayVer();
    onayPaneli = false;
    void hocaHazirla();
  }
</script>

<main class="ekran ders" bind:this={kaydirici}>
  <div class="ust-cubuk">
    <button type="button" class="ikon-dugme cerceveli" aria-label={t("Dersten çık")} onclick={() => ui.geri()}><Simge ad="geri" /></button>
    <span class="orta-baslik">{ders && e ? `${enstrumanAdi(e)} · ${t("Ders {0}", ders.sira)}` : e ? t("{0} ile tanış", enstrumanAdi(e)) : ""}</span>
    {#if !hoca && e}
      <button type="button" class="ikon-dugme hoca-simge" aria-label={t("Canlı hocayla çal")} onclick={hocaHazirla}><Simge ad="hoca" /></button>
    {:else}
      <span class="bosluk"></span>
    {/if}
  </div>

  <div class="sayfa">
    {#if hoca}
      <CanliKatman {hoca} bind:video cagir={hocayiCagir} kapat={hocayiKapat} />
    {/if}
    {#if hocaNeden}
      <p class="kart bilgi-kart" role="status">{hocaNeden}</p>
    {/if}

    {#if tanis && e}
      <section class="tanis">
        <div class={["tanis-resim", "alan", `aile-${e.aile}`]}><EnstrumanResmi {e} olcek={0.78} /></div>
        <span class="rozet tam">{t("Hocayla tanış")}</span>
        <h1 class="h1">{enstrumanAdi(e)}</h1>
        <p class="tanit">{tanitMetin(e)}</p>
        <div class="sorular">
          <h2 class="h3">{t("Hocaya sorabileceklerin")}</h2>
          <ul>
            <li>{t("Nasıl tutulur, nasıl çalınır?")}</li>
            <li>{t("Sesi nasıl çıkar?")}</li>
            <li>{t("Hangi müziklerde duyulur?")}</li>
            <li>{t("Başlamak için ne gerekir?")}</li>
          </ul>
        </div>
        {#if !hoca}<button type="button" class="dugme hoca-dugme" onclick={hocaHazirla}><Simge ad="hoca" boyut={20} /> {t("Canlı hocayla tanış")}</button>{/if}
      </section>
    {:else if bitti && ders}
      <section class="bitti">
        <div class="kutlama">
          <svg class="patlama" viewBox="0 0 100 100" aria-hidden="true">{@html PATLAMA}</svg>
          <span class="madalya" aria-hidden="true"><Simge ad="yildiz" boyut={40} /></span>
        </div>
        <h1 class="gosteri">{t("Ders bitti!")}</h1>
        <p class="ozet">{t("{0}: {1}/{2} alıştırma tamam.", dersBasligi(ders), il.tamam.length, adimlar.length)}</p>
        {#if e}
          {const sonraki = $derived(ui.dersleri(e.id).find((d) => d.sira === ders.sira + 1))}
          {#if sonraki}
            <button type="button" class="dugme" onclick={() => ui.git({ ad: "ders", id: sonraki.id })}>{t("Sonraki ders: {0}", dersBasligi(sonraki))}</button>
          {/if}
        {/if}
        <button type="button" class="dugme ikincil" onclick={() => ui.sekme("calis")}>{t("Çalış ekranına dön")}</button>
        <button type="button" class="dugme ince" onclick={() => adimaGit(0)}>{t("Dersi baştan al")}</button>
      </section>
    {:else if adim && e}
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
        <p class="anlatim">{adimMetni(adim, "anlatim")}</p>
        {#if adim.ipucu}<p class="ipucu"><Simge ad="bilgi" boyut={18} /> <span>{adimMetni(adim, "ipucu")}</span></p>{/if}
      </section>

      <section class="gorsel">
        {#if alistirma.hal === "sayim"}
          <div class="sayim" aria-live="assertive"><span>{alistirma.sayim}</span></div>
        {/if}

        {#if adim.tur === "nota" && calisPlan}
          {#if piyano}
            <Klavye notalar={[...new Set(calisPlan.notalar.map((n) => n.midi).filter((m) => m != null))]} etkin={calisPlan.notalar.find((n) => alistirma.vurus >= n.t && alistirma.vurus < n.t + n.sure)?.midi ?? null} ad={ui.adlandirma} />
          {/if}
          <NotaDizisi notalar={calisPlan.notalar} ad={ui.adlandirma} vurus={alistirma.vurus} isaretler={alistirma.sonuc?.isaretler} />
          {#if h.eslik}<p class="kucuk soluk-yazi">{t("Sol el eşliği: {0}", notaListesi(h.eslik).map((m) => (m == null ? "·" : notaAdi(m, ui.adlandirma))).join(" "))}</p>{/if}
        {:else if adim.tur === "akor"}
          <div class="akorlar">
            {#each akorAdlari as ad (ad)}
              {#if sekiller[ad]}
                <AkorSekli {ad} sekil={sekiller[ad]} solak={ui.kayit.ayar.el === "sol"} durum={akorDurumu[ad]} />
              {:else if piyano && ui.katalog.piyano_akor[ad]}
                <div class={["piyano-akor", akorDurumu[ad], { etkin: etkinAkor === ad }]}>
                  <b>{ad}</b>
                  <Klavye notalar={notaListesi(ui.katalog.piyano_akor[ad]).filter((m) => m != null)} ad={ui.adlandirma} aralik={[48, 71]} />
                </div>
              {:else}
                <span class="akor-adi">{ad}</span>
              {/if}
            {/each}
          </div>
          {#if akorAdlari.length > 1 || etkinAkor}
            <p class="akor-sirasi" aria-label={t("Akor sırası")}>
              {#each h.akorlar?.split(/\s+/).filter(Boolean) ?? [] as ad, i (i)}
                {#if i > 0}<span aria-hidden="true">→</span>{/if}<b class={{ etkin: etkinAkor === ad }}>{ad}</b>
              {/each}
              <span class="soluk-yazi">· {akorAdlari.map((a) => akorOkunusu(a, ui.adlandirma, dil())).join(", ")}</span>
            </p>
          {/if}
          {#if h.vurus}<RitimDeseni desen={h.vurus} olcu={h.olcu ?? 4} vurus={alistirma.vurus} />{/if}
        {:else if adim.tur === "ritim" && h.vurus}
          <RitimDeseni desen={h.vurus} olcu={h.olcu ?? 4} vurus={alistirma.vurus} />
          {#if h.tel}<p class="kucuk soluk-yazi">{h.tel}</p>{/if}
        {:else if adim.tur === "akort"}
          <AkortPaneli enst={e} bitir={(r, b) => olcumBitti(r, b, b ? t("Akort tamam") : t("Akort ölçüldü"))} />
        {:else if adim.tur === "bul" && h.notalar}
          {#key no}
            <BulPaneli enst={e} hedefler={h.notalar.split(/\s+/).filter(Boolean)} bitir={(r, b) => olcumBitti(r, b, b ? t("Buldun!") : t("Bir dahaki sefere"))} />
          {/key}
        {:else if adim.tur === "serbest"}
          <div class="serbest">
            <span class="sure sayi">{calisiyor ? Math.max(0, Math.ceil((1 - alistirma.ilerleme) * (h.sure_sn ?? 60))) : (h.sure_sn ?? 60)}</span>
            <span class="soluk-yazi">{t("saniye")}</span>
          </div>
        {/if}

        {#if h.yer && (adim.tur === "nota" || adim.tur === "akor" || adim.tur === "bul")}
          <p class="yer"><b>{t("Nerede:")}</b> {adimYeri(adim)}</p>
        {/if}

        {#if alistirma.hal === "caliyor"}
          <div class="cubuk" aria-hidden="true"><i style:width="{alistirma.ilerleme * 100}%"></i></div>
        {/if}
      </section>

      {#if zamanli && adim.tur !== "serbest"}
        <section class="ayarlar">
          <div class="tempo">
            <button type="button" class="ikon-dugme" aria-label={t("Yavaşlat")} disabled={calisiyor} onclick={() => tempoDegistir(-5)}><Simge ad="eksi" /></button>
            <span class="tempo-sayi"><b class="sayi">{alistirma.gecerliTempo}</b> <small>{t("vuruş/dk")}</small></span>
            <button type="button" class="ikon-dugme" aria-label={t("Hızlandır")} disabled={calisiyor} onclick={() => tempoDegistir(5)}><Simge ad="arti" /></button>
          </div>
          <button type="button" class={["cip", { sec: alistirma.metronomAcik }]} aria-pressed={alistirma.metronomAcik} disabled={calisiyor} onclick={() => (alistirma.metronomAcik = !alistirma.metronomAcik)}><Simge ad="metronom" boyut={16} /> {t("Metronom")}</button>
        </section>
      {/if}

      {#if alistirma.izinYok}
        <p class="kart bilgi-kart" role="alert">{t("Telefonun seni duyabilmesi için mikrofon izni gerekiyor. Telefonun ayarlarından izin verip tekrar dene.")}</p>
      {/if}

      {#if alistirma.hal === "degerlendiriliyor"}
        <p class="kart bilgi-kart" aria-live="polite">{t("Dinlediklerim değerlendiriliyor…")}</p>
      {:else if sonuc}
        <SonucKarti {sonuc} />
      {/if}

      {#if adim.bak || adim.kurtarma}
        <section class="kendine">
          {#if adim.bak}<p><b>{t("Kendine bak:")}</b> {adimMetni(adim, "bak")}</p>{/if}
          {#if adim.kurtarma}
            <button type="button" class="bag" aria-expanded={takilirsan} onclick={() => (takilirsan = !takilirsan)}>{t("Takılırsan")} <Simge ad="asagi" boyut={16} /></button>
            {#if takilirsan}<p>{adimMetni(adim, "kurtarma")}</p>{/if}
          {/if}
        </section>
      {/if}
    {/if}
  </div>

  {#if adim && e && !bitti && !tanis}
    <div class="alt-alan eylem">
      <div class="eylem-ic">
        {#if zamanli}
          {#if calisiyor}
            {#if adim.tur === "serbest"}
              <button type="button" class="dugme" onclick={() => alistirma.bitir()}>{t("Bitir")}</button>
            {:else}
              <button type="button" class="dugme ikincil" onclick={() => alistirma.iptal()}><Simge ad="dur" boyut={18} /> {t("Durdur")}</button>
            {/if}
          {:else if alistirma.hal === "sonuc" && sonuc}
            <div class="iki">
              <button type="button" class={["dugme", { ikincil: sonuc.basarili }]} onclick={cal}><Simge ad="tekrar" boyut={18} /> {t("Tekrar çal")}</button>
              <button type="button" class={["dugme", { ikincil: !sonuc.basarili }]} onclick={() => (no + 1 < adimlar.length ? adimaGit(no + 1) : (bitti = true))}>{no + 1 < adimlar.length ? t("Sonraki") : t("Dersi bitir")} <Simge ad="ileri" boyut={18} /></button>
            </div>
          {:else}
            <div class="iki">
              {#if adim.tur !== "serbest"}
                <button type="button" class="dugme ikincil" disabled={alistirma.hal === "degerlendiriliyor"} onclick={ornek}><Simge ad={alistirma.ornekCaliyor ? "dur" : "hoparlor"} boyut={18} /> {alistirma.ornekCaliyor ? t("Durdur") : t("Örneği dinle")}</button>
              {/if}
              <button type="button" class="dugme" disabled={alistirma.hal === "degerlendiriliyor"} onclick={cal}><Simge ad="cal" boyut={18} /> {t("Çal")}</button>
            </div>
          {/if}
        {:else if adim.tur === "durus"}
          <button type="button" class="dugme" onclick={hazirim}>{t("Hazırım")} <Simge ad="ileri" boyut={18} /></button>
        {:else if digerSonuc}
          <button type="button" class="dugme" onclick={() => (no + 1 < adimlar.length ? adimaGit(no + 1) : (bitti = true))}>{no + 1 < adimlar.length ? t("Sonraki") : t("Dersi bitir")} <Simge ad="ileri" boyut={18} /></button>
        {:else}
          <button type="button" class="dugme ince" onclick={() => (no + 1 < adimlar.length ? adimaGit(no + 1) : (bitti = true))}>{t("Bu alıştırmayı geç")}</button>
        {/if}
        {#if !hoca && !calisiyor}
          <button type="button" class="hocaya-sor" onclick={hocaHazirla}><Simge ad="hoca" boyut={18} />{t("Canlı hocaya sor")}</button>
        {/if}
      </div>
    </div>
  {/if}
</main>

{#if onayPaneli}
  <Panel baslik={t("Canlı hoca")} kapat={() => (onayPaneli = false)}>
    <div class="onay">
      <div class="onay-ust">
        <span class="onay-simge" aria-hidden="true"><Simge ad="hoca" boyut={26} /></span>
        <span class="rozet yas">18+</span>
      </div>
      <p>{t("Canlı hoca bir yapay zekâdır. Ders sırasında sesin ve kamera karelerin hocaya gider; Müzik Hocam bunları kaydetmez. Google, gönderilenleri kötüye kullanımı önlemek için kendi koşullarına göre 55 güne kadar saklayabilir. Alıştırmayı çalarken seni yalnız telefon dinler; hocaya ölçüm sonucu gider.")}</p>
      <p class="yas-satir"><b>{t("Canlı hocayı kullanmak için 18 yaşından büyük olmalısın.")}</b></p>
      <button type="button" class="dugme" onclick={yasOnayla}>{t("18 yaşından büyüğüm, kabul ediyorum")}</button>
      <button type="button" class="dugme ince" onclick={() => (onayPaneli = false)}>{t("Vazgeç")}</button>
    </div>
  </Panel>
{/if}

<style>
  .ders {
    display: flex;
    flex-direction: column;
  }

  .ders > .sayfa {
    flex: 1 0 auto;
    padding-bottom: 24px;
  }

  .bosluk {
    width: 44px;
  }

  .bilgi-kart {
    margin-top: 12px;
    padding: 12px 14px;
    color: var(--ikincil);
    font-size: 15px;
  }

  .adimlar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 12px;
  }

  .adim-nokta {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 12px;
    background: var(--beyaz);
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 700;
  }

  .adim-nokta.tamam {
    border-color: var(--basari-zemin);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .adim-nokta.simdiki {
    width: 52px;
    border-color: var(--vurgu-ustu);
    background: var(--vurgu);
    color: var(--vurgu-ustu);
  }

  .adim {
    margin-top: 18px;
  }

  .adim-ust {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .adim-baslik {
    margin-top: 12px;
  }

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
    min-height: 44px;
    margin-top: 6px;
    color: var(--vurgu-yazi);
    font-size: 14.5px;
    font-weight: 700;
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
    margin-top: 18px;
  }

  .sayim {
    position: absolute;
    z-index: 5;
    inset: -6px;
    display: grid;
    place-items: center;
    border-radius: 18px;
    background: color-mix(in srgb, var(--kagit) 86%, transparent);
  }

  .sayim span {
    font-family: var(--baslik);
    font-size: 120px;
    line-height: 1;
    color: var(--vurgu-yazi);
  }

  .akorlar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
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
    font-weight: 800;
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
    font-weight: 800;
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
    font-weight: 800;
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

  :global(.sonuc) {
    margin-top: 16px;
  }

  .tanis,
  .bitti {
    display: grid;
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

  .tanis .hoca-dugme {
    width: 100%;
  }

  .bitti {
    justify-items: stretch;
    text-align: center;
  }

  .kutlama {
    position: relative;
    display: grid;
    place-items: center;
    height: 170px;
    border-radius: 27px;
    background: var(--vurgu);
    overflow: hidden;
  }

  .patlama {
    position: absolute;
    width: 190px;
    height: 190px;
    color: var(--hoca);
  }

  .madalya {
    position: relative;
    display: grid;
    place-items: center;
    width: 84px;
    height: 84px;
    border: 3px solid #102e28;
    border-radius: 50%;
    background: var(--sari);
    color: #102e28;
  }

  .bitti .gosteri {
    margin-top: 6px;
  }

  .ozet {
    color: var(--ikincil);
    font-size: 16px;
  }

  .eylem {
    position: sticky;
    bottom: 0;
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

  .onay {
    display: grid;
    gap: 12px;
    padding-bottom: 8px;
    font-size: 16px;
    line-height: 1.5;
  }

  .onay-ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .onay-simge {
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 16px;
    background: var(--hoca);
    color: #102e28;
  }

  .rozet.yas {
    background: var(--murekkep);
    color: var(--kagit);
    font-size: 14px;
  }

  .yas-satir {
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--keten);
  }
</style>
