<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Hocayı bildir: uygunsuz, yanlış ya da tehlikeli bir yanıt. Ekran notları gider, görüntü ve ses gitmez.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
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
        <span class="yuv">{#if neden === deger}<Simge ad="tamam" boyut={18} kalinlik={3} />{/if}</span>{metin}
      </button>
    {/each}
  </div>
  <textarea bind:value={not} maxlength="500" rows="3" placeholder={t("İstersen ne olduğunu kısaca yaz")}></textarea>
  <button class="dugme" disabled={!neden || gonderiliyor} onclick={gonder}>{gonderiliyor ? t("Gönderiliyor…") : t("Gönder")}</button>
</Yaprak>

<style>
  .aciklama { margin-bottom: 16px; color: var(--ikincil); font-size: 16px; }
  .satir { font-size: 16px; }
  .satir[aria-checked="true"] {
    color: var(--secili-yazi);
    background: var(--secili);
    box-shadow: inset 0 0 0 1.5px var(--marka);
    font-weight: 700;
  }
  .yuv {
    flex: none;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1.8px solid var(--soluk);
    border-radius: 50%;
  }
  [aria-checked="true"] .yuv {
    background: var(--marka);
    border-color: var(--marka);
    color: var(--marka-yazi);
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 112px;
    margin: 16px 0;
    padding: 14px;
    appearance: none;
    border: 1px solid var(--cizgi-guclu);
    border-radius: var(--foto-kose);
    background: var(--alan);
    resize: none;
  }
  textarea:focus { outline-color: var(--marka); }
</style>
