<script lang="ts">
  // Dokunulanın yazısı: çarkın, taşların ya da iki kişi arasındaki ipin altındaki tek kâğıt. Seçim değişince yazı
  // yerinde değişir. onceki ve sonraki verilirse köşesinden sırayla gezilir (düğmenin adı gidilecek yerin adıdır).
  import type { Snippet } from "svelte";
  import { hareketAz } from "../hareket";
  import Simge from "./Simge.svelte";

  type Komsu = { ad: string; git: () => void };
  let {
    anahtar,
    ust = "",
    baslik,
    isaret = "",
    metin = "",
    alt = [],
    onceki,
    sonraki,
    children,
  }: { anahtar: string; ust?: string; baslik: string; isaret?: string; metin?: string; alt?: string[]; onceki?: Komsu; sonraki?: Komsu; children?: Snippet } = $props();

  // Küçük ekranda kâğıt alt menünün altında kalabilir: seçim değişince okunacak kadarı görünene dek kayar.
  let kagit = $state<HTMLElement>();
  let sonAnahtar: string | null = null;
  $effect(() => {
    const ilk = sonAnahtar === null;
    sonAnahtar = anahtar;
    const ekran = kagit?.closest(".ekran");
    if (ilk || !kagit || !ekran) return;
    const alt = ekran.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(ekran).scrollPaddingBottom) || 0);
    const k = kagit.getBoundingClientRect();
    const eksik = k.top + Math.min(k.height, 190) - alt;
    if (eksik > 0) ekran.scrollBy({ top: eksik, behavior: hareketAz() ? "auto" : "smooth" });
  });
</script>

<article bind:this={kagit} class={["yuzey", "secilen", { gezilir: !!sonraki }]}>
  <div aria-live="polite">
    {#key anahtar}
      <div class="yazi">
        {#if ust}<p class="ust-yazi">{ust}</p>{/if}
        <h2>{baslik}{#if isaret}&nbsp;<span class="isaret" aria-hidden="true">{isaret}</span>{/if}</h2>
        {#if metin}<p class="metin">{metin}</p>{/if}
        {#if alt.length}<p class="ust-yazi ayrik alt">{#each alt as a (a)}<span>{a}</span>{/each}</p>{/if}
        {@render children?.()}
      </div>
    {/key}
  </div>
  {#if onceki && sonraki}
    <div class="oklar">
      <button type="button" aria-label={onceki.ad} onclick={onceki.git}><Simge ad="geri" boyut={18} /></button>
      <button type="button" aria-label={sonraki.ad} onclick={sonraki.git}><Simge ad="ileri" boyut={18} /></button>
    </div>
  {/if}
</article>

<style>
.secilen {
  position: relative;
  padding: 1.125rem 1.125rem 1.25rem;
}

.gezilir {
  min-height: 11rem;
  padding-bottom: 1rem;
}

.yazi {
  display: grid;
  gap: 0.375rem;
  animation: yazi-gelir 240ms var(--egri);
}

.gezilir h2,
.gezilir .yazi > .ust-yazi:first-child {
  padding-inline-end: 6.25rem;
}

h2 {
  font-family: var(--baslik);
  font-size: 1.5rem;
  font-weight: 670;
  font-stretch: 91%;
  line-height: 1.15;
  letter-spacing: -0.018em;
  text-wrap: balance;
}

h2 .isaret {
  font-size: 0.85em;
}

.metin {
  font-size: 1.0625rem;
  line-height: 1.45;
  text-wrap: pretty;
}

.alt {
  margin-top: 0.25rem;
}

.oklar {
  position: absolute;
  top: 0.875rem;
  inset-inline-end: 0.875rem;
  display: flex;
  gap: 0.375rem;
}

.oklar button {
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
}

.oklar button:not(:disabled):active {
  transform: translateY(2px);
  box-shadow: var(--basili-golge);
  opacity: 1;
}

@keyframes yazi-gelir {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
</style>
