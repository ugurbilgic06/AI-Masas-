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

  // raw: mağazanın verdiği nesneler sarılmadan durur, satın alırken telefonun yerel tarafına olduğu gibi geçer.
  let paketler = $state.raw<magaza.Paket[]>([]);
  let secili = $state<string | null>(null);
  let yukleniyor = $state(true);
  let mesgul = $state(false);
  let mesaj = $state("");
  let bekliyor = $state(false); // iletinin anlattığı hak henüz gelmedi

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
        return { p, ad: t("{0} dakika", dk), alt: birim ? t("dakikası {0}", birim) : "", donem: "", tasarruf: "", etiket: "" };
      }
      const b = bilgi(p);
      return {
        p,
        ad: magaza.planAdi(b.plan, b.yillik),
        alt: b.yillik && p.product.pricePerMonthString ? t("Her ay {0} dk canlı ders · aylık {1}", b.dkAy, p.product.pricePerMonthString) : t("Her ay {0} dk canlı ders", b.dkAy),
        donem: b.yillik ? t("yıl") : t("ay"),
        tasarruf: b.yillik && kazanc ? t("%{0} tasarruf", kazanc) : "",
        etiket: b.plan === "usta" ? t("En çok dakika") : "",
      };
    }),
  );
  const secilenSatir = $derived(satirlar.find((r) => r.p.identifier === secili));
  const dugmeYazi = $derived(
    !secilenSatir
      ? ek
        ? t("Paket seç")
        : t("Plan seç")
      : ek
        ? t("{0} al · {1}", secilenSatir.ad, secilenSatir.p.product.priceString)
        : t("Abone ol · {0} / {1}", secilenSatir.p.product.priceString, secilenSatir.donem),
  );

  async function yukle() {
    yukleniyor = true;
    mesaj = "";
    const hazir = await magaza.hazirla(ui.rcAnahtari, ui.kayit.cihaz);
    paketler = !hazir ? [] : ek ? await magaza.ekPaketler(ui.durum.paketler) : await magaza.paketler(ui.durum.planlar);
    secili = (paketler.find((p) => !ek && bilgi(p).yillik) ?? paketler[0])?.identifier ?? null;
    yukleniyor = false;
    void ui.hocaAdimi(paketler.length ? "teklif" : "urun_yok");
  }
  onMount(() => {
    void ui.hocaAdimi("odeme_ekrani");
    void yukle();
  });

  async function al() {
    if (!secilen || mesgul) return;
    mesgul = true;
    bekliyor = false;
    mesaj = "";
    const onceki = ui.durum.paket_sn ?? 0;
    void ui.hocaAdimi("satin_al");
    const s = await ui.satinAl(secilen, ek);
    if (s === "vazgecti" || s === "hata") void ui.hocaAdimi("vazgec");
    if (s === "hata") void ui.hocaAdimi("alim_hata");
    if (s === "sahip" && !ek) await aboneligiAc();
    else if ((s === "tamam" || s === "sahip") && ek) {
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
    } else if (s === "bekliyor") mesaj = t("Ödemen onay bekliyor. Onaylanınca hakkın kendiliğinden eklenir, tekrar ödeme yapma.");
    else if (s === "belirsiz") mesaj = t("Ödemenin sonucu henüz belli değil. Para çekildiyse hakkın kendiliğinden eklenir; yeniden denemeden önce birkaç dakika bekle.");
    else if (s === "hata") mesaj = t("Satın alma tamamlanamadı. Biraz sonra tekrar dene.");
    bekliyor = !!mesaj && izVar();
    mesgul = false;
  }

  async function geriYukle() {
    if (mesgul) return;
    mesgul = true;
    bekliyor = false;
    mesaj = "";
    await aboneligiAc();
    bekliyor = !!mesaj && izVar();
    mesgul = false;
  }

  /** Hakkı henüz görünmemiş satın alma var mı (uygulama açık kaldıkça sorulur, hak gelince iz kalkar). */
  const izVar = () => !!ui.kayit.odeme?.[ek ? "ek" : "plan"];
  // Bekleyen hak sonradan geldi: ileti kalkar, ekran olağan alımdaki gibi kapanır.
  $effect(() => {
    if (!bekliyor || mesgul || izVar()) return;
    bekliyor = false;
    mesaj = "";
    tamam?.();
  });

  async function aboneligiAc() {
    const s = await ui.geriYukle(() => (mesaj = t("Aboneliğin bulundu, açılıyor…")));
    if (s === "acildi") {
      mesaj = "";
      tamam?.();
    } else if (s === "bulundu") mesaj = t("Aboneliğin bulundu, birkaç dakika içinde açılacak.");
    else mesaj = s === "yok" ? t("Bu mağaza hesabında etkin bir Müzik Hocam aboneliği bulunamadı.") : t("Geri yükleme yapılamadı. Biraz sonra tekrar dene.");
  }

  const tr = () => dil() === "tr";
