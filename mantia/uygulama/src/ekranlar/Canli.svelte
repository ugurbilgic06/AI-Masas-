<script lang="ts">
  // Canlı okuma: kamera (ya da sesli okumada gece göğü), rehberin altyazısı, kartlar ve I Ching çizgileri; altta hazırlık,
  // mola ya da okuma sayfası. Rehber yorumu bölüm bölüm anlatır: sahnede avucun ya da fincanın fotoğrafı, kartlar, altıgram,
  // haritanın çarkı ya da sayılar (anlatılan yer aydınlık), alt sayfada o anki bölüm durur.
  import { t } from "../dil/dil";
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade, fly } from "svelte/transition";
  import type { Okuma } from "../okuma/motor.svelte";
  import { benimHaritam } from "../cekirdek/uygulama.svelte";
  import { saat } from "../cekirdek/yardimci";
  import { altigramYeri } from "../okuma/dayanak";
  import { altigramSimgesi } from "../okuma/iching";
  import { fincanMi } from "../okuma/turler";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Zamanlayicilar from "../tasarim/bilesenler/Zamanlayicilar.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import TarotKarti, { kartYazilari } from "../tasarim/bilesenler/TarotKarti.svelte";
  import { sigdir } from "../tasarim/sigdir";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";
  import NetFotograf from "../tasarim/bilesenler/NetFotograf.svelte";
  import YorumKarti from "../tasarim/bilesenler/YorumKarti.svelte";
  import YorumSahnesi from "../tasarim/bilesenler/YorumSahnesi.svelte";

  let { d }: { d: Okuma } = $props();

  // Bu okumanın rehberi: okuma boyunca değişmez (devam eden okumada öncekiyle aynı).
  const rehber = $derived(d.rehber);
  const tur = $derived(d.tur);

  let video: HTMLVideoElement;
  const isikIyi = $derived(d.isik !== null && d.isik >= 50);
  const ses = $derived(Math.min(1, Math.max(0, d.sesDuzeyi)));
  const baglaniyor = $derived(d.hal === "baglaniyor");
  const konusuyor = $derived(d.alt === "konusuyor");
  const gecis = $derived(prefersReducedMotion.current ? 0 : 140);
  const kalanDakika = $derived(Math.ceil(Math.max(0, d.kalan) / 60));

  // Rehberin yorumu: önce hazırlanır, sonra bölüm bölüm anlatılır.
  const bolum = $derived(d.bolumler.at(-1) ?? null);
  const yaziyor = $derived(d.yorumHali === "yaziliyor" && !konusuyor && !baglaniyor);
  /** Sesli sahnede çizim var: çekilen kartlar ve atılan altıgram baştan, harita ve sayılar rehber katılınca. */
  const cizimli = $derived(tur.kamera ? d.sesli : d.basladi && !!benimHaritam());
  /** Kendi destesi ve paraları: anlatılan kart ya da çizgi küçük resimde de parlar. */
  const cizgiYeri = $derived(altigramYeri(bolum?.yer));

  // Avuç ve fincan: rehber bakarken çekilen fotoğraf durur, kişi elini ya da fincanı indirebilir. Yorum bitince, yeniden
  // çekilirken ya da kişi isteyince canlı görüntüye dönülür. Fotoğraf okunamadıysa da: el ya da fincan yeniden kadraja girsin.
  let gizlenenFoto = $state<string | null>(null);
  const fotoGoster = $derived(
    !!d.foto && d.foto !== gizlenenFoto && d.kameraAcik && !d.yakinSayim && (d.yorumHali === "yaziliyor" || (d.yorumHali === "anlatiyor" && bolum?.tip !== "son")),
  );

  function bakiyorYazisi() {
    if (tur.id === "el") return t("{0} is studying your palm", rehber.ad);
    if (tur.id === "sayi") return t("{0} is working through your numbers", rehber.ad);
    if (tur.id === "tarot") return t("{0} is studying your cards", rehber.ad);
    if (tur.id === "iching") return t("{0} is studying your hexagram", rehber.ad);
    if (fincanMi(tur.id)) return t("{0} is studying your cup", rehber.ad);
    return t("{0} is studying your chart", rehber.ad);
  }

  const durumYazisi = $derived.by(() => {
    if (baglaniyor) return t("Reconnecting");
    if (konusuyor) return t("{0} is speaking", rehber.ad);
    if (yaziyor) return bakiyorYazisi();
    if (d.alt === "bakiyor") return t("{0} is looking", rehber.ad);
    if (!d.mikrofonAcik) return t("Your mic is off");
    return t("{0} is listening", rehber.ad);
  });

  const kadraj = $derived.by(() => {
    if (d.sesli && tur.kamera) return { baslik: t("A quiet place"), metin: tur.id === "tarot" ? t("Mantia drew your cards. Your guide will turn them over with you.") : t("Mantia threw the coins for you. Your guide will read the hexagram with you.") };
    if (tur.id === "kahve") return { baslik: t("Cup and saucer in view"), metin: t("Lean the phone so the camera looks into the cup. Light from the front, not behind.") };
    if (tur.id === "cay") return { baslik: t("Your cup in view"), metin: t("A light-colored cup on a plain surface works best. Hold the handle toward you.") };
    if (tur.id === "tarot") return { baslik: t("Cards on a plain surface"), metin: t("Keep your cards face down until your guide asks you to turn one over.") };
    if (tur.id === "iching") return { baslik: t("Coins on a flat surface"), metin: t("Throw all three coins, let them settle, then hold still so your guide can see them.") };
    if (tur.id === "el") return { baslik: t("Your open palm in view"), metin: t("Show the hand you write with, fingers slightly apart, so that it fills the picture. Light from the front, not behind.") };
    if (tur.id === "sayi") return { baslik: t("A quiet place"), metin: t("This one is a voice conversation. Your guide already has your numbers.") };
    return { baslik: t("A quiet place"), metin: t("This one is a voice conversation. Turn the camera on anytime to show something.") };
  });

  const ipucu = $derived.by(() => {
    if (fincanMi(tur.id)) {
      if (d.yorumHali) return t("Got your photo. You can put the cup down now.");
      if (d.fincanHazir) return t("Hold the cup so the camera looks right into it. The photo takes itself, or tap {0}.", t("Closer look"));
      return t("Drink up, turn the cup over on its saucer and let it rest. When it's ready, hold it up and tap {0}.", t("Closer look"));
    }
    if (tur.id === "tarot" && d.sesli) return t("Your guide turns the cards over one by one. Cut in whenever you like.");
    if (tur.id === "tarot") return d.kartlar.length >= (d.kartlar[0]?.pozisyon === "guidance" ? 1 : 3) ? t("Ask about any card, or what they say together.") : t("Turn your next card over and hold it up.");
    if (tur.id === "iching") return d.altigram ? t("Ask what the hexagram means for your question.") : t("Throw the coins and show them. Line {0} of 6.", d.cizgiler.length + 1);
    if (tur.id === "el") return d.yorumHali ? t("Got your photo. You can lower your hand now.") : t("Hold your open palm up to the camera. The photo takes itself.");
    if (tur.id === "sayi") return t("Ask about this year, love, work or a decision, or just let your guide walk you through your core numbers.");
    return t("Ask anything about your chart, a relationship, timing or today's sky.");
  });

  const sayimYazisi = $derived(tur.id === "tarot" ? t("Hold the card closer") : tur.id === "iching" ? t("Hold still over the coins") : tur.id === "el" ? t("Hold your open palm steady") : fincanMi(tur.id) ? t("Keep the inside of the cup facing the camera") : t("Bring it closer to the camera"));

  /** Yorum bitince rehber öteki eli ya da tabağı da görebileceğini söyler. */
  const yakinYazisi = $derived(d.ozet && tur.id === "el" ? t("Other hand") : d.ozet && tur.id === "kahve" ? t("Saucer") : t("Closer look"));

  // Kahve falında fincanın soğuması için öneri (zamanlayıcı yoksa ve okuma başlamamışsa).
  const oneri = $derived(tur.id === "kahve" && !d.zamanlayicilar.length && !d.semboller.length && !d.yorumHali && !d.fincanHazir ? { dk: 5, etiket: t("Cup cooling") } : null);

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
    if (konusuyor) d.sozunuKes();
    else d.mikrofonDegistir();
  }

  // Android WebView, görüntü gelene kadar videonun yerine dev bir oynat simgesi çizer; saydam kapak bunu önler.
  const SAYDAM = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

  onMount(() => {
    void d.hazirla(video);
  });
