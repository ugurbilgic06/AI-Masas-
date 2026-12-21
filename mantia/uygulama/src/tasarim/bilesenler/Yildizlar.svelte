<script lang="ts">
  // Süs gökyüzü: sabit tohumla dağılmış yıldızlar (her açılışta aynı), birkaçı yavaşça parlar.
  let { adet = 90, tohum = 7 }: { adet?: number; tohum?: number } = $props();

  function uret(n: number, s: number) {
    let x = s >>> 0 || 1;
    const r = () => ((x = (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 2 ** 32);
    return Array.from({ length: n }, (_, i) => ({ x: r() * 100, y: r() * 100, r: 0.08 + r() ** 3 * 0.34, o: 0.35 + r() * 0.65, parla: i % 9 === 0 }));
  }
  const yildizlar = $derived(uret(adet, tohum));
</script>

<svg class="gok" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  {#each yildizlar as y, i (i)}
    <circle cx={y.x} cy={y.y} r={y.r} opacity={y.o} class={{ parla: y.parla }} style:animation-delay={`${(i % 7) * 0.6}s`} />
  {/each}
</svg>

<style>
  .gok {
    position: absolute;
    inset: 0;
    width: 100%;
    max-width: none;
    height: 100%;
    pointer-events: none;
  }
  circle {
    fill: #f4ead2;
  }
  .parla {
    animation: parla 4.2s ease-in-out infinite;
  }
  @keyframes parla {
    0%,
    100% {
      opacity: 0.25;
    }
    50% {
      opacity: 1;
    }
  }
</style>
