<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { t } from "../dil/dil";
  import type { Ders } from "../ders/motor.svelte";
  import MalzemeListesi from "../tasarim/bilesenler/MalzemeListesi.svelte";
  import { ders, kayit, panelAc, tarifBul } from "../cekirdek/uygulama.svelte";
  import { saat } from "../cekirdek/yardimci";
  import { adimBildir } from "../cekirdek/acilis";
  import { sefBul } from "../icerik/sefler";
  import { acilEtiketi } from "../icerik/acil";
  import { sigdir } from "../tasarim/sigdir";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import AdimFotosu from "../tasarim/bilesenler/AdimFotosu.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Zamanlayicilar from "../tasarim/bilesenler/Zamanlayicilar.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";

  let { d }: { d: Ders } = $props();

  // Oturum sırasında yapılan şef değişikliği bir sonraki pişirmede geçerli olur.
  const sef = sefBul(kayit.ayar.sef);

  let video: HTMLVideoElement;
  // Android WebView kapağı olmayan videoda, kamera açılana dek ekranı kaplayan bir oynat simgesi çizer.
  const SAYDAM = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  let dersIcerik = $state<HTMLDivElement>();

  let adim = $derived(
    d.tarif.adimlar[d.ilerleme.adim] ?? d.tarif.adimlar[0]
  );
  const yemek = $derived(adim?.sofra ? tarifBul(adim.sofra.tarif) : d.tarif);
  let sira = $derived(d.ilerleme.adim + 1);
  let toplam = $derived(d.tarif.adimlar.length);
  let ilerlemeYuzdesi = $derived(
    toplam > 0
      ? Math.min(100, (d.ilerleme.tamam.length / toplam) * 100)
      : 0
  );

  let isikIyi = $derived(d.isik !== null && d.isik >= 50);
  let ses = $derived(Math.min(1, Math.max(0, d.sesDuzeyi)));
  let baglaniyor = $derived(d.hal === "baglaniyor");
  let konusuyor = $derived(d.alt === "konusuyor");
  let gecis = $derived(prefersReducedMotion.current ? 0 : 160);
  let kalanDakika = $derived(Math.ceil(Math.max(0, d.kalan) / 60));
  let kalanSure = $derived(saat(Math.max(0, d.kalan)));

  let durumYazisi = $derived.by(() => {
    if (baglaniyor) return t("Bağlantı tazeleniyor");
    if (konusuyor) return t("{0} konuşuyor", sef.ad);
    if (d.alt === "bakiyor") return t("{0} bakıyor", sef.ad);
    if (!d.mikrofonAcik) return t("Mikrofonun kapalı");
    return t("{0} dinliyor", sef.ad);
  });

  let oneri = $derived.by(() => {
    if (d.serbest || !adim?.bekle_dk) return null;

    if (d.zamanlayicilar.some((z) => z.etiket === adim.baslik)) {
      return null;
    }

    return { dk: adim.bekle_dk, etiket: adim.baslik };
  });

  function iki(n: number) {
    return String(n).padStart(2, "0");
  }

  function beklemeSuresi(bitis: number, simdi: number) {
    const sn = Math.max(0, Math.ceil((bitis - simdi) / 1000));
    const sa = Math.floor(sn / 3600);
    const dk = Math.floor((sn % 3600) / 60);
    const ss = sn % 60;

    return sa > 0
      ? `${sa}:${iki(dk)}:${iki(ss)}`
      : `${iki(dk)}:${iki(ss)}`;
  }

  function bitir() {
    d.bitir(null, "kullanici");
  }

  function mikrofon() {
    if (konusuyor) d.sesiKes();
    else d.mikrofonDegistir();
  }

  // Uzun bir adımın sonundan geçildiğinde yeni adımın başlığını göster.
  $effect(() => {
    if (dersIcerik && d.ilerleme.adim >= 0) {
      dersIcerik.scrollTop = 0;
    }
  });

  onMount(() => {
    // İzin penceresi yanıtlanana kadar ders bitmiş veya başka bir ders açılmış olabilir.
    const etkin = d;
    void etkin.hazirla(video).then(() => {
      if (ders.etkin === etkin) adimBildir("izin");
    });
  });
</script>

