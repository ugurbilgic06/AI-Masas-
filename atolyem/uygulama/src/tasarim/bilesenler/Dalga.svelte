<script lang="ts">
  // Hocanın durumu: konuşurken dalga akar, bakarken noktalar, dinlerken düz çizgi.
  import type { Alt } from "../../ders/motor.svelte";
  let { hal }: { hal: Alt | "bekliyor" | "baglaniyor" } = $props();

  const dalga = (() => {
    let d = "";
    for (let x = -14; x <= 72; x += 1) d += `${d ? "L" : "M"}${x} ${(7 - 5 * Math.sin((2 * Math.PI * x) / 14)).toFixed(2)}`;
    return d;
  })();
</script>

<svg width="58" height="14" viewBox="0 0 58 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if hal === "konusuyor"}
    <path class="akan" d={dalga} />
  {:else if hal === "bakiyor" || hal === "baglaniyor"}
    <path class="nokta" d="M2 7h70" stroke-dasharray="0.1 6.9" stroke-width="3" />
  {:else}
    <path d="M2 7h54" opacity={hal === "bekliyor" ? 0.35 : 1} />
  {/if}
</svg>

<style>
  svg {
    flex: none;
    overflow: hidden;
    color: var(--vurgu);
  }

  .akan {
    animation: ak 0.9s linear infinite;
  }

  .nokta {
    animation: belir 180ms var(--egri) both;
  }

  @keyframes ak {
    to {
      transform: translateX(-14px);
    }
  }

  @keyframes belir {
    from {
      opacity: 0.4;
      transform: translateX(-5px);
    }

    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
</style>
