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
    gap: 3px;
  }
  i {
    height: 6px;
    border-radius: 1px;
    background: var(--cizgi);
  }
  i.bitti {
    background: var(--murekkep);
  }
  i.simdi {
    background: var(--vurgu);
  }
</style>
