<script lang="ts">
  import { projeBul } from "../../cekirdek/uygulama.svelte";
  import { semaCikar } from "../../icerik/sema";
  import foto from "../../varliklar/projeler/amigurumi-cilek.jpg";
  import IsikliUrun from "./IsikliUrun.svelte";
  import Simge from "./Simge.svelte";

  let { tur }: { tur: "tarif" | "piksel" | "desen" } = $props();
  const proje = $derived(projeBul(tur === "piksel" ? "utu-boncugu-cilek" : "amigurumi-cilek"));
</script>

{#if proje}
  <div class="ornek" aria-hidden="true">
    {#if tur === "desen"}
      <div class="baski sema">
        {#each proje.adimlar.slice(0, 5) as adim}
          {const birim = $derived(semaCikar(adim)?.birim ?? [])}
          <span>
            {#each birim as isaret}<Simge {isaret} boyut={16} />{/each}
          </span>
        {/each}
      </div>
    {:else}
      <img class="baski" src={foto} alt="" />
    {/if}
    <svg class="ip" viewBox="0 0 164 84" fill="none" stroke-linecap="round">
      <path d="M2 18C23 8 34 38 58 38C91 38 104 8 90 7C72 5 75 49 102 53C122 57 141 38 161 24" stroke="var(--ip-kenar)" stroke-width="4.8" />
      <path d="M2 17C23 7 34 37 58 37C91 37 104 7 90 6C72 4 75 48 102 52C122 56 141 37 161 23" stroke="var(--ip-isik)" stroke-width="3" />
      <path d="M2 16C23 6 34 36 58 36C91 36 104 6 90 5C72 3 75 47 102 51C122 55 141 36 161 22" stroke="var(--yun-parlak)" stroke-width=".8" stroke-dasharray="1 3" />
    </svg>
    <div class="urun"><IsikliUrun {proje} /></div>
  </div>
  {#if tur !== "desen"}
    <ol class="ilmekler" aria-hidden="true">
      {#each proje.adimlar.slice(0, 2) as adim, i}
        <li><span class="sayi">{i + 1}</span>{adim.baslik}</li>
      {/each}
    </ol>
  {/if}
{/if}

<style>
  .ornek {
    position: relative;
    isolation: isolate;
    width: min(100%, 430px);
    aspect-ratio: 390 / 193;
    margin: 0 auto;
  }
  .baski {
    position: absolute;
    top: 14%;
    left: 6%;
    width: 37.5%;
    aspect-ratio: 1;
    object-fit: cover;
    transform: rotate(-7deg);
    border-radius: 16px;
    box-shadow: var(--golge), 0 0 0 1px var(--ornek-kenar);
  }
  .sema {
    display: grid;
    padding: 3%;
    background: var(--alan);
    color: var(--marka);
  }
  .sema span { display: flex; align-items: center; justify-content: center; }
  .ip {
    position: absolute;
    width: 42%;
    top: 41%;
    left: 23%;
    filter: drop-shadow(0 2px 2px var(--ip-golge));
  }
  .urun {
    position: absolute;
    width: 47%;
    aspect-ratio: 1;
    right: 5%;
    bottom: 0;
  }
  .ilmekler {
    margin: 0 auto;
    width: min(76%, 324px);
    font-size: clamp(16px, 4.6vw, 18px);
    letter-spacing: -.52px;
    font-weight: 700;
  }
  /* Orta boy telefonda iki düğme de menünün üstünde kalsın. */
  @media (max-height: 880px) {
    .ornek { width: min(100%, 340px); }
  }
</style>
