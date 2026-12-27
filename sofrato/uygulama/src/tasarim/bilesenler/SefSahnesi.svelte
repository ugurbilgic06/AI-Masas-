<script lang="ts">
  // Ana sayfada şef ön planda: koyu tuğla zeminde hareketli şef, günün saatine göre soru, büyük "Şefe sor" (sesle ne
  // pişireceğini birlikte seçme) ve altında kendi yemeğini şefle pişirme yolu. Tasarım: GPT-6.3 Astra (tur 5).
  import { t } from "../../dil/dil";
  import type { Sef } from "../../icerik/sefler";
  import SefYuzu from "./SefYuzu.svelte";
  import Simge from "./Simge.svelte";

  let {
    sef,
    dolapSayisi = 0,
    sorBaslat,
    serbestBaslat,
  }: {
    sef: Sef;
    /** Dolaptaki malzeme sayısı: şef önerirken bunlara bakar. */
    dolapSayisi?: number;
    sorBaslat: () => void;
    serbestBaslat: () => void;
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

<section class="sef-sahnesi" aria-labelledby="sef-sahnesi-baslik">
  <div class="portre">
    <SefYuzu {sef} boyut={104} hareketli koyu />
  </div>

  <div class="imza">
    <span class="cizgi" aria-hidden="true"></span>
    <span class="sef-adi">{sef.ad}</span>
    <span class="cizgi" aria-hidden="true"></span>
  </div>

  <h2 id="sef-sahnesi-baslik">{baslik}</h2>
  <p>{aciklama}</p>

  <div class="eylemler">
    <button type="button" class="sor" onclick={sorBaslat}>
      <Simge ad="mik" boyut={23} kalinlik={2} />
      <span>{t("Şefe sor")}</span>
    </button>

    <button type="button" class="serbest" onclick={serbestBaslat}>
      <span>{t("Kendi yemeğimi pişireceğim")}</span>
      <Simge ad="ileri" boyut={16} kalinlik={2} />
    </button>
  </div>
</section>

<style>
  .sef-sahnesi {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-block: 8px 26px;
    margin-inline: 0;
    padding-block: 25px 10px;
    padding-inline: 20px;
    border-radius: 20px;
    background: var(--sofra);
    color: var(--ters);
    text-align: center;
  }

  .portre {
    display: grid;
    place-items: center;
    inline-size: 116px;
    block-size: 116px;
    border: 1px solid var(--sofra-cizgi);
    border-radius: 50%;
  }

  .imza {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    max-inline-size: 100%;
    margin-block-start: 11px;
  }

  .cizgi {
    flex: 0 0 24px;
    block-size: 1px;
    background: var(--sofra-cizgi);
  }

  .sef-adi {
    flex: none;
    font-size: 15px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: 0.01em;
    /* anywhere kısa adı (Ada) daralınca harf harf alt alta yazdırıyordu (iPhone SE, 21 Ara). */
    overflow-wrap: break-word;
  }

  h2 {
    margin: 0;
    margin-block-start: 10px;
    font-family: var(--baslik);
    font-size: clamp(20px, 8.3cqi, 28px);
    font-weight: 600;
    line-height: 1.17;
    letter-spacing: -0.035em;
    text-wrap: balance;
  }

  p {
    max-inline-size: 28ch;
    margin: 0;
    margin-block-start: 8px;
    color: color-mix(in srgb, var(--ters) 86%, var(--saydam));
    font-size: 15px;
    line-height: 1.45;
    text-wrap: balance;
  }

  .eylemler {
    display: grid;
    gap: 3px;
    inline-size: 100%;
    margin-block-start: 21px;
  }

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 100%;
    border: 0;
    touch-action: manipulation;
  }

  button:focus-visible {
    outline: 3px solid var(--ters);
    outline-offset: 3px;
  }

  .sor {
    gap: 10px;
    min-block-size: 58px;
    padding-block: 12px;
    padding-inline: 20px;
    border-radius: 15px;
    background: var(--ters);
    color: var(--sofra);
    font-size: 18px;
    font-weight: 750;
    line-height: 1.25;
  }

  .sor:active {
    transform: scale(0.985);
    opacity: 0.92;
  }

  .serbest {
    gap: 6px;
    min-block-size: 48px;
    padding-block: 10px;
    padding-inline: 4px;
    border-radius: 12px;
    background: var(--saydam);
    color: color-mix(in srgb, var(--ters) 92%, var(--saydam));
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.35;
  }

  .serbest:active {
    background: var(--sofra-cizgi);
    color: var(--sofra);
  }

  .serbest :global(svg) {
    flex: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    button {
      transition:
        background-color 150ms ease,
        transform 150ms ease;
    }
  }
</style>
