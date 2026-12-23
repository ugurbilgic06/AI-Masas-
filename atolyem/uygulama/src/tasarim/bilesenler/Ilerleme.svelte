<script lang="ts">
  import { t } from "../../cekirdek/dil";
  let { toplam, tamam, simdi = -1 }: { toplam: number; tamam: number[]; simdi?: number } = $props();
</script>

<svg viewBox="0 0 {Math.max(1, toplam) * 10.7 + 2} 16" width={Math.max(1, toplam) * 10.7 + 2} height="16"
  role="img" aria-label={t("{toplam} adımın {tamam} tanesi bitti", { toplam, tamam: tamam.length })}>
  {#each { length: toplam } as _, i}
    <path class={{ bitti: tamam.includes(i), simdi: i === simdi }} transform="translate({i * 10.7} 0)" d="M1 10Q4 3 11 6Q8 13 1 10Z" />
  {/each}
</svg>

<style>
  svg {
    max-width: 100%;
    min-width: 0;
    fill: none;
    stroke: var(--ilmek);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .simdi, .bitti { stroke: var(--vurgu-yazi); }
  .bitti { fill: var(--vurgu-yazi); }
</style>
