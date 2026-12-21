<script lang="ts">
  // Keşfet: tek kaydırılan sayfada arama, "Sana uygun enstrümanı bul" testi, hızlı seçimler, "Hocayla baştan sona"
  // rafı, bölgeler, aileler, yükselenler, hedefler ve A'dan Z'ye hepsi. Bölge, aile, hedef ve hızlı seçim bir
  // koleksiyon ekranı açar (başlık, açıklama, süzgeç, sıralama).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { secenekAdi } from "../icerik/katalog";
  import { HIZLI, aileSayisi, bolgeOrnekleri, bolgeSayisi, hedefSayisi, hizliAdi, secenekAcik, secenekKisa, suz, tamOkul, yukselenler } from "../icerik/kesif";
  import { enstrumanAdi } from "../icerik/katalog";
  import EnstrumanKarti from "../tasarim/bilesenler/EnstrumanKarti.svelte";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let arama = $state("");
  const k = $derived(ui.katalog);
  const sonuc = $derived(arama.trim() ? suz(k, { arama }) : []);
  const tam = $derived(tamOkul(k));
  const yukselen = $derived(yukselenler(k).filter((e) => e.katman !== "tam").slice(0, 8));
</script>

<main class="ekran sekmeli kesfet">
  <div class="sayfa">
    <header class="baslik">
      <h1 class="h1">{t("Keşfet")}</h1>
      <p class="alt-yazi">{t("{0} enstrüman · {1} bölge · {2} aile", k.enstrumanlar.length, k.bolgeler.length, k.aileler.length)}</p>
    </header>

    <label class="arama">
      <Simge ad="ara" boyut={20} />
      <span class="gorunmez">{t("Enstrüman ara")}</span>
      <input type="search" bind:value={arama} placeholder={t("{0} enstrüman içinde ara", k.enstrumanlar.length)} autocomplete="off" enterkeyhint="search" />
      {#if arama}<button type="button" class="ikon-dugme" aria-label={t("Aramayı temizle")} onclick={() => (arama = "")}><Simge ad="kapat" boyut={18} /></button>{/if}
    </label>

    {#if arama.trim()}
      <p class="sayac" aria-live="polite">{t("{0} sonuç", sonuc.length)}</p>
      {#if sonuc.length}
        <ul class="liste">
          {#each sonuc as e (e.id)}<li><EnstrumanKarti {e} /></li>{/each}
        </ul>
      {:else}
        <p class="kart bos">{t("Bulamadık. Başka bir ad ya da ülke dene: saz, flüt, Japonya...")}</p>
      {/if}
    {:else}
      <button type="button" class="test-karti" onclick={() => ui.git({ ad: "test" })}>
        <span class="test-yazi">
          <b>{t("Sana uygun enstrümanı bul")}</b>
          <small>{t("6 soru, 1 dakika. Hedefine, bütçene ve evine göre öneri.")}</small>
        </span>
        <span class="test-ok" aria-hidden="true"><Simge ad="ileri" boyut={22} /></span>
      </button>

      <div class="cipler hizli" role="group" aria-label={t("Hızlı seçim")}>
        {#each HIZLI as h (h)}
          <button type="button" class="cip" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hizli", id: h } })}>{hizliAdi(h)}</button>
        {/each}
      </div>

      <section class="bolum">
        <div class="bolum-baslik">
          <div>
            <h2 class="h2">{t("Hocayla baştan sona")}</h2>
            <p class="alt-yazi">{t("Dersleri hazır: telefon dinler, canlı hoca düzeltir.")}</p>
          </div>
        </div>
        <ul class="raf">
          {#each tam as e (e.id)}<li><EnstrumanKarti {e} tur="buyuk" /></li>{/each}
        </ul>
      </section>

      <section class="bolum">
        <div class="bolum-baslik">
          <div>
            <h2 class="h2">{t("Dünyayı dolaş")}</h2>
            <p class="alt-yazi">{t("{0} bölgenin çalgıları", k.bolgeler.length)}</p>
          </div>
        </div>
        <ul class="bolgeler">
          {#each k.bolgeler as b, i (b.id)}
            <li>
              <button type="button" class="bolge" style:--ton={`${(i * 33) % 360}`} onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "bolge", id: b.id } })}>
                <b>{secenekAdi(b)}</b>
                <small>{bolgeOrnekleri(k, b.id).map(enstrumanAdi).join(", ")}</small>
                <span class="sayi bolge-sayi">{t("{0} enstrüman", bolgeSayisi(k, b.id))}</span>
              </button>
            </li>
          {/each}
        </ul>
      </section>

      <section class="bolum">
        <div class="bolum-baslik">
          <div>
            <h2 class="h2">{t("Ailelerine göre")}</h2>
            <p class="alt-yazi">{t("Telli, yaylı, nefesli, vurmalı...")}</p>
          </div>
        </div>
        <ul class="aileler">
          {#each k.aileler as a (a.id)}
            <li>
              <button type="button" class="aile" style:--renk={`var(--aile-${a.id}, var(--vurgu))`} onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "aile", id: a.id } })}>
                <span class="aile-simge"><AileSimgesi aile={a.id} boyut={26} /></span>
                <b>{secenekKisa(a)}</b>
                <small class="sayi">{aileSayisi(k, a.id)}</small>
              </button>
            </li>
          {/each}
        </ul>
      </section>

      {#if yukselen.length}
        <section class="bolum">
          <div class="bolum-baslik">
            <div>
              <h2 class="h2">{t("Yükselenler")}</h2>
              <p class="alt-yazi">{t("Dünyada şu sıralar en çok merak edilenler")}</p>
            </div>
            <button type="button" class="bag" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hizli", id: "yukselen" } })}>{t("Tümü")}</button>
          </div>
          <ul class="raf">
            {#each yukselen as e (e.id)}<li><EnstrumanKarti {e} tur="buyuk" /></li>{/each}
          </ul>
        </section>
      {/if}

      <section class="bolum">
        <div class="bolum-baslik">
          <div>
            <h2 class="h2">{t("Hedefine göre")}</h2>
            <p class="alt-yazi">{t("Ne çalmak istediğinden başla")}</p>
          </div>
        </div>
        <ul class="hedefler">
          {#each k.hedefler as h (h.id)}
            <li>
              <button type="button" class="hedef" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hedef", id: h.id } })}>
                <b>{secenekAdi(h)}</b>
                <small>{secenekAcik(h)}</small>
                <span class="sayi hedef-sayi">{t("{0} enstrüman", hedefSayisi(k, h.id))}</span>
              </button>
            </li>
          {/each}
        </ul>
      </section>

      <button type="button" class="hepsi" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "tumu" } })}>
        <span><b>{t("A'dan Z'ye tüm enstrümanlar")}</b><small>{t("Aile, bölge, bütçe ve zorluğa göre süz")}</small></span>
        <Simge ad="sag" boyut={20} />
      </button>
    {/if}
  </div>
