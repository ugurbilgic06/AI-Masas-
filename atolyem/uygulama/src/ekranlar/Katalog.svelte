<script lang="ts">
  // Katalog: atölyenin bütün projeleri, bir kategorisi ya da vitrindeki bir raf; 2.0'da atölyeler arası bir
  // "ne yapılır" başlığı (Takı, Ev ve dekor...). İki sütunlu kart ızgarası; kategoriler üstte, seçim yerinde değişir.
  import { t } from "../cekirdek/dil";
  import ListeBasligi from "../tasarim/bilesenler/ListeBasligi.svelte";
  import ProjeIzgarasi from "../tasarim/bilesenler/ProjeIzgarasi.svelte";
  import { atolyeBilgi, atolyeProjeleri, atolyeVitrini, neler, neProjeleri, projeBul, ui, type KatalogSecimi } from "../cekirdek/uygulama.svelte";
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
  const ad = $derived(atolyeBilgi(ui.atolye)?.ad);
  const baslik = $derived(ne?.ad ?? raf?.baslik ?? kategori?.ad ?? ad ?? t("Bütün projeler"));
  const alt = $derived(ne ? t("Bütün atölyelerden") : (raf?.alt ?? (kategori ? ad : null)));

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
  <ListeBasligi {baslik} sayi={liste.length} {alt} />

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
    <ProjeIzgarasi {liste} />
  {:else}
    <p class="bos">{t("Bu bölümde henüz proje yok.")}</p>
  {/if}
</div>

<style>
  .cipler { margin-bottom: 16px; }
  .bos { margin: 24px var(--kenar) 0; color: var(--ikincil); }
</style>
