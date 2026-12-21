<script lang="ts">
  // Abonelik: abone olana bu ayın kalan dakikası, yenilenme ve yönetim; olmayana neyin dahil olduğu ve planlar.
  // Satış açıksa tek seferlik ek dakika paketleri de burada. ek=true ile açılırsa (dakika bitti) paketler önce gelir.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { planAdi } from "../cekirdek/magaza";
  import { tarihYaz } from "../cekirdek/yardimci";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import type { SimgeAdi } from "../tasarim/simgeler";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";

  let { ek = false }: { ek?: boolean } = $props();

  const d = $derived(ui.durum);
  const planDk = $derived(Math.max(0, Math.floor((d.taban_kalan_sn ?? d.kalan_sn ?? 0) / 60)));
  const ekDk = $derived(Math.max(0, Math.floor((d.paket_sn ?? 0) / 60)));
  const dahil = $derived<{ simge: SimgeAdi; baslik: string; yazi: string }[]>([
    { simge: "hoca", baslik: t("Canlı hoca"), yazi: t("Sesle anlatır, duruşuna ve ellerine bakar, nerede takıldığını söyler.") },
    { simge: "mik", baslik: t("Telefon dinler"), yazi: t("Her notanı, akorunu ve ritmini ölçer; hoca bu ölçümle düzeltir.") },
    { simge: "tekrar", baslik: t("Kaldığın yerden"), yazi: t("Hoca ilerlemeni hatırlar, bir sonraki derste oradan sürer.") },
  ]);
  const geriDon = () => ui.geri();
</script>

<main class="ekran abonelik">
  <header class="ust-cubuk">
    <button type="button" class="ikon-dugme" aria-label={t("Geri")} onclick={geriDon}><Simge ad="geri" /></button>
    <span class="etiket">{t("Abonelik")}</span>
  </header>

  <div class="sayfa">
    {#if ui.aboneMi}
      <section class="kart plan-kart">
        <p class="etiket">{t("{0} aboneliği", planAdi(d.plan))}</p>
        <b class="buyuk-sayi sayi">{t("{0} dk", planDk)}</b>
        <p class="kucuk">{t("Bu ay kalan canlı ders süren.")}{#if d.yenilenme} {t("{0} günü yenilenir.", tarihYaz(d.yenilenme))}{/if}</p>
        {#if ekDk > 0}<p class="kucuk"><b class="sayi">+{ekDk} {t("dk")}</b> {t("ek dakika, süresi dolmaz.")}</p>{/if}
        <button type="button" class="dugme ikincil" onclick={() => ui.abonelikYonet()}>{t("Aboneliği yönet ya da iptal et")}</button>
      </section>
      {#if ui.satisMumkun}
        <div class="teklif-yer">
          <Teklif tur="ek" baslik={t("Ek dakika")} aciklama={t("Aylık süren bitince ek dakikayla devam edersin.")} />
        </div>
      {/if}
    {:else}
      <h1 class="h1">{t("Hocanla her ay çal.")}</h1>
      <ul class="dahil">
        {#each dahil as x (x.baslik)}
          <li>
            <span class="dahil-simge"><Simge ad={x.simge} boyut={22} /></span>
            <span><b>{x.baslik}</b><small>{x.yazi}</small></span>
          </li>
        {/each}
      </ul>
      <p class="ucretsiz kucuk">{t("Ücretsiz kalanlar: akort, metronom, telefonun dinlediği dersler ve bir kez 10 dakika canlı hoca.")}</p>

      {#if ui.satisMumkun}
        {#if ek}
          <div class="teklif-yer">
            <Teklif tur="ek" baslik={t("Ek dakika al")} aciklama={t("Abonelik istemiyorsan tek seferlik dakika al; süresi dolmaz.")} tamam={geriDon} />
          </div>
          <div class="teklif-yer">
            <Teklif baslik={t("Ya da plan seç")} tamam={geriDon} />
          </div>
        {:else}
          <div class="teklif-yer">
            <Teklif baslik={t("Plan seç")} tamam={geriDon} />
          </div>
          <div class="teklif-yer">
            {#if ekDk > 0}<p class="kucuk"><b class="sayi">{ekDk} {t("dk")}</b> {t("ek dakikan var, süresi dolmaz.")}</p>{/if}
            <Teklif tur="ek" baslik={t("Ya da tek seferlik ek dakika")} aciklama={t("Abonelik istemiyorsan dakika al; süresi dolmaz.")} tamam={geriDon} />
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

  .dahil {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
  }

  .dahil li {
    display: flex;
    align-items: flex-start;
    gap: 14px;
  }

  .dahil b {
    display: block;
    font-size: 16.5px;
    font-weight: 700;
  }

  .dahil small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.45;
  }

  .dahil-simge {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 14px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .ucretsiz {
    margin-top: 16px;
    color: var(--ikincil);
  }

  .teklif-yer {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid var(--cizgi);
  }

  .plan-kart {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 18px;
  }

  .buyuk-sayi {
    font-size: 44px;
    font-weight: 750;
    line-height: 1.05;
  }

  .plan-kart .dugme {
    margin-top: 10px;
  }

  .bilgi {
    margin-top: 20px;
    padding: 16px 18px;
  }
</style>
