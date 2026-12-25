<script lang="ts">
  // Defter kaydının kendi nesnesi: tarotta çıkan kartların yelpazesi, I Ching'de kurulan altıgram, kahve ve çayda fotoğrafın
  // baskısı, numerolojide kişinin taşı; ötekilerde türün nesnesi. Notun nesnesi yoktur. Süstür, türü yanında okunur.
  import { kareAl, type DefterKaydi } from "../../cekirdek/depo";
  import { kartResmi } from "../../okuma/deste";
  import type { Cizgi } from "../../okuma/iching";
  import AltigramCizimi from "./AltigramCizimi.svelte";
  import Nesne from "./Nesne.svelte";

  let { k, sayi = "?", buyuk = false }: { k: DefterKaydi; sayi?: string | number; buyuk?: boolean } = $props();

  const foto = $derived(k.foto && (k.tur === "kahve" || k.tur === "cay") ? kareAl(k.id) : null);
  const kartlar = $derived((k.kartlar ?? []).slice(0, 3).flatMap((c) => (kartResmi(c.kart) ? [{ resim: kartResmi(c.kart), ters: c.ters }] : [])));
</script>

<span class={["kayit-nesnesi", { buyuk }]} aria-hidden="true">
  {#if kartlar.length}
    <span class={["yelpaze", `n${kartlar.length}`]}>
      {#each kartlar as c, i (i)}<i><img src={c.resim} alt="" loading="lazy" decoding="async" class={{ ters: c.ters }} /></i>{/each}
    </span>
  {:else if k.cizgiler?.length === 6}
    <span class="cizim"><AltigramCizimi cizgiler={k.cizgiler as Cizgi[]} genislik={100} /></span>
  {:else if foto}
    <span class="baski"><img src={foto} alt="" loading="lazy" decoding="async" /></span>
  {:else if k.tur === "gunluk"}
    <Nesne tur="ay" kucuk={!buyuk} />
  {:else if k.tur !== "not"}
    <Nesne tur={k.tur} {sayi} kucuk={!buyuk} />
  {/if}
</span>

<style>
.kayit-nesnesi {
  display: block;
  width: 100%;
}

.yelpaze {
  position: relative;
  display: block;
  aspect-ratio: 1.12;
}

.yelpaze i {
  position: absolute;
  top: 8%;
  left: 27%;
  width: 46%;
  overflow: hidden;
  aspect-ratio: 0.61;
  border-radius: 7%;
  background: var(--tarot-zemin);
  box-shadow: var(--kart-kalin);
  transform-origin: 50% 130%;
}

.kayit-nesnesi:not(.buyuk) .yelpaze i {
  border-radius: 3px;
  box-shadow: var(--kagit-dugme);
}

.yelpaze img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.yelpaze .ters {
  rotate: 180deg;
}

.n1 i {
  rotate: -5deg;
}

.n2 i:first-child,
.n3 i:first-child {
  rotate: -15deg;
}

.n2 i:last-child,
.n3 i:last-child {
  rotate: 15deg;
}

.cizim,
.baski {
  display: block;
  margin: 4% auto;
  border-radius: 2px;
  background: var(--levha-isik);
  box-shadow: var(--kart-golge);
  rotate: -3deg;
}

/* Listede satır kendi kutusuna kırpılır: uzun gölge dikdörtgen kesilirdi. */
.kayit-nesnesi:not(.buyuk) :is(.cizim, .baski) {
  box-shadow: var(--kagit-dugme);
}

.cizim {
  width: 78%;
  padding: 13%;
  --altigram-cizgi: var(--levha-yazi);
  --altigram-zemin: var(--levha);
  --altigram-degisen: var(--levha-iz);
}

.cizim :global(svg) {
  width: 100%;
  height: auto;
}

.baski {
  width: 76%;
  padding: 5% 5% 15%;
}

.baski img {
  width: 100%;
  aspect-ratio: 0.9;
  object-fit: cover;
}
</style>
