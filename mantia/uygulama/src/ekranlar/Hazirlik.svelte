<script module lang="ts">
  /** Dakika almaya ya da doğum bilgisi girmeye gidip dönen kişinin yazdığı soru kaybolmasın. */
  let taslak: { tur: string; niyet: string } | null = null;
</script>

<script lang="ts">
  // Okuma öncesi hazırlık: adımlar, fincan hazır mı, niyet (soru), tarot açılımı ya da "benim için çek", I Ching "benim
  // için at", rehber seçimi. "Başla" dokunuşun içinde okumayı açar (iOS sesi ancak böyle açılır).
  import { untrack } from "svelte";
  import { t } from "../dil/dil";
  import { aboneMi, durum, durumYenile, elKapali, elOnayGeriAl, elOnayVer, geri, git, hafizaVar, kayit, okumaBaslat, panelAc, profilVar, satisMumkun, servisMesaji, ucretsizDolu, ui, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { geceMi } from "../cekirdek/uygulama.svelte";
  import { vurguRenkleri } from "../cekirdek/yardimci";
  import { rehberBul } from "../okuma/rehberler";
  import { kartCek } from "../okuma/tarot";
  import { paraAt, type Cizgi } from "../okuma/iching";
  import { fincanMi, type TurBilgisi } from "../okuma/turler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const tur = $derived(ui.tur as TurBilgisi);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const renk = $derived(vurguRenkleri(tur.renk, geceMi()));
  const mesaj = $derived(servisMesaji());
  const kalanDk = $derived(durum.kalan_sn == null ? null : Math.floor(durum.kalan_sn / 60));
  // Numeroloji ve harita sohbeti doğum bilgisinden okunur: profil yoksa önce o istenir (dakikalar boşa gitmesin).
  const profilGerek = $derived((tur.id === "sayi" || tur.id === "harita") && !profilVar());

  // El falı: ayrı onay (bir kez; geri alınabilir) ve bölge kapısı.
  const elMi = $derived(tur.id === "el");
  let elKabul = $state(false);
  const elHazir = $derived(!elMi || (!elKapali() && (!!kayit.elOnay || elKabul)));

  // Süre bittiyse ya da günün ücretsiz okumaları dolduysa "Başla" yerine dakika alma düğmesi çıkar (satış açıksa).
  const sureBitti = $derived(durum.kalan_sn != null && durum.kalan_sn < 15);
  const sureYazisi = $derived(!sureBitti || ucretliKapali() ? null : durum.inceleme ? t("Today's review minutes are used up. They renew tomorrow.") : aboneMi() ? t("This month's live minutes are used up.") : t("Your free minutes are used up."));
  const dakikaAl = $derived((sureBitti || ucretsizDolu()) && !durum.inceleme && satisMumkun());
  const kapali = $derived(ucretliKapali() || !durum.servis || sureBitti);

  let yenileniyor = $state(false);
  async function yenidenBaglan() {
    yenileniyor = true;
    await durumYenile();
    yenileniyor = false;
  }

  function ayril(ekran: "kurulum" | "abonelik") {
    taslak = { tur: tur.id, niyet };
    git(ekran);
  }

  let elBolumu = $state<HTMLElement>();
  let niyet = $state(untrack(() => (taslak?.tur === tur.id ? taslak.niyet : "")));
  taslak = null;
  let acilim = $state<"tek" | "uclu">("uclu");
  let benimIcin = $state(false);
  let fincanHazir = $state(true);
  /** Kartları uygulama çekiyor ya da paraları atıyorsa kamera açılmaz. */
  const sesli = $derived(!tur.kamera || ((tur.id === "tarot" || tur.id === "iching") && benimIcin));

  const ONERILER = [
    () => t("Love and relationships"),
    () => t("Work and money"),
    () => t("A decision I'm facing"),
    () => t("What's coming this month"),
    () => t("Just curious"),
  ];

  function basla() {
    if (!elHazir) return;
    if (elMi && !kayit.elOnay) elOnayVer();
    const secenek: Parameters<typeof okumaBaslat>[1] = { niyet: niyet.trim().slice(0, 300) };
    if (tur.id === "tarot") {
      secenek.acilim = acilim;
      if (benimIcin) secenek.cekilen = kartCek(acilim === "uclu" ? 3 : 1);
    }
    if (fincanMi(tur.id)) secenek.fincanHazir = fincanHazir;
    if (tur.id === "iching" && benimIcin) secenek.atilan = Array.from({ length: 6 }, () => paraAt()) as Cizgi[];
    okumaBaslat(tur, secenek);
  }
</script>

<div class="ekran hazirlik" style:--tur-yazi={renk.yazi} style:--tur-zemin={renk.zemin}>
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Back")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Before your reading")}</span>
    <span class="bosluk" aria-hidden="true"></span>
  </header>

  <div class="kaydir">
    <div class="icerik">
      <header class="giris">
        <span class="tur-simge" aria-hidden="true"><Simge ad={tur.simge} boyut={30} /></span>
        <h1 class="h1" {@attach sigdir()}>{tur.ad()}</h1>
        <p class="gelenek">{tur.gelenek()}</p>
      </header>

      <ol class="adimlar">
        {#each tur.hazirlik() as adim, i (i)}
          <li><span class="no" aria-hidden="true">{i + 1}</span><span>{adim}</span></li>
        {/each}
      </ol>

      {#if tur.id === "tarot"}
        <section class="bolum secim">
          <h2 class="h3">{t("Spread")}</h2>
          <div class="segment genis" role="radiogroup" aria-label={t("Spread")} {@attach sigdir("button")}>
            <button role="radio" aria-checked={acilim === "tek"} class={{ sec: acilim === "tek" }} onclick={() => (acilim = "tek")}>{t("One card")}</button>
            <button role="radio" aria-checked={acilim === "uclu"} class={{ sec: acilim === "uclu" }} onclick={() => (acilim = "uclu")}>{t("Past · Present · Future").replaceAll(" · ", "\u00a0· ")}</button>
          </div>
          <div class="segment genis" role="radiogroup" aria-label={t("Cards")} {@attach sigdir("button")}>
            <button role="radio" aria-checked={!benimIcin} class={{ sec: !benimIcin }} onclick={() => (benimIcin = false)}>{t("I have a deck")}</button>
            <button role="radio" aria-checked={benimIcin} class={{ sec: benimIcin }} onclick={() => (benimIcin = true)}>{t("Draw for me")}</button>
          </div>
        </section>
      {:else if tur.id === "iching"}
        <section class="bolum secim">
          <h2 class="h3">{t("Coins")}</h2>
          <div class="segment genis" role="radiogroup" aria-label={t("Coins")} {@attach sigdir("button")}>
            <button role="radio" aria-checked={!benimIcin} class={{ sec: !benimIcin }} onclick={() => (benimIcin = false)}>{t("I have coins")}</button>
            <button role="radio" aria-checked={benimIcin} class={{ sec: benimIcin }} onclick={() => (benimIcin = true)}>{t("Throw for me")}</button>
          </div>
        </section>
      {:else if fincanMi(tur.id)}
        <section class="bolum secim">
          <h2 class="h3">{t("Your cup")}</h2>
          <div class="segment genis" role="radiogroup" aria-label={t("Your cup")} {@attach sigdir("button")}>
            <button role="radio" aria-checked={fincanHazir} class={{ sec: fincanHazir }} onclick={() => (fincanHazir = true)}>{t("It's ready to read")}</button>
            <button role="radio" aria-checked={!fincanHazir} class={{ sec: !fincanHazir }} onclick={() => (fincanHazir = false)}>{t("Prepare it with my guide")}</button>
          </div>
        </section>
      {:else if elMi}
        <section class="bolum el-onay yuzey" bind:this={elBolumu} aria-labelledby="hz-el">
          <h2 id="hz-el" class="h3"><Simge ad="kilit" boyut={19} />{t("Your hand, your choice")}</h2>
          {#if elKapali()}
            <p>{t("Palm reading isn't available in your state. Your other readings work as usual.")}</p>
          {:else}
            <p>{t("During the reading, live video of your hand goes to Google Gemini through OpenRouter, like the other camera readings. Mantia doesn't save these images, doesn't measure your hand and doesn't make a hand print or any other biometric template. Google may keep the video for up to 55 days to check for abuse. No photo of your hand is kept in your journal or on a share card.")}</p>
            {#if kayit.elOnay}
              <p class="el-verildi">
                <Simge ad="tamam" boyut={17} kalinlik={2.2} />{t("You agreed on {0}.", tarihYaz(kayit.elOnay))}
                <button class="bag" onclick={elOnayGeriAl}>{t("Withdraw")}</button>
              </p>
            {:else}
              <OnayKutusu bind:checked={elKabul}>{t("I agree to show my palm to the camera for palm readings.")}</OnayKutusu>
            {/if}
          {/if}
        </section>
      {/if}

      <section class="bolum">
        <label class="h3 niyet-baslik" for="hz-niyet">{tur.kamera ? t("Your question or intention") : t("What would you like to talk about?")}</label>
        <textarea id="hz-niyet" class="alan" rows="3" maxlength="300" placeholder={t("Optional. You can also just say it out loud.")} bind:value={niyet}></textarea>
        <div class="oneriler">
          {#each ONERILER as o, i (i)}
            <button class="cip" onclick={() => (niyet = o())}>{o()}</button>
          {/each}
        </div>
      </section>

      <section class="rehber yuzey" aria-label={t("Your guide")}>
        <RehberYuzu {rehber} boyut={54} />
        <div class="dolgu" {@attach sigdir(".etiket", "small")}>
          <span class="etiket">{t("Reading with you")}</span>
          <b>{rehber.ad}</b>
          <small>{rehber.unvan()}</small>
        </div>
        <button class="cip" onclick={() => panelAc("rehberSec")}>{t("Change")}</button>
      </section>

      <p class="dil-ipucu"><Simge ad="dunya" boyut={18} />{t("Talk in any language you like. {0} answers in yours.", rehber.ad)}</p>
      {#if hafizaVar()}
        <p class="dil-ipucu"><Simge ad="defter" boyut={18} />{t("{0} remembers your earlier readings from your journal.", rehber.ad)}</p>
      {/if}
    </div>
  </div>

  <div class="alt-alan">
    {#if mesaj || sureYazisi}
      <p class="servis" role="status">{sureYazisi ?? mesaj}</p>
    {/if}
    {#if profilGerek}
      <button class="dugme" onclick={() => ayril("kurulum")}>
        <Simge ad="harita" boyut={22} />
        {t("Add your birth details")}
      </button>
      <small>{tur.id === "sayi" ? t("Your numbers come from your birth date and full birth name.") : t("Your guide reads with your chart, and Today becomes about you.")}</small>
    {:else if ui.cevrimdisi}
      <button class="dugme" disabled={yenileniyor} aria-busy={yenileniyor} onclick={yenidenBaglan}>{t("Try again")}</button>
    {:else if dakikaAl}
      <button class="dugme" onclick={() => ayril("abonelik")}>{t("Get minutes")}</button>
    {:else}
      <button class="dugme" disabled={kapali || !elHazir} onclick={basla}>
        <Simge ad={sesli ? "mik" : "kamera"} boyut={22} />
        {tur.kamera ? t("Start live reading") : t("Start conversation")}
      </button>
      {#if elMi && elKapali()}
        <small>{t("Palm reading isn't available in your state. Your other readings work as usual.")}</small>
      {:else if !kapali && !elHazir}
        <button class="bag" onclick={() => elBolumu?.scrollIntoView({ block: "end", behavior: "smooth" })}>{t("Palm reading needs your consent in the app first.")}</button>
      {:else if !kapali}
        <small>
          {#if !kayit.son_tur}
            {sesli ? t("Your phone will ask for the microphone so your guide can hear you.") : t("Your phone will ask for the camera and microphone so your guide can see and hear you.")}
          {/if}
          {#if kalanDk}
            {t("Your minutes start when {0} joins. {1} min left.", rehber.ad, kalanDk)}
          {:else}
            {t("Your minutes start when {0} joins.", rehber.ad)}
          {/if}
          {#if kalanDk === 0 && satisMumkun()}
            <button class="bag" onclick={() => ayril("abonelik")}>{t("Get minutes")}</button>
          {/if}
        </small>
      {/if}
    {/if}
  </div>
</div>

<style>
.hazirlik {
  display: flex;
  flex-direction: column;
  height: var(--ekran);
  overflow: hidden;
}

.kaydir {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 1.875rem;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.bosluk {
  flex: 0 0 44px;
}

.dil-ipucu {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.875rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.dil-ipucu > :global(svg) {
  flex: 0 0 auto;
  margin-top: 0.1875rem;
}

.giris {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  align-items: center;
  gap: 0.625rem 1rem;
  padding-top: 0.625rem;
}

.tur-simge {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4.5rem;
  border: 1px solid color-mix(in srgb, var(--tur-yazi) 48%, var(--tur-zemin));
  border-radius: 2rem 2rem 1.125rem 1.125rem;
  background: var(--tur-zemin);
  color: color-mix(in srgb, var(--tur-yazi) 62%, var(--murekkep));
}

.gelenek {
  grid-column: 1 / -1;
  color: var(--ikincil);
  font-family: var(--baslik);
  font-size: 1.0625rem;
  font-style: italic;
  font-weight: 410;
  line-height: 1.5;
  text-wrap: pretty;
}

.adimlar {
  display: grid;
  margin-top: 1.5rem;
}

.adimlar li {
  position: relative;
  display: grid;
  grid-template-columns: 2.125rem minmax(0, 1fr);
  gap: 0.9375rem;
  padding-bottom: 1.125rem;
  font-size: 1rem;
  line-height: 1.55;
}

.adimlar li:not(:last-child)::before {
  position: absolute;
  top: 2.375rem;
  bottom: 0.25rem;
  inset-inline-start: 1.0625rem;
  width: 1px;
  background: var(--cizgi);
  content: "";
}

.adimlar li:last-child {
  padding-bottom: 0;
}

.no {
  display: grid;
  place-items: center;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
  background: var(--tur-zemin);
  color: color-mix(in srgb, var(--tur-yazi) 42%, var(--murekkep));
  font-family: var(--baslik);
  font-size: 1.0625rem;
  font-weight: 560;
  line-height: 1;
}

.secim {
  display: grid;
  gap: 0.75rem;
}

.segment.genis {
  display: grid;
  width: 100%;
}

.niyet-baslik {
  display: block;
  margin-bottom: 0.75rem;
}

.el-onay {
  display: grid;
  gap: 0.625rem;
  padding: 1.125rem 1.125rem 0.375rem;
}

.el-onay h2 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.el-onay p {
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.55;
}

.el-onay .el-verildi {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem 0.5rem;
  padding-bottom: 0.75rem;
  color: var(--murekkep);
  font-weight: 560;
}

.oneriler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.oneriler .cip {
  text-align: start;
}

.rehber {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-top: 1.75rem;
  padding: 1rem;
}

.rehber b {
  display: block;
  margin-top: 0.125rem;
  font-family: var(--baslik);
  font-size: 1.375rem;
  font-weight: 520;
  line-height: 1.2;
}

.rehber small {
  font-size: 1rem;
}

.rehber .cip {
  flex: none;
  max-width: 40%;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.alt-alan small .bag {
  margin-inline-start: 0.375rem;
}

.servis {
  max-height: calc(var(--ekran) * 0.2);
  overflow: auto;
  padding: 0.75rem 0.875rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-size: 1rem;
  font-weight: 580;
}

@media (max-height: 560px) {
  .hazirlik {
    overflow-y: auto;
  }

  .kaydir {
    flex-shrink: 0;
    overflow: visible;
  }
}
</style>
