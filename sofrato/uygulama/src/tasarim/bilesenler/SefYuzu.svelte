<script lang="ts">
  // Şefin yuvarlak veya kemerli portresi. Şef konuşurken çevresinde yumuşak bir halka atar; hareketi azalt açıksa halka sabit durur.
  import { sefDongusu, sefYuzu, type Sef } from "../../icerik/sefler";
  import { hareketAcik } from "../../cekirdek/uygulama.svelte";
  import { dongu } from "../../cekirdek/dongu";

  let {
    sef,
    boyut = 44,
    konusuyor = false,
    koyu = false,
    kemer = false,
    hareketli = false
  }: {
    sef: Sef;
    boyut?: number;
    konusuyor?: boolean;
    koyu?: boolean;
    kemer?: boolean;
    /** Şef nefes alır, göz kırpar (4 sn'lik sessiz döngü); büyük yüzlerde kullanılır. */
    hareketli?: boolean;
  } = $props();

  const yuz = $derived(sefYuzu(sef.id));
  const video = $derived(hareketli && hareketAcik() ? sefDongusu(sef.id) : null);
</script>

<span
  class={["yuz", sef.ton, { konusuyor, koyu, kemer }]}
  style:--boyut="{boyut}px"
  aria-hidden="true"
>
  {#if yuz}
    <img
      src={yuz}
      alt=""
      width={boyut}
      height={boyut}
      draggable="false"
    />
    {#if video}
      {#key video}
        <video class="dongu" src={video} muted playsinline loop preload="auto" disablepictureinpicture {@attach dongu}></video>
      {/key}
    {/if}
  {:else}
    <b>{sef.ad.charAt(0)}</b>
  {/if}
</span>

<style>
  .yuz {
    --halka: var(--vurgu);
    --ic: var(--beyaz);
    --harf: var(--vurgu-yazi);
    --zemin: var(--porselen);
    --cerceve: clamp(1.5px, calc(var(--boyut) * 0.035), 2.5px);

    position: relative;
    display: inline-grid;
    grid-template: minmax(0, 100%) / minmax(0, 100%);
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: var(--boyut);
    block-size: var(--boyut);
    border: var(--cerceve) solid var(--ic);
    border-radius: 50%;
    outline: 1.5px solid var(--halka);
    outline-offset: 0;
    background: var(--zemin);
    color: var(--harf);
    vertical-align: middle;
    line-height: 1;
    user-select: none;
  }

  .basari {
    --halka: var(--basari);
    --harf: var(--basari);
    --zemin: var(--basari-zemin);
  }

  .uyari {
    --halka: var(--uyari);
    --harf: var(--uyari);
    --zemin: var(--uyari-zemin);
  }

  .koyu {
    --halka: var(--kamera-vurgu);
    --ic: var(--kamera);
    --harf: var(--kamera-vurgu);
    --zemin: var(--kamera-plaka);
  }

  img,
  .dongu {
    grid-area: 1 / 1;
    display: block;
    inline-size: 100%;
    block-size: 100%;
    min-inline-size: 0;
    min-block-size: 0;
    border-radius: 50%;
    object-fit: cover;
    pointer-events: none;
  }

  .kemer {
    border: 0;
    border-radius: 50% 50% 18px 18px;
    outline: none;
  }

  .kemer img, .kemer .dongu, .kemer.konusuyor::after { border-radius: inherit; }

  .dongu {
    opacity: 0;
    transition: opacity 500ms var(--egri);
  }

  .dongu:global(.oynuyor) {
    opacity: 1;
  }

  b {
    font-family: var(--baslik);
    font-size: calc(var(--boyut) * 0.43);
    font-weight: 700;
    line-height: 1;
  }

  .konusuyor::after {
    position: absolute;
    inset: -5px;
    box-sizing: border-box;
    border: 2px solid var(--halka);
    border-radius: 50%;
    pointer-events: none;
    content: "";
    animation: nabiz 1650ms var(--egri) infinite;
  }

  @keyframes nabiz {
    0% {
      opacity: 0.8;
      transform: scale(0.97);
    }

    65% {
      opacity: 0;
      transform: scale(1.2);
    }

    100% {
      opacity: 0;
      transform: scale(1.2);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .konusuyor::after {
      opacity: 0.75;
      animation: none;
    }
  }
</style>
