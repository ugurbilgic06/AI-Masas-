<script lang="ts">
  // Adımın örnek fotoğrafı: küçük ya da geniş; dokununca tam ekran açılır. Adres yoksa ya da yüklenemezse hiç görünmez.
  // ac her arttığında (şef gösterim fotoğrafını açtırınca) fotoğraf hazır olur olmaz kendiliğinden büyür.
  import { t } from "../../dil/dil";
  import { adimFoto } from "../../icerik/gorseller";
  import type { Tarif } from "../../icerik/tipler";
  import Simge from "./Simge.svelte";

  let {
    tarif,
    sira,
    tur = "kucuk",
    baslik,
    buyutec = false,
    ac = 0
  }: {
    tarif: Tarif;
    sira: number;
    tur?: "kucuk" | "genis";
    baslik?: string;
    buyutec?: boolean;
    ac?: number;
  } = $props();

  /** Şefin açtığı fotoğraf bu kadar saniye sonra kendiliğinden kapanır (kullanıcı dokunmazsa). */
  const SEF_SN = 15;

  const adres = $derived(adimFoto(tarif, sira));
  const metin = $derived(
    baslik ?? tarif.adimlar[sira]?.baslik ?? t("Adım {0}", sira + 1)
  );

  function yeniFoto(url: string | null) {
    const durum = $state({
      url,
      hazir: false,
      hata: false,
      acik: false,
      buyukHazir: false,
      // Şef açtı: başlıkta "Şef gösteriyor" yazar.
      sef: false,
      // Kendiliğinden kapanma sürüyor; kullanıcı dokununca durur.
      sure: false
    });

    return durum;
  }

  // Her adres kendi yüklenme ve hata durumuyla başlar.
  const foto = $derived(yeniFoto(adres));

  // Pencere bağlanınca kip olarak açılır, kaldırılınca kapanır.
  function goster(pencere: HTMLDialogElement) {
    pencere.showModal();
    return () => {
      if (pencere.open) pencere.close();
    };
  }

  function buyut() {
    if (!foto.hazir || foto.hata) return;
    foto.buyukHazir = false;
    foto.acik = true;
  }

  function hata() {
    foto.acik = false;
    foto.hata = true;
  }

  let sonAc = 0;
  $effect(() => {
    if (!ac || ac === sonAc || !foto.hazir || foto.hata) return;
    sonAc = ac;
    // Kullanıcı zaten büyütmüşse olduğu gibi kalır.
    if (foto.acik) return;
    foto.sef = true;
    foto.sure = true;
    buyut();
  });

  $effect(() => {
    if (!foto.acik || !foto.sure) return;
    const z = window.setTimeout(() => (foto.acik = false), SEF_SN * 1000);
    return () => window.clearTimeout(z);
  });
</script>

