<script lang="ts">
  import { t } from "../dil/dil";
  // Şefi bildir: uygunsuz, yanlış ya da tehlikeli bir yanıt. Ekran notları gider, görüntü ve ses gitmez.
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
    const tarif = ders.etkin?.tarif ?? ders.tarif ?? ui.tarif;
    const ok = await bildirGonder({
      cihaz: kayit.cihaz,
      neden,
      not: not.slice(0, 500),
      tarif: tarif?.id ?? null,
      adim: ders.etkin ? ders.etkin.ilerleme.adim : null,
      ders_suruyor: !!ders.etkin,
      notlar: sonNotlar.slice(-8),
    });
    gonderiliyor = false;
    ui.panel = null;
    bildir(ok ? t("Teşekkürler, bildirimin bize ulaştı.") : t("Gönderilemedi. info@vardan.systems adresine yazabilirsin."), 5000);
  }
</script>

<Yaprak baslik={t("Şefi bildir")} kapat={geri}>
  <p class="aciklama">{t("Şefin söylediği uygunsuz, yanlış ya da tehlikeli bir şeyi bize bildir. Bildirimle birlikte son dersindeki ekran notları gider; görüntü ve ses gitmez.")}</p>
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
    margin-bottom: 10px;
    font-size: 14.5px;
    line-height: 1.45;
    color: var(--ikincil);
  }
  .yuv {
    flex: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1.5px solid var(--kontrol-cizgi);
    transition: border var(--hizli) var(--egri);
  }
  .yuv.sec {
    border: 6px solid var(--murekkep);
  }
  textarea {
    display: block;
    width: 100%;
    margin: 8px 0 14px;
    padding: 12px;
    border: 1.5px solid var(--cizgi);
    border-radius: 12px;
    background: var(--kagit);
    resize: none;
    line-height: 1.4;
  }
  textarea:focus {
    outline: none;
    border-color: var(--murekkep);
  }
</style>
