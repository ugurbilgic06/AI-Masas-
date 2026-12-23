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

<button class={["psatir", { buyuk, satir: !buyuk }]} onclick={tikla ?? (() => git("proje", p))} data-proje={p.id} style:--ip={p.renk}>
  <span class={["foto", { kare }]}>
    <ProjeGorsel proje={p} {kare} />
    {#if buyuk}
      <span class="bilgi">
        <span>{atolyeAdi(p, true)}</span>
        {#if tarih && (bitti || yarim)}<span>{tarih}</span>{/if}
      </span>
      {#if !yarim}
        <span class={["ac", { bitti }]}><Simge ad={bitti ? "tamam" : "devam"} boyut={24} /></span>
      {/if}
    {/if}
  </span>
  <span class="yazi">
    {#if etiket && !buyuk}<span class="at" style:--kare={atRenk}><i class="renk-kare"></i>{atolyeAdi(p)}</span>{/if}
    <b>{p.baslik}</b>
    {#if yarim && buyuk}
      <span class="ilerleme">
        {t("Adım {adim} / {n}", { adim: il.adim + 1, n: p.adimlar.length })}
        <Ilerleme toplam={p.adimlar.length} tamam={il.tamam} simdi={il.adim} />
      </span>
    {:else if yarim}
      <span class="cubuk"><Ilerleme toplam={p.adimlar.length} tamam={il.tamam} simdi={il.adim} /></span>
      <span class="meta"><span>{t("{tamam}/{n} ADIM", { tamam: il.tamam.length, n: p.adimlar.length })}</span><span>{tarih}</span></span>
    {:else}
      <span class={["meta", { bitti }]}>
        <span>{#if bitti}<Simge ad="tamam" boyut={12} kalinlik={2.6} />{/if}{projeMeta(p, !buyuk)}</span>
        {#if !buyuk && bitti && tarih}<span>{tarih}</span>{/if}
      </span>
    {/if}
  </span>
  {#if !buyuk}
    <Simge ad="sag" boyut={18} />
  {:else if yarim}
    <span class="devam-et">{t("Devam et")}</span>
  {/if}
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
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 10px;
    padding: 0;
    width: 100%;
    text-align: left;
  }

  .buyuk .foto {
    grid-column: 1 / -1;
    position: relative;
    aspect-ratio: 350 / 183;
    border-radius: 25px;
  }
  .buyuk .foto.kare { aspect-ratio: 350 / 198; }

  .bilgi, .ac { position: absolute; }
  .bilgi span, .ac {
    display: flex;
    align-items: center;
    background: var(--oynat);
    color: var(--oynat-yazi);
    border-radius: 24px;
  }
  .bilgi {
    top: 12px;
    left: 12px;
    right: 12px;
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;
  }
  .bilgi span { padding: 5px 10px; }
  .ac {
    justify-content: center;
    bottom: 13px;
    right: 14px;
    width: 46px;
    height: 46px;
    box-shadow: var(--oynat-golge);
  }
  .buyuk .yazi { gap: 2px; }
  .ac:not(.bitti) :global(svg) { fill: currentColor; }
  .buyuk b {
    font-size: 21px;
    line-height: 29px;
    letter-spacing: -.59px;
  }
  .buyuk .meta, .ilerleme {
    font-size: 15px;
    line-height: 22px;
    color: var(--ikincil);
  }
  .ilerleme {
    display: flex;
    align-items: center;
    gap: 10px;
    --vurgu-yazi: var(--marka);
    --ilmek: var(--soluk);
  }
  .ilerleme :global(svg) { flex: 1; max-width: 95px; }
  .devam-et {
    display: grid;
    place-items: center;
    width: clamp(104px, 32vw, 125px);
    min-height: 52px;
    padding: 8px;
    background: var(--marka);
    color: var(--marka-yazi);
    font-size: 18px;
    font-weight: 800;
    text-align: center;
    border-radius: var(--dugme-kose);
    box-shadow: var(--golge);
  }
  @media (prefers-reduced-motion: no-preference) {
    .buyuk:active .devam-et { animation: minik-sicrayis .42s ease-in-out; }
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
