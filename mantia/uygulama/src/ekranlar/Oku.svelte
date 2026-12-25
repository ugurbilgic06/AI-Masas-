<script lang="ts">
  // Ana sayfa (Oku): günün göğünden kısa bir şerit ve canlı okuma türleri.
  import { t } from "../dil/dil";
  import { yuzde } from "../dil/sayi";
  import { aboneMi, defterdenDevam, devamiKapat, devamKaydi, durum, elKapali, geceMi, git, hazirlikAc, isaretAdi, kaydirmaYeri, kayit, okumayaDevam, planAdi, profilVar, servisMesaji, sonOkuma, sonOkumayiGizle, ucretliKapali, ui } from "../cekirdek/uygulama.svelte";
  import { sonZaman, tarihYaz, vurguRenkleri } from "../cekirdek/yardimci";
  import { TURLER, turBul } from "../okuma/turler";
  import { ayDurumu, geriGidenler } from "../gok/gunluk";
  import { evreAdi } from "../icerik/anlamlar";
  import { CISIM_SEMBOL } from "../gok/temel";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import { sigdir } from "../tasarim/sigdir";

  // Ekran açık kalsa da selam, tarih ve Ay o anı gösterir.
  const simdi = $derived(new Date(ui.an));
  const ay = $derived(ayDurumu(simdi));
  const geri = $derived(geriGidenler(simdi).filter((c) => c !== "pluto"));
  const saat = $derived(simdi.getHours());
  const selam = $derived(saat < 5 ? t("Good night") : saat < 12 ? t("Good morning") : saat < 18 ? t("Good afternoon") : t("Good evening"));
  const ad = kayit.profil?.ad;
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const kalanDk = $derived(durum.kalan_sn == null ? null : Math.floor(durum.kalan_sn / 60));
  const mesaj = $derived(servisMesaji());
  const gece = $derived(geceMi());
  // Yarıda kalan okuma (30 dk içinde): kaldığı yerden sürdürülebilir.
  const devam = $derived.by(() => {
    const an = ui.an; // dakikada bir yeniden bakılır: süresi dolan kart kalkar
    const d = devamKaydi();
    if (!d || (mesaj && (ucretliKapali() || !durum.servis))) return null;
    const dk = Math.max(0, Math.floor((an - d.t) / 60000));
    return { tur: turBul(d.tur), niyet: d.niyet.trim(), once: dk < 1 ? t("just now") : t("{0} min ago", dk) };
  });
  // Yarım okuma yoksa son 7 günün en yeni okuması: rehber kaldığı yerden sürdürür (defterden devam).
  const son = $derived.by(() => {
    if (devam || (mesaj && (ucretliKapali() || !durum.servis))) return null;
    const k = sonOkuma();
    return k ? { id: k.id, tur: turBul(k.tur), niyet: k.niyet, once: sonZaman(k.son ?? k.zaman, ui.an) } : null;
  });
  // Harita sohbeti ve numeroloji profil varsa en üstte, yoksa en altta.
  const sesli = TURLER.filter((x) => !x.kamera);
  // El falı kapalı bölgede (Illinois, Texas, Washington) listede görünmez.
  const kamerali = $derived(TURLER.filter((x) => x.kamera && !(x.id === "el" && elKapali())));
  const sirali = $derived(profilVar() ? [...sesli, ...kamerali] : [...kamerali, ...sesli]);
</script>

