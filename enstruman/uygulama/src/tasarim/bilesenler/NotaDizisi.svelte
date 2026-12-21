<script lang="ts">
  // Nota alıştırmasının dizisi: her nota bir kutu (genişliği süresiyle orantılı). Çalarken o anki nota vurgulanır,
  // sonuçta her nota renklenir: doğru, oktav farkı, yanlış, duyulmadı.
  import { t } from "../../dil/dil";
  import type { NotaIsareti } from "../../muzik/degerlendir";
  import { notaAdi, type Adlandirma } from "../../muzik/nota";
  import type { Beklenen } from "../../muzik/olaylar";

  let { notalar, ad, vurus = -1, isaretler }: { notalar: Beklenen[]; ad: Adlandirma; vurus?: number; isaretler?: NotaIsareti[] } = $props();

  const ACIKLAMA: Record<NotaIsareti, string> = { dogru: t("doğru"), oktav: t("doğru, başka oktav"), yanlis: t("yanlış"), eksik: t("duyulmadı") };
</script>

<ol class="dizi" aria-label={t("Çalınacak notalar")}>
  {#each notalar as n, i (i)}
    {const isaret = $derived(isaretler?.[i])}
    {const etkin = $derived(vurus >= n.t && vurus < n.t + n.sure)}
    <li class={["nota", isaret, { etkin }]} style:--sure={Math.max(0.5, n.sure)} aria-label={n.midi == null ? t("Es") : `${notaAdi(n.midi, ad)}${isaret ? `, ${ACIKLAMA[isaret]}` : ""}`}>
      {n.midi == null ? "·" : notaAdi(n.midi, ad)}
    </li>
  {/each}
</ol>

<style>
  .dizi {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .nota {
    display: grid;
    /* Genişlik süreyle orantılı ama esnemez: satır sonundaki notalar boşluğu doldurmak için uzamasın. */
    flex: 0 0 auto;
    width: calc(var(--sure) * 52px + (var(--sure) - 1) * 6px);
    place-items: center;
    min-width: 46px;
    min-height: 46px;
    padding: 6px 8px;
    border: 1px solid var(--cizgi);
    border-radius: 12px;
    background: var(--beyaz);
    font-size: 15px;
    font-weight: 640;
    font-variant-numeric: tabular-nums;
    transition:
      background-color 90ms linear,
      transform 90ms linear;
  }

  .nota.etkin {
    border-color: var(--vurgu-ustu);
    background: var(--vurgu);
    color: var(--vurgu-ustu);
    transform: translateY(-2px);
  }

  .nota.dogru {
    border-color: color-mix(in srgb, var(--basari) 40%, transparent);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .nota.oktav {
    border-color: color-mix(in srgb, var(--basari) 40%, transparent);
    background: var(--basari-zemin);
    color: var(--basari);
    border-style: dashed;
  }

  .nota.yanlis {
    border-color: color-mix(in srgb, var(--tehlike) 45%, transparent);
    background: var(--tehlike-zemin);
    color: var(--tehlike);
  }

  .nota.eksik {
    border-style: dashed;
    color: var(--soluk);
    text-decoration: line-through;
  }
</style>
