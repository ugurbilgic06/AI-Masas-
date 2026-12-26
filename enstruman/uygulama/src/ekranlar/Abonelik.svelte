<script lang="ts">
  // Abonelik: abone olana bu ayın kalan dakikası, yenilenme ve yönetim; olmayana neyin dahil olduğu ve planlar.
  // Satış açıksa tek seferlik ek dakika paketleri de burada. ek=true ile açılırsa (dakika bitti) paketler en üstte gelir.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { planAdi } from "../cekirdek/magaza";
  import { tarihYaz } from "../cekirdek/yardimci";
  import Dalgalar from "../tasarim/bilesenler/Dalgalar.svelte";
  import Burgu from "../tasarim/bilesenler/Burgu.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import type { SimgeAdi } from "../tasarim/simgeler";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";

  let { ek = false }: { ek?: boolean } = $props();

  const d = $derived(ui.durum);
  const planDk = $derived(Math.max(0, Math.floor((d.taban_kalan_sn ?? d.kalan_sn ?? 0) / 60)));
  const ekDk = $derived(Math.max(0, Math.floor((d.paket_sn ?? 0) / 60)));
  const dahil = $derived<{ simge: SimgeAdi; baslik: string; yazi: string }[]>([
    { simge: "hoca", baslik: t("Canlı hoca"), yazi: t("Sesle anlatır, duruşuna ve ellerine bakar, nerede takıldığını söyler.") },
    { simge: "dalga", baslik: t("Telefon dinler"), yazi: t("Telefon notalarını, akorlarını ve ritmini analiz eder. Hocan sonuçlara göre öneriler sunabilir.") },
    { simge: "tekrar", baslik: t("Kaldığın yerden"), yazi: t("Hoca ilerlemeni hatırlar, bir sonraki derste oradan devam eder.") },
  ]);
  // Kullanıcı ödeme beklerken kapattıysa geç gelen sonuç bir ekran daha geri götürmesin.
  const ekran = ui.ekran;
  const geriDon = () => {
    if (ui.ekran === ekran) ui.geri();
  };
</script>

