<script lang="ts">
  // Teklif: abonelik planları ya da tek seferlik ek dakika paketleri; satın alma, geri yükleme ve mağazanın istediği
  // yasal bilgi (fiyat, dönem, kendiliğinden yenilenme, iptal, koşullar, gizlilik). Abonelik ekranı ve ders sonu kullanır.
  // Atölyem'in Teklif bileşeninden.
  import { onMount } from "svelte";
  import { t } from "../../dil/dil";
  import * as magaza from "../../cekirdek/magaza";
  import { ui } from "../../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../../cekirdek/ortam";
  import { disAc } from "../../cekirdek/platform";
  import { dil } from "../../dil/dil";
  import Simge from "./Simge.svelte";

  let {
    baslik,
    aciklama = "",
    vazgec,
    tur = "abonelik",
    tamam,
  }: { baslik: string; aciklama?: string; vazgec?: () => void; tur?: "abonelik" | "ek"; tamam?: () => void } = $props();

  let paketler = $state<magaza.Paket[]>([]);
  let secili = $state<string | null>(null);
  let yukleniyor = $state(true);
  let mesgul = $state(false);
  let mesaj = $state("");

  const ek = $derived(tur === "ek");
  const bilgi = (p: magaza.Paket) => magaza.paketBilgi(p, ui.durum.planlar);
  const ekDk = (p: magaza.Paket) => magaza.ekDk(p, ui.durum.paketler);
  const secilen = $derived(paketler.find((p) => p.identifier === secili) ?? null);
  const aylikHoca = $derived(paketler.find((p) => !bilgi(p).yillik && bilgi(p).plan === "hoca"));
  const yillik = $derived(paketler.find((p) => bilgi(p).yillik));
  const kazanc = $derived(magaza.yillikKazanc(aylikHoca, yillik));

  const satirlar = $derived(
    paketler.map((p) => {
      if (ek) {
        const dk = ekDk(p);
        const birim = magaza.dkBasiFiyat(p, dk);
        return { p, ad: t("{0} dakika", dk), alt: birim ? t("Tek seferlik, süresi dolmaz · dakikası {0}", birim) : t("Tek seferlik, süresi dolmaz"), donem: "", rozet: "" };
      }
      const b = bilgi(p);
      return {
        p,
        ad: magaza.planAdi(b.plan, b.yillik),
        alt: b.yillik && p.product.pricePerMonthString ? t("Her ay {0} dk canlı ders · aylık {1}", b.dkAy, p.product.pricePerMonthString) : t("Her ay {0} dk canlı ders", b.dkAy),
        donem: b.yillik ? t("yıl") : t("ay"),
        rozet: b.yillik && kazanc ? t("%{0} tasarruf", kazanc) : b.plan === "usta" ? t("En çok dakika") : "",
      };
    }),
  );
  const dugmeYazi = $derived(!secilen ? (ek ? t("Paket seç") : t("Plan seç")) : ek ? t("{0} dakika al", ekDk(secilen)) : t("{0} ile devam et", magaza.planAdi(bilgi(secilen).plan, bilgi(secilen).yillik)));

  async function yukle() {
    yukleniyor = true;
    mesaj = "";
    const hazir = await magaza.hazirla(ui.rcAnahtari, ui.kayit.cihaz);
    paketler = !hazir ? [] : ek ? await magaza.ekPaketler(ui.durum.paketler) : await magaza.paketler(ui.durum.planlar);
    secili = (paketler.find((p) => !ek && bilgi(p).yillik) ?? paketler[0])?.identifier ?? null;
    yukleniyor = false;
  }
  onMount(() => void yukle());

  async function al() {
    if (!secilen || mesgul) return;
    mesgul = true;
    mesaj = "";
    const onceki = ui.durum.paket_sn ?? 0;
    const s = await magaza.satinAl(secilen);
    if (s === "tamam" && ek) {
      mesaj = t("Ödemen alındı, dakikaların ekleniyor…");
      if (await ui.ekBekle(onceki)) {
        mesaj = "";
        tamam?.();
      } else mesaj = t("Ödemen alındı. Dakikaların birkaç dakika içinde görünecek.");
    } else if (s === "tamam") {
      mesaj = t("Ödemen alındı, aboneliğin açılıyor…");
      if (await ui.planBekle()) {
        mesaj = "";
        tamam?.();
      } else mesaj = t("Ödemen alındı. Aboneliğin birkaç dakika içinde açılacak.");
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
      if (await ui.planBekle()) {
        mesaj = "";
        tamam?.();
      }
    } else mesaj = s === "yok" ? t("Bu mağaza hesabında etkin bir Müzik Hocam aboneliği bulunamadı.") : t("Geri yükleme yapılamadı. Biraz sonra tekrar dene.");
    mesgul = false;
  }

  const tr = () => dil() === "tr";
