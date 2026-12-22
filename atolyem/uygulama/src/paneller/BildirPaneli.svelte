<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Hocayı bildir: uygunsuz, yanlış ya da tehlikeli bir yanıt. Ekran notları gider, görüntü ve ses gitmez.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import { bildir, ders, geri, kayit, sonNotlar, ui } from "../cekirdek/uygulama.svelte";
  import { bildirGonder } from "../cekirdek/api";

  const NEDENLER: [string, string][] = [
    ["uygunsuz", t("Uygunsuz ya da kırıcı")],
    ["yanlis", t("Yanlış ya da tehlikeli bilgi")],
    ["teknik", t("Teknik sorun")],
    ["diger", t("Diğer")],
  ];
  let neden = $state("");
  let not = $state("");
  let gonderiliyor = $state(false);

  async function gonder() {
    if (!neden || gonderiliyor) return;
    gonderiliyor = true;
    const proje = ders.etkin?.proje ?? ders.proje ?? ui.proje;
    const ok = await bildirGonder({
      cihaz: kayit.cihaz,
      neden,
      not: not.slice(0, 500),
      proje: proje?.id ?? null,
      adim: ders.etkin ? ders.etkin.ilerleme.adim : null,
      ders_suruyor: !!ders.etkin,
      notlar: sonNotlar.slice(-8),
    });
    gonderiliyor = false;
    ui.panel = null;
    bildir(ok ? t("Teşekkürler, bildirimin bize ulaştı.") : t("Gönderilemedi. info@vardan.systems adresine yazabilirsin."), 5000);
  }
</script>

<Yaprak baslik={t("Hocayı bildir")} kapat={geri}>
  <p class="aciklama">{t("Hocanın söylediği uygunsuz, yanlış ya da tehlikeli bir şeyi bize bildir. Bildirimle birlikte son dersindeki ekran notları gider; görüntü ve ses gitmez.")}</p>
  <div role="radiogroup" aria-label={t("Bildirim nedeni")}>
    {#each NEDENLER as [deger, metin]}
      <button class="satir" role="radio" aria-checked={neden === deger} onclick={() => (neden = deger)}>
        <span class={["yuv", { sec: neden === deger }]}></span>{metin}
      </button>
    {/each}
  </div>
  <textarea bind:value={not} maxlength="500" rows="3" placeholder={t("İstersen ne olduğunu kısaca yaz")}></textarea>
  <button class="dugme orta" disabled={!neden || gonderiliyor} onclick={gonder}>{gonderiliyor ? t("Gönderiliyor…") : t("Gönder")}</button>
</Yaprak>

<style>
  .aciklama {
    margin-bottom: 16px;
    color: var(--ikincil);
    font-size: 15.5px;
    line-height: 1.48;
  }

  [role="radiogroup"] {
    border-top: 1px solid var(--murekkep);
  }

  .satir {
    min-height: 56px;
    font-size: 16px;
  }

  .satir:first-child {
    border-top: 0;
  }

  .satir[aria-checked="true"] {
    font-weight: 650;
  }

  .yuv {
    flex: none;
    width: 21px;
    height: 21px;
    border: 1.5px solid var(--cizgi-guclu);
    border-radius: 50%;
    background: var(--beyaz);
  }

  .yuv.sec {
    border: 6px solid var(--murekkep);
  }

  textarea {
    display: block;
    width: 100%;
    min-height: 112px;
    margin: 11px 0 16px;
    scroll-margin-bottom: 74px; /* klavye açıkken altındaki "Gönder" de görünsün */
    padding: 13px;
    appearance: none;
    -webkit-appearance: none;
    border: 1px solid var(--cizgi-guclu);
    border-radius: 7px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 16px;
    line-height: 1.45;
    resize: none;
  }

  textarea:focus {
    border-color: var(--murekkep);
    outline: 1px solid var(--murekkep);
    outline-offset: 0;
  }
</style>