</script>

<section class={["teklif", { ek }]}>
  <div class="baslik-satir">
    <h2 class="h2">{baslik}</h2>
    {#if ek}<span class="hap">{t("Tek seferlik")}</span>{/if}
  </div>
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
          <span class="yuv" aria-hidden="true">{#if secili === r.p.identifier}<Simge ad="tamam" boyut={13} kalinlik={2.8} />{/if}</span>
          <span class="ad">
            <b>{r.ad}{#if r.etiket}<em class="etiket-hap">{r.etiket}</em>{/if}</b>
            {#if r.alt}<small>{r.alt}</small>{/if}
            {#if r.tasarruf}<span class="tasarruf">{r.tasarruf}</span>{/if}
          </span>
          <span class="fiyat sayi"><b>{r.p.product.priceString}</b>{#if r.donem}<small>/ {r.donem}</small>{/if}</span>
        </button>
      {/each}
    </div>
    <button type="button" class="dugme al sayi" disabled={!secilen || mesgul} onclick={al}>{dugmeYazi}</button>
  {/if}

  {#if mesaj}<p class="durum" role="status" aria-live="polite">{mesaj}</p>{/if}

  <p class="yasal">{ek ? magaza.ekYasalMetin() : magaza.yasalMetin()}</p>
  {#if vazgec || !ek}
    <div class="ince-satir">
      {#if vazgec}<button type="button" class="bag" onclick={vazgec}>{t("Şimdilik değil")}</button>{/if}
      {#if !ek}<button type="button" class="bag" onclick={geriYukle} disabled={mesgul}>{t("Satın alımları geri yükle")}</button>{/if}
    </div>
  {/if}
  <p class="baglantilar">
    <button type="button" class="yasal-bag" onclick={() => disAc(yasalAdres("kosullar", tr()))}>{t("Kullanım koşulları")}</button>
    <button type="button" class="yasal-bag" onclick={() => disAc(yasalAdres("gizlilik", tr()))}>{t("Gizlilik")}</button>
  </p>
</section>

<style>
  .teklif {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .baslik-satir {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .hap {
    flex: none;
    padding: 5px 9px;
    border-radius: var(--r-rozet);
    background: var(--keten);
    font-size: 12px;
    font-weight: 650;
  }

  .aciklama {
    margin-top: -4px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .planlar {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 4px 0 6px;
  }

  .ek .planlar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .plan {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 68px;
    box-shadow: var(--golge-kart);
    padding: 12px 13px;
    border: 1px solid var(--kenarlik);
    border-radius: 15px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition:
      border-color var(--hizli) var(--egri),
      background var(--hizli) var(--egri);
  }

  .plan.sec {
    padding: 11px 12px;
    border: 2px solid var(--vurgu-yazi);
    background: linear-gradient(120deg, var(--pirinc-zemin), var(--vurgu-zemin));
  }

  .ek .plan {
    flex-wrap: wrap;
    align-content: center;
    gap: 4px 8px;
  }

  .yuv {
    display: grid;
    flex: none;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
  }

  .sec .yuv {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: #fff;
  }

  .ad {
    display: flex;
    flex: 1;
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
    font-weight: 600;
    line-height: 1.2;
  }

  .etiket-hap {
    padding: 2px 7px;
    border-radius: var(--r-rozet);
    background: var(--hoca-zemin);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 12px;
    font-style: normal;
    font-weight: 700;
  }

  .ad small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
  }

  .tasarruf {
    color: var(--basari);
    font-size: 12px;
    font-weight: 700;
  }

  .fiyat {
    flex: none;
    text-align: end;
    max-width: 49%;
    overflow-wrap: anywhere;
  }

  .fiyat b {
    display: block;
    font-size: 17px;
    font-weight: 750;
    letter-spacing: -0.02em;
  }

  .fiyat small {
    color: var(--ikincil);
    font-size: 12px;
  }

  .ek .fiyat {
    width: 100%;
    padding-inline-start: 30px;
    max-width: 100%;
    text-align: start;
  }

  /* Dar ekranda uzun fiyat ("249,99 SEK") sayının ya da birimin ortasından bölünmesin: iki paket alt alta. */
  @media (max-width: 350px) {
    .ek .planlar {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .al {
    width: 100%;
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
    gap: 0 18px;
  }

  .ince-satir .bag {
    font-size: 14px;
  }

  .yasal {
    color: var(--ikincil);
    font-size: 12px;
    line-height: 1.45;
  }

  .baglantilar {
    flex-wrap: wrap;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: -6px;
  }

  .yasal-bag {
    display: inline-flex;
    align-items: center;
    min-height: 48px;
    color: var(--vurgu-yazi);
    font-size: 12.5px;
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
