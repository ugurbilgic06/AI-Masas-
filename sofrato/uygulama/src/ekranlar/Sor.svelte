<script lang="ts">
  // Şefe sor: pişirmeden önce şefle sesli sohbet (kamera açılmaz). Şef önerdiği tarifleri ekrana getirir; birine
  // dokununca ya da şef seçince tarif açılır. Şef katalogda olmayan bir yemeği yazdırırsa yazılırken burada beklenir.
  // Sohbet başka bir nedenle biterse neden, son öneriler ve yeniden sorma yolu kalır. Tasarım: GPT-6.3 Astra (tur 5).
  import { onDestroy } from "svelte";
  import { t } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import { oneriyiAc, sohbet, sohbetiKapat, sorBaslat } from "../cekirdek/sohbet.svelte";
  import { durum, git, hareketAcik, kayit, odenmisSureVar, sureAlinabilir, tarifBul } from "../cekirdek/uygulama.svelte";
  import { sefBul } from "../icerik/sefler";
  import type { Tarif } from "../icerik/tipler";

  const s = $derived(sohbet.etkin);
  const sef = $derived(s?.sef ?? sefBul(kayit.ayar.sef));
  const yaziyor = $derived(sohbet.yaziyor);
  const bitti = $derived(!s && !yaziyor);
  const canli = $derived(s?.hal === "canli");
  const kapaniyor = $derived(!!s?.kapanis);
  const konusuyor = $derived(canli && s?.alt === "konusuyor");
  const mikrofonKapali = $derived(!!s && !s.mikrofonAcik);
  const dinliyor = $derived(canli && s?.alt === "dinliyor" && !mikrofonKapali && !kapaniyor);
  const hareket = $derived(hareketAcik());

  const oneriler = $derived((s ? s.oneriler : sohbet.oneriler).map((id) => tarifBul(id)).filter((p): p is Tarif => !!p));
  /** Öneriler gelince şef küçülür, kartlara yer açılır. */
  const kucuk = $derived(!yaziyor && oneriler.length > 0);

  const durumYazisi = $derived.by(() => {
    if (!s) return "";
    if (s.hal === "baglaniyor") return t("{0} geliyor…", sef.ad);
    if (s.kapanis?.tur === "ac") return t("{0} açılıyor", tarifBul(s.kapanis.id)?.baslik ?? t("Tarif"));
    if (s.kapanis?.tur === "yeni") return t("{0} tarifini yazmaya hazırlanıyor", s.kapanis.baslik);
    if (s.alt === "konusuyor") return t("Konuşuyor");
    if (s.alt === "dusunuyor") return t("Düşünüyor");
    return s.mikrofonAcik ? t("Seni dinliyor") : t("Mikrofonun kapalı");
  });

  /** Sohbet ekranda bittiyse kullanıcıya söylenecek cümle. */
  const sonMetni = $derived.by(() => {
    const son = sohbet.son;
    if (!son) return t("Sohbet bitti. İstediğinde yeniden sorabilirsin.");
    switch (son.kod) {
      case "sor_sure":
        return t("Şefe sor konuşması birkaç dakikayla sınırlı. Önerilen tariflerden birini seçebilir ya da yeniden sorabilirsin.");
      case "sessiz":
        return t("Bir süredir ses gelmedi, sohbeti kapattım. İstediğinde yeniden sorabilirsin.");
      case "arka_plan":
        return t("Uygulamadan çıkınca sohbet kapandı. İstediğinde yeniden sorabilirsin.");
      default:
        if (sureEkle && son.odemeli) return t("Bugünkü ücretsiz süre doldu.");
        return son.neden ?? t("Sohbet bitti. İstediğinde yeniden sorabilirsin.");
    }
  });
  // Abonelik ekranından plan ya da ek dakika alıp dönen kaldığı yerden yeniden sorar.
  const sureGeldi = $derived(sohbet.son?.kod === "kota" ? (durum.kalan_sn ?? 0) >= 15 : !!sohbet.son?.odemeli && odenmisSureVar());
  const kota = $derived(sohbet.son?.kod === "kota" && !sureGeldi);
  const sureEkle = $derived((kota || (!!sohbet.son?.odemeli && !sureGeldi)) && sureAlinabilir());

  let altyaziAlani = $state<HTMLDivElement>();

  function kapat() {
    sohbetiKapat();
    git("mutfak", null);
  }

  function mikrofon() {
    if (canli && !kapaniyor) s?.mikrofonDegistir();
  }

  // Uzun altyazı kutuda kayar: en son söz görünsün.
  $effect(() => {
    if (s?.altyazi && altyaziAlani) altyaziAlani.scrollTop = altyaziAlani.scrollHeight;
  });

  // Ekrandan çıkılırsa (geri tuşu dahil) sohbet de biter: mikrofon açık kalmasın, süre boşa gitmesin.
  onDestroy(sohbetiKapat);
