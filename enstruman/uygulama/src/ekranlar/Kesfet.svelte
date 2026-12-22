<script lang="ts">
  // Keşfet: tek kaydırılan sayfada arama, "Sana uygun enstrümanı bul" testi, hızlı seçimler, "Hocayla baştan sona"
  // rafı, bölgeler (renk alanlı kutular), aileler, yükselenler, hedefler ve A'dan Z'ye hepsi. Bölge, aile, hedef ve
  // hızlı seçim bir koleksiyon ekranı açar (başlık, açıklama, süzgeç, sıralama).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { aramaTusu } from "../cekirdek/yardimci";
  import { secenekAdi } from "../icerik/katalog";
  import { HIZLI, aileSayisi, bolgeSayisi, hizliAdi, secenekKisa, suz, tamOkul, yukselenler } from "../icerik/kesif";
  import { TEST_ROZETI } from "../tasarim/resimler";
  import { BOLGE_ALAN, HEDEF_ALAN } from "../tasarim/alanlar";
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
      <span class="hap sayi">{t("{0} enstrüman", k.enstrumanlar.length)}</span>
    </header>

    <label class="arama">
      <Simge ad="ara" boyut={20} />
      <span class="gorunmez">{t("Enstrüman ara")}</span>
      <input type="search" bind:value={arama} placeholder={t("{0} enstrüman içinde ara", k.enstrumanlar.length)} autocomplete="off" enterkeyhint="search" onkeydown={aramaTusu} />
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
        <svg class="test-rozet" viewBox="0 0 64 64" aria-hidden="true">{@html TEST_ROZETI}</svg>
        <span class="test-yazi">
          <b>{t("Sana uygun enstrümanı bul")}</b>
          <small>{t("6 soru · 1 dakika")}</small>
        </span>
        <span class="test-ok" aria-hidden="true"><Simge ad="ileri" boyut={20} /></span>
      </button>

      <div class="cipler hizli" role="group" aria-label={t("Hızlı seçim")}>
        {#each HIZLI as h (h)}
          <button type="button" class="cip" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hizli", id: h } })}>{hizliAdi(h)}</button>
        {/each}
      </div>

      <section class="bolum">
        <div class="bolum-baslik">
          <h2 class="h2">{t("Hocayla baştan sona")}</h2>
          <button type="button" class="tumu" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hizli", id: "tam" } })}>{t("Tümü")}<Simge ad="sag" boyut={16} /></button>
        </div>
        <ul class="raf">
          {#each tam as e (e.id)}<li><EnstrumanKarti {e} tur="buyuk" /></li>{/each}
        </ul>
      </section>

      <section class="bolum">
        <h2 class="h2 bolum-baslik">{t("Dünyayı dolaş")}</h2>
        <ul class="bolgeler">
          {#each k.bolgeler as b (b.id)}
            {const { alan, resim } = $derived(BOLGE_ALAN[b.id] ?? { alan: "telli", resim: "telli" })}
            <li>
              <button type="button" class="bolge alan aile-{alan}" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "bolge", id: b.id } })}>
                <span class="bolge-resim"><AileSimgesi aile={resim} boyut={42} kalinlik={1.4} /></span>
                <b>{secenekKisa(b)}</b>
                <small class="sayi">{t("{0} enstrüman", bolgeSayisi(k, b.id))}</small>
              </button>
            </li>
          {/each}
        </ul>
      </section>

      <section class="bolum">
        <h2 class="h2 bolum-baslik">{t("Ailelerine göre")}</h2>
        <ul class="aileler">
          {#each k.aileler as a (a.id)}
            <li>
              <button type="button" class="aile alan aile-{a.id}" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "aile", id: a.id } })}>
                <AileSimgesi aile={a.id} boyut={34} kalinlik={1.6} />
                <b>{secenekKisa(a)}</b>
                <small class="sayi">{t("{0} enstrüman", aileSayisi(k, a.id))}</small>
              </button>
            </li>
          {/each}
        </ul>
      </section>

      {#if yukselen.length}
        <section class="bolum">
          <div class="bolum-baslik">
            <h2 class="h2">{t("Yükselenler")}</h2>
            <button type="button" class="tumu" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hizli", id: "yukselen" } })}>{t("Tümü")}<Simge ad="sag" boyut={16} /></button>
          </div>
          <ul class="raf">
            {#each yukselen as e (e.id)}<li><EnstrumanKarti {e} tur="buyuk" /></li>{/each}
          </ul>
        </section>
      {/if}

      <section class="bolum">
        <h2 class="h2 bolum-baslik">{t("Hedefine göre")}</h2>
        <ul class="hedefler">
          {#each k.hedefler as h (h.id)}
            {const s = $derived(HEDEF_ALAN[h.id] ?? { alan: "telli", simge: "nota" })}
            <li>
              <button type="button" class="hedef" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "hedef", id: h.id } })}>
                {#if s.aile}<AileSimgesi aile={s.aile} boyut={24} />{:else}<Simge ad={s.simge ?? "nota"} boyut={24} />{/if}
                <b>{secenekAdi(h)}</b>
              </button>
            </li>
          {/each}
        </ul>
      </section>

      <button type="button" class="dugme ikincil hepsi" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "tumu" } })}>
        {t("{0} enstrümanın tümünü gör", k.enstrumanlar.length)}<Simge ad="ileri" boyut={18} />
      </button>
    {/if}
  </div>
