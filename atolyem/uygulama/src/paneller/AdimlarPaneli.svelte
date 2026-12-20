<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Derste adımlar: şu anki adımın tam anlatımı, önceki/sonraki ve bütün adımlar.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, panelAc } from "../cekirdek/uygulama.svelte";
  import type { Ders } from "../ders/motor.svelte";

  let { d }: { d: Ders } = $props();
  const p = $derived(d.proje);
  const n = $derived(p.adimlar.length);
  const iki = (x: number) => String(x).padStart(2, "0");
  const il = $derived(d.ilerleme);
  const adim = $derived(p.adimlar[il.adim]);

  function git(i: number) {
    d.adimaGec(i, false);
  }
</script>

<Yaprak baslik={t("Adımlar")} kapat={geri}>
  <section class="simdiki">
    <span class="etiket">{t("Şu an · adım {adim}/{n}", { adim: iki(il.adim + 1), n: iki(n) })}</span>
    <h3>{adim.baslik}</h3>
    {#if adim.hedef}<span class="etiket hedef">{t("Hedef: {hedef}", { hedef: adim.hedef })}</span>{/if}
    <p>{adim.anlatim}</p>
    <div class="gezinti">
      <button class="dugme ikincil orta" disabled={il.adim === 0} onclick={() => git(il.adim - 1)}><Simge ad="geri" />{t("Önceki")}</button>
      <button class="dugme orta" onclick={() => git(il.adim + 1)}>{il.adim >= n - 1 ? t("Adımı bitir") : t("Sonraki")}<Simge ad="ileri" /></button>
    </div>
  </section>
  <div class="liste">
    {#each p.adimlar as a, i}
      {const tamam = $derived(il.tamam.includes(i))}
      <button class={["satir adim", { simdi: i === il.adim, tamam }]} onclick={() => git(i)}>
        <span class="no mono">{#if tamam}<Simge ad="tamam" boyut={15} kalinlik={2.4} />{:else}{iki(i + 1)}{/if}</span>
        <span>{a.baslik}</span>
      </button>
    {/each}
  </div>
  <button class="satir bildir" onclick={() => panelAc("bildir")}><Simge ad="bayrak" boyut={18} />{t("Hocanın bir yanıtını bildir")}</button>
</Yaprak>

<style>
  .simdiki {
    padding-bottom: 19px;
  }

  .simdiki > .etiket:first-child {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--ikincil);
    font-weight: 600;
  }

  .simdiki > .etiket:first-child::before {
    content: "";
    flex: none;
    width: 22px;
    border-top: 3px solid var(--vurgu);
  }

  h3 {
    margin-top: 9px;
    font-size: clamp(26px, 7.5vw, 32px);
    font-weight: 760;
    font-stretch: 77%;
    line-height: 1.1;
    letter-spacing: -0.016em;
  }

  .hedef {
    display: block;
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 13px;
    text-transform: none;
    letter-spacing: 0;
  }

  .simdiki p {
    margin-top: 9px;
    font-size: 18px;
    line-height: 1.42;
  }

  .gezinti {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
    gap: 10px;
    margin-top: 17px;
  }

  .gezinti .dugme {
    min-width: 56px;
    min-height: 58px;
    gap: 6px;
    padding: 10px;
    font-size: 17px;
  }

  .liste {
    border-top: 1px solid var(--murekkep);
  }

  .adim {
    min-height: 56px;
    gap: 10px;
    padding: 13px 0;
    font-size: 16.5px;
    line-height: 1.35;
  }

  .adim:first-child {
    border-top: 0;
  }

  .no {
    position: relative;
    width: 30px;
    flex: none;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
  }

  .no :global(svg) {
    color: var(--murekkep);
  }

  .adim.tamam {
    color: var(--ikincil);
  }

  .adim.simdi {
    color: var(--murekkep);
    font-weight: 700;
  }

  .adim.simdi .no {
    color: var(--murekkep);
    font-weight: 750;
  }

  .adim.simdi .no::after {
    content: "";
    position: absolute;
    bottom: -4px;
    left: 0;
    width: 17px;
    border-bottom: 3px solid var(--vurgu);
  }

  .bildir {
    min-height: 56px;
    gap: 10px;
    color: var(--ikincil);
    font-size: 15px;
  }

  @media (max-width: 359px) {
    .gezinti {
      gap: 8px;
    }

    .gezinti .dugme {
      gap: 4px;
      padding: 9px 6px;
      font-size: 16px;
      font-stretch: 95%;
    }

    .adim {
      gap: 8px;
    }

    .no {
      width: 26px;
    }
  }
</style>
