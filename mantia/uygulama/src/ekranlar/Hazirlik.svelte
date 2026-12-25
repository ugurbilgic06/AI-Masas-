<script module lang="ts">
  /** Dakika almaya ya da doğum bilgisi girmeye gidip dönen kişinin yazdığı soru kaybolmasın. */
  let taslak: { tur: string; niyet: string } | null = null;
  /** Kişi verilerini silince yazdığı soru da gider. */
  export const taslakSil = () => void (taslak = null);
</script>

<script lang="ts">
  // Okuma öncesi hazırlık: adımlar, fincan hazır mı, niyet (soru), tarot açılımı ya da "benim için çek", I Ching "benim
  // için at", rehber seçimi. "Başla" dokunuşun içinde okumayı açar (iOS sesi ancak böyle açılır).
  import { untrack } from "svelte";
  import { t } from "../dil/dil";
  import { aboneMi, benimHaritam, durum, durumYenile, elKapali, elOnayGeriAl, elOnayVer, geri, git, hafizaVar, kayit, okumaBaslat, panelAc, profilVar, satisMumkun, servisMesaji, ucretsizDolu, ui, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { rehberBul } from "../okuma/rehberler";
  import { kartCek } from "../okuma/tarot";
  import { paraAt, type Cizgi } from "../okuma/iching";
  import { fincanMi, type TurBilgisi } from "../okuma/turler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import ParaAtisi from "../tasarim/bilesenler/ParaAtisi.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Acilir from "../tasarim/bilesenler/Acilir.svelte";
  import { kondur } from "../tasarim/hareket";
  import { sigdir } from "../tasarim/sigdir";

  const tur = $derived(ui.tur as TurBilgisi);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  // Numeroloji taşında ana ekrandaki gibi yaşam yolu sayısı yazar.
  const k = benimHaritam();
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

  /** Dakikaların ne zaman saymaya başladığı: okuma başlatılabiliyorsa başlığın altında yazar. */
  const baslangic = $derived(
    profilGerek || ui.cevrimdisi || dakikaAl || kapali || (elMi && elKapali())
      ? ""
      : kalanDk && (aboneMi() || durum.inceleme)
        ? t("Your minutes start when {0} joins. {1} min left.", rehber.ad, kalanDk)
        : t("Your minutes start when {0} joins.", rehber.ad),
  );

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

<div class="ekran hazirlik">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Back")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Before your reading")}</span>
    <span class="bosluk" aria-hidden="true"></span>
  </header>

  <div class="kaydir">
    <div class="icerik">
      <header class={["giris", { "riza-bekler": elMi && !elKapali() && !kayit.elOnay }]}>
        <span class={["nesne-yeri", tur.id]} {@attach kondur}>{#if tur.id === "iching" && benimIcin}<ParaAtisi />{:else}<Nesne tur={tur.id} sayi={k?.sayilar.yasamYolu ?? "?"} canli />{/if}</span>
        <h1 class="h1" {@attach sigdir()}>{tur.ad()}</h1>
        <p class="kisa">{tur.kisa()}</p>
        <p class="sure"><span>{t("about {0} min", tur.dk)}</span>{#if baslangic}<span>{baslangic}</span>{/if}</p>
      </header>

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
          <h2 id="hz-el" class="h3">{t("Your hand, your choice")}</h2>
          {#if elKapali()}
            <p>{t("Palm reading isn't available in your state. Your other readings work as usual.")}</p>
          {:else}
            <p>{t("During the reading, live video of your hand goes to Google Gemini through OpenRouter, like the other camera readings. Mantia doesn't save these images, doesn't measure your hand and doesn't make a hand print or any other biometric template. Google may keep the video for up to 55 days to check for abuse. No photo of your hand is kept in your journal or on a share card.")}</p>
            {#if kayit.elOnay}
              <p class="el-verildi">
                <Simge ad="tamam" boyut={17} kalinlik={2.2} />{t("You agreed on {0}.", tarihYaz(kayit.elOnay))}
                <button class="bag islem" onclick={elOnayGeriAl}>{t("Withdraw")}</button>
              </p>
            {:else}
              <OnayKutusu bind:checked={elKabul}>{t("I agree to show my palm to the camera for palm readings.")}</OnayKutusu>
            {/if}
          {/if}
        </section>
      {/if}

      <section class="bolum">
        <label class="h3 niyet-baslik" for="hz-niyet">{tur.kamera ? t("Your question or intention") : t("What would you like to talk about?")}</label>
        <textarea id="hz-niyet" class="alan" rows="2" maxlength="300" placeholder={t("Optional. You can also just say it out loud.")} bind:value={niyet}></textarea>
        <div class="oneriler">
          {#each ONERILER as o, i (i)}
            <button class="cip" onclick={() => (niyet = o())}>{o()}</button>
          {/each}
        </div>
      </section>

      <section class="rehber" aria-label={t("Your guide")}>
        <RehberYuzu {rehber} boyut={54} />
        <div class="dolgu" {@attach sigdir(".etiket", "small")}>
          <span class="etiket">{t("Reading with you")}</span>
          <b>{rehber.ad}</b>
          <small>{rehber.unvan()}</small>
        </div>
        <button class="dugme ince" onclick={() => panelAc("rehberSec")}>{t("Change")}</button>
      </section>

      <div class="ayrintilar yuzey">
        <Acilir baslik={t("Get ready")}>
          <ol class="adimlar">
            {#each tur.hazirlik() as adim, i (i)}
              <li><span class="no" aria-hidden="true">{i + 1}</span><span>{adim}</span></li>
            {/each}
          </ol>
        </Acilir>
        <Acilir baslik={t("More")}>
          <p class="gelenek">{tur.gelenek()}</p>
          <p class="dil-ipucu">{t("Talk in any language you like. {0} answers in yours.", rehber.ad)}</p>
          {#if hafizaVar()}
            <p class="dil-ipucu">{t("{0} remembers your earlier readings from your journal.", rehber.ad)}</p>
          {/if}
        </Acilir>
      </div>
      {#if !kayit.son_tur && !profilGerek && !kapali}
        <p class="dil-ipucu">{sesli ? t("Your phone will ask for the microphone so your guide can hear you.") : t("Your phone will ask for the camera and microphone so your guide can see and hear you.")}</p>
      {/if}
    </div>
  </div>

  <div class="alt-alan">
    {#if mesaj || sureYazisi}
      <p class="servis" role="status">{sureYazisi ?? mesaj}</p>
    {/if}
    {#if profilGerek}
      <button class="dugme" onclick={() => ayril("kurulum")}>
        {t("Add your birth details")}
      </button>
      <small>{tur.id === "sayi" ? t("Your numbers come from your birth date and full birth name.") : t("Your guide reads with your chart, and Today becomes about you.")}</small>
    {:else if ui.cevrimdisi}
      <button class="dugme" disabled={yenileniyor} aria-busy={yenileniyor} onclick={yenidenBaglan}>{t("Try again")}</button>
    {:else if dakikaAl}
      <button class="dugme" onclick={() => ayril("abonelik")}>{t("Get minutes")}</button>
    {:else}
      <button class="dugme" disabled={kapali || !elHazir} onclick={basla}>
        {tur.kamera ? t("Start live reading") : t("Start conversation")}
      </button>
      {#if elMi && elKapali()}
        <small>{t("Palm reading isn't available in your state. Your other readings work as usual.")}</small>
      {:else if !kapali && !elHazir}
        <button class="bag islem yol" onclick={() => elBolumu?.scrollIntoView({ block: "end", behavior: "smooth" })}>{t("Palm reading needs your consent in the app first.")}</button>
      {:else if !kapali && kalanDk && !aboneMi() && !durum.inceleme}
        <!-- Başlığın altındaki süre okumanın tamamıdır: ücretsiz sürede ne kadarının deneneceği burada yazar. -->
        <small><b>{t("{0} min of live reading to try", kalanDk)}</b></small>
      {:else if !kapali && kalanDk === 0 && satisMumkun()}
        <button class="bag" onclick={() => ayril("abonelik")}>{t("Get minutes")}</button>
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
  overflow-x: hidden;
  overflow-y: auto;
  padding-bottom: 1.875rem;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.bosluk {
  flex: 0 0 44px;
}

.dil-ipucu {
  margin-top: 0.75rem;
  color: var(--ikincil);
  text-wrap: pretty;
}

.giris {
  text-align: center;
}

/* Nesne masadan alınıp öne konur: ekranın yarısı onundur. */
.nesne-yeri {
  display: block;
  width: min(72%, 18rem, calc(var(--ekran) * 0.32));
  margin: -0.75rem auto 0.25rem;
}

.nesne-yeri.kahve,
.nesne-yeri.tarot {
  width: min(88%, 21rem, calc(var(--ekran) * 0.38));
}

.nesne-yeri.sayi,
.nesne-yeri.el {
  width: min(62%, 15rem, calc(var(--ekran) * 0.28));
}

.kisa {
  max-width: 32ch;
  margin: 0.5rem auto 0;
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.4;
  text-wrap: balance;
}

.sure {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 0.75rem;
  margin-top: 0.5rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 560;
  line-height: 1.4;
  text-wrap: balance;
}

/* El falı onayı verilmeden: rıza metni ve kutusu ilk görünüme girsin diye el küçülür. */
.riza-bekler .nesne-yeri.el {
  width: 6.5rem;
  margin-top: -1.25rem;
}

.riza-bekler + .bolum {
  margin-top: 0.875rem;
}

.riza-bekler + .el-onay p {
  font-size: 0.9375rem;
  line-height: 1.42;
}

.gelenek {
  color: var(--ikincil);
  text-wrap: pretty;
}

.ayrintilar {
  margin-top: 1.5rem;
  padding: 0.25rem 1rem;
}

.ayrintilar :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.adimlar li {
  display: grid;
  grid-template-columns: 1.25rem minmax(0, 1fr);
  gap: 0.75rem;
  padding-block: 0.8125rem;
  line-height: 1.45;
}

.no {
  font-size: 1.375rem;
  font-weight: 720;
  line-height: 1.45rem;
  font-variant-numeric: tabular-nums;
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
  padding: 1rem 1rem 0.25rem;
}

.el-onay h2 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.el-onay p {
  color: var(--ikincil);
  line-height: 1.5;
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

/* Hazır sorular tek sırada, yana kaydırılır: ekranı doldurmaz. */
.oneriler {
  display: flex;
  gap: 0.5rem;
  margin: 0.25rem calc(var(--kenar) * -1) 0;
  padding: 0.5rem var(--kenar) 0.875rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.oneriler .cip {
  flex: none;
  max-width: 78vw;
}

.rehber {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-top: 1rem;
}

.rehber b {
  display: block;
  font-size: 1.375rem;
  font-weight: 680;
  font-stretch: 91%;
  line-height: 1.2;
}

.rehber small {
  margin-top: 0.125rem;
}

.rehber .dugme {
  flex: none;
  max-width: 40%;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.alt-alan small b {
  display: block;
  color: var(--murekkep);
}

/* Başlat düğmesinin neden kapalı olduğu: hata değil, yol gösteren sakin bir satır. */
.alt-alan .yol {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 560;
  text-wrap: balance;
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

/* Alçak ekran: nesne ve şerit küçülür, ilk seçim kaydırmadan görünür. */
@media (max-height: 700px) {
  .ust-cubuk {
    min-height: 3.5rem;
    padding-block: 0.25rem;
  }

  .nesne-yeri {
    width: min(47%, 11.75rem, calc(var(--ekran) * 0.21));
    margin-top: -0.5rem;
  }

  .nesne-yeri.kahve,
  .nesne-yeri.tarot {
    width: min(57%, 13.5rem, calc(var(--ekran) * 0.25));
  }

  .nesne-yeri.sayi,
  .nesne-yeri.el {
    width: min(40%, 9.75rem, calc(var(--ekran) * 0.18));
  }

  .kisa {
    margin-top: 0.25rem;
    font-size: 1rem;
    line-height: 1.35;
  }

  .sure {
    margin-top: 0.25rem;
    font-size: 0.875rem;
  }

  .giris + .bolum {
    margin-top: 1rem;
  }

  .secim {
    gap: 0.5rem;
  }

  .alt-alan {
    gap: 0.375rem;
    padding-block: 0.625rem calc(0.625rem + var(--alt));
  }

  .alt-alan .dugme {
    min-height: 3.25rem;
    padding-block: 0.75rem;
  }

  .alt-alan small {
    font-size: 0.9375rem;
  }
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

/* Yan çevrilmiş telefon: başlat düğmesi kaydırırken de görünür. */
@media (max-height: 560px) and (min-width: 560px) {
  .alt-alan {
    position: sticky;
    z-index: 1;
    bottom: 0;
  }
}
</style>
