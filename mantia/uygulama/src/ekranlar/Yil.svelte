<script lang="ts">
  // Önündeki yıl (Harita'dan açılır): yavaş transitler, Jüpiter ve Satürn'ün evleri ve tutulmalar ay ay, kesin günleriyle.
  // Yıl porselen bir tabaktır: aylar kenarında, her ayın en ağır olayı kendi diliminde. Dokunulan ayın olayları altta yazar,
  // satıra dokununca kısa açıklaması açılır. Ne olacağını değil, hangi temanın öne çıktığını yazar. Hesap telefonda belirgin
  // sürer: ekran önce çizilir.
  import { onMount } from "svelte";
  import { t } from "../dil/dil";
  import { kisaAy, tarih } from "../dil/tarih";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { benimHaritam, geri, git } from "../cekirdek/uygulama.svelte";
  import { CISIM_SEMBOL } from "../gok/temel";
  import { hazirYil, olayAgirligi, yilTakvimim, type YilOlayi, type YilTakvimi } from "../gok/yil";
  import { cisimAdi, transitCumlesi } from "../icerik/anlamlar";
  import { evAlani, gezegenAlani } from "../icerik/harita-anlamlari";
  import { tutulmaAdi } from "../icerik/gok-olaylari";
  import Acilir from "../tasarim/bilesenler/Acilir.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TutulmaCizimi from "../tasarim/bilesenler/TutulmaCizimi.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const k = benimHaritam();
  let takvim = $state.raw<YilTakvimi | null>(k && hazirYil(k.harita));

  onMount(() => {
    if (!k || takvim) return;
    let acik = true;
    const z = window.setTimeout(async () => {
      const y = await yilTakvimim(k.harita);
      if (acik) takvim = y;
    }, 60);
    return () => {
      acik = false;
      clearTimeout(z);
    };
  });

  /** Seçili ay; başta içinde olay olan ilk ay. */
  let secilen = $state<number | null>(null);
  const no = $derived(secilen ?? Math.max(0, takvim?.aylar.findIndex((a) => a.olaylar.length) ?? 0));
  const ay = $derived(takvim?.aylar[no]);

  // Tabaktaki yer: aylar tepeden başlar, saat yönünde döner. Koordinatlar tabağın yarıçapının yüzdesidir.
  const dilim = $derived(360 / (takvim?.aylar.length ?? 12));
  const yer = (derece: number, r: number) => ({ x: Math.sin((derece * Math.PI) / 180) * r, y: -Math.cos((derece * Math.PI) / 180) * r });
  const konum = (derece: number, r: number) => {
    const n = yer(derece, r);
    return `left: ${(50 + n.x / 2).toFixed(2)}%; top: ${(50 + n.y / 2).toFixed(2)}%`;
  };
  /** Her dilimin ortasında ayın en ağır olayı durur; kalanların sayısı içerisinde yazar. */
  const isaretler = $derived(
    (takvim?.aylar ?? []).flatMap((a, i) => (a.olaylar.length ? [{ o: a.olaylar.reduce((x, y) => (olayAgirligi(y) > olayAgirligi(x) ? y : x)), i, kalan: a.olaylar.length - 1 }] : [])),
  );
  const bugun = new Date();
  const bugunDerece = $derived(((bugun.getDate() - 0.5) / new Date(bugun.getFullYear(), bugun.getMonth() + 1, 0).getDate() - 0.5) * dilim);
  const YAPRAK = Array.from({ length: 36 }, (_, i) => i * 10);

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
        ...(anlar.length > 1 ? { not: t("Exact: {0}", anlar.map((d) => tarih(d, { day: "numeric", month: "long", year: "numeric" })).join(" · ")) } : {}),
      };
    }
    if (o.tur === "ev")
      return {
        baslik: t("{0} enters your house {1}", cisimAdi(o.cisim), o.ev),
        alt: [gunler([o.an]), evAlani(o.ev)],
        acilan: [[cisimAdi(o.cisim), gezegenAlani(o.cisim)]],
      };
    return {
      baslik: tutulmaAdi(o.tutulma),
      alt: [gunler([o.an]), ...(o.ev ? [evAlani(o.ev)] : [])],
      acilan: [],
      not: t("Eclipses are traditionally read as a time to close one chapter and open another."),
    };
  }
</script>

