<script lang="ts">
  // Harita ekranındaki yazılı portre: kişinin haritasından, düz ve gündelik bir dille yazılmış kısa bir kişilik yazısı.
  // Başlık, giriş ve imza cümlesi herkese açıktır; beş bölümü Plus ve Pro açar. Bir kez yazılır, telefonda durur.
  import { t } from "../../dil/dil";
  import { aboneMi, benimHaritam, git, isaretAdi, portrem, portreYaz, satisMumkun } from "../../cekirdek/uygulama.svelte";
  import { buyukUclu } from "../../gok/kisi";
  import { portreEtiketleri } from "../../icerik/dayanaklar";
  import { portrePaylasimi } from "../../paylasim/icerik";
  import Dayanaklar from "./Dayanaklar.svelte";
  import PaylasimSatiri from "./PaylasimSatiri.svelte";
  import Simge from "./Simge.svelte";

  const p = $derived(portrem());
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

<section class="bolum" aria-busy={yaziliyor}>
  <div class="bolum-baslik"><h2>{t("Your chart in words")}</h2></div>

  {#if p}
    <article class="portre">
      <h3 class="h2">{p.baslik}</h3>
      <p class="acilis">{p.acilis}</p>
      {#if p.tam}
        {#each p.bolumler as b, i (b.id)}
          <details open={i === 0}>
            <summary><h4>{b.baslik}</h4><Simge ad="asagi" boyut={20} /></summary>
            <div class="bolum-metni">
              <p>{b.metin}</p>
              <Dayanaklar etiketler={portreEtiketleri(b.dayanak)} />
            </div>
          </details>
        {/each}
      {:else if satisMumkun()}
        <ul class="kilitli">
          {#each p.bolumler as b (b.id)}<li>{b.baslik}<Simge ad="kilit" boyut={17} /></li>{/each}
        </ul>
        <button class="dugme" onclick={() => git("abonelik")}>{t("Open all five chapters")}</button>
        <p class="kucuk-not orta">{t("Included with Mantia Plus and Pro.")}</p>
      {/if}
      <p class="imza">{p.imza}</p>
    </article>
    {#if hata}<p class="kucuk-not" role="alert">{hata}</p>{/if}
    {#key p.imza}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your portrait")} />{/key}
  {:else if yaziliyor}
    <article class="portre" role="status">
      <p class="yaziliyor">{t("Writing your portrait. This takes about half a minute.")}</p>
      <div class="iskelet" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="iskelet" aria-hidden="true"><i></i><i></i><i></i></div>
    </article>
  {:else}
    <article class="portre davet">
      <p>{t("A short portrait written only from your placements: what you need, how you love, how you work and where you trip over your own feet.")}</p>
      <button class="dugme" onclick={yaz}>{t("Write my portrait")}</button>
      {#if hata}
        <p class="kucuk-not orta" role="alert">{hata}</p>
      {:else if satisMumkun() && !aboneMi()}
        <p class="kucuk-not orta">{t("The opening is free. Mantia Plus and Pro open all five chapters.")}</p>
      {/if}
    </article>
  {/if}
</section>

<style>
/* Harita ekranındaki kâğıdın üstüne yazılır, kendi kutusu yoktur. */
.portre {
  display: grid;
  gap: 1rem;
}

.portre p {
  text-wrap: pretty;
}

.acilis {
  font-size: 1.1875rem;
  line-height: 1.48;
  letter-spacing: -0.008em;
}

.acilis,
.imza,
.bolum-metni {
  -webkit-user-select: text;
  user-select: text;
}

details {
  border-top: 1px solid var(--cizgi);
}

.acilis + details {
  margin-top: 0.25rem;
}

details + details {
  margin-top: -1rem;
}

summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 3.375rem;
  padding-block: 0.75rem;
  cursor: pointer;
  list-style: none;
}

summary::-webkit-details-marker {
  display: none;
}

summary:focus-visible {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

summary h4 {
  min-width: 0;
  font-size: 1.1875rem;
  font-weight: 680;
  line-height: 1.28;
  letter-spacing: -0.012em;
  text-wrap: balance;
}

summary > :global(svg) {
  color: var(--ikincil);
  transition: transform 0.2s var(--egri);
}

details[open] summary > :global(svg) {
  transform: rotate(180deg);
}

.bolum-metni {
  display: grid;
  gap: 0.875rem;
  padding-bottom: 1.25rem;
  font-size: 1.0625rem;
  line-height: 1.52;
}

.kilitli {
  display: grid;
  border-top: 1px solid var(--cizgi);
}

.kilitli li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 3rem;
  padding-block: 0.625rem;
  color: var(--ikincil);
  font-size: 1.0625rem;
  font-weight: 620;
  line-height: 1.3;
}

.kilitli li + li {
  border-top: 1px solid var(--cizgi);
}

.imza {
  padding-top: 1rem;
  border-top: 2px solid var(--murekkep);
  font-size: 1.375rem;
  font-weight: 640;
  font-stretch: 92%;
  line-height: 1.25;
  letter-spacing: -0.014em;
}

.yaziliyor,
.davet > p:first-child {
  font-size: 1.0625rem;
  line-height: 1.55;
}

.portre .orta {
  margin-top: -0.375rem;
  text-align: center;
}
</style>
