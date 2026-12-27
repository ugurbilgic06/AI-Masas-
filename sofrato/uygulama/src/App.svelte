<script lang="ts">
  // Kök: hangi ekranın açık olduğuna göre tek ekran ve üstündeki paneli çizer.
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import Onay from "./ekranlar/Onay.svelte";
  import Mutfak from "./ekranlar/Mutfak.svelte";
  import Tarif from "./ekranlar/Tarif.svelte";
  import Hazirlik from "./ekranlar/Hazirlik.svelte";
  import Canli from "./ekranlar/Canli.svelte";
  import DersSonu from "./ekranlar/DersSonu.svelte";
  import Abonelik from "./ekranlar/Abonelik.svelte";
  import Desen from "./ekranlar/Desen.svelte";
  import Hesap from "./ekranlar/Hesap.svelte";
  import Kesfet from "./ekranlar/Kesfet.svelte";
  import Dolap from "./ekranlar/Dolap.svelte";
  import Plan from "./ekranlar/Plan.svelte";
  import Defter from "./ekranlar/Defter.svelte";
  import Sor from "./ekranlar/Sor.svelte";
  import Sofra from "./ekranlar/Sofra.svelte";
  import Okul from "./ekranlar/Okul.svelte";
  import BildirPaneli from "./paneller/BildirPaneli.svelte";
  import AdimlarPaneli from "./paneller/AdimlarPaneli.svelte";
  import PaylasPaneli from "./paneller/PaylasPaneli.svelte";
  import DavetPaneli from "./paneller/DavetPaneli.svelte";
  import TarifSecPaneli from "./paneller/TarifSecPaneli.svelte";
  import DefterKaydiPaneli from "./paneller/DefterKaydiPaneli.svelte";
  import GunSecPaneli from "./paneller/GunSecPaneli.svelte";
  import SefSecPaneli from "./paneller/SefSecPaneli.svelte";
  import AktarimPaneli from "./paneller/AktarimPaneli.svelte";
  import MarketPaneli from "./paneller/MarketPaneli.svelte";
  import { bildirimleriKur, planUi } from "./cekirdek/plan.svelte";
  import { sofraUi } from "./cekirdek/sofra.svelte";
  import { defterUi } from "./cekirdek/defter.svelte";
  import { baslat, davet, ders, geceMi, ilkAcilisBitti, paylasim, sekmeMi, ui } from "./cekirdek/uygulama.svelte";
  import { GECE_ZEMIN, GUNDUZ_ZEMIN, KAMERA_CUBUK, KOYU_BASLIK, MENU_ZEMIN } from "./cekirdek/yardimci";
  import { durumCubugu } from "./cekirdek/platform";

  onMount(() => void baslat().then(() => bildirimleriKur()));

  const gece = $derived(geceMi());
  const ekran = $derived(
    !ilkAcilisBitti() ? "onay" : ui.ekran === "ders" && !ders.etkin ? "mutfak" : ((ui.ekran === "tarif" || ui.ekran === "hazirlik") && !ui.tarif) || (ui.ekran === "son" && !ders.sonuc) ? "mutfak" : ui.ekran,
  );
  // Sekmeler ekrana ait başlığın altında, kendi kaydırma alanlarında yer alır.
  const koyuBaslik = $derived(
    ["sor", "hazirlik", "desen", "mutfak", "okul", "sofra", "defter", "abonelik", "onay"].includes(ekran)
  );
  const sekme = $derived(ekran !== "onay" && sekmeMi(ekran));

  $effect(() => {
    document.documentElement.dataset.gorunum = gece ? "koyu" : "acik";
    const sayfa = gece ? GECE_ZEMIN : GUNDUZ_ZEMIN;
    const ust = ekran === "ders" ? KAMERA_CUBUK : koyuBaslik ? KOYU_BASLIK : sekme ? MENU_ZEMIN : sayfa;
    durumCubugu(ekran === "ders" || gece || koyuBaslik || sekme, ust, sayfa);
  });
</script>

<div class="kok">
  {#if ekran === "onay"}
    <Onay />
  {:else if ekran === "mutfak"}
    <Mutfak />
  {:else if ekran === "tarif"}
    {#key ui.tarif?.id}<Tarif />{/key}
  {:else if ekran === "hazirlik"}
    <Hazirlik />
  {:else if ekran === "ders" && ders.etkin}
    {#key ders.etkin}<Canli d={ders.etkin} />{/key}
  {:else if ekran === "son"}
    {#key ders.sonuc}<DersSonu />{/key}
  {:else if ekran === "abonelik"}
    <Abonelik />
  {:else if ekran === "desen"}
    <Desen />
  {:else if ekran === "hesap"}
    <Hesap />
  {:else if ekran === "kesfet"}
    <Kesfet />
  {:else if ekran === "dolap"}
    <Dolap />
  {:else if ekran === "plan"}
    <Plan />
  {:else if ekran === "sor"}
    <Sor />
  {:else if ekran === "defter"}
    <Defter />
  {:else if ekran === "sofra"}
    <Sofra />
  {:else if ekran === "okul"}
    <Okul />
  {/if}

  {#if ekran !== "ders" && ekran !== "onay"}
    <div class={["saat-alani", { sekme, koyuBaslik }]} aria-hidden="true"></div>
  {/if}

  {#if ui.panel === "bildir"}
    <BildirPaneli />
  {:else if ui.panel === "adimlar" && ders.etkin}
    <AdimlarPaneli d={ders.etkin} />
  {:else if ui.panel === "paylas" && paylasim.tarif}
    {#key paylasim.tarif}<PaylasPaneli />{/key}
  {:else if ui.panel === "davet" && davet.acik}
    <DavetPaneli />
  {:else if ui.panel === "tarifSec" && (sofraUi.secim || planUi.secilenGun)}
    {#key sofraUi.secim ? "sofra" : planUi.secilenGun}<TarifSecPaneli />{/key}
  {:else if ui.panel === "defterKaydi" && defterUi.acik}
    {#key defterUi.acik}<DefterKaydiPaneli />{/key}
  {:else if ui.panel === "gunSec" && ui.tarif}
    <GunSecPaneli />
  {:else if ui.panel === "sefSec"}
    <SefSecPaneli />
  {:else if ui.panel === "aktarim"}
    <AktarimPaneli />
  {:else if ui.panel === "market"}
    <MarketPaneli />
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
  /* Sayfa kayınca içeriği saatin ve pencere düğmelerinin altından geçmesin (iPhone Duo açıkken, iPad penceresinde).
     Öteki telefonlarda durum çubuğunun arkası zaten aynı renktedir. */
  .saat-alani {
    position: fixed;
    inset-block-start: 0;
    inset-inline: 0;
    z-index: 30;
    block-size: var(--ust);
    background: var(--kagit);
  }
  .saat-alani.sekme { background: var(--menu-zemin); }
  .saat-alani.koyuBaslik { background: var(--espresso); }
  /* Kapak üstteyken fotoğraf durum çubuğunun arkasına uzanır. Kaydırınca yazılar korunur. */
  .kok > :global(.tarif.kapak-ustte + .saat-alani) {
    background: transparent;
  }
  .bildirim {
    position: fixed;
    left: calc(16px + var(--sol));
    right: calc(16px + var(--sag));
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
