<script lang="ts">
  // Acil şef: pişirirken bir şey ters gidince tarifsiz, tek dokunuşla 3 dakikalık canlı yardım (tasarım: GPT-6.3 Astra).
  import { t } from "../../dil/dil";
  import { acilEtiketi } from "../../icerik/acil";
  import { ACIL_SORUNLARI, type AcilSorun } from "../../icerik/tipler";
  import Simge from "./Simge.svelte";

  let { baslat }: { baslat: (sorun: AcilSorun) => void } = $props();

  const baslikId = $props.id();
  const sorunlar = $derived(ACIL_SORUNLARI.map((id) => ({ id, ad: acilEtiketi(id) })));
</script>

<section class="acil-sef" aria-labelledby={baslikId}>
  <div class="acil-ust">
    <div class="acil-metin">
      <h2 id={baslikId}>{t("Yemek mi bozuluyor?")}</h2>
      <p class="acil-alt">{t("Şef 3 dakikada tencerene bakar, kurtarma yolunu söyler.")}</p>
    </div>

    <div class="acil-cizim" aria-hidden="true">
      <svg viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path class="buhar" d="M25 22c-5-5 5-7 0-12M36 19c-5-5 5-8 0-14M47 22c-5-5 5-7 0-12" />
        <path d="M15 36h42l-2 17a8 8 0 0 1-8 7H25a8 8 0 0 1-8-7Z" />
        <path d="M15 40h-4a4 4 0 0 0 0 8h5M57 40h4a4 4 0 0 1 0 8h-5" />
        <g transform="rotate(-8 36 31)">
          <path d="M13 32h46M17 32c4-10 34-10 38 0" />
          <path d="M31 25v-2a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2" />
        </g>
        <path class="buhar" d="M23 44v6a4 4 0 0 0 4 4h4" />
      </svg>
    </div>
  </div>

  <div class="sorunlar">
    {#each sorunlar as sorun (sorun.id)}
      <button type="button" class={["sorun uzun-ad", sorun.id === "diger" && "sorun-diger"]} onclick={() => baslat(sorun.id)}>
        {sorun.ad}
      </button>
    {/each}
  </div>

  <p class="acil-not">
    <span class="not-simge" aria-hidden="true"><Simge ad="saat" boyut={15} /></span>
    <span>{t("Süren şefe bağlanınca işler.")}</span>
  </p>
</section>

<style>
  .acil-sef {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    margin-block: 0 26px;
    margin-inline: 0;
    padding-block: 18px 15px;
    padding-inline: 16px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
    overflow-wrap: anywhere;
  }

  .acil-ust {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .acil-metin {
    flex: 1;
    min-inline-size: 0;
  }

  h2 {
    margin-block: 0;
    margin-inline: 0;
    font-family: var(--baslik);
    font-size: clamp(21px, 7.2cqi, 27px);
    font-weight: 560;
    line-height: 1.1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }

  .acil-alt {
    margin-block: 6px 0;
    margin-inline: 0;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.35;
  }

  .acil-cizim {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: clamp(60px, 22cqi, 78px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--uyari-zemin);
    color: var(--murekkep);
  }

  .acil-cizim svg {
    display: block;
    inline-size: 86%;
    block-size: 86%;
  }

  .buhar {
    stroke: var(--vurgu);
  }

  .sorunlar {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-block-start: 16px;
  }

  .sorun {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-inline-size: 0;
    min-block-size: 52px;
    padding-block: 12px;
    padding-inline: 10px;
    border: 1px solid var(--cizgi);
    border-radius: 13px;
    background: var(--porselen);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 15px;
    font-weight: 680;
    line-height: 1.25;
    text-align: center;
    overflow-wrap: anywhere;
    cursor: pointer;
    touch-action: manipulation;
  }

  .sorun-diger {
    grid-column: 1 / -1;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-weight: 620;
  }

  .sorun:focus-visible {
    outline: 3px solid var(--odak);
    outline-offset: 2px;
  }

  @media (hover: hover) {
    .sorun:hover {
      border-color: var(--vurgu);
      background: var(--vurgu-zemin);
      color: var(--vurgu-yazi);
    }
  }

  .sorun:active {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  @media (prefers-reduced-motion: no-preference) {
    .sorun {
      transition:
        background-color var(--hizli) var(--egri),
        border-color var(--hizli) var(--egri),
        color var(--hizli) var(--egri);
    }
  }

  .acil-not {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin-block: 12px 0;
    margin-inline: 0;
    color: var(--ikincil);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.35;
    text-align: center;
  }

  .not-simge {
    display: inline-flex;
    flex: none;
    color: var(--uyari);
  }

  @container (inline-size < 250px) {
    .sorunlar {
      grid-template-columns: minmax(0, 1fr);
    }

    .acil-cizim {
      inline-size: 50px;
    }
  }
</style>
