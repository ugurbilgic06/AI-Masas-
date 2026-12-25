<script lang="ts">
  // Kök: açık ekranı, alt menüyü, paneli ve kısa bildirimi çizer. Görünüm varsayılan olarak telefonun gündüz/gece ayarını izler.
  import { onMount, tick } from "svelte";
  import { fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { t } from "./dil/dil";
  import Onay from "./ekranlar/Onay.svelte";
  import Kurulum from "./ekranlar/Kurulum.svelte";
  import Oku from "./ekranlar/Oku.svelte";
  import Hazirlik from "./ekranlar/Hazirlik.svelte";
  import Canli from "./ekranlar/Canli.svelte";
  import OkumaSonu from "./ekranlar/OkumaSonu.svelte";
  import Bugun from "./ekranlar/Bugun.svelte";
  import Harita from "./ekranlar/Harita.svelte";
  import Gokyuzu from "./ekranlar/Gokyuzu.svelte";
  import Yil from "./ekranlar/Yil.svelte";
  import Defter from "./ekranlar/Defter.svelte";
  import Kayit from "./ekranlar/Kayit.svelte";
  import Uyum from "./ekranlar/Uyum.svelte";
  import Kisi from "./ekranlar/Kisi.svelte";
  import Abonelik from "./ekranlar/Abonelik.svelte";
  import Sen from "./ekranlar/Sen.svelte";
  import AltMenu from "./tasarim/bilesenler/AltMenu.svelte";
  import Nesne from "./tasarim/bilesenler/Nesne.svelte";
  import Marka from "./tasarim/bilesenler/Marka.svelte";
  import BildirPaneli from "./paneller/BildirPaneli.svelte";
  import RehberSecPaneli from "./paneller/RehberSecPaneli.svelte";
  import DakikaPaneli from "./paneller/DakikaPaneli.svelte";
  import DilPaneli from "./paneller/DilPaneli.svelte";
  import IncelemePaneli from "./paneller/IncelemePaneli.svelte";
  import { ONAY_SURUM, baslat, bolgeKapali, geceMi, kapaliIncelemeGirisi, kayit, okuma, panelAc, sekmeMi, ui, yasBak } from "./cekirdek/uygulama.svelte";
  import { GECE_ZEMIN, GOK_CUBUK, GUNDUZ_ZEMIN, KAMERA_CUBUK } from "./cekirdek/yardimci";
  import { hareketAz } from "./tasarim/hareket";
  import { durumCubugu } from "./cekirdek/platform";

  onMount(() => void baslat());

  /** Klavye açılınca ekran kısalır (iPhone'da App.swift): yazılan alan görünür kalsın. Pencerenin resize olayı buna yetmez,
   *  iOS 27'de ekranın boyu (dvh) ondan sonra değişir: alanı içeren kutuların boyu izlenir. */
  const kutuGozu = new ResizeObserver(() => document.activeElement?.scrollIntoView({ block: "nearest" }));
  function yaziliyor(e: FocusEvent) {
    kutuGozu.disconnect();
    const alan = e.target as Element;
    if (e.type === "focusin" && alan.matches("input.alan, textarea.alan"))
      for (let k = alan.parentElement; k; k = k.parentElement) kutuGozu.observe(k);
  }

  const gece = $derived(geceMi());
  const ekran = $derived.by(() => {
    if (!kayit.onay || kayit.onay.surum < ONAY_SURUM) return "onay";
    if (bolgeKapali()) return "kapali";
    if (ui.yas !== "serbest") return "yas";
    if (ui.ekran === "okuma" && !okuma.etkin) return "oku";
    if (ui.ekran === "hazirlik" && !ui.tur) return "oku";
    if (ui.ekran === "son" && !okuma.sonuc) return "oku";
    return ui.ekran;
  });
  // Alt menü yalnız beş sekme ekranında görünür.
  const sekme = $derived(sekmeMi(ekran as never) ? (ekran as typeof ui.sekme) : null);

  $effect(() => {
    document.documentElement.dataset.gorunum = gece ? "koyu" : "acik";
    const canli = ekran === "okuma";
    // Yıldız haritası ve gök sahnesiyle başlayan ekranlar gündüz temasında da karanlık: çubuk krem kalırsa üstte şerit olur.
    const gok = ekran === "gokyuzu";
    const sayfa = gece ? GECE_ZEMIN : GUNDUZ_ZEMIN;
    durumCubugu(canli || gece || gok, canli ? KAMERA_CUBUK : gok ? GOK_CUBUK : sayfa, ekran === "gokyuzu" ? GOK_CUBUK : sayfa);
  });

  // Basılan düğme eski ekranla birlikte gidince odak kaybolur: ekran okuyucu ve klavye yeni ekranın başlığından sürer.
  $effect(() => {
    void [ekran, ui.kayitId, ui.kisiId];
    void tick().then(() => {
      if (document.activeElement && document.activeElement !== document.body) return;
      const h = document.querySelector<HTMLElement>(".kok h1");
      if (!h) return;
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    });
  });

  /** Seçenek (radio) ve sekme (tab) kümelerinde ok, Home ve End tuşları. */
  function okTusu(e: KeyboardEvent) {
    const rol = (e.target as Element).getAttribute?.("role");
    if ((rol !== "radio" && rol !== "tab") || e.defaultPrevented) return;
    const dugmeler = [...((e.target as Element).closest('[role="radiogroup"], [role="tablist"]')?.querySelectorAll<HTMLElement>(`[role="${rol}"]:not(:disabled)`) ?? [])];
    const i = dugmeler.indexOf(e.target as HTMLElement);
    const sagaIleri = document.documentElement.dir === "rtl" ? -1 : 1;
    const adim = { ArrowRight: sagaIleri, ArrowLeft: -sagaIleri, ArrowDown: 1, ArrowUp: -1 }[e.key];
    const hedef = e.key === "Home" ? 0 : e.key === "End" ? dugmeler.length - 1 : adim ? (i + adim + dugmeler.length) % dugmeler.length : -1;
    if (i < 0 || hedef < 0) return;
    e.preventDefault();
    dugmeler[hedef].focus();
    dugmeler[hedef].click();
  }
</script>

<svelte:window onfocusin={yaziliyor} onfocusout={yaziliyor} onkeydown={okTusu} />

<div class="kok">
  {#if ekran === "onay"}
    <Onay />
  {:else if ekran === "kapali"}
    <div class="ekran kapali">
      <div class="icerik">
        <Marka boyut={38} />
        <span class="kapali-nesne"><Nesne tur="tabak" /></span>
        <h1 class="h2">{t("Mantia isn't available in your region")}</h1>
        <p>{t("We're sorry, Mantia isn't offered in every country. If you're travelling, it will work again once you're back in a country where it's available.")}</p>
        {#if kapaliIncelemeGirisi()}
          <button class="bag islem inceleme-bag" onclick={() => panelAc("inceleme")}>{t("Store review access")}</button>
        {/if}
      </div>
    </div>
  {:else if ekran === "yas"}
    <div class="ekran kapali">
      <div class="icerik">
        <Marka boyut={38} />
        <span class="kapali-nesne"><Nesne tur="tabak" /></span>
        {#if ui.yas === "kucuk"}
          <h1 class="h2">{t("Mantia is for adults")}</h1>
          <p>{t("The age range shared by your app store is under 18, so Mantia can't open on this phone.")}</p>
        {:else}
          <h1 class="h2">{t("Please confirm your age")}</h1>
          <p>{t("Where you live, the law asks your app store to confirm that you're 18 or older before Mantia can open. Agree to share your age range when your phone asks, or check the age settings of your app store account, then try again.")}</p>
          <button class="dugme" onclick={yasBak}>{t("Try again")}</button>
        {/if}
      </div>
    </div>
  {:else if ekran === "kurulum"}
    <Kurulum />
  {:else if ekran === "oku"}
    <Oku />
  {:else if ekran === "hazirlik"}
    {#key ui.tur?.id}<Hazirlik />{/key}
  {:else if ekran === "okuma" && okuma.etkin}
    {#key okuma.etkin}<Canli d={okuma.etkin} />{/key}
  {:else if ekran === "son"}
    {#key okuma.sonuc}<OkumaSonu />{/key}
  {:else if ekran === "bugun"}
    <Bugun />
  {:else if ekran === "harita"}
    <Harita />
  {:else if ekran === "gokyuzu"}
    <Gokyuzu />
  {:else if ekran === "yil"}
    <Yil />
  {:else if ekran === "defter"}
    <Defter />
  {:else if ekran === "kayit"}
    {#key ui.kayitId}<Kayit />{/key}
  {:else if ekran === "uyum"}
    <Uyum />
  {:else if ekran === "kisi"}
    {#key ui.kisiId}<Kisi />{/key}
  {:else if ekran === "abonelik"}
    <Abonelik />
  {:else if ekran === "sen"}
    <Sen />
  {/if}

  {#if sekme}
    <AltMenu aktif={sekme} />
  {/if}

  {#if ui.panel === "bildir"}
    <BildirPaneli />
  {:else if ui.panel === "rehberSec"}
    <RehberSecPaneli />
  {:else if ui.panel === "dakika"}
    <DakikaPaneli />
  {:else if ui.panel === "dil"}
    <DilPaneli />
  {:else if ui.panel === "inceleme"}
    <IncelemePaneli />
  {/if}

  {#if ui.bildirim}
    <p class={["bildirim", { menulu: sekme }]} role="status" transition:fly={{ y: hareketAz() ? 0 : 28, duration: hareketAz() ? 0 : 240, easing: cubicOut }}>{ui.bildirim}</p>
  {/if}
</div>

<style>
.kok {
  height: 100%;
  min-height: 0;
}

.kapali {
  display: grid;
  align-items: center;
  padding-bottom: var(--alt);
}

.kapali .icerik {
  display: grid;
  justify-items: start;
  gap: 1rem;
  max-width: 29rem;
  padding-block: 2rem;
}

/* Kapalı kapı: masada yalnız boş tabak. */
.kapali-nesne {
  width: min(62%, 14rem);
  margin: 0.5rem 0 0 -0.5rem;
}

.kapali .dugme {
  margin-top: 0.75rem;
}

.kapali p {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.inceleme-bag {
  margin-top: 1rem;
  color: var(--ikincil);
  font-size: 0.875rem;
}

/* Masaya bırakılan kâğıt fiş. */
.bildirim {
  position: fixed;
  z-index: 60;
  right: calc(var(--kenar) + var(--sag));
  bottom: calc(1.5rem + var(--alt));
  left: calc(var(--kenar) + var(--sol));
  width: fit-content;
  max-width: min(32rem, calc(100% - 2 * var(--kenar) - var(--sol) - var(--sag)));
  margin-inline: auto;
  padding: 0.875rem 1.25rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--yuksek-golge);
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 620;
  rotate: -0.7deg;
  line-height: 1.4;
  text-align: center;
  text-wrap: balance;
  pointer-events: none;
}

/* Altında yerinde duran düğme olan ekranda bildirim düğmenin üstüne çıkar. */
.kok:has(:global(.alt-alan)) .bildirim {
  bottom: calc(10rem + var(--alt));
}

.bildirim.menulu {
  bottom: calc(var(--menu) + 0.875rem);
}
</style>
