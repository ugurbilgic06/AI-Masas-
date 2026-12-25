<script lang="ts">
  // Önündeki yıl (Harita'dan açılır): yavaş transitler, Jüpiter ve Satürn'ün evleri ve tutulmalar ay ay, kesin günleriyle.
  // Satıra dokununca kısa açıklaması açılır. Ne olacağını değil, hangi temanın öne çıktığını yazar. Hesap telefonda belirgin
  // sürer: ekran önce çizilir.
  import { onMount } from "svelte";
  import { t } from "../dil/dil";
  import { tarih } from "../dil/tarih";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { benimHaritam, geri, isaretAdi } from "../cekirdek/uygulama.svelte";
  import { CISIM_SEMBOL } from "../gok/temel";
  import type { Tutulma } from "../gok/gunluk";
  import { hazirYil, yilTakvimim, type YilOlayi, type YilTakvimi } from "../gok/yil";
  import { cisimAdi, transitCumlesi } from "../icerik/anlamlar";
  import { evAlani, gezegenAlani } from "../icerik/harita-anlamlari";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const k = benimHaritam();
  let takvim = $state.raw<YilTakvimi | null>(k && hazirYil(k.harita));
  let acik = $state("");

  onMount(() => {
    if (!k || takvim) return;
    const z = window.setTimeout(() => (takvim = yilTakvimim(k.harita)), 60);
    return () => clearTimeout(z);
  });

  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const tutulmaYazi = (x: Tutulma) => (x.tur === "solar" ? t("{0} solar eclipse", t(bas(x.cesit))) : t("{0} lunar eclipse", t(bas(x.cesit))));
  const gunler = (d: Date[]) => d.map((x) => tarihYaz(x.getTime())).join(", ");

  /** Satırın başlığı, günü ve teması; açılınca görünen açıklama ([ad, anlam]). */
  function yazi(o: YilOlayi): { baslik: string; alt: string[]; acilan: [string, string][]; not?: string } {
    if (o.tur === "transit") {
      const { transit, natal, tur, anlar } = o.yt;
      const c = transitCumlesi(transit, natal, tur);
      return {
        baslik: c.baslik,
        alt: [gunler(o.gunler), c.tema],
        acilan: [[cisimAdi(transit), gezegenAlani(transit)], [cisimAdi(natal), c.tema]],
        ...(anlar.length > 1 ? { not: t("Exact: {0}", anlar.map((d) => `${tarihYaz(d.getTime())} ${d.getFullYear()}`).join(" · ")) } : {}),
      };
    }
    if (o.tur === "ev")
      return {
        baslik: t("{0} enters your house {1}", cisimAdi(o.cisim), o.ev),
        alt: [gunler([o.an]), evAlani(o.ev)],
        acilan: [[cisimAdi(o.cisim), gezegenAlani(o.cisim)]],
      };
    return {
      baslik: t("{0} in {1}", tutulmaYazi(o.tutulma), isaretAdi(o.tutulma.isaret)),
      alt: [gunler([o.an]), ...(o.ev ? [evAlani(o.ev)] : [])],
      acilan: [],
      not: t("Eclipses are traditionally read as a time to close one chapter and open another."),
    };
  }
</script>

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geri}><Simge ad="geri" /></button>
    <span class="ust-baslik" {@attach sigdir()}>{t("Your year ahead")}</span>
    <span class="ikon-dugme" aria-hidden="true"></span>
  </header>

  <div class="icerik">
    {#if !k}
      <p class="kucuk-not">{t("Add your birth details first.")}</p>
    {:else}
      <p class="tanitim">{t("The slow planets and eclipses on your chart, month by month. These are themes to reflect on, not predictions.")}</p>
      {#if k.saatBilinmiyor}
        <p class="kucuk-not">{t("Birth time unknown: houses and the rising sign aren't shown. Add your time to see them.")}</p>
      {/if}

      {#if !takvim}
        <div class="iskelet bolum" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="iskelet bolum" aria-hidden="true"><i></i><i></i><i></i></div>
      {:else}
        {#if takvim.simdi.length}
          <section class="bolum">
            <h2 class="ay-adi">{t("Now")}</h2>
            <ul class="cizgili">
              {#each takvim.simdi as x (x.cisim)}
                <li>
                  <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[x.cisim]}</span>
                  <span class="dolgu"><b>{cisimAdi(x.cisim)}</b><small>{t("House {0}: {1}", x.ev, evAlani(x.ev))}</small></span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}

        {#each takvim.aylar as a (a.bas.getTime())}
          <section class={["bolum", { sakin: !a.olaylar.length }]}>
            <h2 class="ay-adi">{tarih(a.bas, { month: "long", year: "numeric" })}</h2>
            {#if a.olaylar.length}
              <ul class="cizgili">
                {#each a.olaylar as o, i (i)}
                  {const y = $derived(yazi(o))}
                  {const no = $derived(`${a.bas.getTime()}-${i}`)}
                  <li>
                    <button class="olay" aria-expanded={acik === no} onclick={() => (acik = acik === no ? "" : no)}>
                      {#if o.tur === "tutulma"}
                        <span class="im" aria-hidden="true"><Simge ad={o.tutulma.tur === "solar" ? "gunes" : "ay"} boyut={20} /></span>
                      {:else}
                        <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[o.tur === "ev" ? o.cisim : o.yt.transit]}</span>
                      {/if}
                      <span class="dolgu"><b>{y.baslik}</b><small class="ayrik">{#each y.alt as x (x)}<span>{x}</span>{/each}</small></span>
                      <span class={["ok", { don: acik === no }]} aria-hidden="true"><Simge ad="asagi" boyut={16} /></span>
                    </button>
                    {#if acik === no}
                      <div class="acilan">
                        {#each y.acilan as [ad, anlam], j (j)}<p><b>{ad}</b> {anlam}</p>{/each}
                        {#if y.not}<p class="not">{y.not}</p>{/if}
                      </div>
                    {/if}
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="bos-ay">{t("A quiet month, no exact dates.")}</p>
            {/if}
          </section>
        {/each}
        <p class="eglence-notu">{t("Mantia is for reflection and entertainment. Astrology describes possibilities, not certainties.")}</p>
      {/if}
    {/if}
  </div>
</div>

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.tanitim {
  margin-top: 0.25rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.ay-adi {
  margin-bottom: 0.625rem;
  font-size: 1.5rem;
  font-weight: 660;
  font-stretch: 90%;
  line-height: 1.2;
  letter-spacing: -0.018em;
}

/* Sakin ay tek satırdır: adı ve notu yan yana. */
.sakin {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.875rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--serit);
}

.sakin .ay-adi {
  margin-bottom: 0;
}

.sakin + .sakin {
  margin-top: 0.75rem;
}

.bolum:not(.sakin) + .sakin {
  margin-top: 1.25rem;
  padding-top: 0;
  border-top: 0;
}

.cizgili > li:has(.olay) {
  display: block;
  padding: 0;
}

.olay {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  width: 100%;
  padding-block: 0.8125rem;
  text-align: start;
}

.ok {
  flex: none;
  margin-top: 0.1875rem;
  color: var(--ikincil);
  transition: transform var(--hizli) var(--egri);
}

.ok.don {
  transform: rotate(180deg);
}

.acilan {
  display: grid;
  gap: 0.375rem;
  padding-bottom: 1.125rem;
  padding-inline-start: 2.375rem;
  line-height: 1.5;
}

.acilan b {
  margin-inline-end: 0.25rem;
  font-size: 1rem;
}

.acilan .not,
.bos-ay {
  color: var(--ikincil);
}
</style>
