<script lang="ts">
  // İnceleme erişimi: Google Play incelemecisi, Play Console'daki inceleme notundaki kodu girer ve bu telefonda Mantia Pro
  // açılır (dakikalar her gün yenilenir). Yalnız Android'de görünür; iPhone'da yok (Apple 3.1.1).
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import { geri, incelemeKoduGir, ui } from "../cekirdek/uygulama.svelte";

  let kod = $state("");
  let bekliyor = $state(false);
  let hata = $state("");

  async function gonder(e: SubmitEvent) {
    e.preventDefault();
    if (!kod.trim() || bekliyor) return;
    bekliyor = true;
    hata = "";
    const r = await incelemeKoduGir(kod);
    bekliyor = false;
    if (r.ok) ui.panel = null;
    else hata = r.neden ?? "";
  }
</script>

<Yaprak baslik={t("Review access")} kapat={geri}>
  <p class="aciklama">{t("For app store reviewers: enter the access code from the review notes to unlock Mantia Pro on this phone.")}</p>
  <form onsubmit={gonder}>
    <input
      class="alan"
      bind:value={kod}
      maxlength="64"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      aria-label={t("Access code")}
      placeholder={t("Access code")}
    />
    {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
    <button class="dugme orta" type="submit" disabled={!kod.trim() || bekliyor}>{bekliyor ? t("Checking…") : t("Unlock")}</button>
  </form>
</Yaprak>

<style>
.aciklama {
  margin-bottom: 0.875rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.alan {
  width: 100%;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.alan::placeholder {
  letter-spacing: normal;
  text-transform: none;
}

.hata {
  margin-top: 0.625rem;
  color: var(--tehlike);
  font-size: 1rem;
  line-height: 1.45;
}

.dugme.orta {
  width: 100%;
  margin-top: 1.125rem;
}
</style>
