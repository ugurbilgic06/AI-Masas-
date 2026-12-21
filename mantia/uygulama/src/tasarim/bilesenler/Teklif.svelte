<script lang="ts">
  // Planlar (abonelik ya da dakika paketleri), satın alma, geri yükleme ve mağazanın istediği yasal bilgiler.
  // FTC dersleri: fiyat ve yenilenme düğmenin hemen yanında, iptal tek dokunuşla mağaza ayarlarında.
  import { t } from "../../dil/dil";
  import { onMount } from "svelte";
  import Simge from "./Simge.svelte";
  import * as magaza from "../../cekirdek/magaza";
  import { durum, kayit, planBekle } from "../../cekirdek/uygulama.svelte";
  import { PLATFORM, yasalAdres } from "../../cekirdek/ortam";
  import { disAc } from "../../cekirdek/platform";

  let {
    baslik,
    aciklama = "",
    teklif = "abonelik",
    vazgec,
  }: { baslik: string; aciklama?: string; teklif?: "abonelik" | "dakika"; vazgec?: () => void } = $props();

  let paketler = $state<magaza.Paket[]>([]);
  let secili = $state<string | null>(null);
  let yukleniyor = $state(true);
  let mesgul = $state(false);
  let mesaj = $state("");

  const dakikaMi = $derived(teklif === "dakika");
  const bilgi = (p: magaza.Paket) => magaza.paketBilgi(p, durum.planlar);
  const secilen = $derived(paketler.find((p) => p.identifier === secili) ?? null);
  const grup = $props.id();

  async function yukle() {
    yukleniyor = true;
    mesaj = "";
    const hazir = await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz);
    paketler = hazir ? await magaza.paketler(durum.planlar, teklif) : [];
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
      mesaj = dakikaMi ? t("Payment received. Adding your minutes…") : t("Payment received. Turning on your plan…");
      await planBekle((m) => (mesaj = m), dakikaMi);
    } else if (s === "hata") mesaj = t("The purchase didn't go through. Please try again in a moment.");
    mesgul = false;
  }

  async function geriYukle() {
    if (mesgul) return;
    mesgul = true;
    mesaj = "";
    const s = await magaza.geriYukle();
    if (s === "bulundu") {
      mesaj = t("Found your subscription. Turning it on…");
      await planBekle((m) => (mesaj = m));
    } else mesaj = s === "yok" ? t("No active Mantia subscription was found for this store account.") : t("Couldn't restore purchases. Please try again in a moment.");
    mesgul = false;
  }

  const donem = (b: magaza.PlanBilgi) => (b.tur === "dakika" ? t("once") : b.yillik ? t("year") : t("month"));
</script>

<section class="teklif" aria-labelledby={`${grup}-baslik`}>
  <h3 class="h2" id={`${grup}-baslik`}>{baslik}</h3>
  {#if aciklama}
    <p class="aciklama">{aciklama}</p>
  {/if}

  {#if yukleniyor}
    <p class="durum" role="status">{t("Loading plans…")}</p>
  {:else if !paketler.length}
    <p class="durum" role="status">{t("Couldn't load the options. Check your connection and try again.")}</p>
    <button class="dugme ikincil tekrar" onclick={yukle}>{t("Try again")}</button>
  {:else}
    <div class="planlar" role="radiogroup" aria-label={dakikaMi ? t("Minute packs") : t("Plans")}>
      {#each paketler as p (p.identifier)}
        {const b = $derived(bilgi(p))}
        <label class={["plan", { sec: secili === p.identifier }]}>
          <input type="radio" name={`${grup}-plan`} value={p.identifier} checked={secili === p.identifier} onchange={() => (secili = p.identifier)} />
          <span class="yuv" aria-hidden="true"></span>
          <span class="ad">
            <b>{b.ad}</b>
            {#if b.tur === "dakika"}
              <small>{t("{0} live minutes that never expire", b.dk)}</small>
            {:else}
              <small>{t("{0} live minutes a month · personal daily reading", b.dkAy)}</small>
            {/if}
            {#if b.yillik && p.product.pricePerMonthString}
              <small class="aylik">{t("{0} a month, billed yearly", p.product.pricePerMonthString)}</small>
            {/if}
          </span>
          <span class="fiyat"><span>{p.product.priceString}</span><small>/{donem(b)}</small></span>
        </label>
      {/each}
    </div>

    <button class="dugme satin-al" disabled={!secilen || mesgul} onclick={al} aria-busy={mesgul}>
      {#if secilen}
        {const b = $derived(bilgi(secilen))}
        {b.tur === "dakika" ? t("Buy {0} for {1}", b.ad, secilen.product.priceString) : t("Subscribe for {0}/{1}", secilen.product.priceString, donem(b))}
      {:else}
        {t("Choose an option")}
      {/if}
    </button>
    {#if !dakikaMi}
      <p class="iptal">{t("Renews automatically. Cancel anytime in two taps from your store settings.")}</p>
    {/if}
  {/if}

  {#if mesaj}
    <p class="durum" role="status" aria-live="polite">{mesaj}</p>
  {/if}

  <div class="ince-satir">
    {#if vazgec}
      <button class="bag" onclick={vazgec}>{t("Not now")}</button>
      <span aria-hidden="true">·</span>
    {/if}
    <button class="bag" onclick={geriYukle} disabled={mesgul}>{t("Restore purchases")}</button>
  </div>

  <p class="yasal">{magaza.yasalMetin()}</p>
  <div class="yasal baglar">
    <button class="bag" onclick={() => disAc(yasalAdres("kosullar"))}>{t("Terms")}</button>
    <span aria-hidden="true">·</span>
    <button class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}>{t("Privacy")}<Simge ad="disari" boyut={12} /></button>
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

  .iptal {
    margin-top: 9px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.45;
    text-align: center;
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
