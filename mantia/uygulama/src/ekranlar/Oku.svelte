<script lang="ts">
  // Ana sayfa (Oku): günün göğünden kısa bir şerit ve canlı okuma türleri.
  import { t } from "../dil/dil";
  import { aboneMi, durum, geceMi, git, hazirlikAc, isaretAdi, kaydirmaYeri, kayit, planAdi, profilVar, servisMesaji, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { tarihYaz, vurguRenkleri } from "../cekirdek/yardimci";
  import { TURLER } from "../okuma/turler";
  import { ayDurumu, geriGidenler } from "../gok/gunluk";
  import { CISIM_SEMBOL } from "../gok/temel";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";

  const simdi = new Date();
  const ay = ayDurumu(simdi);
  const geri = geriGidenler(simdi).filter((c) => c !== "pluto");
  const saat = simdi.getHours();
  const selam = saat < 5 ? t("Good night") : saat < 12 ? t("Good morning") : saat < 18 ? t("Good afternoon") : t("Good evening");
  const ad = kayit.profil?.ad;
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const kalanDk = $derived(durum.kalan_sn == null ? null : Math.floor(durum.kalan_sn / 60));
  const mesaj = $derived(servisMesaji());
  const gece = $derived(geceMi());
  // Harita sohbeti profil varsa en üstte, yoksa en altta.
  const sirali = $derived(profilVar() ? [TURLER[4], ...TURLER.slice(0, 4)] : TURLER);
</script>

<div class="ekran sekmeli" {@attach kaydirmaYeri("oku")}>
  <div class="icerik">
    <header class="bas">
      <div>
        <p class="ust-yazi">{tarihYaz(simdi.getTime())}</p>
        <h1 class="h1">{ad ? t("{0}, {1}", selam, ad) : selam}</h1>
      </div>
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
    </header>

    <button class="gok-seridi" onclick={() => git("bugun")}>
      <AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={52} />
      <span class="dolgu">
        <b>{t("Moon in {0}", isaretAdi(ay.isaret))}</b>
        <small>{t(bas(ay.evre.replace(/-/g, " ")))} · {Math.round(ay.aydinlik * 100)}%</small>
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

      <ul class="turler">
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
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding-top: 22px;
  }
  .bas .h1 {
    margin-top: 6px;
    font-size: clamp(30px, 8vw, 40px);
  }
  .dakika {
    flex: none;
    margin-top: 2px;
  }
  .gok-seridi {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    margin-top: 22px;
    padding: 14px 16px;
    border-radius: 20px;
    background:
      radial-gradient(90% 140% at 0% 0%, #2f2647 0%, transparent 70%),
      linear-gradient(135deg, #17131f, #0f0c16);
    color: var(--gok-yazi);
    text-align: start;
  }
  .gok-seridi b {
    display: block;
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 540;
    line-height: 1.2;
  }
  .gok-seridi small {
    display: block;
    margin-top: 2px;
    color: #bdb3cc;
    font-size: 14px;
  }
  .retrolar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 9px;
  }
  .retrolar .cip {
    min-height: 26px;
    padding: 3px 9px;
    background: rgb(227 194 127 / 14%);
    color: #e9cc8e;
    font-size: 12.5px;
  }
  .profil-cagri {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    margin-top: 12px;
    padding: 15px 16px;
    color: var(--murekkep);
    text-align: start;
  }
  .profil-cagri > :global(svg:first-child) {
    color: var(--vurgu-yazi);
  }
  .profil-cagri b {
    font-size: 16px;
    font-weight: 700;
  }
  .servis {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    margin-bottom: 12px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.45;
  }
  .turler {
    display: grid;
    gap: 10px;
  }
  .tur {
    display: flex;
    align-items: center;
    gap: 15px;
    width: 100%;
    min-height: 96px;
    padding: 15px 14px 15px 15px;
    color: var(--murekkep);
    text-align: start;
  }
  .tur-simge {
    display: grid;
    flex: 0 0 54px;
    place-items: center;
    height: 54px;
    border-radius: 16px;
    background: var(--tur-zemin);
    color: var(--tur-yazi);
  }
  .tur b {
    display: block;
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 560;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }
  .tur .meta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin-top: 6px;
    color: var(--tur-yazi);
    font-size: 13px;
    font-weight: 700;
  }
  .tur > :global(svg:last-child),
  .gok-seridi > :global(svg:last-child),
  .profil-cagri > :global(svg:last-child) {
    flex: none;
    opacity: 0.6;
  }
</style>
