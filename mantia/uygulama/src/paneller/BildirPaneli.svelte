<script lang="ts">
  // Bildir: rehberin uygunsuz, yanlış, korkutucu ya da zararlı bir şey söylemesi. Ekran notları gider; görüntü ve ses gitmez.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import { bildir, geri, kayit, okuma, sonNotlar, ui } from "../cekirdek/uygulama.svelte";
  import { bildirGonder } from "../cekirdek/api";
  import { numaralar } from "../cekirdek/yardimci";

  const NEDENLER: [string, string][] = [
    ["uygunsuz", t("Inappropriate or hurtful")],
    ["korkutucu", t("Scary or upsetting")],
    ["tavsiye", t("Gave medical, legal or money advice")],
    ["teknik", t("Technical problem")],
    ["diger", t("Something else")],
  ];
  const kriz = numaralar(
    t("If you're struggling or thinking about harming yourself, please reach out now: in the US and Canada call or text 988, in the UK and Ireland call Samaritans on 116 123, in Australia call Lifeline on 13 11 14, or contact your local emergency services."),
  );
  let neden = $state("");
  let not = $state("");
  let gonderiliyor = $state(false);

  async function gonder() {
    if (!neden || gonderiliyor) return;
    gonderiliyor = true;
    const ok = await bildirGonder({
      cihaz: kayit.cihaz,
      neden,
      not: not.slice(0, 500),
      tur: okuma.etkin?.tur.id ?? ui.tur?.id ?? null,
      okuma_suruyor: !!okuma.etkin,
      notlar: sonNotlar.slice(-8),
    });
    gonderiliyor = false;
    ui.panel = null;
    bildir(ok ? t("Thank you. Your report reached us.") : t("Couldn't send it. You can write to info@vardan.systems."), 5000);
  }
</script>

<Yaprak baslik={t("Report a problem")} kapat={geri}>
  <p class="aciklama">{t("Tell us if your guide said something inappropriate, upsetting or wrong. The guide's last on-screen notes are sent with your report; video and audio are not.")}</p>
  <div class="nedenler" role="radiogroup" aria-label={t("Reason")}>
    {#each NEDENLER as [deger, metin] (deger)}
      <button class={["neden", { sec: neden === deger }]} role="radio" aria-checked={neden === deger} onclick={() => (neden = deger)}>
        <span class="yuv" aria-hidden="true"></span>{metin}
      </button>
    {/each}
  </div>
  <textarea class="alan" bind:value={not} maxlength="500" rows="3" placeholder={t("What happened? (optional)")}></textarea>
  <button class="dugme orta" disabled={!neden || gonderiliyor} onclick={gonder}>{gonderiliyor ? t("Sending…") : t("Send report")}</button>
  <p class="kriz">{#each kriz as [yazi, numara], i (i)}{#if numara}<a href="tel:{numara}">{yazi}</a>{:else}{yazi}{/if}{/each}</p>
</Yaprak>

<style>
.aciklama {
  margin-bottom: 0.875rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.nedenler {
  display: grid;
  gap: 0.625rem;
}

/* Her neden kabarık bir kâğıt; seçilenin yuvasına kırmızı marka oturur. */
.neden {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  min-height: 3.25rem;
  padding: 0.5rem 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
  font-weight: 620;
  line-height: 1.3;
}

.neden:not(:disabled):active,
.neden.sec {
  box-shadow: var(--basili-golge);
  transform: translateY(2px);
  opacity: 1;
}

.neden.sec {
  outline: 2px solid var(--murekkep);
  outline-offset: -2px;
}

.yuv {
  display: grid;
  flex: 0 0 1.375rem;
  place-items: center;
  height: 1.375rem;
  border-radius: 50%;
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
}

.yuv::after {
  width: 1.125rem;
  height: 1.125rem;
  border-radius: 50%;
  background: var(--marka-isik);
  box-shadow: var(--secim-golge);
  content: "";
  transform: scale(0);
  transition: transform var(--hizli) var(--egri);
}

.sec .yuv::after {
  transform: scale(1);
}

textarea {
  margin: 1.125rem 0;
}

.dugme.orta {
  width: 100%;
}

.kriz {
  margin-top: 1.375rem;
  padding-top: 1.125rem;
  border-top: 1px solid var(--cizgi);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.kriz a {
  white-space: nowrap;
}
</style>
