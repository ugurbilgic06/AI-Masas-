<script lang="ts">
  import { onDestroy, tick } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { t, tb, kalin, dil, DILLER } from "../dil/dil";
  import { etiketAdi } from "../icerik/tipler";
  import {
    aboneMi,
    durum,
    onayVer,
    rizaGeriAl,
    rizaVar,
    aktarimOnayli,
    rizaVer,
    kayit,
    sefSec,
    profil,
    profilYaz,
  } from "../cekirdek/uygulama.svelte";
  import { SEFLER, sefBul, sefSesi } from "../icerik/sefler";
  import { KACINILANLAR, type Diyet, type Seviye } from "../icerik/profil";
  import { DIYETLER, SEVIYELER } from "../icerik/kesfet";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { adimBildir } from "../cekirdek/acilis";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import DilSecici from "../tasarim/bilesenler/DilSecici.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import serbestFoto from "../varliklar/giris.jpg";

  type Adim = 1 | 2 | 3 | 4;
  type SefId = (typeof SEFLER)[number]["id"];

  // Yaşını onaylayıp uygulamayı kapatan kaldığı yerden, şef seçiminden sürdürür.
  let adim = $state<Adim>(rizaVar() ? 3 : 1);
  let aktarim = $state(aktarimOnayli("canli"));
  let yas = $state(rizaVar());
  let yasYeri = $state<HTMLElement>();
  let baslik = $state<HTMLElement>();

  const dilAdi = $derived(DILLER.find((d) => d.kod === dil())?.ad ?? "");
  const ucretsizDk = $derived(Math.round(durum.hak_sn / 60));

  /** Sunucu yanıt verene dek ücretsiz dakika yazılmaz: önce varsayılan, sonra gerçek sayı görünmesin. */
  const taban = $derived(durum.taban_kalan_sn ?? ((durum.kalan_sn ?? 0) - (durum.paket_sn ?? 0)));
  const tamDeneme = $derived(!aboneMi() && ucretsizDk > 0 && taban >= durum.hak_sn);
  // Yapay zekâ onayı isteğe bağlı: onsuz da tarifler, dolap ve menü kullanılır. 18 yaş onayı zorunlu.
  const izinTamam = $derived(yas);

  // Rıza cümlesi tek parça çevrilir: dillerde aydınlatma metni bağlantısının yeri değişir ({0}).
  const aydinlatmaMetniBaglantisi = "\u0000";
  const riza = $derived(
    t("{0} okudum. Şefle pişirirken görüntümün ve sesimin bu amaçla yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum.", aydinlatmaMetniBaglantisi).split(aydinlatmaMetniBaglantisi),
  );

  const sef = $derived(sefBul(kayit.ayar.sef));
  const pr = $derived(profil());

  let calan = $state<string | null>(null);
  let oynatici: HTMLAudioElement | null = null;

  function sustur() {
    oynatici?.pause();
    oynatici = null;
    calan = null;
  }

  function dinle(id: string) {
    const ayni = calan === id;
    sustur();

    const adres = sefSesi(id);
    if (ayni || !adres) return;

    const a = new Audio(adres);
    oynatici = a;
    calan = id;

    const bitti = () => {
      if (oynatici === a) sustur();
    };

    a.addEventListener("ended", bitti);
    a.addEventListener("error", bitti);
    a.play().catch(bitti);
  }

  // Şef sesi yalnız Türkçe ve İngilizce kayıtlı: başka dillerde kendiliğinden çalmaz, "Sesini dinle" ile dinlenir.
  const sesDiliUyar = () => dil() === "tr" || dil() === "en";

  function sefSecVeDinle(id: SefId, istendi = false) {
    sefSec(id);
    if (istendi || sesDiliUyar()) dinle(id);
    else sustur();
  }

  function git(hedef: Adim) {
    if (hedef === adim) return;
    if (hedef > 2 && !izinTamam) return;

    if (adim === 3) sustur();
    adim = hedef;

    // Kullanıcı dokunuşunun içinde başlat; DOM güncellemesini bekleme.
    if (hedef === 3 && sesDiliUyar()) dinle(sef.id);

    void tick().then(() => {
      baslik?.focus({ preventScroll: true });
    });
  }

  function basla() {
    adimBildir("basla");
    git(2);
  }

  function kabulEt() {
    rizaVer(aktarim);
    git(3);
  }

  // İlk kutu işaretlenince ikincisi düğmenin altında kalmaz.
  $effect(() => {
    if (aktarim && !yas) yasYeri?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion.current ? "auto" : "smooth" });
  });

  function geri() {
    if (adim === 4) git(3);
    else if (adim === 3) {
      rizaGeriAl();
      git(2);
    } else if (adim === 2) git(1);
  }

  function diyetSec(d: Diyet | null) {
    profilYaz({ ...pr, diyet: d ?? undefined });
  }

  function seviyeSec(s: Seviye) {
    profilYaz({ ...pr, seviye: pr.seviye === s ? undefined : s });
  }

  function kacinDegistir(a: string) {
    const v = pr.kacin ?? [];
    profilYaz({
      ...pr,
      kacin: v.includes(a) ? v.filter((x) => x !== a) : [...v, a],
    });
  }

  // Tek sekme durağı; yön tuşları grubun içinde seçimi taşır.
  function radyoGez(e: KeyboardEvent) {
    const dugme = e.currentTarget as HTMLButtonElement;
    const grup = dugme.closest('[role="radiogroup"]');
    if (!grup) return;

    const radyolar = Array.from(
      grup.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'),
    );
    const sira = radyolar.indexOf(dugme);
    if (sira < 0) return;

    const rtl = getComputedStyle(grup).direction === "rtl";
    let hedef: number;

    switch (e.key) {
      case "ArrowDown":
        hedef = sira + 1;
        break;
      case "ArrowUp":
        hedef = sira - 1;
        break;
      case "ArrowRight":
        hedef = sira + (rtl ? -1 : 1);
        break;
      case "ArrowLeft":
        hedef = sira + (rtl ? 1 : -1);
        break;
      case "Home":
        hedef = 0;
        break;
      case "End":
        hedef = radyolar.length - 1;
        break;
      default:
        return;
    }

    e.preventDefault();
    const yeni = radyolar[(hedef + radyolar.length) % radyolar.length];
    if (!yeni) return;

    yeni.focus();
    if (yeni.getAttribute("aria-checked") !== "true") yeni.click();
  }

  onDestroy(sustur);