</script>

<div class={["ekran", "sor", { hareket }]}>
  <header class="ust-cubuk ust">
    <button type="button" class="ikon-dugme kapat" aria-label={t("Kapat")} onclick={kapat}>
      <Simge ad="kapat" boyut={23} kalinlik={2} />
    </button>
    <h1>{t("Şefe sor")}</h1>
    <span class="denge" aria-hidden="true"></span>
  </header>

  <div class="icerik">
    <div class={["akis", { onerili: kucuk }]}>
      <section class="sohbet" aria-label={t("Şefle sohbet")}>
        <div class="portre">
          <SefYuzu {sef} boyut={kucuk ? 116 : 168} hareketli={!bitti} konusuyor={konusuyor || !!yaziyor} />
        </div>

        <h2 class="sef-adi">{sef.ad}</h2>

        {#if yaziyor}
          <div class="yazma" role="status" aria-live="polite">
            <p>{t("{0} tarifini yazıyorum", yaziyor)}</p>
            <p class="ikincil">{t("Malzemeler ve adımlar birkaç saniyede hazır.")}</p>
            <span class="ilerleme" aria-hidden="true"><span></span></span>
          </div>
        {:else if bitti}
          <div class="bitis" role="status">
            <p class="bitis-basligi">{sureGeldi ? t("Dakikaların hazır.") : kota ? t("Canlı şef süren bitti") : t("Sohbet bitti")}</p>
            {#if !sureGeldi}<p class="ikincil">{sonMetni}</p>{/if}
          </div>
        {:else}
          <div class={["durum", { dinliyor, kapali: mikrofonKapali && !kapaniyor }]} role="status" aria-live="polite">
            {#if dinliyor}
              <span class="ses-isareti" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            {/if}
            <span>{durumYazisi}</span>
          </div>

          <div class="altyazi" bind:this={altyaziAlani} aria-live="polite" aria-atomic="true">
            {#if s?.altyazi && canli}
              <p dir="auto">{s.altyazi}</p>
            {:else if canli && !oneriler.length}
              <p class="ipucu">{t("Ne canın çektiğini söyle. Örneğin: hafif bir akşam yemeği, elimde tavuk ve pirinç var ya da tatlı bir şey.")}</p>
            {/if}
          </div>
        {/if}
      </section>

      {#if !yaziyor && oneriler.length > 0}
        <section class="oneriler" aria-labelledby="sor-oneriler">
          <div class="bolum-basligi">
            <h2 id="sor-oneriler">{t("Şefin önerileri")}</h2>
            <span class="baslik-cizgisi" aria-hidden="true"></span>
          </div>
          {#if s}
            <p class="oneri-notu">{t("Birine dokununca tarif açılır, sohbet biter.")}</p>
          {/if}

          <div class="tarifler">
            {#each oneriler as tarif (tarif.id)}
              <button type="button" class="tarif" disabled={kapaniyor} onclick={() => oneriyiAc(tarif.id)}>
                <span class="gorsel" aria-hidden="true"><TarifGorsel {tarif} /></span>
                <span class="tarif-bilgisi">
                  <span class="tarif-basligi">{tarif.baslik}</span>
                  <span class="tarif-meta">
                    {#if tarif.sure_dk}
                      <span class="sure"><Simge ad="saat" boyut={15} kalinlik={2} />{t("{0} dk", tarif.sure_dk)}</span>
                    {/if}
                    {#if tarif.seviye}
                      <span class="nokta" aria-hidden="true"></span>
                      <span>{t(tarif.seviye)}</span>
                    {/if}
                  </span>
                </span>
                <span class="ileri" aria-hidden="true"><Simge ad="ileri" boyut={19} kalinlik={2} /></span>
              </button>
            {/each}
          </div>
        </section>
      {/if}
    </div>
  </div>

  {#if s}
    <footer class="alt-cubuk">
      <div class="kontroller">
        <button
          type="button"
          class={["mikrofon", { kapali: mikrofonKapali }]}
          aria-label={mikrofonKapali ? t("Mikrofonu aç") : t("Mikrofonu kapat")}
          disabled={!canli || kapaniyor}
          onclick={mikrofon}
        >
          <Simge ad={mikrofonKapali ? "mik-kapali" : "mik"} boyut={26} kalinlik={2} />
        </button>

        <div class="ara">
          {#if konusuyor && !kapaniyor}
            <button type="button" class="sozunu-kes" onclick={() => s?.sesiKes()}>
              <Simge ad="dur" boyut={17} kalinlik={2} />
              <span>{t("Sözünü kes")}</span>
            </button>
          {/if}
        </div>

        <button type="button" class="bitir" onclick={kapat}>{t("Bitir")}</button>
      </div>
    </footer>
  {:else if bitti}
    <footer class="alt-cubuk bitis-eylemleri">
      {#if sureEkle}
        <button type="button" class="dugme" onclick={() => git("abonelik", null)}>{t("Süre ekle")}</button>
      {:else if !kota && sohbet.son?.kod !== "yas_kucuk"}
        <button type="button" class="dugme" onclick={sorBaslat}>
          <Simge ad="mik" boyut={22} kalinlik={2} />
          <span>{t("Yeniden sor")}</span>
        </button>
      {/if}
      <button type="button" class="mutfaga-don" onclick={() => git("mutfak", null)}>{t("Mutfağa dön")}</button>
    </footer>
  {/if}
</div>

<style>
  .ekran.sor {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    overflow: hidden;
  }

  .ust {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
  }

  .ust h1 {
    margin: 0;
    font-family: var(--baslik);
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.025em;
    text-align: center;
  }

  .denge {
    inline-size: 44px;
  }

  button {
    touch-action: manipulation;
  }

  button:focus-visible {
    outline: 3px solid var(--odak);
    outline-offset: 3px;
  }

  .icerik {
    min-block-size: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: none;
  }

  .icerik::-webkit-scrollbar,
  .altyazi::-webkit-scrollbar {
    display: none;
  }

  .akis {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-block-size: 100%;
    padding-block: 16px 32px;
    padding-inline: var(--kenar);
  }

  .akis.onerili {
    justify-content: flex-start;
    padding-block: 8px 24px;
  }

  .sohbet {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-inline-size: 0;
    text-align: center;
  }

  .portre {
    display: grid;
    place-items: center;
    inline-size: 188px;
    block-size: 188px;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    background: var(--beyaz);
  }

  .onerili .portre {
    inline-size: 132px;
    block-size: 132px;
  }

  .sef-adi {
    margin: 0;
    margin-block-start: 14px;
    font-family: var(--baslik);
    font-size: 32px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.035em;
    overflow-wrap: anywhere;
  }

  .onerili .sef-adi {
    font-size: 26px;
    margin-block-start: 10px;
  }

  .durum {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-block-size: 24px;
    margin-block-start: 6px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
  }

  .durum.dinliyor,
  .durum.kapali {
    color: var(--vurgu-yazi);
  }

  .ses-isareti {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    inline-size: 23px;
    block-size: 18px;
  }

  .ses-isareti i {
    display: block;
    inline-size: 2px;
    block-size: 6px;
    border-radius: 2px;
    background: var(--vurgu-yazi);
  }

  .ses-isareti i:nth-child(2),
  .ses-isareti i:nth-child(4) {
    block-size: 11px;
  }

  .ses-isareti i:nth-child(3) {
    block-size: 16px;
  }

  .altyazi {
    inline-size: 100%;
    max-inline-size: 32ch;
    max-block-size: 7.5em;
    margin-block-start: 20px;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: none;
    font-size: 20px;
    line-height: 1.5;
    letter-spacing: -0.012em;
    overflow-wrap: anywhere;
  }

  .altyazi p,
  .yazma p,
  .bitis p {
    margin: 0;
    text-wrap: pretty;
  }

  .ipucu,
  .ikincil {
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.5;
  }

  .onerili .altyazi {
    margin-block-start: 14px;
    font-size: 18px;
  }

  .yazma,
  .bitis {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    max-inline-size: 30ch;
    margin-block-start: 18px;
    font-size: 20px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .bitis-basligi {
    font-family: var(--baslik);
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .ilerleme {
    display: flex;
    align-items: center;
    inline-size: 128px;
    block-size: 4px;
    margin-block-start: 12px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--keten);
  }

  .ilerleme span {
    display: block;
    inline-size: 42%;
    block-size: 100%;
    margin-inline: auto;
    border-radius: inherit;
    background: var(--vurgu);
  }

  .oneriler {
    margin-block-start: 26px;
  }

  .bolum-basligi {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-block-end: 12px;
  }

  .oneri-notu {
    margin-block: -4px 12px;
    margin-inline: 0;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .bolum-basligi h2 {
    flex: none;
    margin: 0;
    font-family: var(--baslik);
    font-size: 21px;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.025em;
  }

  .baslik-cizgisi {
    flex: 1;
    block-size: 1px;
    background: var(--cizgi);
  }

  .tarifler {
    display: grid;
    gap: 10px;
  }

  .tarif {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) 20px;
    align-items: center;
    gap: 13px;
    inline-size: 100%;
    min-block-size: 96px;
    padding-block: 10px;
    padding-inline: 10px 13px;
    border: 1px solid var(--cizgi);
    border-radius: 17px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }

  .tarif:not(:disabled):active {
    background: var(--keten);
  }

  .tarif:disabled {
    opacity: 0.6;
  }

  .gorsel {
    position: relative;
    display: block;
    inline-size: 76px;
    block-size: 76px;
    overflow: hidden;
    border-radius: 11px;
    background: var(--keten);
  }

  .tarif-bilgisi {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
    min-inline-size: 0;
  }

  .tarif-basligi {
    display: -webkit-box;
    overflow: hidden;
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 600;
    line-height: 1.23;
    letter-spacing: -0.015em;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .tarif-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px 8px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 550;
    line-height: 1.3;
  }

  .sure {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .nokta {
    flex: none;
    inline-size: 3px;
    block-size: 3px;
    border-radius: 50%;
    background: var(--soluk);
  }

  .ileri {
    display: inline-flex;
    color: var(--ikincil);
  }

  .alt-cubuk {
    padding-block: 12px calc(14px + var(--alt));
    padding-inline: var(--kenar);
    border-block-start: 1px solid var(--cizgi);
    background: var(--kagit);
  }

  .kontroller {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr) minmax(64px, auto);
    align-items: center;
    gap: 8px;
  }

  .mikrofon {
    display: grid;
    place-items: center;
    inline-size: 60px;
    block-size: 60px;
    padding: 0;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    background: var(--beyaz);
    color: var(--murekkep);
  }

  .mikrofon.kapali {
    border-color: var(--vurgu-zemin);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .mikrofon:not(:disabled):active {
    background: var(--keten);
  }

  .mikrofon:disabled {
    opacity: 0.5;
  }

  .ara {
    display: flex;
    justify-content: center;
    min-inline-size: 0;
  }

  .sozunu-kes,
  .bitir,
  .mutfaga-don {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: 48px;
    padding-block: 10px;
    border: 0;
    border-radius: 14px;
    background: var(--saydam);
    font-size: 16px;
    font-weight: 650;
    line-height: 1.3;
  }

  .sozunu-kes {
    gap: 7px;
    padding-inline: 14px;
    background: var(--keten);
    color: var(--murekkep);
    font-size: 15px;
  }

  .sozunu-kes:active {
    background: var(--cizgi);
  }

  .bitir {
    padding-inline: 12px;
    color: var(--vurgu-yazi);
  }

  .bitir:active {
    background: var(--vurgu-zemin);
  }

  .bitis-eylemleri {
    display: grid;
    gap: 4px;
  }

  .mutfaga-don {
    inline-size: 100%;
    padding-inline: 16px;
    color: var(--ikincil);
  }

  .mutfaga-don:active {
    background: var(--keten);
  }

  /* Hareket: uygulamada açık ve telefon "hareketi azalt" demiyorsa. */
  .hareket .tarif,
  .hareket .mikrofon,
  .hareket .bitir,
  .hareket .sozunu-kes,
  .hareket .mutfaga-don {
    transition:
      background-color 150ms ease,
      transform 150ms ease;
  }

  .hareket .tarif:not(:disabled):active,
  .hareket .mikrofon:not(:disabled):active {
    transform: scale(0.98);
  }

  .hareket .tarif,
  .hareket .bolum-basligi {
    animation: belirme 320ms ease-out both;
  }

  .hareket .tarif:nth-child(2) {
    animation-delay: 45ms;
  }

  .hareket .tarif:nth-child(3) {
    animation-delay: 90ms;
  }

  .hareket .tarif:nth-child(4) {
    animation-delay: 135ms;
  }

  .hareket .ses-isareti i {
    animation: dinleme 1.3s ease-in-out infinite alternate;
  }

  .hareket .ses-isareti i:nth-child(2) {
    animation-delay: -0.6s;
  }

  .hareket .ses-isareti i:nth-child(3) {
    animation-delay: -1s;
  }

  .hareket .ses-isareti i:nth-child(4) {
    animation-delay: -0.3s;
  }

  .hareket .ses-isareti i:nth-child(5) {
    animation-delay: -0.8s;
  }

  .hareket .ilerleme span {
    animation: ilerle 1.7s ease-in-out infinite alternate;
  }

  @keyframes belirme {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes dinleme {
    from {
      transform: scaleY(0.55);
    }
    to {
      transform: scaleY(1);
    }
  }

  @keyframes ilerle {
    from {
      transform: translateX(-69%);
    }
    to {
      transform: translateX(69%);
    }
  }
</style>
