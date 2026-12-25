<script lang="ts">
  // Dakika bileti: koçanında kalan canlı dakika, gövdesinde planın adı, kısa notu ve düğmeleri.
  import type { Snippet } from "svelte";
  import { t } from "../../dil/dil";

  let { dk, ad, not = "", children }: { dk: number; ad: string; not?: string; children?: Snippet } = $props();
</script>

<div class="bilet">
  <p class="kocan"><b>{dk}</b><span>{t("min")}</span></p>
  <div class="govde">
    <b class="plan-adi">{ad}</b>
    {#if not}<small>{not}</small>{/if}
    {#if children}<div class="eylem">{@render children()}</div>{/if}
  </div>
</div>

<style>
.bilet {
  display: flex;
  align-items: stretch;
}

.kocan,
.govde {
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

/* Koçan, delikli yerinden hafifçe ayrılmış. */
.kocan {
  position: relative;
  z-index: 1;
  display: grid;
  flex: 0 0 5.75rem;
  align-content: center;
  justify-items: center;
  padding: 0.875rem 0.5rem;
  border-inline-end: 3px dotted var(--sinir);
  border-start-end-radius: 0;
  border-end-end-radius: 0;
  rotate: -1.4deg;
}

:global([dir="rtl"]) .kocan {
  rotate: 1.4deg;
}

.kocan b {
  font-family: var(--baslik);
  font-size: 3rem;
  font-weight: 720;
  font-stretch: 84%;
  line-height: 0.95;
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
}

.kocan span {
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
}

.govde {
  flex: 1 1 auto;
  min-width: 0;
  padding: 1rem 1rem 1.125rem 1.25rem;
  border-start-start-radius: 0;
  border-end-start-radius: 0;
  overflow-wrap: anywhere;
}

:global([dir="rtl"]) .govde {
  padding: 1rem 1.25rem 1.125rem 1rem;
}

.plan-adi {
  display: block;
  font-size: 1.1875rem;
  font-weight: 690;
  line-height: 1.25;
}

small {
  display: block;
  margin-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.4;
}

.eylem {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  margin-top: 0.875rem;
}
</style>
