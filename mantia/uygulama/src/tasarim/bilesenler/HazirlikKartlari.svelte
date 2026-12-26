<script lang="ts">
  import { geri, panelAc, ui } from "../../cekirdek/uygulama.svelte";
  import { t } from "../../dil/dil";
  import { kartAdi } from "../../okuma/tarot";
  import type { acilimKartlari } from "../okuma/gorseller";
  import Simge from "./Simge.svelte";
  import Yaprak from "./Yaprak.svelte";

  let { kartlar }: { kartlar: ReturnType<typeof acilimKartlari> } = $props();
  let secili = $state(0);
  const secim = $derived(kartlar[secili]);
</script>

{#snippet etiket(kart: typeof secim)}
  <small>{kart.konum ?? ""}{#if kart.ters}{kart.konum ? " " : ""}<strong>({t("Reversed")})</strong>{/if}</small>
{/snippet}

<div class={["acilim", { tek: kartlar.length === 1, iki: kartlar.length === 2 }]}>
  {#each kartlar as kart, i}
    <button aria-haspopup="dialog" onclick={() => { secili = i; panelAc("kart"); }}>
      <img class={["okuma-karti", { ters: kart.ters }]} src={kart.resim} alt="" />
      <b><span>{kartAdi(kart.kart)}</span><Simge ad="sag" boyut={14} /></b>
      {@render etiket(kart)}
    </button>
  {/each}
</div>

{#if ui.panel === "kart" && secim}
  <Yaprak baslik={kartAdi(secim.kart)} kapat={geri}>
    <div class="ayrinti">
      <img class={["okuma-karti", { ters: secim.ters }]} src={secim.resim} alt="" />
      {@render etiket(secim)}
    </div>
  </Yaprak>
{/if}

<style>
.acilim {
  --kart: clamp(88px, min(calc(0.34 * var(--ekran) - 129px), 42.5vw), 182px);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem clamp(6px, 2vw, 12px);
  padding-block: clamp(8px, calc(0.05 * var(--ekran) - 29px), 16px) clamp(12px, calc(0.05 * var(--ekran) - 23px), 22px);
}
.tek { grid-template-columns: minmax(0, 1fr); }
.iki { grid-template-columns: repeat(2, minmax(0, 1fr)); }
button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1875rem;
  line-height: 1.25;
  text-align: center;
}
.okuma-karti {
  width: min(100%, calc(var(--kart) * 0.61));
  height: auto;
  margin-bottom: 0.3125rem;
}
.ters { transform: rotate(180deg); }
b {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  gap: 0.125rem;
  width: 100%;
  font-size: clamp(0.84375rem, 3.6vw, 1rem);
  letter-spacing: -0.012em;
  text-wrap: balance;
}
b span { min-width: 0; }
b :global(svg) { color: var(--gok-ikincil); }
small {
  min-width: 0;
  color: var(--gok-altin);
  font-size: 0.84375rem;
  text-wrap: balance;
}
.ayrinti {
  --kart: min(calc(0.5 * var(--ekran)), 360px);
  display: grid;
  justify-items: center;
  gap: 0.625rem;
}
.ayrinti small { color: var(--vurgu-yazi); font-size: 1rem; }
@media (max-width: 365px) {
  .acilim { --kart: clamp(84px, calc(0.15 * var(--ekran)), 122px); }
  b { font-size: 0.8125rem; gap: 0; }
  small { font-size: 0.8125rem; }
}
@media (max-width: 340px) {
  .acilim:not(.tek) {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0.75rem;
  }
  .acilim:not(.tek) button {
    display: grid;
    grid-template-columns: 46px minmax(0, 1fr);
    grid-template-rows: 1fr 1fr;
    gap: 0.25rem 1rem;
    text-align: start;
  }
  .acilim:not(.tek) img { grid-row: 1 / 3; width: 100%; margin-bottom: 0; }
  .acilim:not(.tek) b { justify-content: space-between; font-size: 0.9375rem; align-self: end; }
  .acilim:not(.tek) small { align-self: start; font-size: 0.875rem; }
}
</style>