</main>

<style>
  .baslik {
    padding: 22px 0 2px;
  }

  .alt-yazi {
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.4;
  }

  .arama {
    margin-top: 14px;
  }

  .sayac {
    margin: 14px 0 8px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .liste {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0 0 28px;
    padding: 0;
    list-style: none;
  }

  .bos {
    margin-top: 14px;
    padding: 18px;
    color: var(--ikincil);
  }

  .test-karti {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    margin-top: 16px;
    padding: 18px 18px 18px 20px;
    border-radius: 22px;
    background: var(--vurgu);
    color: var(--ters);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .test-karti:active {
    transform: scale(0.985);
  }

  .test-yazi {
    flex: 1;
    min-width: 0;
  }

  .test-yazi b {
    display: block;
    font-size: 19px;
    font-weight: 750;
    line-height: 1.25;
  }

  .test-yazi small {
    display: block;
    margin-top: 4px;
    font-size: 14.5px;
    line-height: 1.4;
    opacity: 0.88;
  }

  .test-ok {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--ters) 18%, transparent);
  }

  .hizli {
    margin-top: 14px;
  }

  .bolum {
    margin-top: 30px;
  }

  .bolum-baslik {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .raf {
    display: grid;
    grid-auto-columns: minmax(158px, 46%);
    grid-auto-flow: column;
    gap: 12px;
    margin: 0 calc(-1 * var(--kenar));
    padding: 2px var(--kenar) 6px;
    overflow-x: auto;
    list-style: none;
    scroll-padding-inline: var(--kenar);
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .raf::-webkit-scrollbar {
    display: none;
  }

  .raf li {
    display: flex;
    scroll-snap-align: start;
  }

  .bolgeler,
  .hedefler {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .bolge,
  .hedef {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    height: 100%;
    min-height: 112px;
    padding: 14px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .bolge {
    border: 0;
    background: hsl(var(--ton) 60% 94%);
  }

  :global(:root[data-gorunum="koyu"]) .bolge {
    background: hsl(var(--ton) 25% 18%);
  }

  .bolge:active,
  .hedef:active,
  .aile:active,
  .hepsi:active {
    transform: scale(0.985);
  }

  .bolge b,
  .hedef b {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.25;
  }

  .bolge small,
  .hedef small {
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.35;
  }

  .bolge-sayi,
  .hedef-sayi {
    margin-top: auto;
    padding-top: 6px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
  }

  .aileler {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .aile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    width: 100%;
    height: 100%;
    min-height: 104px;
    padding: 12px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .aile-simge {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 13px;
    background: color-mix(in srgb, var(--renk) 14%, var(--beyaz));
    color: var(--renk);
  }

  .aile b {
    font-size: 14.5px;
    font-weight: 700;
    line-height: 1.25;
  }

  .aile small {
    color: var(--ikincil);
    font-size: 13px;
  }

  .hepsi {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin: 30px 0 calc(28px + var(--alt));
    padding: 16px 18px;
    border: 1.5px solid var(--murekkep);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }

  .hepsi span {
    flex: 1;
  }

  .hepsi b {
    display: block;
    font-size: 16.5px;
    font-weight: 700;
  }

  .hepsi small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
  }

  @media (max-width: 370px) {
    .aileler {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