</script>

<div class="canli">
  <div class={["vizor", { sesli: !d.kameraAcik }]}>
    <video bind:this={video} poster={SAYDAM} playsinline muted autoplay class={{ ayna: d.ayna, gizli: !d.kameraAcik }} aria-label={t("Live camera preview")}></video>

    {#if fotoGoster && d.foto}
      <div class="net-foto" transition:fade={{ duration: gecis }}>
        <NetFotograf foto={d.foto} aciklama={tur.id === "el" ? t("Your palm photo") : t("Your cup photo")} ayna={d.ayna} taraniyor={d.yorumHali === "yaziliyor"} yer={d.fotoYeri} />
      </div>
    {/if}

    {#if !d.kameraAcik}
      <div class={["ses-sahnesi", { cizimli, altyazisiz: !d.basladi }]} aria-hidden={!tur.kamera}>
        <Yildizlar adet={70} tohum={5} />
        {#if cizimli}
          <div class="cizim" in:fade={{ duration: gecis * 3 }}><YorumSahnesi {d} {bolum} {yaziyor} /></div>
        {:else}
          <RehberYuzu {rehber} boyut={112} {konusuyor} />
        {/if}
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
        {#if fotoGoster}
          <button class="kamera-dugme" aria-label={t("Back to the live camera")} onclick={() => (gizlenenFoto = d.foto)}>
            <Simge ad="kamera" boyut={26} />
          </button>
        {:else if d.kameraAcik}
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

      {#if !d.kameraAcik}
        <!-- Kartlar, altıgram, çark ve sayılar sahnede durur. -->
      {:else if tur.id === "tarot" && d.kartlar.length}
        <div class="kartlar" aria-label={t("Your cards")} {@attach kartYazilari}>
          {#each d.kartlar as k, i (i)}
            <div in:fly={{ y: 16, duration: gecis * 2 }}>
              <TarotKarti kart={k} boyut="kucuk" kapali={!d.acikMi(k.kart)} hal={!bolum?.kart ? null : bolum.kart === "hepsi" || bolum.kart === k.kart ? "parlak" : "sonuk"} />
            </div>
          {/each}
        </div>
      {:else if tur.id === "iching" && d.cizgiler.length}
        <div class="altigram" aria-live="polite">
          <AltigramCizimi cizgiler={d.cizgiler} genislik={92} vurgu={typeof cizgiYeri === "number" ? cizgiYeri : null} />
          {#if d.altigram}
            <div class="altigram-ad" {@attach sigdir("b")}>
              <span class="hanzi">{altigramSimgesi(d.altigram.no)}</span>
              <b>{d.altigram.no}. {t(d.altigram.ad)}</b>
            </div>
          {/if}
        </div>
      {:else if d.semboller.length && !d.bolumler.length}
        <ul class="semboller" aria-label={t("Symbols found")}>
          {#each d.semboller.slice(-4) as s, i (s.ad + i)}
            <li in:fly={{ y: 12, duration: gecis * 2 }}><Simge ad="yildiz" boyut={14} kalinlik={2} />{s.ad}</li>
          {/each}
        </ul>
      {/if}

      {#if d.yakinSayim > 0}
        <div class="yakin-sayim" role="status" transition:fade={{ duration: gecis }}>
          <span class="sayim mono">{d.yakinSayim}</span>
          <span class="sayim-metin">{sayimYazisi}</span>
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
        <h1 class="h2">{d.devamMi ? t("Welcome back") : t("Get ready")}</h1>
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
        <button class="dugme ana-dugme" data-okuma-baslat disabled={d.hal !== "hazirlik"} onclick={() => d.rehberiCagir()}>
          {#if baglaniyor}
            <Dalga hal="baglaniyor" />
            {t("{0} is joining…", rehber.ad)}
          {:else}
            <RehberYuzu {rehber} boyut={32} />
            {d.devamMi ? t("Continue with {0}", rehber.ad) : t("Call {0}", rehber.ad)}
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
          {#if d.molaNedeni === "arka_plan"}
            <p>{t("You left the app, so I paused your guide and your minutes. Tap Continue to pick up where you left off.")}</p>
          {:else}
            <p>{t("You've been quiet for a while, so I paused your guide. Speak or tap Continue to pick up where you left off.")}</p>
          {/if}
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
          <div class={["durum", { yaziyor, kapali: !d.mikrofonAcik && !konusuyor && !yaziyor }]} role="status">
            <RehberYuzu {rehber} boyut={34} {konusuyor} />
            <Dalga hal={d.hal === "baglaniyor" ? "baglaniyor" : yaziyor ? "bakiyor" : d.alt} />
            <span>{durumYazisi}</span>
          </div>
        </div>

        <div class="yorum-alani">
          {#if d.not}
            <div class="rehber-notu" aria-live="polite">
              <div class="not-baslik"><Simge ad="kalem" boyut={18} />{t("{0}'s note", rehber.ad)}</div>
              <p>{d.not}</p>
            </div>
          {:else if bolum}
            {#key bolum}
              <div in:fade={{ duration: gecis * 2 }}><YorumKarti tur={tur.id} {bolum} cizgiler={d.cizgiler} foto={d.foto} kutu={d.fotoYeri && "kutu" in d.fotoYeri ? d.fotoYeri.kutu : null} kaydedildi={!!d.ozet} /></div>
            {/key}
          {:else}
            <p class="anlatim">{ipucu}</p>
          {/if}
        </div>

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
          <Simge ad={konusuyor ? "dur" : d.mikrofonAcik ? "mik" : "mik-kapali"} boyut={24} kalinlik={1.9} />
          <span>{konusuyor ? t("Interrupt") : d.mikrofonAcik ? t("Listening") : t("Mic off")}</span>
        </button>

        {#if d.kameraAcik}
          <button class="kumanda-dugme" disabled={d.hal !== "canli" || d.yakinSayim > 0} onclick={() => d.yakindanBak()}>
            <Simge ad="yakin" boyut={24} kalinlik={1.9} />
            <span>{yakinYazisi}</span>
          </button>
        {:else if !d.ozet}
          <button class="kumanda-dugme" disabled={d.hal === "bitti"} onclick={() => d.kameraAc()}>
            <Simge ad="kamera" boyut={24} kalinlik={1.9} />
            <span>{t("Show something")}</span>
          </button>
        {/if}

        {#if d.ozet}
          <button class="kumanda-dugme tamamla" onclick={bitir}>
            <Simge ad="tamam" boyut={24} kalinlik={2.1} />
            <span>{t("Finish")}</span>
          </button>
        {:else if tur.id === "iching" && d.cizgiler.length && !d.altigram}
          <button class="kumanda-dugme" onclick={() => d.cizgiGeriAl()}>
            <Simge ad="geri" boyut={24} kalinlik={1.9} />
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
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--kamera);
  color: var(--kamera-yazi);
  --canli-kenar: clamp(0.9375rem, 5.13vw, 2rem);
}

.vizor {
  position: relative;
  isolation: isolate;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  --odak: var(--kamera-vurgu);
  /* Görüntü yandaki sistem şeridinin altına uzar, düğmeler ve yazılar uzamaz. */
  --yan-sol: var(--sol);
  --yan-sag: var(--sag);
}

video,
.net-foto {
  position: absolute;
  inset: 0 auto auto 0;
  width: 100%;
  max-width: none;
  height: calc(100% + 1.75rem);
}

video {
  z-index: -2;
  background: var(--kamera);
  object-fit: cover;
  object-position: center;
}

video.ayna {
  transform: scaleX(-1);
}

.net-foto {
  z-index: -1;
}

video.gizli {
  opacity: 0;
}

.ses-sahnesi {
  position: absolute;
  z-index: -1;
  inset: 0 0 -1.75rem;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding-bottom: 10%;
  background: var(--ses-sahne);
}

.ses-sahnesi::before,
.ses-sahnesi::after {
  position: absolute;
  top: 45%;
  left: 50%;
  width: 11.75rem;
  height: 11.75rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.ses-sahnesi::after {
  width: 16.5rem;
  height: 16.5rem;
  opacity: 0.45;
}

/* Çark, sayılar, kartlar ya da altıgram: üst düğmelerle altyazının arasında, ikisine de değmeden. */
.ses-sahnesi.cizimli {
  padding: calc(var(--ust) + 4.125rem) var(--yan-sag) 9.5rem var(--yan-sol);
}

/* Rehber katılmadan altyazı yoktur, çizim onun yerini de kullanır. */
.ses-sahnesi.cizimli.altyazisiz {
  padding-bottom: 3rem;
}

.cizimli::before,
.cizimli::after {
  content: none;
}

/* Yıldızlar çizimin altında kalır. */
.cizim {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.flas {
  position: absolute;
  z-index: -1;
  inset: 0 0 -1.75rem;
  background: var(--flas);
  pointer-events: none;
}

.kamera-ust {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: calc(var(--ust) + 0.75rem) calc(0.875rem + var(--yan-sag)) 0.5rem calc(0.875rem + var(--yan-sol));
}

.plakalar,
.kamera-dugmeleri {
  display: flex;
  align-items: center;
  gap: 0.4375rem;
}

.plakalar {
  flex: 1 1 auto;
  flex-wrap: wrap;
  min-width: 0;
  row-gap: 0.375rem;
}

.plaka {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 2.375rem;
  padding: 0.5rem 0.6875rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 99px;
  background: var(--kamera-plaka);
  color: var(--kamera-yazi);
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.2;
  text-wrap: balance;
}

.plaka span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.sure {
  color: var(--kamera-vurgu);
  font-size: 1rem;
  font-weight: 720;
  white-space: nowrap;
}

.sure.son {
  border-color: var(--kamera-zaman);
  background: var(--kamera-tehlike);
  color: var(--kamera-yazi);
}

.kamera-dugmeleri {
  flex: none;
}

.kamera-dugme {
  display: inline-grid;
  flex: 0 0 50px;
  place-items: center;
  width: 50px;
  height: 50px;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 50%;
  background: var(--kamera-plaka);
  color: var(--kamera-yazi);
}

.kamera-dugme:not(:disabled):active {
  background: var(--gok-yuzey);
  transform: scale(0.94);
  opacity: 1;
}

.kamera-orta {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0.25rem calc(0.875rem + var(--yan-sag)) 0.875rem calc(0.875rem + var(--yan-sol));
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.uyari {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.625rem;
  width: fit-content;
  max-width: min(100%, 32.5rem);
  max-height: 40%;
  overflow: auto;
  padding: 0.75rem 0.9375rem;
  border: 1px solid var(--kamera-vurgu);
  border-radius: 0.9375rem;
  background: var(--kamera-plaka);
  color: var(--kamera-zaman);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.4;
}

.uyari span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.kartlar,
.altigram {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: center;
  gap: 0.75rem;
  max-width: 100%;
  max-height: 46%;
  overflow: auto;
  padding: 0.625rem 0.8125rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 1.125rem;
  background: var(--kamera-kart);
  color: var(--kamera-yazi);
  --ikincil: var(--kamera-ikincil);
  --vurgu: var(--kamera-vurgu);
  --vurgu-yazi: var(--kamera-vurgu);
  --kagit: var(--kamera-plaka);
  --cizgi: var(--kamera-cizgi);
  --sinir: var(--kamera-cizgi);
}

.kartlar > div {
  flex: 0 1 6.5rem;
  min-width: 0;
}

.altigram {
  align-items: center;
  gap: 0.875rem;
}

.altigram-ad {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
  max-width: 11rem;
  overflow-wrap: anywhere;
}

.altigram-ad .hanzi {
  color: var(--kamera-vurgu);
  font-size: 1.875rem;
  line-height: 1;
}

.altigram-ad b {
  font-size: 1rem;
  font-weight: 680;
  line-height: 1.3;
}

.semboller {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4375rem;
  max-width: min(100%, 35rem);
  max-height: 32%;
  overflow: auto;
}

.semboller li {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 2.125rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--kamera-halka);
  border-radius: 99px;
  background: var(--kamera-kart);
  color: var(--kamera-vurgu);
  font-size: 0.9375rem;
  font-weight: 640;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.yakin-sayim {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 0.8125rem;
  width: fit-content;
  max-width: min(100%, 32rem);
  margin-top: auto;
  padding: 0.625rem 1.125rem 0.625rem 0.625rem;
  border: 1px solid var(--kamera-halka);
  border-radius: 1.625rem;
  background: var(--altyazi);
  box-shadow: var(--altyazi-golge);
}

.sayim {
  display: grid;
  flex: 0 0 3.75rem;
  place-items: center;
  width: 3.75rem;
  height: 3.75rem;
  border: 2px solid var(--kamera-vurgu);
  border-radius: 50%;
  background: var(--kamera-plaka);
  color: var(--kamera-vurgu);
  font-size: 2.25rem;
  font-weight: 660;
  line-height: 1;
}

.sayim-metin {
  min-width: 0;
  color: var(--kamera-yazi);
  font-size: clamp(1.0625rem, 4.6vw, 1.375rem);
  font-weight: 650;
  line-height: 1.3;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.altyazi {
  flex: 0 1 auto;
  width: fit-content;
  max-width: min(100%, 40rem);
  min-height: 3rem;
  max-height: 42%;
  margin-top: auto;
  overflow-y: auto;
  padding: 0.625rem 0.875rem 0.6875rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 1rem;
  background: var(--altyazi);
  box-shadow: var(--altyazi-golge);
  color: var(--kamera-yazi);
  font-size: clamp(1.0625rem, 4.6vw, 1.375rem);
  font-weight: 550;
  line-height: 1.4;
  letter-spacing: -0.008em;
  text-wrap: pretty;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
  -webkit-user-select: text;
  user-select: text;
}

.altyazi-etiket {
  margin-inline-end: 0.4375rem;
  color: var(--altyazi-etiket);
  font-weight: 750;
}

.sayfa {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-height: min(52%, calc(100% - var(--ust) - 15rem));
  min-height: 0;
  overflow: hidden;
  padding: 0 var(--sag) calc(0.875rem + var(--alt)) var(--sol);
  border-top: 1px solid var(--cizgi);
  border-radius: 1.75rem 1.75rem 0 0;
  background: var(--panel-isik);
  color: var(--murekkep);
}

.sayfa.hazirlik,
.sayfa.bekliyor {
  max-height: min(59%, calc(100% - var(--ust) - 13rem));
}

.sayfa-icerik,
.alt-eylem,
.kumanda {
  width: min(100%, 43rem);
}

.sayfa-icerik {
  flex: 0 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 1rem var(--canli-kenar) 0.25rem;
  overscroll-behavior-y: contain;
  scroll-padding-block: 0.5rem;
  scrollbar-width: thin;
}

.alt-eylem {
  flex: 0 0 auto;
  padding: 0.875rem var(--canli-kenar) 0;
}

.ana-dugme {
  min-height: 3.875rem;
  border-radius: 1.25rem;
  font-size: 1.1875rem;
  font-weight: 730;
}

.kontroller {
  margin-top: 0.625rem;
}

.kontroller li {
  display: flex;
  align-items: center;
  gap: 0.8125rem;
  min-height: 3.5rem;
  padding: 0.5625rem 0;
}

.kontroller li + li {
  border-top: 1px solid var(--cizgi);
}

.kontrol-simge {
  display: grid;
  flex: 0 0 2.5rem;
  place-items: center;
  height: 2.5rem;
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
  font-size: 1.0625rem;
  font-weight: 670;
  line-height: 1.3;
}

.kontrol-metin p {
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.45;
  text-wrap: pretty;
}

.kontroller .kadraj {
  align-items: flex-start;
  padding: 0.8125rem 0 0;
}

.kadraj .kontrol-metin {
  padding-top: 0.125rem;
}

.dogru {
  color: var(--basari);
}

.ses-cubugu {
  width: min(100%, 12rem);
  height: 0.375rem;
  overflow: hidden;
  margin-top: 0.5rem;
  border-radius: 99px;
  background: var(--cizgi);
}

.ses-cubugu span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--basari);
}

.sure-notu {
  margin-top: 0.625rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
  text-align: center;
  text-wrap: balance;
}

.sure-notu strong {
  color: var(--murekkep);
  font-weight: 680;
}

.mola {
  padding-top: 1.5rem;
  text-align: center;
}

.bekleme-baslik {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5625rem;
  color: var(--vurgu-yazi);
  font-size: 1.125rem;
  font-weight: 680;
  line-height: 1.3;
}

.bekleme-suresi {
  margin: 0.5rem 0 0.75rem;
  color: var(--murekkep);
  font-size: clamp(3.375rem, 15.2vw, 5.25rem);
  font-weight: 570;
  line-height: 1.05;
  letter-spacing: -0.045em;
  overflow-wrap: anywhere;
}

.mola p {
  max-width: 30rem;
  margin: 0.75rem auto 0;
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.mola-simge {
  display: grid;
  place-items: center;
  width: 3.625rem;
  height: 3.625rem;
  margin: 0 auto 0.875rem;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 50%;
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.mola-eylem {
  display: grid;
  gap: 0.25rem;
  padding-top: 1rem;
}

.mola-eylem .bitir {
  width: 100%;
  min-height: 3rem;
  color: var(--ikincil);
}

.durum-satir {
  display: flex;
  align-items: center;
  min-height: 2.625rem;
  padding-inline: 0.25rem;
}

.durum {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  color: var(--vurgu-yazi);
  font-size: 1.0625rem;
  font-weight: 690;
  line-height: 1.3;
}

.durum > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.sayfa:has(.dinliyor) .durum:not(.yaziyor) {
  color: var(--basari);
}

.durum.kapali {
  color: var(--ikincil);
}

.anlatim,
.rehber-notu p {
  font-size: clamp(1.0625rem, 4.4vw, 1.25rem);
  font-weight: 480;
  line-height: 1.45;
  letter-spacing: -0.008em;
  overflow-wrap: anywhere;
  text-wrap: pretty;
}

.anlatim {
  margin-top: 0.5rem;
}

/* Bölümler değişirken kamera görüntüsü zıplamasın. */
.yorum-alani {
  min-height: 8.25rem;
}

.rehber-notu {
  margin-top: 0.8125rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--cizgi);
  border-inline-start: 3px solid var(--vurgu-sinir);
  border-radius: 0.375rem 1rem 1rem 0.375rem;
  background: var(--sicak-kart);
}

.not-baslik {
  display: flex;
  align-items: center;
  gap: 0.4375rem;
  margin-bottom: 0.3125rem;
  color: var(--vurgu-yazi);
  font-size: 1rem;
  font-weight: 680;
}

.rehber-notu p {
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 480;
  white-space: pre-line;
}

.oneri {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
  margin-top: 0.75rem;
}

.oneri button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4375rem;
  min-height: 2.75rem;
  padding: 0.375rem 0.625rem;
  border: 1px solid var(--sinir);
  border-radius: 1rem;
  background: var(--beyaz);
  color: var(--murekkep);
  font-size: 0.9375rem;
  font-weight: 640;
  line-height: 1.3;
  text-align: center;
  text-wrap: balance;
}

.oneri .zaman-kur {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.kumanda {
  display: flex;
  flex: 0 0 auto;
  gap: 0.625rem;
  padding: 0.75rem var(--canli-kenar) 0;
}

.kumanda-dugme {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-width: 44px;
  min-height: 4rem;
  padding: 0.5rem 0.375rem;
  border: 1px solid var(--sinir);
  border-radius: 1.25rem;
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 680;
  line-height: 1.2;
  text-align: center;
  text-wrap: balance;
}

/* Üç düğme yan yana gelince uzun adlar (ör. Türkçe) en çok iki satır tutsun. */
.kumanda:has(> :nth-child(3)) .kumanda-dugme {
  font-size: 0.9375rem;
}

.kumanda-dugme.dinliyor {
  border-color: var(--basari);
  background: var(--basari-zemin);
  color: var(--basari);
}

.kumanda-dugme.sessiz {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.kumanda-dugme.konusuyor {
  border-color: var(--vurgu-sinir);
  color: var(--vurgu-yazi);
}

.kumanda-dugme.tamamla {
  border-color: var(--vurgu-sinir);
  background: var(--eylem-isik);
  color: var(--ters);
}

.kumanda-dugme.konusuyor span {
  color: var(--murekkep);
}

.oneri button:disabled,
.kumanda-dugme:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  box-shadow: none;
  color: var(--pasif-yazi);
}

@media (max-width: 370px) {
  .kamera-ust {
    gap: 0.375rem;
    padding-right: calc(0.625rem + var(--yan-sag));
    padding-left: calc(0.625rem + var(--yan-sol));
  }

  .kamera-dugmeleri,
  .plakalar {
    gap: 0.3125rem;
  }

  .plaka {
    gap: 0.25rem;
    padding-inline: 0.5625rem;
    font-size: 0.875rem;
  }

  .sure {
    font-size: 1rem;
  }

  .kamera-dugme {
    flex-basis: 46px;
    width: 46px;
    height: 46px;
  }

  .kumanda {
    gap: 0.4375rem;
  }

  .durum {
    gap: 0.5625rem;
  }
}

@media (max-height: 720px) and (orientation: portrait) {
  .sayfa,
  .sayfa.hazirlik,
  .sayfa.bekliyor {
    max-height: min(59%, calc(100% - var(--ust) - 11.5rem));
    padding-bottom: calc(0.625rem + var(--alt));
  }

  .sayfa-icerik {
    padding-top: 0.9375rem;
  }

  .kontroller {
    margin-top: 0.375rem;
  }

  .kontroller li {
    min-height: 3.125rem;
    padding-block: 0.375rem;
  }

  .alt-eylem,
  .kumanda {
    padding-top: 0.625rem;
  }

  .kumanda-dugme {
    min-height: 3.75rem;
    padding-block: 0.4375rem;
  }

  .sure-notu {
    margin-top: 0.4375rem;
  }

  .anlatim {
    margin-top: 0.375rem;
  }

  .bekleme-suresi {
    font-size: 3.125rem;
  }

  .yorum-alani {
    min-height: 6.25rem;
  }
}

@media (orientation: landscape) and (max-height: 620px) {
  .canli {
    flex-direction: row;
    --canli-kenar: 1rem;
  }

  video {
    width: calc(100% + 1.5rem);
    height: 100%;
  }

  .flas,
  .ses-sahnesi {
    inset: 0 -1.5rem 0 0;
  }

  .net-foto {
    width: calc(100% + 1.5rem);
    height: 100%;
  }

  .ses-sahnesi.cizimli {
    padding: calc(var(--ust) + 3.5rem) 1.5rem 6rem var(--sol);
  }

  .yorum-alani {
    min-height: 0;
  }

  .vizor {
    padding-left: var(--sol);
    padding-bottom: var(--alt);
    --yan-sol: 0px;
    --yan-sag: 0px;
  }

  .kamera-ust {
    flex-wrap: wrap;
    padding: calc(0.4375rem + var(--ust)) 0.625rem 0.25rem;
  }

  .plakalar {
    flex: 1 1 7.5rem;
  }

  .plaka {
    min-height: 2.125rem;
    padding: 0.375rem 0.5rem;
    font-size: 0.875rem;
  }

  .kamera-dugme {
    flex-basis: 44px;
    width: 44px;
    height: 44px;
  }

  .sayfa,
  .sayfa.hazirlik,
  .sayfa.bekliyor {
    width: 48%;
    height: 100%;
    max-height: 100%;
    padding: var(--ust) var(--sag) calc(0.5625rem + var(--alt)) 0;
    border-radius: 1.5rem 0 0 1.5rem;
  }

  .sayfa-icerik {
    flex: 1 1 auto;
    padding-top: 0.9375rem;
  }

  .alt-eylem,
  .kumanda {
    padding-top: 0.5rem;
  }

  .kumanda-dugme {
    min-height: 3.5rem;
    padding-block: 0.375rem;
  }

  .ana-dugme {
    min-height: 3.25rem;
    padding-block: 0.625rem;
  }

  .bekleme-suresi {
    font-size: 3rem;
  }

  .altyazi {
    max-height: 50%;
    font-size: 1.0625rem;
  }
}

@media (min-width: 700px) and (min-height: 700px) {
  .kumanda-dugme {
    min-height: 4.75rem;
  }

  .kamera-ust {
    padding-right: calc(1.5rem + var(--yan-sag));
    padding-left: calc(1.5rem + var(--yan-sol));
  }
}

@media (max-height: 540px) and (orientation: portrait) {
  .sayfa,
  .sayfa.hazirlik,
  .sayfa.bekliyor {
    max-height: 60%;
    overflow-y: auto;
  }

  .sayfa-icerik {
    flex-shrink: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flas {
    opacity: 0.3;
  }
}
</style>
