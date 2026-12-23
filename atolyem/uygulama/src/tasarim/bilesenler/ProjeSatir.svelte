<script lang="ts">
  // Proje satırı (Projelerim, yarım kalanlar, benzer projeler): fotoğraf, atölye etiketi, ad, ilerleme.
  import { t, YEREL } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import Ilerleme from "./Ilerleme.svelte";
  import ProjeGorsel from "./ProjeGorsel.svelte";
  import { atolyeAdi, atolyeRengi, git, ilerlemeOku, projeBasladi, projeBitti, projeMeta } from "../../cekirdek/uygulama.svelte";
  import { kareAl } from "../../cekirdek/depo";
  import { atolyesi, type Proje } from "../../icerik/tipler";

  let {
    proje: p,
    etiket = true,
    buyuk = false,
    tikla = null,
  }: { proje: Proje; etiket?: boolean; buyuk?: boolean; tikla?: (() => void) | null } = $props();

  const atRenk = $derived(atolyeRengi(atolyesi(p)) ?? "var(--cizgi-guclu)");
  const il = $derived(ilerlemeOku(p.id));
  const bitti = $derived(projeBitti(p));
  const yarim = $derived(!bitti && projeBasladi(p));
  const kare = $derived(kareAl(p.id));
  const tarih = $derived(il.son ? new Date(il.son).toLocaleDateString(YEREL, { day: "numeric", month: "short" }).toLocaleUpperCase(YEREL) : "");
</script>

<button class={["satir psatir", { buyuk }]} onclick={tikla ?? (() => git("proje", p))} data-proje={p.id} style:--ip={p.renk}>
  <span class="foto"><ProjeGorsel proje={p} {kare} /></span>
  <span class="yazi">
    {#if etiket}<span class="at" style:--kare={atRenk}><i class="renk-kare"></i>{atolyeAdi(p)}</span>{/if}
    <b>{p.baslik}</b>
    {#if yarim}
      <span class="cubuk"><Ilerleme toplam={p.adimlar.length} tamam={il.tamam} simdi={il.adim} /></span>
      <span class="meta"><span>{t("{tamam}/{n} ADIM", { tamam: il.tamam.length, n: p.adimlar.length })}</span><span>{tarih}</span></span>
    {:else}
      <span class={["meta", { bitti }]}>
        <span>{#if bitti}<Simge ad="tamam" boyut={12} kalinlik={2.6} />{/if}{projeMeta(p)}</span>
        {#if bitti && tarih}<span>{tarih}</span>{/if}
      </span>
    {/if}
  </span>
  <Simge ad="sag" boyut={18} />
</button>

<style>
  .psatir {
    display: grid;
    grid-template-columns: clamp(72px, 23vw, 104px) minmax(0, 1fr) 18px;
    gap: 12px;
    align-items: center;
    min-height: 84px;
    padding: 12px 0;
    color: var(--murekkep);
  }

  .psatir.buyuk {
    grid-template-columns: clamp(84px, 27vw, 128px) minmax(0, 1fr) 18px;
    min-height: 108px;
  }

  .psatir > :global(svg) {
    justify-self: end;
    color: var(--ikincil);
  }

  .foto {
    display: block;
    aspect-ratio: 1.12;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .yazi {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  .at {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 650;
  }

  b {
    font-size: 17px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.012em;
    overflow-wrap: anywhere;
  }

  .cubuk {
    display: block;
    max-width: 220px;
  }

  .meta {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 3px 10px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
  }

  .meta > span:first-child {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  .meta.bitti {
    color: var(--murekkep);
    font-weight: 600;
  }
</style>
