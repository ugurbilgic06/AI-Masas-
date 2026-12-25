<script lang="ts">
  // Planlar (abonelik ya da dakika paketleri), satın alma, geri yükleme ve mağazanın istediği yasal bilgiler.
  // FTC dersleri: fiyat ve yenilenme düğmenin hemen yanında, iptal tek dokunuşla mağaza ayarlarında.
  import { t } from "../../dil/dil";
  import { onMount } from "svelte";
  import { sigdir } from "../sigdir";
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

  // Paketler mağazadan geldiği gibi durur (raw): Svelte'in sardığı nesne iPhone'da mağazaya geçmiyor (magaza.ts, satinAl).
  let paketler = $state.raw<magaza.Paket[]>([]);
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
    } else if (s === "bekliyor") mesaj = t("Your payment is waiting for approval. Nothing more to do here; it turns on once it's approved.");
    else if (s === "hata") mesaj = t("The purchase didn't go through. Please try again in a moment.");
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

  // Aylık ve yıllık planlar birlikte geldiğinde önce dönem seçilir, altında yalnız o dönemin Plus ve Pro kartları
  // görünür; dönem değişince aynı plan (Plus ya da Pro) seçili kalır.
  let yillikGoster = $state(false);
  const ikiDonem = $derived(!dakikaMi && paketler.some((p) => bilgi(p).yillik) && paketler.some((p) => !bilgi(p).yillik));
  const gorunen = $derived(ikiDonem ? paketler.filter((p) => bilgi(p).yillik === yillikGoster) : paketler);
  const kartAdi = (b: magaza.PlanBilgi) => (ikiDonem && b.tur !== "dakika" ? (b.tur === "pro" ? "Mantia Pro" : "Mantia Plus") : b.ad);
  function donemSec(yillik: boolean) {
    if (yillik === yillikGoster) return;
    const tur = secilen ? bilgi(secilen).tur : "plus";
    yillikGoster = yillik;
    const ayni = paketler.find((p) => bilgi(p).yillik === yillik && bilgi(p).tur === tur) ?? paketler.find((p) => bilgi(p).yillik === yillik);
    secili = ayni?.identifier ?? null;
  }
</script>