<div class="canli">
  <div class={["vizor", { duraklatildi: d.basladi && d.hal === "bekliyor" }]}>
    <video
      bind:this={video}
      poster={SAYDAM}
      playsinline
      muted
      autoplay
      class={{ ayna: d.ayna }}
      aria-label={t("Canlı kamera önizlemesi")}
    ></video>

    {#if d.flas}
      <div
        class="flas"
        aria-hidden="true"
        transition:fade={{ duration: gecis }}
      ></div>
    {/if}

    <div class="kamera-ust">
      <div class="plakalar">
        {#if d.serbest}
          <div class="plaka serbest-plakasi">
            {d.acil ? t("Acil şef") : t("Serbest pişirme")}
          </div>
        {:else}
          <div
            class={["adim-halkasi", { uzun: toplam > 9 }]}
            role="img"
            aria-label={t("{0}. adım, toplam {1} adım", sira, toplam)}
          >
            <svg
              viewBox="0 0 60 60"
              aria-hidden="true"
              focusable="false"
            >
              <circle
                class="halka-iz"
                cx="30"
                cy="30"
                r="25"
                fill="none"
                stroke-width="3.5"
              />
              {#if ilerlemeYuzdesi > 0}
                <circle
                  class="halka-dolu"
                  cx="30"
                  cy="30"
                  r="25"
                  fill="none"
                  stroke-width="3.5"
                  stroke-linecap="round"
                  pathLength="100"
                  stroke-dasharray={`${ilerlemeYuzdesi} 100`}
                  transform="rotate(-90 30 30)"
                />
              {/if}
            </svg>

            <span class="halka-sayi mono" dir="ltr" aria-hidden="true">
              <strong>{sira}</strong><span>/{toplam}</span>
            </span>
          </div>
        {/if}

        {#if d.basladi}
          <div
            class={["plaka", "sure", "mono", { son: d.kalan < 60 }]}
            role="timer"
            aria-label={d.hal === "bekliyor" ? t("Süre durdu, kalan {0}", kalanSure) : t("Kalan süre {0}", kalanSure)}
          >
            <Simge ad={d.hal === "bekliyor" ? "duraklat" : "saat"} boyut={19} kalinlik={2} />
            <span dir="ltr">{kalanSure}</span>
          </div>
        {/if}
      </div>

      <div class="kamera-dugmeleri">
        <button
          class="kamera-dugme"
          aria-label={t("Kamerayı çevir")}
          onclick={() => d.kameraCevir()}
        >
          <Simge ad="cevir" boyut={27} kalinlik={1.9} />
        </button>

        <button
          class="kamera-dugme"
          aria-label={t("Pişirmeyi bitir")}
          onclick={bitir}
        >
          <Simge ad="kapat" boyut={28} kalinlik={2} />
        </button>
      </div>
    </div>

    <div class="kamera-katmani">
      <Zamanlayicilar {d} />

      <div class="kamera-orta">
        {#if d.uyari || d.hatirlandi}
          <div class="bildirimler">
            {#if d.uyari}
              <div
                class="uyari"
                role="alert"
                transition:fade={{ duration: gecis }}
              >
                <Simge ad="uyari" boyut={23} />
                <span>{d.uyari}</span>
              </div>
            {/if}

            {#if d.hatirlandi}
              <div
                class="hatirlandi"
                role="status"
                transition:fade={{ duration: gecis }}
              >
                <Simge ad="kalem" boyut={19} />
                <span>{t("Şef not aldı: {0}", d.hatirlandi)}</span>
              </div>
            {/if}
          </div>
        {/if}

        {#if d.yakinSayim > 0}
          <div
            class="yakin-sayim"
            role="status"
            transition:fade={{ duration: gecis }}
          >
            <span class="sayim mono">{d.yakinSayim}</span>
            <span class="sayim-metin">
              {t("Kameraya yakından göster")}
            </span>
          </div>
        {/if}

        <div class="altyazi-alani" aria-live="polite" aria-atomic="true">
          {#if d.yakinSayim <= 0 && d.altyazi && d.hal === "canli"}
            <div
              class="altyazi"
              transition:fade={{ duration: gecis }}
            >
              <div class="altyazi-kimlik">
                <SefYuzu
                  {sef}
                  boyut={32}
                  koyu={true}
                  hareketli={false}
                />
                <span class="altyazi-etiket">{sef.ad}</span>
              </div>

              <div class="altyazi-kirp">
                <span class="altyazi-metin" dir="auto">{d.altyazi}</span>
              </div>
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <section
    class={[
      "sayfa",
      {
        hazirlik: !d.basladi,
        bekliyor: d.basladi && d.hal === "bekliyor"
      }
    ]}
    aria-label={t("Canlı şef")}
  >
    {#if !d.basladi}
      <div class="sayfa-icerik hazirlik-icerik">
        <div class="hazirlik-baslik">
          <h1>{t("Tezgâhını hazırla")}</h1>

          {#if !d.serbest}
            <span class="kisi mono">{t("{0} kişilik", d.kisi)}</span>
          {/if}
        </div>

        {#if d.kaldigiYer}
          <p class="donus-notu" role="status">
            <Simge ad="devam" boyut={20} />
            <span>
              {d.serbest
                ? t(
                    "{0} konuştuklarınızı hatırlıyor, kaldığın yerden sürdürecek.",
                    sef.ad
                  )
                : t(
                    "{0} {1}. adımda konuştuklarınızı hatırlıyor, kaldığın yerden sürdürecek.",
                    sef.ad,
                    d.ilerleme.adim + 1
                  )}
            </span>
          </p>
        {/if}

        <ul class="kontroller">
          <li>
            <span
              class={[
                "kontrol-simge",
                {
                  iyi: isikIyi,
                  eksik: d.isik !== null && !isikIyi
                }
              ]}
            >
              <Simge ad="isik" boyut={23} />
            </span>

            <div class="kontrol-metin">
              <strong>
                {d.isik === null
                  ? t("Işığı ölçüyorum")
                  : isikIyi
                    ? t("Işık yeterli")
                    : t("Biraz daha ışık gerek")}
              </strong>
            </div>

            {#if isikIyi}
              <span class="dogru">
                <Simge ad="tamam" boyut={23} kalinlik={2.4} />
              </span>
            {/if}
          </li>

          <li>
            <span class={["kontrol-simge", { iyi: d.sesDuyuldu }]}>
              <Simge ad="mik" boyut={23} />
            </span>

            <div class="kontrol-metin">
              <strong>
                {d.sesDuyuldu ? t("Sesin geliyor") : t("Bir şey söyle")}
              </strong>

              <div
                class="ses-cubugu"
                role="meter"
                aria-label={t("Mikrofon ses düzeyi")}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={Math.round(ses * 100)}
              >
                <span style:inline-size={`${ses * 100}%`}></span>
              </div>
            </div>

            {#if d.sesDuyuldu}
              <span class="dogru">
                <Simge ad="tamam" boyut={23} kalinlik={2.4} />
              </span>
            {/if}
          </li>

          <li class="kadraj">
            <span class="kontrol-simge">
              <Simge ad="kamera" boyut={23} />
            </span>

            <div class="kontrol-metin">
              <strong>{t("Tencere ve ellerin görünsün")}</strong>
              <p>
                {t("Telefonu tencereyi görecek şekilde yasla, ocağın hemen üstüne koyma.")}
              </p>
            </div>
          </li>
        </ul>
      </div>

      <div class="alt-eylem">
        <button
          class="dugme ana-dugme"
          disabled={d.hal !== "hazirlik"}
          onclick={() => d.sefiCagir()}
        >
          {#if baglaniyor}
            <Dalga hal="baglaniyor" />
            <span>{t("Şef bağlanıyor…")}</span>
          {:else}
            <SefYuzu
              {sef}
              boyut={34}
              hareketli={!prefersReducedMotion.current}
            />
            <span>
              {d.kaldigiYer
                ? t("Kaldığın yerden devam et")
                : t("Şefi çağır")}
            </span>
          {/if}
        </button>

        <p class="sure-notu">
          {t("Süren şef bağlanınca işlemeye başlar.")}
          <strong class="mono">{t("Kalan: {0} dk", kalanDakika)}</strong>
        </p>
      </div>
    {:else if d.hal === "bekliyor"}
      <div class="sayfa-icerik mola">
        {#if d.mola === "elle"}
          <h1 class="h1">{t("Şefi durdurdun")}</h1>
          <div class="bekleme-suresi mono" dir="ltr">{kalanSure}</div>
          {#each d.dolanlar as etiket}
            <p class="dolan" role="alert"><Simge ad="zamanlayici" boyut={20} /> {t("Süre doldu: {0}", etiket)}</p>
          {/each}
          <p>{t("Süren işlemiyor. Devam et'e dokunana kadar şef beklemede kalır; konuşman onu çağırmaz.")}</p>
        {:else if d.bekleme}
          {const bekleme = $derived(d.bekleme)}

          <h1 class="bekleme-baslik">
            <Simge ad="saat" boyut={24} />
            <span>{bekleme.etiket}</span>
          </h1>

          <div class="bekleme-suresi mono" role="timer" dir="ltr">
            {beklemeSuresi(bekleme.bitis, d.simdi)}
          </div>

          <p>
            {t("Şef bekliyor, süren işlemiyor. Süre dolunca şef kendiliğinden döner; konuşarak da çağırabilirsin.")}
          </p>
        {:else}
          <div class="mola-simge">
            <Simge ad="dur" boyut={28} />
          </div>

          {#if d.mola === "arka_plan"}
            <h1 class="h1">{t("Ara verdin")}</h1>
            <p>
              {t("Uygulamadan çıktığın için şefi beklemeye aldım, süren işlemiyor. Konuşunca ya da Devam et'e dokununca kaldığın yerden sürdürür.")}
            </p>
          {:else if d.mola === "ses"}
            <!-- Telefon görüşmesi ya da başka bir uygulamanın sesi araya girdi. -->
            <h1 class="h1">{t("Mola")}</h1>
            <p>{t("{0} seni bekliyor.", sef.ad)}</p>
            <p>{t("Pişirmeye kaldığın yerden devam edebilirsin.")}</p>
          {:else}
            <h1 class="h1">{t("Mola")}</h1>
            <p>
              {t("Bir süredir sessizdin, şefi beklemeye aldım. Konuşunca ya da Devam et'e dokununca geri gelir.")}
            </p>
          {/if}
        {/if}
      </div>

      <div class="alt-eylem mola-eylem">
        <button
          class="dugme ana-dugme"
          onclick={() => d.devamEt()}
        >
          <Simge ad="devam" boyut={25} />
          <span>
            {d.bekleme ? t("Şefi şimdi çağır") : t("Devam et")}
          </span>
        </button>

        {#if !d.serbest || d.mola !== "elle"}
          <div class="mola-yan">
            {#if !d.serbest}
              <button class="dugme ikincil orta" onclick={() => panelAc("adimlar")}>
                <Simge ad="liste" boyut={20} />
                <span>{t("Tarif")}</span>
              </button>
            {/if}
            {#if d.mola !== "elle"}
              <button class="dugme ikincil orta mola-durdur" onclick={() => d.durdur()}>
                <Simge ad="duraklat" boyut={20} kalinlik={2.6} />
                <span>{t("Durdur")}</span>
              </button>
            {/if}
          </div>
        {/if}

        <button class="dugme ince bitir" onclick={bitir}>
          {t("Pişirmeyi bitir")}
        </button>
      </div>
    {:else}
      <div class="sayfa-icerik ders" bind:this={dersIcerik}>
        <div class="durum-satir">
          <div
            class={[
              "durum",
              {
                kapali: !d.mikrofonAcik && !konusuyor,
                konusuyor
              }
            ]}
            role="status"
          >
            <SefYuzu
              {sef}
              boyut={36}
              {konusuyor}
              hareketli={!prefersReducedMotion.current}
            />

            <Dalga hal={baglaniyor ? "baglaniyor" : d.alt} />

            <span>{durumYazisi}</span>
          </div>

          {#if !d.serbest && adim?.hedef}
            <span class="hedef">
              <Simge ad="bayrak" boyut={16} kalinlik={2} />
              <span>{adim.hedef}</span>
            </span>
          {/if}
        </div>

        <div class="kart-yuvasi">
          {#key d.ilerleme.adim}
            <div
              class="adim-karti"
              transition:fade={{ duration: gecis }}
            >
              {#if adim?.sofra}
                <!-- Sofra: adımın yemeği ve planlanan saati -->
                <p class="sofra-yemegi" style:--tarif={adim.sofra.renk || "var(--vurgu)"}>
                  <span class="sofra-noktasi" aria-hidden="true"></span>
                  <span class="sofra-adi">{adim.sofra.ad}</span>
                  <span class="mono sofra-saati">{t("Plan: {0}", adim.sofra.saat)}</span>
                </p>
              {/if}
              <div class="ders-baslik-grubu">
                <h1 class="ders-baslik">
                  {d.acil
                    ? acilEtiketi(d.tarif.acil)
                    : d.serbest
                      ? t("Serbest pişirme")
                      : adim?.baslik ?? d.tarif.baslik}
                </h1>

                {#if !d.serbest && adim}
                  <div class="ders-foto">
                    <AdimFotosu
                      tarif={d.tarif}
                      sira={d.ilerleme.adim}
                      tur="kucuk"
                      baslik={adim.baslik}
                      ac={d.gosterim?.n === d.ilerleme.adim ? d.gosterim.s : 0}
                    />
                  </div>
                {/if}
              </div>

              {#if !d.serbest && yemek?.malzemeler.length}
                <button class="malzeme-ozeti" onclick={() => panelAc("adimlar")}>
                  <MalzemeListesi tarif={yemek} kisi={d.tarif.sofra?.kisi ?? d.kisi} kisa />
                  <Simge ad="sag" boyut={18} />
                </button>
              {/if}

              {#if d.not}
                <div class="sef-notu" aria-live="polite">
                  <div class="not-baslik">
                    <Simge ad="kalem" boyut={19} kalinlik={2} />
                    <span>{t("Şefin notu")}</span>
                  </div>
                  <p dir="auto">{d.not}</p>
                </div>
              {:else}
                <p class="anlatim">
                  {d.acil
                    ? t("Tencereni kameraya göster, ne pişirdiğini söyle; şef kurtarma yolunu adım adım söyler.")
                    : d.serbest
                      ? t("Ne pişirdiğini anlat, tencereni göster; şef bakıp yol göstersin.")
                      : adim?.anlatim ?? d.tarif.alt}
                </p>
              {/if}


              {#if oneri}
                {const zaman = $derived(oneri)}

                <div class="oneri">
                  <button
                    class="zaman-kur"
                    disabled={d.hal !== "canli"}
                    onclick={() =>
                      d.zamanlayiciKur(zaman.dk, zaman.etiket, false)}
                  >
                    <Simge ad="zamanlayici" boyut={23} kalinlik={2} />
                    <span>
                      <strong class="mono">{t("{0} dk", zaman.dk)}</strong>
                      <span>{t("zamanlayıcı")}</span>
                    </span>
                  </button>

                  <button
                    class="zaman-beklet"
                    disabled={d.hal !== "canli"}
                    onclick={() =>
                      d.zamanlayiciKur(zaman.dk, zaman.etiket, true)}
                  >
                    <Simge ad="dur" boyut={22} kalinlik={2} />
                    <span>{t("Kur ve şefi beklet")}</span>
                  </button>
                </div>
              {/if}
            </div>
          {/key}
        </div>
      </div>

      <div class="kumanda" {@attach sigdir(".kumanda-dugme")}>
        <button
          class={[
            "kumanda-dugme",
            {
              konusuyor,
              sessiz: !d.mikrofonAcik && !konusuyor,
              dinliyor: d.mikrofonAcik && !konusuyor
            }
          ]}
          aria-label={konusuyor
            ? t("Şefin sözünü kes")
            : d.mikrofonAcik
              ? t("Mikrofonu kapat")
              : t("Mikrofonu aç")}
          aria-pressed={konusuyor ? undefined : d.mikrofonAcik}
          disabled={d.hal === "bitti"}
          onclick={mikrofon}
        >
          <Simge
            ad={konusuyor
              ? "dur"
              : d.mikrofonAcik
                ? "mik"
                : "mik-kapali"}
            boyut={29}
            kalinlik={1.9}
          />
          <!-- Üç hâlin yazısı da ölçülür: hâl değişince yazıların boyu oynamaz. -->
          <span class="haller">
            <span class={{ gizli: !konusuyor }}>{t("Sözünü kes")}</span>
            <span class={{ gizli: konusuyor || !d.mikrofonAcik }}>{t("Dinliyor")}</span>
            <span class={{ gizli: konusuyor || d.mikrofonAcik }}>{t("Mikrofon kapalı")}</span>
          </span>
        </button>

        <button
          class="kumanda-dugme"
          disabled={d.hal !== "canli" || d.yakinSayim > 0}
          onclick={() => d.yakindanBak()}
        >
          <Simge ad="yakin" boyut={29} kalinlik={1.9} />
          <span>{t("Yakından bak")}</span>
        </button>

        {#if !d.serbest}
          <button
            class="kumanda-dugme"
            onclick={() => panelAc("adimlar")}
          >
            <Simge ad="liste" boyut={29} kalinlik={1.9} />
            <span>{t("Tarif")}</span>
          </button>
        {/if}

        <button class="kumanda-dugme" onclick={() => d.durdur()}>
          <Simge ad="duraklat" boyut={29} kalinlik={2.6} />
          <span>{t("Durdur")}</span>
        </button>
      </div>
    {/if}
  </section>
</div>

<style>
  .canli {
    display: flex;
    flex-direction: column;
    block-size: 100%;
    min-block-size: 0;
    inline-size: 100%;
    overflow: hidden;
    padding: 0 var(--sag) 0 var(--sol);
    background: var(--kamera);
    color: var(--murekkep);
    font-family: var(--govde);
    isolation: isolate;
  }

  .canli,
  .canli * {
    box-sizing: border-box;
  }

  .canli h1,
  .canli p,
  .canli ul {
    margin-block: 0;
    margin-inline: 0;
  }

  .canli button {
    min-inline-size: 0;
    font-family: var(--govde);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: var(--saydam);
  }

  .canli button:focus-visible {
    outline: 3px solid var(--odak);
    outline-offset: 2px;
  }

  .canli button:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .canli button:not(:disabled):active {
    opacity: 0.82;
  }

  .canli :global(svg) {
    flex-shrink: 0;
  }

  /* Kamera */

  .vizor {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    min-block-size: 40%;
    max-block-size: calc(100% - var(--alt) - 180px);
    min-inline-size: 0;
    padding-block-start: calc(var(--ust) + 8px);
    padding-block-end: 12px;
    padding-inline: clamp(12px, calc(var(--en) * .034), 24px);
    background: var(--kamera);
    color: var(--kamera-yazi);
  }

  /* Görüntü yandaki sistem şeridinin altına da uzar; düğmeler ve yazılar şeridin dışında kalır. */
  .vizor video,
  .flas {
    position: absolute;
    inset: 0 calc(-1 * var(--sag)) auto calc(-1 * var(--sol));
    inline-size: calc(100% + var(--sol) + var(--sag));
    max-inline-size: none;
    block-size: calc(100% + 28px);
    pointer-events: none;
  }

  .vizor video {
    z-index: -2;
    display: block;
    object-fit: cover;
    background: var(--kamera);
  }

  .vizor video.ayna {
    transform: scaleX(-1);
  }

  .flas {
    z-index: -1;
    background: var(--flas);
  }

  /* Saat ve pil beyazdır: aydınlık mutfakta görüntünün üstünde kaybolmasın diye arkaları koyulur. */
  .vizor::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 0 calc(-1 * var(--sag)) auto calc(-1 * var(--sol));
    block-size: var(--ust);
    background: var(--kamera);
    opacity: 0.62;
    pointer-events: none;
  }

  .kamera-ust,
  .plakalar,
  /* Kamerayı çevir ile bitir arasında geniş boşluk: ıslak elle yanlışlıkla bitirilmesin. */
  .kamera-dugmeleri {
    display: flex;
    align-items: center;
    gap: 18px;
  }

  .kamera-ust {
    flex: none;
    justify-content: space-between;
    min-inline-size: 0;
  }

  .plakalar {
    min-inline-size: 0;
    gap: 8px;
  }

  .kamera-dugmeleri {
    flex: none;
  }

  .plaka,
  .adim-halkasi,
  .kamera-dugme {
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
    border: 1px solid var(--kamera-cizgi);
  }

  .plaka {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-block-size: 46px;
    padding-block: 7px;
    padding-inline: 12px;
    border-radius: 32px;
  }

  .serbest-plakasi {
    min-inline-size: 0;
    padding-inline: 9px;
    font-size: 15px;
    font-weight: 750;
    line-height: 1.15;
    text-align: center;
    /* anywhere "Emergency chef" yazısını kelimenin ortasından bölüyordu (iPhone 17, İngilizce). */
    overflow-wrap: break-word;
  }

  .adim-halkasi {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 60px;
    block-size: 60px;
    border-radius: 50%;
  }

  .adim-halkasi svg {
    position: absolute;
    inset-block: 0;
    inset-inline: 0;
    inline-size: 100%;
    block-size: 100%;
  }

  .halka-iz {
    stroke: var(--kamera-cizgi);
  }

  .halka-dolu {
    stroke: var(--kamera-vurgu);
  }

  .halka-sayi {
    display: inline-flex;
    align-items: baseline;
    justify-content: center;
    font-family: var(--mono);
    font-size: 16px;
    font-weight: 650;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .halka-sayi strong {
    font-size: 21px;
    font-weight: 800;
  }

  .halka-sayi span {
    color: var(--kamera-ikincil);
  }

  .adim-halkasi.uzun .halka-sayi {
    font-size: 13px;
  }

  .adim-halkasi.uzun .halka-sayi strong {
    font-size: 16px;
  }

  .sure {
    flex: none;
    font-family: var(--mono);
    font-size: 26px;
    font-weight: 750;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .sure.son {
    color: var(--kamera-tehlike);
    border-color: var(--kamera-tehlike);
  }

  .kamera-dugme {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 54px;
    block-size: 54px;
    padding-block: 0;
    padding-inline: 0;
    border-radius: 50%;
  }

  .kamera-katmani {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-block-size: 0;
    min-inline-size: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }

  .kamera-orta {
    display: grid;
    flex: none;
    grid-template-columns: minmax(0, 1fr);
    margin-block-start: auto;
  }

  .bildirimler {
    display: grid;
    gap: 6px;
    max-block-size: 116px;
    margin-block-start: 8px;
    overflow: auto;
    overscroll-behavior: contain;
  }

  .uyari,
  .hatirlandi {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-block: 11px;
    padding-inline: 14px;
    border-radius: 16px;
    font-size: 17px;
    font-weight: 650;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .uyari {
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .hatirlandi {
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
    border: 1px solid var(--kamera-cizgi);
  }

  .yakin-sayim {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    margin-block-start: 8px;
    padding-block: 14px;
    padding-inline: 18px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 22px;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
  }

  .sayim {
    flex: none;
    color: var(--kamera-vurgu);
    font-family: var(--mono);
    font-size: 52px;
    font-weight: 800;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .sayim-metin {
    font-size: 21px;
    font-weight: 750;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  /* Altyazı: taşan satırlar metnin başından kırpılır. */

  .altyazi-alani {
    min-inline-size: 0;
  }

  .altyazi {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-block-start: 8px;
    padding-block: 11px;
    padding-inline: 13px 16px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 22px;
    border-end-start-radius: 8px;
    background: var(--altyazi);
    color: var(--kamera-yazi);
  }

  .altyazi-kimlik {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-inline-size: 40px;
    max-inline-size: 70px;
  }

  .altyazi-etiket {
    color: var(--altyazi-etiket);
    font-size: 14px;
    font-weight: 800;
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .altyazi-kirp {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: flex-end;
    min-inline-size: 0;
    max-block-size: 3.96em;
    overflow: hidden;
    font-size: clamp(19px, calc(var(--en) * .051), 23px);
    font-weight: 600;
    line-height: 1.32;
  }

  .altyazi-metin {
    flex: none;
    inline-size: 100%;
    text-align: start;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  /* Alt yüzey ve sabit eylemler */

  .sayfa {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 0 1 auto;
    flex-direction: column;
    min-block-size: 0;
    max-block-size: 60%;
    min-inline-size: 0;
    overflow: hidden;
    border-start-start-radius: 28px;
    border-start-end-radius: 28px;
    background: var(--kagit);
  }

  .sayfa-icerik {
    flex: 1 1 auto;
    min-block-size: 0;
    min-inline-size: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--kontrol-cizgi) var(--saydam);
  }

  .alt-eylem,
  .kumanda {
    position: relative;
    z-index: 1;
    flex: none;
    background: var(--kagit);
  }

  .alt-eylem {
    display: grid;
    gap: 10px;
    padding-block: 14px calc(var(--alt) + 14px);
    padding-inline: var(--kenar);
  }

  .ana-dugme {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 11px;
    inline-size: 100%;
    block-size: auto;
    min-block-size: 66px;
    padding-block: 12px;
    padding-inline: 16px;
    border: 1px solid var(--vurgu);
    border-radius: 19px;
    background: var(--vurgu);
    color: var(--ters);
    font-size: 21px;
    font-weight: 750;
    line-height: 1.2;
    white-space: normal;
    text-align: center;
    overflow-wrap: anywhere;
  }

  /* Hazırlık */

  .hazirlik-icerik {
    padding-block: 21px 0;
    padding-inline: var(--kenar);
  }

  .hazirlik-baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-block-end: 12px;
  }

  .hazirlik-baslik h1 {
    min-inline-size: 0;
    font-family: var(--baslik);
    font-size: clamp(28px, calc(var(--en) * .077), 36px);
    font-weight: 620;
    line-height: 1.12;
    overflow-wrap: anywhere;
  }

  .kisi {
    flex: none;
    padding-block: 8px;
    padding-inline: 13px;
    border-radius: 30px;
    background: var(--keten);
    color: var(--murekkep);
    font-family: var(--mono);
    font-size: 15px;
    font-weight: 750;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  .donus-notu {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding-block: 12px;
    padding-inline: 14px;
    border-radius: 15px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 16px;
    font-weight: 600;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .kontroller {
    padding-block: 0;
    padding-inline: 0;
    list-style: none;
  }

  .kontroller li {
    display: flex;
    align-items: center;
    gap: 13px;
    min-block-size: 64px;
    padding-block: 10px;
  }

  .kontroller li + li {
    border-block-start: 1px solid var(--cizgi);
  }

  .kontroller .kadraj {
    align-items: flex-start;
    padding-block-end: 4px;
  }

  .kontrol-simge {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 42px;
    block-size: 42px;
    border-radius: 50%;
    background: var(--keten);
    color: var(--ikincil);
  }

  .kontrol-simge.iyi {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .kontrol-simge.eksik {
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .kontrol-metin {
    flex: 1 1 auto;
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .kontrol-metin strong {
    display: block;
    font-size: 18px;
    font-weight: 750;
    line-height: 1.3;
  }

  .kontrol-metin p {
    margin-block-start: 4px;
    color: var(--ikincil);
    font-size: 16px;
    font-weight: 500;
    line-height: 1.4;
  }

  .dogru {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--basari);
  }

  .ses-cubugu {
    inline-size: min(100%, 210px);
    block-size: 6px;
    margin-block-start: 7px;
    overflow: hidden;
    border-radius: 10px;
    background: var(--cizgi);
  }

  .ses-cubugu span {
    display: block;
    block-size: 100%;
    border-radius: inherit;
    background: var(--basari);
  }

  .sure-notu {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.35;
    text-align: center;
  }

  .sure-notu strong {
    display: inline-block;
    color: var(--murekkep);
    font-family: var(--mono);
    font-weight: 750;
    font-variant-numeric: tabular-nums;
  }

  /* Bekleme ve mola */

  .mola {
    padding-block: 24px 6px;
    padding-inline: var(--kenar);
    text-align: center;
  }

  .mola h1 {
    font-family: var(--baslik);
    font-size: clamp(30px, calc(var(--en) * .08), 38px);
    font-weight: 620;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .mola .bekleme-baslik {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    color: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 20px;
    font-weight: 750;
    line-height: 1.25;
  }

  .bekleme-suresi {
    margin-block: 12px;
    color: var(--murekkep);
    font-family: var(--mono);
    font-size: clamp(46px, calc(var(--en) * .15), 80px);
    font-weight: 750;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .mola p {
    max-inline-size: 36em;
    margin-block-start: 10px;
    margin-inline: auto;
    color: var(--ikincil);
    font-size: 18px;
    font-weight: 500;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  /* Mola ekranında kamera durur: yazılar ve düğmeler için sayfa yükselebilir. */
  .sayfa.bekliyor {
    max-block-size: 72%;
  }

  .vizor.duraklatildi {
    min-block-size: 26%;
  }

  .mola-simge {
    display: grid;
    place-items: center;
    inline-size: 56px;
    block-size: 56px;
    margin-block-end: 12px;
    margin-inline: auto;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .mola-eylem {
    gap: 6px;
  }

  .mola-yan {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .mola-yan .dugme {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-inline-size: 0;
    inline-size: 100%;
  }

  .mola .dolan {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--uyari);
    font-weight: 650;
  }

  .bitir {
    inline-size: 100%;
    block-size: auto;
    min-block-size: 50px;
    padding-block: 10px;
    color: var(--vurgu-yazi);
    font-size: 17px;
    font-weight: 700;
    white-space: normal;
  }

  /* Canlı ders */

  .ders {
    padding-block: 14px 2px;
    padding-inline: clamp(12px, calc(var(--en) * .035), 22px);
  }

  .durum-satir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    margin-block-end: 10px;
    padding-inline: 5px;
  }

  .durum {
    display: flex;
    align-items: center;
    gap: 9px;
    min-inline-size: 0;
    color: var(--basari);
    font-size: 16px;
    font-weight: 750;
    line-height: 1.2;
  }

  .durum span {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .durum.kapali {
    color: var(--ikincil);
  }

  .durum.konusuyor {
    color: var(--vurgu-yazi);
  }

  .hedef {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-inline-size: 100%;
    padding-block: 7px;
    padding-inline: 11px;
    border-radius: 15px;
    background: var(--porselen);
    color: var(--uyari);
    font-size: 14px;
    font-weight: 700;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .kart-yuvasi {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .adim-karti {
    grid-area: 1 / 1;
    min-inline-size: 0;
    padding-block: 15px;
    padding-inline: clamp(14px, calc(var(--en) * .039), 22px);
    border: 1px solid var(--cizgi);
    border-radius: 22px;
    background: var(--beyaz);
    color: var(--murekkep);
  }

  .sofra-yemegi {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    margin-block: 0 6px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 650;
    line-height: 1.3;
  }

  .sofra-noktasi {
    flex: none;
    inline-size: 10px;
    block-size: 10px;
    border-radius: 50%;
    background: var(--tarif);
  }

  .sofra-adi {
    color: var(--murekkep);
    overflow-wrap: anywhere;
  }

  .sofra-saati {
    font-weight: 560;
  }

  .ders-baslik-grubu {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .ders-baslik {
    flex: 1 1 auto;
    min-inline-size: 0;
    font-family: var(--baslik);
    font-size: clamp(30px, calc(var(--en) * .083), 38px);
    font-weight: 630;
    line-height: 1.09;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .ders-foto {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 52px;
    block-size: 52px;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--keten);
  }

  .ders-foto :global(img) {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  .anlatim,
  .sef-notu {
    margin-block-start: 14px;
  }

  .anlatim,
  .sef-notu p {
    font-family: var(--govde);
    font-size: clamp(21px, calc(var(--en) * .056), 25px);
    font-weight: 510;
    line-height: 1.42;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  .sef-notu {
    padding-inline-start: 12px;
    border-inline-start: 3px solid var(--vurgu);
  }

  .not-baslik {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-block-end: 5px;
    color: var(--vurgu-yazi);
    font-size: 16px;
    font-weight: 800;
    line-height: 1.2;
  }

  .sef-notu p {
    text-align: start;
  }

  /* Zamanlayıcı önerileri */

  .oneri {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-block-start: 13px;
  }

  .oneri button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-block-size: 64px;
    padding-block: 9px;
    padding-inline: 9px;
    border-radius: 17px;
    font-size: 16px;
    font-weight: 750;
    line-height: 1.2;
    text-align: start;
    overflow-wrap: anywhere;
  }

  .zaman-kur {
    border: 1px solid var(--vurgu-zemin);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .zaman-kur > span {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-inline-size: 0;
  }

  .zaman-kur strong {
    font-family: var(--mono);
    font-size: 19px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .zaman-kur > span > span {
    font-size: 15px;
    font-weight: 650;
  }

  .zaman-beklet {
    border: 1px solid var(--cizgi);
    background: var(--keten);
    color: var(--murekkep);
  }

  .malzeme-ozeti {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 6px;
    align-items: center;
    inline-size: 100%;
    min-block-size: 44px;
    margin-block: 4px 6px;
    border-bottom: 1px solid var(--cizgi);
    color: var(--vurgu-yazi);
    font-size: 14px;
    line-height: 1.35;
    text-align: start;
  }

  /* Kumanda */

  .kumanda {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 9px;
    padding-block: 10px calc(var(--alt) + 12px);
    padding-inline: clamp(12px, calc(var(--en) * .035), 22px);
  }

  .kumanda-dugme {
    min-inline-size: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-block-size: 78px;
    padding-block: 10px;
    padding-inline: 5px;
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: clamp(15px, calc(var(--en) * .04), 18px);
    font-weight: 750;
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .haller {
    display: grid;
  }

  .haller > span {
    grid-area: 1 / 1;
  }

  .gizli {
    block-size: 0;
    overflow: hidden;
    visibility: hidden;
  }

  /* Korecede satır sözcük arasından bölünür ("듣고 / 있어요"). */
  :global(:lang(ko)) .kumanda-dugme {
    word-break: keep-all;
  }
  .kumanda-dugme.dinliyor {
    border-color: var(--basari-zemin);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .kumanda-dugme.konusuyor {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: var(--ters);
  }

  .kumanda-dugme.sessiz {
    border-color: var(--vurgu-zemin);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  /* Kısa ekranlarda yazı yerine boşlukları azalt. */

  @media (height <= 760px) {
    .vizor {
      padding-block-start: calc(var(--ust) + 6px);
      padding-block-end: 9px;
    }

    .adim-halkasi {
      inline-size: 56px;
      block-size: 56px;
    }

    .kamera-dugme {
      inline-size: 50px;
      block-size: 50px;
    }

    .altyazi {
      padding-block: 9px;
      padding-inline: 11px 13px;
      gap: 10px;
    }

    .hazirlik-icerik {
      padding-block-start: 16px;
    }

    .hazirlik-baslik {
      margin-block-end: 8px;
    }

    .kontroller li {
      min-block-size: 58px;
      padding-block: 8px;
    }

    .ders {
      padding-block-start: 10px;
    }

    .durum-satir {
      margin-block-end: 8px;
    }

    .adim-karti {
      padding-block: 12px;
    }

    .ders-baslik-grubu {
      gap: 9px;
    }

    .ders-foto {
      inline-size: 48px;
      block-size: 48px;
      border-radius: 12px;
    }

    .anlatim,
    .sef-notu {
      margin-block-start: 11px;
    }

    .oneri {
      margin-block-start: 10px;
    }

    .kumanda {
      gap: 8px;
      padding-block: 8px calc(var(--alt) + 8px);
    }

    .kumanda-dugme {
      min-block-size: 68px;
      gap: 4px;
      padding-block: 7px;
    }

    .alt-eylem {
      gap: 8px;
      padding-block: 10px calc(var(--alt) + 10px);
    }

    .mola {
      padding-block-start: 16px;
    }
  }

  @media (width <= 365px) {
    .kumanda {
      gap: 5px;
      padding-inline: 8px;
    }

    .kumanda-dugme {
      padding-inline: 2px;
      font-size: 14px;
    }

    .kamera-ust,
    .plakalar,
    .kamera-dugmeleri {
      gap: 6px;
    }

    .plaka {
      padding-inline: 9px;
    }

    .serbest-plakasi {
      font-size: 14px;
    }

    .sure {
      gap: 5px;
    }

    .ders-baslik {
      font-size: 30px;
    }

    .oneri button {
      gap: 6px;
      padding-inline: 7px;
      font-size: 15px;
    }

    .durum {
      gap: 7px;
      font-size: 15px;
    }
  }

  @media (height <= 640px) {
    .mola {
      padding-block-start: 12px;
    }

    .mola h1 {
      font-size: 26px;
    }

    .mola .bekleme-baslik {
      font-size: 18px;
    }

    .bekleme-suresi {
      margin-block: 6px;
      font-size: 42px;
    }

    .mola p {
      margin-block-start: 6px;
      font-size: 16px;
      line-height: 1.35;
    }

    .mola-simge {
      display: none;
    }

    .mola-eylem .ana-dugme,
    .mola-eylem .mola-yan .dugme {
      block-size: auto;
      min-block-size: 50px;
    }

    .mola-eylem .bitir {
      min-block-size: 44px;
      padding-block: 6px;
    }
  }

  @media (height <= 540px) {
    .vizor {
      flex: 1 1 auto;
      min-block-size: 35%;
      max-block-size: 52%;
    }

    .sayfa {
      max-block-size: 65%;
    }

    .kumanda {
      padding-block: 6px calc(var(--alt) + 6px);
    }

    .kumanda-dugme {
      min-block-size: 64px;
    }
  }
</style>
