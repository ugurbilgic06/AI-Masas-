<script lang="ts">
  import { yerel } from "../../dil/dil";
  import type { Tarif } from "../../icerik/tipler";
  import { tarifFoto, tarifVideo } from "../../icerik/gorseller";
  import { hareketAcik } from "../../cekirdek/uygulama.svelte";
  import { dongu } from "../../cekirdek/dongu";

  let {
    tarif,
    kare = null,
    kapak = null,
    konum = "50% 50%",
    hareketli = false
  }: {
    tarif: Tarif;
    kare?: string | null;
    /** Bu görünüm için pakete alınmış katalog fotoğrafı. */
    kapak?: string | null;
    konum?: string;
    /** Kapağın 4 sn'lik döngüsü fotoğrafın üstünde oynasın (tarif sayfası gibi tek büyük görselde). */
    hareketli?: boolean;
  } = $props();

  let bozukVideo = $state<string | null>(null);
  let video = $derived(tarifVideo(tarif));

  let bozukKare = $state<string | null>(null);
  let bozukFoto = $state<string | null>(null);

  let foto = $derived(kapak ?? tarifFoto(tarif));
  let kullaniciKaresi = $derived(kare && kare !== bozukKare ? kare : null);
  let kaynak = $derived(
    kullaniciKaresi ?? (foto && foto !== bozukFoto ? foto : null)
  );

  let harf = $derived(
    Array.from(tarif.baslik.trim())[0]?.toLocaleUpperCase(yerel()) ?? "S"
  );

  function yuklenemedi(url: string) {
    if (url === kare) bozukKare = url;
    if (url === foto) bozukFoto = url;
  }
</script>

<div
  class="gorsel"
  style:--tarif={tarif.renk || "var(--vurgu)"}
  aria-hidden="true"
>
  {#if kaynak}
    {const url = $derived(kaynak)}
    {#key url}
      <img
        src={url}
        alt=""
        draggable="false"
        loading={kullaniciKaresi ? "eager" : "lazy"}
        decoding="async"
        style:object-position={konum}
        onerror={() => yuklenemedi(url)}
      />
    {/key}
    {#if hareketli && video && video !== bozukVideo && !kullaniciKaresi && hareketAcik()}
      {const v = $derived(video)}
      {#key v}
        <video
          class="dongu"
          src={v}
          muted
          playsinline
          loop
          preload="metadata"
          disablepictureinpicture
          style:object-position={konum}
          onerror={() => (bozukVideo = v)}
          {@attach dongu}
        ></video>
      {/key}
    {/if}
  {:else}
    <div class="baski">
      {#each [0, 1] as yon}
        <svg
          class={["dal", { karsi: yon === 1 }]}
          viewBox="0 0 100 180"
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="M8 177C35 144 52 112 55 77C57 55 63 34 84 8"
          />
          <path
            d="M26 151C12 146 4 131 7 113C20 119 30 132 26 151ZM26 151L12 123"
          />
          <path
            d="M37 132C53 133 69 123 76 107C59 105 44 114 37 132ZM37 132L66 114"
          />
          <path
            d="M46 110C30 103 22 85 26 66C40 74 50 90 46 110ZM46 110L31 77"
          />
          <path
            d="M53 91C71 90 85 77 89 60C71 63 57 73 53 91ZM53 91L79 69"
          />
          <path
            d="M58 61C47 51 44 36 50 21C61 32 64 47 58 61ZM58 61L52 33"
          />
          <path
            d="M64 43C78 43 91 34 96 20C82 21 71 28 64 43ZM64 43L87 27"
          />
          <path d="M8 176C11 158 15 143 23 131" />
        </svg>
      {/each}

      <div class="tabak">
        <div class="ic-cember">
          <span class="harf">{harf}</span>
          <svg
            class="yaprak"
            viewBox="0 0 48 15"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M2 8H15M33 8H46M24 11C17 11 16 5 16 3C22 3 24 6 24 11ZM24 11C24 5 29 3 33 3C33 8 29 11 24 11Z" />
          </svg>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .gorsel {
    position: relative;
    isolation: isolate;
    container-type: size;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--tarif);
    --baski-murekkep: color-mix(in srgb, var(--tarif) 51%, var(--kamera));
    --baski-cizgi: color-mix(in srgb, var(--tarif) 66%, var(--porselen));
    --tabak-cizgi: color-mix(in srgb, var(--tarif) 55%, var(--porselen));
  }

  img,
  .baski {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  img {
    object-fit: cover;
  }

  /* Döngü ilk karesi oynayınca fotoğrafın üstüne yumuşakça gelir (ilk karesi fotoğrafın kendisi). */
  .dongu {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    pointer-events: none;
    transition: opacity 700ms var(--egri);
  }

  .dongu:global(.oynuyor) {
    opacity: 1;
  }

  .baski {
    display: grid;
    place-items: center;
    overflow: hidden;
  }

  .dal {
    position: absolute;
    bottom: -16cqmin;
    left: -7cqmin;
    width: 57cqmin;
    max-width: none;
    height: 103cqmin;
    stroke: var(--baski-cizgi);
    stroke-width: 1.35;
    transform: rotate(-9deg);
  }

  .dal.karsi {
    inset: -16cqmin -7cqmin auto auto;
    transform: rotate(171deg);
  }

  .tabak {
    position: relative;
    display: grid;
    place-items: center;
    width: 79cqmin;
    height: 79cqmin;
    border-radius: 50%;
    background: var(--porselen);
  }

  .tabak::before {
    position: absolute;
    inset: 3.2cqmin;
    border: max(0.7px, 0.55cqmin) solid var(--tabak-cizgi);
    border-radius: 50%;
    content: "";
  }

  .ic-cember {
    position: relative;
    display: grid;
    place-items: center;
    width: 84%;
    height: 84%;
    border: max(0.6px, 0.27cqmin) solid var(--tabak-cizgi);
    border-radius: 50%;
  }

  .harf {
    margin-top: -5.5cqmin;
    padding-right: 2.5cqmin;
    color: var(--baski-murekkep);
    font-family: var(--baslik);
    font-size: 49cqmin;
    font-style: italic;
    font-weight: 510;
    font-optical-sizing: auto;
    line-height: 1;
    letter-spacing: -0.065em;
  }

  .yaprak {
    position: absolute;
    bottom: 8cqmin;
    width: 21cqmin;
    height: 6.6cqmin;
    stroke: var(--baski-murekkep);
    stroke-width: 1.8;
  }

  @container (aspect-ratio > 17/10) {
    .dal {
      left: 3cqi;
      bottom: -18cqh;
      width: 64cqh;
      height: 115cqh;
      transform: rotate(4deg);
    }

    .dal.karsi {
      inset: -18cqh 3cqi auto auto;
      transform: rotate(184deg);
    }

    .tabak {
      width: 83cqmin;
      height: 83cqmin;
    }
  }

  @container (width < 90px) or (height < 75px) {
    .dal,
    .yaprak,
    .tabak::before {
      display: none;
    }

    .tabak {
      width: 76cqmin;
      height: 76cqmin;
    }

    .harf {
      margin-top: -2cqmin;
      font-size: 51cqmin;
    }
  }
</style>
