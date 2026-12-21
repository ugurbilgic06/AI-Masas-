<script lang="ts">
  // "Hocayı bildir" (Google Play yapay zekâ içerik kuralı): hocanın uygunsuz, yanlış ya da tehlikeli bir sözünü bildirir.
  // Bildirimle hocanın son sözleri (iz) gider; görüntü ve ses gitmez. Canlı şeritten ve Ayarlar'dan açılır.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { bildirGonder, type BildirimNedeni } from "../cekirdek/api";
  import Panel from "../tasarim/bilesenler/Panel.svelte";

  let { kapat, ders = null, adim = null, sozler = [] }: { kapat: () => void; ders?: string | null; adim?: number | null; sozler?: string[] } = $props();

  const NEDENLER: [BildirimNedeni, string][] = [
    ["uygunsuz", t("Uygunsuz ya da kırıcı")],
    ["yanlis", t("Yanlış ya da tehlikeli bilgi")],
    ["teknik", t("Teknik sorun")],
    ["diger", t("Diğer")],
  ];
  let neden = $state<BildirimNedeni | "">("");
  let not = $state("");
  let gonderiliyor = $state(false);

  async function gonder() {
    if (!neden || gonderiliyor) return;
    gonderiliyor = true;
    const simdi = Date.now();
    const notlar = sozler
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .slice(-8)
      .map((metin) => ({ t: simdi, metin: metin.slice(0, 300) }));
    const ok = await bildirGonder(ui.kayit.cihaz, neden, not.trim().slice(0, 500), ders, adim, notlar);
    gonderiliyor = false;
    kapat();
    ui.bildir(ok ? t("Teşekkürler, bildirimin bize ulaştı.") : t("Gönderilemedi. info@vardan.systems adresine yazabilirsin."), 5000);
  }
</script>

<Panel baslik={t("Hocayı bildir")} {kapat}>
  <div class="bildir">
    <p class="aciklama">{t("Hocanın söylediği uygunsuz, yanlış ya da tehlikeli bir şeyi bize bildir. Bildirimle hocanın son sözleri gider; görüntü ve ses gitmez.")}</p>
    <div class="nedenler" role="radiogroup" aria-label={t("Bildirim nedeni")}>
      {#each NEDENLER as [deger, metin] (deger)}
        <button type="button" class="satir" role="radio" aria-checked={neden === deger} onclick={() => (neden = deger)}>
          <span class={["yuv", { sec: neden === deger }]} aria-hidden="true"></span>{metin}
        </button>
      {/each}
    </div>
    <textarea bind:value={not} maxlength="500" rows="3" placeholder={t("İstersen ne olduğunu kısaca yaz")}></textarea>
    <button type="button" class="dugme koyu" disabled={!neden || gonderiliyor} onclick={gonder}>{gonderiliyor ? t("Gönderiliyor…") : t("Gönder")}</button>
  </div>
</Panel>

<style>
  .bildir {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 4px var(--kenar) 8px;
  }

  .aciklama {
    margin: 0;
    font-size: 15px;
    line-height: 1.45;
    color: var(--ikincil);
  }

  .nedenler {
    display: flex;
    flex-direction: column;
    border: 1.5px solid var(--cizgi);
    border-radius: 16px;
    overflow: hidden;
  }

  .satir {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    padding: 0 16px;
    border: 0;
    border-bottom: 1px solid var(--cizgi);
    background: var(--kagit);
    color: var(--murekkep);
    font: inherit;
    font-size: 16px;
    text-align: start;
  }

  .satir:last-child {
    border-bottom: 0;
  }

  .yuv {
    flex: none;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 2px solid var(--cizgi);
    transition: border 120ms ease;
  }

  .yuv.sec {
    border: 7px solid var(--murekkep);
  }

  textarea {
    display: block;
    width: 100%;
    padding: 12px 14px;
    border: 1.5px solid var(--cizgi);
    border-radius: 14px;
    background: var(--kagit);
    color: var(--murekkep);
    font: inherit;
    font-size: 16px;
    line-height: 1.4;
    resize: none;
  }

  textarea:focus {
    outline: none;
    border-color: var(--murekkep);
  }
</style>
