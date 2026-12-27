<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "../../dil/dil";
  import { IPEK } from "../resimler";
  import Dalgalar from "./Dalgalar.svelte";
  import Isaret from "./Isaret.svelte";
  import Simge from "./Simge.svelte";

  let { baslik, onclick, ayrinti = false, children }: {
    baslik: string; onclick: () => void; ayrinti?: boolean; children?: Snippet;
  } = $props();
</script>

<button type="button" class={["hoca-kart canli-kart", { "hoca-dugme": ayrinti }]} {onclick}>
  {#if IPEK}
    <img src={IPEK} alt="" />
  {:else if ayrinti}
    <Simge ad="hoca" boyut={20} />
  {:else}
    <Dalgalar /><Isaret boyut={47} />
  {/if}
  <span class="dolgu">
    <b>{baslik}</b>
    <small>{t("İpek · Yapay zekâ hocan")}</small>
    {#if children}<small class="sayi">{@render children()}</small>{/if}
  </span>
  <Simge ad="ileri" boyut={21} />
</button>

<style>
  .hoca-kart {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 78px;
    margin-top: 10px;
    padding-inline: 6px 13px;
    text-align: start;
  }
  .hoca-dugme { margin-top: 0; }
  img { flex: none; width: 73px; height: 75px; align-self: flex-end; object-fit: contain; object-position: bottom; }
  .dolgu { padding-block: 9px; }
  b { display: block; font: 400 21px/1.12 var(--baslik); letter-spacing: -0.45px; }
  .hoca-kart > :global(svg:last-child) { color: var(--sari); }
  .dolgu small { color: var(--sari); font-size: 13px; }
  .dolgu .sayi { color: #ffebc4; margin-top: 0; }
  @media (max-width: 360px) {
    img { width: 62px; }
    .dolgu small { font-size: 12px; }
  }
</style>