</script>

{#key adim}
  <div
    class={[
      "ekran",
      "onay",
      {
        giris: adim === 1,
        izin: adim === 2,
        tanisma: adim === 3,
        mutfak: adim === 4,
        hareketsiz: prefersReducedMotion.current,
      },
    ]}
  >
    {#if adim === 1}
      <header class="giris-basligi">
        <h1 class="marka">Sofrat<span>o<svg viewBox="0 0 22 13" aria-hidden="true"><path d="M9 12C2 12 0 7 1 2C7 2 10 5 9 12ZM10 12C10 5 15 1 22 1C21 8 17 12 10 12Z" /></svg></span></h1>
        <DilSecici sade />
      </header>
    {:else}
      <header class="ust-cubuk">
        <button
          type="button"
          class="ikon-dugme geri"
          onclick={geri}
          aria-label={t("Geri")}
        >
          <Simge ad="geri" boyut={24} />
        </button>

        <span class="etiket">
          {#if adim === 2}
            {t("Başlamadan önce")}
          {:else if adim === 3}
            {t("Şefle tanış")}
          {:else}
            {t("Son adım")}
          {/if}
        </span>

        <span
          class="adimlar"
          role="img"
          aria-label={t("{0}. adım, toplam {1} adım", adim - 1, 3)}
        >
          {#each [1, 2, 3] as n (n)}
            <i
              class={[{ simdi: n === adim - 1, tamamlandi: n < adim - 1 }]}
              aria-hidden="true"
            ></i>
          {/each}
        </span>
      </header>
    {/if}

    <div class="akis">
      {#if adim === 1}
        <div class="foto">
          <img src={serbestFoto} alt="" draggable="false" />
          <span class="etk">
            <span class="nokta" aria-hidden="true"></span>
            {t("Canlı şef · {0}", dilAdi)}
          </span>
        </div>

        <section class="bas">
          <h2 class="h1" tabindex="-1" bind:this={baslik}>
            {t("Telefonu tezgâha koy, şef yanında.")}
          </h2>

          <ol class="nasil">
            <li>
              <Simge ad="kamera" boyut={25} />
              <span>
                <b>{t("Telefonu tezgâha yasla.")}</b>
                <small>{t("Tencere, tava ve ellerin görünsün; ışık önden gelsin.")}</small>
              </span>
            </li>
            <li>
              <Simge ad="mik" boyut={25} />
              <span>
                <b>{t("Şefi çağır, ne pişirdiğini söyle.")}</b>
                <small>{t("Eller hamurdayken bile konuşarak sor, şef sesle yanıtlar.")}</small>
              </span>
            </li>
            <li>
              <Simge ad="zamanlayici" boyut={25} />
              <span>
                <b>{t("Şef bakar, uyarır, zamanı tutar.")}</b>
                <small>{t("Kıvamı, rengi, kızarmayı görür; beklemede zamanlayıcıyı kurar.")}</small>
              </span>
            </li>
          </ol>
        </section>
      {:else if adim === 2}
        <section class="bas">
          <h1 class="h1" tabindex="-1" bind:this={baslik}>
            {t("Görüntün ve sesin nereye gider?")}
          </h1>

          <ul class="maddeler">
            <li>
              <span class="isaret" aria-hidden="true"><Simge ad="kamera" boyut={20} /></span>
              <span>{@html tb("Şefle pişirirken kameradan <b>birkaç saniyede bir kare</b> ve <b>sesin</b>, yanıt için yapay zekâya gider: OpenRouter üzerinden Google Gemini, <b>yurt dışında</b>.")}</span>
            </li>
            <li>
              <span class="isaret" aria-hidden="true"><Simge ad="tamam" boyut={20} /></span>
              <span>{@html tb("Sofrato görüntünü ve sesini <b>kaydetmez</b>; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. Yalnız pişirme süren ve adımın, rastgele bir cihaz kimliğiyle tutulur.")}</span>
            </li>
            <li>
              <span class="isaret" aria-hidden="true"><Simge ad="yakin" boyut={20} /></span>
              <span>{t("Kamerayı tencereye ve ellerine çevir. Yüzünün görünmesi gerekmez.")}</span>
            </li>
          </ul>

          <div class="riza">
            <OnayKutusu bind:checked={aktarim}>
              {@html kalin(riza[0] ?? "")}<button
                type="button"
                class="bag satir-ici"
                onclick={(e) => {
                  e.preventDefault();
                  disAc(yasalAdres("gizlilik"));
                }}
              >{t("Aydınlatma metnini")}</button>{@html kalin(riza.slice(1).join(""))}
            </OnayKutusu>
            <div class="ayrac"></div>
            <div class="yas" bind:this={yasYeri}>
              <OnayKutusu bind:checked={yas}>{t("18 yaşından büyüğüm. Sofrato'yu yalnız yetişkinler kullanabilir.")}</OnayKutusu>
            </div>
          </div>

          <div class="guvenlik">
            <span aria-hidden="true"><Simge ad="uyari" boyut={18} /></span>
            <p>{t("Yapay zekâ hata yapabilir. Bıçakta, ocakta ve kızgın yağda dikkat senin elinde.")}</p>
          </div>

          <button
            type="button"
            class="bag kosullar"
            onclick={() => disAc(yasalAdres("kosullar"))}
          >
            {t("Kullanım koşulları")}<Simge ad="disari" boyut={14} />
          </button>
        </section>
      {:else if adim === 3}
        <section class="bas">
          <h1 id="sef-baslik" class="h1" tabindex="-1" bind:this={baslik}>
            {t("Şefini seç")}
          </h1>
          <p class="aciklama">
            {t("Tarifler aynı, anlatış farklı. Her şefin kendi sesi ve tarzı var.")}
          </p>

          <div class="selam">
            <div class="portre" aria-hidden="true">
              {#key sef.id}
                <SefYuzu
                  {sef}
                  boyut={88}
                  kemer
                  koyu
                  hareketli={!prefersReducedMotion.current}
                  konusuyor={calan === sef.id && !prefersReducedMotion.current}
                />
              {/key}
            </div>
            <p aria-live="polite" aria-atomic="true">
              {t("Merhaba, ben {0}. Birlikte pişirelim.", sef.ad)}
            </p>
          </div>

          <div class="sefler" role="radiogroup" aria-labelledby="sef-baslik">
            {#each SEFLER as s (s.id)}
              {const secili = $derived(sef.id === s.id)}
              {const konusuyor = $derived(calan === s.id)}
              <div class={["sef-karti", { secili }]}>
                <button
                  type="button"
                  class="sef-sec"
                  role="radio"
                  aria-checked={secili}
                  aria-labelledby={`sef-ad-${s.id} sef-unvan-${s.id}`}
                  aria-describedby={`sef-tarz-${s.id}`}
                  tabindex={secili ? 0 : -1}
                  onkeydown={radyoGez}
                  onclick={() => sefSecVeDinle(s.id)}
                >
                  <span class="kucuk-portre" aria-hidden="true">
                    <SefYuzu sef={s} kemer boyut={54} />
                    <span class="secim-isareti">
                      {#if secili}
                        <Simge ad="tamam" boyut={14} kalinlik={3} />
                      {/if}
                    </span>
                  </span>
                  <span class="kimlik">
                    <span id={`sef-ad-${s.id}`} class="sef-adi">{s.ad}</span>
                    <span id={`sef-unvan-${s.id}`} class="unvan">{s.unvan()}</span>
                  </span>
                </button>

                {#if sefSesi(s.id)}
                  <button
                    type="button"
                    class={["ses", { konusuyor }]}
                    aria-labelledby={`sef-ses-${s.id} sef-ad-${s.id}`}
                    onclick={() => {
                      if (konusuyor) sustur();
                      else sefSecVeDinle(s.id, true);
                    }}
                  >
                    <span class="ses-isareti" aria-hidden="true">
                      {#if konusuyor}
                        <Dalga hal="konusuyor" />
                      {:else}
                        <Simge ad="ses" boyut={18} />
                      {/if}
                    </span>
                    <span id={`sef-ses-${s.id}`}>
                      {konusuyor ? t("Durdur") : t("Sesini dinle")}
                    </span>
                  </button>
                {/if}

                <p class="tarz" id={`sef-tarz-${s.id}`}>{s.tarz()}</p>
              </div>
            {/each}
          </div>
        </section>
      {:else}
        <section class="bas">
          <h1 class="h1" tabindex="-1" bind:this={baslik}>
            {t("Mutfak profili")}
          </h1>

          <div class="sorular">
            <section class="soru">
              <div class="soru-bas">
                <span class="sayi" aria-hidden="true">{1}</span>
                <h2 id="profil-beslenme">{t("Nasıl besleniyorsun?")}</h2>
              </div>

              <div
                class="segment uclu"
                role="radiogroup"
                aria-labelledby="profil-beslenme"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={!pr.diyet}
                  class={[{ sec: !pr.diyet }]}
                  tabindex={!pr.diyet ? 0 : -1}
                  onkeydown={radyoGez}
                  onclick={() => diyetSec(null)}
                >
                  {t("Hepsi")}
                </button>
                {#each DIYETLER as d (d)}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pr.diyet === d}
                    class={[{ sec: pr.diyet === d }]}
                    tabindex={pr.diyet === d ? 0 : -1}
                    onkeydown={radyoGez}
                    onclick={() => diyetSec(d)}
                  >
                    {etiketAdi(d)}
                  </button>
                {/each}
              </div>
            </section>

            <section class="soru">
              <div class="soru-bas">
                <span class="sayi" aria-hidden="true">{2}</span>
                <h2 id="profil-seviye">{t("Mutfakta ne kadar deneyimlisin?")}</h2>
              </div>
              <p class="yardim" id="profil-seviye-yardim">
                {t("Şef anlatımını buna göre ayarlar.")}
              </p>

              <div
                class="segment uclu"
                role="radiogroup"
                aria-labelledby="profil-seviye"
                aria-describedby="profil-seviye-yardim"
              >
                {#each SEVIYELER as sv, i (sv)}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pr.seviye === sv}
                    class={[{ sec: pr.seviye === sv }]}
                    tabindex={pr.seviye === sv || (!pr.seviye && i === 0) ? 0 : -1}
                    onkeydown={radyoGez}
                    onclick={() => seviyeSec(sv)}
                  >
                    {t(sv)}
                  </button>
                {/each}
              </div>
            </section>

            <section class="soru">
              <div class="soru-bas">
                <span class="sayi" aria-hidden="true">{3}</span>
                <h2 id="profil-kacin">{t("Hangi malzemeler olmasın?")}</h2>
              </div>
              <p class="yardim" id="profil-kacin-yardim">
                {t("Bunları içeren tarifler vitrine çıkmaz; şef uyarır ve ikame önerir.")}
              </p>

              <div
                class="cipler"
                role="group"
                aria-labelledby="profil-kacin"
                aria-describedby="profil-kacin-yardim"
              >
                {#each KACINILANLAR as a (a)}
                  {const secili = $derived(!!pr.kacin?.includes(a))}
                  <button
                    type="button"
                    class={["cip", { sec: secili }]}
                    aria-pressed={secili}
                    onclick={() => kacinDegistir(a)}
                  >
                    {#if secili}
                      <span class="cip-isareti" aria-hidden="true">
                        <Simge ad="tamam" boyut={16} kalinlik={2.5} />
                      </span>
                    {/if}
                    {etiketAdi(a)}
                  </button>
                {/each}
              </div>
            </section>
          </div>

          <div class="profil-notu">
            <span aria-hidden="true"><Simge ad="kilit" boyut={18} /></span>
            <p>{t("Profilin yalnız bu telefonda saklanır. Şefi kullandığında yanıt için yapay zekâya gönderilir. Ciddi alerjin varsa paket etiketlerini kendin de kontrol et.")}</p>
          </div>
        </section>
      {/if}
    </div>

    <div class="alt-alan">
      {#if adim === 1}
        <button type="button" class="dugme" onclick={basla}>
          {t("Başlayalım")}<Simge ad="ileri" boyut={24} />
        </button>
        {#if tamDeneme}
          <small class="ucretsiz">{t("İlk {0} dakika canlı şef ücretsiz. Hesap gerekmez.", ucretsizDk)}</small>
        {/if}
      {:else if adim === 2}
        <button
          type="button"
          class="dugme"
          disabled={!izinTamam || !aktarim}
          aria-describedby={!aktarim ? "izin-yardim" : undefined}
          onclick={kabulEt}
        >
          {t("Kabul ediyorum")}
        </button>
        {#if !aktarim}
          <button type="button" class="atla" disabled={!izinTamam} onclick={kabulEt}>{t("Şimdilik atla")}</button>
          <small id="izin-yardim">{t("Bu onay isteğe bağlı: tarifleri, dolabı ve menüyü onsuz da kullanabilirsin. Şefi ilk açtığında yeniden sorulur.")}</small>
        {/if}
      {:else if adim === 3}
        <button type="button" class="dugme" onclick={() => git(4)}>
          {t("Devam et")}<Simge ad="ileri" boyut={24} />
        </button>
      {:else}
        <button type="button" class="dugme" onclick={() => onayVer()}>
          {t("Mutfağa geç")}<Simge ad="ileri" boyut={24} />
        </button>
        <button type="button" class="atla" onclick={() => onayVer()}>
          {t("Şimdilik atla")}
        </button>
      {/if}
    </div>
  </div>
{/key}

<style>
  .onay {
    padding-block-start: 0;
    display: flex;
    flex-direction: column;
    min-block-size: 0;
    overflow: hidden;
    color: var(--murekkep);
    background: var(--kagit);
    font-family: var(--govde);
  }

  .giris-basligi {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: calc(var(--ust) + 9px) 14px 9px var(--kenar);
    background: var(--espresso);
    color: var(--ters);
  }

  .akis {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scroll-padding-block: 16px;
  }

  .bas {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 640px;
    margin-inline: auto;
    padding-inline: var(--kenar);
    padding-block: 14px 28px;
  }

  .bas h1,
  .bas h2,
  .bas p {
    margin-block: 0;
  }

  .bas .h1 {
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .bas [tabindex="-1"]:is(h1, h2):focus {
    outline: none;
  }

  .onay button {
    font-family: var(--govde);
    cursor: pointer;
  }

  .onay button:disabled {
    cursor: not-allowed;
  }

  .onay button:focus-visible {
    outline: 3px solid var(--odak);
    outline-offset: 3px;
  }

  /* Üst çubuk */

  .onay .ust-cubuk {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr) 48px;
    align-items: center;
    gap: 8px;
    flex: 0 0 auto;
    box-sizing: border-box;
    min-block-size: 64px;
    block-size: auto;
    padding-inline: var(--kenar);
    padding-block: calc(var(--ust) + 8px) 8px;
    background: var(--espresso);
    color: var(--ters);
  }

  .ust-cubuk .geri {
    inline-size: 48px;
    block-size: 48px;
    margin-inline-start: -10px;
    justify-self: start;
    color: var(--ters);
    background: var(--saydam-dugme);
  }

  .geri:active {
    background: var(--baslik-dugme);
  }

  .ust-cubuk .etiket {
    color: var(--ters);
    font: 650 20px/1.1 var(--baslik);
    text-align: center;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .adimlar {
    display: flex;
    align-items: center;
    justify-content: end;
    gap: 5px;
  }

  .adimlar i {
    display: block;
    inline-size: 7px;
    block-size: 7px;
    border-radius: 999px;
    background: var(--kontrol-cizgi);
  }

  .adimlar .tamamlandi {
    background: var(--somon);
  }

  .adimlar .simdi {
    inline-size: 19px;
    background: var(--somon);
  }

  /* Giriş */

  .foto {
    position: relative;
    isolation: isolate;
    inline-size: 100%;
    block-size: 190px;
    background: var(--keten);

  }

  .foto > img {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
    object-position: 50% 52%;
  }

  @media (max-height: 640px) {
    .foto { block-size: 128px; }
  }

  .etk {
    position: absolute;
    inset-block-end: 18px;
    inset-inline-start: var(--kenar);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    max-inline-size: calc(100% - 2 * var(--kenar));
    padding-block: 8px;
    padding-inline: 14px;
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 750;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .nokta {
    flex: 0 0 auto;
    inline-size: 7px;
    block-size: 7px;
    border-radius: 50%;
    background: var(--vurgu);
  }

  .giris .bas {
    padding-block: 20px 10px;
  }

  .marka {
    direction: ltr;
    inline-size: max-content;
    color: var(--ters);
    font-family: var(--baslik);
    font-size: 32px;
    font-weight: 790;
    line-height: 1.1;
    letter-spacing: -0.065em;
  }

  .marka span {
    position: relative;
    display: inline-block;
  }

  .marka svg {
    position: absolute;
    inset-block-start: -0.12em;
    inset-inline-end: -0.03em;
    inline-size: 0.43em;
    block-size: auto;
    fill: var(--somon);
  }

  .giris .h1 {
    font-size: 30px;
  }

  .nasil,
  .maddeler {
    display: grid;
    gap: 19px;
    margin-block: 25px 0;
    margin-inline: 0;
    padding: 0;
    list-style: none;
  }

  .nasil li,
  .maddeler li {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: start;
    gap: 13px;
    overflow-wrap: anywhere;
  }

  .sayi,
  .isaret {
    display: inline-grid;
    place-items: center;
    flex: 0 0 auto;
    inline-size: 34px;
    block-size: 34px;
    border-radius: 50%;
  }

  .sayi {
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 700;
    line-height: 1;
  }

  .nasil { gap: 0; margin-top: 12px; }
  .nasil li { padding-block: 11px; grid-template-columns: 25px minmax(0, 1fr); }
  .nasil li + li { border-top: 2px solid var(--keten); }
  .nasil :global(svg) { margin-top: 2px; color: var(--marka-yazi); }
  .nasil b {
    display: block;
    font-size: 17px;
    font-weight: 750;
    line-height: 1.35;
  }

  .nasil small {
    display: block;
    margin-block-start: 3px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.42;
  }

  /* Açık rıza */

  .maddeler {
    gap: 14px;
    margin-block-start: 18px;
    font-size: 15px;
    line-height: 1.5;
  }

  .isaret {
    background: var(--keten);
    color: var(--ikincil);
  }

  .maddeler :global(b),
  .riza :global(b) {
    font-weight: 750;
  }

  .riza {
    display: grid;
    gap: 4px;
    margin-block-start: 16px;
    padding-block: 10px;
    padding-inline: 15px;
    border: 1px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
    font-size: 15px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .riza :global(label) {
    min-block-size: 48px;
  }

  .ayrac {
    block-size: 1px;
    margin-inline-start: 36px;
    background: var(--cizgi);
  }

  .guvenlik,
  .profil-notu {
    display: flex;
    align-items: start;
    gap: 10px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.5;
  }

  .guvenlik {
    margin-block-start: 20px;
  }

  .guvenlik > span,
  .profil-notu > span {
    display: inline-flex;
    flex: 0 0 auto;
    margin-block-start: 2px;
  }

  .guvenlik > span {
    color: var(--uyari);
  }

  .kosullar {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-block-size: 48px;
    margin-block-start: 4px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 650;
  }

  .izin .bas {
    padding-block-end: 14px;
  }

  /* Şefle tanışma */

  .aciklama {
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .bas .aciklama {
    margin-block-start: 8px;
  }

  .selam {
    display: flex;
    align-items: center;
    gap: clamp(14px, calc(var(--en) * .04), 24px);
    margin-block: 20px 16px;
    padding-block: 15px;
    padding-inline: 17px;
    border-radius: 22px;
    background: var(--sofra);
    color: var(--ters);
  }

  .portre {
    display: grid;
    place-items: center;
    flex: 0 0 auto;
    padding: 4px;
    border: 1px solid var(--sofra-cizgi);
    border-radius: 50%;
  }

  .selam p {
    flex: 1 1 auto;
    min-inline-size: 0;
    font-family: var(--baslik);
    font-size: clamp(20px, calc(var(--en) * .055), 26px);
    font-weight: 600;
    line-height: 1.22;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .sefler {
    display: grid;
    gap: 11px;
  }

  .sef-karti {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 10px;
    row-gap: 10px;
    min-inline-size: 0;
    padding-block: 14px;
    padding-inline: 14px;
    border: 1px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .sef-karti.secili {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .sef-sec {
    position: static;
    display: flex;
    flex: 1 1 164px;
    align-items: center;
    gap: 12px;
    min-inline-size: 0;
    min-block-size: 54px;
    padding: 0;
    border: 0;
    background: var(--saydam);
    color: var(--murekkep);
    text-align: start;
  }

  /* Kartın boşlukları ve tarz açıklaması da seçim alanına dahildir. */
  .sef-sec::after {
    position: absolute;
    inset-block: 0;
    inset-inline: 0;
    border-radius: 20px;
    content: "";
  }

  .onay .sef-sec:focus-visible {
    outline: none;
  }

  .sef-sec:focus-visible::after {
    outline: 3px solid var(--odak);
    outline-offset: 3px;
  }

  .sef-sec:active::after {
    background: color-mix(in srgb, var(--vurgu) 6%, var(--saydam));
  }

  .kucuk-portre {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
  }

  .secim-isareti {
    position: absolute;
    inset-block-end: -2px;
    inset-inline-end: -3px;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    inline-size: 22px;
    block-size: 22px;
    border: 2px solid var(--beyaz);
    border-radius: 50%;
    background: var(--beyaz);
    color: var(--ters);
  }

  .sef-karti:not(.secili) .secim-isareti::before {
    box-sizing: border-box;
    inline-size: 18px;
    block-size: 18px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
    content: "";
  }

  .secili .secim-isareti {
    border-color: var(--vurgu-zemin);
    background: var(--vurgu);
  }

  .kimlik {
    display: grid;
    gap: 3px;
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .sef-adi {
    font-family: var(--baslik);
    font-size: 23px;
    font-weight: 650;
    line-height: 1.1;
  }

  .unvan {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 650;
    line-height: 1.3;
  }

  .secili .unvan {
    color: var(--vurgu-yazi);
  }

  .ses {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    box-sizing: border-box;
    min-block-size: 48px;
    min-inline-size: 116px;
    max-inline-size: 100%;
    padding-block: 9px;
    padding-inline: 12px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
    overflow-wrap: anywhere;
    transition:
      background-color var(--hizli) var(--egri),
      color var(--hizli) var(--egri);
  }

  .secili .ses {
    background: var(--beyaz);
  }

  .ses:active {
    background: var(--keten);
  }

  .ses.konusuyor {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: var(--ters);
  }

  /* Dalga kendi rengini vurgudan alır; kırmızı düğmede görünmesi için yazı rengine çekilir. */
  .ses.konusuyor .ses-isareti :global(svg) {
    color: var(--ters);
  }

  .ses-isareti {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    min-inline-size: 18px;
    block-size: 22px;
  }

  .tarz {
    flex: 1 0 100%;
    min-inline-size: 0;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .secili .tarz {
    color: var(--murekkep);
  }

  /* Mutfak profili */

  .sorular {
    display: grid;
    margin-block-start: 24px;
  }

  .soru {
    display: grid;
    gap: 12px;
    min-inline-size: 0;
    padding-block: 22px;
    border-block-end: 1px solid var(--cizgi);
  }

  .soru:first-child {
    padding-block-start: 0;
  }

  .soru:last-child {
    padding-block-end: 0;
    border-block-end: 0;
  }

  .soru-bas {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .soru-bas .sayi {
    inline-size: 32px;
    block-size: 32px;
    font-size: 18px;
  }

  .soru-bas h2 {
    min-inline-size: 0;
    font-family: var(--baslik);
    font-size: 21px;
    font-weight: 600;
    line-height: 1.22;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .soru .yardim {
    margin-block-start: -3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .uclu {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    gap: 4px;
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    block-size: auto;
    padding: 4px;
    border-radius: 17px;
    background: var(--keten);
  }

  .uclu button {
    display: inline-flex;
    flex: 1 1 82px;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-inline-size: 0;
    min-block-size: 48px;
    block-size: auto;
    padding-block: 10px;
    padding-inline: 7px;
    border: 1px solid var(--saydam);
    border-radius: 13px;
    background: var(--saydam);
    color: var(--ikincil);
    box-shadow: none;
    font-size: 14px;
    font-weight: 650;
    line-height: 1.3;
    white-space: normal;
    text-align: center;
    overflow-wrap: anywhere;
    transition:
      background-color var(--hizli) var(--egri),
      color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .uclu button.sec {
    border-color: var(--vurgu);
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    box-shadow: none;
    font-weight: 750;
  }

  .uclu button:not(.sec):active {
    background: var(--beyaz);
  }

  .cipler {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .cip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    box-sizing: border-box;
    min-block-size: 48px;
    max-inline-size: 100%;
    padding-block: 10px;
    padding-inline: 14px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 650;
    text-align: center;
    line-height: 1.3;
    overflow-wrap: anywhere;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .cip-isareti {
    display: inline-flex;
    flex: 0 0 auto;
    color: var(--ikincil);
  }

  .cip.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .cip.sec .cip-isareti {
    color: var(--vurgu-yazi);
  }

  .cip:not(.sec):active {
    background: var(--keten);
  }

  .profil-notu {
    margin-block-start: 24px;
    padding-block: 14px;
    padding-inline: 15px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--porselen);
    font-size: 13px;
  }

  /* Alt eylemler */

  .onay .alt-alan {
    position: relative;
    display: grid;
    flex: 0 0 auto;
    justify-items: stretch;
    gap: 9px;
    box-sizing: border-box;
    padding-block-start: 13px;
    padding-block-end: calc(14px + var(--alt));
    padding-inline: var(--kenar);
    border-block-start: 1px solid var(--cizgi);
    background: var(--kagit);
  }

  .alt-alan > * {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 576px;
    margin-inline: auto;
  }

  .alt-alan .dugme {
    min-block-size: 58px;
    block-size: auto;
    padding-block: 14px;
    white-space: normal;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .alt-alan .dugme:disabled {
    border: 1px solid var(--kontrol-cizgi);
    background: var(--keten);
    color: var(--ikincil);
    opacity: 1;
  }

  .alt-alan small {
    display: block;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .alt-alan .ucretsiz {
    color: var(--basari);
    font-size: 15px;
    font-weight: 690;
  }

  .mutfak .alt-alan {
    gap: 3px;
    padding-block-end: calc(7px + var(--alt));
  }

  .atla {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: 48px;
    padding-block: 10px;
    padding-inline: 16px;
    border: 0;
    border-radius: 14px;
    background: var(--saydam);
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 650;
    line-height: 1.3;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .atla:active {
    background: var(--keten);
  }

  .onay.hareketsiz :global(*) {
    animation-duration: 0ms !important;
    transition-duration: 0ms !important;
  }
</style>
