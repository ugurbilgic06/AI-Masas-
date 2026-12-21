<script lang="ts">
  // Katalog: bütün projeler, bir kategori ya da vitrindeki bir raf, iki sütunlu kart ızgarası.
  // Kategoriler üstte; seçim yerinde değişir, geri tuşu masaya döner.
  import { t, tn } from "../cekirdek/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import { geri, icerik, projeBul, ui, type KatalogSecimi } from "../cekirdek/uygulama.svelte";
  import { kategoriProjeleri, kategoriSay, rafProjeleri } from "../icerik/vitrin";
  import { SERBEST } from "../icerik/tipler";

  const secim = $derived(ui.katalog);
  const projeler = $derived(icerik.projeler.filter((p) => p.id !== SERBEST));
  const kategoriler = $derived(icerik.vitrin ? kategoriSay(icerik.vitrin, projeler) : []);
  const raf = $derived(secim.tur === "raf" ? (icerik.vitrin?.raflar.find((r) => r.id === secim.id) ?? null) : null);
  const kategori = $derived(secim.tur === "kategori" ? (kategoriler.find((k) => k.id === secim.id) ?? null) : null);

  const liste = $derived(
    raf ? rafProjeleri(raf, projeBul) : kategori ? kategoriProjeleri(kategori.id, projeler) : projeler,
  );
  const baslik = $derived(raf?.baslik ?? kategori?.ad ?? t("Bütün projeler"));
  const alt = $derived(raf?.alt ?? null);

  let cipler = $state<HTMLElement>();

  function sec(s: KatalogSecimi) {
    ui.katalog = s;
    window.scrollTo(0, 0);
  }

  // Seçili kategori görünür olsun (kategori masadan seçildiyse şerit oraya kayar).
  $effect(() => {
    void secim;
    cipler?.querySelector<HTMLElement>(".secili")?.scrollIntoView({ block: "nearest", inline: "center" });
  });
</script>

<div class="ekran katalog">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{tn(liste.length, "{n} proje")}</span>
  </header>

  <section class="bas">
    <h1 class="h2">{baslik}</h1>
    {#if alt}<p>{alt}</p>{/if}
  </section>

  {#if !raf && kategoriler.length}
    <div class="cipler" bind:this={cipler}>
      <button class={["cip", { secili: !kategori }]} aria-pressed={!kategori} onclick={() => sec({ tur: "tum" })}>{t("Hepsi")}</button>
      {#each kategoriler as k (k.id)}
        <button class={["cip", { secili: kategori?.id === k.id }]} aria-pressed={kategori?.id === k.id} onclick={() => sec({ tur: "kategori", id: k.id })}>
          {k.ad}<span class="mono">{k.sayi}</span>
        </button>
      {/each}
    </div>
  {/if}

  {#if liste.length}
    <div class="izgara">
      {#each liste as p (p.id)}<ProjeKart proje={p} />{/each}
    </div>
  {:else}
    <p class="bos">{t("Bu bölümde henüz proje yok.")}</p>
  {/if}
</div>

<style>
  .katalog {
    padding-bottom: calc(28px + var(--alt));
  }

  .geri {
    margin-left: -11px;
  }

  .bas {
    padding: 6px var(--kenar) 0;
  }

  .bas p {
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.4;
  }

  .cipler {
    margin-top: 16px;
  }

  .izgara {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 22px 14px;
    margin: 18px var(--kenar) 0;
    padding-top: 16px;
    border-top: 1px solid var(--murekkep);
  }

  .bos {
    margin: 24px var(--kenar) 0;
    color: var(--ikincil);
  }

  @media (min-width: 600px) {
    .izgara {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
