<script lang="ts">
  // İlk ders, desen okuma ve fotoğraftan tariften önce: veri nereye gider ve açık rıza (metinler 2.0.1 ile aynı).
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { INGILIZCE, t } from "../cekirdek/dil";
  import { geri, onayVer } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";

  let aktarim = $state(false);
  let yas = $state(false);
</script>

<div class="ekran izin">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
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

<style>
  .bas {
    padding: 20px var(--kenar) 18px;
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

  @media (max-width: 359px) {
    .maddeler li {
      font-size: 15.5px;
    }
  }
</style>