{#snippet ileti()}
  {#if mesaj}
    <p class="durum" role="status" aria-live="polite" {@attach (el) => el.scrollIntoView({ block: "nearest" })}>{mesaj}</p>
  {/if}
{/snippet}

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
    {@render ileti()}
  {:else}
    {#if ikiDonem}
      <div class="donem" role="radiogroup" aria-label={t("Billing period")} {@attach sigdir("span")}>
        {#each [false, true] as yillik (yillik)}
          <label class={{ sec: yillikGoster === yillik }}>
            <input type="radio" name={`${grup}-donem`} checked={yillikGoster === yillik} onchange={() => donemSec(yillik)} />
            <span>{yillik ? t("Yearly") : t("Monthly")}</span>
          </label>
        {/each}
      </div>
    {/if}

    <div class="planlar" role="radiogroup" aria-label={dakikaMi ? t("Minute packs") : t("Plans")}>
      {#each gorunen as p (p.identifier)}
        {const b = $derived(bilgi(p))}
        <label class={["plan", { sec: secili === p.identifier }]}>
          <input type="radio" name={`${grup}-plan`} value={p.identifier} checked={secili === p.identifier} onchange={() => (secili = p.identifier)} />
          <span class="yuv" aria-hidden="true"></span>
          <b class="ad">{kartAdi(b)}</b>
          <span class="fiyat"><span>{p.product.priceString}</span><small>/{donem(b)}</small></span>
          <span class="ayrinti">
            {#if b.tur === "dakika"}
              <small>{t("{0} live minutes that never expire", b.dk)}</small>
            {:else}
              <small>{t("{0} live minutes a month", b.dkAy)}</small>
            {/if}
            {#if b.yillik && p.product.pricePerMonthString}
              <small class="aylik">{t("{0} a month, billed yearly", p.product.pricePerMonthString)}</small>
            {/if}
          </span>
        </label>
      {/each}
    </div>

    <!-- Sonuç düğmenin üstünde: altında kalırsa ekranın dışına düşer. -->
    {@render ileti()}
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

  <div class="ince-satir">
    {#if vazgec}
      <button class="bag" onclick={vazgec}>{t("Not now")}</button>
      <span aria-hidden="true">·</span>
    {/if}
    <button class="bag" onclick={geriYukle} disabled={mesgul}>{t("Restore purchases")}</button>
  </div>

  <p class="yasal">{magaza.yasalMetin(dakikaMi)}</p>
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
  margin-top: 0.75rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.donem {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.25rem;
  margin-top: 0.75rem;
  padding: 0.25rem;
  border: 1px solid var(--sinir);
  border-radius: 999px;
  background: var(--beyaz);
}

.donem label {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 2.75rem;
  padding: 0.25rem 0.75rem;
  border: 1px solid transparent;
  border-radius: 999px;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.2;
  text-align: center;
  cursor: pointer;
  touch-action: manipulation;
}

.donem label.sec {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.donem input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
}

.donem label:has(input:focus-visible) {
  outline: 3px solid var(--odak);
  outline-offset: 2px;
}

.planlar {
  display: grid;
  gap: 0.625rem;
  margin: 0.75rem 0 0.875rem;
}

.plan {
  position: relative;
  display: grid;
  grid-template-columns: 1.375rem minmax(0, 1fr) auto;
  grid-template-areas: "yuv ad fiyat" ". ayrinti ayrinti";
  align-items: center;
  gap: 0.25rem 0.75rem;
  min-height: 4.5rem;
  padding: 0.875rem 1rem;
  border: 2px solid var(--sinir);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  cursor: pointer;
  touch-action: manipulation;
  transition: transform var(--hizli) var(--egri);
}

.plan.sec {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

.plan:active {
  transform: scale(0.988);
}

.plan input {
  position: absolute;
  top: 50%;
  inset-inline-start: 1rem;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
}

.yuv {
  grid-area: yuv;
  display: grid;
  place-items: center;
  width: 1.375rem;
  height: 1.375rem;
  border: 2px solid var(--sinir);
  border-radius: 50%;
  background: var(--beyaz);
}

.yuv::after {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  background: var(--vurgu-sinir);
  content: "";
  transform: scale(0);
  transition: transform var(--hizli) var(--egri);
}

.sec .yuv {
  border-color: var(--vurgu-sinir);
}

.sec .yuv::after {
  transform: scale(1);
}

input:focus-visible + .yuv {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

.ad {
  grid-area: ad;
  min-width: 0;
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 530;
  line-height: 1.2;
  letter-spacing: -0.022em;
}

.ayrinti {
  grid-area: ayrinti;
  display: grid;
  gap: 0.125rem;
  min-width: 0;
}

.ayrinti small {
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 470;
  line-height: 1.45;
}

.ayrinti .aylik {
  color: var(--ikincil);
  font-weight: 560;
  font-variant-numeric: tabular-nums;
}

.fiyat {
  grid-area: fiyat;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: flex-end;
  gap: 0.1875rem;
  min-width: 0;
  max-width: 10rem;
  color: var(--murekkep);
  font-family: var(--mono);
  font-size: 1.25rem;
  font-weight: 720;
  line-height: 1.25;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.fiyat span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.fiyat small {
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0;
}

.satin-al,
.tekrar {
  width: 100%;
  min-height: 3.75rem;
  height: auto;
  padding: 1rem;
  line-height: 1.35;
  white-space: normal;
}

.satin-al:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  box-shadow: none;
  color: var(--pasif-yazi);
}

.iptal {
  margin: 0.875rem auto 0;
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 570;
  line-height: 1.5;
  text-align: center;
  text-wrap: balance;
}

.durum {
  margin: 1.125rem 0;
  padding: 1rem;
  border: 1px solid var(--cizgi);
  border-radius: var(--kucuk-yaricap);
  background: var(--beyaz);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.ince-satir,
.baglar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem 0.75rem;
  color: var(--ikincil);
}

.ince-satir {
  margin-top: 0.625rem;
}

.bag {
  padding: 0.625rem 0.125rem;
  font-size: 1rem;
  line-height: 1.4;
  white-space: normal;
}

.bag:disabled {
  color: var(--pasif-yazi);
}

.yasal {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

p.yasal {
  margin-top: 0.875rem;
  padding-top: 1.125rem;
  border-top: 1px solid var(--cizgi);
}

.baglar {
  margin-top: 0.5rem;
}

@container (max-width: 26rem) {
  .ince-satir {
    column-gap: 0.5rem;
  }
}

@container (max-width: 18rem) {
  .plan {
    grid-template-columns: 1.375rem minmax(0, 1fr);
    grid-template-areas: "yuv ad" ". fiyat" ". ayrinti";
  }

  .fiyat {
    justify-content: flex-start;
    max-width: none;
    text-align: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .plan:active {
    transform: none;
  }
}
</style>
