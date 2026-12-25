<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { DIL, dilSec, seviyeAdi, t } from "../../cekirdek/dil";
  import { atolyeler, atolyeProjeleri, dersBaslat, projeSuresi, ui } from "../../cekirdek/uygulama.svelte";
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
    return p ? [{ id, ad, p, kapak: dosyalar[yol + ".jpg"], video: dosyalar[yol + ".mp4"] }] : [];
  }));

  let sira = $state(0);
  const secili = $derived(klipler[sira] ?? klipler[0]);
  let alan: HTMLElement;
  let gorunur = $state(false);
  let gizli = $state(false);
  let dokunuyor = $state(false);
  const oynat = $derived(gorunur && !gizli && !prefersReducedMotion.current && !ui.panel);

  onMount(() => {
    const gozlem = new IntersectionObserver(([kayit]) => (gorunur = kayit.isIntersecting));
    gozlem.observe(alan);
    return () => gozlem.disconnect();
  });

  function degistir(yon: number) {
    if (klipler.length) sira = (sira + yon + klipler.length) % klipler.length;
  }

  $effect(() => {
    if (!oynat || dokunuyor || klipler.length < 2) return;
    const sonraki = (sira + 1) % klipler.length;
    const zaman = window.setTimeout(() => (sira = sonraki), 6000);
    return () => clearTimeout(zaman);
  });
</script>

<svelte:document onvisibilitychange={() => (gizli = document.hidden)} />

<header bind:this={alan} {@attach (el) => kaydir(el, degistir, (basili) => (dokunuyor = basili))} data-proje={secili?.p.id} style:--ip={secili?.p.renk}>
  {#if secili}
    <div class="klip" aria-hidden="true">
      {#key secili.id}
        {#if oynat && secili.video}
          <video autoplay muted loop playsinline poster={secili.kapak} src={secili.video}></video>
        {:else}
          <img src={secili.kapak} alt="" draggable="false" />
        {/if}
      {/key}
    </div>
  {/if}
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

  {#if secili}
    {const p = $derived(secili.p)}
    <div class="bilgi">
      {#key p.id}
        <div class="metin">
          <span>{secili.ad}</span>
          <h1>{p.baslik}</h1>
          <p>{[seviyeAdi(p.seviye), projeSuresi(p.sure_dk)].filter(Boolean).join(" · ")}</p>
        </div>
      {/key}
      <div class="eylem">
        <button class="dugme" onclick={() => dersBaslat(p)}>{t("Canlı derse başla")}</button>
        {#if klipler.length > 1}
          <div class="noktalar">
            {#each klipler as k, i (k.id)}
              <button aria-label={k.ad} aria-pressed={secili.id === k.id} onclick={() => (sira = i)}><i></i></button>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {/if}
</header>

<style>
  header {
    position: relative;
    isolation: isolate;
    overflow-x: clip;
    touch-action: pan-y pinch-zoom;
    --klip-boy: clamp(248px, 77vw, 410px);
    --ust-pay: min(var(--ust), 47px);
  }

  .klip {
    position: absolute;
    z-index: -1;
    top: calc(-1 * var(--ust-pay));
    inset-inline: 0;
    margin: auto;
    max-width: 800px;
    height: var(--klip-boy);
  }

  .klip::after {
    content: "";
    position: absolute;
    /* iPhone'da video bir piksel taşıp altta ince çizgi bırakıyordu: örtü videonun altına 1 px iner. */
    inset: 0 0 -1px;
    background: linear-gradient(var(--kagit), var(--klip-ust) 9%, var(--klip-saydam) 26% 72%, var(--kagit));
  }

  video, img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* iPhone'da video (z-index -1) marka satırının ve atölye adının üstüne biniyordu: yazılar konumlandırılıp üste alınır. */
  .kimlik, .bilgi { position: relative; }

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

  .bilgi {
    /* Marka satırı 49 px. Yazı klibin son 8 pikselinde başlar. */
    margin-top: calc(var(--klip-boy) - var(--ust-pay) - 49px - 8px);
    padding: 0 var(--kenar) 24px;
  }

  .metin {
    font-size: 12px;
    line-height: 16px;
    overflow-wrap: anywhere;
  }

  .metin span {
    color: var(--vurgu-yazi);
    font-weight: 700;
    letter-spacing: .3px;
  }

  h1 {
    margin: 2px 0;
    font-size: clamp(25px, 7.44vw, 29px);
    line-height: 34px;
    letter-spacing: -.5px;
  }

  p {
    font-size: 13px;
    line-height: 18px;
    color: var(--ikincil);
  }

  .eylem {
    display: flex;
    align-items: end;
    justify-content: space-between;
    margin: 12px -16px 0 0;
    flex-wrap: wrap;
  }

  .dugme {
    width: 200px;
    min-height: 52px;
    font-size: 16px;
    line-height: 20px;
    background: var(--vurgu);
    color: var(--vurgu-koyu);
  }

  .noktalar {
    display: flex;
    margin: 0 0 -22px auto;
  }

  .noktalar button { display: grid; place-items: center; min-width: clamp(18px, 15vw - 30px, 24px); padding: 0; }
  i {
    width: 8px;
    height: 8px;
    border-radius: 4px;
    background: var(--cizgi-guclu);
    transition: width .35s var(--egri);
  }
  [aria-pressed="true"] i { width: 22px; background: var(--vurgu-yazi); }

  :global(html:lang(en)) [data-proje="nakis-cicek-buketi"] h1 {
    font-size: clamp(21px, 6.55vw, 29px);
  }

  /* Aydınlık temada koyu klip zemine eritilince pus gibi durur: köşeli kart olarak gösterilir. */
  @media (prefers-color-scheme: light) {
    .klip {
      top: 54px;
      inset-inline: var(--kenar);
      height: calc(var(--klip-boy) - 70px);
      border-radius: 28px;
      overflow: hidden;
    }
    .klip::after { display: none; }
    .bilgi { margin-top: calc(var(--klip-boy) - 70px + 54px - 49px + 12px); }
  }

  @media (min-width: 370px) {
    .dugme { width: clamp(170px, 100vw - 200px, 200px); padding-inline: 8px; }
  }
  @media (max-width: 369px) {
    .noktalar { margin-bottom: -12px; }
    .dil button { padding-inline: 6px; }
  }
  @media (min-width: 800px) {
    .klip { mask-image: linear-gradient(90deg, var(--saydam), var(--kagit) 10% 90%, var(--saydam)); }
  }
  @media (prefers-reduced-motion: no-preference) {
    .metin { animation: minik-sicrayis .42s ease-in-out; transform-origin: left center; }
  }
</style>
