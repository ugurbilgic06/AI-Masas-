<!-- Şef okulu karnesi: dokuz ders damgası (Şef okulu ekranında tam, ders sonunda küçük). Tasarım: GPT-6.3 Astra. -->
<script lang="ts">
  import { t, yerel } from "../../dil/dil";
  import type { OkulOzeti } from "../../cekirdek/okul.svelte";
  import Simge from "./Simge.svelte";

  let { ozet, kucuk = false, yeni = null }: { ozet: OkulOzeti; kucuk?: boolean; yeni?: string | null } = $props();

  let tarihBicimi = $derived(new Intl.DateTimeFormat(yerel(), { day: "numeric", month: "short" }));
  let yuzde = $derived(ozet.toplam > 0 ? Math.min(100, Math.max(0, (ozet.biten / ozet.toplam) * 100)) : 0);

  const dersNo = (no: number) => String(no).padStart(2, "0");
</script>

<section class={["karne", { kucuk }]} aria-label={kucuk ? t("Şef okulu") : t("Karnen")}>
  <div class="karne-ust">
    <h2 class="karne-etiketi">{kucuk ? t("Şef okulu") : t("Karnen")}</h2>
    <p class="ders-sayisi">{t("{0}/{1} ders", ozet.biten, ozet.toplam)}</p>
  </div>

  <ol class="damgalar">
    {#each ozet.dersler as d (d.tarif.id)}
      {const bitti = $derived(d.durum === "bitti")}
      {const siradaki = $derived(!bitti && ozet.siradaki?.tarif.id === d.tarif.id)}
      <li
        class={["ders", { bitti, siradaki }]}
        aria-label={bitti ? t("Ders {0}: {1}, bitti", dersNo(d.no), d.tarif.baslik) : t("Ders {0}: {1}", dersNo(d.no), d.tarif.baslik)}
        aria-current={siradaki ? "step" : undefined}
      >
        <span class={["damga", { yeni: bitti && yeni === d.tarif.id }]} aria-hidden="true">
          {#if bitti}
            <Simge ad="tamam" boyut={kucuk ? 14 : 27} kalinlik={kucuk ? 2.5 : 2.3} />
          {:else if !kucuk}
            <span class="mono numara">{dersNo(d.no)}</span>
          {/if}
        </span>

        {#if !kucuk}
          <span class="ders-adi" aria-hidden="true">{d.tarif.baslik}</span>
          {#if bitti && d.bitti}
            <time class="tarih" datetime={new Date(d.bitti).toISOString()} aria-hidden="true">{tarihBicimi.format(d.bitti)}</time>
          {/if}
        {/if}
      </li>
    {/each}
  </ol>

  {#if ozet.mezun}
    <p class="mezuniyet">
      <span class="rozet" aria-hidden="true"><Simge ad="rozet" boyut={kucuk ? 18 : 22} /></span>
      <span>{t("Şef okulu mezunu")}</span>
    </p>
  {:else if !kucuk}
    <div class="karne-alt">
      <div class="ilerleme" aria-hidden="true">
        <div class="doluluk" style:inline-size={`${yuzde}%`}></div>
      </div>
      <p>{t("Mezuniyete {0} ders kaldı", ozet.toplam - ozet.biten)}</p>
    </div>
  {/if}
</section>

<style>
  .karne {
    box-sizing: border-box;
    min-inline-size: 0;
    padding: 20px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 22px;
    background: var(--kamera);
    color: var(--kamera-yazi);
    font-family: var(--govde);
    overflow-wrap: anywhere;
  }

  h2,
  p,
  ol {
    margin: 0;
  }

  .karne-ust {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 5px 12px;
    min-inline-size: 0;
  }

  .karne-etiketi {
    min-inline-size: 0;
    color: var(--kamera-ikincil);
    font-family: var(--govde);
    font-size: 13px;
    font-weight: 660;
    line-height: 1.4;
  }

  .ders-sayisi {
    min-inline-size: 0;
    margin-inline-start: auto;
    color: var(--kamera-yazi);
    font-family: var(--baslik);
    font-size: 23px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.025em;
    line-height: 1.2;
    text-align: end;
  }

  .damgalar {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: start;
    gap: 21px 10px;
    margin-block-start: 22px;
    padding: 0;
    list-style: none;
  }

  .ders {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-inline-size: 0;
    color: var(--kamera-ikincil);
    text-align: center;
  }

  .damga {
    box-sizing: border-box;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: min(54px, 100%);
    aspect-ratio: 1;
    border: 1.5px dashed var(--kamera-cizgi);
    border-radius: 50%;
    color: var(--kamera-ikincil);
    transform-origin: center;
  }

  .numara {
    font-size: 16px;
    font-weight: 660;
    line-height: 1;
  }

  .bitti .damga {
    border: 2px solid var(--kamera-vurgu);
    background: color-mix(in srgb, var(--kamera-vurgu) 22%, var(--kamera));
    color: var(--kamera-vurgu);
  }

  .siradaki .damga {
    border: 2px dashed var(--kamera-vurgu);
    color: var(--kamera-vurgu);
  }

  .ders-adi {
    display: -webkit-box;
    max-inline-size: 100%;
    margin-block-start: 8px;
    overflow: hidden;
    font-size: 12px;
    font-weight: 560;
    line-height: 1.35;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .bitti .ders-adi,
  .siradaki .ders-adi {
    color: var(--kamera-yazi);
  }

  .tarih {
    max-inline-size: 100%;
    margin-block-start: 3px;
    color: var(--kamera-ikincil);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
  }

  .karne-alt {
    margin-block-start: 24px;
  }

  .ilerleme {
    block-size: 4px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--kamera-cizgi);
  }

  .doluluk {
    block-size: 100%;
    border-radius: inherit;
    background: var(--kamera-vurgu);
  }

  .karne-alt p {
    margin-block-start: 10px;
    color: var(--kamera-ikincil);
    font-size: 13px;
    font-weight: 560;
    line-height: 1.45;
  }

  .mezuniyet {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-inline-size: 0;
    margin-block-start: 22px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--kamera-cizgi);
    color: var(--kamera-vurgu);
    font-size: 15px;
    font-weight: 720;
    line-height: 1.4;
    text-align: center;
  }

  .rozet {
    display: inline-flex;
    flex: none;
  }

  .mezuniyet span {
    min-inline-size: 0;
  }

  .karne.kucuk {
    padding: 16px;
  }

  .kucuk .ders-sayisi {
    font-size: 19px;
  }

  .kucuk .damgalar {
    grid-template-columns: repeat(9, minmax(0, 1fr));
    align-items: center;
    gap: 2px;
    margin-block-start: 14px;
  }

  .kucuk .damga {
    inline-size: min(22px, 100%);
    border-width: 1.5px;
  }

  .kucuk .bitti .damga {
    border-color: var(--kamera-vurgu);
    background: var(--kamera-vurgu);
    color: var(--kamera);
  }

  .kucuk .mezuniyet {
    margin-block-start: 14px;
    padding-block-start: 12px;
    font-size: 13px;
  }

  @media (prefers-reduced-motion: no-preference) {
    .damga.yeni {
      animation: damga-bas 340ms var(--egri) 1 both;
    }
  }

  @keyframes damga-bas {
    from {
      transform: scale(1.25);
    }

    to {
      transform: scale(1);
    }
  }
</style>
