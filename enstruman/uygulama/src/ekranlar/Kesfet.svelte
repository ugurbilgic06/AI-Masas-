<script lang="ts">
  // Keşfet: tek kaydırılan sayfada arama, "Sana uygun enstrümanı bul" testi, hızlı seçimler, "Hocayla baştan sona"
  // rafı, bölgeler (renk alanlı kutular), aileler, yükselenler, hedefler ve A'dan Z'ye hepsi. Bölge, aile, hedef ve
  // hızlı seçim bir koleksiyon ekranı açar (başlık, açıklama, süzgeç, sıralama).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { aramaTusu } from "../cekirdek/yardimci";
  import { secenekAdi } from "../icerik/katalog";
  import { HIZLI, aileSayisi, bolgeSayisi, hizliAdi, secenekKisa, suz, tamOkul, yukselenler } from "../icerik/kesif";
  import Dalgalar from "../tasarim/bilesenler/Dalgalar.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";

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
      <button type="button" class="test-karti canli-kart" onclick={() => ui.git({ ad: "test" })}>
        <Dalgalar /><Isaret boyut={40} />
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
  .baslik, .test-karti, .tumu, .hedef {
    display: flex;
    align-items: center;
    gap: 12px;
    justify-content: space-between;
  }
  .baslik { min-height: 78px; }
  .hap { background: var(--keten); border-radius: 20px; font-size: 13px; padding: 6px 11px; }
  .sayac, .bos { margin: 16px 0; color: var(--ikincil); }
  .bos { padding: 16px; }
  .liste { display: grid; gap: 10px; }
  .test-karti { width: 100%; padding: 14px 16px; margin: 15px 0; }
  .test-yazi { flex: 1; }
  .test-yazi b { font: 400 22px/1.1 var(--baslik); letter-spacing: -0.4px; }
  .test-yazi small { display: block; margin-top: 6px; color: var(--sari); }
  .test-ok { color: var(--sari); }
  .hizli .cip { padding-inline: 11px; font-size: 13px; border-color: var(--kenarlik); }
  .tumu { flex: none; white-space: nowrap; color: var(--vurgu-yazi); gap: 3px; font-size: 14px; font-weight: 600; }
  .raf, .bolgeler {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 206px;
    gap: 12px;
    overflow-x: auto;
    margin-inline: calc(-1 * var(--kenar));
    padding: 3px var(--kenar) 8px;
    scroll-snap-type: x proximity;
    scroll-padding: var(--kenar);
  }
  .raf li, .bolgeler li { scroll-snap-align: start; }
  .bolgeler { grid-template-rows: repeat(2, 1fr); grid-auto-columns: 45%; gap: 9px; }
  .aileler, .hedefler { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .bolge, .aile {
    width: 100%;
    height: 100%;
    min-height: 122px;
    border: 1px solid #915d3044;
    border-radius: 17px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 8px;
    box-shadow: var(--golge-kart);
  }
  .bolge::after, .aile::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: repeating-radial-gradient(circle at top right, transparent 0 5px, #86441022 5px 6px);
    -webkit-mask-image: linear-gradient(235deg, black, transparent 55%);
    mask-image: linear-gradient(235deg, black, transparent 55%);
  }
  .bolge { padding: 10px 12px; gap: 5px; justify-content: flex-end; }
  .bolge-resim { align-self: flex-end; margin-bottom: auto; }
  .bolge b, .aile b { font: 600 17px/1.1 var(--baslik); letter-spacing: -0.4px; -webkit-hyphens: auto; hyphens: auto; }
  .aile b { font-size: 16px; }
  .bolge small, .aile small { font-size: 12px; font-weight: 500; }
  .aile small { margin-top: auto; }
  .hedefler { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hedef { width: 100%; height: 100%; justify-content: start; padding: 10px; border: 1px solid var(--cizgi); background: var(--beyaz); color: var(--vurgu-yazi); border-radius: 14px; font-size: 14px; }
  .hepsi { margin-top: 24px; }
</style>
