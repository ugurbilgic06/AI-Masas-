<script lang="ts">
  import { t } from "../../dil/dil";
  import Simge from "./Simge.svelte";

  let {
    dolapSayisi = 0,
    sorBaslat,
    serbestBaslat,
  }: {
    /** Dolaptaki malzeme sayısı: şef önerirken bunlara bakar. */
    dolapSayisi?: number;
    sorBaslat: () => void;
    serbestBaslat?: () => void;
  } = $props();

  let saat = $state(new Date().getHours());

  /** Günün saatine göre şefin sorusu (cihazın yerel saati). */
  const baslik = $derived(
    saat >= 5 && saat < 11
      ? t("Günaydın! Kahvaltıya ne yapalım?")
      : saat >= 11 && saat < 16
        ? t("Öğlene ne pişirelim?")
        : saat >= 16 && saat < 22
          ? t("Bu akşam ne pişirelim?")
          : t("Gece acıktın mı? Hafif bir şey bulalım."),
  );
  const aciklama = $derived(
    dolapSayisi > 0 ? t("Dolabında {0} malzeme var, ona göre önereyim.", dolapSayisi) : t("Canın ne çekiyor söyle, birlikte seçelim."),
  );

  // Uygulama saatlerce açık kalıp geri gelince soru güncel olsun.
  $effect(() => {
    const guncelle = () => (saat = new Date().getHours());
    document.addEventListener("visibilitychange", guncelle);
    return () => document.removeEventListener("visibilitychange", guncelle);
  });
</script>

<section class="sef-araclari" aria-labelledby="sef-sahnesi-baslik">
  <h2 id="sef-sahnesi-baslik">
    <button onclick={sorBaslat}>
      <Simge ad="mik" boyut={23} />
      <span>{baslik}<small>{aciklama}</small></span>
      <Simge ad="sag" boyut={20} />
    </button>
  </h2>
  {#if serbestBaslat}
    <button class="serbest" onclick={serbestBaslat}>
      <Simge ad="mutfak" boyut={23} />
      <span>{t("Kendi yemeğimi pişireceğim")}</span>
      <Simge ad="sag" boyut={20} />
    </button>
  {/if}
</section>

<style>
  button {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 56px;
    padding: 12px 0;
    border-bottom: 1px solid var(--cizgi);
    color: var(--marka-yazi);
    font-size: 16.5px;
    font-weight: 680;
    line-height: 1.24;
  }
  span { flex: 1; color: var(--murekkep); }
  small {
    display: block;
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.38;
  }
</style>
