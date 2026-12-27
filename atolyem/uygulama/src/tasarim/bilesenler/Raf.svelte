<script lang="ts">
  import type { Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { t } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";

  let { baslik, sayi, tek = false, children }: {
    baslik: string;
    sayi: number;
    tek?: boolean;
    children: Snippet;
  } = $props();

  let serit: HTMLDivElement;
  let basta = $state(true);
  let sonda = $state(false);

  function konum() {
    basta = serit.scrollLeft < 1;
    sonda = serit.scrollLeft + serit.clientWidth >= serit.scrollWidth - 1;
  }

  $effect(() => {
    if (!sayi) return;
    const gozlem = new ResizeObserver(konum);
    gozlem.observe(serit);
    return () => gozlem.disconnect();
  });

  function kaydir(yon: number) {
    const [ilk, ikinci] = serit.children;
    if (!ikinci) return;
    const adim = ikinci.getBoundingClientRect().left - ilk.getBoundingClientRect().left;
    serit.scrollBy({ left: yon * adim, behavior: prefersReducedMotion.current ? "instant" : "smooth" });
  }
</script>

<section aria-label={baslik}>
  <div class="baslik">
    <h2>{baslik}</h2>
    {#if !basta || !sonda}
      <button class="ikon-dugme" aria-label={t("Rafta geri")} disabled={basta} onclick={() => kaydir(-1)}><Simge ad="geri" /></button>
      <button class="ikon-dugme" aria-label={t("Rafta ileri")} disabled={sonda} onclick={() => kaydir(1)}><Simge ad="sag" /></button>
    {/if}
  </div>
  <div class={["serit", { tek }]} bind:this={serit} onscroll={konum}>
    {@render children()}
  </div>
</section>

<style>
  section { margin-bottom: 22px; }
  .baslik { display: flex; gap: 6px; align-items: center; margin-inline: var(--kenar); }
  h2 { flex: 1; font-size: clamp(23px, 6.67vw, 28px); line-height: 1.3; letter-spacing: -.5px; }
  @media (prefers-color-scheme: light) {
    h2 { font-size: clamp(23px, 6.93vw, 28px); letter-spacing: -.65px; }
  }

  button { width: 44px; height: 44px; }
  button:disabled { opacity: .45; }
  .serit {
    margin-inline: var(--kenar);
    padding-inline: 0;
    scroll-padding-inline: 0;
    grid-auto-columns: calc((100% - 12px) / 2);
  }
  @media (min-width: 720px) {
    .serit { grid-auto-columns: calc((100% - 24px) / 3); }
  }
  .serit :global(button:focus-visible) { outline-offset: -2px; }
  .serit.tek { grid-auto-columns: 100%; }
</style>
