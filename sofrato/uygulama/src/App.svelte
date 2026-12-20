<script lang="ts">
  // Kök: hangi ekranın açık olduğuna göre tek ekran ve üstündeki paneli çizer.
  // Tarifin ip rengi bütün arayüzün tek vurgusu olur.
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import Onay from "./ekranlar/Onay.svelte";
  import Mutfak from "./ekranlar/Mutfak.svelte";
  import Tarif from "./ekranlar/Tarif.svelte";
  import Canli from "./ekranlar/Canli.svelte";
  import DersSonu from "./ekranlar/DersSonu.svelte";
  import Abonelik from "./ekranlar/Abonelik.svelte";
  import Desen from "./ekranlar/Desen.svelte";
  import HesapPaneli from "./paneller/HesapPaneli.svelte";
  import BildirPaneli from "./paneller/BildirPaneli.svelte";
  import AdimlarPaneli from "./paneller/AdimlarPaneli.svelte";
  import PaylasPaneli from "./paneller/PaylasPaneli.svelte";
  import DavetPaneli from "./paneller/DavetPaneli.svelte";
  import { baslat, davet, ders, kayit, paylasim, tarifBul, ui } from "./cekirdek/uygulama.svelte";
  import { VARSAYILAN_VURGU, vurguRenkleri } from "./cekirdek/yardimci";

  onMount(() => void baslat());

  const vurguTarif = $derived(ui.tarif ?? ders.tarif ?? tarifBul(kayit.son_tarif));
  const renk = $derived(vurguRenkleri(vurguTarif?.renk ?? VARSAYILAN_VURGU));
  const ekran = $derived(
    !kayit.onay ? "onay" : ui.ekran === "ders" && !ders.etkin ? "mutfak" : (ui.ekran === "tarif" && !ui.tarif) || (ui.ekran === "son" && !ders.sonuc) ? "mutfak" : ui.ekran,
  );
</script>

<div class="kok" style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
  {#if ekran === "onay"}
    <Onay />
  {:else if ekran === "mutfak"}
    <Mutfak />
  {:else if ekran === "tarif"}
    {#key ui.tarif?.id}<Tarif />{/key}
  {:else if ekran === "ders" && ders.etkin}
    {#key ders.etkin}<Canli d={ders.etkin} />{/key}
  {:else if ekran === "son"}
    {#key ders.sonuc}<DersSonu />{/key}
  {:else if ekran === "abonelik"}
    <Abonelik />
  {:else if ekran === "desen"}
    <Desen />
  {/if}

  {#if ui.panel === "hesap"}
    <HesapPaneli />
  {:else if ui.panel === "bildir"}
    <BildirPaneli />
  {:else if ui.panel === "adimlar" && ders.etkin}
    <AdimlarPaneli d={ders.etkin} />
  {:else if ui.panel === "paylas" && paylasim.tarif}
    {#key paylasim.tarif}<PaylasPaneli />{/key}
  {:else if ui.panel === "davet" && davet.acik}
    <DavetPaneli />
  {/if}

  {#if ui.bildirim}
    <p class="bildirim" role="status" transition:fade={{ duration: 160 }}>{ui.bildirim}</p>
  {/if}
</div>

<style>
  /* Kaydırma .ekran'ın içinde olur: kökün yüksekliği belirli olmalı, yoksa .ekran içeriği kadar uzar ve
     gövde (overflow: hidden) hiçbir şeyi kaydırmaz. */
  .kok {
    height: 100%;
  }
  .bildirim {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: calc(24px + var(--alt));
    z-index: 60;
    padding: 13px 16px;
    border-radius: 12px;
    background: var(--murekkep);
    color: var(--beyaz);
    font-size: 15px;
    line-height: 1.35;
    text-align: center;
  }
</style>
