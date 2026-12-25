<script lang="ts">
  // Gök takvimi: önümüzdeki yeni aylar, dolunaylar, tutulmalar ve Güneş dönüşü koparma takvim yaprakları gibi yan yana.
  // Yaprağa dokununca o gün öne gelir; seçilen gün ya da on iki ayın hepsi telefonun takvimine eklenir.
  import { untrack } from "svelte";
  import { t } from "../../dil/dil";
  import { tarih } from "../../dil/tarih";
  import { benimHaritam, bugunTarih, gokGunuYazisi, takvimeEkle, ui } from "../../cekirdek/uygulama.svelte";
  import { gokGunleri, type GokGunu } from "../../cekirdek/takvim";
  import { CISIM_SEMBOL } from "../../gok/temel";
  import AyEvresi from "./AyEvresi.svelte";

  let gunler = $state.raw<GokGunu[]>([]);
  let no = $state(0);
  let mesgul = $state(false);
  // Gün başından hesaplanır: bugünün olayı saati geçse de durur, gün dönünce takvim ilerler. Hesap onlarca milisaniye
  // sürer: ekran çizildikten sonra yapılır.
  const gun = $derived(bugunTarih(new Date(ui.an)));
  $effect(() => {
    void gun;
    const z = setTimeout(() => {
      gunler = gokGunleri(new Date(new Date(untrack(() => ui.an)).setHours(0, 0, 0, 0)), benimHaritam()?.harita);
      no = 0;
    }, 60);
    return () => clearTimeout(z);
  });
  const secili = $derived(gunler[no]);
  const yazi = $derived(secili && gokGunuYazisi(secili));

  async function ekle(liste: GokGunu[]) {
    if (mesgul) return;
    mesgul = true;
    await takvimeEkle(liste);
    mesgul = false;
  }

  function sec(e: Event, i: number) {
    no = i;
    (e.currentTarget as Element).scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
</script>

<section class="gok-takvimi">
  <h2 class="h3" id="gok-takvimi">{t("Sky calendar")}</h2>
  <div class="yapraklar" role="radiogroup" aria-labelledby="gok-takvimi">
    {#each gunler as g, i (g.tur + g.an.getTime())}
      <button class={["yaprak", { sec: i === no }]} role="radio" aria-checked={i === no} aria-label={`${tarih(g.an, { month: "long", day: "numeric" })}: ${gokGunuYazisi(g).ad}`} onclick={(e) => sec(e, i)}>
        <span class="ay">{tarih(g.an, { month: "short" })}</span>
        <b>{g.an.getDate()}</b>
        <span class={["cisim", { tutulma: g.tutulma }]}>
          {#if g.tur === "donus"}<span class="isaret gunes">{CISIM_SEMBOL.sun}</span>{:else}<AyEvresi aci={g.tur === "new" ? 0 : 180} aydinlik={g.tur === "new" ? 0 : 1} boyut={26} />{/if}
        </span>
      </button>
    {:else}
      <!-- Hesap sürerken yerleri boş durur, sayfa zıplamaz. -->
      {#each [0, 1, 2, 3, 4] as i (i)}<span class="yaprak bos"></span>{/each}
    {/each}
  </div>
  <div class="secilen" aria-live="polite">
    {#if yazi}<b>{yazi.ad}</b><p>{yazi.anlam}</p>{/if}
  </div>
  <div class="eylem">
    <button class="dugme ince" disabled={!secili || mesgul} onclick={() => ekle([secili])}>{t("Add to calendar")}</button>
    <button class="bag" disabled={!secili || mesgul} onclick={() => ekle(gunler)}>{t("Add all 12 months")}</button>
  </div>
</section>

<style>
.gok-takvimi {
  margin-top: 2.25rem;
}

.yapraklar {
  display: flex;
  gap: 0.75rem;
  margin: 0.25rem calc(-1 * var(--kenar)) 0;
  padding: 0.75rem var(--kenar) 1.5rem;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

.yapraklar::-webkit-scrollbar {
  display: none;
}

/* Koparma takvim yaprağı: üstünde kırmızı ay şeridi, ortasında gün, altında o günün Ay'ı. */
.yaprak {
  display: grid;
  flex: 0 0 4.375rem;
  grid-template-rows: auto auto 1fr;
  justify-items: center;
  height: 7rem;
  overflow: hidden;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
  text-align: center;
  transition:
    transform 240ms var(--egri),
    box-shadow 240ms var(--egri);
}

.yaprak.sec {
  box-shadow: var(--yuksek-golge);
  transform: translateY(-8px) rotate(-1.5deg);
}

.yaprak:not(:disabled, .sec, .bos):active {
  box-shadow: var(--basili-golge);
  transform: translateY(2px);
  opacity: 1;
}

.bos {
  opacity: 0.5;
}

.ay {
  width: 100%;
  padding: 0.1875rem 0.25rem;
  background: var(--soluk);
  color: var(--ters);
  font-size: 0.875rem;
  font-weight: 680;
  line-height: 1.25;
  white-space: nowrap;
}

.sec .ay {
  background: var(--marka-isik);
}

.yaprak b {
  padding-top: 0.25rem;
  font-family: var(--baslik);
  font-size: 1.875rem;
  font-weight: 700;
  font-stretch: 86%;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.cisim {
  display: grid;
  align-self: center;
  place-items: center;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
}

/* Tutulma gününde Ay'ın çevresinde ince halka. */
.tutulma {
  outline: 2px solid var(--vurgu);
  outline-offset: -2px;
}

.gunes {
  color: var(--vurgu-yazi);
  font-size: 1.625rem;
}

.secilen {
  min-height: 5.75rem;
}

.secilen b {
  display: block;
  font-size: 1.1875rem;
  font-weight: 690;
  line-height: 1.3;
}

.secilen p {
  max-width: 44ch;
  margin-top: 0.125rem;
  color: var(--ikincil);
  line-height: 1.4;
  text-wrap: pretty;
}

.eylem {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
  margin-top: 0.75rem;
}
</style>
