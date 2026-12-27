<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { DIL, dilSec, seviyeAdi, t } from "../../cekirdek/dil";
  import { atolyeler, atolyeProjeleri, dersBaslat, git, projeSuresi, ui } from "../../cekirdek/uygulama.svelte";
  import { ustalar } from "../../icerik/ustalar";
  import Sekmeler from "./Sekmeler.svelte";
  import Simge from "./Simge.svelte";
  import { MARKA_IPI } from "../simgeler";
  import { kaydir } from "../kaydir";

  // Yalnız klipteki proje görünür katalogdaysa o atölyeyi göster.
  const isler: Record<string, string> = {
    orgu: "amigurumi-cilek",
    nakis: "nakis-cicek-buketi",
    boncuk: "boncuk-papatya-bileklik",
    kil: "kil-mantar",
    dikis: "dikis-fermuarli-canta",
    kagit: "kagit-dev-sakayik",
    boya: "boya-gunbatimi",
    "mum-sabun": "mum-kavanoz",
    deri: "deri-anahtarlik",
  };
  const dosyalar = import.meta.glob<string>("../../varliklar/klip/*.{jpg,mp4}", { eager: true, import: "default" });
  const klipler = $derived(atolyeler().flatMap(({ id, ad }) => {
    const p = atolyeProjeleri(id).find((p) => p.id === isler[id]);
    const yol = "../../varliklar/klip/" + id;
    return p ? [{ id, ad, p, hoca: ustalar[id], kapak: dosyalar[yol + ".jpg"], video: dosyalar[yol + ".mp4"] }] : [];
  }));

  let secim = $state<string>();
  const secili = $derived(klipler.find((k) => k.id === secim) ?? klipler[0]);
  let hocalar: HTMLDialogElement;
  let seciyor = $state(false);
  let otomatik = $state(true);
  let alan: HTMLElement;
  let gorunur = $state(false);
  let gizli = $state(false);
  let dokunuyor = $state(false);
  const oynat = $derived(gorunur && !gizli && !prefersReducedMotion.current && !ui.panel && !seciyor);

  onMount(() => {
    const gozlem = new IntersectionObserver(([kayit]) => (gorunur = kayit.isIntersecting));
    gozlem.observe(alan);
    return () => gozlem.disconnect();
  });

  function komsu(yon: number) {
    const sira = klipler.indexOf(secili);
    return klipler[(sira + yon + klipler.length) % klipler.length];
  }

  function degistir(yon: number) {
    if (secili) secim = komsu(yon).id;
  }

  function hocaSec(id: string) {
    secim = id;
    otomatik = false;
    hocalar.close();
  }

  $effect(() => {
    if (!oynat || !otomatik || dokunuyor || klipler.length < 2) return;
    const sonraki = komsu(1);
    const zaman = window.setTimeout(() => (secim = sonraki.id), 6000);
    return () => clearTimeout(zaman);
  });
</script>

<svelte:document onvisibilitychange={() => (gizli = document.hidden)} />

