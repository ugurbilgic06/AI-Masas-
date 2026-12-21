<script lang="ts">
  import { t, tb, kalin, dil, DILLER } from "../dil/dil";
  // İlk açılış: şefle tanışma, ardından veri aktarımı ve açık rıza.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import DilSecici from "../tasarim/bilesenler/DilSecici.svelte";
  import { durum, onayVer } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import serbestFoto from "../varliklar/giris.jpg";

  const dilAdi = DILLER.find((d) => d.kod === dil())?.ad ?? "";

  let adim = $state<1 | 2>(1);
  let aktarim = $state(false);
  let yas = $state(false);
  const ucretsizDk = $derived(Math.round((durum.hak_sn || 600) / 60));
  /** Sunucu yanıt verene dek ücretsiz dakika yazılmaz: önce varsayılan, sonra gerçek sayı görünmesin. */
  const durumGeldi = $derived(durum.kalan_sn != null);
  // Rıza cümlesi tek parça çevrilir: dillerde aydınlatma metni bağlantısının yeri değişir ({0}).
  const aydinlatmaMetniBaglantisi = "\u0000";
  const riza = $derived(
    t("{0} okudum. Şefle pişirirken görüntümün ve sesimin bu amaçla yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum.", aydinlatmaMetniBaglantisi).split(aydinlatmaMetniBaglantisi),
  );
</script>

