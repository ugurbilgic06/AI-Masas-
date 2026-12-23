<script lang="ts">
  import { t, tn } from "../../cekirdek/dil";
  // Teklif: abonelik planları ya da tek seferlik ek dakika paketleri; satın alma, geri yükleme ve
  // mağazanın istediği yasal bilgi. Ders sonu ve Abonelik ekranı aynı bileşeni kullanır; satın alma akışı tek yerde durur.
  import { onMount } from "svelte";
  import Simge from "./Simge.svelte";
  import * as magaza from "../../cekirdek/magaza";
  import { durum, ekBekle, kayit, planBekle } from "../../cekirdek/uygulama.svelte";
  import { PLATFORM, yasalAdres } from "../../cekirdek/ortam";
  import { disAc } from "../../cekirdek/platform";

  let {
    baslik,
    aciklama = "",
    vazgec,
    tur = "abonelik",
    tamam,
  }: { baslik: string; aciklama?: string; vazgec?: () => void; tur?: "abonelik" | "ek"; tamam?: () => void } = $props();

  // raw: paket mağaza eklentisine olduğu gibi gider. Svelte'in sardığı nesneyi (Proxy) iPhone'un köprüsü taşıyamaz.
  let paketler = $state.raw<magaza.Paket[]>([]);
  let secili = $state<string | null>(null);
  let yukleniyor = $state(true);
  let mesgul = $state(false);
  let mesaj = $state("");

  const ek = $derived(tur === "ek");
  const bilgi = (p: magaza.Paket) => magaza.paketBilgi(p, durum.planlar);
  const ekDk = (p: magaza.Paket) => magaza.ekDk(p, durum.paketler);
  const secilen = $derived(paketler.find((p) => p.identifier === secili) ?? null);

  // Tablonun satırları: iki tür de aynı eksenleri (ad, açıklama, ücret, dönem) kullanır.
  const satirlar = $derived(
    paketler.map((p) => {
      if (ek) {
        const dk = ekDk(p);
        const birim = magaza.dkBasiFiyat(p, dk);
        return { p, ad: tn(dk, "{n} dakika"), alt: `${t("Tek seferlik, süresi dolmaz")}${birim ? ` · ${t("dakikası {fiyat}", { fiyat: birim })}` : ""}`, donem: "" };
      }
      const b = bilgi(p);
      return {
        p,
        ad: b.yillik ? t("Hoca, yıllık") : b.ad,
        alt: `${t("Ayda {n} dk canlı ders", { n: b.dkAy })}${b.yillik && p.product.pricePerMonthString ? ` · ${t("aylık {fiyat}", { fiyat: p.product.pricePerMonthString })}` : ""}`,
        donem: b.yillik ? t("yıl") : t("ay"),
      };
    }),
  );
  const dugmeYazi = $derived(
    !secilen ? (ek ? t("Paket seç") : t("Plan seç")) : ek ? tn(ekDk(secilen), "{n} dakika al") : t("{plan} ile devam et", { plan: bilgi(secilen).ad }),
  );

  async function yukle() {
    yukleniyor = true;
    mesaj = "";
    const hazir = await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz);
    paketler = !hazir ? [] : ek ? await magaza.ekPaketler(durum.paketler) : await magaza.paketler(durum.planlar);
    secili = paketler[0]?.identifier ?? null;
    yukleniyor = false;
  }
  onMount(() => void yukle());

  async function al() {
    if (!secilen || mesgul) return;
    mesgul = true;
    mesaj = "";
    const onceki = durum.paket_sn ?? 0;
    const s = await magaza.satinAl(secilen);
    if (s === "tamam" && ek) {
      mesaj = t("Ödemen alındı, dakikaların ekleniyor…");
      if (await ekBekle(onceki, (m) => (mesaj = m))) {
        mesaj = "";
        tamam?.();
      }
    } else if (s === "tamam") {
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
    } else mesaj = s === "yok" ? t("Bu mağaza hesabında etkin bir Atölyem aboneliği bulunamadı.") : t("Geri yükleme yapılamadı. Biraz sonra tekrar dene.");
    mesgul = false;
  }
</script>

