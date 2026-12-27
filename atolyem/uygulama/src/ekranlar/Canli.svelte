<script lang="ts">
  import { t } from "../cekirdek/dil";
  import Hareket from "../tasarim/bilesenler/Hareket.svelte";
  import DersSayaci from "../tasarim/bilesenler/DersSayaci.svelte";
  import { atolyeUstasi } from "../icerik/ustalar";
  import { atolyesi } from "../icerik/tipler";
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SemaSerit from "../tasarim/bilesenler/SemaSerit.svelte";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import Gosterim from "../tasarim/bilesenler/Gosterim.svelte";
  import { anaSayfa, panelAc } from "../cekirdek/uygulama.svelte";
  import { semaCikar } from "../icerik/sema";
  import { adimTeknigi, teknikBul, teknikYazi } from "../icerik/teknikler";
  import type { Ders } from "../ders/motor.svelte";

  let { d }: { d: Ders } = $props();

  let video: HTMLVideoElement | undefined = $state();
  onMount(() => {
    if (video) void d.hazirla(video);
  });

  // Altyazı kutusuna sığmazsa (gösterim açıkken kutu kısalır) hocanın son sözleri görünür kalır.
  let altyazi: HTMLElement | undefined = $state();
  let altyaziYukseklik = $state(0);
  $effect(() => {
    void altyaziYukseklik;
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
  let oynatici = $state<Gosterim>();
  const usta = $derived(atolyeUstasi(atolyesi(p)));
  const bitti = $derived(d.tamamlanan);
  const sira = $derived(bitti?.adim ?? d.ilerleme.adim);
  const adim = $derived(p.adimlar[sira] ?? p.adimlar[0]);
  const hareket = $derived(d.hareketNotu || (d.serbest
    ? t("Ne yaptığını hocaya anlat ve işini göster; hoca bakıp yol göstersin.")
    : adim?.anlatim || adim?.baslik || p.baslik));
  const sema = $derived(d.serbest || !adim ? null : semaCikar(adim, p.id));

  const teknik = $derived(d.serbest ? null : adimTeknigi(p.id, d.ilerleme.adim));
  const adimTeknigiAdi = $derived.by(() => {
    const tk = bitti ? adimTeknigi(p.id, sira) : teknik;
    return tk ? teknikYazi(tk.ad) : null;
  });
  const acikTeknik = $derived(d.gosterim ? teknikBul(d.gosterim.teknik) : null);
  const gosteriliyor = $derived(d.basladi && d.hal !== "bekliyor" && !!acikTeknik);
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

{#snippet mikrofon()}
  {#if d.alt === "konusuyor"}
    <button class="ikon-dugme kes" onclick={() => d.sesiKes()} aria-label={t("Sözünü kes")}><Simge ad="dur" boyut={30} /></button>
  {:else}
    <button class="ikon-dugme" aria-label={d.mikrofonAcik ? t("Dinliyor") : t("Mikrofon kapalı")} aria-pressed={d.mikrofonAcik} onclick={() => d.mikrofonDegistir()}>
      <Simge ad={d.mikrofonAcik ? "mik" : "mik-kapali"} boyut={29} kalinlik={2.2} />
    </button>
  {/if}
{/snippet}

{#snippet durum()}
  <span class="durum" role="status"><i></i>{durumMetni}</span>
{/snippet}

<div class={["canli", { gosteriliyor, hazir: !d.basladi }]} bind:this={yaprak}>
  <!-- Aynı video öğesi gösterim sırasında küçük önizleme olur. -->
  <video bind:this={video} class={{ ayna: d.ayna }} poster={SAYDAM} aria-hidden="true" playsinline muted autoplay></video>
  {#if d.flas}<div class="flas" out:fade={{ duration: prefersReducedMotion.current ? 0 : 180 }}></div>{/if}
  <div class="ust">
    <button class="ikon-dugme kapat" onclick={() => d.bitir(null, "kullanici")} aria-label={t("Dersi bitir")}><Simge ad="kapat" boyut={34} /></button>
    {#if d.basladi}
      {#if d.serbest}
        <strong>{t("Serbest ders")}</strong>
      {:else}
        <button class="adimlar" onclick={() => panelAc("adimlar")} aria-label={[p.baslik, t("Adım {adim} / {n}", { adim: sira + 1, n }), t("Adımlar")].join(", ")} title={adim?.baslik}>
          {#if !gosteriliyor}<span>{p.baslik}</span>{/if}
          <strong>{t("Adım {adim} / {n}", { adim: sira + 1, n })}<Simge ad="liste" boyut={17} /></strong>
        </button>
      {/if}
      {#if gosteriliyor}<div class="dalga"><Dalga hal={d.alt} /></div>{/if}
      <span class={["sure", { az: d.kalan < 60 }]}>
        <Simge ad="saat" boyut={24} />
        {d.kalan < 60 ? t("{n} sn", { n: Math.ceil(d.kalan) }) : t("{n} dk", { n: kalanDk })}
      </span>
    {/if}
    <button class="ikon-dugme cevir" onclick={() => d.kameraCevir()} aria-label={t("Kamerayı çevir")}><Simge ad="cevir" boyut={24} /></button>
  </div>
  <div class="iletiler">
    {#if d.basladi && !d.serbest && adim}
      <p class="adim-bilgisi">
        {adim.baslik}{#if !gosteriliyor && adimTeknigiAdi && adimTeknigiAdi !== adim.baslik}{" · "}{adimTeknigiAdi}{/if}
      </p>
    {/if}
    {#if d.uyari}<p class="uyari" role="alert">{d.uyari}</p>{/if}
    {#if d.yakinSayim}
      <div class="sayim">
        <b>{d.yakinSayim}</b>
        <small>{t("İşini kameraya yaklaştır")}</small>
      </div>
    {:else if d.altyazi && d.hal === "canli"}
      <div class="altyazi">
        <p bind:this={altyazi} bind:clientHeight={altyaziYukseklik}><b>{t("HOCA")}</b> {d.altyazi}</p>
      </div>
    {/if}
    {#if !d.basladi}
      <div class="odak" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    {/if}
  </div>
  {#if !d.basladi}
    <section class="yaprak">
      <div class="liste">
        <div class="hoca">
          <span class="etiket">{t("Hazırlık")}</span>
          <span class="etiket proje-adi">{p.baslik}</span>
        </div>
        <h2 class="h2">{t("Masanı hazırla")}</h2>
        <ul class="kontrol-listesi">
          {#if d.kisaYol && p.malzemeler?.length}
            <li>
              <span class="isaret"><Simge ad="liste" boyut={25} /></span>
              <span class="yazi">
                <b>{t("Elinde olsun")}</b>
                {#each p.malzemeler.slice(0, 3) as m}<small class="malzeme">{m}</small>{/each}
              </span>
            </li>
          {/if}
          <li class={{ tamam: isikIyi }}>
            <span class="isaret"><Simge ad={isikIyi ? "tamam" : "isik"} boyut={25} /></span>
            <span class="yazi">
              <b>{d.isik == null ? t("Işığa bakılıyor") : isikIyi ? t("Işık iyi") : t("Biraz karanlık")}</b>
              <small>{isikIyi ? t("İşin net görünüyor.") : t("Lambayı önden, işine doğru çevir.")}</small>
            </span>
          </li>
          <li class={{ tamam: d.sesDuyuldu }}>
            <span class="isaret"><Simge ad={d.sesDuyuldu ? "tamam" : "ses"} boyut={25} /></span>
            <span class="yazi">
              <b>{d.sesDuyuldu ? t("Sesin geliyor") : t("Bir şey söyle")}</b>
              <small>{d.sesDuyuldu ? t("Hoca seni duyacak.") : t("Mikrofonu deneyelim.")}</small>
            </span>
            <span class="duzey" aria-hidden="true"><i style:transform="scaleX({d.sesDuzeyi})"></i></span>
          </li>
          <li>
            <span class="isaret"><svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
              <path d="M3 10V6Q3 3 6 3H10M22 3H26Q29 3 29 6V10M29 22V26Q29 29 26 29H22M10 29H6Q3 29 3 26V22"/>
              <path d="M13 16V9a1.6 1.6 0 0 1 3 0v5-6a1.6 1.6 0 0 1 3 0v6-4a1.6 1.6 0 0 1 3 0v8q0 7-5 6t-9-9q0-3 5 1Z"/>
            </svg></span>
            <span class="yazi">
              <b>{t("Ellerin görünsün")}</b>
              <small>{t("Telefonu bir bardağa yasla, işini ortala.")}</small>
            </span>
          </li>
        </ul>
      </div>
      <div class="eylem">
        <button class="dugme" onclick={() => void d.hocayiCagir()} disabled={d.hal !== "hazirlik"}>
          {d.hal === "baglaniyor" ? t("Hoca bağlanıyor…") : t("Hocayı çağır")}
        </button>
        {#if d.kisaYol}
          <button class="dugme ince" onclick={() => { d.bitir(null, "kullanici"); anaSayfa(); }}>{t("Başka bir proje seç")}</button>
        {/if}
        <p class="kucuk">{t("Süren hoca bağlanınca işlemeye başlar. Kalan: {n} dk", { n: kalanDk })}</p>
      </div>
    </section>
  {:else if d.hal === "bekliyor"}
    <section class="yaprak mola">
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
        <button class="dugme ikincil" onclick={() => d.bitir(null, "kullanici")}>{t("Dersi bitir")}</button>
      </div>
    </section>
  {:else if acikTeknik && d.gosterim}
    <Gosterim bind:this={oynatici} teknik={acikTeknik} bind:kare={d.gosterim.kare} />
    <div class="sende">
      <h3>{t("Şimdi sen de yap")}</h3>
      {@render durum()}
      <div class="araclar">
        {@render mikrofon()}
        <button class="ikon-dugme" onclick={() => d.yakindanBak()} disabled={d.hal !== "canli" || d.yakinSayim > 0} aria-label={t("Yakından bak")}><Simge ad="yakin" /></button>
      </div>
    </div>
    <div class="kontroller">
      <button class="dugme ikincil" onclick={() => oynatici?.bastan()}>{t("Baştan göster")}</button>
      <button class="dugme" aria-label={t("Tamam, anladım") + " · " + t("Gösterimi kapat")} onclick={() => d.gosterimKapat()}>{t("Tamam, anladım")}</button>
    </div>
  {:else}
    <section class="ders">
      <div class="soz">
        <div class="usta">
          {#if usta.resim}
            <img src={usta.resim} alt="" />
          {:else}
            <span class="yuz" aria-hidden="true"><Simge ad="kisi" boyut={30} /></span>
          {/if}
          <span class={{ konusuyor: d.alt === "konusuyor" }} aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          <b>{usta.ad}</b>
        </div>
        <div class="hareket">
          {#if bitti}
            <Hareket metin={t("Adım {n} tamam", { n: bitti.adim + 1 })} boyut={45} satir={1} />
            <DersSayaci hedef={adim?.hedef} ilmek={bitti.ilmek} sira={bitti.sira} bitti />
            {#if d.hareketNotu}<p class="hoca-notu">{d.hareketNotu}</p>{/if}
          {:else}
            <Hareket metin={hareket} />
          {/if}
        </div>
      </div>
      <div class="izleme">
        {@render durum()}
        {#if bitti}
          {#if bitti.adim !== d.ilerleme.adim}
            <span class="sonraki">{t("Sıradaki: {adim}", { adim: t("Adım {adim} / {n}", { adim: d.ilerleme.adim + 1, n }) })}</span>
          {/if}
        {:else}
          <DersSayaci hedef={d.serbest ? undefined : adim?.hedef} ilmek={d.sayac.ilmek} sira={d.sayac.sira} />
        {/if}
      </div>
      {#if !bitti && sema && sema.birim[0] !== "zincir"}
        <SemaSerit {sema} ilmek={d.sayac.ilmek} />
      {/if}
      <div class="kontroller">
        {@render mikrofon()}
        {#if teknik}
          <button class="dugme goster" title={teknikYazi(teknik.ad)} onclick={() => d.goster(teknik.id)}>
            <Simge ad="devam" boyut={23} />{t("Göster")}
          </button>
        {/if}
        <button class="dugme ikincil" onclick={() => d.yakindanBak()} disabled={d.hal !== "canli" || d.yakinSayim > 0}>{t("Yakından bak")}</button>
      </div>
    </section>
  {/if}
</div>

<style>
  .canli {
    --pay: max(14px, (100vw - var(--sol) - var(--sag) - 590px) / 2);
    --ayak: calc(6px + max(10px, var(--alt)));
    position: fixed;
    inset: 0;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    padding: max(8px, var(--ust)) var(--sag) 0 var(--sol);
    background: var(--kamera);
    overflow-y: auto;
    overflow-wrap: anywhere;
    overscroll-behavior: contain;
  }

  .canli > * { min-width: 0; flex: none; }
  video, .flas, .canli:not(.gosteriliyor)::before {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -3;
    object-fit: cover;
  }

  video.ayna { transform: scaleX(-1); }
  .flas { background: var(--altyazi-yazi); z-index: -2; }
  .canli:not(.gosteriliyor)::before {
    content: "";
    background: var(--ders-ust);
    height: calc(var(--ust) + 204px);
    z-index: -1;
  }

  .ust {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-inline: calc(var(--pay) - 3px);
    font-size: 20px;
    color: var(--altyazi-yazi);
    line-height: 1.35;
    letter-spacing: -.5px;
  }

  .ust .ikon-dugme {
    background: var(--ders-cam);
    box-shadow: inset 0 0 0 1px var(--ders-cam-kenar);
  }

  .kapat { width: 64px; height: 64px; }
  .cevir { width: 44px; height: 44px; }
  .hazir .cevir { margin-left: auto; }
  .adimlar { text-align: left; min-width: 44px; }
  .adimlar span {
    display: block;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -.25px;
    max-height: 2.7em;
    overflow-y: auto;
  }
  .adimlar strong { display: flex; align-items: center; gap: 5px; }
  .sure {
    margin-left: auto;
    display: flex;
    gap: 5px;
    align-items: center;
    white-space: nowrap;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .sure.az { color: var(--ders-sure); }

  .adim-bilgisi, .hoca-notu {
    margin-top: 4px;
    font-size: 14px;
    line-height: 1.4;
    color: var(--ders-soluk);
  }
  .adim-bilgisi {
    align-self: center;
    text-align: center;
    color: var(--altyazi-yazi);
    background: var(--ders-cam);
    padding: 4px 12px;
    border-radius: 14px;
  }
  .gosteriliyor .adim-bilgisi {
    color: var(--ikincil);
    background: none;
  }
  .hoca-notu { max-height: 4.2em; overflow-y: auto; }

  .canli .iletiler {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    gap: 6px;
    padding: 0 var(--pay);
  }

  .uyari, .altyazi, .sayim small {
    border-radius: 18px;
    padding: 9px 14px;
    line-height: 1.35;
    font-size: 16px;
    background: var(--altyazi);
    color: var(--altyazi-yazi);
  }

  .uyari { color: var(--uyari); background: var(--uyari-zemin); }
  .altyazi {
    line-height: 1.25;
    padding-block: .625em;
    margin-top: auto;
    font-size: 18px;
  }
  .altyazi p { overflow-y: auto; max-height: 7.5em; }
  .altyazi b { color: var(--altyazi-etiket); font-size: 13px; line-height: 1; }
  .sayim {
    margin: auto;
    display: grid;
    justify-items: center;
    gap: 6px;
    text-align: center;
  }
  .sayim b {
    background: var(--marka);
    color: var(--marka-yazi);
    border-radius: 50%;
    width: 86px;
    font: 600 56px/86px var(--baslik);
  }

  .odak {
    flex: 1 0 80px;
    display: grid;
    grid-template-columns: 1fr auto;
    align-content: space-between;
    margin: clamp(12px, 7.5dvh, 64px) 5% 26px;
    color: var(--ders-cerceve);
    filter: drop-shadow(0 1px 3px var(--ders-kose-golge));
  }
  .odak i {
    height: 34px;
    width: 34px;
    border: 2.5px solid;
    border-width: 2.5px 0 0 2.5px;
    border-radius: 16px 0 0 0;
  }
  .odak i:nth-child(2) { rotate: 90deg; }
  .odak i:nth-child(3) { rotate: -90deg; }
  .odak i:last-child { rotate: 180deg; }

  .yaprak {
    position: relative;
    border-radius: 32px 32px 0 0;
    background: var(--hazirlik);
    box-shadow: var(--hazirlik-kenar);
    padding: 24px calc(var(--pay) + 4px) var(--ayak);
    max-height: calc(100dvh - var(--ust) - 186px);
    overflow-y: auto;
  }
  .yaprak::before {
    content: "";
    position: absolute;
    inset: 11px 0 auto;
    margin: auto;
    width: 44px;
    height: 4px;
    border-radius: 4px;
    background: var(--hazirlik-kulp);
  }
  .hazir .yaprak { display: flex; flex-direction: column; }
  .hazir .yaprak .liste { min-height: 0; overflow-y: auto; }
  .hoca, .durum {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .hoca { padding-inline: 5px; }
  .hoca .etiket { color: var(--marka); font: 800 15px/22px var(--govde); }
  .hoca .proje-adi { font-weight: 600; color: var(--ders-soluk); }
  .proje-adi::before {
    content: "";
    display: inline-block;
    width: 4px;
    height: 4px;
    margin: 0 10px 3px 0;
    border-radius: 50%;
    background: var(--soluk);
  }
  .h2 { padding-left: 4px; font-size: 37px; line-height: 45px; }
  .kontrol-listesi {
    display: grid;
    gap: 7px;
    margin: 5px 0 8px 5px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 46px;
  }
  .isaret {
    flex: none;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    color: var(--marka);
  }
  .tamam .isaret {
    background: var(--hazirlik-isaret);
    box-shadow: inset 0 0 0 1px var(--secili-cizgi);
  }
  .yazi { min-width: 0; }
  .yazi b { display: block; font-size: 17px; line-height: 23px; }
  .yazi small {
    display: block;
    color: var(--ders-soluk);
    font-size: 14px;
    line-height: 20px;
    letter-spacing: -.2px;
  }
  .duzey {
    width: 32px;
    height: 4px;
    border-radius: 4px;
    margin-left: auto;
    background: var(--cizgi);
  }
  .duzey i {
    display: block;
    height: 100%;
    background: var(--marka);
    transform-origin: left;
  }
  .kucuk {
    margin: 10px 0 0;
    color: var(--ders-soluk);
    font-size: 13px;
    line-height: 20px;
    letter-spacing: -.2px;
    text-align: center;
  }
  .eylem { flex: none; }
  .eylem .dugme:first-child, .iki-dugme .dugme { min-height: 64px; font-size: 20px; }
  .mola .hoca { flex-wrap: wrap; justify-content: space-between; }
  .anlatim { margin: 8px 4px 18px; }
  .iki-dugme { display: grid; gap: 10px; }

  .ders {
    padding: 45px var(--pay) var(--ayak);
    position: relative;
    isolation: isolate;
  }
  .ders::before {
    content: "";
    position: absolute;
    inset: -32px 0 0;
    background: var(--ders-alt);
    z-index: -1;
  }
  .soz {
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 11px;
    align-items: center;
    min-height: 106px;
  }
  .usta {
    position: relative;
    text-align: center;
    color: var(--marka);
    font-size: 17px;
  }
  .soz::before {
    content: "";
    position: absolute;
    inset: -20px auto auto -12px;
    width: 120px;
    height: 134px;
    background: var(--ders-isik);
    z-index: -1;
  }
  .usta img, .usta .yuz {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 50%;
    object-fit: cover;
    box-shadow: 0 0 0 1.5px var(--ders-yuz), var(--golge);
    margin-bottom: 7px;
  }
  .usta .yuz { position: static; display: grid; place-items: center; background: var(--marka-zemin); color: var(--marka); filter: none; }
  .usta span:not(.yuz) {
    position: absolute;
    inset: 51px 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    filter: drop-shadow(0 1px 3px var(--ders-kose-golge));
  }
  .usta i { width: 3px; height: 14px; border-radius: 3px; background: var(--altyazi-etiket); }
  .usta i:first-child, .usta i:last-child { height: 5px; }
  .usta i:nth-child(3) { height: 9px; }
  .konusuyor i { animation: konus .65s ease-in-out infinite alternate; }
  .konusuyor i:nth-child(even) { animation-delay: -.4s; }
  @keyframes konus { from { transform: scaleY(.55); } to { transform: scaleY(1.25); } }
  .izleme {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 6px 0 9px;
    min-height: 46px;
    margin-top: 4px;
  }
  .izleme > :global(.sayac) { max-width: 55%; }
  .durum {
    min-width: 0;
    gap: 12px;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.35;
    letter-spacing: -.45px;
  }
  .durum i {
    flex: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--marka);
    box-shadow: 0 0 0 5px var(--ders-nokta);
  }
  .sonraki { color: var(--ders-soluk); text-align: right; }
  .kontroller {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 16px;
  }
  .kontroller button {
    min-height: 64px;
    box-shadow: inset 0 0 0 1px var(--ders-kenar);
  }
  .kontroller .ikon-dugme { width: 64px; }
  .kes, button[aria-pressed="false"] { color: var(--tehlike); }
  .kontroller .dugme {
    flex: 1.3 1 0;
    width: auto;
    padding: 6px;
    gap: 4px;
    line-height: 1.15;
    font-size: 20px;
    letter-spacing: -.65px;
    overflow-wrap: normal;
  }
  .kontroller .dugme:not(.ikincil) { box-shadow: var(--golge); }
  .kontroller .goster { flex-grow: 1; }
  .goster :global(svg) { fill: currentColor; }

  /* Gösterimde video aynı akışta kalır ve alt satırın ilk sütununa yerleşir. */
  .gosteriliyor {
    display: grid;
    grid-template-columns: minmax(0, 45fr) minmax(0, 55fr);
    grid-template-rows: auto auto minmax(min-content, 1fr) auto auto;
    column-gap: 18px;
    padding-inline: calc(var(--sol) + var(--pay)) calc(var(--sag) + var(--pay));
    padding-bottom: var(--ayak);
    background: var(--kagit);
    box-shadow: inset 0 0 0 2px var(--ders-yuz);
  }
  .gosteriliyor > :global(*) { grid-column: 1 / -1; }
  .gosteriliyor .ust { padding: 0; color: var(--murekkep); }
  .gosteriliyor .ust .ikon-dugme { background: var(--beyaz); box-shadow: inset 0 0 0 1px var(--cizgi-guclu); }
  .gosteriliyor .sure.az { color: var(--tehlike); }
  .gosteriliyor .adimlar { flex-shrink: 0; max-width: 40%; }
  .dalga { min-width: 0; flex: 1 1 0; }
  .dalga :global(svg) { width: 100%; color: var(--marka); max-width: 64px; }
  .gosteriliyor .iletiler { padding-inline: 0; }
  .gosteriliyor .altyazi { font-size: 15px; line-height: 1.2; padding-block: .6em; }
  .gosteriliyor .altyazi p { max-height: 3.6em; }
  .gosteriliyor video, .gosteriliyor .flas {
    grid-area: 4 / 1;
    position: relative;
    z-index: auto;
    height: 100%;
    min-height: 126px;
    max-height: 22dvh;
    align-self: center;
    border-radius: 27px;
    border: 2px solid var(--goster-kamera);
  }
  .gosteriliyor .sende {
    grid-area: 4 / 2;
    display: grid;
    align-content: center;
    gap: 10px;
    min-height: clamp(126px, 20.6dvh, 192px);
  }
  .sende h3 { font-size: clamp(26px, 9vw, 35px); }
  .sende .durum { margin-left: 5px; font-size: 17px; }
  .araclar { display: flex; gap: 10px; }
  .gosteriliyor .dugme.ikincil { flex-grow: 1.1; }

  @media (max-width: 379px) {
    .canli { --pay: 10px; }
    .ust { gap: 5px; font-size: 17px; }
    .sure { gap: 2px; }
    .dalga { display: none; }
    .kontroller { gap: 5px; }
    .kontroller .dugme { font-size: clamp(16px, 5.1vw, 19px); padding-inline: 3px; }
    .goster :global(svg) { width: 17px; }
    .durum, .sende .durum, .sonraki { font-size: 15px; }
    .izleme { padding-right: 0; }
    .gosteriliyor { column-gap: 12px; }
    .odak { margin-block: 12px; }
  }
  @media (max-height: 700px) {
    .kontroller { margin-top: 8px; }
    .yaprak { max-height: calc(100dvh - var(--ust) - 166px); }
    .kontrol-listesi { gap: 2px; margin-block: 3px 6px; }
    .h2 { font-size: 32px; line-height: 38px; }
    .gosteriliyor .sende { gap: 5px; }
    .sende h3 { font-size: 24px; }
    .odak { margin-block: 10px; }
    .sayim b { width: 60px; font-size: 40px; line-height: 60px; }
    .altyazi { font-size: 16px; }
    .altyazi p { max-height: 6.25em; }
    .gosteriliyor .altyazi p { max-height: 2.4em; }
    .kucuk { font-size: 12px; margin-top: 6px; text-wrap: balance; }
    .yaprak { padding-top: 18px; }
    .yaprak::before { top: 8px; }
  }

  @media (max-height: 600px) {
    .gosteriliyor .kapat { width: 46px; height: 46px; }
    .gosteriliyor .adim-bilgisi { margin: 0; padding-block: 0; }
    .gosteriliyor .kontroller button { min-height: 50px; }
    .gosteriliyor .altyazi { padding-block: 5px; }
  }

  @media (min-width: 720px) and (orientation: landscape) {
    .canli {
      --pay: clamp(10px, 1.8vw, 24px);
      --yan: min(48vw, 500px);
      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--yan);
      grid-template-rows: auto minmax(0, 1fr);
      background: var(--kagit);
    }
    .canli:not(.gosteriliyor) video,
    .canli:not(.gosteriliyor) .flas,
    .canli:not(.gosteriliyor)::before {
      width: calc(100% - var(--yan) - var(--sag));
    }
    .canli:not(.gosteriliyor) .iletiler {
      grid-area: 2 / 1;
      overflow-y: auto;
      padding-bottom: var(--ayak);
    }
    .ders, .yaprak {
      grid-area: 1 / 2 / -1;
      align-self: center;
      max-height: 100%;
      overflow-y: auto;
      padding-top: 16px;
    }
    .ders::before, .yaprak::before { display: none; }
    .yaprak { border-radius: 28px; }
    .hazir .yaprak .liste { margin-bottom: 10px; }
    .kontroller .dugme { font-size: clamp(17px, 2vw, 20px); }
    .gosteriliyor {
      grid-template-columns: minmax(0, 1fr) minmax(0, 44%);
      grid-template-rows: auto auto minmax(100px, 1fr) max-content max-content;
    }
    .gosteriliyor .iletiler { grid-area: 2 / 1; }
    .gosteriliyor > :global(.gosterim) { grid-area: 3 / 1 / -1; }
    .gosteriliyor video, .gosteriliyor .flas {
      grid-area: 2 / 2 / 4;
      contain: size;
      min-height: 100px;
      max-height: none;
    }
    .gosteriliyor .sende {
      grid-area: 4 / 2;
      min-height: auto;
      grid-template-columns: minmax(0, 1fr) auto;
      margin-top: 10px;
    }
    .sende h3 { font-size: clamp(20px, 2.6vw, 30px); }
    .araclar { grid-area: 1 / 2 / 3; align-self: center; }
    .gosteriliyor .kontroller { grid-area: 5 / 2; }
  }
</style>
