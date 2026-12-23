<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Canlı ders: kol boyu uzaktan okunur. Üstte kamera, altta beyaz yaprak: adım, hocanın notu,
  // şemada sıradaki ilmek ve üç büyük düğme. Hoca bağlanmadan önce masa kontrolü yapılır.
  // 2.0.1: adımın tekniği varsa Göster düğmesi; gösterim açıkken yaprakta adım yazısının yerine çizimli kareler durur.
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SemaSerit from "../tasarim/bilesenler/SemaSerit.svelte";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import Gosterim from "../tasarim/bilesenler/Gosterim.svelte";
  import { panelAc } from "../cekirdek/uygulama.svelte";
  import { saat } from "../cekirdek/yardimci";
  import { hedefSayisi, semaCikar } from "../icerik/sema";
  import { adimTeknigi, teknikBul, teknikYazi } from "../icerik/teknikler";
  import type { Ders } from "../ders/motor.svelte";

  let { d }: { d: Ders } = $props();

  let video: HTMLVideoElement | undefined = $state();
  onMount(() => {
    if (video) void d.hazirla(video);
  });

  // Altyazı kutusuna sığmazsa (gösterim açıkken kutu kısalır) hocanın son sözleri görünür kalır.
  let altyazi: HTMLElement | undefined = $state();
  $effect(() => {
    void d.gosterim;
    if (altyazi && d.altyazi) altyazi.scrollTop = altyazi.scrollHeight;
  });

  // Küçük ekranda yaprak kaydırılmış kalabilir (ör. Hocayı çağır'a inince): içerik değişince başa döner.
  let yaprak: HTMLElement | undefined = $state();
  $effect(() => {
    void [d.basladi, d.hal === "bekliyor", d.ilerleme.adim, d.gosterim?.teknik];
    yaprak?.scrollTo(0, 0);
  });

  // Android WebView, görüntü gelene kadar videonun yerine dev bir oynat simgesi çizer; saydam kapak bunu önler.
  const SAYDAM = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

  const p = $derived(d.proje);
  const n = $derived(p.adimlar.length);
  const iki = (x: number) => String(x).padStart(2, "0");
  const adim = $derived(p.adimlar[d.ilerleme.adim] ?? p.adimlar[0]);
  const sema = $derived(d.serbest || !adim ? null : semaCikar(adim, p.id));
  const hedef = $derived(hedefSayisi(adim?.hedef));
  const teknik = $derived(d.serbest ? null : adimTeknigi(p.id, d.ilerleme.adim));
  const acikTeknik = $derived(d.gosterim ? teknikBul(d.gosterim.teknik) : null);
  const isikIyi = $derived(d.isik != null && d.isik >= 50);
  const kalanDk = $derived(Math.max(0, Math.floor(d.kalan / 60)));
  const durumMetni = $derived(
    d.hal === "baglaniyor"
      ? t("Bağlantı tazeleniyor")
      : d.alt === "konusuyor"
        ? t("Hoca konuşuyor")
        : d.alt === "bakiyor"
          ? t("Hoca bakıyor")
          : d.mikrofonAcik
            ? t("Hoca dinliyor")
            : t("Mikrofonun kapalı"),
  );
</script>

