<script lang="ts">
  // Tek dokunuşla alışveriş: listedeki (ya da tarifin eksik) malzemeler seçilen markette açılır. Instacart'ta bütün
  // liste tek sayfada açılabilir; diğer marketlerde her malzemeye bir dokunuş, dönünce sıradaki öne çıkar.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { bildir, geri, tarifBul, ui } from "../cekirdek/uygulama.svelte";
  import {
    acilanlariIsle,
    eksikleriListeyeEkle,
    kalemAc,
    listeSayfasiVar,
    listeyiMarketteAc,
    marketKalemleri,
    marketler,
    marketSec,
    marketUi,
    seciliMarket,
  } from "../cekirdek/market.svelte";

  const ms = marketler();
  const market = $derived(seciliMarket());
  const kalemler = $derived(marketKalemleri());
  const acilan = $derived(new Set(marketUi.acilan));
  const siradaki = $derived(kalemler.find((k) => !acilan.has(k.anahtar))?.anahtar ?? null);
  const acilanSayisi = $derived(kalemler.filter((k) => acilan.has(k.anahtar)).length);
  const tarif = $derived(marketUi.kaynak === "tarif" && marketUi.tarif ? tarifBul(marketUi.tarif) : null);
  const tekSayfa = $derived(listeSayfasiVar(market));

  function alindiSay() {
    const n = acilanlariIsle();
    ui.panel = null;
    if (n) bildir(t("{0} kalem alındı olarak işaretlendi.", n));
  }

  function listeyeEkle() {
    const n = eksikleriListeyeEkle();
    ui.panel = null;
    bildir(n ? t("{0} malzeme alışveriş listene eklendi.", n) : t("Bu malzemeler zaten listende."));
  }

  function tekSayfadaAc() {
    if (!market) return;
    void listeyiMarketteAc(market, kalemler, tarif ? tarif.baslik : t("Sofrato alışveriş listesi"));
  }
</script>

<Yaprak baslik={t("Markette al")} kapat={geri}>
  {#if tarif}
    <p class="alt-baslik">{t("{0} için eksikler", tarif.baslik)}</p>
  {/if}

  {#if ms.length > 1}
    <div class="marketler" role="group" aria-label={t("Market")}>
      {#each ms as x (x.id)}
        <button class={["market", { secili: market?.id === x.id }]} aria-pressed={market?.id === x.id} onclick={() => marketSec(x.id)}>{x.ad}</button>
      {/each}
    </div>
  {/if}

  {#if kalemler.length === 0}
    <p class="aciklama">{tarif ? t("Bu tarifin malzemeleri dolabında var.") : t("Listede alınacak bir şey kalmadı.")}</p>
  {:else if market}
    {#if tekSayfa}
      <button class="dugme tek-sayfa" disabled={marketUi.bekliyor} aria-busy={marketUi.bekliyor} onclick={tekSayfadaAc}>
        <Simge ad="sepet" boyut={20} />{t("Bütün listeyi {0} ile aç", market.ad)}
      </button>
      <p class="aciklama">{t("Ya da malzemeleri tek tek ara:")}</p>
    {:else}
      <p class="aciklama">{t("Malzemeye dokun, {0} aramasında açılsın. Sepete ekleyip buraya dön; sıradaki hazır olur.", market.ad)}</p>
    {/if}

    <ul class="kalemler">
      {#each kalemler as k, i (k.anahtar)}
        {const acik = $derived(acilan.has(k.anahtar))}
        <li>
          <button
            class={["kalem", { acik, siradaki: k.anahtar === siradaki }]}
            onclick={() => market && kalemAc(market, k)}
            aria-label={t("{0} aramasında aç: {1}", market.ad, k.ad)}
          >
            <span class="sira mono" aria-hidden="true">{#if acik}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{:else}{i + 1}{/if}</span>
            <span class="metin">
              <span class="ad">{k.ad}</span>
              {#if k.miktar}<small class="mono">{k.miktar}</small>{/if}
            </span>
            <span class="ara">{acik ? t("Yine aç") : t("Ara")}<Simge ad="disari" boyut={14} kalinlik={2} /></span>
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="aciklama">{t("Bulunduğun ülke için henüz market bağlantısı yok. Malzemeleri alışveriş listene ekleyip paylaşabilirsin.")}</p>
    <ul class="kalemler duz">
      {#each kalemler as k (k.anahtar)}
        <li><span class="ad">{k.ad}</span>{#if k.miktar}<small class="mono">{k.miktar}</small>{/if}</li>
      {/each}
    </ul>
  {/if}

  {#if kalemler.length}
    <div class="eylemler">
      {#if marketUi.kaynak === "tarif"}
        <button class="dugme ikincil" onclick={listeyeEkle}><Simge ad="liste" boyut={20} />{t("Alışveriş listeme ekle")}</button>
      {:else if acilanSayisi > 0}
        <button class="dugme" onclick={alindiSay}><Simge ad="tamam" boyut={20} />{t("Açtıklarımı alındı say ({0})", acilanSayisi)}</button>
      {/if}
      {#if market}
        <p class="not">{t("Sipariş ve ödeme marketin kendi sayfasında yapılır.")}</p>
      {/if}
    </div>
  {/if}
</Yaprak>

<style>
  .alt-baslik {
    margin: -6px 0 12px;
    color: var(--ikincil);
    font-weight: 650;
  }

  .aciklama {
    margin: 4px 0 10px;
    color: var(--ikincil);
    line-height: 1.45;
  }

  .marketler {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-block-end: 12px;
  }

  .market {
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 650;
  }

  .market.secili {
    border-color: var(--murekkep);
    background: var(--murekkep);
    color: var(--kagit);
  }

  .tek-sayfa {
    width: 100%;
    margin-block: 4px 6px;
  }

  .kalemler {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .kalemler li + li {
    border-top: 1px solid var(--cizgi);
  }

  .kalem {
    display: flex;
    width: 100%;
    min-height: 60px;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 9px 8px;
    border-radius: 14px;
    color: var(--murekkep);
    text-align: start;
  }

  .kalem.siradaki {
    background: var(--vurgu-zemin);
  }

  .sira {
    display: grid;
    width: 30px;
    height: 30px;
    flex: none;
    place-items: center;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 700;
  }

  .siradaki .sira {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: var(--ters);
  }

  .acik .sira {
    border-color: var(--basari);
    background: var(--basari);
    color: var(--ters);
  }

  /* Uzun sözcük dar ekranda bölünmez, "Ara" düğmesi alt satıra iner. */
  .metin {
    display: flex;
    width: min-content;
    flex: 999 1 auto;
    flex-direction: column;
    gap: 2px;
  }

  .ad {
    font-size: 16px;
    font-weight: 650;
    overflow-wrap: break-word;
  }

  .acik .ad {
    color: var(--ikincil);
  }

  .metin small,
  .duz small {
    color: var(--ikincil);
    font-size: 13px;
  }

  .ara {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 5px;
    margin-inline-start: auto;
    min-height: 34px;
    padding: 0 12px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 700;
  }

  .siradaki .ara {
    border-color: var(--vurgu);
  }

  .duz li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px;
    padding: 10px 0;
  }

  .eylemler {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-block-start: 16px;
  }

  .eylemler .dugme {
    width: 100%;
  }

  .not {
    margin: 0;
    color: var(--ikincil);
    font-size: 13px;
    text-align: center;
  }
</style>
