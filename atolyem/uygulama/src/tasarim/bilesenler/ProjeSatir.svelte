<script lang="ts">
  // Proje satırı (Projelerim, yarım kalanlar, benzer projeler): fotoğraf, atölye etiketi, ad, ilerleme.
  import { t, YEREL } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import Ilerleme from "./Ilerleme.svelte";
  import ProjeGorsel from "./ProjeGorsel.svelte";
  import { atolyeAdi, atolyeRengi, git, ilerlemeOku, projeBasladi, projeBitti, projeMeta } from "../../cekirdek/uygulama.svelte";
  import { kareAl } from "../../cekirdek/depo";
  import { VARSAYILAN_VURGU, vurguRenkleri } from "../../cekirdek/yardimci";
  import { atolyesi, type Proje } from "../../icerik/tipler";

  let {
    proje: p,
    etiket = true,
    buyuk = false,
    tikla = null,
  }: { proje: Proje; etiket?: boolean; buyuk?: boolean; tikla?: (() => void) | null } = $props();

  const renk = $derived(vurguRenkleri(p.renk ?? atolyeRengi(atolyesi(p)) ?? VARSAYILAN_VURGU));
  const atRenk = $derived(atolyeRengi(atolyesi(p)) ?? "var(--cizgi-guclu)");
  const il = $derived(ilerlemeOku(p.id));
  const bitti = $derived(projeBitti(p));
  const yarim = $derived(!bitti && projeBasladi(p));
  const kare = $derived(kareAl(p.id));
  const tarih = $derived(il.son ? new Date(il.son).toLocaleDateString(YEREL, { day: "numeric", month: "short" }).toLocaleUpperCase(YEREL) : "");
</script>

<button class={["satir psatir", { buyuk }]} onclick={tikla ?? (() => git("proje", p))} style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
  <span class="foto"><ProjeGorsel proje={p} {kare} /></span>
  <span class="yazi">
    {#if etiket}<span class="at mono" style:--kare={atRenk}><i class="renk-kare"></i>{atolyeAdi(p)}</span>{/if}
    <b>{p.baslik}</b>
    {#if yarim}
      <span class="cubuk"><Ilerleme toplam={p.adimlar.length} tamam={il.tamam} simdi={il.adim} /></span>
      <span class="meta mono"><span>{t("{tamam}/{n} ADIM", { tamam: il.tamam.length, n: p.adimlar.length })}</span><span>{tarih}</span></span>
    {:else}
      <span class={["meta mono", { bitti }]}>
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
    grid-template-columns: 64px minmax(0, 1fr) 18px;
    gap: 14px;
    align-items: center;
    min-height: 84px;
    padding: 12px 0;
    color: var(--murekkep);
  }

  .psatir.buyuk {
    grid-template-columns: 84px minmax(0, 1fr) 18px;
    min-height: 108px;
  }

  .psatir > :global(svg) {
    justify-self: end;
    color: var(--ikincil);
  }

  .foto {
    display: block;
    aspect-ratio: 1;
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
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  b {
    font-size: 18px;
    font-weight: 700;
    font-stretch: 90%;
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
    gap: 10px;
    color: var(--ikincil);
    font-size: 11px;
    font-weight: 500;
    line-height: 1.4;
    text-transform: uppercase;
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
