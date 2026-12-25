<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import { hedefSayisi } from "../../icerik/sema";
  let { hedef, ilmek, sira, bitti = false }: {
    hedef?: string; ilmek?: number; sira?: number; bitti?: boolean;
  } = $props();

  const toplam = $derived(hedefSayisi(hedef) ?? Number(hedef?.match(/^(\d+) (?:yarım|uzun) çubuk/)?.[1] ?? 0));
  // Adım tamamlandıysa eksik kalmış sayım gösterilmez ("tamam" ile çelişir).
  const sayi = $derived(bitti && ilmek != null && ilmek < toplam ? undefined : (ilmek ?? (bitti && toplam ? toplam : undefined)));
  const birim = $derived(toplam && hedef?.startsWith(String(toplam)) ? hedef.slice(String(toplam).length).trim() : t("ilmek"));
  const ayrinti = $derived(hedef && (!toplam || !hedef.startsWith(String(toplam))) ? hedef : "");
  const kisa = $derived(birim.length <= 10 && String(sayi ?? 0).length <= 2 && toplam < 100);
</script>

<div class={["sayac", { bitti, kisa }]}>
  {#if sayi != null}
    <div class="deger">
      <b>{sayi}</b>
      {#if toplam}
        <span>/</span>
        {#if bitti}<b>{toplam}</b>{:else}<span>{toplam}</span>{/if}
      {/if}
      <span>{birim}</span>
    </div>
    {#if toplam}
      <div class="zincir" aria-hidden="true">
        {#each { length: 15 } as _, i}
          <i class={{ dolu: sayi / toplam >= (i + 1) / 15 }}></i>
        {/each}
      </div>
    {/if}
  {:else if toplam && !bitti}
    <span>{t("Hedef {hedef}", { hedef: hedef ?? "" })}</span>
  {/if}
  {#if ayrinti && (sayi != null || !toplam)}<small>{ayrinti}</small>{/if}
  {#if sira != null}<small>{t("SIRA {sira}", { sira })}</small>{/if}
</div>

<style>
  .sayac {
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: 16px;
    font-weight: 700;
    text-align: right;
    line-height: 1.2;
    letter-spacing: -.03em;
  }

  .deger {
    display: flex;
    align-items: baseline;
    justify-content: flex-end;
    flex-wrap: wrap;
    column-gap: .24em;
  }

  .kisa { font-size: clamp(16px, 5.12vw, 20px); }
  b {
    font: 600 1.9em/1 var(--baslik);
    letter-spacing: -.042em;
    margin-right: .04em;
  }
  .kisa b { font-size: 2.75em; }
  .bitti { color: var(--marka); text-align: left; }
  .bitti .deger { justify-content: flex-start; }
  .bitti .deger span:first-of-type { font: 600 1.9em/1 var(--baslik); opacity: .8; }
  .bitti .deger span:last-child { color: var(--murekkep); }
  .bitti.kisa { font-size: clamp(18px, 6vw, 24px); }
  .bitti.kisa b { font-size: 3.08em; }
  small { display: block; margin-top: 4px; font-size: .87em; }
  .zincir { display: flex; gap: 1.5%; padding: 4px 2% 2px; width: 100%; min-width: 150px; }
  .zincir i {
    flex: 1;
    aspect-ratio: 1.36;
    border: 1px solid var(--marka);
    border-radius: 90% 0;
    transform: rotate(21deg);
  }
  .dolu { background: var(--marka); }
  @media (prefers-reduced-motion: no-preference) {
    .bitti .deger { animation: minik-sicrayis .42s ease-in-out; }
  }
</style>
