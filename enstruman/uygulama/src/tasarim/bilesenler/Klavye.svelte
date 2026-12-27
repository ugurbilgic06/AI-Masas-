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
  // Tuşlar genişliğe uyar. Adlar dar ekranda ve üç oktavda da aynı puntoyu korur.
  const genislik = $derived(100 / beyazlar.length);
</script>

<svg class="klavye" role="img" aria-label={notalar.map((m) => notaAdi(m, ad)).join(", ")}>
  {#each beyazlar as m, i (m)}
    <rect x="{(i + 0.02) * genislik}%" y="1%" width="{0.96 * genislik}%" height="98%" rx="3" class={["beyaz", { sec: secili.has(m), etkin: etkin === m }]} />
    {#if secili.has(m) || etkin === m}
      <text x="{(i + 0.5) * genislik}%" y="80%" class={["ad", { duyulan: etkin === m }]}>{notaAdi(m, ad, false)}</text>
    {:else if m % 12 === 0}
      <text x="{(i + 0.5) * genislik}%" y="80%" class="ad soluk">{notaAdi(m, ad)}</text>
    {/if}
  {/each}
  {#each siyahlar as s (s.m)}
    <rect x="{(s.x - 0.35) * genislik}%" y="1%" width="{0.7 * genislik}%" height="59%" rx="2" class={["siyah", { sec: secili.has(s.m), etkin: etkin === s.m }]} />
    {#if secili.has(s.m) || etkin === s.m}
      <text x="{s.x * genislik}%" y="35%" class={["ad", "ters", { duyulan: etkin === s.m }]}>{notaAdi(s.m, ad, false)}</text>
    {/if}
  {/each}
</svg>

<style>
  .klavye {
    width: 100%;
    height: clamp(100px, 30vw, 162px);
  }

  .beyaz {
    fill: url(#ivory);
    stroke: var(--kontrol-cizgi);
    stroke-width: 0.75;
  }

  .siyah {
    fill: url(#lacquer);
  }

  .beyaz.sec,
  .siyah.sec {
    fill: var(--vurgu);
  }

  .beyaz.sec {
    fill: var(--vurgu-zemin);
    stroke: var(--vurgu-yazi);
    stroke-width: 1.5;
  }

  /* Aranan tuş ve duyulan tuş çakışınca altın rengi. */
  .beyaz.etkin,
  .siyah.etkin {
    fill: var(--sari);
    stroke: #301c13;
    stroke-width: 1.5;
  }

  .beyaz.sec.etkin,
  .siyah.sec.etkin {
    fill: url(#pearl);
  }

  .klavye .ad.duyulan {
    fill: #301c13;
  }

  .ad {
    fill: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 12px;
    dominant-baseline: central;
    transform-box: fill-box;
    transform-origin: center;
    transform: rotate(-90deg);
    font-weight: 700;
    text-anchor: middle;
  }

  .ad.soluk {
    fill: #381c08;
    font-weight: 600;
  }

  .ad.ters {
    fill: var(--vurgu-ustu);
  }
</style>
