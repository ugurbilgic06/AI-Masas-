<script lang="ts">
  // Tellere basan el (avuç içi sana dönük): sağ elini kullananda sol el, başparmak solda; solakta aynalanır.
  // Parmak numaraları nota ve akor şekillerindeki gibi: 1 işaret, 2 orta, 3 yüzük, 4 serçe. Kullanılan parmaklar yanar.
  // Sap resmi gibi açık renkli bir resimdir (koyu görünümde de).
  import { t } from "../../dil/dil";

  let { yanan = [], ayna = false }: { yanan?: number[]; ayna?: boolean } = $props();

  const PARMAK = [
    { no: 1, x: 27, ust: 14, boy: 44 },
    { no: 2, x: 42, ust: 6, boy: 50 },
    { no: 3, x: 57, ust: 11, boy: 46 },
    { no: 4, x: 72, ust: 24, boy: 36 },
  ];
</script>

<svg class="el" viewBox="-17 3 102 112" role="img" aria-label={t("Parmaklar: 1 işaret, 2 orta, 3 yüzük, 4 serçe")}>
  <g transform={ayna ? "translate(68 0) scale(-1 1)" : undefined}>
    <rect class="bilek" x="38" y="88" width="34" height="30" rx="8" />
    <rect class="parmak" x="8" y="50" width="13" height="38" rx="6.5" transform="rotate(-38 14 84)" />
    {#each PARMAK as p (p.no)}
      <rect class={["parmak", { yan: yanan.includes(p.no) }]} x={p.x - 6.5} y={p.ust} width="13" height={p.boy + 14} rx="6.5" />
    {/each}
    <rect class="avuc" x="19" y="54" width="60" height="44" rx="16" />
    <!-- Parmakla avucun birleştiği yerdeki çizgiyi örter. -->
    {#each PARMAK as p (p.no)}<rect class={["ek", { yan: yanan.includes(p.no) }]} x={p.x - 5} y="52" width="10" height="10" />{/each}
  </g>
  {#each PARMAK as p (p.no)}<text x={ayna ? 68 - p.x : p.x} y={p.ust + 13}>{p.no}</text>{/each}
</svg>

<style>
  .el {
    display: block;
    width: 100%;
    max-width: 104px;
    height: auto;
  }

  .parmak,
  .avuc {
    fill: #ffffff;
    stroke: #301c13;
    stroke-width: 2.4;
  }

  .bilek {
    fill: #97b7ab;
    stroke: #301c13;
    stroke-width: 2.4;
  }

  .ek {
    fill: #ffffff;
  }

  .parmak.yan,
  .ek.yan {
    fill: url(#pearl);
  }

  text {
    font: 700 14px/1 var(--govde, system-ui);
    text-anchor: middle;
    fill: #301c13;
  }
</style>
