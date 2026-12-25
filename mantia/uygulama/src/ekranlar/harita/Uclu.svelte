<script lang="ts" module>
  export type UcluOge = { id: string; ad: string; deger: string | null };
</script>

<script lang="ts">
  // Çizimin altındaki üç ad (Güneş, Ay, yükselen): dokununca çizimde o yer seçilir.
  import { sigdir } from "../../tasarim/sigdir";
  let { ogeler, secili, sec }: { ogeler: UcluOge[]; secili: string | null; sec: (id: string) => void } = $props();
</script>

<div class="uclu" {@attach sigdir("b", "small")}>
  {#each ogeler as o (o.id)}
    <button type="button" aria-pressed={secili === o.id} class={{ sec: secili === o.id }} onclick={() => sec(o.id)}>
      <small>{o.ad}</small>
      <b class={{ "soluk-yazi": !o.deger }}>{o.deger ?? "?"}</b>
    </button>
  {/each}
</div>

<style>
.uclu {
  display: grid;
  grid-auto-columns: minmax(0, auto);
  grid-auto-flow: column;
  align-items: end;
  justify-content: space-between;
  gap: 0.75rem;
}

button {
  position: relative;
  min-width: 44px;
  padding: 0.375rem 0 0.625rem;
  text-align: start;
}

button:not(:disabled):active {
  transform: translateY(2px);
}

small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 560;
  line-height: 1.3;
}

b {
  display: block;
  font-size: 1.375rem;
  font-weight: 670;
  font-stretch: 90%;
  line-height: 1.2;
  letter-spacing: -0.016em;
}

button::after {
  position: absolute;
  inset: auto 0 0.1875rem;
  height: 3px;
  border-radius: 2px;
  background: var(--vurgu);
  content: "";
  transform: scaleX(0);
  transform-origin: 0 50%;
  transition: transform 260ms var(--egri);
}

:global([dir="rtl"]) button::after {
  transform-origin: 100% 50%;
}

button.sec::after {
  transform: none;
}
</style>
