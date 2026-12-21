<script lang="ts">
  // Bildir: rehberin uygunsuz, yanlış, korkutucu ya da zararlı bir şey söylemesi. Ekran notları gider; görüntü ve ses gitmez.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import { bildir, geri, kayit, okuma, sonNotlar, ui } from "../cekirdek/uygulama.svelte";
  import { bildirGonder } from "../cekirdek/api";

  const NEDENLER: [string, string][] = [
    ["uygunsuz", t("Inappropriate or hurtful")],
    ["korkutucu", t("Scary or upsetting")],
    ["tavsiye", t("Gave medical, legal or money advice")],
    ["teknik", t("Technical problem")],
    ["diger", t("Something else")],
  ];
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
    bildir(ok ? t("Thank you. Your report reached us.") : t("Couldn't send it. You can write to support@vardan.systems."), 5000);
  }
</script>

<Yaprak baslik={t("Report a problem")} kapat={geri}>
  <p class="aciklama">{t("Tell us if your guide said something inappropriate, upsetting or wrong. The guide's last on-screen notes are sent with your report; video and audio are not.")}</p>
  <div role="radiogroup" aria-label={t("Reason")}>
    {#each NEDENLER as [deger, metin] (deger)}
      <button class="satir" role="radio" aria-checked={neden === deger} onclick={() => (neden = deger)}>
        <span class={["yuv", { sec: neden === deger }]}></span>{metin}
      </button>
    {/each}
  </div>
  <textarea class="alan" bind:value={not} maxlength="500" rows="3" placeholder={t("What happened? (optional)")}></textarea>
  <button class="dugme orta" disabled={!neden || gonderiliyor} onclick={gonder}>{gonderiliyor ? t("Sending…") : t("Send report")}</button>
  <p class="kriz">{t("If you're struggling or thinking about harming yourself, please reach out now: in the US call or text 988, in the UK and Ireland call Samaritans on 116 123, or contact local emergency services.")}</p>
</Yaprak>

<style>
  .aciklama {
    margin-bottom: 10px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.45;
  }
  .yuv {
    flex: none;
    width: 20px;
    height: 20px;
    border: 1.5px solid var(--soluk);
    border-radius: 50%;
    transition: border var(--hizli) var(--egri);
  }
  .yuv.sec {
    border: 6px solid var(--vurgu);
  }
  textarea {
    margin: 8px 0 14px;
  }
  .kriz {
    margin-top: 16px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.5;
  }
</style>