{#snippet boya()}
  {#each YAPRAK as a, i (a)}
    <path class={i % 2 ? "kirmizi" : "mavi"} d="M0 -96.5C2.1 -93.4 2.1 -90.4 0 -87.6C-2.1 -90.4 -2.1 -93.4 0 -96.5Z" transform={`rotate(${a})`} />
  {/each}
  <circle r="84.5" class="cizgi ince" />
  <circle r="65" class="cizgi" />
{/snippet}

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geri}><Simge ad="geri" /></button>
    <h1 class="ust-baslik" {@attach sigdir()}>{t("Your year ahead")}</h1>
    <span class="ikon-dugme" aria-hidden="true"></span>
  </header>

  <div class="icerik">
    {#if !k}
      <div class="tabak" aria-hidden="true">
        <div class="oyuk"></div>
        <svg viewBox="-100 -100 200 200">{@render boya()}</svg>
      </div>
      <p class="bilgi-yok h3">{t("Add your birth details first.")}</p>
      <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
    {:else}
      {#if !takvim || !ay}
        <div class="tabak bos" aria-busy="true"><div class="oyuk"></div></div>
      {:else}
        <div class="tabak" role="radiogroup" aria-label={t("Your year ahead")}>
          <div class="oyuk" aria-hidden="true"></div>
          <svg viewBox="-100 -100 200 200" aria-hidden="true">
            {@render boya()}
            {#each takvim.aylar as a, i (a.bas.getTime())}
              {const p = $derived([yer((i - 0.5) * dilim, 65), yer((i - 0.5) * dilim, 31)])}
              <path class="cizgi ince" d={`M${p[0].x} ${p[0].y}L${p[1].x} ${p[1].y}`} />
            {/each}
            <g class="dilim" style:transform={`rotate(${no * dilim}deg)`}>
              <path d={(() => {
                const [a, b, c, d] = [yer(-dilim / 2, 65), yer(dilim / 2, 65), yer(dilim / 2, 31), yer(-dilim / 2, 31)];
                return `M${a.x} ${a.y}A65 65 0 0 1 ${b.x} ${b.y}L${c.x} ${c.y}A31 31 0 0 0 ${d.x} ${d.y}Z`;
              })()} />
            </g>
          </svg>
          {#each isaretler as n (n.i)}
            <span class={["olay-im", "isaret", { sec: n.i === no }]} style={konum(n.i * dilim, 53)} aria-hidden="true">
              {#if n.o.tur === "tutulma"}<TutulmaCizimi x={n.o.tutulma} />{:else}{CISIM_SEMBOL[n.o.tur === "ev" ? n.o.cisim : n.o.yt.transit]}{/if}
            </span>
            {#if n.kalan}<span class="kalan" style={konum(n.i * dilim, 37.5)} aria-hidden="true">+{n.kalan}</span>{/if}
          {/each}
          {#each takvim.aylar as a, i (a.bas.getTime())}
            <button role="radio" aria-checked={i === no} aria-label={tarih(a.bas, { month: "long", year: "numeric" })} class={["ay-dugme", { sec: i === no, dolu: a.olaylar.length }]} style={konum(i * dilim, 75)} onclick={() => (secilen = i)}>
              <span>{kisaAy(a.bas)}</span>
            </button>
          {/each}
          <p class="orta" aria-hidden="true">
            {#key no}<b {@attach sigdir()}>{kisaAy(ay.bas)}</b>{/key}
            <span>{ay.bas.getFullYear()}</span>
          </p>
          <i class="bugun" style={konum(bugunDerece, 65)} aria-hidden="true"></i>
        </div>

        <section class="ayin" aria-live="polite">
          {#key no}
            <div class="giris">
              <h2 class="yalniz-okuyucu">{tarih(ay.bas, { month: "long", year: "numeric" })}</h2>
              {#if ay.olaylar.length}
                <div class="olaylar yuzey">
                  {#each ay.olaylar as o, i (i)}
                    {const y = $derived(yazi(o))}
                    <Acilir>
                      {#snippet baslik()}<span class="olay"><small>{y.alt[0]}</small><b>{y.baslik}</b></span>{/snippet}
                      <div class="acilan">
                        {#if o.tur !== "transit" && y.alt[1]}<p>{y.alt[1]}</p>{/if}
                        {#each y.acilan as [ad, anlam], j (j)}<p><b>{ad}</b> {anlam}</p>{/each}
                        {#if y.not}<p class="not">{y.not}</p>{/if}
                      </div>
                    </Acilir>
                  {/each}
                </div>
              {:else}
                <p class="bos-ay">{t("A quiet month, no exact dates.")}</p>
              {/if}
            </div>
          {/key}
        </section>

        <div class="ekler">
          {#if takvim.simdi.length}
            <Acilir baslik={t("Now")}>
              <div class="acilan">
                {#each takvim.simdi as x (x.cisim)}<p><b>{cisimAdi(x.cisim)}</b> {t("House {0}: {1}", x.ev, evAlani(x.ev))}</p>{/each}
              </div>
            </Acilir>
          {/if}
          <Acilir baslik={t("More")}><p class="acilan">{t("The slow planets and eclipses on your chart, month by month. These are themes to reflect on, not predictions.")}</p></Acilir>
        </div>
        {#if k.saatBilinmiyor}
          <p class="kucuk-not">{t("Birth time unknown: houses and the rising sign aren't shown. Add your time to see them.")}</p>
        {/if}
        <p class="eglence-notu">{t("Mantia is for reflection and entertainment. Astrology describes possibilities, not certainties.")}</p>
      {/if}
    {/if}
  </div>
</div>

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

/* Yılın tabağı: iki görünümde de porselendir, boyası levha mürekkebidir. */
.tabak {
  position: relative;
  width: min(100%, 24rem);
  aspect-ratio: 1;
  margin: 0.25rem auto 0;
  border-radius: 50%;
  background: var(--tabak-isik);
  box-shadow: var(--tabak-golge);
  color: var(--levha-yazi);
  direction: ltr;
}

.oyuk {
  position: absolute;
  inset: 17.5%;
  border-radius: 50%;
  box-shadow: var(--tabak-oyuk);
}

.bos {
  animation: nabiz 1.7s ease-in-out infinite;
}

@keyframes nabiz {
  50% {
    opacity: 0.6;
  }
}

svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.mavi {
  fill: var(--levha-cizgi);
}

.kirmizi {
  fill: var(--levha-iz);
}

.cizgi {
  fill: none;
  stroke: var(--levha-cizgi);
  stroke-width: 0.8;
}

.cizgi.ince {
  stroke-width: 0.35;
  opacity: 0.6;
}

/* Seçili ayın dilimi tabakta o aya döner. */
.dilim {
  fill: var(--tabak-secim);
  transition: transform 420ms var(--egri);
}

.ay-dugme,
.kalan,
.olay-im {
  position: absolute;
  translate: -50% -50%;
}

.ay-dugme {
  display: grid;
  place-items: center;
  width: 3rem;
  height: 2.75rem;
  font-size: 0.875rem;
  font-weight: 620;
  line-height: 1.1;
  text-align: center;
}

.ay-dugme span {
  padding: 0.25rem 0.5rem;
  border-radius: 99px;
  white-space: nowrap;
}

.ay-dugme:not(.dolu, .sec) {
  font-weight: 480;
}

.ay-dugme.sec span {
  background: var(--gok-sahne);
  box-shadow: var(--secim-golge);
  color: var(--gok-yazi);
}

.ay-dugme:focus-visible {
  outline-offset: -4px;
  border-radius: 99px;
}

.olay-im {
  display: grid;
  place-items: center;
  width: 1.5rem;
  font-size: 1.625rem;
  line-height: 1;
  color: var(--levha-cizgi);
  transition: transform 320ms var(--egri);
  pointer-events: none;
  animation: kon 420ms var(--egri) backwards;
}

.olay-im.sec {
  color: var(--levha-iz);
  transform: scale(1.16);
}

.kalan {
  font-size: 0.8125rem;
  font-weight: 640;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  pointer-events: none;
}

@keyframes kon {
  from {
    opacity: 0;
    transform: scale(1.8);
  }
}

/* Bugün: halkanın üstünde küçük kırmızı boncuk. */
.bugun {
  position: absolute;
  width: 0.6875rem;
  height: 0.6875rem;
  border-radius: 50%;
  background: var(--boncuk-isik);
  box-shadow: var(--secim-golge);
  translate: -50% -50%;
}

.orta {
  position: absolute;
  inset: 35%;
  display: grid;
  place-content: center;
  text-align: center;
  line-height: 1;
}

.orta b {
  font-size: 2.25rem;
  font-weight: 700;
  font-stretch: 82%;
  line-height: 0.95;
  animation: gel 300ms var(--egri);
}

.orta span {
  margin-top: 0.375rem;
  font-size: 0.875rem;
  font-weight: 560;
}

.bilgi-yok {
  position: relative;
  margin-block: 1.75rem 1.25rem;
  text-align: center;
}

.ayin {
  /* Tabağın gölgesi yazının altında kalır. */
  position: relative;
  /* Olaysız ay da tek olaylı ay kadar yer tutar: aylar arasında gezerken sayfa az oynar. */
  min-height: 5.5rem;
  margin-top: 1.5rem;
}

.giris {
  animation: gel 300ms var(--egri);
}

@keyframes gel {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

.olaylar {
  padding: 0.25rem 1.125rem;
}

.olaylar :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.olay {
  display: block;
  padding-block: 0.1875rem;
}

.olay small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 540;
}

.olay b {
  display: block;
  font-weight: 680;
  text-wrap: balance;
}

.acilan {
  display: grid;
  gap: 0.375rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.acilan .not,
.bos-ay {
  color: var(--ikincil);
}

.bos-ay {
  padding-block: 1.75rem;
  text-align: center;
  font-size: 1.0625rem;
}

.ekler {
  margin-top: 0.5rem;
}

.ekler :global(.acilir + .acilir) {
  border-top: 1px solid var(--serit);
}

@media (max-width: 350px) {
  .ay-dugme {
    width: 2.75rem;
    font-size: 0.8125rem;
  }

  .olay-im {
    width: 1.25rem;
    font-size: 1.375rem;
  }

  .orta b {
    font-size: 1.75rem;
  }
}
</style>