<div class="canli">
  <div class="kadraj">
    <video bind:this={video} class={{ ayna: d.ayna }} poster={SAYDAM} aria-hidden="true" playsinline muted autoplay></video>
    {#if d.flas}<div class="flas" out:fade={{ duration: prefersReducedMotion.current ? 0 : 180 }}></div>{/if}

    <div class="ust">
      <span class="plaka mono">
        <span>{#if d.serbest}{t("SERBEST DERS")}{:else}{t("ADIM")} <b>{iki(d.ilerleme.adim + 1)}</b>/{iki(n)}{/if}</span>
      </span>
      <span class="bosluk"></span>
      {#if d.basladi}<span class={["plaka mono", { az: d.kalan < 60 }]}>{saat(d.kalan)}</span>{/if}
      <button class="plaka ikon" onclick={() => d.kameraCevir()} aria-label={t("Kamerayı çevir")}><Simge ad="cevir" boyut={20} /></button>
      <button class="plaka ikon" onclick={() => d.bitir(null, "kullanici")} aria-label={t("Dersi bitir")}><Simge ad="kapat" boyut={20} /></button>
    </div>

    {#if d.uyari}
      <p class="uyari" transition:fade={{ duration: prefersReducedMotion.current ? 0 : 150 }}>{d.uyari}</p>
    {/if}

    {#if d.yakinSayim}
      <div class="sayim" transition:fade={{ duration: prefersReducedMotion.current ? 0 : 120 }}>
        <span class="mono">{d.yakinSayim}</span>
        <small>{t("İşini kameraya yaklaştır")}</small>
      </div>
    {/if}

    {#if d.altyazi && d.hal === "canli" && !d.yakinSayim}
      <p class="altyazi" bind:this={altyazi} transition:fade={{ duration: prefersReducedMotion.current ? 0 : 120 }}><span class="mono">{t("HOCA")}</span>{d.altyazi}</p>
    {/if}
  </div>

  <section class={["yaprak", { hazir: !d.basladi }]} bind:this={yaprak}>
    {#if !d.basladi}
      <div class="hoca">
        <span class="etiket">{t("Hazırlık")}</span>
        <span class="etiket kirp">{p.baslik}</span>
      </div>
      <h2 class="h2">{t("Masanı hazırla")}</h2>
      <ul class="kontrol-listesi">
        {#if d.kisaYol && p.malzemeler?.length}
          <li>
            <span class="isaret"><Simge ad="liste" boyut={20} /></span>
            <span class="yazi">
              <b>{t("Elinde olsun")}</b>
              {#each p.malzemeler.slice(0, 3) as m}<small class="malzeme">{m}</small>{/each}
            </span>
          </li>
        {/if}
        <li class={{ tamam: isikIyi }}>
          <span class="isaret"><Simge ad={isikIyi ? "tamam" : "isik"} boyut={20} /></span>
          <span class="yazi">
            <b>{d.isik == null ? t("Işığa bakılıyor") : isikIyi ? t("Işık iyi") : t("Biraz karanlık")}</b>
            <small>{isikIyi ? t("İşin net görünüyor.") : t("Lambayı önden, işine doğru çevir.")}</small>
          </span>
        </li>
        <li class={{ tamam: d.sesDuyuldu }}>
          <span class="isaret"><Simge ad={d.sesDuyuldu ? "tamam" : "ses"} boyut={20} /></span>
          <span class="yazi">
            <b>{d.sesDuyuldu ? t("Sesin geliyor") : t("Bir şey söyle")}</b>
            <small>{d.sesDuyuldu ? t("Hoca seni duyacak.") : t("Mikrofonu deneyelim.")}</small>
          </span>
          <span class="duzey" aria-hidden="true"><i style:transform="scaleX({d.sesDuzeyi})"></i></span>
        </li>
        <li>
          <span class="isaret"><Simge ad="kamera" boyut={20} /></span>
          <span class="yazi">
            <b>{t("Ellerin görünsün")}</b>
            <small>{t("Telefonu bir bardağa yasla, işini ortala.")}</small>
          </span>
        </li>
      </ul>
      <div class="eylem">
        <button class="dugme" onclick={() => void d.hocayiCagir()} disabled={d.hal !== "hazirlik"}>
          {d.hal === "baglaniyor" ? t("Hoca bağlanıyor…") : t("Hocayı çağır")}<Simge ad="ileri" boyut={24} />
        </button>
        {#if d.kisaYol}
          <button class="dugme ince" onclick={() => d.bitir(null, "kullanici")}>{t("Başka bir proje seç")}</button>
        {/if}
        <p class="kucuk">{t("Süren hoca bağlanınca işlemeye başlar. Kalan: {n} dk", { n: kalanDk })}</p>
      </div>
    {:else if d.hal === "bekliyor"}
      <div class="hoca">
        <span class="durum"><Dalga hal="bekliyor" /><span>{t("Hoca bekliyor")}</span></span>
        <span class="etiket">{t("Süre işlemiyor")}</span>
      </div>
      <h2 class="h2">{t("Mola")}</h2>
      <p class="anlatim">
        {d.mola === "ses"
          ? t("Ses kesildi (arama gelmiş olabilir), hocayı beklemeye aldım. Konuşunca ya da Devam et'e dokununca geri gelir.")
          : t("Bir süredir sessizdin, hocayı beklemeye aldım. Konuşunca ya da Devam et'e dokununca geri gelir.")}
      </p>
      <div class="iki-dugme">
        <button class="dugme" onclick={() => d.devamEt()}>{t("Devam et")}<Simge ad="devam" boyut={22} /></button>
        <button class="dugme ikincil orta" onclick={() => d.bitir(null, "kullanici")}>{t("Dersi bitir")}</button>
      </div>
    {:else}
      <div class="hoca">
        <span class="durum"><Dalga hal={d.hal === "baglaniyor" ? "baglaniyor" : d.alt} /><span>{durumMetni}</span></span>
        {#if adim?.hedef && !d.serbest}<span class="etiket kirp">{t("Hedef {hedef}", { hedef: adim.hedef })}</span>{/if}
      </div>
      {#if acikTeknik && d.gosterim}
        <Gosterim teknik={acikTeknik} bind:kare={d.gosterim.kare} onkapat={() => d.gosterimKapat()} />
      {:else}
        <h2 class="h2">{d.serbest ? t("Serbest ders") : adim.baslik}</h2>
        {#if d.not}
          <div class="not" transition:fade={{ duration: prefersReducedMotion.current ? 0 : 140 }}>
            <span class="etiket">{t("Hocanın notu")}</span>
            <p>{d.not}</p>
          </div>
        {:else}
          <p class="anlatim kisa">
            {d.serbest ? t("Ne yaptığını hocaya anlat ve işini göster; hoca bakıp yol göstersin.") : adim.anlatim}
          </p>
        {/if}
        {#if teknik}
          <button class="goster" onclick={() => d.goster(teknik.id)}>
            <Simge ad="devam" boyut={18} />{t("Göster")}<span>{teknikYazi(teknik.ad)}</span>
          </button>
        {/if}
        {#if sema}
          <div class="sema-yer"><SemaSerit {sema} ilmek={d.sayac.ilmek} {hedef} sira={d.sayac.sira} /></div>
        {/if}
      {/if}
      <div class={["kontroller", { iki: d.serbest }]}>
        {#if d.alt === "konusuyor"}
          <button class="dolu" onclick={() => d.sesiKes()}><Simge ad="dur" />{t("Sözünü kes")}</button>
        {:else}
          <button class={{ dolu: d.mikrofonAcik }} aria-pressed={d.mikrofonAcik} onclick={() => d.mikrofonDegistir()}>
            <Simge ad={d.mikrofonAcik ? "mik" : "mik-kapali"} />{d.mikrofonAcik ? t("Dinliyor") : t("Mikrofon kapalı")}
          </button>
        {/if}
        <button onclick={() => d.yakindanBak()} disabled={d.hal !== "canli" || d.yakinSayim > 0}><Simge ad="yakin" />{t("Yakından bak")}</button>
        {#if !d.serbest}
          <button onclick={() => panelAc("adimlar")}><Simge ad="liste" />{t("Adımlar")}</button>
        {/if}
      </div>
    {/if}
  </section>
</div>

<style>
  .canli {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    min-width: 0;
    background: var(--kamera);
    color: var(--murekkep);
  }

  .canli::before {
    content: "";
    position: absolute;
    inset: 0 0 auto;
    height: var(--ust);
    background: var(--kagit);
    z-index: 2;
  }

  .kadraj {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    padding: calc(var(--ust) + 4px) calc(14px + var(--sag)) 26px calc(14px + var(--sol));
    overflow: hidden;
  }

  video {
    position: absolute;
    inset: 0;
    z-index: -2;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  video.ayna {
    transform: scaleX(-1);
  }

  .flas {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--altyazi-yazi);
  }

  .ust {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 4px;
    flex: none;
    min-width: 0;
    min-height: 56px;
  }

  .bosluk {
    flex: 1 1 0;
    min-width: 0;
  }

  .plaka {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    flex: none;
    min-height: 40px;
    padding: 6px 10px;
    border-radius: 7px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 550;
    line-height: 1.25;
    white-space: nowrap;
  }

  .plaka b {
    position: relative;
    color: var(--murekkep);
    font-weight: 800;
  }

  .plaka b::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -3px;
    height: 2px;
    background: var(--vurgu);
  }

  .plaka.az {
    color: var(--tehlike);
    font-weight: 750;
  }

  .plaka.ikon {
    position: relative;
    isolation: isolate;
    width: 56px;
    min-width: 56px;
    height: 56px;
    min-height: 56px;
    padding: 0;
    border-radius: 0;
    background: var(--saydam);
    transition: transform var(--hizli) var(--egri);
  }

  .plaka.ikon::before {
    content: "";
    position: absolute;
    inset: 6px;
    z-index: -1;
    border-radius: 8px;
    background: var(--beyaz);
  }

  .plaka.ikon :global(svg) {
    width: 22px;
    height: 22px;
  }

  .plaka.ikon:active {
    transform: scale(0.93);
  }

  .uyari {
    position: relative;
    z-index: 1;
    flex: none;
    margin-top: 5px;
    padding: 10px 13px;
    border-left: 3px solid var(--uyari);
    border-radius: 4px;
    background: var(--uyari-zemin);
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 530;
    line-height: 1.35;
  }

  .sayim {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 0;
    gap: 12px;
    pointer-events: none;
  }

  .sayim .mono {
    display: grid;
    place-items: center;
    width: clamp(88px, 14dvh, 116px);
    height: clamp(88px, 14dvh, 116px);
    flex: none;
    border: 5px solid var(--beyaz);
    border-radius: 50%;
    box-shadow: inset 0 0 0 2px var(--vurgu);
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: clamp(48px, 7.5dvh, 64px);
    font-weight: 670;
    line-height: 1;
    letter-spacing: -0.06em;
  }

  .sayim small {
    max-width: 100%;
    padding: 8px 13px;
    border-radius: 6px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 17px;
    font-weight: 620;
    line-height: 1.3;
    text-align: center;
  }

  .altyazi {
    position: relative;
    z-index: 1;
    flex: 0 1 auto;
    min-height: 0;
    max-height: 58%;
    margin-top: auto;
    padding: 12px 15px 13px;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 9px;
    background: var(--altyazi);
    color: var(--altyazi-yazi);
    font-size: clamp(18px, 4.8vw, 20px);
    font-weight: 490;
    font-stretch: 97%;
    line-height: 1.36;
    letter-spacing: -0.006em;
    overflow-wrap: anywhere;
  }

  .altyazi .mono {
    display: inline-block;
    margin-right: 9px;
    color: var(--altyazi-etiket);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: 0.04em;
    vertical-align: 2px;
  }

  .yaprak {
    position: relative;
    z-index: 3;
    flex: 0 0 auto;
    min-width: 0;
    max-height: calc(100dvh - var(--ust) - 196px);
    margin-top: -14px;
    padding: 16px calc(var(--kenar) + var(--sag)) 0 calc(var(--kenar) + var(--sol));
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: var(--sayfa-kose) var(--sayfa-kose) 0 0;
    background: var(--beyaz);
    color: var(--murekkep);
    scroll-padding-bottom: calc(86px + var(--alt));
  }

  .hoca {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 22px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 540;
    line-height: 1.3;
  }

  .hoca .etiket {
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.015em;
  }

  .durum {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    color: var(--murekkep);
    white-space: nowrap;
  }

  .durum :global(svg) {
    width: 44px;
  }

  .kirp {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: right;
    white-space: nowrap;
  }

  .durum + .kirp {
    flex: 0 1 auto;
    color: var(--murekkep);
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .h2 {
    margin-top: 9px;
    font-size: clamp(29px, 8.5vw, 36px);
    font-weight: 780;
    font-stretch: 75%;
    line-height: 1.075;
    letter-spacing: -0.018em;
    text-wrap: initial;
  }

  .anlatim {
    margin-top: 8px;
    font-size: clamp(19px, 5vw, 21px);
    font-weight: 470;
    font-stretch: 98%;
    line-height: 1.37;
    letter-spacing: -0.006em;
  }

  .anlatim.kisa {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .not {
    margin-top: 12px;
    padding: 3px 0 3px 13px;
    border-left: 3px solid var(--vurgu);
  }

  .not .etiket {
    display: block;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.035em;
  }

  .not p {
    margin-top: 4px;
    color: var(--murekkep);
    font-size: clamp(19px, 5vw, 21px);
    font-weight: 510;
    line-height: 1.35;
    white-space: pre-line;
  }

  .sema-yer {
    margin-top: 13px;
  }

  .goster {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    min-height: 44px;
    margin-top: 11px;
    padding: 0 14px 0 11px;
    border: 1.5px solid var(--murekkep);
    border-radius: 8px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 680;
    line-height: 1.2;
    transition: transform var(--hizli) var(--egri);
  }

  .goster span {
    overflow: hidden;
    color: var(--ikincil);
    font-weight: 540;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .goster :global(svg) {
    width: 18px;
    height: 18px;
    flex: none;
  }

  .goster:active {
    transform: scale(0.97);
  }

  .kontroller {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: grid;
    grid-template-columns:
      minmax(0, 1.04fr)
      minmax(0, 1.13fr)
      minmax(0, 0.83fr);
    align-items: stretch;
    gap: 0;
    margin-top: 12px;
    padding: 0 0 calc(12px + var(--alt));
    border-top: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .kontroller.iki {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .kontroller button {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 56px;
    min-height: 68px;
    padding: 9px 3px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-stretch: 94%;
    font-weight: 610;
    line-height: 1.2;
    letter-spacing: -0.006em;
    text-align: center;
    transition: transform var(--hizli) var(--egri);
  }

  .kontroller button + button::before {
    content: "";
    position: absolute;
    top: 13px;
    bottom: 13px;
    left: 0;
    width: 1px;
    background: var(--cizgi);
  }

  .kontroller button :global(svg) {
    width: 23px;
    height: 23px;
    flex: none;
  }

  .kontroller button.dolu {
    color: var(--murekkep);
    font-weight: 670;
    box-shadow: inset 0 3px 0 0 var(--vurgu);
  }

  .kontroller button.dolu:not([aria-pressed]) {
    align-self: center;
    min-height: 60px;
    margin-top: 8px;
    padding: 7px 3px;
    border-radius: 8px;
    background: var(--murekkep);
    color: var(--beyaz);
    box-shadow: none;
  }

  .kontroller button.dolu:not([aria-pressed]) + button::before {
    background: var(--saydam);
  }

  .kontroller button[aria-pressed="false"] {
    color: var(--murekkep);
    font-weight: 550;
  }

  .kontroller button:active:not(:disabled) {
    transform: scale(0.96);
  }

  .kontroller button:disabled {
    background: var(--alan);
    color: var(--ikincil);
    opacity: 1;
  }

  .kontrol-listesi {
    list-style: none;
    margin: 15px 0 16px;
    border-top: 1px solid var(--murekkep);
  }

  .kontrol-listesi li {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    gap: 11px;
    align-items: center;
    padding: 11px 0;
  }

  .kontrol-listesi li + li {
    border-top: 1px solid var(--cizgi);
  }

  .isaret {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--cizgi-guclu);
    border-radius: 6px;
    color: var(--ikincil);
  }

  .tamam .isaret {
    border-color: var(--murekkep);
    background: var(--murekkep);
    color: var(--beyaz);
  }

  .yazi {
    min-width: 0;
  }

  .yazi b {
    display: block;
    font-size: 17px;
    font-weight: 660;
    line-height: 1.3;
  }

  .yazi small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.36;
  }

  .yazi .malzeme {
    color: var(--murekkep);
  }

  /* Kısa ekranda ve büyük yazıda liste alttan kayar, düğmeler hep görünür. */
  .eylem {
    position: sticky;
    bottom: 0;
    margin-top: -10px;
    padding-top: 10px;
    background: var(--beyaz);
  }

  .duzey {
    width: 46px;
    height: 5px;
    overflow: hidden;
    border-radius: 1px;
    background: var(--cizgi);
  }

  .duzey i {
    display: block;
    height: 100%;
    background: var(--vurgu);
    transform-origin: left;
    transition: transform 90ms linear;
  }

  .kucuk {
    margin-top: 9px;
    padding-bottom: calc(14px + var(--alt));
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
  }

  .iki-dugme {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 18px;
    padding-bottom: calc(14px + var(--alt));
  }

  .iki-dugme .dugme {
    min-height: 58px;
  }

  @media (max-width: 359px) {
    .kadraj {
      padding-left: calc(10px + var(--sol));
      padding-right: calc(10px + var(--sag));
    }

    .ust {
      gap: 2px;
    }

    .plaka {
      padding: 6px 7px;
      font-size: 12.5px;
    }

    .hoca {
      gap: 6px;
      font-size: 13px;
    }

    .hoca .etiket {
      font-size: 11.5px;
    }

    .durum {
      gap: 6px;
    }

    .durum :global(svg) {
      width: 32px;
    }

    .kontroller button {
      font-size: 13px;
      font-stretch: 90%;
    }

    .kontroller {
      grid-template-columns:
        minmax(0, 1.07fr)
        minmax(0, 1.12fr)
        minmax(0, 0.81fr);
    }

    .kontroller.iki {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .duzey {
      width: 32px;
    }

    .kontrol-listesi li {
      gap: 8px;
    }

    .altyazi {
      padding: 10px 12px;
    }
  }

  @media (max-height: 700px) {
    .yaprak {
      padding-top: 12px;
    }

    .yaprak.hazir {
      max-height: calc(100dvh - var(--ust) - 150px);
    }

    .h2 {
      margin-top: 7px;
      font-size: 28px;
    }

    .anlatim,
    .not p {
      font-size: 18px;
      line-height: 1.32;
    }

    .not {
      margin-top: 9px;
    }

    .sema-yer {
      margin-top: 10px;
    }

    .kontroller {
      margin-top: 9px;
      padding-bottom: calc(8px + var(--alt));
    }

    .kontroller button {
      min-height: 62px;
    }

    .kontroller button.dolu:not([aria-pressed]) {
      min-height: 56px;
      margin-top: 6px;
    }

    .kontrol-listesi {
      margin-top: 11px;
      margin-bottom: 12px;
    }

    .kontrol-listesi li {
      padding: 9px 0;
    }

    .sayim {
      gap: 7px;
    }

    .sayim .mono {
      width: 78px;
      height: 78px;
      font-size: 44px;
    }

    .sayim small {
      padding: 6px 10px;
      font-size: 16px;
    }
  }

  /* Enine geniş pencere (açılmış iPhone Duo, tablet): kamera solda, hocanın sayfası sağda; altta ince şerit kalmaz. */
  @media (min-width: 720px) and (orientation: landscape) {
    .canli {
      --kenar: 20px;
      flex-direction: row;
    }

    .kadraj {
      flex: 1 1 0;
      min-width: 0;
      padding-right: 28px;
      padding-bottom: calc(14px + var(--alt));
    }

    .yaprak {
      display: flex;
      flex: 0 0 calc(390px + var(--sag));
      flex-direction: column;
      max-height: none;
      margin: 0 0 0 -14px;
      padding-top: calc(16px + var(--ust));
      border-radius: var(--sayfa-kose) 0 0 var(--sayfa-kose);
    }

    .yaprak > :global(*) {
      flex: none;
    }

    .kontroller,
    .iki-dugme,
    .eylem {
      margin-top: auto;
    }

    .goster {
      align-self: flex-start;
    }

    .h2 {
      font-size: 33px;
    }

    .anlatim,
    .not p {
      font-size: 21px;
      line-height: 1.38;
    }

    .anlatim.kisa {
      -webkit-line-clamp: 8;
      line-clamp: 8;
    }
  }
</style>
