<script lang="ts">
  // Şefe sor: pişirmeden önce şefle sesli sohbet (kamera açılmaz). Şef önerdiği tarifleri ekrana getirir; birine
  // dokununca ya da şef seçince tarif açılır. Şef katalogda olmayan bir yemeği yazdırırsa yazılırken burada beklenir.
  // Sohbet başka bir nedenle biterse neden, son öneriler ve yeniden sorma yolu kalır.
  import { onDestroy } from "svelte";
  import { t } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import { oneriyiAc, sohbet, sohbetiKapat, sorBaslat } from "../cekirdek/sohbet.svelte";
  import { git, hareketAcik, kayit, kesfeteGit, sureSonucu, tarifBul } from "../cekirdek/uygulama.svelte";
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
  const dalga = [3, 5, 10, 6, 13, 21, 10, 8, 18, 29, 22, 17, 23, 38, 49, 29, 24, 37, 23, 18, 20, 30, 13, 8, 17, 24, 9, 7, 12, 4, 3];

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
  const { sureGeldi, kota, teklif: sureEkle } = $derived(sureSonucu(sohbet.son));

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
  </header>

  <div class="icerik">
    <div class={["akis", { onerili: kucuk }]}>
      <section class="sohbet" aria-label={t("Şefle sohbet")}>
        <div class="yayin">
          <div class="kimlik">
            <div class="portre">
              <SefYuzu {sef} kemer boyut={kucuk ? 80 : 220} hareketli={!bitti} konusuyor={konusuyor || !!yaziyor} />
            </div>
            <h2 class="sef-adi">{sef.ad}</h2>
            <span>{t("Canlı yapay zekâ şefin")}</span>
          </div>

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
            <div class={["durum", { kapali: mikrofonKapali && !kapaniyor }]} role="status" aria-live="polite">
              {#if dinliyor || konusuyor}
                <span class="ses-isareti" aria-hidden="true">
                  {#each kucuk ? dalga.slice(10, 16) : dalga as boy, i}
                    <i style:height="{boy}px" style:animation-delay="{-i * .17}s"></i>
                  {/each}
                </span>
              {/if}
              <span>{durumYazisi}</span>
            </div>
          {/if}
        </div>

        {#if s && canli && (s.altyazi || !oneriler.length)}
          <div class={["altyazi", { ipucu: !s.altyazi }]} bind:this={altyaziAlani} aria-live="polite" aria-atomic="true">
            {#if s.altyazi}
              <p dir="auto">{s.altyazi}</p>
            {:else}
              <p>{t("Ne canın çektiğini söyle. Örneğin: hafif bir akşam yemeği, elimde tavuk ve pirinç var ya da tatlı bir şey.")}</p>
            {/if}
          </div>
        {/if}
      </section>

      {#if !yaziyor && oneriler.length > 0}
        <section class="oneriler" aria-labelledby="sor-oneriler">
          <div class="bolum-basligi">
            <h2 id="sor-oneriler">{t("Şefin önerileri")}</h2>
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
          <Simge ad={mikrofonKapali ? "mik-kapali" : "mik"} boyut={25} kalinlik={2.2} />
          <span>{mikrofonKapali ? t("Mikrofonu aç") : t("Mikrofonu kapat")}</span>
        </button>

        {#if konusuyor && !kapaniyor}
          <button type="button" class="sozunu-kes" onclick={() => s?.sesiKes()}>
            <Simge ad="dur" boyut={25} kalinlik={2.2} />
            <span>{t("Sözünü kes")}</span>
          </button>
        {/if}

        <button type="button" class="bitir" onclick={kapat}>
          <Simge ad="kapat" boyut={25} kalinlik={2.4} />
          <span>{t("Bitir")}</span>
        </button>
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
      {#if !oneriler.length}
        <button type="button" class="ara" onclick={() => kesfeteGit()}>
          <Simge ad="ara" boyut={20} />{t("Yemek ara")}
        </button>
      {/if}
      <button type="button" class="mutfaga-don" onclick={() => git("mutfak", null)}>{t("Mutfağa dön")}</button>
    </footer>
  {/if}
</div>

<style>
  .sor {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--canli-kart);
    color: var(--ters);
    --odak: var(--somon);
    --vurgu-yazi: var(--somon);
  }
  .ust {
    flex: none;
    min-height: 68px;
    justify-content: flex-start;
    gap: 6px;
    padding: 12px;
    background: var(--espresso);
  }
  h1 { font: 650 24px/1.1 var(--baslik); letter-spacing: -.65px; }
  .kapat { color: inherit; background: var(--saydam-dugme); }
  .icerik {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }
  .akis, .sohbet, .yayin, .durum { display: flex; flex-direction: column; }
  .akis { min-height: 100%; }
  .sohbet { flex: 1 0 auto; }
  .yayin {
    flex: 1 0 auto;
    justify-content: center;
    align-items: center;
    gap: 16px;
    padding: 14px var(--kenar) 22px;
    text-align: center;
    background: var(--menu-zemin);
  }
  .kimlik { max-width: 100%; }
  .portre { line-height: 0; margin-bottom: 18px; }
  .portre :global(.yuz) {
    --halka: var(--somon);
    width: 220px;
    height: 246px;
    border-radius: 130px 130px 28px 28px;
    outline: 5px solid var(--portre-cizgi);
  }
  .portre :global(img), .portre :global(video) { object-position: 50% 38%; }
  .sef-adi { font: 690 35px/1.06 var(--baslik); letter-spacing: -1.6px; }
  .kimlik > span { display: block; margin-top: 5px; color: var(--portre-yazi); }
  .durum, .bitis-basligi, .yazma > p:first-child {
    align-items: center;
    gap: 12px;
    font-size: 22px;
    font-weight: 720;
    line-height: 1.35;
    color: var(--somon);
  }
  .durum.kapali, .ikincil { color: var(--portre-yazi); }
  .ikincil { margin-top: 8px; line-height: 1.42; }
  .ses-isareti {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 54px;
  }
  .ses-isareti i { width: 4px; border-radius: 10px; background: currentColor; }
  .hareket .ses-isareti i { animation: ses .85s ease-in-out infinite alternate; }
  @keyframes ses { to { transform: scaleY(.55); } }
  .ilerleme {
    display: block;
    overflow: hidden;
    height: 6px;
    margin: 18px auto 0;
    border-radius: 6px;
    background: var(--canli-ozet);
  }
  .ilerleme span { display: block; width: 45%; height: 100%; background: var(--somon); }
  .hareket .ilerleme span { animation: yaz 1.4s ease-in-out infinite alternate; }
  @keyframes yaz { to { transform: translateX(120%); } }
  .altyazi {
    padding: 0 var(--kenar);
    margin-block: 17px;
    max-height: 5.36em;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    font: 560 20px/1.34 var(--baslik);
    letter-spacing: -.55px;
  }
  .ipucu {
    margin-block: 22px;
    max-height: none;
    text-align: center;
  }
  .onerili .sohbet { flex: none; }
  .onerili .yayin { align-items: stretch; text-align: start; }
  .onerili .kimlik { display: grid; grid-template-columns: auto 1fr; column-gap: 15px; }
  .onerili .portre { grid-row: span 2; margin-bottom: 0; }
  .onerili .portre :global(.yuz) {
    width: 80px;
    height: 80px;
    border-radius: 50% 50% 14px 14px;
    outline: none;
  }
  .onerili .sef-adi { align-self: end; }
  .onerili .durum { flex-direction: row; font-size: 17px; }
  .onerili .ses-isareti { height: 24px; }
  .onerili .ses-isareti i { max-height: 24px; }
  .onerili .altyazi { max-height: 4.02em; }
  .oneriler { padding: 12px var(--kenar) 20px; }
  .bolum-basligi h2 { font: 690 25px/1.06 var(--baslik); letter-spacing: -.9px; }
  .oneri-notu { margin: 7px 0 12px; color: var(--kamera-ikincil); font-size: 15px; }
  .tarif {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    padding: 11px 0;
  }
  .tarif + .tarif { border-top: 2px solid var(--canli-ozet); }
  .gorsel { flex: 0 0 67px; height: 63px; overflow: hidden; border-radius: 13px; }
  .tarif-bilgisi { flex: 1; min-width: 0; }
  .tarif-basligi { font: 680 19px/1.15 var(--baslik); letter-spacing: -.45px; }
  .tarif-meta, .sure { display: flex; align-items: center; gap: 6px; }
  .tarif-meta { flex-wrap: wrap; margin-top: 4px; color: var(--kamera-ikincil); font-size: 14px; }
  .nokta { width: 3px; height: 3px; border-radius: 50%; background: currentColor; }
  .ileri { color: var(--somon); }
  .alt-cubuk {
    flex: none;
    padding: 18px 16px calc(18px + var(--alt));
    background: var(--canli-kumanda);
  }
  .kontroller { display: flex; gap: 5px; }
  .kontroller button {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: 1 1 0;
    min-width: 44px;
    gap: 6px;
    font-size: 15px;
    font-weight: 720;
    line-height: 1.35;
    text-align: center;
  }
  .kontroller button :global(svg) {
    width: 61px;
    height: 61px;
    padding: 18px;
    border-radius: 50%;
    background: var(--canli-dugme);
  }
  .kontroller .bitir :global(svg), .kontroller .kapali :global(svg) { background: var(--marka); }
  .kontroller .sozunu-kes :global(svg) { background: var(--somon); color: var(--espresso); }
  .kontroller button:disabled { opacity: .6; }
  .bitis-eylemleri { display: grid; gap: 4px; }
  .ara { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--somon); }
  .ara, .mutfaga-don { min-height: 44px; font-size: 15px; font-weight: 680; text-align: center; }
  @media (max-height: 740px) {
    .ust { min-height: 56px; padding-block: 6px; }
    .portre :global(.yuz) { width: 156px; height: 168px; }
    .portre { margin-bottom: 10px; }
    .yayin { gap: 10px; padding-block: 12px; }
    .sef-adi { font-size: 29px; }
    .ses-isareti { height: 38px; transform: scale(.8); }
    .durum { gap: 5px; font-size: 18px; }
    .altyazi { margin-block: 9px; font-size: 16px; }
    .ipucu { margin-block: 12px; font-size: 17px; }
    .alt-cubuk { padding: 10px 8px calc(10px + var(--alt)); }
    .kontroller button :global(svg) { width: 47px; height: 47px; padding: 11px; }
    .onerili .kimlik { column-gap: 9px; }
    .onerili .portre :global(.yuz) { width: 53px; height: 61px; }
    .onerili .sef-adi { font-size: 24px; }
    .onerili .kimlik > span, .oneri-notu { margin-top: 0; font-size: 14px; }
    .onerili .yayin, .oneriler { padding: 9px 14px; }
    .onerili .durum { font-size: 15px; }
    .bolum-basligi h2 { font-size: 22px; }
    .tarif { padding: 5px 0; gap: 8px; }
    .tarif-basligi { font-size: 17px; }
    .gorsel { flex-basis: 48px; height: 48px; }
  }
  @media (max-width: 359px), (max-height: 640px) {
    .kontroller button { font-size: 14px; }
    .ipucu { font-size: 16px; margin-block: 10px; }
    .portre :global(.yuz) { width: 136px; height: 148px; }
    .yayin { gap: 7px; }
  }
</style>