</script>

<section class={["teklif", { ek }]}>
  <h2 class="h2">{baslik}</h2>
  {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

  {#if yukleniyor}
    <p class="durum">{ek ? t("Paketler yükleniyor…") : t("Planlar yükleniyor…")}</p>
  {:else if !paketler.length}
    <p class="durum">{ek ? t("Ek dakika paketleri yüklenemedi. İnternetini kontrol edip tekrar dene.") : t("Abonelik seçenekleri yüklenemedi. İnternetini kontrol edip tekrar dene.")}</p>
    <button type="button" class="dugme ikincil" onclick={yukle}>{t("Tekrar dene")}</button>
  {:else}
    <div class="planlar" role="radiogroup" aria-label={ek ? t("Ek dakika paketleri") : t("Abonelik planları")}>
      {#each satirlar as r (r.p.identifier)}
        <button type="button" class={["plan", { sec: secili === r.p.identifier }]} role="radio" aria-checked={secili === r.p.identifier} onclick={() => (secili = r.p.identifier)}>
          <span class="yuv" aria-hidden="true">{#if secili === r.p.identifier}<Simge ad="tamam" boyut={14} kalinlik={2.8} />{/if}</span>
          <span class="ad">
            <b>{r.ad}{#if r.rozet}<em class="rozet">{r.rozet}</em>{/if}</b>
            <small>{r.alt}</small>
          </span>
          <span class="fiyat sayi">{r.p.product.priceString}{#if r.donem}<small>/{r.donem}</small>{/if}</span>
        </button>
      {/each}
    </div>
    <button type="button" class="dugme buyuk" disabled={!secilen || mesgul} onclick={al}>{dugmeYazi}</button>
  {/if}

  {#if mesaj}<p class="durum" role="status" aria-live="polite">{mesaj}</p>{/if}

  {#if vazgec || !ek}
    <div class="ince-satir">
      {#if vazgec}<button type="button" class="bag" onclick={vazgec}>{t("Şimdilik değil")}</button>{/if}
      {#if !ek}<button type="button" class="bag" onclick={geriYukle} disabled={mesgul}>{t("Satın alımları geri yükle")}</button>{/if}
    </div>
  {/if}
  <p class="yasal">{ek ? magaza.ekYasalMetin() : magaza.yasalMetin()}</p>
  <p class="yasal baglantilar">
    <button type="button" class="bag" onclick={() => disAc(yasalAdres("kosullar", tr()))}>{t("Kullanım koşulları")}</button>
    <span aria-hidden="true">·</span>
    <button type="button" class="bag" onclick={() => disAc(yasalAdres("gizlilik", tr()))}>{t("Gizlilik")}</button>
  </p>
</section>

<style>
  .teklif {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .aciklama {
    margin-top: -4px;
    color: var(--ikincil);
    font-size: 15.5px;
    line-height: 1.45;
  }

  .planlar {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 4px 0 2px;
  }

  .plan {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 12px;
    width: 100%;
    min-height: 76px;
    padding: 14px 16px;
    border: 1.5px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition:
      border-color var(--hizli) var(--egri),
      background var(--hizli) var(--egri);
  }

  .plan.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .yuv {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
    color: var(--ters);
  }

  .sec .yuv {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .ad {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .ad b {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.25;
  }

  .rozet {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--vurgu);
    color: var(--ters);
    font-size: 12px;
    font-style: normal;
    font-weight: 700;
  }

  .ad small {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
  }

  .fiyat {
    justify-self: end;
    font-size: 17px;
    font-weight: 700;
    text-align: end;
    white-space: nowrap;
  }

  .fiyat small {
    margin-inline-start: 2px;
    color: var(--ikincil);
    font-size: 13.5px;
    font-weight: 500;
  }

  .durum {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
    text-align: center;
  }

  .ince-satir {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 18px;
  }

  .yasal {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.5;
  }

  .baglantilar {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 8px;
    margin-top: -6px;
  }
</style>
