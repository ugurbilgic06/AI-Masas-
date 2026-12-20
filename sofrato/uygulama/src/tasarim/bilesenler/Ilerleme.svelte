<script lang="ts">
  import { t } from "../../dil/dil";
  // Adım çubuğu: biten adımlar siyah, sıradaki adım tarifin renginde.
  let { toplam, tamam, simdi = -1 }: { toplam: number; tamam: number[]; simdi?: number } = $props();
</script>

<div class="cubuk" style:grid-template-columns="repeat({Math.max(1, toplam)}, 1fr)" role="img" aria-label={t("{0} adımın {1} tanesi bitti", toplam, tamam.length)}>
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
