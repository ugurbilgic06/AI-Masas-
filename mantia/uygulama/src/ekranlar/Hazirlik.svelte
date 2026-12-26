<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../dil/dil";
  import { aboneMi, defter, durum, elKapali, elOnayGeriAl, elOnayVer, geri, git, hafizaVar, hazirlikAc, hazirliktanDevam, kayit, okumaBaslat, panelAc, profilVar, servisMesaji, ui, ucretliKapali, type OkumaSecenegi } from "../cekirdek/uygulama.svelte";
  import { saat, sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { rehberBul } from "../okuma/rehberler";
  import { kartCek } from "../okuma/tarot";
  import { paraAt, type Cizgi } from "../okuma/iching";
  import { fincanMi } from "../okuma/turler";
  import { acilimKartlari, rehberResmi, turResmi } from "../tasarim/okuma/gorseller";
  import "../tasarim/okuma/okuma.css";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";
  import HazirlikKartlari from "../tasarim/bilesenler/HazirlikKartlari.svelte";
  import OkumaTurleri from "../tasarim/bilesenler/OkumaTurleri.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";

  // App her yeni hazırlık için bu bileşeni yeniden kurar. Dakika sayfasına gidip gelince aynı seçimler kullanılır.
  const h = ui.hazirlik!;
  const tur = ui.tur!;
  const d = h.devam;
  const kaydi = $derived(d?.defterId ? defter().find((k) => k.id === d.defterId) : null);
  const kartlar = d ? acilimKartlari(d) : [];
  const cizgiler = (d?.cizgiler.length ? d.cizgiler : d?.atilan) as Cizgi[] | undefined;
  const rehber = $derived(rehberBul(h.rehber ?? kayit.ayar.rehber));
  const mesaj = $derived(servisMesaji());
  const sn = $derived(durum.kalan_sn);
  const kota = $derived(sn != null && sn < 15);
  const profilGerek = $derived(tur.id === "sayi" && !profilVar());
  const elMi = tur.id === "el";
  let elKabul = $state(false);
  let elAlani = $state<HTMLElement>();
  const elHazir = $derived(!elMi || (!elKapali() && (!!kayit.elOnay || elKabul)));
  const sesli = $derived(!tur.kamera || (d ? !!d.cekilen?.length || d.atilan?.length === 6 : h.benimIcin));
  const izin = $derived(sesli ? t("Microphone access is required.") : t("Mantia needs camera and microphone access."));

  // Devamda deste, atış ve fincan seçimi yeniden yapılmaz.
  const devamIpucu = $derived.by(() => {
    if (!d) return null;
    if (tur.id === "tarot") return d.kartlar.length || d.cekilen?.length
      ? t("Ask about any card, or what they say together.")
      : t("Keep your cards face down until your guide asks you to turn one over.");
    if (tur.id === "iching") return sesli || cizgiler?.length === 6
      ? t("Ask what the hexagram means for your question.")
      : t("Throw the coins and show them. Line {0} of 6.", (cizgiler?.length ?? 0) + 1);
    if (fincanMi(tur.id)) return t("Find good, even light. Daylight from a window is best.");
    return null;
  });

  let soruAcik = $state(!d || !!h.soru);
  let alan: HTMLTextAreaElement;
  const oneriler = [t("Love and relationships"), t("Work and money"), t("A decision I'm facing"), t("What's coming this month"), t("Just curious")];

  async function soruDegistir() {
    soruAcik = !soruAcik;
    if (soruAcik) {
      await tick();
      alan.focus();
      alan.scrollIntoView({ block: "nearest" });
    }
  }

  function basla() {
    if (!elHazir || mesaj || profilGerek) return;
    if (elMi && !kayit.elOnay) elOnayVer();
    if (d) return hazirliktanDevam();
    const secenek: OkumaSecenegi = { niyet: h.soru.trim().slice(0, 300) };
    if (tur.id === "tarot") {
      secenek.acilim = h.acilim;
      if (h.benimIcin) secenek.cekilen = kartCek(h.acilim === "uclu" ? 3 : 1);
    }
    if (fincanMi(tur.id)) secenek.fincanHazir = h.fincanHazir;
    if (tur.id === "iching" && h.benimIcin) secenek.atilan = Array.from({ length: 6 }, () => paraAt());
    okumaBaslat(tur, secenek);
  }
</script>

{#snippet secim(baslik: string, ilk: string, ikinci: string, secili: boolean, sec: (ilk: boolean) => void)}
  <fieldset>
    <legend>{baslik}</legend>
    <div class="secimler" role="radiogroup" aria-label={baslik}>
      {#each [ilk, ikinci] as ad, i}
        <button role="radio" aria-checked={secili === (i === 0)} onclick={() => sec(i === 0)}>
          {#if secili === (i === 0)}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{/if}
          {ad}
        </button>
      {/each}
    </div>
  </fieldset>
{/snippet}

<div class="okuma-sayfasi hazirlik">
  <div class="gece kenarlar">
    <header class="ust-cubuk icerik">
      <button class="geri" onclick={geri} aria-label={t("Back")}><Simge ad="geri" boyut={25} /></button>
      <h1>{d ? (kartlar.length ? tur.ad() : t("Your reading")) : t("New reading")}</h1>
      <button class="sade" onclick={() => d ? hazirlikAc(tur.id) : panelAc("turler")}>
        {d ? t("New reading") : t("Change")}
      </button>
    </header>
  </div>

  <div class="ekran kaydir">
    <div class="gece kenarlar">
      <div class="icerik">
        {#if kartlar.length}
          <HazirlikKartlari {kartlar} />
        {:else}
          <div class="giris">
            <div>
              <h2>{tur.ad()}</h2>
              {#if !d}<p>{tur.kisa()}</p>{/if}
            </div>
            {#if d && tur.id === "tarot"}
              <Simge ad="kart" boyut={80} kalinlik={0.85} />
            {:else if tur.id === "iching" && cizgiler?.length}
              <AltigramCizimi {cizgiler} genislik={96} />
            {:else}
              <img src={turResmi(tur.id)} alt="" />
            {/if}
          </div>
        {/if}
      </div>
    </div>

    <div class="keten kenarlar">
      <div class="icerik ayarlar">
        {#if d}
          <section class="onceki">
            <h2 dir="auto">{d.niyet.trim() || sonZaman(d.t)}</h2>
            <p dir="auto">{d.ozet || kaydi?.ozet || t("Your guide remembers this reading and picks up where you left off.")}</p>
          </section>
        {:else if tur.id === "tarot"}
          {@render secim(t("Spread"), t("One card"), t("Past · Present · Future"), h.acilim === "tek", (tek) => h.acilim = tek ? "tek" : "uclu")}
          {@render secim(t("Cards"), t("I have a deck"), t("Draw for me"), !h.benimIcin, (kendi) => h.benimIcin = !kendi)}
        {:else if tur.id === "iching"}
          {@render secim(t("Coins"), t("I have coins"), t("Throw for me"), !h.benimIcin, (kendi) => h.benimIcin = !kendi)}
        {:else if fincanMi(tur.id)}
          {@render secim(t("Your cup"), t("It's ready to read"), t("Prepare it with my guide"), h.fincanHazir, (hazir) => h.fincanHazir = hazir)}
        {/if}

        {#if elMi}
          <section class="el-onay" bind:this={elAlani} aria-labelledby="hz-el">
            <h2 id="hz-el"><Simge ad="kilit" boyut={19} />{t("Your hand, your choice")}</h2>
            {#if elKapali()}
              <p role="status">{t("Palm reading isn't available in your state. Your other readings work as usual.")}</p>
            {:else}
              <p>{t("During the reading, live video of your hand goes to Google Gemini through OpenRouter, like the other camera readings. Mantia doesn't save these images, doesn't measure your hand and doesn't make a hand print or any other biometric template. Google may keep the video for up to 55 days to check for abuse. No photo of your hand is kept in your journal or on a share card.")}</p>
              {#if kayit.elOnay}
                <p class="el-verildi">
                  <Simge ad="tamam" boyut={17} kalinlik={2.2} />{t("You agreed on {0}.", tarihYaz(kayit.elOnay))}
                  <button class="sade" onclick={elOnayGeriAl}>{t("Withdraw")}</button>
                </p>
              {:else}
                <OnayKutusu bind:checked={elKabul}>{t("I agree to show my palm to the camera for palm readings.")}</OnayKutusu>
              {/if}
            {/if}
          </section>
        {/if}

        <button class="rehber" disabled={h.kaynak === "yarim"} aria-haspopup="dialog" onclick={() => panelAc("rehberSec")}>
          <img src={rehberResmi(rehber.id)} alt="" />
          <span class="ad"><b>{rehber.ad}</b><small>{rehber.unvan()}</small></span>
          {#if h.kaynak !== "yarim"}<span class="sade">{t("Change")} <Simge ad="sag" boyut={20} /></span>{/if}
        </button>

        <div class="soru-satiri">
          {#if d}
            <button class="sade" aria-expanded={soruAcik} aria-controls="soru-alani" onclick={soruDegistir}>
              <Simge ad={soruAcik ? "kapat" : h.soru ? "kalem" : "arti"} boyut={18} />
              {soruAcik ? t("Close") : h.soru ? t("Edit") : t("Add a follow-up question")}
            </button>
          {:else}
            <label for="hz-niyet">{tur.kamera ? t("Your question or intention") : t("What would you like to talk about?")}</label>
          {/if}
          <button class="sade" aria-haspopup="dialog" onclick={() => panelAc("adimlar")}>{t("Get ready")} <Simge ad="sag" boyut={17} /></button>
        </div>
        <div id="soru-alani" hidden={!soruAcik}>
          {#if d}<label for="hz-niyet">{t("Add a follow-up question")}</label>{/if}
          <textarea id="hz-niyet" class="alan" rows="3" maxlength="300" placeholder={t("Optional. You can also just say it out loud.")} bind:this={alan} bind:value={h.soru}></textarea>
          <div class="oneriler">
            {#each oneriler as o}
              <button onclick={() => h.soru = o}>{o}</button>
            {/each}
          </div>
        </div>
        {#if !soruAcik && h.soru}<p dir="auto">{h.soru}</p>{/if}
      </div>
    </div>
  </div>

  <footer class="alt-eylem kenarlar">
    <div class="icerik">
      {#if mesaj}
        <p class="servis" role="status">{mesaj}</p>
      {:else if kota && !profilGerek}
        <p class="servis" role="status">
          {durum.inceleme ? t("Today's review minutes are used up. They renew tomorrow.") : aboneMi() ? t("This month's live minutes are used up.") : t("Your free minutes are used up.")}
        </p>
      {/if}
      {#if profilGerek}
        <p class="gerekce">{t("Your numbers come from your birth date and full birth name.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}><Simge ad="harita" boyut={22} /> {t("Add your birth details")}</button>
      {:else}
        <div class="butce">
          <span>
            {#if sn != null}
              <b class={{ az: sn < tur.dk * 60 }}>{sn < 60 ? t("Time left {0}", saat(sn)) : t("{0} min left", Math.floor(sn / 60))}</b> ·
            {/if}
            {t("about {0} min", tur.dk)}
          </span>
          {#if !ucretliKapali() && !durum.inceleme}
            <button class="sade" onclick={() => git("abonelik")}>{t("Get minutes")}</button>
          {/if}
        </div>
        {#if elMi && !elHazir && !elKapali()}
          <button class="sade onaya" onclick={() => elAlani?.scrollIntoView({ block: "nearest" })}>{t("Palm reading needs your consent in the app first.")}</button>
        {:else}
          <button class="izin" aria-haspopup="dialog" onclick={() => panelAc("izin")}>
            <span>{izin} <Simge ad="bilgi" boyut={16} /></span>
            <small>{t("Your minutes start when {0} joins.", rehber.ad)}</small>
          </button>
        {/if}
        <button class="dugme baslat" data-okuma-baslat disabled={!!mesaj || !elHazir} onclick={basla}>
          <Simge ad={sesli ? "mik" : "kamera"} boyut={22} kalinlik={2} />
          {d ? t("Continue with {0}", rehber.ad) : tur.kamera ? t("Start live reading") : t("Start conversation")}
        </button>
      {/if}
    </div>
    <p class="yasal">{t("Mantia is for entertainment and self-reflection. Your guide is an AI.")}</p>
  </footer>
</div>

{#if ui.panel === "turler"}
  <Yaprak baslik={t("New reading")} kapat={geri}><OkumaTurleri /></Yaprak>
{:else if ui.panel === "adimlar"}
  <Yaprak baslik={t("Get ready")} kapat={geri}>
    <div class="ayrinti">
      {#if kaydi}
        <button class="bag" onclick={() => { ui.kayitId = kaydi!.id; git("kayit"); }}>{t("Open journal")} <Simge ad="sag" boyut={17} /></button>
      {/if}
      <h3>{tur.ad()}</h3>
      {#if d}<p>{devamIpucu ?? tur.kisa()}</p>{/if}
      <p>{tur.gelenek()}</p>
      {#if !devamIpucu}
        <ol>
          {#each tur.hazirlik() as adim}<li>{adim}</li>{/each}
        </ol>
      {/if}
      <p>{t("Talk in any language you like. {0} answers in yours.", rehber.ad)}</p>
      {#if hafizaVar()}<p>{t("{0} remembers your earlier readings from your journal.", rehber.ad)}</p>{/if}
    </div>
  </Yaprak>
{:else if ui.panel === "izin"}
  <Yaprak baslik={t("What your guide receives.")} kapat={geri}>
    <div class="ayrinti">
      <b>{izin}</b>
      <p>{t("During a live reading, frames, your voice, a short summary of your chart and short notes from your recent readings go to Google Gemini through OpenRouter so your guide can answer you. Mantia doesn't record or store them. Google may keep them for up to 55 days to check for abuse. Your exact birth details stay on this phone, and you can turn the reading notes off in Settings.")}</p>
      <p>{t("Show the cup, cards, coins or your open hand, never your face. Palm reading asks for its own consent first, and Mantia never reads faces.")}</p>
      <p>{t("Selene, Orion and Nova are AI voices, not people and not psychics. They can be wrong.")}</p>
    </div>
  </Yaprak>
{/if}

<style>
.hazirlik {
  padding-top: 0;
  padding-bottom: max(var(--alt), clamp(0px, calc(0.18 * var(--ekran) - 118px), 34px));
  background: var(--okuma-alt);
}
.hazirlik > .gece {
  padding-top: max(var(--ust), clamp(0px, calc(0.18 * var(--ekran) - 105px), 47px));
}
.ust-cubuk {
  display: grid;
  grid-template-columns: minmax(44px, 1fr) minmax(0, auto) minmax(44px, 1fr);
  gap: 0.375rem;
  padding-block: 0.25rem;
  min-height: clamp(52px, calc(0.0625 * var(--ekran)), 58px);
}
.geri {
  display: grid;
  justify-self: start;
  place-items: center;
  margin-inline-start: -0.625rem;
}
h1 {
  max-width: 44vw;
  font-size: clamp(1.5rem, calc(0.035 * var(--ekran)), 1.875rem);
  text-align: center;
}
.ust-cubuk .sade {
  justify-self: end;
  text-align: end;
  font-size: 0.875rem;
  max-width: 100%;
}
.kaydir {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0;
  scroll-padding-block: 0.875rem;
  background: var(--okuma-kagit);
}
.kaydir > .gece { flex: none; }
.kaydir > .keten { flex: 1 0 auto; }
.giris {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 32%;
  align-items: center;
  gap: 0.75rem;
  padding-block: 0.625rem 1.1875rem;
}
.giris h2 { font-size: clamp(1.4375rem, 6.75vw, 1.75rem); }
.giris p {
  margin-top: 0.375rem;
  font-size: 0.9375rem;
  color: var(--gok-ikincil);
  text-wrap: pretty;
}
.giris img {
  width: 100%;
  height: clamp(86px, calc(0.14 * var(--ekran)), 136px);
  object-fit: contain;
}
.ayarlar { padding-block: clamp(10px, calc(0.04 * var(--ekran) - 16px), 22px) 0.5rem; }
.onceki h2 {
  font-size: clamp(1.3125rem, 6.1vw, 1.5625rem);
  margin-bottom: 0.375rem;
}
.onceki p, .el-onay p {
  color: var(--ikincil);
  line-height: 1.4;
  text-wrap: pretty;
}
.onceki p { color: color-mix(in srgb, var(--ikincil) 60%, var(--murekkep)); }
fieldset { min-width: 0; border: 0; padding: 0; margin: 0; }
fieldset + fieldset, .onceki + .el-onay { margin-top: 1rem; }
legend, label { padding: 0; font-weight: 680; }
.secimler, .oneriler, .el-verildi {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 0.25rem 0.625rem;
}
.secimler button, .oneriler button {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1 1 auto;
  gap: 0.25rem;
  padding: 0.5rem 0.25rem;
  border-bottom: 2px solid var(--cizgi);
  font-size: 0.9375rem;
  font-weight: 610;
  line-height: 1.28;
  text-align: center;
}
.secimler [aria-checked=true] {
  border-color: var(--vurgu-yazi);
  color: var(--vurgu-yazi);
}
.el-onay h2 {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 1.25rem;
}
.el-onay p { font-size: 0.9375rem; }
.el-verildi { align-items: center; }
.rehber {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) fit-content(40%);
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  min-height: clamp(56px, calc(0.08 * var(--ekran) + 2px), 74px);
  padding-block: 0.4375rem;
  margin-top: clamp(8px, calc(0.04 * var(--ekran) - 18px), 19px);
  border-block: 1px solid var(--cizgi);
  text-align: start;
}
.rehber:disabled {
  grid-template-columns: auto minmax(0, 1fr);
  color: var(--murekkep);
}
.rehber img { width: 45px; height: 45px; object-fit: contain; }
.rehber b { font-size: 1.0625rem; }
.rehber small { display: block; color: var(--ikincil); font-size: 0.875rem; }
.rehber .sade { justify-self: end; text-align: end; }
.soru-satiri, .butce {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-height: clamp(44px, calc(0.061 * var(--ekran)), 56px);
}
.soru-satiri .sade:last-child { max-width: 46%; text-align: end; }
.soru-satiri label { padding-block: 0.5rem; }
textarea.alan {
  border-radius: 0.375rem;
  padding: 0.6875rem 0.8125rem;
  font-size: 1rem;
  line-height: 1.3;
  scroll-margin-block: 0.625rem;
}
#soru-alani label { display: block; margin-bottom: 0.5rem; }
.oneriler { margin-block: 0.5rem; }
.oneriler button { color: var(--vurgu-yazi); border-width: 1px; }
.ayrinti {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.875rem;
}
.ayrinti ol { list-style: decimal; padding-inline-start: 1.5rem; }
.ayrinti li + li { margin-top: 0.625rem; }
.ayrinti li::marker { color: var(--vurgu-yazi); font-weight: 700; }
.alt-eylem {
  flex: none;
  max-height: 50%;
  overflow-y: auto;
  padding-block: clamp(0px, calc(0.03 * var(--ekran) - 19px), 7px) 0.375rem;
  border-top: 1px solid var(--cizgi);
  background: var(--okuma-alt);
  font-size: 0.875rem;
}
.alt-eylem .servis { padding-block: 0.375rem; }
.gerekce { padding-block: 0.75rem; }
.butce { min-height: 44px; }
.butce .sade { max-width: 42%; font-size: 0.875rem; text-align: end; }
.az { color: var(--tehlike); }
.izin {
  display: block;
  width: 100%;
  text-align: start;
  font-weight: 610;
  line-height: 1.3;
}
.izin :global(svg) {
  display: inline-block;
  vertical-align: middle;
  color: var(--vurgu-yazi);
}
.izin small {
  display: block;
  color: var(--ikincil);
  font-weight: 500;
  font-size: 0.8125rem;
}
.alt-eylem .onaya { text-align: start; }
.baslat { margin-top: clamp(4px, calc(0.03 * var(--ekran) - 15px), 12px); }
:global(:root[data-gorunum="acik"]) .baslat:enabled :global(svg) { color: var(--gok-altin); }
.alt-eylem .yasal { margin-top: clamp(6px, calc(0.02 * var(--ekran) - 7px), 11px); }
@media (max-height: 705px), (max-width: 355px) {
  .ust-cubuk { padding-block: 0; min-height: 44px; }
  h1 { font-size: 1.375rem; }
  .giris { grid-template-columns: minmax(0, 1fr) 25%; gap: 0.5rem; }
  .giris img { height: 80px; }
  .giris p { font-size: 0.875rem; }
  .onceki p { font-size: 0.9375rem; }
  .rehber { gap: 0.5rem; }
  .rehber img { width: 39px; height: 39px; }
  .soru-satiri .sade { font-size: 0.875rem; }
  .butce { font-size: 0.8125rem; }
  fieldset + fieldset { margin-top: 0.625rem; }
}
/* Kısa pencerede ve klavye açıkken başlık ve alt eylem de sayfayla kayar. */
@media (max-height: 540px) {
  .hazirlik { overflow-y: auto; }
  .hazirlik > .gece { flex: none; }
  .kaydir { flex: none; height: auto; overflow: visible; }
  .alt-eylem { max-height: none; overflow: visible; }
}
</style>
