<script lang="ts">
  import { t } from "../../dil/dil";
  // Planlar, satın alma, geri yükleme ve mağazanın istediği yasal bilgiler.
  import { onMount } from "svelte";
  import Simge from "./Simge.svelte";
  import * as magaza from "../../cekirdek/magaza";
  import { durum, kayit, planBekle } from "../../cekirdek/uygulama.svelte";
  import { PLATFORM, yasalAdres } from "../../cekirdek/ortam";
  import { disAc } from "../../cekirdek/platform";

  let { baslik, aciklama = "", vazgec }: { baslik: string; aciklama?: string; vazgec?: () => void } = $props();

  let paketler = $state<magaza.Paket[]>([]);
  let secili = $state<string | null>(null);
  let yukleniyor = $state(true);
  let mesgul = $state(false);
  let mesaj = $state("");

  const bilgi = (p: magaza.Paket) => magaza.paketBilgi(p, durum.planlar);
  const secilen = $derived(paketler.find((p) => p.identifier === secili) ?? null);
  const grup = $props.id();

  async function yukle() {
    yukleniyor = true;
    mesaj = "";
    const hazir = await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz);
    paketler = hazir ? await magaza.paketler(durum.planlar) : [];
    secili = paketler[0]?.identifier ?? null;
    yukleniyor = false;
  }
  onMount(() => void yukle());

  async function al() {
    if (!secilen || mesgul) return;
    mesgul = true;
    mesaj = "";
    const s = await magaza.satinAl(secilen);
    if (s === "tamam") {
      mesaj = t("Ödemen alındı, aboneliğin açılıyor…");
      await planBekle((m) => (mesaj = m));
    } else if (s === "hata") mesaj = t("Satın alma tamamlanamadı. Biraz sonra tekrar dene.");
    mesgul = false;
  }

  async function geriYukle() {
    if (mesgul) return;
    mesgul = true;
    mesaj = "";
    const s = await magaza.geriYukle();
    if (s === "bulundu") {
      mesaj = t("Aboneliğin bulundu, açılıyor…");
      await planBekle((m) => (mesaj = m));
    } else mesaj = s === "yok" ? t("Bu mağaza hesabında etkin bir Sofrato aboneliği bulunamadı.") : t("Geri yükleme yapılamadı. Biraz sonra tekrar dene.");
    mesgul = false;
  }
</script>

