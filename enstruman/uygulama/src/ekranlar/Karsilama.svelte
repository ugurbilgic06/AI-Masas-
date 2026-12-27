<script lang="ts">
  // İlk açılış ve çalgı seçimi (kategoriyle: dersi hazır altı enstrüman ya da bir ailenin hepsi). Dil her iki adımda da seçilebilir.
  import { t } from "../dil/dil";
  import { ui, type Ekran } from "../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../icerik/katalog";
  import { koleksiyonBasligi, secenekKisa, suz, tamOkul } from "../icerik/kesif";
  import { IPEK } from "../tasarim/resimler";
  import { aileTurleri } from "../icerik/gruplar";
  import Dalgalar from "../tasarim/bilesenler/Dalgalar.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";
  import Mese from "../tasarim/bilesenler/Mese.svelte";

  import DilDugmesi from "../tasarim/bilesenler/DilDugmesi.svelte";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import EnstrumanKarti from "../tasarim/bilesenler/EnstrumanKarti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let { ekran = $bindable() }: { ekran: Extract<Ekran, { ad: "karsilama" }> } = $props();
  /** Seçili kategori (aile); boşsa dersi hazır enstrümanlar. */
  const aile = $derived(ekran.aile ?? "");
  const aileninkiler = $derived(aile ? suz(ui.katalog, { aile: [aile] }) : []);
  const tam = $derived(tamOkul(ui.katalog));
  const ucretsizDk = $derived(ui.durum.kalan_sn != null && !ui.aboneMi ? Math.floor(ui.durum.kalan_sn / 60) : 0);
</script>

