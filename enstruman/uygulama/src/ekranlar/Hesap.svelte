<script lang="ts">
  // Hesap: plan ve dakikalar, ek dakika, geri yükleme, hocanın hafızası, dil, görünüm (açık/koyu), nota adları, el,
  // kulaklık, metronom sesi, gecikme, gizlilik, koşullar, destek, verileri silme, sürüm.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { SURUM, destekAdresi, yasalAdres } from "../cekirdek/ortam";
  import * as magaza from "../cekirdek/magaza";
  import { sunucudaSil } from "../cekirdek/api";
  import { yereliSil } from "../cekirdek/depo";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { disAc } from "../cekirdek/platform";
  import { turkceMi } from "../dil/dil";
  import DilDugmesi from "../tasarim/bilesenler/DilDugmesi.svelte";
  import Dalgalar from "../tasarim/bilesenler/Dalgalar.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import BildirPaneli from "../ders/BildirPaneli.svelte";

  const ayar = $derived(ui.kayit.ayar);
  let silPaneli = $state(false);
  let bildirPaneli = $state(false);
  // Ayarlar'dan bildirimde son canlı dersin izi gider (varsa).
  const sonDers = $derived(ui.kayit.son_ders ?? null);
  const sonIz = $derived(sonDers ? (ui.kayit.ilerleme[sonDers]?.iz ?? []) : []);
  let siliniyor = $state(false);
  let geriYukleniyor = $state(false);
  const ekDk = $derived(Math.max(0, Math.floor((ui.durum.paket_sn ?? 0) / 60)));
  const kalanDk = $derived(ui.durum.kalan_sn != null ? Math.max(0, Math.floor(ui.durum.kalan_sn / 60)) : null);
  // Aylık plan dakikası ve bu ay kalan plan dakikası (ek paketler hariç): hoca kartıtaki çubuk.
  // Sunucu abonelikte aylık hakkı mağaza bölgesine göre hesaplar (hak_sn); eski sunucuda planlardan.
  const planDk = $derived(
    ui.aboneMi
      ? ui.durum.donem === "abonelik" && ui.durum.hak_sn > 0
        ? Math.round(ui.durum.hak_sn / 60)
        : ui.durum.plan === "usta"
          ? (ui.durum.bolge === "dis" ? ui.durum.planlar?.usta_dk_dis : ui.durum.planlar?.usta_dk) ?? 65
          : (ui.durum.bolge === "dis" ? ui.durum.planlar?.hoca_dk_dis : ui.durum.planlar?.hoca_dk) ?? 45
      : null,
  );
  const tabanDk = $derived(ui.durum.taban_kalan_sn != null ? Math.max(0, Math.floor(ui.durum.taban_kalan_sn / 60)) : kalanDk);

  async function geriYukle() {
    if (geriYukleniyor) return;
    geriYukleniyor = true;
    if (!(await magaza.hazirla(ui.rcAnahtari, ui.kayit.cihaz))) {
      ui.bildir(t("Mağazaya ulaşılamadı. Biraz sonra tekrar dene."));
    } else {
      const s = await ui.geriYukle();
      if (s === "acildi") ui.bildir(t("Aboneliğin geri yüklendi."));
      else if (s === "bulundu") ui.bildir(t("Aboneliğin bulundu, birkaç dakika içinde açılacak."));
      else ui.bildir(s === "yok" ? t("Bu mağaza hesabında etkin bir Müzik Hocam aboneliği bulunamadı.") : t("Geri yükleme yapılamadı. Biraz sonra tekrar dene."));
    }
    geriYukleniyor = false;
  }

  function degistir<K extends keyof typeof ui.kayit.ayar>(k: K, v: (typeof ui.kayit.ayar)[K]) {
    ui.kayit.ayar[k] = v;
    ui.kaydet();
  }

  function notSil(id: string) {
    ui.kayit.hafiza = (ui.kayit.hafiza ?? []).filter((n) => n.id !== id);
    ui.kaydet();
  }

  function onayGeriAl() {
    ui.onayGeriAl();
    ui.bildir(t("Canlı hoca onayın geri alındı."));
  }

  async function hepsiniSil() {
    siliniyor = true;
    const cihaz = ui.kayit.cihaz;
    const ok = await sunucudaSil(cihaz);
    ui.kayit = yereliSil(cihaz, ui.kayit.sayac_gun, ui.kayit.hoca_adim, ui.kayit.odeme);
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
      <h1 class="h1">{t("Ayarlar")}</h1>
      <Isaret boyut={40} />
    </header>

    <section class="bakiye canli-kart">
      <Dalgalar />
      <div class="bakiye-ust">
        <span class="bakiye-plan"><Simge ad="hoca" boyut={20} />{ui.aboneMi ? magaza.planAdi(ui.durum.plan) : ui.durum.paket_sn ? t("Canlı hoca") : t("Ücretsiz deneme")}</span>
        {#if ui.aboneMi}<span class="aktif">{t("Etkin")}</span>{/if}
      </div>
      <b class="bakiye-sayi sayi">{kalanDk != null ? t("{0} dk kaldı", kalanDk) : t("Canlı hoca")}</b>
      {#if kalanDk == null}<span class="bakiye-alt">{t("Dakika bilgisi alınamadı. İnternetini kontrol et.")}</span>{/if}
      {#if planDk && tabanDk != null}
        <span class="iz" aria-hidden="true"><i style:width="{Math.min(100, (100 * tabanDk) / planDk)}%"></i></span>
        <span class="bakiye-alt sayi"><span>{t("{0} dk / ay", planDk)}</span>{#if ekDk > 0}<span>{t("+{0} dk ek", ekDk)}</span>{/if}</span>
      {:else if ekDk > 0}
        <span class="bakiye-alt sayi"><span>{t("{0} dk ek dakika, süresi dolmaz", ekDk)}</span></span>
      {/if}
      <div class="bakiye-dugmeler">
        <button type="button" class="dugme pirinc kucuk-dugme orta" onclick={() => (ui.aboneMi ? ui.abonelikYonet() : ui.git({ ad: "abonelik" }))}>{ui.aboneMi ? t("Aboneliği yönet") : t("Planları gör")}</button>
        {#if ui.satisMumkun}<button type="button" class="ek-al" onclick={() => ui.git({ ad: "abonelik", ek: true })}>{t("Ek dakika al")}<Simge ad="arti" boyut={18} /></button>{/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="h2 bas">{t("Canlı hoca")}</h2>
      <div class="grup">
        <button type="button" class="satir" role="switch" aria-checked={ayar.hafiza !== false} onclick={() => degistir("hafiza", ayar.hafiza === false)}>
          <span class="dolgu">{t("Hocanın hafızası")}<small>{t("Hoca seni hatırlasın diye kısa notlar alır. Notlar bu telefonda durur, canlı derste hocaya gönderilir.")}</small></span>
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
        {#if ui.satisMumkun}
          <button type="button" class="satir" disabled={geriYukleniyor} onclick={geriYukle}>
            <Simge ad="geriyukle" />
            <span class="dolgu">{geriYukleniyor ? t("Geri yükleniyor…") : t("Satın alımları geri yükle")}</span>
          </button>
        {/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="h2 bas">{t("Görünüm ve dil")}</h2>
      <div class="grup">
        <DilDugmesi genis />
        <div class="satir secenekli">
          <Simge ad="gunes" />
          <span class="dolgu">{t("Görünüm")}</span>
          <div class="segment" role="radiogroup" aria-label={t("Görünüm")}>
            <button type="button" role="radio" class={{ sec: !ui.koyu }} aria-checked={!ui.koyu} onclick={() => ui.gorunumSec("acik")}>{t("Açık")}</button>
            <button type="button" role="radio" class={{ sec: ui.koyu }} aria-checked={ui.koyu} onclick={() => ui.gorunumSec("koyu")}>{t("Koyu")}</button>
          </div>
        </div>
      </div>
    </section>

    <section class="bolum">
      <h2 class="h2 bas">{t("Çalışma")}</h2>
      <div class="grup">
        <div class="satir secenekli">
          <span class="dolgu">{t("Nota adları")}</span>
          <div class="segment">
            <button type="button" class={{ sec: ui.adlandirma === "solfej" }} aria-pressed={ui.adlandirma === "solfej"} onclick={() => degistir("ad", "solfej")}>Do Re Mi</button>
            <button type="button" class={{ sec: ui.adlandirma === "harf" }} aria-pressed={ui.adlandirma === "harf"} onclick={() => degistir("ad", "harf")}>C D E</button>
          </div>
        </div>
        <div class="satir secenekli">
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
      <h2 class="h2 bas">{t("Yardım ve gizlilik")}</h2>
      <div class="grup">
        <p class="satir bilgi">{t("Telefonun ölçtüğü alıştırmalarda çaldığın telefonda değerlendirilir, telefondan çıkmaz. Canlı hocayla derste sesin, kamera kareleri ve telefonun ölçüm raporu hocaya gider; telefonun puan vermediği derslerde mikrofon açıkken çaldığın da gider. Müzik Hocam bunları kaydetmez. Google, kötüye kullanımı önlemek için gönderilenleri 55 güne kadar saklayabilir.")}</p>
        <button type="button" class="satir" onclick={() => disAc(yasalAdres("gizlilik", turkceMi()))}>
          <Simge ad="kalkan" />
          <span class="dolgu">{t("Gizlilik politikası")}</span>
          <Simge ad="disari" boyut={18} />
        </button>
        <button type="button" class="satir" onclick={() => disAc(yasalAdres("kosullar", turkceMi()))}>
          <Simge ad="belge" />
          <span class="dolgu">{t("Kullanım koşulları")}</span>
          <Simge ad="disari" boyut={18} />
        </button>
        <button type="button" class="satir" onclick={() => disAc(destekAdresi(turkceMi()))}>
          <Simge ad="yardim" />
          <span class="dolgu">{t("Destek")}</span>
          <Simge ad="disari" boyut={18} />
        </button>
        <button type="button" class="satir" onclick={() => (bildirPaneli = true)}>
          <Simge ad="bayrak" />
          <span class="dolgu">{t("Hocayı bildir")}<small>{t("Hocanın uygunsuz, yanlış ya da tehlikeli bir sözünü bildir.")}</small></span>
        </button>
        {#if ui.onayli}
          <button type="button" class="satir" onclick={onayGeriAl}>
            <Simge ad="kilit" />
            <span class="dolgu">{t("Canlı hoca onayını geri al")}<small>{t("Sesin ve görüntün artık gönderilmez. Canlı hocayı yeniden açarsan onayın yine sorulur.")}</small></span>
          </button>
        {/if}
        <button type="button" class="satir tehlike" onclick={() => (silPaneli = true)}>
          <Simge ad="sil" />
          <span class="dolgu">{t("Verilerimi sil")}</span>
        </button>
      </div>
      <p class="kucuk soluk-yazi surum">{t("Hesap açmadan kullanırsın; ilerlemen bu telefonda saklanır.")}</p>
      <p class="kucuk soluk-yazi surum ince-yazi">{t("Müzik Hocam · Sürüm {0}", SURUM)}</p>
    </section>
  </div>
</main>

{#if bildirPaneli}
  <BildirPaneli kapat={() => (bildirPaneli = false)} ders={sonDers} adim={null} sozler={sonIz} />
{/if}

{#if silPaneli}
  <Panel baslik={t("Verilerimi sil")} kapat={() => (silPaneli = false)}>
    <div class="sil">
      <p>{t("İlerlemen, hocanın notları ve ayarların bu telefondan, canlı hoca kullanım kayıtların sunucudan silinir. Bu geri alınamaz.")}</p>
      <button type="button" class="dugme tehlikeli" disabled={siliniyor} onclick={hepsiniSil}>{siliniyor ? t("Siliniyor…") : t("Evet, hepsini sil")}</button>
      <button type="button" class="dugme ince" onclick={() => (silPaneli = false)}>{t("Vazgeç")}</button>
    </div>
  </Panel>
{/if}

<style>
  .baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 72px;
    color: var(--murekkep);
  }

  .bas {
    margin-bottom: 10px;
  }

  .bolum {
    margin-top: 22px;
  }

  /* Plan ve dakika: canlı hoca kartı. */
  .bakiye {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 12px;
    padding: 18px;
  }

  .bakiye-ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .bakiye-plan {
    color: var(--sari);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 700;
  }

  .aktif {
    padding: 4px 8px;
    border-radius: var(--r-rozet);
    background: var(--sari);
    color: #351a09;
    font-size: 12px;
    font-weight: 700;
  }

  .bakiye-sayi {
    margin-top: 4px;
    font-family: var(--baslik);
    font-size: 31px;
    font-weight: 400;
    line-height: 1.1;
    letter-spacing: -0.03em;
  }

  .iz {
    display: block;
    height: 6px;
    overflow: hidden;
    border-radius: 6px;
    background: #fff8ec55;
  }

  .iz i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--sari);
  }

  .bakiye-alt {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 13px;
    font-weight: 600;
  }

  .bakiye-dugmeler {
    flex-wrap: wrap;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 6px;
  }

  .ek-al {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    color: var(--sari);
    font-size: 14px;
    font-weight: 700;
  }

  .satir input[type="range"] {
    height: 48px;
    width: 42%;
    accent-color: var(--vurgu-yazi);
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
    margin-top: 14px;
    text-align: center;
  }

  .ince-yazi {
    margin-top: 4px;
    font-size: 12px;
  }

  .sil {
    display: grid;
    gap: 12px;
    padding-bottom: 8px;
  }

  /* Çok dar ekranda (yakınlaştırılmış iPhone SE) seçenekler yazının altına iner. */
  @media (max-width: 345px) {
    .secenekli {
      flex-wrap: wrap;
    }

    .secenekli .dolgu {
      flex-basis: 70%;
    }

    .segment {
      margin-inline-start: auto;
    }
  }
</style>
