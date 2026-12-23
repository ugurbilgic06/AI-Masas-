<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import Ilerleme from "./Ilerleme.svelte";
  import ProjeGorsel from "./ProjeGorsel.svelte";
  import { git, ilerlemeOku, projeBasladi, projeBitti, projeMeta } from "../../cekirdek/uygulama.svelte";
  import { yeniMi, type Proje } from "../../icerik/tipler";

  let { proje: p, genis = false, alt = null, kare = null, ilk = false }: {
    proje: Proje;
    genis?: boolean;
    alt?: string | null;
    kare?: string | null;
    ilk?: boolean;
  } = $props();
  const il = $derived(ilerlemeOku(p.id));
  const bitti = $derived(projeBitti(p));
  const yarim = $derived(!bitti && projeBasladi(p));
</script>

<button class={["kart", { genis }]} onclick={() => git("proje", p)} data-proje={p.id} style:--ip={p.renk}>
  <span class="foto">
    <ProjeGorsel proje={p} {kare} />
    {#if bitti}
      <span class="rozet mono"><Simge ad="tamam" boyut={11} kalinlik={2.8} />{t("BİTTİ")}</span>
    {:else if ilk}
      <span class="rozet">{t("İLK DERS İÇİN")}</span>
    {:else if !yarim && yeniMi(p)}
      <span class="rozet mono">{t("YENİ")}</span>
    {/if}
  </span>
  <span class="yazi">
    <b>{p.baslik}</b>
    {#if genis && alt}<span class="alt">{alt}</span>{/if}
    {#if yarim}
      <span class="cubuk"><Ilerleme toplam={p.adimlar.length} tamam={il.tamam} simdi={il.adim} /></span>
    {/if}
    <span class="meta">{projeMeta(p, false)}</span>
  </span>
</button>

<style>
  .kart {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    min-width: 0;
    text-align: left;
    scroll-snap-align: start;
  }

  .foto {
    position: relative;
    display: block;
    aspect-ratio: 168 / 131;
    border-radius: 21px;
    background: var(--alan);
  }

  .rozet {
    position: absolute;
    left: 7px;
    max-width: calc(100% - 14px);
    bottom: 7px;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 14px;
    background: var(--kagit);
    color: var(--vurgu-yazi);
    font-size: 11px;
    font-weight: 800;
  }

  .yazi {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  b {
    margin-top: 6px;
    font-size: 16px;
    font-weight: 800;
    line-height: 23px;
    letter-spacing: -.45px;
  }

  .cubuk { margin-top: 3px; }

  .alt, .meta {
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: -.23px;
    color: var(--ikincil);
  }

  .alt { margin: 6px 0; }

  :global(.serit) .foto { aspect-ratio: 148 / 119; border-radius: 19px; }
  :global(.serit) b { font-size: 15px; letter-spacing: -.4px; }
  :global(.serit) .meta { font-size: 13px; letter-spacing: -.18px; }

  .genis {
    display: grid;
    grid-template-columns: clamp(100px, 33vw, 160px) minmax(0, 1fr);
    gap: 15px;
    align-items: center;
  }

  .genis b {
    font-family: var(--baslik);
    margin-top: 0;
    font-size: 23px;
    font-weight: 600;
    line-height: 1.15;
  }
</style>
