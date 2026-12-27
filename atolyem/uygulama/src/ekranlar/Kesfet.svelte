<script module lang="ts">
  // Projeden dönünce kayıtlı kaydırma konumunda aynı kartlar bulunsun.
  let filtre = $state<string | null>(null);
  let tumu = $state(false);
</script>

<script lang="ts">
  import { tick } from "svelte";
  import { scrollY } from "svelte/reactivity/window";
  import { INGILIZCE, MARKA, seviyeAdi, t, tn } from "../cekirdek/dil";
  import { SUNUCU } from "../cekirdek/ortam";
  import { metinPaylas } from "../cekirdek/platform";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Raf from "../tasarim/bilesenler/Raf.svelte";
  import Klipler from "../tasarim/bilesenler/Klipler.svelte";
  import Sekmeler from "../tasarim/bilesenler/Sekmeler.svelte";
  import HesapYollari from "../tasarim/bilesenler/HesapYollari.svelte";
  import ServisUyarisi from "../tasarim/bilesenler/ServisUyarisi.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import {
    akisKartlari,
    atolyeBilgi,
    atolyeler,
    bildir,
    davet,
    desenler,
    dersBaslat,
    git,
    ilerlemeOku,
    ilkProje,
    kaydedildiMi,
    kaydetDegistir,
    kayit,
    panelAc,
    projeBasladi,
    projeBitti,
    projeBul,
    sekmeAc,
    tumProjeler,
    ui,
  } from "../cekirdek/uygulama.svelte";
  import { sonDers } from "../cekirdek/yardimci";
  import { kareAl } from "../cekirdek/depo";
  import { atolyesi, type Proje } from "../icerik/tipler";
  import type { AkisKarti } from "../cekirdek/api";

  const projeler = $derived(tumProjeler());
  const devam = $derived([...desenler(), ...projeler]
    .filter((p) => projeBasladi(p) && !projeBitti(p))
    .sort((a, b) => {
      if (a.id === kayit.son_proje) return -1;
      if (b.id === kayit.son_proje) return 1;
      return (ilerlemeOku(b.id).son ?? 0) - (ilerlemeOku(a.id).son ?? 0);
    }));
  const ilk = $derived(devam.length ? null : ilkProje());
  const kisa = $derived(projeler.filter(({ sure_dk }) => sure_dk != null && sure_dk > 0 && sure_dk <= 60));
  const hediye = $derived(projeler.filter((p) => p.kategori?.includes("ozel-gun")));

  const kartlar = $derived(akisKartlari());
  const filtreler = $derived(atolyeler().filter((a) => kartlar.some((k) => k.atolye === a.id)));
  const secili = $derived(filtreler.some((a) => a.id === filtre) ? filtre : null);
  const suzulen = $derived(secili ? kartlar.filter((k) => k.atolye === secili) : kartlar);
  const gorunen = $derived(tumu ? suzulen : suzulen.slice(0, 2));
  let kartListesi = $state<HTMLDivElement>();
  let sekmeEsigi = $state(Infinity);
  const sekmeli = $derived((scrollY.current ?? 0) >= sekmeEsigi);

  function bolumleriIzle(ekran: HTMLElement) {
    const baslik = ekran.querySelector("header");
    const bolumler = baslik?.querySelector("nav");
    if (!baslik || !bolumler) return;
    // Başlık güvenli alanın altında başlar. Kaydırma sırasında yeniden ölçme.
    const gozlem = new ResizeObserver(() => {
      sekmeEsigi = bolumler.getBoundingClientRect().bottom - baslik.getBoundingClientRect().top;
    });
    gozlem.observe(baslik);
    gozlem.observe(bolumler);
    return () => gozlem.disconnect();
  }

  async function dahaFazla() {
    const ilkYeni = gorunen.length;
    tumu = true;
    await tick();
    kartListesi?.children[ilkYeni]?.querySelector("button")?.focus({ preventScroll: true });
  }

  function suz(id: string | null) {
    if (id === secili) return;
    filtre = id;
    tumu = false;
  }

  function etiketi(k: AkisKarti): string {
    if (k.tur === "kultur") return [t("DÜNYADAN"), k.bolge].filter(Boolean).join(" · ");
    return [k.platform, k.etiket].filter(Boolean).join(" · ");
  }

  function meta(p: Proje): string {
    return [atolyeBilgi(atolyesi(p))?.ad, seviyeAdi(p.seviye), p.sure_dk ? t("~{n} dk", { n: p.sure_dk }) : ""].filter(Boolean).join(" · ");
  }

  async function paylas(k: AkisKarti, p: Proje) {
    const adres = `https://${SUNUCU}/i/akis${INGILIZCE ? "?dil=en" : ""}`;
    const s = await metinPaylas(t("{baslik}: {proje}. {marka} ile canlı hocayla adım adım yapıyorum: {adres}", { baslik: k.baslik, proje: p.baslik, marka: MARKA, adres }));
    if (s === "kopyalandi") bildir(t("Yazı kopyalandı. İstediğin yere yapıştırabilirsin."));
  }
