<script lang="ts">
  // Duruş ve tutuş resmi (tasarim/durus.ts): nasıl oturulur, çalgı nereye konur, el nasıl durur. Solakta resim aynalanır,
  // el adları ve sayılar düz kalır. Vuruş rehberi ve sap resmi gibi açık renklidir (koyu görünümde de).
  import { t } from "../../dil/dil";
  import { durusAynali, durusResmi } from "../durus";

  type Props = {
    /** Dersteki `cizim` adı. */
    ad: string | undefined;
    /** Resmin ne gösterdiği (adımın başlığı). */
    etiket: string;
    solak?: boolean;
  };

  let { ad, etiket, solak = false }: Props = $props();

  const atolye = $derived(ad === "pena" || ad === "gitar-tutus");
  const W = $derived(atolye ? 332 : 360);
  const resim = $derived(durusResmi(ad));
  const ayna = $derived(solak && durusAynali(ad));
  const yx = (x: number) => (ayna ? W - x : x);
  /** Köşelerdeki el adları. Renk kolun rengidir; aynalanınca o kol öbür elin olur, adı değişir. */
  const koseler = $derived(
    resim
      ? ([[resim.solKose, 10], [resim.sagKose, W - 10]] as const).flatMap(([el, x]) => (el ? [{ renk: el, x: yx(x), ad: (el === "sag") !== ayna ? t("Sağ el") : t("Sol el") }] : []))
      : [],
  );
</script>

{#if resim}
  <svg class={["durus", { atolye }]} viewBox="0 0 {W} {atolye ? 160 : 232}" role="img" aria-label={etiket}>
    <g transform={ayna ? `translate(${W} 0) scale(-1 1)` : undefined}>{@html resim.svg}</g>
    {#if ad === "pena"}
      <text class="olcu" x={yx(237.5)} y="109">{t("2–3 mm")}</text>
    {/if}
    {#each resim.sayilar ?? [] as r (r.yazi)}<text class="sayi" x={yx(r.x)} y={r.y + 5}>{r.yazi}</text>{/each}
    {#each resim.rozetler ?? [] as r, i (i)}
      <g class="rozet" transform="translate({yx(r.x)} {r.y})"><circle r="9.5" /><text y="4.4">{r.yazi}</text></g>
    {/each}
    {#each koseler as k (k.renk)}<text class={["el-adi", k.renk]} x={k.x} y="20" text-anchor={k.x < W / 2 ? "start" : "end"}>{k.ad}</text>{/each}
  </svg>
{/if}

<style>
  .durus {
    display: block;
    width: 100%;
    max-width: 440px;
    height: auto;
    margin: 10px auto 4px;
    border: 1px solid #eadfc8;
    border-radius: 18px;
    background: #fbf4e6;
  }

  .durus.atolye {
    background: var(--beyaz);
    border-color: var(--cizgi);
    box-shadow: var(--golge-kart);
  }
  .olcu {
    text-anchor: middle;
    font-size: 16px;
    fill: #fff3ce;
    font-weight: 600;
  }
  text {
    font-family: var(--govde, system-ui);
    font-weight: 600;
    fill: #301c13;
  }

  .sayi {
    font-size: 15px;
    text-anchor: middle;
    fill: #6d5847;
  }

  .rozet circle {
    fill: #f4c26f;
    stroke: #301c13;
    stroke-width: 2;
  }

  .rozet text {
    font-size: 15px;
    text-anchor: middle;
  }

  .el-adi {
    font-size: 15px;
    paint-order: stroke;
    stroke: #fbf4e6;
    stroke-width: 4;
    stroke-linejoin: round;
  }

  .el-adi.sag {
    fill: #185548;
  }

  .el-adi.sol {
    fill: #923519;
  }

  /* Koyu görünümde resim koyu kartta durur: açık renkli hale yerine koyu kenar, açık yazı. */
  :global(:root[data-gorunum="koyu"]) .el-adi {
    stroke: #24160f;
  }

  :global(:root[data-gorunum="koyu"]) .el-adi.sag {
    fill: #a5e5c9;
  }

  :global(:root[data-gorunum="koyu"]) .el-adi.sol {
    fill: #ffbd83;
  }

  @media (prefers-reduced-motion: no-preference) {
    .durus :global(.isik) {
      animation: isik 2.4s ease-in-out infinite;
    }

    /* Ukulelede el bilekten aşağı ve yukarı gider. */
    .durus :global(.vurus-eli) {
      transform-origin: 74px 26px;
      animation: vurus 2s ease-in-out infinite;
    }

    /* Bas gitarda iki parmak sırayla çeker: parmak kıvrılınca karşıdan kısalır. */
    .durus :global(.parmak-a),
    .durus :global(.parmak-b) {
      animation: cek 2.4s ease-in-out infinite;
    }

    .durus :global(.parmak-a) {
      transform-origin: 146px 56px;
    }

    .durus :global(.parmak-b) {
      transform-origin: 116px 60px;
      animation-delay: -1.2s;
    }
  }

  @keyframes isik {
    50% {
      opacity: 0.45;
    }
  }

  @keyframes vurus {
    0%,
    100% {
      transform: rotate(-9deg);
    }
    50% {
      transform: rotate(9deg);
    }
  }

  @keyframes cek {
    0%,
    45%,
    100% {
      transform: scaleY(1);
    }
    65%,
    80% {
      transform: scaleY(0.76);
    }
  }
</style>
