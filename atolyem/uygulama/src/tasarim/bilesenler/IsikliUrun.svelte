<script lang="ts">
  import type { Proje } from "../../icerik/tipler";
  import { projeGorseli } from "../../icerik/gorseller";
  import ProjeGorsel from "./ProjeGorsel.svelte";

  let { proje, kare = null }: { proje: Proje; kare?: string | null } = $props();
  const gorsel = $derived(projeGorseli(proje, kare));
</script>

{#if gorsel.kesim && gorsel.kaynak}
  <span class="isik" data-proje={proje.id} style:--ip={proje.renk} aria-hidden="true">
    <i></i>
    <img src={gorsel.kaynak} alt="" />
  </span>
{:else}
  <ProjeGorsel {proje} {kare} />
{/if}

<style>
  .isik {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
  }

  .isik::before, .isik::after, i {
    content: "";
    position: absolute;
    border-radius: 50%;
    z-index: -2;
  }

  .isik::before {
    width: 94%;
    aspect-ratio: 1;
    left: 3%;
    top: 5%;
    background: radial-gradient(circle at 35% 25%, var(--parlak), var(--isik) 48%, var(--orta));
    box-shadow: 0 0 36px 6px var(--orta);
    filter: blur(2px);
    mask-image: var(--isik-maske);
  }

  .isik::after {
    inset: 80% 0 0;
    background: radial-gradient(ellipse closest-side, var(--parlak), var(--yansima) 55%, var(--saydam));
    opacity: .7;
  }

  i {
    inset: 87% 25% 7%;
    background: var(--taban);
    filter: blur(3px);
    z-index: 0;
  }

  img {
    position: relative;
    width: 88%;
    margin-inline: auto;
    height: 95%;
    object-fit: contain;
    filter: drop-shadow(5px 8px 5px var(--urun-golge));
    rotate: 8deg;
  }

  @media (prefers-reduced-motion: no-preference) {
    img { animation: minik-sicrayis .42s ease-in-out; }
  }
</style>
