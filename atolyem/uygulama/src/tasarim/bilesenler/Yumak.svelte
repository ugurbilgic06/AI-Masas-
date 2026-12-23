<script lang="ts">
  // Referanstaki yumak, ip yolunun başlangıcını örter.
</script>

<svg class="yumak" viewBox="0 0 96 96" aria-hidden="true">
  <defs>
    <radialGradient id="wool" cx=".31" cy=".23" r=".8">
      <stop stop-color="var(--yun-acik)" />
      <stop offset=".39" stop-color="var(--yun)" />
      <stop offset=".76" stop-color="var(--ip-son)" />
      <stop offset="1" stop-color="var(--yun-koyu)" />
    </radialGradient>
    <clipPath id="round">
      <circle cx="48" cy="48" r="42" />
    </clipPath>
    <linearGradient id="fiber" x1="0" y1="0" x2=".7" y2="1">
      <stop stop-color="var(--yun-acik)" />
      <stop offset="1" stop-color="var(--yun)" />
    </linearGradient>
    <path id="roll" d="M-7 38Q44 24 88 88M-8 44Q40 30 83 93M-8 50Q35 36 77 97M-8 56Q30 42 69 100M-8 62Q25 48 62 102M-8 68Q21 54 53 103M4 29Q51 19 95 80M9 23Q56 15 98 73" />
    <path id="wrap" d="M13 19Q58 38 65 87M19 12Q65 37 71 85M25 8Q73 35 77 80M32 4Q81 35 83 73M40 2Q88 33 89 66M49 1Q96 35 95 59" />
    <path id="cross" d="M-1 76Q16 29 77 13M3 83Q21 34 84 18M8 89Q27 38 90 23M14 94Q32 43 94 29M21 98Q41 46 98 35" />
  </defs>
  <circle cx="48" cy="48" r="42" fill="url(#wool)" />
  <g clip-path="url(#round)" fill="none" stroke-linecap="round">
    <use href="#roll" stroke="var(--yun-koyu)" stroke-width="5.4" />
    <use href="#roll" stroke="url(#fiber)" stroke-width="3.4" />
    <use href="#roll" stroke="var(--yun-parlak)" stroke-width=".9" opacity=".55" transform="translate(0 -1)" />
    <use href="#wrap" stroke="var(--yun-koyu)" stroke-width="6" />
    <use href="#wrap" stroke="url(#fiber)" stroke-width="4.2" />
    <use href="#wrap" stroke="var(--yun-parlak)" stroke-width="1.1" opacity=".65" transform="translate(1 -1)" />
    <use href="#cross" stroke="var(--yun-koyu)" stroke-width="6.4" />
    <use href="#cross" stroke="url(#fiber)" stroke-width="4.6" />
    <use href="#cross" stroke="var(--yun-parlak)" stroke-width="1.1" opacity=".69" transform="translate(-.5 -1.2)" />
    <circle cx="48" cy="48" r="41" stroke="var(--yun-acik)" stroke-width="1.5" opacity=".4" />
  </g>
</svg>

<style>
  .yumak {
    width: 100%;
    filter: drop-shadow(3px 6px 5px var(--ip-golge));
  }
</style>
