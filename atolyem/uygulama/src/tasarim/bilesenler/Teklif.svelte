<script lang="ts">
  // Abonelik teklifi: planlar, satın alma, geri yükleme ve mağazanın istediği yasal bilgi.
  // Ders sonu ve Abonelik ekranı aynı bileşeni kullanır; satın alma akışı tek yerde durur.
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
      mesaj = "Ödemen alındı, aboneliğin açılıyor…";
      await planBekle((m) => (mesaj = m));
    } else if (s === "hata") mesaj = "Satın alma tamamlanamadı. Biraz sonra tekrar dene.";
    mesgul = false;
  }

  async function geriYukle() {
    if (mesgul) return;
    mesgul = true;
    mesaj = "";
    const s = await magaza.geriYukle();
    if (s === "bulundu") {
      mesaj = "Aboneliğin bulundu, açılıyor…";
      await planBekle((m) => (mesaj = m));
    } else mesaj = s === "yok" ? "Bu mağaza hesabında etkin bir Atölyem aboneliği bulunamadı." : "Geri yükleme yapılamadı. Biraz sonra tekrar dene.";
    mesgul = false;
  }
</script>

<section class="teklif">
  <h3>{baslik}</h3>
  {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

  {#if yukleniyor}
    <p class="durum">Planlar yükleniyor…</p>
  {:else if !paketler.length}
    <p class="durum">Abonelik seçenekleri yüklenemedi. İnternetini kontrol edip tekrar dene.</p>
    <button class="dugme ikincil orta" onclick={yukle}>Tekrar dene</button>
  {:else}
    <div class="planlar" role="radiogroup" aria-label="Abonelik planları">
      {#each paketler as p (p.identifier)}
        {const b = $derived(bilgi(p))}
        <button class={["plan", { sec: secili === p.identifier }]} role="radio" aria-checked={secili === p.identifier} onclick={() => (secili = p.identifier)}>
          <span class="yuv"></span>
          <span class="ad">
            <b>{b.yillik ? "Hoca, yıllık" : b.ad}</b>
            <small>Ayda {b.dkAy} dk canlı ders{b.yillik && p.product.pricePerMonthString ? ` · aylık ${p.product.pricePerMonthString}` : ""}</small>
          </span>
          <span class="fiyat">{p.product.priceString}<small>/{b.yillik ? "yıl" : "ay"}</small></span>
        </button>
      {/each}
    </div>
    <button class="dugme orta" disabled={!secilen || mesgul} onclick={al}>
      {secilen ? `${bilgi(secilen).ad} ile devam et` : "Plan seç"}
    </button>
  {/if}

  {#if mesaj}<p class="durum" role="status" aria-live="polite">{mesaj}</p>{/if}

  <div class="ince-satir">
    {#if vazgec}<button class="bag" onclick={vazgec}>Şimdilik değil</button><span aria-hidden="true">·</span>{/if}
    <button class="bag" onclick={geriYukle} disabled={mesgul}>Satın alımları geri yükle</button>
  </div>
  <p class="yasal">{magaza.yasalMetin()}</p>
  <p class="yasal">
    <button class="bag" onclick={() => disAc(yasalAdres("kosullar"))}>Kullanım koşulları</button>
    ·
    <button class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}>Gizlilik</button>
    <Simge ad="disari" boyut={12} />
  </p>
</section>

<style>
  .teklif {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h3 {
    font-size: 21px;
    line-height: 1.15;
    font-weight: 720;
    font-stretch: 84%;
  }
  .aciklama {
    margin-top: -4px;
    font-size: 15px;
    color: var(--ikincil);
  }
  .planlar {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .plan {
    display: grid;
    grid-template-columns: 22px 1fr auto;
    gap: 12px;
    align-items: center;
    padding: 13px 14px;
    border-radius: 12px;
    background: var(--beyaz);
    box-shadow: inset 0 0 0 1.5px var(--cizgi);
    text-align: left;
    transition: box-shadow var(--hizli) var(--egri);
  }
  .plan.sec {
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
  }
  .yuv {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1.5px solid var(--soluk);
    transition: border var(--hizli) var(--egri);
  }
  .sec .yuv {
    border: 6px solid var(--murekkep);
  }
  .ad b {
    display: block;
    font-size: 17px;
    font-weight: 650;
  }
  .ad small {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    color: var(--ikincil);
  }
  .fiyat {
    text-align: right;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
  }
  .fiyat small {
    font-weight: 400;
    color: var(--ikincil);
  }
  .durum {
    font-size: 14px;
    color: var(--ikincil);
    text-align: center;
  }
  .ince-satir {
    display: flex;
    justify-content: center;
    gap: 10px;
    font-size: 14px;
    color: var(--ikincil);
  }
  .ince-satir .bag {
    min-height: 40px;
  }
  .yasal {
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--ikincil);
    text-align: center;
  }
  .yasal :global(svg) {
    display: inline;
    vertical-align: -1px;
  }
</style>