{#if adim === 1}
  <div class="ekran giris">
    <div class="akıs">
      <div class="foto">
        <img src={serbestFoto} alt="" draggable="false" />
        <div class="dil-yeri"><DilSecici foto tam /></div>
        <span class="etk">
          <span class="nokta" aria-hidden="true"></span> {t("Canlı şef · {0}", dilAdi)} </span>
      </div>

      <section class="bas">
        <h1 class="marka">Sofrat<span>o<svg viewBox="0 0 22 13" aria-hidden="true"><path d="M9 12C2 12 0 7 1 2C7 2 10 5 9 12ZM10 12C10 5 15 1 22 1C21 8 17 12 10 12Z" /></svg></span></h1>
        <h2 class="h1">{t("Telefonu tezgâha koy, şef yanında.")}</h2>

        <ol class="nasil">
          <li>
            <span class="sayi" aria-hidden="true">1</span>
            <span>
              <b>{t("Telefonu tezgâha yasla.")}</b>
              <small>{t("Tencere, tava ve ellerin görünsün; ışık önden gelsin.")}</small>
            </span>
          </li>
          <li>
            <span class="sayi" aria-hidden="true">2</span>
            <span>
              <b>{t("Şefi çağır, ne pişirdiğini söyle.")}</b>
              <small>{t("Eller hamurdayken bile konuşarak sor, şef sesle yanıtlar.")}</small>
            </span>
          </li>
          <li>
            <span class="sayi" aria-hidden="true">3</span>
            <span>
              <b>{t("Şef bakar, uyarır, zamanı tutar.")}</b>
              <small>{t("Kıvamı, rengi, kızarmayı görür; beklemede zamanlayıcıyı kurar.")}</small>
            </span>
          </li>
        </ol>
      </section>
    </div>

    <div class="alt-alan">
      <button class="dugme" onclick={() => (adim = 2)}> {t("Başlayalım")}<Simge ad="ileri" boyut={24} />
      </button>
      <small class={{ bekliyor: !durumGeldi }} aria-hidden={!durumGeldi}>{t("İlk {0} dakika canlı şef ücretsiz. Hesap gerekmez.", ucretsizDk)}</small>
    </div>
  </div>
{:else}
  <div class="ekran izin">
    <header class="ust-cubuk">
      <button class="ikon-dugme geri" onclick={() => (adim = 1)} aria-label={t("Geri")}>
        <Simge ad="geri" />
      </button>
      <span class="etiket">{t("Başlamadan önce")}</span>
      <span class="adimlar" aria-label={t("2. adım, toplam 2 adım")}>
        <i></i><i></i>
      </span>
    </header>

    <div class="akıs">
      <section class="bas">
        <h1 class="h1">{t("Görüntün ve sesin nereye gider?")}</h1>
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
              class="bag metin-bagi"
              onclick={(e) => {
                e.preventDefault();
                disAc(yasalAdres("gizlilik"));
              }}
            >{t("Aydınlatma metnini")}</button>{@html kalin(riza.slice(1).join(""))}
          </OnayKutusu>
          <div class="ayrac"></div>
          <OnayKutusu bind:checked={yas}>{t("18 yaşından büyüğüm. Sofrato'yu yalnız yetişkinler kullanabilir.")}</OnayKutusu>
        </div>

        <div class="guvenlik">
          <span aria-hidden="true"><Simge ad="uyari" boyut={18} /></span>
          <p>{t("Yapay zekâ hata yapabilir. Bıçakta, ocakta ve kızgın yağda dikkat senin elinde.")}</p>
        </div>
        <button type="button" class="bag kosullar" onclick={() => disAc(yasalAdres("kosullar"))}> {t("Kullanım koşulları")}<Simge ad="disari" boyut={14} />
        </button>
      </section>
    </div>

    <div class="alt-alan">
      <button class="dugme" disabled={!(aktarim && yas)} onclick={onayVer}>{t("Kabul ediyorum")}</button>
      {#if !(aktarim && yas)}
        <small>{t("Devam etmek için iki kutuyu da işaretle.")}</small>
      {/if}
    </div>
  </div>
{/if}

<style>
  .ekran {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 620px;
    height: 100dvh;
    min-height: 0;
    margin-inline: auto;
    box-sizing: border-box;
    overflow: hidden;
    background: var(--kagit);
  }

  .giris {
    padding-top: 0;
  }

  .akıs {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding-block: 16px;
  }

  .foto {
    position: relative;
    width: 100%;
    height: clamp(260px, 48dvh, 490px);
    overflow: hidden;
    border-radius: 0 0 30px 30px;
    background: var(--keten);
  }

  .foto img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 54%;
  }

  .dil-yeri {
    position: absolute;
    top: calc(12px + var(--ust));
    inset-inline-end: var(--kenar);
    z-index: 1;
  }

  .etk {
    position: absolute;
    inset-inline-start: var(--kenar);
    bottom: 18px;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 9px 13px;
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 680;
    line-height: 1.2;
  }

  .nokta {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--marka);
  }

  .bas {
    padding: 24px var(--kenar) 28px;
  }

  .marka {
    margin: 0 0 13px;
    font-family: var(--baslik);
    font-size: 29px;
    font-weight: 630;
    letter-spacing: -0.07em;
    line-height: 1;
  }

  .marka span {
    position: relative;
  }

  .marka svg {
    position: absolute;
    top: 0.04em;
    right: -0.075em;
    width: 0.39em;
    fill: var(--marka);
    transform: rotate(-10deg);
  }

  .h1 {
    margin: 0;
    max-width: 19ch;
  }

  .giris .h1 {
    max-width: 18ch;
  }

  .nasil,
  .maddeler {
    display: grid;
    gap: 18px;
    list-style: none;
    padding: 0;
    margin: 24px 0 0;
  }

  .nasil li,
  .maddeler li {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: start;
    gap: 13px;
  }

  .sayi,
  .isaret {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .sayi {
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 570;
    line-height: 1;
  }

  .nasil b {
    display: block;
    font-size: 16px;
    font-weight: 710;
    line-height: 1.35;
  }

  .nasil small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .ust-cubuk {
    flex: none;
    gap: 12px;
  }

  .geri {
    margin-inline-start: -8px;
  }

  .adimlar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    width: 36px;
  }

  .adimlar i {
    width: 7px;
    height: 7px;
    border-radius: 99px;
    background: var(--soluk);
  }

  .adimlar i:last-child {
    width: 19px;
    background: var(--vurgu);
  }

  .izin .bas {
    padding-top: 14px;
    padding-bottom: 14px;
  }

  .maddeler {
    gap: 16px;
    margin: 24px 0;
    font-size: 15px;
    line-height: 1.5;
  }

  .maddeler :global(b) {
    font-weight: 720;
  }

  .isaret {
    color: var(--ikincil);
    background: var(--keten);
  }

  .riza {
    padding: 3px 15px;
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .ayrac {
    height: 1px;
    margin-inline-start: 36px;
    background: var(--cizgi);
  }

  .metin-bagi {
    position: relative;
    display: inline;
    min-height: 0;
    height: auto;
    padding: 0;
    font-size: inherit;
    line-height: inherit;
    vertical-align: baseline;
  }

  .metin-bagi::after {
    content: "";
    position: absolute;
    inset-inline: 0;
    top: 50%;
    height: 44px;
    transform: translateY(-50%);
  }

  .guvenlik {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 20px;
    color: var(--ikincil);
  }

  .guvenlik > span {
    display: flex;
    flex: none;
    margin-top: 1px;
    color: var(--uyari);
  }

  .guvenlik p {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
  }

  .kosullar {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-inline-start: 28px;
    font-size: 14px;
  }

  .alt-alan {
    position: relative;
    flex: none;
    display: grid;
    justify-items: stretch;
    gap: 9px;
    width: 100%;
    padding: 13px var(--kenar) calc(14px + var(--alt));
    box-sizing: border-box;
    background: var(--kagit);
  }

  .alt-alan small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
    text-wrap: balance;
    transition: opacity 200ms var(--egri);
  }

  .alt-alan small.bekliyor {
    opacity: 0;
  }

  .alt-alan .dugme:disabled {
    background: var(--keten);
    color: var(--ikincil);
    opacity: 1;
    cursor: default;
  }

  @media (max-height: 700px) {
    .foto {
      height: 46dvh;
    }

    .giris .bas {
      padding-top: 19px;
    }

    .nasil {
      gap: 15px;
      margin-top: 20px;
    }

    .alt-alan {
      gap: 7px;
      padding-top: 10px;
      padding-bottom: calc(10px + var(--alt));
    }
  }

  @media (min-width: 620px) {
    .giris {
      padding-top: var(--ust);
    }

    .dil-yeri {
      top: 12px;
    }

    .foto {
      margin-top: 12px;
      border-radius: 26px;
    }
  }
</style>
