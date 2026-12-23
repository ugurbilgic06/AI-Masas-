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
      <button class="dugme ikincil" disabled={il.adim === 0} onclick={() => git(il.adim - 1)}><Simge ad="geri" />{t("Önceki")}</button>
      <button class="dugme" onclick={() => git(il.adim + 1)}>{il.adim >= n - 1 ? t("Adımı bitir") : t("Sonraki")}<Simge ad="ileri" /></button>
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
  .simdiki { padding: 2px 0 20px; }
  .simdiki > .etiket { color: var(--marka); font-size: 15px; }
  h3 { margin-top: 7px; font-size: clamp(26px, 7.5vw, 32px); }
  .simdiki .hedef { display: block; margin-top: 8px; color: var(--vurgu-yazi); }
  .simdiki p { margin-top: 10px; color: var(--ikincil); }

  .gezinti {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
    gap: 8px;
    margin-top: 17px;
  }
  .gezinti .dugme { min-height: 54px; gap: 5px; padding: 9px 6px; font-size: 16px; }

  .adim { padding-block: 10px; font-weight: 700; }
  .no {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--kagit);
    color: var(--ikincil);
    font: 600 17px var(--baslik);
  }
  .tamam { color: var(--ikincil); }
  .tamam .no { color: var(--marka); background: var(--marka-zemin); }
  .simdi { background: var(--secili); color: var(--secili-yazi); }
  .simdi .no { background: var(--marka); color: var(--marka-yazi); }
  .bildir { margin-top: 10px; background: none; color: var(--ikincil); font-size: 15px; }
</style>
