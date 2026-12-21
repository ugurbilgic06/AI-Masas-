<script lang="ts">
  // Hesap: dil, nota adları, el, kulaklık, metronom sesi, gecikme, hocanın hafızası, canlı hoca hakkı, verileri silme.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { SURUM, destekAdresi } from "../cekirdek/ortam";
  import { sunucudaSil } from "../cekirdek/api";
  import { yereliSil } from "../cekirdek/depo";
  import { dk, tarihYaz } from "../cekirdek/yardimci";
  import { disAc } from "../cekirdek/platform";
  import { turkceMi } from "../dil/dil";
  import DilDugmesi from "../tasarim/bilesenler/DilDugmesi.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  const ayar = $derived(ui.kayit.ayar);
  let silPaneli = $state(false);
  let siliniyor = $state(false);

  function degistir<K extends keyof typeof ui.kayit.ayar>(k: K, v: (typeof ui.kayit.ayar)[K]) {
    ui.kayit.ayar[k] = v;
    ui.kaydet();
  }

  function notSil(id: string) {
    ui.kayit.hafiza = (ui.kayit.hafiza ?? []).filter((n) => n.id !== id);
    ui.kaydet();
  }

  async function hepsiniSil() {
    siliniyor = true;
    const cihaz = ui.kayit.cihaz;
    const ok = await sunucudaSil(cihaz);
    ui.kayit = yereliSil(cihaz);
    siliniyor = false;
    silPaneli = false;
    ui.bildir(ok ? t("Verilerin silindi.") : t("Telefondaki verilerin silindi. Sunucuya ulaşılamadı; internet gelince tekrar dene."));
    ui.kayit.karsilandi = false;
    ui.kaydet();
    ui.ekran = { ad: "karsilama" };
  }
</script>

