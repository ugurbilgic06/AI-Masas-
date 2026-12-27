<script lang="ts">
  import { untrack } from "svelte";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { t } from "../dil/dil";

  let { id, surum }: { id: string; surum: string } = $props();
  // Katalog bir başka indirmeden sonra yeniden kurulduğunda aynı sürümü tekrar isteme.
  const anahtar = $derived(id + "/" + surum);
  let deneme = $state(0);
  let hata = $state(false);

  $effect(() => {
    anahtar;
    const calgi = untrack(() => id);
    deneme;
    let acik = true;
    hata = false;
    untrack(() => ui.dersleriYukle(calgi)).then(() => {
      if (acik) hata = !ui.dersleri(calgi).length;
    });
    return () => { acik = false; };
  });
</script>

{#if !ui.dersleri(id).length}
  <section class="bolum" aria-live="polite">
    {#if hata}
      <p>{t("Ders bilgisi alınamadı. Biraz sonra tekrar dene.")}</p>
      <button type="button" class="dugme ikincil" onclick={() => deneme++}>{t("Tekrar dene")}</button>
    {:else}
      <p>{t("Dersler")}…</p>
    {/if}
  </section>
{/if}