{#if ekran.adim !== 2}
  <main class="ekran karsilama giris">
    <div class="sahne">
      <div class="afis" aria-hidden="true">
        <Mese />
        {#if IPEK}
          <img src={IPEK} alt="" />
        {:else}
          <svg viewBox="0 0 600 420"><use href="#atolye-gitar" /></svg>
        {/if}
      </div>
      <div class="sayfa ust">
        <span class="kelime"><Isaret />{t("Müzik Hocam")}</span>
        <DilDugmesi afis />
      </div>
    </div>

    <div class="sayfa metin">
      <h1 class="gosteri">{t("Sen çal.")}<br />{t("Ben dinlerim.")}</h1>
      <p class="vaat">{t("Ben İpek, canlı yapay zekâ hocan. Kendi dilinde çalışırken sesin ve duruşun hakkında geri bildirim alabilirsin.")}</p>
      <button type="button" class="dugme basla" onclick={() => (ekran.adim = 2)}>{t("Başla")}<Simge ad="ileri" boyut={22} /></button>
      <p class="kucuk soluk-yazi alt-not">
        {#if ucretsizDk > 0}{t("Canlı hocayla ilk {0} dakika ücretsiz.", ucretsizDk)}{:else}{t("Hesap açmak gerekmez. İlerlemen telefonunda kalır.")}{/if}
      </p>
    </div>
  </main>
{:else}
  <main class="ekran karsilama secim">
    <div class="sayfa">
      <div class="ust">
        <button type="button" class="ikon-dugme cerceveli" aria-label={t("Geri")} onclick={() => ui.geri()}><Simge ad="geri" /></button>
        <DilDugmesi />
      </div>

      <h1 class="h1 baslik">{t("Ne çalmak istiyorsun?")}</h1>
      <div class="cipler kategoriler" role="group" aria-label={t("Ailelerine göre")}>
        <button type="button" class={["cip", { sec: !aile }]} aria-pressed={!aile} onclick={() => (ekran.aile = "")}>{t("Dersi hazır")}</button>
        {#each ui.katalog.aileler as a (a.id)}
          <button type="button" class={["cip", { sec: aile === a.id }]} aria-pressed={aile === a.id} onclick={() => (ekran.aile = a.id)}>{secenekKisa(a)}</button>
        {/each}
      </div>
      {#if aile}<p class="vaat">{koleksiyonBasligi(ui.katalog, { tur: "aile", id: aile }).alt}</p>{/if}

      {#if aile}
        {#if aileTurleri(ui.katalog, aile).length}
          <button type="button" class="baglanti turler" onclick={() => ui.git({ ad: "koleksiyon", ilkSecim: true, k: { tur: "aile", id: aile } })}>{t("Alt türleri gör")}<Simge ad="sag" boyut={16} /></button>
        {/if}
        <ul class="aile-listesi">
          {#each aileninkiler as e (e.id)}<li><EnstrumanKarti {e} sec={() => (e.katman === "tam" ? ui.karsila(e.id) : ui.karsilaGor(e.id))} /></li>{/each}
        </ul>
      {:else}
      <ul class="secenekler">
        {#each tam as e (e.id)}
          <li>
            <button type="button" class="secenek alan aile-{e.aile}" onclick={() => ui.karsila(e.id)}>
              <span class="secenek-resim"><EnstrumanResmi {e} olcek={0.97} /></span>
              <span class="secenek-ad"><b>{enstrumanAdi(e)}</b><Simge ad="ileri" boyut={18} /></span>
            </button>
          </li>
        {/each}
      </ul>
      {/if}

      <button type="button" class="test-giris canli-kart" onclick={() => ui.git({ ad: "test", ilk: true })}>
        <Dalgalar /><Isaret boyut={40} />
        <span class="dolgu"><b>{t("Bana uygun olanı bul")}</b><small>{t("6 soru · 1 dakika")}</small></span>
        <span class="yuvarlak" aria-hidden="true"><Simge ad="ileri" boyut={20} /></span>
      </button>
      <button type="button" class="baglanti" onclick={() => ui.karsila(null)}>
        <Simge ad="kesfet" boyut={18} />{t("Dünyanın {0} enstrümanına bak", ui.katalog.enstrumanlar.length)}
      </button>
    </div>
  </main>
{/if}

<style>
  .karsilama { padding-bottom: calc(10px + var(--alt)); }
  .giris, .secim .sayfa { display: flex; flex-direction: column; }
  .sahne {
    position: relative;
    z-index: 1; /* dil paneli burada açılır: yapışkan "Başla" düğmesi panelin üstüne binmesin */
    isolation: isolate;
    flex: 1 0 212px;
    width: 100%;
    max-width: 640px;
    margin: 0 auto;
    color: #fff9e9;
    border-radius: 0 0 24px 24px;
    overflow: hidden;
    background: #412410;
  }
  .afis { position: absolute; inset: 0; z-index: -1; }
  .afis img { position: absolute; bottom: 0; width: 100%; height: calc(100% - 70px); max-height: 490px; object-fit: contain; object-position: bottom; }
  .afis > svg { position: absolute; inset: 74px 5% 0; width: 90%; height: calc(100% - 82px); filter: drop-shadow(-3px 4px 4px #16080188); }
  .ust, .secenek-ad, .kelime, .baglanti, .test-giris {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
  }
  .ust { min-height: 68px; padding-block: 6px; }
  .kelime { font: 600 20px/1.1 var(--baslik); letter-spacing: -0.7px; overflow-wrap: anywhere; }
  .metin { flex: none; padding-top: 20px; text-align: center; }
  .metin .vaat { margin: 14px auto 20px; max-width: 36ch; }
  .vaat { color: var(--ikincil); font-size: 15px; }
  .kategoriler { flex: none; margin-block: 4px 2px; }
  .kategoriler .cip { min-height: 44px; padding-inline: 14px; }
  .aile-listesi { display: grid; gap: 10px; margin: 12px 0 0; padding: 0; list-style: none; }
  .basla { position: sticky; bottom: calc(10px + var(--alt)); }
  .alt-not { margin-top: 14px; }
  .secim .sayfa { min-height: 100%; }
  .baslik { font-size: clamp(28px, 8.3vw, 32px); margin: 5px 0; }
  .secenekler {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: repeat(3, 1fr);
    flex: 1 0 auto;
    gap: 11px;
    margin: 14px 0;
  }
  .secenek {
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-rows: minmax(84px, 1fr) auto;
    grid-template-columns: minmax(0, 1fr);
    background: var(--beyaz);
    color: var(--murekkep);
    border: 1px solid var(--kenarlik);
    border-radius: 17px;
    box-shadow: var(--golge-kart);
  }
  .secenek-resim { position: relative; min-height: 0; }
  .secenek-resim :global(.resim) { position: absolute; inset: 0; }
  .secenek-ad { min-height: 38px; padding: 4px 11px; border-top: 1px solid var(--cizgi); }
  .secenek-ad b, .test-giris b { font: 600 18px/1.12 var(--baslik); letter-spacing: -0.4px; }
  .secenek-ad :global(svg), .baglanti { color: var(--vurgu-yazi); }
  .test-giris { padding: 10px 14px; gap: 12px; }
  .test-giris small, .yuvarlak { color: var(--sari); }
  .baglanti { justify-content: center; font-size: 14px; font-weight: 600; }
  .turler { align-self: flex-start; }
  @media (max-height: 770px) {
    .ust { min-height: 58px; padding-block: 4px; }
    .secenekler { gap: 8px; margin: 10px 0; }
    .secenek { grid-template-rows: minmax(72px, 1fr) auto; }
    .metin .gosteri { font-size: 36px; }
  }
</style>
