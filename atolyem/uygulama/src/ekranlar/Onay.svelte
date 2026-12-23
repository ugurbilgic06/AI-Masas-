<script lang="ts">
  import { DIL, dilSec, INGILIZCE, MARKA, t } from "../cekirdek/dil";
  // İlk açılış: önce ne olduğu (tek ekran), sonra veri ve rıza (1.0 ile aynı metinler).
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import { adimSay } from "../cekirdek/api";
  import { durum, onayVer } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import serbestFoto from "../varliklar/projeler/serbest.jpg";

  let adim = $state<1 | 2>(1);
  let aktarim = $state(false);
  let yas = $state(false);
  const ucretsizDk = $derived(Math.round((durum.hak_sn || 600) / 60));

  // Adım değişince yeni sayfa en üstten başlar (kısa ekranda kaydırma taşınmasın).
  function adimaGec(n: 1 | 2) {
    if (n === 2) adimSay("basla");
    adim = n;
    window.scrollTo(0, 0);
  }
</script>

{#if adim === 1}
  <div class="ekran giris">
    <div class="foto">
      <img src={serbestFoto} alt="" draggable="false" />
      <span class="etk mono">{t("CANLI DERS · TÜRKÇE")}</span>
      <!-- Dil ilk ekranda seçilir (Mirac 21 Ara 2026: ülkede başka dil konuşanlar da var). Seçim saklanır, uygulama yeniden yüklenir. -->
      <div class="dil segment" role="radiogroup" aria-label="Dil · Language">
        <button role="radio" lang="tr" aria-checked={DIL === "tr"} class={{ secili: DIL === "tr" }} onclick={() => dilSec("tr")}>Türkçe</button>
        <button role="radio" lang="en" aria-checked={DIL === "en"} class={{ secili: DIL === "en" }} onclick={() => dilSec("en")}>English</button>
      </div>
    </div>
    <section class="bas">
      <span class="marka">{MARKA}</span>
      <h1 class="h1">{t("Kameranı aç,")}<br />{t("usta yanında.")}</h1>
      <ol class="nasil">
        <li><span class="mono">01</span><span><b>{t("Telefonu bir bardağa yasla.")}</b><small>{t("Ellerin ve işin görünsün, ışık önden gelsin.")}</small></span></li>
        <li><span class="mono">02</span><span><b>{t("Hocayı çağır, ne yaptığını söyle.")}</b><small>{t("Eller serbest: konuşarak sor, hoca sesle yanıtlar.")}</small></span></li>
        <li><span class="mono">03</span><span><b>{t("Hoca bakar, düzeltir, ilerletir.")}</b><small>{t("Yanlışı görünce söyler, adım bitince sıradakine geçer.")}</small></span></li>
      </ol>
    </section>
    <div class="alt-alan">
      <button class="dugme" onclick={() => adimaGec(2)}>{t("Başlayalım")}<Simge ad="ileri" boyut={24} /></button>
      <small>{t("İlk {n} dakika canlı ders ücretsiz. Hesap gerekmez.", { n: ucretsizDk })}</small>
    </div>
  </div>
{:else}
  <div class="ekran izin">
    <header class="ust-cubuk">
      <button class="ikon-dugme geri" onclick={() => adimaGec(1)} aria-label={t("Geri")}><Simge ad="geri" /></button>
      <span class="etiket">{t("Başlamadan önce")}</span>
    </header>
    <section class="bas">
      <h1 class="h1">{t("Görüntün ve sesin nereye gider?")}</h1>
      <ul class="maddeler">
        <li>{@html t("Canlı derste kameradan <b>birkaç saniyede bir kare</b> ve <b>sesin</b>, yanıt için yapay zekâya gider: OpenRouter üzerinden Google Gemini, <b>yurt dışında</b>.")}</li>
        <li>{@html t("Hoca kaldığın yeri hatırlasın diye her projenin <b>kısa notu</b> (hocanın son sözleri, sayaç ve adım) telefonunda tutulur; ders başlarken özeti aynı yapay zekâya gider, sunucuda saklanmaz.")}</li>
        <li>{@html t("Görüntün ve sesin Atölyem'de <b>kaydedilmez</b>; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. Yalnız ders süren ve adımın, rastgele bir cihaz kimliğiyle tutulur.")}</li>
        <li>{t("Kamerayı ellerine çevir. Yüzünün görünmesi gerekmez.")}</li>
      </ul>
      <OnayKutusu bind:checked={aktarim}>
        {#if INGILIZCE}
          I have read the
          <button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>privacy notice</button>.
          I give my <b>explicit consent</b> for my camera images, my voice and my teacher's short note on where I left off to be sent, during live lessons, to the AI service abroad for this purpose.
        {:else}
          <button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>Aydınlatma metnini</button>
          okudum. Canlı derste görüntümün, sesimin ve hocanın kaldığım yere dair kısa notunun bu amaçla yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum.
        {/if}
      </OnayKutusu>
      <OnayKutusu bind:checked={yas}>{t("18 yaşından büyüğüm.")}</OnayKutusu>
      <p class="kucuk">
        {t("Yapay zekâ hata yapabilir. Keskin aletlerde dikkatli ol.")}
        <button type="button" class="bag" onclick={() => disAc(yasalAdres("kosullar"))}>{t("Kullanım koşulları")}</button>
      </p>
    </section>
    <div class="alt-alan">
      <button class="dugme orta" disabled={!(aktarim && yas)} onclick={onayVer}>{t("Kabul ediyorum")}</button>
      {#if !(aktarim && yas)}<small>{t("Devam etmek için iki kutuyu da işaretle.")}</small>{/if}
    </div>
  </div>
{/if}

<style>
  .giris .foto {
    position: relative;
    height: clamp(198px, 33dvh, 326px);
    margin-top: calc(-1 * var(--ust));
    flex: none;
    overflow: hidden;
    background: var(--alan);
  }

  .foto img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 48%;
  }

  .etk {
    position: absolute;
    left: var(--kenar);
    bottom: 0;
    max-width: calc(100% - 2 * var(--kenar));
    padding: 7px 11px 6px;
    border-left: 3px solid var(--vurgu);
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: 0.025em;
  }

  .bas {
    padding: 20px var(--kenar) 18px;
  }

  .dil {
    position: absolute;
    top: calc(var(--ust) + 12px);
    right: var(--kenar);
    background: var(--kagit);
  }

  .dil button {
    min-height: 40px;
    padding: 0 11px;
    font-size: 14px;
  }

  .marka {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 9px;
    color: var(--murekkep);
    font-size: 20px;
    font-weight: 820;
    font-stretch: 72%;
    line-height: 1.1;
    letter-spacing: -0.025em;
  }

  .marka::after {
    content: "";
    width: 34px;
    border-top: 3px dashed var(--vurgu);
  }

  .giris .h1 {
    font-size: clamp(42px, 12.2vw, 52px);
    font-stretch: 72%;
    line-height: 0.995;
    letter-spacing: -0.028em;
  }

  .nasil {
    list-style: none;
    margin-top: 18px;
    border-top: 1px solid var(--murekkep);
  }

  .nasil li {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr);
    gap: 10px;
    padding: 10px 0;
  }

  .nasil li + li {
    border-top: 1px solid var(--cizgi);
  }

  .nasil .mono {
    align-self: start;
    padding-top: 2px;
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 650;
    line-height: 1.4;
  }

  .nasil .mono::after {
    content: "";
    display: block;
    width: 16px;
    margin-top: 5px;
    border-top: 2px solid var(--vurgu);
  }

  .nasil b {
    display: block;
    font-size: 16px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: -0.006em;
  }

  .nasil small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.38;
  }

  .alt-alan small {
    display: block;
    margin-top: 9px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
  }

  .izin .geri {
    margin-left: -11px;
  }

  .izin .bas {
    padding-top: 8px;
    padding-bottom: 14px;
  }

  .izin .h1 {
    max-width: 12em;
    font-size: clamp(33px, 10vw, 42px);
    line-height: 1.04;
  }

  .maddeler {
    list-style: none;
    margin: 16px 0 0;
    border-top: 1px solid var(--murekkep);
  }

  .maddeler li {
    position: relative;
    padding: 9px 0 9px 19px;
    font-size: 15.5px;
    line-height: 1.44;
  }

  .maddeler li + li {
    border-top: 1px solid var(--cizgi);
  }

  .maddeler li::before {
    content: "";
    position: absolute;
    left: 1px;
    top: 16px;
    width: 8px;
    height: 8px;
    border: 1.5px solid var(--murekkep);
    border-radius: 50%;
  }

  .izin .bas :global(.kutu:first-of-type) {
    border-top-color: var(--murekkep);
  }

  .bag {
    font-weight: 630;
    text-align: left;
  }

  .kucuk {
    padding-top: 10px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .kucuk .bag {
    min-width: 0;
    min-height: 0;
    margin: -12px 0;
    padding: 12px 0;
    color: var(--murekkep);
    line-height: inherit;
    vertical-align: baseline;
  }

  @media (max-height: 720px) {
    .giris .foto {
      height: clamp(170px, 28dvh, 214px);
    }

    .giris .bas {
      padding-top: 16px;
      padding-bottom: 12px;
    }

    .nasil {
      margin-top: 14px;
    }

    .nasil li {
      padding: 9px 0;
    }
  }

  @media (max-width: 359px) {
    .nasil li {
      grid-template-columns: 22px minmax(0, 1fr);
      gap: 8px;
    }

    .nasil b {
      font-size: 15.5px;
    }

    .maddeler li {
      font-size: 15.5px;
    }
  }
</style>
