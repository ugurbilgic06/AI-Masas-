<script lang="ts">
  import { t } from "../../dil/dil";
  import { elKapali, hazirlikAc, profilVar } from "../../cekirdek/uygulama.svelte";
  import { gorusmeBicimi, TURLER, turBul, type TurBilgisi } from "../../okuma/turler";
  import { turResmi } from "../okuma/gorseller";
  import Simge from "./Simge.svelte";

  let { kisa = false }: { kisa?: boolean } = $props();
  const kisayollar = ["harita", "sayi", "tarot", "kahve"].map(turBul);
  const tumu = $derived(TURLER.filter((tur) => tur.id !== "el" || !elKapali())
    .sort((a, b) => (Number(a.kamera) - Number(b.kamera)) * (profilVar() ? 1 : -1)));
</script>

{#snippet sure(tur: TurBilgisi)}
  <span class="sure">
    <Simge ad={tur.kamera ? "kamera" : "mik"} boyut={15} />
    {kisa ? t("{0} min", tur.dk) : t("about {0} min", tur.dk)}
    <span class="okuma-okuyucu">{gorusmeBicimi(tur.kamera)}</span>
  </span>
{/snippet}

<div class={["turler", { kisa }]}>
  {#each kisa ? kisayollar : tumu as tur (tur.id)}
    <button class={["tur", { haritam: kisa && tur.id === "harita" }]} data-tur={tur.id} onclick={() => hazirlikAc(tur.id)}>
      {#if kisa}
        <b>{tur.ad()}{#if tur.id === "harita"} <Simge ad="ileri" boyut={18} />{/if}</b>
        {@render sure(tur)}
        {#if tur.id === "harita"}<img src={turResmi(tur.id)} alt="" />{/if}
      {:else}
        <img src={turResmi(tur.id)} alt="" />
        <span class="ad"><b>{tur.ad()}</b>{@render sure(tur)}</span>
        <Simge ad="sag" boyut={18} />
      {/if}
    </button>
  {/each}
</div>

<style>
.turler {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  line-height: 1.25;
  border-top: 1px solid var(--cizgi);
}
button {
  display: flex;
  align-items: center;
  gap: 0.8125rem;
  padding-block: 0.5rem;
  border-bottom: 1px solid var(--cizgi);
  text-align: start;
}
img {
  width: 3.75rem;
  height: 3.125rem;
  object-fit: contain;
}
.ad {
  flex: 1;
  min-width: 0;
}
b {
  font-size: 1.0625rem;
  font-weight: 680;
  letter-spacing: -0.01em;
}
button > :global(svg), b :global(svg) {
  color: var(--vurgu-yazi);
}
.sure {
  display: flex;
  gap: 0.25rem;
  align-items: center;
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 0.84375rem;
  font-weight: 540;
}
.kisa {
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.84fr) minmax(0, 1.15fr);
}
.kisa button {
  flex-direction: column;
  gap: 0.1875rem;
  justify-content: center;
  min-height: clamp(52px, calc(0.1 * var(--ekran) - 20px), 70px);
  padding: 0.375rem 0.25rem;
  text-align: center;
}
.kisa button:nth-child(n+3) {
  border-inline-start: 1px solid var(--cizgi);
}
.kisa b {
  font-size: clamp(0.875rem, 3.98vw, 1.0625rem);
  line-height: 1.18;
  text-wrap: balance;
}
.kisa .sure {
  margin: 0;
  font-size: 0.8125rem;
}
.kisa .haritam {
  position: relative;
  isolation: isolate;
  grid-column: 1 / -1;
  align-items: flex-start;
  min-height: clamp(54px, calc(0.12 * var(--ekran) - 33px), 78px);
  overflow: hidden;
  padding-inline: 0 29%;
  text-align: start;
}
.haritam b {
  font-size: clamp(1rem, 4.4vw, 1.125rem);
}
.haritam b :global(svg) {
  display: inline-block;
  vertical-align: middle;
}
.haritam img {
  position: absolute;
  z-index: -1;
  inset-inline-end: -6%;
  top: 53%;
  width: 37%;
  height: auto;
  transform: translateY(-50%) rotate(-14deg);
}
:global(:root[data-gorunum="acik"]) .haritam img {
  mix-blend-mode: multiply;
}
@media (max-width: 345px) {
  .kisa { grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.8fr) minmax(0, 1fr); }
}
</style>
