<script lang="ts">
  // İlk ders, desen okuma ve fotoğraftan tariften önce: veri nereye gider ve açık rıza (metinler 2.0.1 ile aynı).
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { t } from "../cekirdek/dil";
  import { geri, onayVer } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";

  let aktarim = $state(false);
  let yas = $state(false);
  const [once, sonra] = t("{bag} okudum. Canlı derste görüntümün, sesimin ve hocanın kaldığım yere dair kısa notunun bu amaçla yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum.").split("{bag}");
</script>

<div class="ekran izin">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Başlamadan önce")}</span>
  </header>
  <section class="bas">
    <h1 class="h1">{t("Görüntün ve sesin nereye gider?")}</h1>
    <ul class="maddeler">
      <li>
        <svg viewBox="0 0 26 26" aria-hidden="true"><rect x="2.5" y="6.5" width="14.5" height="13" rx="3.5"></rect><path d="M17 11L22.6 7.6Q23.5 7 23.5 8.4V17.6Q23.5 19 22.6 18.4L17 15Z"></path><circle cx="7.3" cy="11.1" r="1.4" fill="currentColor" stroke="none"></circle></svg>
        <p>{@html t("Canlı derste kameradan <b>birkaç saniyede bir kare</b> ve <b>sesin</b>, yanıt için yapay zekâya gider: OpenRouter üzerinden Google Gemini, <b>yurt dışında</b>.")}</p>
      </li>
      <li>
        <svg viewBox="0 0 26 26" aria-hidden="true"><rect x="5.5" y="2" width="15" height="22" rx="3.5"></rect><path d="M10.5 5H15.5M9 10H17M9 14H15M11.5 20.5H14.5"></path></svg>
        <p>{@html t("Hoca kaldığın yeri hatırlasın diye her projenin <b>kısa notu</b> (hocanın son sözleri, sayaç ve adım) telefonunda tutulur; ders başlarken özeti aynı yapay zekâya gider, sunucuda saklanmaz.")}</p>
      </li>
      <li>
        <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M13 2.5Q17.5 5.2 22 5.7V12Q22 19.1 13 23.5Q4 19.1 4 12V5.7Q8.5 5.2 13 2.5Z"></path><path d="M8.8 12.5L11.7 15.4L17.5 9.5"></path></svg>
        <p>{@html t("Görüntün ve sesin Atölyem'de <b>kaydedilmez</b>; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. Yalnız ders süren ve adımın, rastgele bir cihaz kimliğiyle tutulur.")}</p>
      </li>
      <li>
        <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M3 9V5Q3 3 5 3H9M17 3H21Q23 3 23 5V9M23 17V21Q23 23 21 23H17M9 23H5Q3 23 3 21V17"></path><circle cx="13" cy="13" r="4.2"></circle></svg>
        <p>{t("Kamerayı ellerine çevir. Yüzünün görünmesi gerekmez.")}</p>
      </li>
    </ul>
    <OnayKutusu bind:checked={aktarim}>
      {once}<button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>{t("Aydınlatma metnini")}</button>{@html sonra}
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
  .izin {
    --kenar: max(19px, (100% - 520px) / 2);
    letter-spacing: -.19px;
  }

  .ust-cubuk {
    display: grid;
    grid-template-columns: 46px 1fr 46px;
    min-height: 52px;
    padding-block: 4px 2px;
  }

  .ust-cubuk .etiket {
    font-size: 16px;
    color: var(--ders-soluk);
  }

  .bas {
    padding: 0 var(--kenar) 5px;
  }

  .h1 {
    margin-inline: auto;
    max-width: 11em;
    font-size: 34px;
    line-height: 36px;
    letter-spacing: -.72px;
    text-align: center;
  }

  .maddeler {
    display: grid;
    gap: 16px;
    padding: 13px 0 16px;
    border-bottom: 1px solid var(--cizgi);
    margin-bottom: 14px;
  }

  li {
    display: grid;
    grid-template-columns: 24px 1fr;
    gap: 10px;
  }

  li svg {
    width: 24px;
    margin-top: 1px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
    color: var(--onay-simge);
  }

  li, .bas :global(.kutu) {
    color: var(--onay-yazi);
    font-size: 14px;
    line-height: 19px;
    font-weight: 500;
  }

  .bas :global(.kutu) {
    border: 0;
    padding: 0;
  }

  .bas :global(.kutu + .kutu) {
    margin-top: 4px;
    min-height: 46px;
    align-items: center;
    font-size: 15px;
    font-weight: 700;
    line-height: 22px;
    color: var(--murekkep);
  }

  .bas :global(b) { color: var(--murekkep); }

  .bas .bag {
    min-height: 44px;
    margin-block: -12px;
    color: var(--marka);
    font-weight: 800;
    vertical-align: baseline;
    line-height: inherit;
  }

  .kucuk, .alt-alan small {
    display: block;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 19px;
    letter-spacing: -.12px;
    text-align: center;
    margin-top: 8px;
  }

  .alt-alan {
    position: static;
    box-shadow: none;
    padding-bottom: calc(6px + var(--alt));
  }

  .dugme { min-height: 57px; font-size: 19px; }
</style>
