<script lang="ts">
  // Harita ekranındaki yazılı portre, mühürlü bir mektuptur: kişinin haritasından, düz ve gündelik bir dille yazılmış kısa bir kişilik yazısı.
  // Başlık, giriş ve imza cümlesi herkese açıktır; beş bölümü Plus ve Pro açar. Bir kez yazılır, telefonda durur.
  import { t } from "../../dil/dil";
  import { aboneMi, benimHaritam, git, isaretAdi, portrem, portreYaz, satisMumkun } from "../../cekirdek/uygulama.svelte";
  import { buyukUclu } from "../../gok/kisi";
  import { ISARET_SEMBOL } from "../../gok/temel";
  import { portreEtiketleri } from "../../icerik/dayanaklar";
  import { portrePaylasimi } from "../../paylasim/icerik";
  import Dayanaklar from "./Dayanaklar.svelte";
  import PaylasimSatiri from "./PaylasimSatiri.svelte";
  import Acilir from "./Acilir.svelte";

  const p = $derived(portrem());
  /** Mektubun mumunda kişinin Güneş burcu basılıdır. */
  const muhur = $derived.by(() => {
    const k = benimHaritam();
    return k ? ISARET_SEMBOL[k.harita.cisimler.sun.isaret] : "";
  });
  let yaziliyor = $state(false);
  let hata = $state("");

  async function yaz() {
    if (yaziliyor) return;
    yaziliyor = true;
    hata = "";
    const r = await portreYaz();
    yaziliyor = false;
    if (!r.ok) hata = r.neden ?? "";
  }

  // Yeni abone: aynı portrenin bölümleri açılsın diye bir kez daha istenir (sunucu yeniden yazmaz, saklananı açar).
  let istendi = false;
  $effect(() => {
    if (!p || p.tam || !aboneMi() || istendi) return;
    istendi = true;
    void yaz();
  });

  function kartHazirla() {
    const k = benimHaritam();
    if (!p || !k) return Promise.resolve(null);
    const u = buyukUclu(k);
    return portrePaylasimi({ baslik: p.baslik, imza: p.imza, gunes: isaretAdi(u.gunes), ay: isaretAdi(u.ay), yukselen: u.yukselen ? isaretAdi(u.yukselen) : null });
  }
</script>