<main class="ekran sekmeli">
  <div class="sayfa">
    <header class="baslik">
      <p class="etiket">{t("Hesap")}</p>
      <h1 class="h1">{t("Ayarlar")}</h1>
    </header>

    <section class="bolum">
      <h2 class="etiket bas">{t("Canlı hoca")}</h2>
      <div class="grup">
        <div class="satir">
          <Simge ad="hoca" />
          <span class="dolgu">{ui.durum.kalan_sn != null ? t("{0} hakkın var", dk(ui.durum.kalan_sn)) : t("Hak bilgisi alınamadı")}<small>{t("Ücretsiz deneme süresi. Abonelik yakında.")}</small></span>
        </div>
        <button type="button" class="satir" role="switch" aria-checked={ayar.hafiza !== false} onclick={() => degistir("hafiza", ayar.hafiza === false)}>
          <span class="dolgu">{t("Hocanın hafızası")}<small>{t("Hoca seni hatırlasın diye kısa notlar alır. Notlar yalnız bu telefonda durur.")}</small></span>
          <span class={["anahtar", { acik: ayar.hafiza !== false }]}><i></i></span>
        </button>
        {#if ui.kayit.hafiza?.length}
          {#each ui.kayit.hafiza as n (n.id)}
            <div class="satir not">
              <span class="dolgu">{n.metin}<small>{tarihYaz(n.t)}</small></span>
              <button type="button" class="ikon-dugme" aria-label={t("Notu sil")} onclick={() => notSil(n.id)}><Simge ad="sil" boyut={20} /></button>
            </div>
          {/each}
        {/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="etiket bas">{t("Çalış")}</h2>
      <div class="grup">
        <DilDugmesi genis />
        <div class="satir">
          <span class="dolgu">{t("Nota adları")}</span>
          <div class="segment">
            <button type="button" class={{ sec: ui.adlandirma === "solfej" }} aria-pressed={ui.adlandirma === "solfej"} onclick={() => degistir("ad", "solfej")}>Do Re Mi</button>
            <button type="button" class={{ sec: ui.adlandirma === "harf" }} aria-pressed={ui.adlandirma === "harf"} onclick={() => degistir("ad", "harf")}>C D E</button>
          </div>
        </div>
        <div class="satir">
          <span class="dolgu">{t("Çaldığın el")}<small>{t("Solaksan akor şekilleri aynalanır.")}</small></span>
          <div class="segment">
            <button type="button" class={{ sec: ayar.el !== "sol" }} aria-pressed={ayar.el !== "sol"} onclick={() => degistir("el", "sag")}>{t("Sağ")}</button>
            <button type="button" class={{ sec: ayar.el === "sol" }} aria-pressed={ayar.el === "sol"} onclick={() => degistir("el", "sol")}>{t("Sol")}</button>
          </div>
        </div>
        <button type="button" class="satir" role="switch" aria-checked={ayar.kulaklik} onclick={() => degistir("kulaklik", !ayar.kulaklik)}>
          <Simge ad="kulaklik" />
          <span class="dolgu">{t("Kulaklık takıyorum")}<small>{t("Hoca konuşurken de seni duyar. Metronom tıkları mikrofona karışmaz.")}</small></span>
          <span class={["anahtar", { acik: ayar.kulaklik }]}><i></i></span>
        </button>
        <label class="satir">
          <Simge ad="metronom" />
          <span class="dolgu">{t("Metronom sesi")}</span>
          <input type="range" min="0.1" max="1" step="0.05" value={ayar.metronom ?? 0.8} oninput={(ev) => degistir("metronom", +(ev.currentTarget as HTMLInputElement).value)} />
        </label>
        <div class="satir">
          <span class="dolgu">{t("Ses gecikmesi")}<small>{ayar.gecikme != null ? t("{0} ms. Telefon her çalışta sayım tıklarından kendisi ölçer.", Math.round(ayar.gecikme * 1000)) : t("Henüz ölçülmedi. İlk çalışta sayım tıklarından ölçülür.")}</small></span>
          {#if ayar.gecikme != null}<button type="button" class="dugme ince orta" onclick={() => degistir("gecikme", null)}>{t("Sıfırla")}</button>{/if}
        </div>
      </div>
    </section>

    <section class="bolum">
      <h2 class="etiket bas">{t("Gizlilik ve destek")}</h2>
      <div class="grup">
        <p class="satir bilgi">{t("Alıştırma kayıtların ve notaların telefonda değerlendirilir, telefondan çıkmaz. Canlı hocayla derste sesin, kamera kareleri ve telefonun ölçüm raporu hocaya gider; sunucumuzda saklanmaz.")}</p>
        <button type="button" class="satir" onclick={() => disAc(destekAdresi(turkceMi()))}>
          <span class="dolgu">{t("Destek")}</span>
          <Simge ad="disari" boyut={18} />
        </button>
        <button type="button" class="satir tehlike" onclick={() => (silPaneli = true)}>
          <Simge ad="sil" />
          <span class="dolgu">{t("Verilerimi sil")}</span>
        </button>
      </div>
      <p class="kucuk soluk-yazi surum">{t("Sürüm {0}", SURUM)}</p>
    </section>
  </div>
</main>

{#if silPaneli}
  <Panel baslik={t("Verilerimi sil")} kapat={() => (silPaneli = false)}>
    <div class="sil">
      <p>{t("İlerlemen, hocanın notları ve ayarların bu telefondan, canlı hoca kullanım kayıtların sunucudan silinir. Bu geri alınamaz.")}</p>
      <button type="button" class="dugme tehlike-dugme" disabled={siliniyor} onclick={hepsiniSil}>{siliniyor ? t("Siliniyor…") : t("Evet, hepsini sil")}</button>
      <button type="button" class="dugme ince" onclick={() => (silPaneli = false)}>{t("Vazgeç")}</button>
    </div>
  </Panel>
{/if}

<style>
  .baslik {
    padding: 22px 0 4px;
  }

  .bas {
    margin-bottom: 8px;
  }

  .satir input[type="range"] {
    width: 42%;
    accent-color: var(--vurgu);
  }

  .bilgi {
    color: var(--ikincil);
    font-size: 14.5px;
    font-weight: 450;
    line-height: 1.45;
  }

  .not {
    font-size: 15px;
    font-weight: 500;
  }

  .tehlike {
    color: var(--tehlike);
  }

  .surum {
    margin-top: 12px;
    text-align: center;
  }

  .sil {
    display: grid;
    gap: 12px;
    padding-bottom: 8px;
  }

  .tehlike-dugme {
    border-color: var(--tehlike);
    background: var(--tehlike);
  }
</style>
