<script lang="ts">
  // Rehberin o an anlattığı bölüm, canlı okumanın alt sayfasında: el falında avuç çizimi, fincanda şeklin fotoğraftaki
  // kesiti, ötekilerde dayandığı kart, çizgi, gezegen ya da sayı; ilk izlenimde ve kapanışta sözün kendisi. Metnin tamamı
  // okuma sonunda ve defterde durur.
  import { dil, t } from "../../dil/dil";
  import { bolumEtiketleri } from "../../icerik/dayanaklar";
  import { elBolgesi, type Kutu, type YorumBolumu } from "../../okuma/dayanak";
  import Dayanaklar from "./Dayanaklar.svelte";
  import ElCizimi from "./ElCizimi.svelte";
  import SekilKesiti from "./SekilKesiti.svelte";

  let {
    tur,
    bolum,
    cizgiler = [],
    foto = null,
    kutu = null,
    kaydedildi = false,
  }: {
    tur: string;
    bolum: YorumBolumu;
    /** I Ching atışları (etiketteki altıgram adları için). */
    cizgiler?: number[];
    /** Fincanın net fotoğrafı (base64) ve anlatılan şeklin ondaki kutusu. */
    foto?: string | null;
    kutu?: Kutu | null;
    /** Yorum deftere yazıldı: kapanışın altında söylenir. */
    kaydedildi?: boolean;
  } = $props();

  /** Metnin ilk cümlesi (kişinin dilinin kurallarıyla; eski WebView'de metnin kendisi, stil üç satırda keser). */
  function ilkCumle(metin: string): string {
    try {
      for (const { segment } of new Intl.Segmenter(dil(), { granularity: "sentence" }).segment(metin)) if (segment.trim()) return segment.trim();
    } catch {}
    return metin;
  }

  const bolge = $derived(tur === "el" ? elBolgesi(bolum.yer) : null);
  const ust = $derived(bolum.konu ? t("You asked") : bolum.tip === "ilk" ? t("At first glance") : bolum.tip === "son" ? t("One last thing") : "");
</script>

<div class={["yorum-karti", bolum.tip]}>
  {#if bolge}<ElCizimi vurgu={bolge} boyut={74} sol={bolum.sol} />{:else if foto && kutu}<SekilKesiti foto={`data:image/jpeg;base64,${foto}`} {kutu} boyut={78} />{/if}
  <div class="yazi" aria-live="polite">
    {#if ust}<p class="ust-yazi">{ust}</p>{/if}
    {#if bolum.tip === "parca"}
      {#if bolum.baslik}<h2>{bolum.baslik}</h2>{/if}
      {#if bolum.anlam}<p class="anlam">{bolum.anlam}</p>{/if}
      <Dayanaklar etiketler={bolumEtiketleri(tur, bolum, cizgiler)} />
    {:else}
      {#if bolum.tip === "ilk" && bolum.konu}<h2 class="konu">{bolum.konu}</h2>{/if}
      <p class="soz">{bolum.tip === "ilk" ? ilkCumle(bolum.metin) : bolum.metin}</p>
      {#if bolum.tip === "son" && kaydedildi}<p class="kaydedildi">{t("Your reading is saved. Ask anything else, or tap Finish.")}</p>{/if}
    {/if}
  </div>
</div>

<style>
.yorum-karti {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-top: 0.75rem;
}

.yazi {
  display: grid;
  flex: 1;
  gap: 0.4375rem;
  min-width: 0;
}

h2 {
  display: -webkit-box;
  overflow: hidden;
  font-family: var(--baslik);
  font-size: clamp(1.5rem, 7.2vw, 2rem);
  font-weight: 660;
  font-stretch: 90%;
  line-height: 1.1;
  letter-spacing: -0.022em;
  text-wrap: balance;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

h2.konu {
  font-size: 1.1875rem;
  line-height: 1.25;
  letter-spacing: -0.01em;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.anlam {
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.4;
  text-wrap: pretty;
}

.soz {
  display: -webkit-box;
  overflow: hidden;
  font-family: var(--baslik);
  font-size: clamp(1.25rem, 5.7vw, 1.625rem);
  font-weight: 620;
  font-stretch: 93%;
  line-height: 1.25;
  letter-spacing: -0.014em;
  text-wrap: pretty;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  line-clamp: 4;
}

.kaydedildi {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
  text-wrap: pretty;
}
</style>
