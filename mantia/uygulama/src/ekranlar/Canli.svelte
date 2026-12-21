<script lang="ts">
  // Canlı okuma: kamera (ya da sesli sohbette gece göğü), rehberin altyazısı, bulunan semboller, kartlar ve
  // I Ching çizgileri; altta hazırlık, mola ya da okuma sayfası.
  import { t } from "../dil/dil";
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade, fly } from "svelte/transition";
  import type { Okuma } from "../okuma/motor.svelte";
  import { kayit } from "../cekirdek/uygulama.svelte";
  import { saat } from "../cekirdek/yardimci";
  import { rehberBul } from "../okuma/rehberler";
  import { altigramSimgesi } from "../okuma/iching";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Zamanlayicilar from "../tasarim/bilesenler/Zamanlayicilar.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import TarotKarti from "../tasarim/bilesenler/TarotKarti.svelte";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";

  let { d }: { d: Okuma } = $props();

  // Bu okumanın rehberi: okuma boyunca değişmez.
  const rehber = rehberBul(kayit.ayar.rehber);
  const tur = $derived(d.tur);

  let video: HTMLVideoElement;
  const isikIyi = $derived(d.isik !== null && d.isik >= 50);
  const ses = $derived(Math.min(1, Math.max(0, d.sesDuzeyi)));
  const baglaniyor = $derived(d.hal === "baglaniyor");
  const konusuyor = $derived(d.alt === "konusuyor");
  const gecis = $derived(prefersReducedMotion.current ? 0 : 140);
  const kalanDakika = $derived(Math.ceil(Math.max(0, d.kalan) / 60));

  const durumYazisi = $derived.by(() => {
    if (baglaniyor) return t("Reconnecting");
    if (konusuyor) return t("{0} is speaking", rehber.ad);
    if (d.alt === "bakiyor") return t("{0} is looking", rehber.ad);
    if (!d.mikrofonAcik) return t("Your mic is off");
    return t("{0} is listening", rehber.ad);
  });

  const kadraj = $derived.by(() => {
    if (tur.id === "kahve") return { baslik: t("Cup and saucer in view"), metin: t("Lean the phone so the camera looks into the cup. Light from the front, not behind.") };
    if (tur.id === "cay") return { baslik: t("Your cup in view"), metin: t("A light-colored cup on a plain surface works best. Hold the handle toward you.") };
    if (tur.id === "tarot") return { baslik: t("Cards on a plain surface"), metin: d.kartlar.length ? t("Mantia drew your cards. Your guide will turn them over with you.") : t("Keep your cards face down until your guide asks you to turn one over.") };
    if (tur.id === "iching") return { baslik: t("Coins on a flat surface"), metin: d.cizgiler.length ? t("Mantia threw the coins for you. Your guide will read the hexagram with you.") : t("Throw all three coins, let them settle, then hold still so your guide can see them.") };
    return { baslik: t("A quiet place"), metin: t("This one is a voice conversation. Turn the camera on anytime to show something.") };
  });

  const ipucu = $derived.by(() => {
    if (tur.id === "kahve") return d.semboller.length ? t("Turn the cup slowly. Tap Closer look for a detail.") : t("Start with the inside of the cup, then the saucer.");
    if (tur.id === "cay") return t("Show the cup from the handle around to the bottom.");
    if (tur.id === "tarot") return d.kartlar.length >= (d.kartlar[0]?.pozisyon === "guidance" ? 1 : 3) ? t("Ask about any card, or what they say together.") : t("Turn your next card over and hold it up.");
    if (tur.id === "iching") return d.altigram ? t("Ask what the hexagram means for your question.") : t("Throw the coins and show them. Line {0} of 6.", d.cizgiler.length + 1);
    return t("Ask anything about your chart, a relationship, timing or today's sky.");
  });

  // Kahve falında fincanın soğuması için öneri (zamanlayıcı yoksa ve okuma başlamamışsa).
  const oneri = $derived(tur.id === "kahve" && !d.zamanlayicilar.length && !d.semboller.length ? { dk: 5, etiket: t("Cup cooling") } : null);

  function iki(n: number) {
    return String(n).padStart(2, "0");
  }

  function beklemeSuresi(bitis: number, simdi: number) {
    const sn = Math.max(0, Math.ceil((bitis - simdi) / 1000));
    const dk = Math.floor(sn / 60);
    return `${iki(dk)}:${iki(sn % 60)}`;
  }

  function bitir() {
    d.bitir(null, "kullanici");
  }

  function mikrofon() {
    if (konusuyor) d.sesiKes();
    else d.mikrofonDegistir();
  }

  onMount(() => {
    void d.hazirla(video);
  });
