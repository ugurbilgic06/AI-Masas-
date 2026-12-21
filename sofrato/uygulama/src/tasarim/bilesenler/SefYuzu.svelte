<script lang="ts">
  // Şefin yuvarlak yüzü. Şef konuşurken çevresinde yumuşak bir halka atar; hareketi azalt açıksa halka sabit durur.
  import { sefYuzu, type Sef } from "../../icerik/sefler";

  let {
    sef,
    boyut = 44,
    konusuyor = false,
    koyu = false,
  }: { sef: Sef; boyut?: number; konusuyor?: boolean; koyu?: boolean } = $props();

  const yuz = $derived(sefYuzu(sef.id));
</script>

<span class={["yuz", sef.ton, { konusuyor, koyu }]} style:--boyut="{boyut}px" aria-hidden="true">
  {#if yuz}
    <img src={yuz} alt="" width={boyut} height={boyut} draggable="false" />
  {:else}
    <b>{sef.ad.charAt(0)}</b>
  {/if}
</span>

<style>
  .yuz {
    --halka: var(--vurgu);
    --ic: var(--beyaz);
    position: relative;
    display: inline-grid;
    width: var(--boyut);
    height: var(--boyut);
    flex: none;
    place-items: center;
    border-radius: 50%;
    background: var(--porselen);
    box-shadow:
      0 0 0 2px var(--ic),
      0 0 0 3.5px var(--halka);
    color: var(--vurgu-yazi);
  }

  .basari {
    --halka: var(--basari);
  }

  .uyari {
    --halka: var(--uyari);
  }

  /* Kamera ekranında (koyu zemin) halka açık tonda */
  .koyu {
    --halka: var(--kamera-vurgu);
    --ic: var(--kamera);
  }

  img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
  }

  b {
    font-family: var(--baslik);
    font-size: calc(var(--boyut) * 0.42);
    font-weight: 700;
    line-height: 1;
  }

  .konusuyor::after {
    position: absolute;
    border: 2px solid var(--halka);
    border-radius: 50%;
    animation: nabiz 1.5s var(--egri) infinite;
    content: "";
    inset: -5px;
    pointer-events: none;
  }

  @keyframes nabiz {
    from {
      opacity: 0.9;
      transform: scale(1);
    }

    to {
      opacity: 0;
      transform: scale(1.3);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .konusuyor::after {
      animation: none;
      opacity: 0.85;
    }
  }
</style>
