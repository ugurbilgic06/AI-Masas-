<script lang="ts">
  // İlk açılış: önce ne olduğu (tek ekran), sonra veri ve rıza (1.0 ile aynı metinler).
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { durum, onayVer } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import serbestFoto from "../varliklar/projeler/serbest.jpg";

  let adim = $state<1 | 2>(1);
  let aktarim = $state(false);
  let yas = $state(false);
  const ucretsizDk = $derived(Math.round((durum.hak_sn || 600) / 60));
</script>

{#if adim === 1}
  <div class="ekran giris">
    <div class="foto">
      <img src={serbestFoto} alt="" draggable="false" />
      <span class="etk mono">CANLI DERS · TÜRKÇE</span>
    </div>
    <section class="bas">
      <span class="marka">Atölyem</span>
      <h1 class="h1">Kameranı aç,<br />usta yanında.</h1>
      <ol class="nasil">
        <li><span class="mono">01</span><span><b>Telefonu bir bardağa yasla.</b><small>Ellerin ve işin görünsün, ışık önden gelsin.</small></span></li>
        <li><span class="mono">02</span><span><b>Hocayı çağır, ne yaptığını söyle.</b><small>Eller serbest: konuşarak sor, hoca sesle yanıtlar.</small></span></li>
        <li><span class="mono">03</span><span><b>Hoca bakar, düzeltir, ilerletir.</b><small>İlmek kaçınca söyler, adım bitince sıradakine geçer.</small></span></li>
      </ol>
    </section>
    <div class="alt-alan">
      <button class="dugme" onclick={() => (adim = 2)}>Başlayalım<Simge ad="ileri" boyut={24} /></button>
      <small>İlk {ucretsizDk} dakika canlı ders ücretsiz. Hesap gerekmez.</small>
    </div>
  </div>
{:else}
  <div class="ekran izin">
    <header class="ust-cubuk">
      <button class="ikon-dugme geri" onclick={() => (adim = 1)} aria-label="Geri"><Simge ad="geri" /></button>
      <span class="etiket">Başlamadan önce</span>
    </header>
    <section class="bas">
      <h1 class="h1">Görüntün ve sesin nereye gider?</h1>
      <ul class="maddeler">
        <li>Canlı derste kameradan <b>birkaç saniyede bir kare</b> ve <b>sesin</b>, yanıt için yapay zekâya gider: OpenRouter üzerinden Google Gemini, <b>yurt dışında</b>.</li>
        <li>Görüntün ve sesin <b>kaydedilmez</b>. Yalnız ders süren ve adımın, rastgele bir cihaz kimliğiyle tutulur.</li>
        <li>Kamerayı ellerine çevir. Yüzünün görünmesi gerekmez.</li>
      </ul>
      <label class="kutu">
        <input type="checkbox" bind:checked={aktarim} />
        <span class="kare" aria-hidden="true"><Simge ad="tamam" boyut={16} kalinlik={2.6} /></span>
        <span>
          <button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>Aydınlatma metnini</button>
          okudum. Canlı derste görüntümün ve sesimin bu amaçla yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum.
        </span>
      </label>
      <label class="kutu">
        <input type="checkbox" bind:checked={yas} />
        <span class="kare" aria-hidden="true"><Simge ad="tamam" boyut={16} kalinlik={2.6} /></span>
        <span>18 yaşından büyüğüm ya da velimin izniyle kullanıyorum.</span>
      </label>
      <p class="kucuk">
        Yapay zekâ hata yapabilir. Keskin aletlerde dikkatli ol.
        <button type="button" class="bag" onclick={() => disAc(yasalAdres("kosullar"))}>Kullanım koşulları</button>
      </p>
    </section>
    <div class="alt-alan">
      <button class="dugme orta" disabled={!(aktarim && yas)} onclick={onayVer}>Kabul ediyorum</button>
      {#if !(aktarim && yas)}<small>Devam etmek için iki kutuyu da işaretle.</small>{/if}
    </div>
  </div>
{/if}

<style>
  .giris .foto {
    position: relative;
    height: 44dvh;
    margin-top: calc(-1 * var(--ust));
    flex: none;
  }
  .foto img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 45%;
  }
  .etk {
    position: absolute;
    left: var(--kenar);
    bottom: 14px;
    padding: 6px 9px;
    border-radius: 6px;
    background: var(--beyaz);
    font-size: 11.5px;
  }
  .bas {
    padding: 22px var(--kenar) 20px;
  }
  .marka {
    display: block;
    margin-bottom: 10px;
    font-size: 15px;
    font-weight: 800;
    font-stretch: 72%;
    color: var(--ikincil);
  }
  .nasil {
    list-style: none;
    margin-top: 20px;
  }
  .nasil li {
    display: grid;
    grid-template-columns: 30px 1fr;
    gap: 10px;
    padding: 11px 0;
    border-top: 1px solid var(--cizgi);
  }
  .nasil .mono {
    padding-top: 2px;
    font-size: 12px;
    font-weight: 600;
    color: var(--vurgu-yazi);
  }
  .nasil b {
    display: block;
    font-size: 16px;
    font-weight: 620;
  }
  .nasil small {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    color: var(--ikincil);
  }
  .alt-alan small {
    display: block;
    margin-top: 9px;
    text-align: center;
    font-size: 12.5px;
    color: var(--ikincil);
  }
  .izin .geri {
    margin-left: -12px;
  }
  .izin .bas {
    padding-top: 8px;
  }
  .maddeler {
    list-style: none;
    margin: 16px 0 8px;
  }
  .maddeler li {
    padding: 11px 0 11px 18px;
    position: relative;
    border-top: 1px solid var(--cizgi);
    font-size: 15.5px;
    line-height: 1.45;
  }
  .maddeler li::before {
    content: "";
    position: absolute;
    left: 2px;
    top: 19px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--murekkep);
  }
  .kutu {
    position: relative;
    display: grid;
    grid-template-columns: 26px 1fr;
    gap: 12px;
    padding: 14px 0;
    border-top: 1px solid var(--cizgi);
    font-size: 15.5px;
    line-height: 1.45;
    cursor: pointer;
  }
  .kutu input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }
  .kare {
    width: 24px;
    height: 24px;
    margin-top: 1px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
    color: transparent;
    transition: background var(--hizli) var(--egri);
  }
  .kutu input:checked + .kare {
    background: var(--murekkep);
    color: var(--beyaz);
  }
  .kutu input:focus-visible + .kare {
    outline: 2px solid var(--murekkep);
    outline-offset: 3px;
  }
  .bag {
    display: inline;
    font-weight: 600;
  }
  .kucuk {
    padding-top: 12px;
    border-top: 1px solid var(--cizgi);
    font-size: 13.5px;
    color: var(--ikincil);
  }
</style>