</script>

<div class="canli">
  <div class={["vizor", { sesli: !d.kameraAcik }]}>
    <video bind:this={video} playsinline muted autoplay class={{ ayna: d.ayna, gizli: !d.kameraAcik }} aria-label={t("Live camera preview")}></video>

    {#if !d.kameraAcik}
      <div class="ses-sahnesi" aria-hidden="true">
        <Yildizlar adet={70} tohum={5} />
        <RehberYuzu {rehber} boyut={112} {konusuyor} />
      </div>
    {/if}

    {#if d.flas}
      <div class="flas" aria-hidden="true" transition:fade={{ duration: gecis }}></div>
    {/if}

    <div class="kamera-ust">
      <div class="plakalar">
        <div class="plaka"><Simge ad={tur.simge} boyut={17} kalinlik={2} /><span>{tur.ad()}</span></div>
        {#if d.basladi}
          <div class={["plaka", "sure", "mono", { son: d.kalan < 60 }]} aria-label={t("Time left {0}", saat(Math.max(0, d.kalan)))}>
            <Simge ad="saat" boyut={17} kalinlik={2} />
            {saat(Math.max(0, d.kalan))}
          </div>
        {/if}
      </div>

      <div class="kamera-dugmeleri">
        {#if d.kameraAcik}
          <button class="kamera-dugme" aria-label={t("Switch camera")} onclick={() => d.kameraCevir()}>
            <Simge ad="cevir" boyut={26} />
          </button>
        {/if}
        <button class="kamera-dugme" aria-label={t("End reading")} onclick={bitir}>
          <Simge ad="kapat" boyut={27} kalinlik={2} />
        </button>
      </div>
    </div>

    <Zamanlayicilar {d} />

    <div class="kamera-orta">
      {#if d.uyari}
        <div class="uyari" role="alert" transition:fade={{ duration: gecis }}>
          <Simge ad="uyari" boyut={22} />
          <span>{d.uyari}</span>
        </div>
      {/if}

      {#if tur.id === "tarot" && d.kartlar.length}
        <div class="kartlar" aria-label={t("Your cards")}>
          {#each d.kartlar as k, i (i)}
            <div in:fly={{ y: 16, duration: gecis * 2 }}><TarotKarti kart={k} kucuk /></div>
          {/each}
        </div>
      {:else if tur.id === "iching" && d.cizgiler.length}
        <div class="altigram" aria-live="polite">
          <AltigramCizimi cizgiler={d.cizgiler} genislik={92} />
          {#if d.altigram}
            <div class="altigram-ad">
              <span class="hanzi">{altigramSimgesi(d.altigram.no)}</span>
              <b>{d.altigram.no}. {t(d.altigram.ad)}</b>
            </div>
          {/if}
        </div>
      {:else if d.semboller.length}
        <ul class="semboller" aria-label={t("Symbols found")}>
          {#each d.semboller.slice(-4) as s, i (s.ad + i)}
            <li in:fly={{ y: 12, duration: gecis * 2 }}><Simge ad="yildiz" boyut={14} kalinlik={2} />{s.ad}</li>
          {/each}
        </ul>
      {/if}

      {#if d.yakinSayim > 0}
        <div class="yakin-sayim" role="status" transition:fade={{ duration: gecis }}>
          <span class="sayim mono">{d.yakinSayim}</span>
          <span class="sayim-metin">{tur.id === "tarot" ? t("Hold the card closer") : tur.id === "iching" ? t("Hold still over the coins") : t("Bring it closer to the camera")}</span>
        </div>
      {:else if d.altyazi && d.hal === "canli"}
        <div class="altyazi" aria-live="polite" aria-atomic="true" transition:fade={{ duration: gecis }}>
          <span class="altyazi-etiket">{rehber.ad}</span>
          <span>{d.altyazi}</span>
        </div>
      {/if}
    </div>
  </div>

  <section class={["sayfa", { hazirlik: !d.basladi, bekliyor: d.basladi && d.hal === "bekliyor" }]} aria-label={t("Live reading")}>
    {#if !d.basladi}
      <div class="sayfa-icerik">
        <h1 class="h2">{t("Get ready")}</h1>
        <ul class="kontroller">
          {#if d.kameraAcik}
            <li>
              <span class={["kontrol-simge", { iyi: isikIyi, eksik: d.isik !== null && !isikIyi }]}><Simge ad="isik" boyut={22} /></span>
              <div class="kontrol-metin">
                <strong>{d.isik === null ? t("Checking the light") : isikIyi ? t("Light looks good") : t("A little more light, please")}</strong>
              </div>
              {#if isikIyi}<span class="dogru"><Simge ad="tamam" boyut={22} kalinlik={2.4} /></span>{/if}
            </li>
          {/if}
          <li>
            <span class={["kontrol-simge", { iyi: d.sesDuyuldu }]}><Simge ad="mik" boyut={22} /></span>
            <div class="kontrol-metin">
              <strong>{d.sesDuyuldu ? t("I can hear you") : t("Say something")}</strong>
              <div class="ses-cubugu" role="meter" aria-label={t("Microphone level")} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(ses * 100)}>
                <span style:width={`${ses * 100}%`}></span>
              </div>
            </div>
            {#if d.sesDuyuldu}<span class="dogru"><Simge ad="tamam" boyut={22} kalinlik={2.4} /></span>{/if}
          </li>
          <li class="kadraj">
            <span class="kontrol-simge"><Simge ad={d.kameraAcik ? "kamera" : "kulak"} boyut={22} /></span>
            <div class="kontrol-metin">
              <strong>{kadraj.baslik}</strong>
              <p>{kadraj.metin}</p>
            </div>
          </li>
        </ul>
      </div>

      <div class="alt-eylem">
        <button class="dugme ana-dugme" disabled={d.hal !== "hazirlik"} onclick={() => d.rehberiCagir()}>
          {#if baglaniyor}
            <Dalga hal="baglaniyor" />
            {t("{0} is joining…", rehber.ad)}
          {:else}
            <RehberYuzu {rehber} boyut={32} />
            {t("Call {0}", rehber.ad)}
          {/if}
        </button>
        <p class="sure-notu">
          {t("Your minutes start when {0} joins.", rehber.ad)}
          <strong class="mono">{t("{0} min left", kalanDakika)}</strong>
        </p>
      </div>
    {:else if d.hal === "bekliyor"}
      <div class="sayfa-icerik mola">
        {#if d.bekleme}
          {const bekleme = $derived(d.bekleme)}
          <h1 class="bekleme-baslik"><Simge ad="saat" boyut={23} />{bekleme.etiket}</h1>
          <div class="bekleme-suresi mono" role="timer">{beklemeSuresi(bekleme.bitis, d.simdi)}</div>
          <p>{t("{0} is waiting and your minutes are paused. {0} comes back when the timer ends, or just speak.", rehber.ad)}</p>
        {:else}
          <div class="mola-simge"><Simge ad="dur" boyut={27} /></div>
          <h1 class="h1">{t("Paused")}</h1>
          <p>{t("You've been quiet for a while, so I paused your guide. Speak or tap Continue to pick up where you left off.")}</p>
        {/if}
      </div>

      <div class="alt-eylem mola-eylem">
        <button class="dugme ana-dugme" onclick={() => d.devamEt()}>
          <Simge ad="devam" boyut={24} />
          {d.bekleme ? t("Call {0} now", rehber.ad) : t("Continue")}
        </button>
        <button class="dugme ince bitir" onclick={bitir}>{t("End reading")}</button>
      </div>
    {:else}
      <div class="sayfa-icerik okuma">
        <div class="durum-satir">
          <div class={["durum", { kapali: !d.mikrofonAcik && !konusuyor }]} role="status">
            <RehberYuzu {rehber} boyut={34} {konusuyor} />
            <Dalga hal={d.hal === "baglaniyor" ? "baglaniyor" : d.alt} />
            <span>{durumYazisi}</span>
          </div>
        </div>

        {#if d.not}
          <div class="rehber-notu" aria-live="polite">
            <div class="not-baslik"><Simge ad="kalem" boyut={18} />{t("{0}'s note", rehber.ad)}</div>
            <p>{d.not}</p>
          </div>
        {:else}
          <p class="anlatim">{ipucu}</p>
        {/if}

        {#if oneri}
          {const zaman = $derived(oneri)}
          <div class="oneri">
            <button class="zaman-kur" disabled={d.hal !== "canli"} onclick={() => d.zamanlayiciKur(zaman.dk, zaman.etiket, false)}>
              <Simge ad="zamanlayici" boyut={22} />
              <span><span class="mono">{t("{0} min", zaman.dk)}</span> {t("timer")}</span>
            </button>
            <button class="zaman-beklet" disabled={d.hal !== "canli"} onclick={() => d.zamanlayiciKur(zaman.dk, zaman.etiket, true)}>{t("Set it and pause {0}", rehber.ad)}</button>
          </div>
        {/if}
      </div>

      <div class="kumanda">
        <button
          class={["kumanda-dugme", { konusuyor, sessiz: !d.mikrofonAcik && !konusuyor, dinliyor: d.mikrofonAcik && !konusuyor }]}
          aria-label={konusuyor ? t("Interrupt {0}", rehber.ad) : d.mikrofonAcik ? t("Turn mic off") : t("Turn mic on")}
          aria-pressed={konusuyor ? undefined : d.mikrofonAcik}
          disabled={d.hal === "bitti"}
          onclick={mikrofon}
        >
          <Simge ad={konusuyor ? "dur" : d.mikrofonAcik ? "mik" : "mik-kapali"} boyut={28} kalinlik={1.9} />
          <span>{konusuyor ? t("Interrupt") : d.mikrofonAcik ? t("Listening") : t("Mic off")}</span>
        </button>

        {#if d.kameraAcik}
          <button class="kumanda-dugme" disabled={d.hal !== "canli" || d.yakinSayim > 0} onclick={() => d.yakindanBak()}>
            <Simge ad="yakin" boyut={28} kalinlik={1.9} />
            <span>{t("Closer look")}</span>
          </button>
        {:else}
          <button class="kumanda-dugme" disabled={d.hal === "bitti"} onclick={() => d.kameraAc()}>
            <Simge ad="kamera" boyut={28} kalinlik={1.9} />
            <span>{t("Show something")}</span>
          </button>
        {/if}

        {#if tur.id === "iching" && d.cizgiler.length && !d.altigram}
          <button class="kumanda-dugme" onclick={() => d.cizgiGeriAl()}>
            <Simge ad="geri" boyut={28} kalinlik={1.9} />
            <span>{t("Undo line")}</span>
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



  .anlatim,
  .rehber-notu p {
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

  .rehber-notu {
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

  .rehber-notu p {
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


    .anlatim,
    .rehber-notu p {
      font-size: 19px;
    }

    .bekleme-suresi {
      font-size: 54px;
    }

    .mola p {
      font-size: 17px;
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

  video.gizli {
    opacity: 0;
  }

  .ses-sahnesi {
    position: absolute;
    z-index: -1;
    inset: 0 0 -24px;
    display: grid;
    place-items: center;
    padding-bottom: 12%;
    background:
      radial-gradient(70% 50% at 50% 42%, #2f2647 0%, transparent 70%),
      linear-gradient(180deg, #0b0911 0%, #17131f 100%);
  }

  .kartlar {
    display: flex;
    flex-shrink: 0;
    justify-content: center;
    gap: 10px;
    padding: 6px 10px 10px;
    border-radius: 16px;
    background: rgb(12 10 17 / 62%);
    color: var(--kamera-yazi);
    --ikincil: var(--kamera-ikincil);
  }

  .altigram {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 14px;
    padding: 10px 14px;
    border-radius: 16px;
    background: rgb(12 10 17 / 66%);
    color: var(--kamera-yazi);
    --vurgu: var(--kamera-vurgu);
    --vurgu-yazi: var(--kamera-vurgu);
    --kagit: var(--kamera-plaka);
    --cizgi: var(--kamera-cizgi);
  }

  .altigram-ad {
    display: grid;
    gap: 2px;
    max-width: 170px;
  }

  .altigram-ad .hanzi {
    color: var(--kamera-vurgu);
    font-size: 30px;
    line-height: 1;
  }

  .altigram-ad b {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.3;
  }

  .semboller {
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    justify-content: center;
    gap: 7px;
    max-width: 560px;
  }

  .semboller li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 6px 12px;
    border: 1px solid rgb(227 194 127 / 40%);
    border-radius: 99px;
    background: rgb(12 10 17 / 70%);
    color: var(--kamera-vurgu);
    font-size: 15px;
    font-weight: 680;
  }

  .sayfa .h2 {
    font-size: clamp(26px, 7.2vw, 34px);
  }
</style>