</script>

{#snippet raf(baslik: string, liste: Proje[])}
  {#if liste.length}
    <Raf {baslik} sayi={liste.length}>
      {#each liste as p (p.id)}<ProjeKart proje={p} ilk={p.id === ilk?.id} />{/each}
    </Raf>
  {/if}
{/snippet}

<div class={["ekran kesfet", { sekmeli }]} {@attach bolumleriIzle}>
  <Klipler />
  <ServisUyarisi />

  {#if devam.length}
    <Raf baslik={t("Kaldığın yer")} sayi={devam.length} tek>
      {#each devam as p (p.id)}
        {const il = $derived(ilerlemeOku(p.id))}
        {const adim = $derived(p.adimlar[il.adim]?.baslik)}
        {const ilerleme = $derived(t("{tamam}/{n} adım", { tamam: il.tamam.length, n: p.adimlar.length }))}
        <article class="devam" data-proje={p.id} style:--ip={p.renk}>
          <button class="kapak" onclick={() => git("proje", p)} aria-label={p.baslik}>
            <ProjeGorsel proje={p} kare={kareAl(p.id)} />
          </button>
          <button class="adim" onclick={() => git("proje", p)} title={[ilerleme, il.son && sonDers(il.son)].filter(Boolean).join(" · ")}>
            <b>{p.baslik}</b>
            <span>{adim || ilerleme}</span>
          </button>
          <button class="oynat" aria-label={t("Derse devam et") + " · " + p.baslik} title={ilerleme} onclick={() => dersBaslat(p)}>
            <span>
              <Simge ad="devam" boyut={22} />
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="17" pathLength="100" stroke-dasharray={100 * il.tamam.length / p.adimlar.length + " 100"} />
              </svg>
            </span>
            {t("Derse devam et")}
          </button>
        </article>
      {/each}
    </Raf>
  {/if}

  {@render raf(t("Bir saatte biter"), kisa)}
  {@render raf(t("Hediye ve özel gün"), hediye)}

  <section class="akis">
    {#if kartlar.length}
      <div class="bolum-bas">
        <h2 class="h3">{t("Şu an öne çıkanlar")}</h2>
        <span>{t("HAFTALIK")}</span>
      </div>
      {#if filtreler.length > 1}
        <div class="cipler">
          <button class={["cip", { secili: !secili }]} aria-pressed={!secili} onclick={() => suz(null)}>{t("Hepsi")}</button>
          {#each filtreler as a (a.id)}
            <button class={["cip", { secili: secili === a.id }]} aria-pressed={secili === a.id} onclick={() => suz(a.id)} style:--kare={a.renk ?? "var(--cizgi-guclu)"}>
              <i class="renk-kare"></i>{a.kisa}
            </button>
          {/each}
        </div>
      {/if}

      <div class="kartlar" bind:this={kartListesi}>
        {#each gorunen as k (k.id)}
          {const p = $derived(projeBul(k.proje))}
          {#if p}
            <article class="kart" data-proje={p.id} style:--ip={p.renk}>
              <button class="kart-foto" onclick={() => git("proje", p)} aria-label={[p.baslik, etiketi(k), t("Örnek çalışma")].join(", ")}>
                <ProjeGorsel proje={p} />
                <span class="kaynak-etiket mono" lang={k.tur === "kultur" ? undefined : "en"}>{etiketi(k)}</span>
                <span class="ornek mono">{t("Örnek çalışma")}</span>
              </button>
              <h3 class="kart-baslik">{k.baslik}</h3>
              <p class="kart-metin">{k.metin}</p>
              {#if k.kaynak}<p class="kaynak mono">{t("Kaynak: {kaynak}", { kaynak: k.kaynak })}</p>{/if}
              <p class="proje-meta mono" style:--kare={atolyeBilgi(atolyesi(p))?.renk ?? "var(--cizgi-guclu)"}><i class="renk-kare"></i>{meta(p)}</p>
              <div class="eylem">
                <button class="dugme" onclick={() => git("proje", p)} aria-label={t("Hocayla yap") + ": " + p.baslik}>{t("Hocayla yap")}<Simge ad="ileri" boyut={22} /></button>
                <button class={["ikon-dugme kutu", { dolu: kaydedildiMi(p.id) }]} onclick={() => kaydetDegistir(p)} aria-pressed={kaydedildiMi(p.id)} aria-label={kaydedildiMi(p.id) ? t("Kaydedildi") : t("Kaydet")}>
                  <Simge ad={kaydedildiMi(p.id) ? "kaydedildi" : "kaydet"} />
                </button>
                <button class="ikon-dugme kutu" onclick={() => paylas(k, p)} aria-label={t("Paylaş")}><Simge ad="paylas" /></button>
              </div>
            </article>
          {/if}
        {/each}
      </div>
      {#if gorunen.length < suzulen.length}
        <button class="dugme ikincil fazla" onclick={dahaFazla}>{t("Daha fazla göster")}</button>
      {/if}
    {/if}
  </section>

  <footer>
    <button class="satir" onclick={() => sekmeAc("atolyeler")}>
      <Simge ad="izgara" />
      <span>{t("Bütün atölyeler")}<small class="mono">{tn(projeler.length, "{n} proje")}</small></span>
      <Simge ad="sag" boyut={18} />
    </button>
    <HesapYollari satir sureYoksa={ui.yuklendi ? t("Süre alınamadı") : t("Yükleniyor…")} />
    {#if davet.acik}
      <button class="satir" onclick={() => panelAc("davet")}>
        <Simge ad="paylas" />
        <span>{davet.girebilir ? t("Davet kodun var mı?") : t("Davet kodu")}</span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
  </footer>
</div>

{#if sekmeli}
  <Sekmeler />
{/if}

<style>
  .kesfet { padding-bottom: var(--menu-pay); }

  .devam {
    display: grid;
    grid-template-columns: clamp(94px, 26vw, 128px) minmax(0, 1fr);
    gap: 4px 14px;
    padding: 10px;
    border-radius: var(--foto-kose);
    background: var(--alan);
    scroll-snap-align: start;
  }

  .kapak {
    grid-row: span 2;
    min-height: 98px;
    border-radius: var(--foto-kose);
  }

  .adim {
    align-self: end;
    text-align: left;
    font-size: 13px;
    line-height: 20px;
    color: var(--ikincil);
  }

  .adim b {
    display: block;
    font-size: 17px;
    letter-spacing: -.4px;
    line-height: 24px;
    color: var(--murekkep);
  }

  .oynat {
    display: flex;
    align-items: center;
    align-self: start;
    gap: 10px;
    font-size: 14px;
    font-weight: 800;
    color: var(--marka);
  }

  .oynat span {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--oynat);
    color: var(--oynat-yazi);
    box-shadow: var(--oynat-golge);
  }

  .oynat span > svg {
    position: absolute;
    inset: 0;
    transform: rotate(-90deg);
    fill: none;
    stroke: var(--oynat-halka);
    stroke-width: 2;
  }

  .oynat :global(svg:first-child) { fill: currentColor; }
  footer { display: grid; gap: 8px; margin: 26px var(--kenar) 0; }
  footer span { flex: 1; }

  .akis {
    padding-top: 6px;
  }

  .akis > .bolum-bas {
    margin: 0 var(--kenar);
  }

  .akis > .cipler {
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 14px;
    overflow: visible;
  }

  .cip {
    flex: 1 0 auto;
    justify-content: center;
    padding-inline: 5px;
    gap: 4px;
    font-size: clamp(12px, 3.5vw, 15px);
  }

  .cip .renk-kare {
    width: 9px;
    height: 9px;
  }

  .kartlar {
    margin: 0 var(--kenar);
  }

  .kart {
    margin-top: 22px;
    padding-bottom: 12px;
  }

  .kart-foto {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .kart-foto:active {
    opacity: 0.94;
  }

  .kaynak-etiket,
  .ornek {
    position: absolute;
    max-width: calc(100% - 20px);
    padding: 6px 9px 5px;
    border-radius: 15px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 11px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: 0.04em;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .kaynak-etiket {
    top: 10px;
    left: 10px;
    box-shadow: var(--golge);
  }

  .ornek {
    right: 10px;
    bottom: 10px;
    padding: 4px 7px 3px;
    background: var(--murekkep);
    color: var(--beyaz);
    font-size: 10px;
    font-weight: 550;
  }

  .kart-baslik {
    margin-top: 14px;
    font-size: 25px;
    font-weight: 600;
    line-height: 1.08;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .kart-metin {
    margin-top: 7px;
    font-size: 16px;
    line-height: 1.42;
  }

  .kaynak {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
  }

  .proje-meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 550;
  }

  .eylem {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 48px 48px;
    gap: 8px;
    align-items: center;
    margin-top: 14px;
  }

  .eylem .dugme {
    min-height: 52px;
    font-size: 16px;
    padding-inline: 10px;
  }

  .kutu {
    width: 48px;
    height: 48px;
    min-height: 48px;
    border-radius: var(--dugme-kose);
    box-shadow: inset 0 0 0 1.25px var(--cizgi-guclu);
  }

  .kutu.dolu {
    background: var(--secili);
    box-shadow: none;
    color: var(--secili-yazi);
  }

  .fazla {
    width: calc(100% - 2 * var(--kenar));
    margin: 26px var(--kenar) 0;
  }

  /* Açılmış iPhone Duo ve tablet: kartlar iki sütun, düğmeler aynı hizada. */
  @media (min-width: 600px) {
    .kartlar {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 20px;
    }

    .kart {
      display: flex;
      flex-direction: column;
    }

    .eylem {
      margin-top: auto;
      padding-top: 14px;
    }
  }
</style>
