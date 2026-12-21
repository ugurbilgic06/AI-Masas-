<script lang="ts">
  // Ana sayfada şef ön planda: hareketli yüz, günün saatine göre bir soru, büyük "Şefe sor" (sesle ne pişireceğini
  // birlikte seçme) ve altında kendi yemeğini şefle pişirme yolu.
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

  /** Günün saatine göre şefin sorusu (cihazın yerel saati). */
  function soru(saat: number) {
    if (saat >= 5 && saat < 11) return t("Günaydın! Kahvaltıya ne yapalım?");
    if (saat >= 11 && saat < 16) return t("Öğlene ne pişirelim?");
    if (saat >= 16 && saat < 21) return t("Akşama ne pişirelim?");
    return t("Gece acıktın mı? Hafif bir şey bulalım.");
  }

  const baslik = $derived(soru(new Date().getHours()));
  const aciklama = $derived(
    dolapSayisi > 0
      ? t("Ne canın çektiğini söyle, birlikte seçelim. Dolabındaki {0} malzemeye de bakarım.", dolapSayisi)
      : t("Ne canın çektiğini söyle, birlikte seçelim."),
  );
</script>

<section class="sef-sahnesi" aria-labelledby="sef-sahnesi-baslik">
  <div class="sahne">
    <SefYuzu {sef} boyut={92} hareketli />
    <div class="kim">
      <span class="etiket">{sef.ad} · {sef.unvan()}</span>
      <h2 id="sef-sahnesi-baslik" class="h2">{baslik}</h2>
    </div>
  </div>

  <p class="aciklama">{aciklama}</p>

  <button class="dugme sor" onclick={sorBaslat}>
    <Simge ad="mik" boyut={24} kalinlik={2} />
    <span>{t("Şefe sor")}</span>
  </button>

  <button class="kendi" onclick={serbestBaslat}>
    <span class="kendi-metin">
      <span class="kendi-baslik">{t("Kendi yemeğin")}</span>
      <span class="kendi-alt">{t("Ne pişirdiğini söyle, şef yanında olsun.")}</span>
    </span>
    <Simge ad="ileri" boyut={19} kalinlik={2} />
  </button>
</section>

<style>
  .sef-sahnesi {
    display: grid;
    gap: 14px;
    margin-block: 8px 26px;
    margin-inline: var(--kenar);
    padding: 20px 18px 10px;
    border: 1px solid var(--cizgi);
    border-radius: 22px;
    background: var(--porselen);
  }

  .sahne {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .kim {
    display: grid;
    gap: 6px;
    min-width: 0;
  }

  .kim .h2 {
    margin: 0;
    font-size: clamp(23px, 6.2vw, 29px);
  }

  .aciklama {
    margin: 0;
    color: var(--ikincil);
    font-size: 15.5px;
    line-height: 1.45;
  }

  .sor {
    min-height: 62px;
    font-size: 18px;
  }

  .kendi {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    padding-block: 10px;
    padding-inline: 2px;
    border: 0;
    border-block-start: 1px solid var(--cizgi);
    background: var(--saydam);
    color: var(--murekkep);
    text-align: start;
  }

  .kendi:active {
    opacity: 0.7;
  }

  .kendi-metin {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  .kendi-baslik {
    font-size: 16px;
    font-weight: 700;
  }

  .kendi-alt {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
  }

  .kendi :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }
</style>
