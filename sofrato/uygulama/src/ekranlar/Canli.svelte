<script lang="ts">
  import { t } from "../dil/dil";
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import type { Ders } from "../ders/motor.svelte";
  import { panelAc } from "../cekirdek/uygulama.svelte";
  import { saat } from "../cekirdek/yardimci";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import AdimFotosu from "../tasarim/bilesenler/AdimFotosu.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Zamanlayicilar from "../tasarim/bilesenler/Zamanlayicilar.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import { kayit } from "../cekirdek/uygulama.svelte";
  import { sefBul } from "../icerik/sefler";

  let { d }: { d: Ders } = $props();

  // Bu pişirmenin şefi: oturum boyunca değişmez (seçim bir sonraki pişirmede geçerli olur).
  const sef = sefBul(kayit.ayar.sef);

  let video: HTMLVideoElement;
  let adim = $derived(
    d.tarif.adimlar[d.ilerleme.adim] ?? d.tarif.adimlar[0]
  );
  let isikIyi = $derived(d.isik !== null && d.isik >= 50);
  let ses = $derived(Math.min(1, Math.max(0, d.sesDuzeyi)));
  let baglaniyor = $derived(d.hal === "baglaniyor");
  let konusuyor = $derived(d.alt === "konusuyor");
  let gecis = $derived(prefersReducedMotion.current ? 0 : 120);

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

  let kalanDakika = $derived(Math.ceil(Math.max(0, d.kalan) / 60));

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

  onMount(() => {
    d.hazirla(video);
  });
</script>

