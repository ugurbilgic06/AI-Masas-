<script lang="ts">
  // Raf ve katalog kartı: kare fotoğraf, ad, kısa bilgi. Kart kendi projesinin ip rengini taşır
  // (fotoğrafsız projenin deseni ve yarım projenin adım çubuğu o renkte). Geniş kart (haftanın projesi)
  // fotoğrafı solda, yanında açıklamasıyla çizilir.
  import { t } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import Ilerleme from "./Ilerleme.svelte";
  import ProjeGorsel from "./ProjeGorsel.svelte";
  import { git, ilerlemeOku, projeBasladi, projeBitti, projeMeta } from "../../cekirdek/uygulama.svelte";
  import { VARSAYILAN_VURGU, vurguRenkleri } from "../../cekirdek/yardimci";
  import { yeniMi, type Proje } from "../../icerik/tipler";

  let { proje: p, genis = false, alt = null }: { proje: Proje; genis?: boolean; alt?: string | null } = $props();
  const renk = $derived(vurguRenkleri(p.renk ?? VARSAYILAN_VURGU));
  const il = $derived(ilerlemeOku(p.id));
  const bitti = $derived(projeBitti(p));
  const yarim = $derived(!bitti && projeBasladi(p));
</script>

<button class={["kart", { genis }]} onclick={() => git("proje", p)} style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
  <span class="foto">
    <ProjeGorsel proje={p} />
    {#if bitti}
      <span class="rozet mono"><Simge ad="tamam" boyut={11} kalinlik={2.8} />{t("BİTTİ")}</span>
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
    <span class="meta mono">{projeMeta(p, false)}</span>
  </span>
</button>

<style>
  .kart {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    min-width: 0;
    min-height: 0;
    color: var(--murekkep);
    text-align: left;
    scroll-snap-align: start;
  }

  .foto {
    position: relative;
    display: block;
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
    transition: transform var(--hizli) var(--egri);
  }

  .kart:active .foto {
    transform: scale(0.975);
  }

  .rozet {
    position: absolute;
    left: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px 8px 4px 7px;
    border-left: 3px solid var(--vurgu);
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 10.5px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: 0.04em;
  }

  .rozet :global(svg) {
    color: var(--vurgu-yazi);
  }

  .yazi {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  b {
    display: -webkit-box;
    margin-top: 9px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 16px;
    font-weight: 680;
    font-stretch: 90%;
    line-height: 1.22;
    letter-spacing: -0.01em;
    overflow-wrap: break-word;
  }

  .cubuk {
    display: block;
    margin-top: 7px;
  }

  .alt {
    display: -webkit-box;
    margin-top: 6px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.38;
  }

  .genis {
    display: grid;
    grid-template-columns: clamp(112px, 33vw, 148px) minmax(0, 1fr);
    gap: 15px;
    align-items: center;
  }

  .genis b {
    margin-top: 0;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    font-size: 22px;
    font-weight: 750;
    font-stretch: 80%;
    line-height: 1.1;
    letter-spacing: -0.018em;
  }

  .genis .meta {
    margin-top: 8px;
  }

  .meta {
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 11px;
    font-weight: 500;
    line-height: 1.4;
    letter-spacing: 0.01em;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }
</style>
