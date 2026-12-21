<script lang="ts">
  // Katalog: atölyenin bütün projeleri, bir kategorisi ya da vitrindeki bir raf; 2.0'da atölyeler arası bir
  // "ne yapılır" başlığı (Takı, Ev ve dekor...). İki sütunlu kart ızgarası; kategoriler üstte, seçim yerinde değişir.
  import { t, tn } from "../cekirdek/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import { atolyeBilgi, atolyeProjeleri, atolyeVitrini, geri, neler, neProjeleri, projeBul, ui, type KatalogSecimi } from "../cekirdek/uygulama.svelte";
  import { kategoriProjeleri, kategoriSay, rafProjeleri } from "../icerik/vitrin";

  const secim = $derived(ui.katalog);
  const vitrin = $derived(atolyeVitrini(ui.atolye));
  const projeler = $derived(atolyeProjeleri(ui.atolye));
  const ne = $derived(secim.tur === "ne" ? (neler().find((n) => n.id === secim.id) ?? null) : null);
  const kategoriler = $derived(vitrin && !ne ? kategoriSay(vitrin, projeler) : []);
  const raf = $derived(secim.tur === "raf" ? (vitrin?.raflar.find((r) => r.id === secim.id) ?? null) : null);
  const kategori = $derived(secim.tur === "kategori" ? (kategoriler.find((k) => k.id === secim.id) ?? null) : null);

  const liste = $derived(
    ne ? neProjeleri(ne) : raf ? rafProjeleri(raf, projeBul) : kategori ? kategoriProjeleri(kategori.id, projeler) : projeler,
  );
  const baslik = $derived(ne?.ad ?? raf?.baslik ?? kategori?.ad ?? t("Bütün projeler"));
  const alt = $derived(ne ? t("Bütün atölyelerden") : (raf?.alt ?? (kategori || secim.tur === "tum" ? (atolyeBilgi(ui.atolye)?.ad ?? null) : null)));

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

<div class="ekran katalog sekmeli">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{tn(liste.length, "{n} proje")}</span>
  </header>

  <section class="bas">
    <h1 class="h2">{baslik}</h1>
    {#if alt}<p>{alt}</p>{/if}
  </section>

  {#if !raf && !ne && kategoriler.length}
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
