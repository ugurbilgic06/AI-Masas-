<script lang="ts">
  // Piyano klavyesi: verilen notalar vurgulanır (ad yazılır). Aralık notalara göre, en az iki oktav.
  import { notaAdi, type Adlandirma } from "../../muzik/nota";

  let { notalar = [], ad, etkin = null, aralik }: { notalar?: number[]; ad: Adlandirma; etkin?: number | null; aralik?: [number, number] } = $props();

  const SIYAH = new Set([1, 3, 6, 8, 10]);
  const sinirlar = $derived.by((): [number, number] => {
    if (aralik) return aralik;
    const tum = [...notalar, ...(etkin != null ? [etkin] : [])];
    if (!tum.length) return [48, 71];
    const alt = Math.floor(Math.min(...tum) / 12) * 12;
    const ust = Math.max(alt + 23, Math.ceil((Math.max(...tum) + 1) / 12) * 12 - 1);
    return [alt, Math.min(ust, alt + 35)];
  });
  const beyazlar = $derived.by(() => {
    const b: number[] = [];
    for (let m = sinirlar[0]; m <= sinirlar[1]; m++) if (!SIYAH.has(m % 12)) b.push(m);
    return b;
  });
  const siyahlar = $derived.by(() => {
    const s: { m: number; x: number }[] = [];
    beyazlar.forEach((m, i) => {
      if (m + 1 <= sinirlar[1] && SIYAH.has((m + 1) % 12)) s.push({ m: m + 1, x: i + 1 });
    });
    return s;
  });
  const secili = $derived(new Set(notalar));
  const G = 100;
</script>

<svg class="klavye" viewBox="0 0 {beyazlar.length * G} 420" role="img" aria-label={notalar.map((m) => notaAdi(m, ad)).join(", ")}>
  {#each beyazlar as m, i (m)}
    <rect x={i * G + 2} y="2" width={G - 4} height="414" rx="10" class={["beyaz", { sec: secili.has(m), etkin: etkin === m }]} />
    {#if secili.has(m) || etkin === m}
      <text x={i * G + G / 2} y="388" class={["ad", { duyulan: etkin === m }]}>{notaAdi(m, ad, false)}</text>
    {:else if m % 12 === 0}
      <text x={i * G + G / 2} y="388" class="ad soluk">{notaAdi(m, ad)}</text>
    {/if}
  {/each}
  {#each siyahlar as s (s.m)}
    <rect x={s.x * G - 31} y="2" width="62" height="250" rx="8" class={["siyah", { sec: secili.has(s.m), etkin: etkin === s.m }]} />
    {#if secili.has(s.m) || etkin === s.m}
      <text x={s.x * G} y="226" class="ad ters">{notaAdi(s.m, ad, false)}</text>
    {/if}
  {/each}
</svg>

<style>
  .klavye {
    width: 100%;
    height: auto;
  }

  .beyaz {
    fill: var(--beyaz);
    stroke: var(--kontrol-cizgi);
    stroke-width: 3;
  }

  .siyah {
    fill: var(--murekkep);
  }

  .beyaz.sec,
  .siyah.sec {
    fill: var(--vurgu);
  }

  .beyaz.sec {
    fill: var(--vurgu-zemin);
    stroke: var(--vurgu-yazi);
    stroke-width: 6;
  }

  /* Telefonun duyduğu tuş sarı; aranan tuşla aynıysa limon (bulundu). Koyu görünümde de aynı renkler, yazı çam. */
  .beyaz.etkin,
  .siyah.etkin {
    fill: var(--sari);
    stroke: #102e28;
    stroke-width: 6;
  }

  .beyaz.sec.etkin,
  .siyah.sec.etkin {
    fill: var(--vurgu);
  }

  .ad.duyulan {
    fill: #102e28;
  }

  .ad {
    fill: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 44px;
    font-weight: 700;
    text-anchor: middle;
  }

  .ad.soluk {
    fill: var(--soluk);
    font-size: 34px;
    font-weight: 600;
  }

  .ad.ters {
    fill: var(--vurgu-ustu);
    font-size: 36px;
  }
</style>