<div class="canli">
  <div class="vizor">
    <video
      bind:this={video}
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
        <div class="plaka adim-plakasi">
          {#if d.serbest}
            <span>{t("Serbest pişirme")}</span>
          {:else}
            <span>{t("Adım")}</span>
            <span class="mono">
              {iki(d.ilerleme.adim + 1)}/{iki(d.tarif.adimlar.length)}
            </span>
          {/if}
        </div>

        {#if d.basladi}
          <div
            class={["plaka", "sure", "mono", { son: d.kalan < 60 }]}
            aria-label={t("Kalan süre {0}", saat(Math.max(0, d.kalan)))}
          >
            <Simge ad="saat" boyut={17} kalinlik={2} />
            {saat(Math.max(0, d.kalan))}
          </div>
        {/if}
      </div>

      <div class="kamera-dugmeleri">
        <button
          class="kamera-dugme"
          aria-label={t("Kamerayı çevir")}
          onclick={() => d.kameraCevir()}
        >
          <Simge ad="cevir" boyut={27} />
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

    <Zamanlayicilar {d} />

    <div class="kamera-orta">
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

      {#if d.yakinSayim > 0}
        <div
          class="yakin-sayim"
          role="status"
          transition:fade={{ duration: gecis }}
        >
          <span class="sayim mono">{d.yakinSayim}</span>
          <span class="sayim-metin">{t("Tencereyi kameraya yaklaştır")}</span>
        </div>
      {:else if d.altyazi && d.hal === "canli"}
        <div
          class="altyazi"
          aria-live="polite"
          aria-atomic="true"
          transition:fade={{ duration: gecis }}
        >
          <span class="altyazi-etiket">{sef.ad}</span>
          <span dir="auto">{d.altyazi}</span>
        </div>
      {/if}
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
      <div class="sayfa-icerik">
        <div class="hazirlik-baslik">
          <h1 class="h2">{t("Tezgâhını hazırla")}</h1>
          {#if !d.serbest}
            <span class="kisi mono">{t("{0} kişilik", d.kisi)}</span>
          {/if}
        </div>

        {#if d.kaldigiYer}
          <p class="donus-notu" role="status">
            <Simge ad="devam" boyut={20} />
            <span>{d.serbest
                ? t("{0} konuştuklarınızı hatırlıyor, kaldığınız yerden sürdürecek.", sef.ad)
                : t("{0} {1}. adımda konuştuklarınızı hatırlıyor, kaldığınız yerden sürdürecek.", sef.ad, d.ilerleme.adim + 1)}</span>
          </p>
        {/if}

        <ul class="kontroller">
          <li>
            <span
              class={[
                "kontrol-simge",
                { iyi: isikIyi, eksik: d.isik !== null && !isikIyi }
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
                <span style:width={`${ses * 100}%`}></span>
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
              <p>{t("Telefonu tencereyi görecek şekilde yasla, ocağın hemen üstüne koyma.")}</p>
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
            <Dalga hal="baglaniyor" /> {t("Şef bağlanıyor…")} {:else}
            <SefYuzu {sef} boyut={30} /> {d.kaldigiYer ? t("Kaldığın yerden devam et") : t("Şefi çağır")} {/if}
        </button>
        <p class="sure-notu"> {t("Süren şef bağlanınca işlemeye başlar.")} <strong class="mono">{t("Kalan: {0} dk", kalanDakika)}</strong>
        </p>
      </div>
    {:else if d.hal === "bekliyor"}
      <div class="sayfa-icerik mola">
        {#if d.bekleme}
          {const bekleme = $derived(d.bekleme)}
          <h1 class="bekleme-baslik">
            <Simge ad="saat" boyut={24} />
            {bekleme.etiket}
          </h1>
          <div class="bekleme-suresi mono" role="timer">
            {beklemeSuresi(bekleme.bitis, d.simdi)}
          </div>
          <p> {t("Şef bekliyor, süren işlemiyor. Süre dolunca şef kendiliğinden döner; konuşarak da çağırabilirsin.")} </p>
        {:else}
          <div class="mola-simge">
            <Simge ad="dur" boyut={28} />
          </div>
          {#if d.mola === "arka_plan"}
            <h1 class="h1">{t("Ara verdin")}</h1>
            <p> {t("Uygulamadan çıktığın için şefi beklemeye aldım, süren işlemiyor. Konuşunca ya da Devam et'e dokununca kaldığınız yerden sürdürür.")} </p>
          {:else}
            <h1 class="h1">{t("Mola")}</h1>
            <p> {t("Bir süredir sessizdin, şefi beklemeye aldım. Konuşunca ya da Devam et'e dokununca geri gelir.")} </p>
          {/if}
        {/if}
      </div>

      <div class="alt-eylem mola-eylem">
        <button
          class="dugme ana-dugme"
          onclick={() => d.devamEt()}
        >
          <Simge ad="devam" boyut={25} />
          {d.bekleme ? t("Şefi şimdi çağır") : t("Devam et")}
        </button>
        <button class="dugme ince bitir" onclick={bitir}> {t("Pişirmeyi bitir")} </button>
      </div>
    {:else}
      <div class="sayfa-icerik ders">
        <div class="durum-satir">
          <div
            class={["durum", { kapali: !d.mikrofonAcik && !konusuyor }]}
            role="status"
          >
            <SefYuzu {sef} boyut={36} {konusuyor} />
            <Dalga hal={d.hal === "baglaniyor" ? "baglaniyor" : d.alt} />
            <span>{durumYazisi}</span>
          </div>

          {#if !d.serbest && adim?.hedef}
            <span class="hedef">{adim.hedef}</span>
          {/if}
        </div>

        {#key d.ilerleme.adim}
          <div class="ders-baslik-grubu">
            <h1 class="ders-baslik">
              {d.serbest ? t("Serbest pişirme") : adim?.baslik ?? d.tarif.baslik}
            </h1>

            {#if !d.serbest && adim}
              <div class="ders-foto"><AdimFotosu
                  tarif={d.tarif}
                  sira={d.ilerleme.adim}
                  tur="kucuk"
                  baslik={adim.baslik}
                /></div>
            {/if}
          </div>

          {#if d.not}
            <div class="sef-notu" aria-live="polite">
              <div class="not-baslik">
                <Simge ad="kalem" boyut={19} />
                {t("Şefin notu")}
              </div>
              <p>{d.not}</p>
            </div>
          {:else}
            <p class="anlatim">
              {d.serbest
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
                onclick={() => d.zamanlayiciKur(zaman.dk, zaman.etiket, false)}
              >
                <Simge ad="zamanlayici" boyut={23} />
                <span>
                  <span class="mono">{t("{0} dk", zaman.dk)}</span>
                  {t("zamanlayıcı")}
                </span>
              </button>

              <button
                class="zaman-beklet"
                disabled={d.hal !== "canli"}
                onclick={() => d.zamanlayiciKur(zaman.dk, zaman.etiket, true)}
              >
                {t("Kur ve şefi beklet")}
              </button>
            </div>
          {/if}
        {/key}
      </div>

      <div class="kumanda">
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
            ad={konusuyor ? "dur" : d.mikrofonAcik ? "mik" : "mik-kapali"}
            boyut={29}
            kalinlik={1.9}
          />
          <span>
            {konusuyor
              ? t("Sözünü kes")
              : d.mikrofonAcik
                ? t("Dinliyor")
                : t("Mikrofon kapalı")}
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
            <span>{t("Adımlar")}</span>
          </button>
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
    min-height: 0;
    overflow: hidden;
    background: var(--kamera);
    color: var(--kamera-yazi);
    --canli-kenar: clamp(16px, 5vw, 28px);
  }

  .vizor {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    --odak: var(--kamera-vurgu);
  }

  video {
    position: absolute;
    z-index: -2;
    top: 0;
    left: 0;
    width: 100%;
    max-width: none;
    height: calc(100% + 24px);
    object-fit: cover;
    object-position: center;
    background: var(--kamera);
  }

  video.ayna {
    transform: scaleX(-1);
  }

  .flas {
    position: absolute;
    z-index: -1;
    inset: 0 0 -24px;
    background: var(--flas);
    pointer-events: none;
  }

  .kamera-ust {
    position: relative;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: calc(10px + var(--ust)) 12px 8px;
  }

  .plakalar,
  .kamera-dugmeleri {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .plakalar {
    flex: 1;
    flex-wrap: wrap;
    min-width: 0;
    row-gap: 5px;
  }

  .plaka {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 40px;
    padding: 8px 12px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 25px;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
    font-size: 15px;
    font-weight: 670;
    line-height: 1.2;
    letter-spacing: -0.015em;
    white-space: nowrap;
  }

  .sure {
    font-size: 17px;
    font-weight: 720;
  }

  .sure.son {
    border-color: var(--kamera-vurgu);
    background: var(--kamera-tehlike);
    color: var(--kamera-yazi);
  }

  .kamera-dugmeleri {
    flex-shrink: 0;
  }

  .kamera-dugme {
    display: inline-grid;
    flex: 0 0 56px;
    place-items: center;
    width: 56px;
    height: 56px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 50%;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
  }

  .kamera-dugme:not(:disabled):active {
    background: var(--kamera-cizgi);
    opacity: 1;
  }

  .kamera-orta {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-height: 0;
    overflow: hidden;
    padding: 5px 14px 14px;
  }

  .uyari {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 10px;
    width: fit-content;
    max-width: min(100%, 520px);
    max-height: 48%;
    overflow: auto;
    padding: 12px 16px;
    border-radius: 13px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 17px;
    font-weight: 650;
    line-height: 1.35;
  }

  /* Şefin aldığı not: uyarıdan sakin, kâğıt zeminli kısa şerit. */
  .hatirlandi {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 9px;
    width: fit-content;
    max-width: min(100%, 520px);
    padding: 10px 14px;
    border-radius: 13px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
  }

  .hatirlandi > :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }

  .yakin-sayim {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 0;
    width: 100%;
    container-type: size;
  }

  .sayim {
    display: grid;
    flex-shrink: 1;
    place-items: center;
    width: min(122px, 60cqh);
    min-width: 48px;
    aspect-ratio: 1;
    border: 2px solid var(--kamera-yazi);
    border-radius: 50%;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
    font-size: clamp(36px, 44cqh, 88px);
    font-weight: 730;
    line-height: 1;
  }

  .sayim-metin {
    padding: 11px 16px;
    border-radius: 12px;
    background: var(--altyazi);
    color: var(--kamera-yazi);
    font-size: clamp(17px, 5vw, 24px);
    font-weight: 680;
    line-height: 1.25;
    text-align: center;
    text-wrap: balance;
  }

  .altyazi {
    width: fit-content;
    max-width: min(100%, 650px);
    min-height: 0;
    max-height: 100%;
    overflow-y: auto;
    margin-top: auto;
    padding: 13px 17px;
    border-radius: 13px;
    background: var(--altyazi);
    color: var(--kamera-yazi);
    font-size: clamp(19px, 5.2vw, 25px);
    font-weight: 590;
    line-height: 1.38;
    letter-spacing: -0.015em;
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }

  .altyazi-etiket {
    margin-inline-end: 7px;
    color: var(--altyazi-etiket);
    font-weight: 760;
  }

  .sayfa {
    position: relative;
    z-index: 2;
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    width: 100%;
    max-height: min(60%, calc(100% - var(--ust) - 230px));
    overflow: hidden;
    padding-bottom: calc(14px + var(--alt));
    border-radius: 23px 23px 0 0;
    background: var(--kagit);
    color: var(--murekkep);
  }

  .sayfa-icerik {
    flex: 0 1 auto;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    padding: 21px var(--canli-kenar) 4px;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }

  .alt-eylem {
    flex-shrink: 0;
    padding: 13px var(--canli-kenar) 0;
  }

  .ana-dugme {
    min-height: 66px;
    border-radius: 15px;
    font-size: 21px;
    font-weight: 720;
  }

  .hazirlik-baslik {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .hazirlik-baslik .h2 {
    font-size: clamp(26px, 7.2vw, 35px);
  }

  .donus-notu {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 12px 0 0;
    padding: 12px 14px;
    border-radius: 15px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 620;
    line-height: 1.4;
  }

  .donus-notu > :global(svg) {
    flex: none;
    margin-top: 1px;
  }

  .kisi {
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    padding: 6px 11px;
    border-radius: 20px;
    background: var(--keten);
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 650;
    white-space: nowrap;
  }

  .kontroller {
    margin-top: 12px;
  }

  .kontroller li {
    display: flex;
    align-items: center;
    gap: 13px;
    min-height: 58px;
    padding: 9px 0;
  }

  .kontroller li + li {
    border-top: 1px solid var(--cizgi);
  }

  .kontrol-simge {
    display: grid;
    flex: 0 0 40px;
    place-items: center;
    height: 40px;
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
    flex: 1;
    min-width: 0;
  }

  .kontrol-metin strong {
    display: block;
    font-size: 18px;
    font-weight: 670;
    line-height: 1.3;
    letter-spacing: -0.015em;
  }

  .kontrol-metin p {
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.4;
  }

  .kontroller .kadraj {
    align-items: flex-start;
    padding-top: 13px;
    padding-bottom: 0;
  }

  .kadraj .kontrol-metin {
    padding-top: 3px;
  }

  .dogru {
    color: var(--basari);
  }

  .ses-cubugu {
    width: min(100%, 190px);
    height: 6px;
    overflow: hidden;
    margin-top: 7px;
    border-radius: 6px;
    background: var(--cizgi);
  }

  .ses-cubugu span {
    display: block;
    height: 100%;
    border-radius: 6px;
    background: var(--basari);
    transition: width 80ms var(--egri);
  }

  .sure-notu {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
    text-align: center;
    text-wrap: balance;
  }

  .sure-notu strong {
    color: var(--murekkep);
    font-weight: 660;
    white-space: nowrap;
  }

  .mola {
    padding-top: 26px;
    text-align: center;
  }

  .bekleme-baslik {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    color: var(--vurgu-yazi);
    font-size: 21px;
    font-weight: 690;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .bekleme-suresi {
    margin: 4px 0 10px;
    font-size: clamp(58px, 16.5vw, 94px);
    font-weight: 690;
    line-height: 1.05;
    letter-spacing: -0.055em;
  }

  .mola p {
    max-width: 480px;
    margin: 12px auto 0;
    color: var(--ikincil);
    font-size: 18px;
    font-weight: 490;
    line-height: 1.45;
    text-wrap: pretty;
  }

  .mola-simge {
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
    margin: 0 auto 13px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .mola-eylem {
    padding-top: 18px;
  }

  .bitir {
    min-height: 56px;
    color: var(--ikincil);
    font-size: 17px;
  }

  .durum-satir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 10px;
  }

  .durum {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-height: 30px;
    color: var(--basari);
    font-size: 17px;
    font-weight: 700;
    line-height: 1.25;
  }

  .durum.kapali {
    color: var(--ikincil);
  }

  .hedef {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    padding: 6px 12px;
    border-radius: 20px;
    background: var(--keten);
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 670;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }

  .ders-baslik {
    margin-top: 13px;
    font-family: var(--baslik);
    font-size: clamp(30px, 8.1vw, 43px);
    font-weight: 560;
    font-optical-sizing: auto;
    line-height: 1.12;
    letter-spacing: -0.038em;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }

  .anlatim,
  .sef-notu p {
    font-size: clamp(20px, 5.35vw, 26px);
    font-weight: 490;
    line-height: 1.43;
    letter-spacing: -0.012em;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }

  .anlatim {
    margin-top: 11px;
  }

  .sef-notu {
    margin-top: 14px;
    padding: 14px 16px 16px;
    border-inline-start: 4px solid var(--vurgu);
    border-radius: 0 12px 12px 0;
    background: var(--vurgu-zemin);
  }

  .not-baslik {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 6px;
    color: var(--vurgu-yazi);
    font-size: 16px;
    font-weight: 720;
  }

  .sef-notu p {
    font-weight: 580;
    white-space: pre-line;
  }

  .oneri {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: 9px;
    margin-top: 17px;
  }

  .oneri button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 62px;
    padding: 10px;
    border: 1px solid var(--cizgi);
    border-radius: 13px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 680;
    line-height: 1.25;
    text-align: center;
    text-wrap: balance;
  }

  .oneri .zaman-kur {
    border-color: var(--vurgu-zemin);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .oneri button:disabled,
  .kumanda-dugme:disabled {
    opacity: 0.45;
  }

  .kumanda {
    display: flex;
    flex-shrink: 0;
    gap: 9px;
    padding: 15px var(--canli-kenar) 0;
  }

  .kumanda-dugme {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-width: 0;
    min-height: 88px;
    padding: 11px 5px;
    border: 1px solid var(--cizgi);
    border-radius: 15px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: clamp(15px, 4.05vw, 18px);
    font-weight: 690;
    line-height: 1.18;
    letter-spacing: -0.014em;
    text-align: center;
    text-wrap: balance;
  }

  .kumanda-dugme.dinliyor {
    border-color: var(--basari-zemin);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .kumanda-dugme.sessiz {
    border-color: var(--vurgu-zemin);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .kumanda-dugme.konusuyor {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: var(--ters);
  }

  @media (max-width: 370px) {
    .canli {
      --canli-kenar: 14px;
    }

    .kamera-ust {
      gap: 5px;
      padding-inline: 9px;
    }

    .plakalar,
    .kamera-dugmeleri {
      gap: 5px;
    }

    .plaka {
      gap: 4px;
      padding: 8px 9px;
      font-size: 14px;
    }

    .sure {
      font-size: 16px;
    }

    .hazirlik-baslik .h2 {
      font-size: 25px;
    }

    .kontrol-metin strong {
      font-size: 17px;
    }

    .kumanda {
      gap: 7px;
    }

    .kumanda-dugme {
      font-size: 15px;
    }

    .oneri button {
      font-size: 15px;
    }
  }

  @media (max-height: 720px) and (orientation: portrait) {
    .sayfa {
      max-height: min(62%, calc(100% - var(--ust) - 205px));
      padding-bottom: calc(10px + var(--alt));
    }

    .sayfa-icerik {
      padding-top: 16px;
    }

    .kontroller {
      margin-top: 8px;
    }

    .kontroller li {
      min-height: 54px;
      padding-block: 7px;
    }

    .alt-eylem,
    .kumanda {
      padding-top: 11px;
    }

    .kumanda-dugme {
      min-height: 79px;
    }

    .sure-notu {
      margin-top: 7px;
    }

    .ders-baslik {
      margin-top: 9px;
    }

    .anlatim {
      margin-top: 7px;
    }
  }

  @media (orientation: landscape) and (max-height: 620px) {
    .canli {
      flex-direction: row;
      --canli-kenar: 17px;
    }

    video {
      width: calc(100% + 20px);
      height: 100%;
    }

    .flas {
      inset: 0 -20px 0 0;
    }

    .vizor {
      padding-left: env(safe-area-inset-left, 0px);
      padding-bottom: var(--alt);
    }

    .kamera-ust {
      flex-wrap: wrap;
      padding-top: calc(7px + var(--ust));
    }

    .plakalar {
      flex: 1 1 120px;
    }

    .plaka {
      min-height: 34px;
      padding: 7px 10px;
      font-size: 14px;
    }

    .sayfa {
      width: 49%;
      height: 100%;
      max-height: 100%;
      padding-top: var(--ust);
      padding-right: env(safe-area-inset-right, 0px);
      padding-bottom: calc(9px + var(--alt));
      border-radius: 20px 0 0 20px;
    }

    .sayfa-icerik {
      flex: 1;
      padding-top: 15px;
    }

    .alt-eylem,
    .kumanda {
      padding-top: 9px;
    }

    .kumanda-dugme {
      min-height: 78px;
      font-size: 15px;
    }

    .ders-baslik {
      font-size: 29px;
    }

    .anlatim,
    .sef-notu p {
      font-size: 19px;
    }

    .bekleme-suresi {
      font-size: 54px;
    }

    .mola p {
      font-size: 17px;
    }

    .hazirlik-baslik .h2 {
      font-size: 26px;
    }
  }

  @media (min-width: 700px) and (min-height: 700px) {
    .sayfa {
      align-items: center;
    }

    .sayfa-icerik,
    .alt-eylem,
    .kumanda {
      width: min(100%, 760px);
    }

    .kumanda-dugme {
      min-height: 98px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .flas {
      opacity: 0.35;
    }
  }

  /* Adım fotoğrafı ve zamanlayıcı yerleşimi (tasarım turu 4) */
  .sayfa-icerik.ders {
    --adim-foto-boyut: 48px;
    --adim-foto-yuvarlak: 12px;

    min-inline-size: 0;
    min-block-size: 0;
  }

  .ders .durum-satir {
    flex: none;
    min-inline-size: 0;
  }

  .ders .durum {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-inline-size: 0;
  }

  .ders .durum > span {
    font-size: 1rem;
    font-weight: 650;
    line-height: 1.3;
  }

  .ders-baslik-grubu {
    display: flex;
    flex: none;
    align-items: center;
    gap: 12px;
    min-inline-size: 0;
    margin-block: 12px 10px;
  }

  .ders-baslik-grubu .ders-baslik {
    flex: 1 1 auto;
    min-inline-size: 0;
    margin: 0;
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: clamp(1.625rem, 7.1vi, 1.875rem);
    font-weight: 650;
    line-height: 1.13;
    letter-spacing: -0.024em;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .ders-foto {
    display: flex;
    flex: none;
    align-items: center;
    align-self: center;
  }

  .ders-foto:empty {
    display: none;
  }

  .ders-baslik-grubu:has(.ders-foto:not(:empty)) .ders-baslik {
    font-size: clamp(1.4375rem, 6.35vi, 1.75rem);
    line-height: 1.15;
  }

  .ders .anlatim {
    margin-block-start: 0;
  }

  /*
   * While a timer is offered, reserve its space first.
   * Long instructions remain scrollable instead of displacing the timer.
   */
  .sayfa-icerik.ders:has(.oneri) {
    --adim-foto-boyut: 44px;
    --adim-foto-yuvarlak: 11px;

    display: flex;
    flex-direction: column;
    min-block-size: 0;
    gap: 0;
  }

  .ders:has(.oneri) .ders-baslik-grubu {
    flex: none;
    gap: 10px;
    margin-block: 8px;
  }

  .ders:has(.oneri) .ders-baslik-grubu:has(.ders-foto:not(:empty)) .ders-baslik {
    font-size: clamp(1.375rem, 6vi, 1.625rem);
    line-height: 1.14;
  }

  .ders:has(.oneri) > .anlatim,
  .ders:has(.oneri) > .sef-notu {
    flex: 0 1 auto;
    min-block-size: 0;
    margin-block: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scroll-padding-block: 6px;
  }

  .ders:has(.oneri) > .anlatim {
    font-size: 1.0625rem;
    line-height: 1.45;
  }

  .ders:has(.oneri) > .oneri {
    flex: none;
    margin-block-start: 12px;
  }

  .ders .oneri .zaman-kur,
  .ders .oneri .zaman-beklet {
    min-block-size: 44px;
    text-align: center;
    touch-action: manipulation;
  }

  @media (max-width: 350px) {
    .sayfa-icerik.ders {
      --adim-foto-boyut: 44px;
      --adim-foto-yuvarlak: 11px;
    }

    .ders-baslik-grubu {
      gap: 10px;
      margin-block: 10px 8px;
    }

    .ders-baslik-grubu:has(.ders-foto:not(:empty)) .ders-baslik {
      font-size: 1.375rem;
    }

    .ders .durum {
      gap: 8px;
    }

    .ders .durum > span {
      font-size: 0.9375rem;
    }
  }
</style>
