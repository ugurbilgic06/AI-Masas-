<script lang="ts">
  // Kök: açık ekranı çizer; sekme ekranlarında alt menü. Görünüm her zaman açık; koyu yalnız Hesap'taki seçenekle.
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import { ui } from "./cekirdek/uygulama.svelte";
  import { durumCubugu, geriTusu, durumDegisti, Uyanik } from "./cekirdek/platform";
  import Karsilama from "./ekranlar/Karsilama.svelte";
  import Calis from "./ekranlar/Calis.svelte";
  import Kesfet from "./ekranlar/Kesfet.svelte";
  import Enstruman from "./ekranlar/Enstruman.svelte";
  import Ders from "./ekranlar/Ders.svelte";
  import Araclar from "./ekranlar/Araclar.svelte";
  import Hesap from "./ekranlar/Hesap.svelte";
  import Koleksiyon from "./ekranlar/Koleksiyon.svelte";
  import Test from "./ekranlar/Test.svelte";
  import Abonelik from "./ekranlar/Abonelik.svelte";
  import atolye from "./tasarim/atolye.svg?raw";
  import AltMenu from "./tasarim/bilesenler/AltMenu.svelte";

  onMount(() => {
    void ui.yukle();
    new Uyanik().birak(); // iPhone sayfayı ders ortasında yeniden yüklediyse ekran açık tutulmuş kalmasın
    // Uygulama gün değişince arka plandan dönerse o gün de bir kez sayılır (kimliksiz açılış sayacı).
    durumDegisti((aktif) => {
      if (!aktif) return;
      void ui.gunlukSay();
      void ui.odemeTamamla();
      // Bekleyen ödeme varsa odemeTamamla zaten güncel süreyi ve günlük sınırı sorar.
      if (!ui.kayit.odeme && (ui.bugunDolu || (ui.durum.kalan_sn ?? Infinity) < 15)) void ui.durumYenile();
    });
    geriTusu(() => {
      if (!ui.geri()) (window as unknown as { Capacitor?: { Plugins?: { App?: { minimizeApp?: () => void } } } }).Capacitor?.Plugins?.App?.minimizeApp?.();
    });
  });

  $effect(() => {
    const koyu = ui.koyu;
    document.documentElement.dataset.gorunum = koyu ? "koyu" : "acik";
    const kagit = getComputedStyle(document.documentElement).getPropertyValue("--kagit").trim();
    durumCubugu(koyu, kagit || (koyu ? "#24160f" : "#f9f4ea"));
  });

  const sekmeli = $derived(["calis", "kesfet", "araclar", "hesap"].includes(ui.ekran.ad));
</script>

<!-- Ortak ahşap, metal ve çalgı tanımları. -->
{@html atolye}

{#if ui.ekran.ad === "karsilama"}
  <Karsilama />
{:else if ui.ekran.ad === "calis"}
  <Calis />
{:else if ui.ekran.ad === "kesfet"}
  <Kesfet />
{:else if ui.ekran.ad === "enstruman"}
  {#key ui.ekran.id}<Enstruman id={ui.ekran.id} />{/key}
{:else if ui.ekran.ad === "ders"}
  {#key ui.ekran.id}<Ders id={ui.ekran.id} adim={ui.ekran.adim} canli={ui.ekran.canli} donus={ui.ekran.donus} />{/key}
{:else if ui.ekran.ad === "araclar"}
  {#key `${ui.ekran.sekme}-${ui.ekran.enst}`}<Araclar sekme={ui.ekran.sekme} enst={ui.ekran.enst} />{/key}
{:else if ui.ekran.ad === "hesap"}
  <Hesap />
{:else if ui.ekran.ad === "koleksiyon"}
  {#key JSON.stringify(ui.ekran.k)}<Koleksiyon k={ui.ekran.k} />{/key}
{:else if ui.ekran.ad === "test"}
  <Test ilk={ui.ekran.ilk} />
{:else if ui.ekran.ad === "abonelik"}
  <Abonelik ek={ui.ekran.ek} />
{/if}

{#if sekmeli}
  <AltMenu />
{/if}

{#if ui.ekran.ad !== "karsilama"}
  <div class="durum-zemini" aria-hidden="true"></div>
{/if}

{#if ui.bildirim}
  <div class={["bildirim", { ustte: ui.ekran.ad === "karsilama" }]} role="status" transition:fade={{ duration: 160 }}>{ui.bildirim}</div>
{/if}

<style>
  /* iPhone'da durum çubuğunun altı (çentik, saat): kaydırılan içerik saatin altından geçmesin. Android ve web'de --ust 0.
     Karşılama ekranının görseli bilerek durum çubuğunun altına uzanır. */
  .durum-zemini {
    position: fixed;
    z-index: 30;
    inset: 0 0 auto 0;
    height: var(--ust);
    background: var(--kagit);
    pointer-events: none;
  }

  .bildirim {
    position: fixed;
    z-index: 80;
    left: calc(50% + (var(--sol) - var(--sag)) / 2);
    bottom: calc(var(--menu) + 16px);
    max-width: min(92vw - var(--sol) - var(--sag), 480px);
    padding: 12px 18px;
    border-radius: 14px;
    background: var(--murekkep);
    color: var(--kagit);
    font-size: 15px;
    font-weight: 560;
    transform: translateX(-50%);
    box-shadow: 0 8px 24px rgb(0 0 0 / 22%);
  }

  /* Karşılamada altta "Başla" var: bildirim onu örtmesin. */
  .bildirim.ustte {
    top: calc(var(--ust) + 72px);
    bottom: auto;
  }
</style>
