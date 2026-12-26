<script lang="ts">
  import { t } from "../../dil/dil";
  let { toplam, tamam, simdi = -1 }: { toplam: number; tamam: number[]; simdi?: number } = $props();
</script>

<div
  class={["cubuk", { adimli: simdi >= 0 }]}
  style:--adet={Math.max(1, toplam)}
  role="img"
  aria-label={t("{0} adımın {1} tanesi bitti", toplam, tamam.length)}
>
  {#each { length: toplam } as _, i}
    <i class={{ bitti: tamam.includes(i), simdi: i === simdi && !tamam.includes(i) }}></i>
  {/each}
</div>

<style>
  .cubuk {
    display: grid;
    grid-template-columns: repeat(var(--adet), minmax(0, 1fr));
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
  .adimli { display: flex; gap: min(5px, calc(40% / var(--adet))); }
  .adimli i { flex: 1; height: 5px; background: var(--adim-bos); }
  .adimli i.bitti { background: var(--marka-yazi); }
  .adimli i.simdi { background: var(--kagit); border: 1px solid var(--marka-yazi); }
</style>
