<script lang="ts">
  import { t, tn } from "../../cekirdek/dil";
  // Teklif: abonelik planları ya da tek seferlik ek dakika paketleri; satın alma, geri yükleme ve
  // mağazanın istediği yasal bilgi. Ders sonu ve Abonelik ekranı aynı bileşeni kullanır; satın alma akışı tek yerde durur.
  import { onMount } from "svelte";
  import Simge from "./Simge.svelte";
  import { adimBildir } from "../../cekirdek/api";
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
  }: { baslik?: string; aciklama?: string; vazgec?: () => void; tur?: "abonelik" | "ek"; tamam?: () => void } = $props();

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

  const satirlar = $derived(
    paketler.map((p) => {
      if (ek) {
        const dk = ekDk(p);
        const birim = magaza.dkBasiFiyat(p, dk);
        return { p, ad: tn(dk, "{n} dakika"), alt: `${t("Tek seferlik, süresi dolmaz")}${birim ? ` · ${t("dakikası {fiyat}", { fiyat: birim })}` : ""}`, aylik: "", donem: "" };
      }
      const b = bilgi(p);
      return {
        p,
        ad: b.ad,
        alt: t("Ayda {n} dk canlı ders", { n: b.dkAy }),
        aylik: b.yillik && p.product.pricePerMonthString ? t("aylık {fiyat}", { fiyat: p.product.pricePerMonthString }) : "",
        donem: b.yillik ? t("yıl") : t("ay"),
      };
    }),
  );
  const dugmeYazi = $derived.by(() => {
    if (!secilen) return ek ? t("Paket seç") : t("Plan seç");
    if (ek) return tn(ekDk(secilen), "{n} dakika al");
    const plan = bilgi(secilen);
    return plan.yillik ? t("Yıllık planla devam et") : t("{plan} ile devam et", { plan: plan.ad });
  });

  async function yukle() {
    yukleniyor = true;
    mesaj = "";
    const hazir = await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz);
    paketler = !hazir ? [] : ek ? await magaza.ekPaketler(durum.paketler) : await magaza.paketler(durum.planlar);
    const yillik = ek ? undefined : paketler.find((p) => bilgi(p).yillik);
    secili = (yillik ?? paketler[0])?.identifier ?? null;
    yukleniyor = false;
  }
  onMount(() => void yukle());

  // Kimliksiz adım sayacı yalnız abonelik planlarını sayar, ek dakikayı saymaz.
  $effect(() => {
    if (!ek && !yukleniyor) adimBildir(paketler.length ? "teklif" : "urun_yok");
  });
  function dugmeyeBasti() {
    if (!ek) adimBildir("satin_al");
    void al();
  }

  async function al() {
    if (!secilen || mesgul) return;
    mesgul = true;
    mesaj = "";
    const onceki = durum.paket_sn ?? 0;
    const s = await magaza.satinAl(secilen);
    if (!ek && s !== "tamam") adimBildir(s === "vazgecti" ? "vazgec" : "alim_hata");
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

<section class="teklif">
  {#if baslik}<h3>{baslik}</h3>{/if}
  {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

  {#if yukleniyor}
    <p class="durum">{ek ? t("Paketler yükleniyor…") : t("Planlar yükleniyor…")}</p>
  {:else if !paketler.length}
    <p class="durum">{ek ? t("Ek dakika paketleri yüklenemedi. İnternetini kontrol edip tekrar dene.") : t("Abonelik seçenekleri yüklenemedi. İnternetini kontrol edip tekrar dene.")}</p>
    <button class="dugme ikincil" onclick={yukle}>{t("Tekrar dene")}</button>
  {:else}
    <div class="planlar" role="radiogroup" aria-label={ek ? t("Ek dakika paketleri") : t("Abonelik planları")}>
      {#each satirlar as r (r.p.identifier)}
        <button class={["plan", { sec: secili === r.p.identifier }]} role="radio" aria-checked={secili === r.p.identifier} onclick={() => (secili = r.p.identifier)}>
          <span class="yuv" aria-hidden="true">{#if secili === r.p.identifier}<Simge ad="tamam" boyut={18} kalinlik={3} />{/if}</span>
          <span class="ad">
            <b>{r.ad}</b>
            <small>{r.alt}{#if r.aylik}<br />{r.aylik}{/if}</small>
          </span>
          <span class="fiyat">{r.p.product.priceString}{#if r.donem}<small>/ {r.donem}</small>{/if}</span>
        </button>
      {/each}
    </div>
    <button class="dugme" disabled={!secilen || mesgul} onclick={dugmeyeBasti}>{dugmeYazi}</button>
  {/if}

  {#if mesaj}<p class="durum" role="status" aria-live="polite">{mesaj}</p>{/if}

  {#if !ek}<p class="serbest">{t("Abonelik zorunlu değil: projeler ve adımlar aboneliksiz açık.")}</p>{/if}
  {#if vazgec || !ek}
    <div class="ince-satir">
      {#if vazgec}<button class="bag" onclick={vazgec}>{t("Şimdilik değil")}</button>{/if}
      {#if !ek}<button class="bag" onclick={geriYukle} disabled={mesgul}>{t("Satın alımları geri yükle")}</button>{/if}
    </div>
  {/if}
  <p class="yasal">{ek ? magaza.ekYasalMetin() : magaza.yasalMetin()}</p>
  <div class="baglar">
    <button class="bag" onclick={() => disAc(yasalAdres("kosullar"))}>{t("Kullanım koşulları")}</button>
    <button class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}>{t("Gizlilik")}</button>
  </div>
</section>

<style>
  .teklif {
    display: flex;
    flex-direction: column;
    min-width: 0;
    container-type: inline-size;
  }

  h3 { font-size: clamp(24px, 6.8vw, 29px); margin-bottom: 10px; }
  .aciklama, .durum { color: var(--ikincil); font-size: 16px; margin-bottom: 12px; }
  .durum { text-align: center; padding-top: 10px; }

  .planlar {
    display: grid;
    gap: 9px;
    margin-bottom: 16px;
  }

  .plan {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) fit-content(41%);
    align-items: center;
    gap: 3px 12px;
    min-height: 80px;
    padding: 10px 15px;
    border-radius: 21px;
    box-shadow: inset 0 0 0 1px var(--plan-kenar);
    background: var(--plan);
    text-align: left;
    transition: transform var(--hizli) var(--egri);
  }

  .plan:active { transform: scale(.98); }
  .plan.sec {
    background: var(--plan-secili);
    box-shadow: inset 0 0 0 2px var(--plan-isaret);
  }

  .yuv {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1.8px solid var(--plan-halka);
    border-radius: 50%;
  }

  .sec .yuv {
    background: var(--plan-isaret);
    border-color: var(--plan-isaret);
    color: var(--bal-yazi);
  }

  .ad { display: grid; gap: 3px; text-wrap: balance; }
  .ad b { font: 600 22px/26px var(--baslik); letter-spacing: -.3px; }
  .sec .ad b, .sec .fiyat { color: var(--uyari); }
  .plan small {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: -.28px;
  }
  .sec small { color: var(--plan-alt); }
  .fiyat {
    text-align: right;
    font-size: 17px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 24px;
    letter-spacing: -.52px;
  }
  .fiyat small { margin-left: 3px; white-space: nowrap; }

  .serbest {
    margin: 14px auto 0;
    max-width: 316px;
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    text-align: center;
    text-wrap: balance;
  }

  .ince-satir, .baglar {
    display: flex;
    justify-content: center;
    align-items: center;
    margin-top: 3px;
  }
  .ince-satir .bag {
    flex: 1 1 40%;
    min-height: 48px;
    padding: 6px 4px;
    font-size: 14.5px;
    font-weight: 800;
    line-height: 21px;
    letter-spacing: -.3px;
    text-decoration: none;
    color: var(--plan-eylem);
  }
  .ince-satir .bag + .bag { position: relative; flex-basis: 60%; }
  .ince-satir .bag + .bag::before {
    content: "";
    position: absolute;
    left: 0;
    top: calc(50% - 9px);
    height: 18px;
    width: 1px;
    background: var(--cizgi-guclu);
  }
  .ince-satir .bag:disabled { color: var(--ikincil); }
  .yasal {
    margin: 7px auto 2px;
    max-width: 316px;
    color: var(--plan-yasal);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    letter-spacing: -.12px;
    text-align: center;
    text-wrap: balance;
  }
  .baglar { gap: 14px; flex-wrap: wrap; }
  .baglar .bag {
    padding: 8px 9px;
    color: var(--plan-eylem);
    font-size: 13.5px;
    font-weight: 700;
    line-height: 20px;
    letter-spacing: -.2px;
    text-decoration-color: var(--soluk);
    text-underline-offset: 4px;
  }

  @container (min-width: 337px) and (max-width: 405px) {
    :global(html:lang(en)) .plan { column-gap: 9px; padding-inline: 12px; }
    :global(html:lang(en)) .ad b { font-size: 20px; }
    :global(html:lang(en)) .plan small { font-size: 13px; }
  }

  /* Dar kartta açıklama fiyatın altına da uzanabilir. */
  @container (max-width: 336px) {
    .plan { column-gap: 8px; padding-inline: 11px; grid-template-columns: 24px minmax(0, 1fr) fit-content(52%); }
    .yuv { grid-row: 1 / 3; }
    .ad { display: contents; }
    .ad b { font-size: 19px; }
    .ad small { grid-column: 2 / 4; }
    .fiyat { grid-row: 1; grid-column: 3; font-size: 15px; }
    .ince-satir .bag { font-size: 13.5px; }
  }

  @media (prefers-reduced-motion: no-preference) {
    .sec .yuv { animation: minik-sicrayis .42s ease-in-out; }
  }
</style>
