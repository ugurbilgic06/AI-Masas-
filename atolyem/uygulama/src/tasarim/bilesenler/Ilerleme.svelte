<script lang="ts">
  // Adım çubuğu: biten adımlar siyah, sıradaki adım projenin renginde.
  let { toplam, tamam, simdi = -1 }: { toplam: number; tamam: number[]; simdi?: number } = $props();
</script>

<div class="cubuk" style:grid-template-columns="repeat({Math.max(1, toplam)}, 1fr)" role="img" aria-label="{toplam} adımın {tamam.length} tanesi bitti">
  {#each { length: toplam } as _, i}
    <i class={{ bitti: tamam.includes(i), simdi: i === simdi && !tamam.includes(i) }}></i>
  {/each}
</div>

<style>
  .cubuk {
    display: grid;
    align-items: center;
    gap: 3px;
    width: 100%;
    min-width: 0;
    min-height: 12px;
    overflow: hidden;
  }

  i {
    display: block;
    min-width: 0;
    height: 7px;
    border-radius: 1px;
    background: var(--cizgi);
  }

  i.bitti {
    background: var(--murekkep);
  }

  i.simdi {
    height: 12px;
    background: var(--vurgu);
  }

  @media (max-width: 359px) {
    .cubuk {
      gap: 2px;
    }
  }
</style>