<div class="ekran sekmeli" {@attach kaydirmaYeri("oku")}>
  <div class="icerik">
    <header class="bas">
      <div>
        <p class="ust-yazi">{tarihYaz(simdi.getTime())}</p>
        <h1 class="h1">{ad ? t("{0}, {1}", selam, ad) : selam}</h1>
      </div>
      <!-- Kalan süre bilinmiyorsa (açılış, bağlantı yok) düğme dakika sattırmaz. -->
      {#if aboneMi() || kalanDk != null}
        <button class={["cip", "dakika", { altin: aboneMi() }]} onclick={() => git("abonelik")} disabled={ucretliKapali()}>
          <Simge ad="saat" boyut={16} kalinlik={2} />
          {#if aboneMi()}
            {t("{0} · {1} min", planAdi(durum.plan), kalanDk ?? 0)}
          {:else if kalanDk != null && kalanDk > 0}
            {t("{0} free min", kalanDk)}
          {:else}
            {t("Get minutes")}
          {/if}
        </button>
      {/if}
    </header>

    <button class="gok-seridi" onclick={() => git("bugun")}>
      <AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={52} />
      <span class="dolgu" {@attach sigdir("b")}>
        <b>{t("Moon in {0}", isaretAdi(ay.isaret))}</b>
        <small>{evreAdi(ay.evre)} · {yuzde(ay.aydinlik)}</small>
        {#if geri.length}
          <span class="retrolar">
            {#each geri as c (c)}
              <span class="cip"><span class="isaret">{CISIM_SEMBOL[c]}</span> {t("{0} retrograde", t(bas(c)))}</span>
            {/each}
          </span>
        {/if}
      </span>
      <Simge ad="sag" boyut={20} />
    </button>

    {#if devam}
      {const renk = $derived(vurguRenkleri(devam.tur.renk, gece))}
      <div class="devam yuzey" style:--tur-yazi={renk.yazi} style:--tur-zemin={renk.zemin}>
        <button class="devam-dugme" onclick={okumayaDevam}>
          <span class="tur-simge kucuk" aria-hidden="true"><Simge ad={devam.tur.simge} boyut={22} /></span>
          <span class="dolgu" {@attach sigdir("b")}>
            <b>{t("Continue your reading")}</b>
            <small>{t("{0} · {1}", devam.tur.ad(), devam.once)}</small>
            {#if devam.niyet}<span class="niyet">“<bdi>{devam.niyet}</bdi>”</span>{/if}
          </span>
          <Simge ad="devam" boyut={22} />
        </button>
        <button class="ikon-dugme kapat" onclick={devamiKapat} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
      </div>
    {:else if son}
      {const renk = $derived(vurguRenkleri(son.tur.renk, gece))}
      <div class="devam yuzey" style:--tur-yazi={renk.yazi} style:--tur-zemin={renk.zemin}>
        <button class="devam-dugme" onclick={() => defterdenDevam(son.id)}>
          <span class="tur-simge kucuk" aria-hidden="true"><Simge ad={son.tur.simge} boyut={22} /></span>
          <span class="dolgu" {@attach sigdir("b")}>
            <b>{t("Pick up your last reading")}</b>
            <small>{t("{0} · {1}", son.tur.ad(), son.once)}</small>
            {#if son.niyet}<span class="niyet">“<bdi>{son.niyet}</bdi>”</span>{/if}
          </span>
          <Simge ad="devam" boyut={22} />
        </button>
        <button class="ikon-dugme kapat" onclick={() => sonOkumayiGizle(son.id)} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
      </div>
    {/if}

    {#if !profilVar()}
      <button class="profil-cagri yuzey" onclick={() => git("kurulum")}>
        <Simge ad="harita" boyut={24} />
        <span class="dolgu">
          <b>{t("Add your birth details")}</b>
          <small>{t("Your guide reads with your chart, and Today becomes about you.")}</small>
        </span>
        <Simge ad="sag" boyut={20} />
      </button>
    {/if}

    <section class="bolum">
      <div class="bolum-baslik">
        <h2>{t("Live readings")}</h2>
        <span class="etiket">{t("With your guide")}</span>
      </div>

      {#if mesaj}
        <p class="servis" role="status"><Simge ad="bilgi" boyut={18} />{mesaj}</p>
      {/if}

      <ul class="turler" {@attach sigdir("b")}>
        {#each sirali as tur (tur.id)}
          {const renk = $derived(vurguRenkleri(tur.renk, gece))}
          <li>
            <button class="tur yuzey" onclick={() => hazirlikAc(tur.id)} style:--tur-yazi={renk.yazi} style:--tur-zemin={renk.zemin}>
              <span class="tur-simge" aria-hidden="true"><Simge ad={tur.simge} boyut={26} /></span>
              <span class="dolgu">
                <b>{tur.ad()}</b>
                <small>{tur.kisa()}</small>
                <span class="meta">
                  <Simge ad={tur.kamera ? "kamera" : "mik"} boyut={14} kalinlik={2} />
                  {t("about {0} min", tur.dk)}
                </span>
              </span>
              <Simge ad="sag" boyut={20} />
            </button>
          </li>
        {/each}
      </ul>
    </section>

    <p class="eglence-notu">{t("Mantia is for entertainment and self-reflection. Your guide is an AI.")}</p>
  </div>
</div>

<style>
.bas {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.25rem 0.75rem;
}

.bas > div {
  display: contents;
}

.bas .ust-yazi {
  grid-column: 1;
  grid-row: 1;
}

.bas .h1 {
  grid-column: 1 / -1;
  grid-row: 2;
  margin-top: 0;
  font-size: clamp(2.0625rem, 8.85vw, 2.75rem);
  text-wrap: pretty;
}

/* iPhone Japonca söz öbeklerini bilmez: selam ile ad virgülden ayrılır. */
@supports not (word-break: auto-phrase) {
  :global(:root:lang(ja)) .bas .h1 {
    word-break: keep-all;
  }
}

.dakika {
  grid-column: 2;
  grid-row: 1;
  max-width: 12rem;
  padding-inline: 0.8125rem;
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  font-size: 0.875rem;
  font-weight: 680;
}

.gok-seridi {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 1.125rem;
  width: 100%;
  min-height: 7.5rem;
  margin-top: 1.375rem;
  overflow: hidden;
  padding: 1.125rem 1rem 1.125rem 1.25rem;
  border: 1px solid var(--gok-ince);
  border-radius: 1.5rem;
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
  text-align: start;
}

.gok-seridi::before,
.gok-seridi::after {
  position: absolute;
  z-index: -1;
  top: 50%;
  inset-inline-start: calc(1.25rem + 26px - 2.25rem);
  width: 4.5rem;
  height: 4.5rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translateY(-50%);
  pointer-events: none;
}

.gok-seridi::after {
  inset-inline-start: calc(1.25rem + 26px - 3.4375rem);
  width: 6.875rem;
  height: 6.875rem;
  opacity: 0.45;
}

.gok-seridi b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.375rem;
  font-weight: 510;
  line-height: 1.2;
  letter-spacing: -0.023em;
}

.gok-seridi small {
  display: block;
  margin-top: 0.25rem;
  color: var(--gok-ikincil);
  font-size: 1rem;
}

.retrolar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.625rem;
}

.retrolar .cip {
  min-height: 1.625rem;
  padding: 0.25rem 0.5625rem;
  border: 1px solid var(--gok-ince);
  background: var(--gok-altin-zemin);
  color: var(--gok-altin);
  font-size: 0.8125rem;
  font-weight: 590;
}

.profil-cagri {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  width: 100%;
  margin-top: 0.875rem;
  padding: 1rem;
  text-align: start;
}

.profil-cagri > :global(svg:first-child) {
  color: var(--vurgu-yazi);
}

.profil-cagri b {
  font-size: 1.0625rem;
}

.devam {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-top: 0.875rem;
  padding: 0.375rem 0.375rem 0.375rem 0;
  border-color: color-mix(in srgb, var(--tur-yazi) 40%, var(--cizgi));
}

.devam-dugme {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 0.875rem;
  min-width: 0;
  min-height: 3.5rem;
  padding: 0.625rem 0.5rem 0.625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.devam-dugme > :global(svg:last-child) {
  color: var(--tur-yazi);
}

.devam b {
  font-size: 1.0625rem;
}

.devam .niyet {
  display: -webkit-box;
  margin-top: 0.25rem;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  color: var(--ikincil);
  font-family: var(--baslik);
  font-size: 1rem;
  font-style: italic;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.tur-simge.kucuk {
  flex: 0 0 2.75rem;
  height: 3rem;
}

.devam .kapat {
  flex: 0 0 auto;
  color: var(--ikincil);
}

.servis {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  margin-bottom: 0.875rem;
  padding: 0.875rem 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-size: 1rem;
  font-weight: 560;
}

.turler {
  display: grid;
  gap: 0.75rem;
}

.tur {
  display: flex;
  align-items: center;
  gap: 0.9375rem;
  width: 100%;
  min-height: 7.5rem;
  padding: 1.0625rem 0.875rem 1.0625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.tur-simge {
  position: relative;
  display: grid;
  flex: 0 0 3.375rem;
  place-items: center;
  height: 3.875rem;
  border: 1px solid color-mix(in srgb, var(--tur-yazi) 46%, var(--tur-zemin));
  border-radius: 1.75rem 1.75rem 1rem 1rem;
  background: var(--tur-zemin);
  color: color-mix(in srgb, var(--tur-yazi) 68%, var(--murekkep));
}

.tur-simge::after {
  position: absolute;
  inset: auto 0 0.4375rem;
  width: 0.9375rem;
  height: 1px;
  margin-inline: auto;
  background: color-mix(in srgb, var(--tur-yazi) 62%, transparent);
  content: "";
}

.tur b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 520;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.tur small {
  margin-top: 0.3125rem;
  line-height: 1.4;
}

.tur .meta {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.5rem;
  color: color-mix(in srgb, var(--tur-yazi) 45%, var(--murekkep));
  font-size: 0.875rem;
  font-weight: 680;
  line-height: 1.25;
}

.tur > :global(svg:last-child),
.profil-cagri > :global(svg:last-child) {
  color: var(--ikincil);
}

.gok-seridi > :global(svg:last-child) {
  color: var(--gok-altin);
}

@media (max-width: 370px) {
  .tur {
    gap: 0.75rem;
    padding-inline: 0.75rem;
  }

  .tur-simge {
    flex-basis: 3rem;
    height: 3.5rem;
  }

  .gok-seridi {
    gap: 0.875rem;
  }
}

@media (min-width: 700px) {
  .turler {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .tur {
    height: 100%;
  }
}
</style>
