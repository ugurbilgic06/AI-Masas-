<script lang="ts">
  // Kök: hangi ekranın açık olduğuna göre tek ekran ve üstündeki paneli çizer.
  // Projenin ip rengi bütün arayüzün tek vurgusu olur.
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import Onay from "./ekranlar/Onay.svelte";
  import Kesfet from "./ekranlar/Kesfet.svelte";
  import Atolyeler from "./ekranlar/Atolyeler.svelte";
  import Projelerim from "./ekranlar/Projelerim.svelte";
  import Fotograftan from "./ekranlar/Fotograftan.svelte";
  import Sekmeler from "./tasarim/bilesenler/Sekmeler.svelte";
  import Masa from "./ekranlar/Masa.svelte";
  import Katalog from "./ekranlar/Katalog.svelte";
  import Proje from "./ekranlar/Proje.svelte";
  import Canli from "./ekranlar/Canli.svelte";
  import DersSonu from "./ekranlar/DersSonu.svelte";
  import Abonelik from "./ekranlar/Abonelik.svelte";
  import Desen from "./ekranlar/Desen.svelte";
  import Kalip from "./ekranlar/Kalip.svelte";
  import HesapPaneli from "./paneller/HesapPaneli.svelte";
  import BildirPaneli from "./paneller/BildirPaneli.svelte";
  import AdimlarPaneli from "./paneller/AdimlarPaneli.svelte";
  import PaylasPaneli from "./paneller/PaylasPaneli.svelte";
  import DavetPaneli from "./paneller/DavetPaneli.svelte";
  import { baslat, davet, ders, kayit, onayGecerli, paylasim, projeBul, ui } from "./cekirdek/uygulama.svelte";
  import { VARSAYILAN_VURGU, vurguRenkleri } from "./cekirdek/yardimci";

  onMount(() => void baslat());

  const vurguProje = $derived(ui.proje ?? ders.proje ?? projeBul(kayit.son_proje));
  const renk = $derived(vurguRenkleri(vurguProje?.renk ?? VARSAYILAN_VURGU));
  const ekran = $derived(
    !onayGecerli() ? "onay" : ui.ekran === "ders" && !ders.etkin ? "kesfet" : (ui.ekran === "proje" && !ui.proje) || (ui.ekran === "son" && !ders.sonuc) ? "kesfet" : ui.ekran,
  );
  /** Sekme çubuğu sekmelerde ve sekmenin içindeki göz atma ekranlarında görünür. */
  const sekmeli = $derived(["kesfet", "atolyeler", "projelerim", "masa", "katalog"].includes(ekran));
</script>

<div class="kok" style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
  {#if ekran === "onay"}
    <Onay />
  {:else if ekran === "kesfet"}
    <Kesfet />
  {:else if ekran === "atolyeler"}
    <Atolyeler />
  {:else if ekran === "projelerim"}
    <Projelerim />
  {:else if ekran === "fotograf"}
    {#key ui.fotoAtolye}<Fotograftan />{/key}
  {:else if ekran === "masa"}
    {#key ui.atolye}<Masa />{/key}
  {:else if ekran === "katalog"}
    <Katalog />
  {:else if ekran === "proje"}
    {#key ui.proje?.id}<Proje />{/key}
  {:else if ekran === "ders" && ders.etkin}
    {#key ders.etkin}<Canli d={ders.etkin} />{/key}
  {:else if ekran === "son"}
    {#key ders.sonuc}<DersSonu />{/key}
  {:else if ekran === "abonelik"}
    <Abonelik />
  {:else if ekran === "desen"}
    <Desen />
  {:else if ekran === "kalip"}
    {#key ui.kalip}<Kalip />{/key}
  {/if}

  {#if sekmeli}
    <Sekmeler />
  {/if}

  {#if ui.panel === "hesap"}
    <HesapPaneli />
  {:else if ui.panel === "bildir"}
    <BildirPaneli />
  {:else if ui.panel === "adimlar" && ders.etkin}
    <AdimlarPaneli d={ders.etkin} />
  {:else if ui.panel === "paylas" && paylasim.proje}
    {#key paylasim.proje}<PaylasPaneli />{/key}
  {:else if ui.panel === "davet" && davet.acik}
    <DavetPaneli />
  {/if}

  {#if ui.bildirim}
    <p class="bildirim" role="status" transition:fade={{ duration: 160 }}>{ui.bildirim}</p>
  {/if}
</div>

<style>
  .kok {
    min-height: 100dvh;
  }

  .bildirim {
    position: fixed;
    left: var(--kenar);
    right: var(--kenar);
    bottom: calc(84px + var(--alt));
    z-index: 60;
    padding: 14px 16px;
    border-radius: 8px;
    background: var(--murekkep);
    color: var(--beyaz);
    font-size: 15.5px;
    font-weight: 520;
    line-height: 1.4;
    text-align: center;
    overflow-wrap: anywhere;
  }
</style>
