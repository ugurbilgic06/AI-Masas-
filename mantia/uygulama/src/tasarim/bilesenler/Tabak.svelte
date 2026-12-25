<script lang="ts">
  // Üstten bakılan boş porselen tabak: kenarında mavi (ya da kırmızı) boya, ortasında verilen işaret ya da çizim.
  // İki görünümde de porselendir; ortadaki yazı levha mürekkebiyle yazılır. Süstür, anlamı yanındaki yazıda durur.
  import type { Snippet } from "svelte";

  let { boyut = "8rem", kirmizi = false, children }: { boyut?: string; kirmizi?: boolean; children: Snippet } = $props();
</script>

<span class="tabak" style:width={boyut} aria-hidden="true">
  <svg viewBox="-60 -60 120 120">
    <circle r="59" fill="var(--porselen-ust)" />
    <circle r="53" class={["boya", { kirmizi }]} stroke-width="4.5" pathLength="150" stroke-dasharray="1.2 1.8" />
    <circle r="47.5" class={["boya", { kirmizi: !kirmizi }]} stroke-width="1" />
    <circle r="41" fill="var(--porselen-alt)" />
    <circle r="39.5" fill="var(--porselen-ust)" />
  </svg>
  <span class="ic">{@render children()}</span>
</span>

<style>
.tabak {
  position: relative;
  display: block;
  flex: none;
  aspect-ratio: 1;
  color: var(--levha-yazi);
}

svg {
  width: 100%;
  height: 100%;
  overflow: visible;
  filter: var(--nesne-golge);
}

.boya {
  fill: none;
  stroke: var(--levha-cizgi);
}

.boya.kirmizi {
  stroke: var(--levha-iz);
}

.ic {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}
</style>
