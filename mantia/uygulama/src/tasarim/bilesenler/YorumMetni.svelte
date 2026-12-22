<script lang="ts">
  // Rehberin anlattığı yorumun yazısı, bölüm bölüm: okuma sonunda kısaltılmış durur ve bir dokunuşla açılır, defterde
  // tamdır. Okuma sırasında sorulan konular asıl yorumun arkasına, sorunun kendisiyle gelir.
  import { t } from "../../dil/dil";
  import { bolumEtiketleri } from "../../icerik/dayanaklar";
  import { elBolgesi, konularaBol, type YorumBolumu } from "../../okuma/dayanak";
  import Dayanaklar from "./Dayanaklar.svelte";
  import ElCizimi from "./ElCizimi.svelte";
  import SekilKesiti from "./SekilKesiti.svelte";

  let {
    tur,
    bolumler,
    cizgiler = [],
    foto = null,
    kisa = false,
  }: {
    tur: string;
    bolumler: YorumBolumu[];
    /** I Ching atışları (etiketteki altıgram adları için). */
    cizgiler?: number[];
    /** Okumanın saklanan fotoğrafı (data: adresi): fincandaki şekillerin kesitleri buradan. */
    foto?: string | null;
    /** Uzunsa kısaltılmış başlar. */
    kisa?: boolean;
  } = $props();

  /** Bundan uzun yazı kısaltılır (px; .kapali yüksekliğinden belirgin uzun olsun ki açılan yer boşa çıkmasın). */
  const SINIR = 460;
  const gruplar = $derived(konularaBol(bolumler));
  let acik = $state(false);
  let boy = $state(0);
  const kapali = $derived(kisa && !acik && boy > SINIR);
</script>

<section class="yorum-metni">
  <div class={{ kapali }}>
    <div class="yazi" bind:clientHeight={boy}>
      {#each gruplar as g, i (i)}
        {#if g.konu}
          <header class="konu">
            <p class="ust-yazi">{t("You asked")}</p>
            <h2>{g.konu}</h2>
          </header>
        {/if}
        {#each g.bolumler as b, j (j)}
          {#if b.tip === "parca"}
            {const bolge = $derived(tur === "el" ? elBolgesi(b.yer) : null)}
            <article>
              <header>
                {#if bolge}<ElCizimi vurgu={bolge} boyut={50} sol={b.sol} />{:else if foto && b.kutu}<SekilKesiti {foto} kutu={b.kutu} boyut={58} />{/if}
                <div>
                  {#if b.baslik}<h3 class="h3">{b.baslik}</h3>{/if}
                  {#if b.anlam}<p class="anlam">{b.anlam}</p>{/if}
                  <Dayanaklar etiketler={bolumEtiketleri(tur, b, cizgiler)} />
                </div>
              </header>
              <p>{b.metin}</p>
            </article>
          {:else}
            <p class={b.tip}>{b.metin}</p>
          {/if}
        {/each}
      {/each}
    </div>
  </div>
  {#if kisa && boy > SINIR}
    <button class="bag" aria-expanded={acik} onclick={() => (acik = !acik)}>{acik ? t("Show less") : t("Read it all")}</button>
  {/if}
</section>

<style>
.yorum-metni {
  display: grid;
  justify-items: center;
  margin-top: 1.75rem;
}

.yorum-metni > div {
  width: 100%;
}

.kapali {
  max-height: 21rem;
  overflow: hidden;
  -webkit-mask-image: var(--solma);
  mask-image: var(--solma);
}

.yazi {
  display: grid;
  gap: 1.625rem;
  font-size: 1.0625rem;
  line-height: 1.62;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

.ilk {
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 430;
  line-height: 1.55;
  letter-spacing: -0.01em;
}

article {
  display: grid;
  gap: 0.6875rem;
}

article header {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}

article header > div {
  display: grid;
  flex: 1;
  gap: 0.4375rem;
  min-width: 0;
}

.anlam {
  margin-top: -0.1875rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
}

.son {
  padding-inline-start: 1rem;
  border-inline-start: 2px solid var(--vurgu-sinir);
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-style: italic;
  font-weight: 430;
  line-height: 1.5;
  letter-spacing: -0.01em;
}

.konu {
  display: grid;
  gap: 0.375rem;
  margin-top: 0.375rem;
  padding-top: 1.625rem;
  border-top: 1px solid var(--cizgi);
}

.konu h2 {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 500;
  line-height: 1.32;
  letter-spacing: -0.015em;
}
</style>