</main>

<style>
  .baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 20px 0 0;
  }

  .hap {
    flex: none;
    padding: 6px 10px;
    border-radius: 99px;
    background: var(--keten);
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 650;
  }

  .arama {
    margin-top: 12px;
  }

  .sayac {
    margin: 14px 0 8px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .liste {
    display: flex;
    flex-direction: column;
    gap: 12px;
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
    gap: 12px;
    width: 100%;
    min-height: 91px;
    margin-top: 16px;
    padding: 16px;
    border-radius: 23px;
    background: var(--vurgu);
    color: #102e28;
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .test-karti:active {
    transform: scale(0.985);
  }

  .test-rozet {
    flex: none;
    width: 54px;
    height: 54px;
  }

  .test-yazi {
    flex: 1;
    min-width: 0;
  }

  .test-yazi b {
    display: block;
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }

  .test-yazi small {
    display: block;
    margin-top: 4px;
    font-size: 13px;
    font-weight: 600;
  }

  .test-ok {
    display: grid;
    flex: none;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 1px solid #102e28;
    border-radius: 50%;
    background: var(--kagit-sabit);
  }

  .hizli {
    margin-top: 12px;
  }

  .bolum {
    margin-top: 26px;
  }

  .bolum-baslik {
    align-items: center;
  }

  .tumu {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    min-height: 44px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 700;
  }

  .raf {
    display: grid;
    grid-auto-columns: 209px;
    grid-auto-flow: column;
    gap: 12px;
    margin: 0 calc(-1 * var(--kenar));
    padding: 2px var(--kenar) 8px;
    overflow-x: auto;
    list-style: none;
    scroll-padding-inline: var(--kenar);
    scroll-snap-type: x proximity;
    scrollbar-width: none;
  }

  .raf::-webkit-scrollbar,
  .bolgeler::-webkit-scrollbar {
    display: none;
  }

  .raf li {
    display: flex;
    scroll-snap-align: start;
  }

  /* Bölgeler: iki satır, yana kayan renk alanlı kutular. */
  .bolgeler {
    display: grid;
    grid-auto-columns: 158px;
    grid-auto-flow: column;
    grid-template-rows: repeat(2, 108px);
    gap: 10px;
    margin: 0 calc(-1 * var(--kenar));
    padding: 3px var(--kenar) 6px;
    overflow-x: auto;
    list-style: none;
    scroll-padding-inline: var(--kenar);
    scroll-snap-type: x proximity;
    scrollbar-width: none;
  }

  .bolgeler li {
    display: flex;
    scroll-snap-align: start;
  }

  .bolge {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    width: 100%;
    padding: 12px;
    border-radius: 19px;
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  /* İç içe beyaz halkalar (sol üst). */
  .bolge::before {
    position: absolute;
    z-index: -1;
    width: 120px;
    height: 120px;
    border: 12px solid rgb(255 255 255 / 35%);
    border-radius: 50%;
    box-shadow:
      0 0 0 12px rgb(255 255 255 / 20%),
      0 0 0 24px rgb(255 255 255 / 15%);
    content: "";
    inset-block-start: -41px;
    inset-inline-start: -24px;
  }

  .bolge-resim {
    position: absolute;
    inset-block-start: 8px;
    inset-inline-end: 10px;
  }

  .bolge b {
    font-family: var(--baslik);
    font-size: 17px;
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.02em;
  }

  .bolge small {
    margin-top: 3px;
    font-size: 12px;
    font-weight: 600;
  }

  .aileler {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .aile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    height: 100%;
    min-height: 118px;
    padding: 11px 9px 11px 10px;
    border-radius: 17px;
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .aile :global(svg) {
    margin-bottom: 8px;
  }

  .aile b {
    max-width: 100%;
    font-size: 13.5px;
    font-weight: 750;
    line-height: 1.2;
    letter-spacing: -0.01em;
    -webkit-hyphens: auto;
    hyphens: auto;
    overflow-wrap: anywhere;
  }

  .aile small {
    margin-top: auto;
    padding-top: 6px;
    font-size: 12px;
  }

  .hedefler {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 9px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hedef {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    height: 100%;
    min-height: 64px;
    padding: 12px;
    border-radius: 15px;
    background: var(--keten);
    color: var(--murekkep);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .hedef :global(svg) {
    flex: none;
  }

  .hedef b {
    font-size: 14px;
    font-weight: 650;
    line-height: 1.25;
  }

  .bolge:active,
  .hedef:active,
  .aile:active {
    transform: scale(0.97);
  }

  .hepsi {
    width: 100%;
    margin: 26px 0 calc(28px + var(--alt));
  }

  @media (max-width: 350px) {
    .aileler {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }
</style>