<section class="teklif" aria-labelledby={`${grup}-baslik`}>
  <h3 class="h2" id={`${grup}-baslik`}>{baslik}</h3>
  {#if aciklama}
    <p class="aciklama">{aciklama}</p>
  {/if}

  {#if yukleniyor}
    <p class="durum" role="status">{t("Planlar yükleniyor…")}</p>
  {:else if !paketler.length}
    <p class="durum" role="status">{t("Abonelik seçenekleri yüklenemedi. İnternetini kontrol edip tekrar dene.")}</p>
    <button class="dugme ikincil tekrar" onclick={yukle}>{t("Tekrar dene")}</button>
  {:else}
    <div class="planlar" role="radiogroup" aria-label={t("Abonelik planları")}>
      {#each paketler as p (p.identifier)}
        {const b = $derived(bilgi(p))}
        <label class={["plan", { sec: secili === p.identifier }]}>
          <input
            type="radio"
            name={`${grup}-plan`}
            value={p.identifier}
            checked={secili === p.identifier}
            onchange={() => (secili = p.identifier)}
          />
          <span class="yuv" aria-hidden="true"></span>
          <span class="ad">
            <b>{b.yillik ? t("Şef, yıllık") : b.ad}</b>
            <small>{t("Ayda {0} dk canlı şef", b.dkAy)}</small>
            {#if b.yillik && p.product.pricePerMonthString}
              <small class="aylik">{t("Aylık {0}", p.product.pricePerMonthString)}</small>
            {/if}
          </span>
          <span class="fiyat">
            <span>{p.product.priceString}</span><small>/{b.yillik ? t("yıl") : "ay"}</small>
          </span>
        </label>
      {/each}
    </div>

    <button class="dugme satin-al" disabled={!secilen || mesgul} onclick={al} aria-busy={mesgul}>
      {secilen ? t("{0} ile devam et", bilgi(secilen).ad) : t("Plan seç")}
    </button>
  {/if}

  {#if mesaj}
    <p class="durum" role="status" aria-live="polite">{mesaj}</p>
  {/if}

  <div class="ince-satir">
    {#if vazgec}
      <button class="bag" onclick={vazgec}>{t("Şimdilik değil")}</button>
      <span aria-hidden="true">·</span>
    {/if}
    <button class="bag" onclick={geriYukle} disabled={mesgul}>{t("Satın alımları geri yükle")}</button>
  </div>

  <p class="yasal">{magaza.yasalMetin()}</p>
  <div class="yasal baglar">
    <button class="bag" onclick={() => disAc(yasalAdres("kosullar"))}> {t("Kullanım koşulları")} </button>
    <span aria-hidden="true">·</span>
    <button class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}> {t("Gizlilik")}<Simge ad="disari" boyut={12} />
    </button>
  </div>
</section>

<style>
  .teklif {
    width: 100%;
    min-width: 0;
    container-type: inline-size;
    overflow-wrap: anywhere;
  }

  .teklif h3 {
    margin: 0;
    line-height: 1.15;
  }

  .aciklama {
    margin: 9px 0 0;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .planlar {
    display: grid;
    gap: 10px;
    margin: 18px 0;
  }

  .plan {
    position: relative;
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 84px;
    padding: 15px 14px;
    box-sizing: border-box;
    border: 2px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .plan.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .plan:active:not(.sec) {
    background: var(--keten);
  }

  .plan input {
    position: absolute;
    top: 50%;
    inset-inline-start: 15px;
    width: 1px;
    height: 1px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .yuv {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    box-sizing: border-box;
    border: 1.5px solid var(--ikincil);
    border-radius: 50%;
    background: var(--beyaz);
  }

  .yuv::after {
    content: "";
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--vurgu);
    transform: scale(0);
    transition: transform var(--hizli) var(--egri);
  }

  .sec .yuv {
    border: 2px solid var(--vurgu);
  }

  .sec .yuv::after {
    transform: scale(1);
  }

  input:focus-visible + .yuv {
    outline: 3px solid var(--odak);
    outline-offset: 3px;
  }

  .ad {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .ad b {
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 580;
    letter-spacing: -0.025em;
    line-height: 1.15;
  }

  .ad small {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 520;
    line-height: 1.35;
  }

  .ad .aylik {
    color: var(--vurgu-yazi);
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .fiyat {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: flex-end;
    column-gap: 2px;
    max-width: 145px;
    color: var(--murekkep);
    font-family: var(--mono);
    font-size: 21px;
    font-weight: 740;
    letter-spacing: -0.035em;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    text-align: end;
  }

  .fiyat span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .fiyat small {
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0;
  }

  .satin-al,
  .tekrar {
    width: 100%;
    min-height: 58px;
    height: auto;
    padding: 15px 16px;
    line-height: 1.35;
    white-space: normal;
  }

  .satin-al:disabled {
    background: var(--keten);
    color: var(--ikincil);
    opacity: 1;
  }

  .durum {
    margin: 16px 0;
    padding: 15px;
    border: 1px solid var(--cizgi);
    border-radius: 15px;
    background: var(--beyaz);
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .ince-satir,
  .baglar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    column-gap: 9px;
  }

  .ince-satir {
    margin-top: 7px;
    color: var(--ikincil);
  }

  .bag {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 44px;
    height: auto;
    padding: 8px 2px;
    font-size: 14px;
    line-height: 1.4;
    white-space: normal;
  }

  .bag:disabled {
    color: var(--ikincil);
    opacity: 1;
  }

  .yasal {
    margin: 0;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.5;
  }

  p.yasal {
    margin-top: 9px;
    padding-top: 16px;
    border-top: 1px solid var(--cizgi);
  }

  .baglar {
    margin-top: 3px;
  }

  @container (max-width: 355px) {
    .plan {
      grid-template-columns: 22px minmax(0, 1fr);
      gap: 7px 11px;
      padding: 14px;
    }

    .yuv {
      align-self: start;
      margin-top: 1px;
    }

    .fiyat {
      grid-column: 2;
      justify-content: flex-start;
      max-width: none;
      text-align: start;
    }

    .ince-satir {
      column-gap: 6px;
    }
  }
</style>