<header>
  <div class="kimlik">
    <span class="marka">
      <svg width="38" height="32" viewBox="0 0 42 35" fill="none" stroke="var(--marka)" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={MARKA_IPI} />
      </svg>
      {t("Atölyem")}
    </span>
    <div class="dil segment" role="radiogroup" aria-label={t("Dil · Language")}>
      <button role="radio" lang="tr" aria-checked={DIL === "tr"} class={{ secili: DIL === "tr" }} onclick={() => dilSec("tr")}>{t("Türkçe")}</button>
      <button role="radio" lang="en" aria-checked={DIL === "en"} class={{ secili: DIL === "en" }} onclick={() => dilSec("en")}>{t("English")}</button>
    </div>
  </div>

  <Sekmeler>
    {#snippet merkez()}
      {#if secili}
        <button class="hoca" aria-haspopup="dialog" aria-label={[secili.hoca.ad, t("Yapay zekâ hocası"), t("Hocanı seç")].join(" · ")}
          onclick={() => { seciyor = true; hocalar.showModal(); }}>
          <img src={secili.hoca.resim} alt="" draggable="false" />
          <span>{secili.hoca.ad}<Simge ad="sag" boyut={17} /></span>
          <small>{t("Yapay zekâ hocası")}</small>
        </button>
      {/if}
    {/snippet}
  </Sekmeler>

  <dialog bind:this={hocalar} aria-label={t("Hocanı seç")} onclose={() => (seciyor = false)}>
    <div class="secim-bas">
      <h2>{t("Hocanı seç")}</h2>
      <button class="ikon-dugme" aria-label={t("Kapat")} onclick={() => hocalar.close()}><Simge ad="kapat" /></button>
    </div>
    {#each klipler as k (k.id)}
      <button class="satir" aria-pressed={secili.id === k.id} onclick={() => hocaSec(k.id)}>
        <img src={k.hoca.resim} alt="" />
        <span><b>{k.hoca.ad}</b><small>{k.ad}</small></span>
        {#if secili.id === k.id}<Simge ad="tamam" />{/if}
      </button>
    {/each}
  </dialog>

  <div class="vitrin" bind:this={alan} {@attach (el) => kaydir(el, degistir, (basili) => (dokunuyor = basili))}
    data-proje={secili?.p.id} style:--ip={secili?.p.renk}>
    {#if secili}
      {const p = $derived(secili.p)}
      <div class="klip">
        <button class="kapak" aria-label={t("Klip") + " · " + p.baslik} onclick={() => git("proje", p)}>
          {#key secili.id}
            {#if oynat && secili.video}
              <video autoplay muted loop playsinline poster={secili.kapak} src={secili.video} aria-hidden="true"></video>
            {:else}
              <img src={secili.kapak} alt="" draggable="false" />
            {/if}
          {/key}
          <span><Simge ad="devam" boyut={18} />{t("Klip")}</span>
        </button>
        {#if klipler.length > 1}
          <div class="noktalar">
            {#if !prefersReducedMotion.current}
              <button class="otomatik" aria-label={otomatik ? t("Otomatik geçişi durdur") : t("Otomatik geçişi başlat")} onclick={() => (otomatik = !otomatik)}>
                <Simge ad={otomatik ? "dur" : "devam"} />
              </button>
            {/if}
            <button aria-label={t("Önceki klip")} onclick={() => degistir(-1)}><Simge ad="geri" /></button>
            {#each klipler as k (k.id)}
              <button aria-label={k.ad} aria-pressed={secili.id === k.id} onclick={() => (secim = k.id)}><i></i></button>
            {/each}
            <button aria-label={t("Sonraki klip")} onclick={() => degistir(1)}><Simge ad="sag" /></button>
          </div>
        {/if}
        {#key p.id}
          <div class="metin">
            <div>
              <span>{secili.ad}</span>
              <h1>{p.baslik}</h1>
            </div>
            <p>{seviyeAdi(p.seviye)}
              {#if p.sure_dk}<span><Simge ad="saat" boyut={16} />{projeSuresi(p.sure_dk)}</span>{/if}
            </p>
          </div>
        {/key}
      </div>
      <button class="dugme" onclick={() => dersBaslat(p)}>{t("Canlı derse başla")}</button>
    {/if}
  </div>
</header>

<style>
  .kimlik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    flex-wrap: wrap;
    padding: 3px calc(var(--kenar) - 6px) 0 var(--kenar);
  }

  .marka {
    display: flex;
    align-items: center;
    gap: 6px;
    font: 600 clamp(24px, 7.7vw, 30px)/39px var(--baslik);
    letter-spacing: -.8px;
  }

  .marka svg { width: clamp(30px, 9.75vw, 38px); }
  :global(html:lang(en)) .marka { font-size: clamp(19px, 6vw, 28px); }

  .dil {
    margin-left: auto;
    padding: 0 3px;
    background: var(--dil-alan);
    border-color: var(--dil-kenar);
    color: var(--dil-yazi);
  }

  .dil button {
    position: relative;
    isolation: isolate;
    font-size: 12px;
    min-width: 52px;
    padding-inline: clamp(6px, 2.8vw, 11px);
  }

  .dil button.secili {
    background: none;
    box-shadow: none;
    color: var(--dil-yazi);
  }

  .dil button.secili::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 4px 0;
    background: var(--secili);
    border-radius: inherit;
  }

  .hoca {
    display: grid;
    justify-items: center;
    width: 100%;
    color: var(--marka);
  }

  .hoca img, .satir img {
    width: min(94%, 116px);
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 50%;
    box-shadow: 0 0 0 2px var(--usta-kenar), var(--golge);
  }

  .hoca span {
    display: flex;
    align-items: center;
    gap: 3px;
    margin-top: 5px;
    font: 600 27px/32px var(--baslik);
  }

  .hoca :global(svg) { transform: rotate(90deg); }
  .hoca small { font-size: 13px; color: var(--ikincil); }

  dialog {
    margin: auto;
    width: min(400px, 92%);
    max-height: calc(100dvh - var(--ust) - var(--alt) - 24px);
    padding: 16px;
    border: none;
    border-radius: var(--sayfa-kose);
    color: var(--murekkep);
    background: var(--hazirlik);
    box-shadow: var(--hazirlik-kenar);
    overscroll-behavior: contain;
  }

  dialog::backdrop { background: var(--perde); backdrop-filter: blur(5px); }
  .secim-bas { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .satir img { width: 48px; }
  .satir span { flex: 1; }
  .satir[aria-pressed="true"] { background: var(--secili); color: var(--secili-yazi); }

  .vitrin {
    margin: 0 var(--kenar) 16px;
    touch-action: pan-y pinch-zoom;
  }

  .klip {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    overflow: clip;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .kapak, .noktalar { grid-area: 1 / 1; }

  .kapak {
    display: block;
    position: relative;
    width: 100%;
    height: clamp(160px, 54vw, 350px);
    border-radius: var(--foto-kose) var(--foto-kose) 0 0;
    overflow: hidden;
  }

  .kapak:focus-visible { outline-offset: -4px; }

  .kapak video, .kapak img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  .kapak span {
    position: absolute;
    top: 12px;
    left: 12px;
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 5px 11px 5px 7px;
    background: var(--oynat);
    color: var(--oynat-yazi);
    border-radius: var(--dugme-kose);
    font-size: 13px;
    font-weight: 800;
  }

  .kapak :global(svg) { fill: currentColor; }
  .metin {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 8px 15px 10px;
    overflow-wrap: anywhere;
    font-size: 13px;
    line-height: 18px;
  }

  .metin div > span {
    color: var(--vurgu-yazi);
    font-weight: 700;
    letter-spacing: .3px;
  }

  h1 {
    margin-top: 2px;
    font-size: clamp(24px, 7vw, 29px);
    letter-spacing: -.5px;
  }

  p {
    flex: none;
    max-width: 38%;
    text-align: right;
    color: var(--ikincil);
  }

  p span { display: flex; align-items: center; justify-content: end; gap: 4px; margin-top: 3px; }

  .dugme {
    min-height: 54px;
    font-size: 17px;
    background: var(--vurgu);
    color: var(--vurgu-koyu);
    margin-top: 10px;
  }

  .noktalar {
    position: relative;
    display: flex;
    align-items: end;
    justify-content: center;
    background: linear-gradient(to top, var(--altyazi), var(--saydam) 64px);
    color: var(--oynat-yazi);
    pointer-events: none;
  }

  .noktalar button {
    display: grid;
    place-items: center;
    flex: 1 1 60px;
    max-width: 60px;
    pointer-events: auto;
  }
  .noktalar button:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
  .otomatik {
    position: absolute;
    top: 4px;
    right: 4px;
    border-radius: 50%;
  }
  .otomatik :global(svg) {
    box-sizing: content-box;
    padding: 4px;
    background: var(--oynat);
    border-radius: 50%;
  }
  /* Çok atölye açıkken noktalar daralır, oklar 44 px kalır. */
  .noktalar button:has(i) { min-width: clamp(18px, 15vw - 30px, 24px); padding: 0; }
  i {
    width: 8px;
    height: 8px;
    border-radius: 4px;
    background: currentColor;
    opacity: .7;
    transition: width .35s var(--egri);
  }

  [aria-pressed="true"] i { width: 22px; background: var(--vurgu); opacity: 1; }

  @media (max-width: 369px) {
    .dil button { padding-inline: 6px; }
  }
  @media (max-height: 680px) {
    .hoca img { width: 90px; }
    .kapak { height: min(50vw, 28dvh); }
    h1 { font-size: 24px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .metin { animation: minik-sicrayis .42s ease-in-out; transform-origin: left center; }
  }
</style>
