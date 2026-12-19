<script lang="ts">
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

<Yaprak baslik="Adımlar" kapat={geri}>
  <section class="simdiki">
    <span class="etiket">Şu an · adım {iki(il.adim + 1)}/{iki(n)}</span>
    <h3>{adim.baslik}</h3>
    {#if adim.hedef}<span class="etiket hedef">Hedef: {adim.hedef}</span>{/if}
    <p>{adim.anlatim}</p>
    <div class="gezinti">
      <button class="dugme ikincil orta" disabled={il.adim === 0} onclick={() => git(il.adim - 1)}><Simge ad="geri" />Önceki</button>
      <button class="dugme orta" onclick={() => git(il.adim + 1)}>{il.adim >= n - 1 ? "Adımı bitir" : "Sonraki"}<Simge ad="ileri" /></button>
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
  <button class="satir bildir" onclick={() => panelAc("bildir")}><Simge ad="bayrak" boyut={18} />Hocanın bir yanıtını bildir</button>
</Yaprak>

<style>
  .simdiki {
    padding-bottom: 16px;
  }
  h3 {
    margin-top: 6px;
    font-size: 24px;
    line-height: 1.08;
    font-weight: 740;
    font-stretch: 80%;
  }
  .hedef {
    display: block;
    margin-top: 6px;
    text-transform: none;
  }
  .simdiki p {
    margin-top: 8px;
    font-size: 17px;
    line-height: 1.45;
  }
  .gezinti {
    display: grid;
    grid-template-columns: 1fr 1.4fr;
    gap: 10px;
    margin-top: 14px;
  }
  .gezinti .dugme {
    gap: 6px;
    padding: 0 14px;
  }
  .adim {
    min-height: 48px;
    font-size: 16px;
  }
  .no {
    width: 26px;
    flex: none;
    font-size: 12px;
    color: var(--soluk);
  }
  .no :global(svg) {
    color: var(--murekkep);
  }
  .adim.tamam {
    color: var(--ikincil);
  }
  .adim.simdi {
    font-weight: 650;
  }
  .adim.simdi .no {
    color: var(--vurgu-yazi);
    font-weight: 700;
  }
  .bildir {
    gap: 10px;
    color: var(--ikincil);
    font-size: 15px;
  }
</style>