<section class={["teklif", { ek }]}>
  <h3>{baslik}</h3>
  {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

  {#if yukleniyor}
    <p class="durum">{ek ? t("Paketler yükleniyor…") : t("Planlar yükleniyor…")}</p>
  {:else if !paketler.length}
    <p class="durum">{ek ? t("Ek dakika paketleri yüklenemedi. İnternetini kontrol edip tekrar dene.") : t("Abonelik seçenekleri yüklenemedi. İnternetini kontrol edip tekrar dene.")}</p>
    <button class="dugme ikincil orta" onclick={yukle}>{t("Tekrar dene")}</button>
  {:else}
    <div class="planlar" role="radiogroup" aria-label={ek ? t("Ek dakika paketleri") : t("Abonelik planları")}>
      {#each satirlar as r (r.p.identifier)}
        <button class={["plan", { sec: secili === r.p.identifier }]} role="radio" aria-checked={secili === r.p.identifier} onclick={() => (secili = r.p.identifier)}>
          <span class="yuv">{#if secili === r.p.identifier}<Simge ad="tamam" boyut={16} kalinlik={3} />{/if}</span>
          <span class="ad">
            <b>{r.ad}</b>
            <small>{r.alt}</small>
          </span>
          <span class="fiyat">{r.p.product.priceString}{#if r.donem}<small>/{r.donem}</small>{/if}</span>
        </button>
      {/each}
    </div>
    <button class="dugme orta" disabled={!secilen || mesgul} onclick={al}>{dugmeYazi}</button>
  {/if}

  {#if mesaj}<p class="durum" role="status" aria-live="polite">{mesaj}</p>{/if}

  {#if vazgec || !ek}
    <div class="ince-satir">
      {#if vazgec}<button class="bag" onclick={vazgec}>{t("Şimdilik değil")}</button>{#if !ek}<span aria-hidden="true">·</span>{/if}{/if}
      {#if !ek}<button class="bag" onclick={geriYukle} disabled={mesgul}>{t("Satın alımları geri yükle")}</button>{/if}
    </div>
  {/if}
  <p class="yasal">{ek ? magaza.ekYasalMetin() : magaza.yasalMetin()}</p>
  <p class="yasal">
    <button class="bag" onclick={() => disAc(yasalAdres("kosullar"))}>{t("Kullanım koşulları")}</button>
    ·
    <button class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}>{t("Gizlilik")}</button>
    <Simge ad="disari" boyut={12} />
  </p>
</section>

<style>
  .teklif {
    display: flex;
    flex-direction: column;
    gap: 11px;
    min-width: 0;
  }

  h3 {
    color: var(--murekkep);
    font-size: clamp(24px, 6.8vw, 29px);
    font-weight: 750;
    font-stretch: 79%;
    line-height: 1.1;
    letter-spacing: -0.016em;
    text-wrap: balance;
  }

  .aciklama {
    margin-top: -3px;
    color: var(--ikincil);
    font-size: 15.5px;
    line-height: 1.43;
  }

  .planlar {
    display: flex;
    flex-direction: column;
    min-width: 0;
    margin: 3px 0 5px;
    gap: 9px;
  }

  .plan {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr) fit-content(53%);
    grid-template-rows: auto auto;
    align-items: center;
    column-gap: 11px;
    row-gap: 4px;
    width: 100%;
    min-width: 0;
    min-height: 80px;
    padding: 13px 15px;
    border-radius: 21px;
    box-shadow: inset 0 0 0 1px var(--cizgi);
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: left;
    transition: transform var(--hizli) var(--egri);
  }

  .plan:active {
    transform: scale(0.993);
  }

  .plan.sec {
    background: var(--plan-secili);
    box-shadow: inset 0 0 0 2px var(--bal);
  }

  .yuv {
    grid-column: 1;
    grid-row: 1 / 3;
    align-self: center;
    justify-self: center;
    width: 20px;
    height: 20px;
    border: 1.5px solid var(--cizgi-guclu);
    border-radius: 50%;
    background: var(--beyaz);
  }

  .sec .yuv {
    background: var(--bal);
    border-color: var(--bal);
    display: grid;
    place-items: center;
    color: var(--bal-yazi);
  }

  .ad {
    display: contents;
  }

  .ad b {
    grid-column: 2;
    grid-row: 1;
    display: block;
    min-width: 0;
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: 21px;
    font-weight: 600;
    line-height: 1.24;
    letter-spacing: -0.012em;
    overflow-wrap: anywhere;
  }

  .sec .ad b, .sec .fiyat {
    color: var(--uyari);
  }

  .ad small {
    grid-column: 2 / 4;
    grid-row: 2;
    display: block;
    min-width: 0;
    padding-right: 4px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .fiyat {
    grid-column: 3;
    grid-row: 1;
    justify-self: end;
    min-width: 0;
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: clamp(15px, 4.2vw, 18px);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
    letter-spacing: -0.045em;
    text-align: right;
    overflow-wrap: anywhere;
  }

  .fiyat small {
    display: inline;
    margin-left: 2px;
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 14px;
    font-weight: 540;
    line-height: 1.3;
    letter-spacing: 0;
    white-space: nowrap;
  }

  .durum {
    padding: 5px 0;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
    text-align: center;
  }

  .teklif > .dugme {
    min-height: 58px;
  }

  .ince-satir {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 9px;
    min-width: 0;
    margin-top: -3px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.35;
  }

  .ince-satir .bag {
    flex: 0 1 auto;
    min-width: 44px;
    min-height: 46px;
    padding: 9px 2px;
    color: var(--murekkep);
    font-size: 14.5px;
    font-weight: 530;
    text-align: center;
  }

  .ince-satir .bag:disabled {
    color: var(--ikincil);
  }

  .ince-satir span {
    flex: none;
    color: var(--ikincil);
  }

  .yasal {
    color: var(--ikincil);
    font-size: 13.5px;
    font-weight: 430;
    line-height: 1.5;
    text-align: left;
  }

  .ince-satir + .yasal {
    padding-top: 13px;
    border-top: 1px solid var(--cizgi);
  }

  .yasal + .yasal {
    margin-top: -6px;
    text-align: center;
  }

  .yasal .bag {
    min-width: 44px;
    min-height: 44px;
    padding: 10px 3px;
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 520;
  }

  .yasal :global(svg) {
    display: inline-block;
    vertical-align: -1px;
    color: var(--ikincil);
  }

  @media (max-width: 359px) {
    .plan {
      grid-template-columns: 20px minmax(0, 1fr) fit-content(52%);
      column-gap: 8px;
      padding: 12px 10px;
    }

    .ad b {
      font-size: 17px;
    }

    .ad small {
      font-size: 13.5px;
    }

    .fiyat {
      font-size: 14.5px;
    }

    .fiyat small {
      font-size: 13px;
    }

    .ince-satir {
      gap: 5px;
    }

    .ince-satir .bag {
      padding-left: 0;
      padding-right: 0;
      font-size: 14px;
    }
  }
</style>