{#key foto}
  {#if foto.url && !foto.hata}
    <button
      type="button"
      class={["foto", tur, { hazir: foto.hazir }]}
      aria-label={t("Adım fotoğrafını büyüt")}
      aria-haspopup="dialog"
      disabled={!foto.hazir}
      onclick={buyut}
    >
      <img
        src={foto.url}
        alt={metin}
        width="800"
        height="600"
        loading="lazy"
        decoding="async"
        draggable="false"
        onload={() => (foto.hazir = true)}
        onerror={hata}
      />
      {#if foto.hazir && (buyutec || tur === "genis")}
        <span class="buyutec" aria-hidden="true"><Simge ad="yakin" boyut={18} kalinlik={2.2} /></span>
      {/if}
    </button>

    {#if foto.acik}
      <dialog
        data-foto-pencere
        {@attach goster}
        aria-label={metin}
        onclose={() => {
          foto.acik = false;
          foto.sef = false;
          foto.sure = false;
        }}
        onpointerdown={() => (foto.sure = false)}
        onclick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onkeydown={(e) => {
          if (e.key === "Escape") e.stopPropagation();
        }}
      >
        <figure>
          <div class={["buyuk-foto", { hazir: foto.buyukHazir }]}>
            <img
              src={foto.url}
              alt={metin}
              width="800"
              height="600"
              loading="lazy"
              decoding="async"
              draggable="false"
              onload={() => (foto.buyukHazir = true)}
              onerror={hata}
            />
          </div>

          <figcaption>
            <span class="yazi">
              {#if foto.sef}
                <small>{t("Şef gösteriyor")}</small>
              {/if}
              <span>{metin}</span>
            </span>
            <button
              type="button"
              class="kapat"
              aria-label={t("Kapat")}
              onclick={(e) => e.currentTarget.closest("dialog")?.close()}
            >
              <Simge ad="kapat" boyut={23} kalinlik={1.9} />
            </button>
          </figcaption>
        </figure>
      </dialog>
    {/if}
  {/if}
{/key}

<style>
  .foto {
    position: relative;
    display: block;
    flex: none;
    box-sizing: border-box;
    min-inline-size: 44px;
    min-block-size: 44px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    isolation: isolate;
    border: 0;
    background: var(--porselen);
    color: var(--murekkep);
    cursor: zoom-in;
    touch-action: manipulation;
    transition: transform var(--hizli) var(--egri);
  }

  .kucuk {
    inline-size: var(--adim-foto-boyut, 56px);
    aspect-ratio: 1;
    border-radius: var(--adim-foto-yuvarlak, 13px);
  }

  .genis {
    inline-size: 100%;
    aspect-ratio: var(--adim-foto-oran, 4 / 3);
    margin-block-end: var(--adim-foto-sonra, 0px);
    border-radius: var(--adim-foto-genis-yuvarlak, 16px);
  }

  .buyutec {
    display: grid;
    place-items: center;
    position: absolute;
    inset-block-end: 4px;
    inset-inline-end: 4px;
    width: 29px;
    height: 29px;
    border-radius: 50%;
    color: var(--ters);
    background: var(--menu-zemin);
  }
  .genis .buyutec {
    inset-block-end: 8px;
    inset-inline-end: 8px;
    width: 39px;
    height: 39px;
  }

  .foto::after {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--cizgi);
    opacity: 0.48;
    pointer-events: none;
    content: "";
  }

  .foto:disabled {
    opacity: 1;
    cursor: default;
  }

  .foto:enabled:active {
    transform: scale(0.965);
  }

  .genis:enabled:active {
    transform: scale(0.988);
  }

  .foto:focus-visible {
    outline: 3px solid var(--vurgu-yazi);
    outline-offset: 3px;
  }

  .foto img,
  .buyuk-foto img {
    position: absolute;
    inset: 0;
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
    opacity: 0;
    transition: opacity 240ms var(--egri);
  }

  .hazir img {
    opacity: 1;
  }

  dialog {
    position: fixed;
    inset: 0 var(--sag) 0 var(--sol);
    box-sizing: border-box;
    inline-size: max(16rem, calc((100dvb - 5rem) * 4 / 3));
    max-inline-size: calc(100% - var(--sol) - var(--sag));
    max-block-size: 100dvb;
    margin: auto;
    padding: 0;
    overflow: auto;
    overscroll-behavior: contain;
    border: 0;
    border-radius: 20px;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
  }

  dialog[open] {
    animation: gorun 200ms var(--egri) both;
  }

  dialog::backdrop {
    background: var(--perde);
    animation: perde-ac 180ms var(--egri) both;
  }

  figure {
    margin: 0;
    padding: 0;
    background: var(--kamera-plaka);
  }

  .buyuk-foto {
    position: relative;
    inline-size: 100%;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    background: var(--kamera);
  }

  .buyuk-foto img {
    object-fit: contain;
  }

  figcaption {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-block-size: 64px;
    padding-block: 10px;
    padding-inline: 18px 10px;
    box-sizing: border-box;
    font-family: var(--govde);
    font-size: 1.0625rem;
    font-weight: 650;
    line-height: 1.35;
    text-align: start;
  }

  figcaption span {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .yazi {
    display: grid;
    gap: 2px;
  }

  .yazi small {
    color: var(--kamera-vurgu);
    font-size: 0.8125rem;
    font-weight: 650;
    letter-spacing: 0.02em;
  }

  .kapat {
    display: inline-grid;
    flex: none;
    place-items: center;
    inline-size: 44px;
    block-size: 44px;
    padding: 0;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 50%;
    background: var(--kamera);
    color: var(--kamera-yazi);
    cursor: pointer;
    touch-action: manipulation;
    transition: transform var(--hizli) var(--egri);
  }

  .kapat:active {
    transform: scale(0.93);
  }

  .kapat:focus-visible {
    outline: 2px solid var(--kamera-vurgu);
    outline-offset: 2px;
  }

  @keyframes gorun {
    from {
      opacity: 0;
      transform: scale(0.975);
    }

    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes perde-ac {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .foto,
    .foto img,
    .buyuk-foto img,
    .kapat {
      transition: none;
    }

    .foto:enabled:active,
    .kapat:active {
      transform: none;
    }

    dialog[open],
    dialog::backdrop {
      animation: none;
    }
  }
</style>