{#snippet neVar()}
  <ul class="dahil">
    {#each dahil as x (x.baslik)}
      <li>
        <span class="dahil-simge"><Simge ad={x.simge} boyut={22} /></span>
        <span><b>{x.baslik}</b><small>{x.yazi}</small></span>
      </li>
    {/each}
  </ul>
{/snippet}

<main class="ekran abonelik">
  <header class="afis">
    <Burgu />
    <div class="ust-cubuk">
      <span class="hoca-logo" aria-hidden="true"><Isaret boyut={30} /></span>
      <span class="marka">{ui.aboneMi ? t("Aboneliğin") : t("Müzik Hocam")}</span>
      <button type="button" class="ikon-dugme cerceveli" aria-label={t("Kapat")} onclick={geriDon}><Simge ad="kapat" /></button>
    </div>
    {#if !ui.aboneMi}<h1 class="h1 baslik">{t("Canlı hocanla daha çok çal")}</h1>{/if}
  </header>

  <div class="sayfa">
    {#if ui.aboneMi}
      <section class="bakiye canli-kart">
        <Dalgalar />
        <p class="bakiye-etiket">{t("{0} aboneliği", planAdi(d.plan))}</p>
        <b class="bakiye-sayi sayi">{t("{0} dk", planDk)}</b>
        <p class="kucuk">{t("Bu ay kalan canlı ders süren.")}{#if d.yenilenme}{" "}{t("{0} günü yenilenir.", tarihYaz(d.yenilenme))}{/if}</p>
        {#if ekDk > 0}<p class="kucuk"><b class="sayi">+{ekDk} {t("dk")}</b> {t("ek dakika, süresi dolmaz.")}</p>{/if}
      </section>
      <button type="button" class="dugme ikincil yonet" onclick={() => ui.abonelikYonet()}>{t("Aboneliği yönet ya da iptal et")}<Simge ad="disari" boyut={18} /></button>
      {#if ui.satisMumkun}
        <div class="teklif-yer">
          <Teklif tur="ek" baslik={t("Ek dakika al")} aciklama={t("Aylık süren bitince ek dakikayla devam edersin. Ek dakikaların süresi dolmaz.")} tamam={ek ? geriDon : undefined} />
        </div>
      {/if}
    {:else}
      <p class="alt-yazi">{t("Kendi dilinde konuş, anında geri bildirim al. Telefonun dinlediği dersler, akort ve metronom hep ücretsiz.")}</p>
      {#if !(ek && ui.satisMumkun)}{@render neVar()}{/if}

      {#if ui.satisMumkun}
        {#if ek}
          <div class="teklif-yer ilk">
            <Teklif tur="ek" baslik={t("Ek dakika al")} aciklama={t("Abonelik istemiyorsan tek seferlik dakika al; süresi dolmaz.")} tamam={geriDon} />
          </div>
          {@render neVar()}
          <div class="teklif-yer">
            <Teklif baslik={t("Ya da plan seç")} tamam={geriDon} />
          </div>
        {:else}
          <div class="teklif-yer ilk">
            <Teklif baslik={t("Plan seç")} tamam={geriDon} />
          </div>
          <div class="teklif-yer">
            {#if ekDk > 0}<p class="kucuk ek-var"><b class="sayi">{ekDk} {t("dk")}</b> {t("ek dakikan var, süresi dolmaz.")}</p>{/if}
            <Teklif tur="ek" baslik={t("Ek dakika al")} aciklama={t("Abonelik istemiyorsan dakika al; süresi dolmaz.")} tamam={geriDon} />
          </div>
        {/if}
      {:else}
        <p class="kart bilgi">{t("Abonelik şu an bu cihazda açılamıyor. Biraz sonra tekrar dene.")}</p>
      {/if}
    {/if}
  </div>
</main>

<style>
  .abonelik .sayfa {
    padding-bottom: calc(28px + var(--alt));
  }

  .afis {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    border-bottom: 1px solid var(--cizgi);
    background: linear-gradient(112deg, #fff7e9 15%, #f5e8cf 63%, #e4c28b);
    max-width: 640px;
    margin: auto;
  }
  :global([data-gorunum="koyu"]) .afis {
    background: linear-gradient(112deg, #2a190f 15%, #402718 63%, #815828);
  }
  .afis .ikon-dugme { border-radius: 50%; border-color: var(--kenarlik); }
  .marka { margin-right: auto; max-width: 45%; font: 600 16px/1.2 var(--baslik); }
  .baslik {
    width: 67%;
    padding: 4px 0 18px var(--kenar);
    font-size: clamp(28px, 8.45vw, 33px);
  }
  .alt-yazi {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.45;
  }

  .dahil {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 18px 0 0;
    padding: 0;
    list-style: none;
  }

  .dahil li {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .dahil b {
    display: block;
    font-size: 15.5px;
    font-weight: 700;
  }

  .dahil small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.4;
  }

  .dahil-simge {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--pirinc-zemin);
    color: var(--basari);
  }

  .teklif-yer {
    margin-top: 15px;
    padding-top: 18px;
    border-top: 1px solid var(--cizgi);
  }

  .teklif-yer.ilk {
    border-top: 0;
    padding-top: 0;
  }

  .ek-var {
    margin-bottom: 8px;
  }

  /* Abonenin bakiyesi: canlı hoca kartı. */
  .bakiye {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 6px;
    padding: 18px;
  }

  .bakiye-etiket {
    font-size: 13px;
    font-weight: 700;
  }

  .bakiye-sayi {
    font-family: var(--baslik);
    font-size: 40px;
    font-weight: 400;
    line-height: 1.05;
    letter-spacing: -0.03em;
  }

  .yonet {
    width: 100%;
    margin-top: 12px;
  }

  .bilgi {
    margin-top: 20px;
    padding: 16px 18px;
  }
</style>
