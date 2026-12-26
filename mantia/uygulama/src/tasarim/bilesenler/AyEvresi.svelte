<script lang="ts">
  // Ay evresi çizimi: aydınlık kısım altın, karanlık kısım gece. aci: 0 yeni ay, 180 dolunay (büyürken sağ yarı aydınlık).
  let { aci, aydinlik, boyut = 56, doku }: { aci: number; aydinlik: number; boyut?: number; doku?: string } = $props();

  const maske = $props.id();
  const r = 10;
  const yol = $derived.by(() => {
    const k = Math.max(0, Math.min(1, aydinlik));
    if (k < 0.01) return "";
    const buyuyor = ((aci % 360) + 360) % 360 < 180;
    const rx = Math.abs(1 - 2 * k) * r;
    const kenar = buyuyor ? 1 : 0;
    const sinir = buyuyor ? (k < 0.5 ? 0 : 1) : k < 0.5 ? 1 : 0;
    return `M12 ${12 - r} A${r} ${r} 0 0 ${kenar} 12 ${12 + r} A${rx.toFixed(3)} ${r} 0 0 ${sinir} 12 ${12 - r}Z`;
  });
</script>

<svg width={boyut} height={boyut} viewBox={doku ? "2 2 20 20" : "0 0 24 24"} aria-hidden="true">
  <circle cx="12" cy="12" r={r} class="karanlik" />
  {#if doku}
    <clipPath id={maske}>
      {#if aydinlik >= 0.99}<circle cx="12" cy="12" {r} />{:else if yol}<path d={yol} />{/if}
    </clipPath>
    <image href={doku} x="2" y="2" width="20" height="20" clip-path={`url(#${maske})`} />
  {:else if aydinlik >= 0.99}
    <circle cx="12" cy="12" r={r} class="aydinlik" />
  {:else if yol}
    <path d={yol} class="aydinlik" />
  {/if}
  {#if !doku || aydinlik < 0.1}<circle cx="12" cy="12" r={r} class="kenar" />{/if}
</svg>

<style>
svg {
  flex: none;
  overflow: visible;
}

.karanlik {
  fill: var(--ay-karanlik);
}

.aydinlik {
  fill: var(--ay);
}

.kenar {
  fill: none;
  stroke: var(--gok-altin-cizgi);
  stroke-width: 0.46;
}
</style>
