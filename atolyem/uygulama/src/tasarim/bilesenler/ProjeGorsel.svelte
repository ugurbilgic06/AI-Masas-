<script lang="ts">
  import Simge from "./Simge.svelte";
  import { projeGorseli } from "../../icerik/gorseller";
  import type { Proje } from "../../icerik/tipler";

  let { proje, kare = null, konum = "50% 50%" }: { proje: Proje; kare?: string | null; konum?: string } = $props();
  const gorsel = $derived(projeGorseli(proje, kare));
  let bozuk = $state<string | null>(null);
</script>

<span class="gorsel" data-proje={proje.id} style:--ip={proje.renk} aria-hidden="true">
  {#if gorsel.kaynak && gorsel.kaynak !== bozuk}
    {#if gorsel.kesim}
      <span class="sahne">
        <i></i>
        <img src={gorsel.kaynak} alt="" draggable="false" onerror={() => (bozuk = gorsel.kaynak)} />
      </span>
    {:else}
      <img src={gorsel.kaynak} alt="" style:object-position={kare ? "50% 50%" : konum} draggable="false" onerror={() => (bozuk = gorsel.kaynak)} />
    {/if}
  {:else}
    <span class="desen">
      {#each { length: 5 } as _}<Simge isaret="sik" boyut={26} kalinlik={2} />{/each}
    </span>
  {/if}
</span>

<style>
  .gorsel, img, .sahne, .desen {
    display: block;
    width: 100%;
    height: 100%;
  }

  .gorsel {
    border-radius: inherit;
    overflow: hidden;
    container-type: size;
  }

  img { object-fit: cover; }

  .sahne {
    position: relative;
    isolation: isolate;
    background: radial-gradient(ellipse 91% 86% at 50% 44%, var(--orta), var(--dis) 94%);
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--sahne-kenar);
  }

  .sahne::before, .sahne::after, .sahne i {
    content: "";
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 50%;
    filter: blur(1.2px);
  }

  .sahne::before {
    top: 7.5%;
    height: 78%;
    aspect-ratio: 1;
    background: radial-gradient(circle at 35% 25%, var(--parlak), var(--isik) 62%, var(--saydam) 99%);
    box-shadow: 0 0 27px var(--orta);
    mask-image: var(--isik-maske);
  }

  .sahne::after {
    bottom: 3%;
    width: min(88%, 118cqh);
    height: 19%;
    background: radial-gradient(ellipse closest-side, var(--parlak), var(--yansima) 52%, var(--saydam));
    opacity: .8;
  }

  .sahne i {
    z-index: 1;
    width: min(49%, 66cqh);
    height: 6%;
    bottom: 11%;
    background: var(--taban);
    filter: blur(3px);
  }

  .sahne img {
    position: absolute;
    z-index: 2;
    top: 4%;
    left: 8%;
    width: 84%;
    height: 85%;
    object-fit: contain;
    filter: drop-shadow(3px 6px 3px var(--urun-golge));
    transform: rotate(-5deg);
    transition: scale var(--hizli) var(--egri);
  }

  .gorsel[data-proje="amigurumi-civciv"] .sahne img, .gorsel[data-proje="amigurumi-ahtapot"] .sahne img { transform: rotate(-3deg); }
  .gorsel[data-proje="amigurumi-mantar"] .sahne img { transform: rotate(6deg); }
  .gorsel[data-proje="tig-fiyonk"] .sahne img { transform: rotate(-7deg); }
  .gorsel[data-proje="tig-lale"] .sahne img { top: 2%; height: 90%; transform: rotate(10deg); }
  .gorsel[data-proje="kil-papatya-tabak"] .sahne img { transform: none; }

  @media (prefers-color-scheme: light) {
    .sahne { background: radial-gradient(ellipse 92% 88% at 45% 28%, var(--orta), var(--dis) 93%); }
    .sahne::before {
      background: radial-gradient(circle at 31% 23%, var(--parlak), var(--isik) 77%);
      box-shadow: 0 0 20px 5px var(--yansima);
    }
    .sahne::after { background: radial-gradient(ellipse closest-side, var(--isik), var(--yansima) 57%, var(--saydam)); }
  }

  @media (prefers-reduced-motion: no-preference) {
    :global(button:active) .sahne img { scale: .95; }
  }

  .desen {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    background-color: var(--vurgu-zemin);
    background-image: var(--kareli-kagit);
    color: var(--vurgu-yazi);
  }

  .desen :global(svg) { flex: none; }
</style>