{#snippet mum()}<span class="mum isaret" aria-hidden="true">{muhur}</span>{/snippet}

<section class="bolum" aria-label={t("Your chart in words")} aria-busy={yaziliyor}>
  {#if p}
    <article class="portre acik yuzey">
      <h2 class="ust-yazi">{t("Your chart in words")}</h2>
      <h3 class="h2">{p.baslik}</h3>
      <p class="acilis">{p.acilis}</p>
      {#if p.tam}
        <div class="bolumler">
          {#each p.bolumler as b (b.id)}
            <Acilir baslik={b.baslik}>
              <div class="bolum-metni">
                <p>{b.metin}</p>
                <Dayanaklar etiketler={portreEtiketleri(b.dayanak)} />
              </div>
            </Acilir>
          {/each}
        </div>
      {:else if satisMumkun()}
        <ul class="kilitli">
          {#each p.bolumler as b (b.id)}<li><b>{b.baslik}</b><i aria-hidden="true"></i></li>{/each}
        </ul>
        <button class="dugme ikincil" onclick={() => git("abonelik")}>{t("Open all five chapters")}</button>
        <p class="kucuk-not orta">{t("Included with Mantia Plus and Pro.")}</p>
      {/if}
      <div class="son"><p class="imza">{p.imza}</p>{@render mum()}</div>
    </article>
    {#if hata}<p class="kucuk-not" role="alert">{hata}</p>{/if}
    {#key p.imza}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your portrait")} />{/key}
  {:else}
    <article class={["portre", "zarf", "yuzey", { davet: !yaziliyor, yaziliyor }]} role={yaziliyor ? "status" : undefined}>
      <svg class="kapak" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H100L52.5 32.4Q50 34 47.5 32.4Z" /></svg>
      {@render mum()}
      {#if yaziliyor}
        <h2 class="h2">{t("Your chart in words")}</h2>
        <p class="orta">{t("Writing your portrait. This takes about half a minute.")}</p>
        <div class="iskelet" aria-hidden="true"><i></i><i></i><i></i></div>
      {:else}
        <!-- Başlığa dokununca ne olduğu açılır. -->
        <div class="nedir">
          <Acilir>
            {#snippet baslik()}<span class="h2">{t("Your chart in words")}</span>{/snippet}
            <p>{t("A short portrait written only from your placements: what you need, how you love, how you work and where you trip over your own feet.")}</p>
          </Acilir>
        </div>
        <button class="dugme ikincil" onclick={yaz}>{t("Write my portrait")}</button>
        {#if hata}
          <p class="kucuk-not orta" role="alert">{hata}</p>
        {:else if satisMumkun() && !aboneMi()}
          <p class="kucuk-not orta">{t("The opening is free. Mantia Plus and Pro open all five chapters.")}</p>
        {/if}
      {/if}
    </article>
  {/if}
</section>

<style>
.portre {
  position: relative;
  display: grid;
  gap: 1rem;
  padding: 1.5rem 1.125rem;
}

.portre p {
  text-wrap: pretty;
}

/* Zarf: kapağı aşağı iner, ucunda kırmızı mum. */
.zarf {
  justify-items: center;
  overflow: hidden;
  padding-top: 0;
  padding-bottom: 1.125rem;
  text-align: center;
}

.kapak {
  width: calc(100% + 2.25rem);
  max-width: none;
  height: 4.5rem;
  margin-inline: -1.125rem;
  overflow: visible;
  filter: var(--nesne-golge);
}

.kapak path {
  fill: var(--beyaz);
  stroke: var(--cizgi);
  stroke-width: 0.6;
  vector-effect: non-scaling-stroke;
}

.mum {
  display: grid;
  flex: none;
  place-items: center;
  width: 3.75rem;
  height: 3.75rem;
  border-radius: 47% 53% 50% 50% / 52% 48% 53% 47%;
  background: var(--boncuk-kirmizi);
  box-shadow: var(--dugme-golge);
  color: var(--pirinc-isik);
  font-size: 1.875rem;
  line-height: 1;
}

.zarf .mum {
  z-index: 1;
  margin-top: -3.875rem;
}

.zarf .h2 {
  font-size: 1.75rem;
}

.zarf .dugme {
  width: auto;
  min-width: 60%;
}

.zarf .iskelet {
  width: 100%;
  padding-bottom: 1.25rem;
}

.zarf.yaziliyor .mum {
  animation: isinir 1.6s ease-in-out infinite alternate;
}

.nedir {
  width: 100%;
  margin-block: -0.75rem;
}

/* Başlık ortada, oku hemen yanında. */
.nedir :global(.acilir-dugme) {
  justify-content: center;
}

.nedir :global(.acilir-dugme .dolgu) {
  flex: 0 1 auto;
}

.acik {
  gap: 0.75rem;
}

.acilis {
  font-size: 1.125rem;
  line-height: 1.48;
}

.acilis,
.imza,
.bolum-metni {
  -webkit-user-select: text;
  user-select: text;
}

.bolumler {
  border-block: 1px solid var(--cizgi);
}

.bolumler :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.bolum-metni {
  display: grid;
  gap: 0.875rem;
  font-size: 1.0625rem;
  line-height: 1.52;
}

/* Kapalı bölüm: başlığı okunur, yazısının yeri silik bir satırdır. */
.kilitli {
  display: grid;
  gap: 0.875rem;
  padding-block: 0.875rem;
  border-top: 1px solid var(--cizgi);
}

.kilitli b {
  font-size: 1.0625rem;
  line-height: 1.3;
}

.kilitli i {
  display: block;
  height: 0.5rem;
  margin-top: 0.375rem;
  border-radius: 99px;
  background: var(--keten);
}

.kilitli li:nth-child(even) i {
  width: 72%;
}

.son {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 0.25rem;
}

.imza {
  flex: 1;
  min-width: 0;
  font-size: 1.3125rem;
  font-weight: 640;
  font-stretch: 92%;
  line-height: 1.25;
  letter-spacing: -0.014em;
}

.portre .orta {
  margin-top: -0.25rem;
  text-align: center;
}

@keyframes isinir {
  to {
    transform: scale(1.07);
  }
}
</style>
