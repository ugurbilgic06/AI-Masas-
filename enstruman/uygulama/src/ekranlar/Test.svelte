<script lang="ts">
  // "Sana uygun enstrümanı bul": 6 kısa soru, sonra en uygun üç enstrüman nedenleriyle. Yanıtlar telefonda kalır.
  // İlk açılıştan (ilk=true) gelince "Bununla başla" seçimi kaydeder ve Çalış'a geçer; Keşfet'ten gelince enstrüman sayfasını açar.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { altMetin, enstrumanAdi } from "../icerik/katalog";
  import { koken, katmanRozeti } from "../icerik/kesif";
  import { oner, sorular, uyumYuzdesi, type SoruId, type Yanitlar } from "../icerik/test";
  import { HEDEF_ALAN } from "../tasarim/alanlar";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AnaSayfaDugmesi from "../tasarim/bilesenler/AnaSayfaDugmesi.svelte";

  let { ilk = false }: { ilk?: boolean } = $props();

  const liste = sorular();
  let sira = $state(0);
  let yanit = $state<Yanitlar>({});
  const bitti = $derived(sira >= liste.length);
  const soru = $derived(liste[Math.min(sira, liste.length - 1)]);
  const sonuc = $derived(bitti ? oner(ui.katalog, yanit, 3) : []);
  let kaydirici = $state<HTMLElement>();

  function sec(id: SoruId, deger: string) {
    yanit = { ...yanit, [id]: deger };
    // Seçim görünsün diye kısa bir an beklenir; hareket azaltılmışsa hemen geçilir.
    const az = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => ileri(), az ? 0 : 180);
  }

  function ileri() {
    sira = Math.min(liste.length, sira + 1);
    kaydirici?.scrollTo({ top: 0 });
  }

  function geri() {
    if (sira === 0) ui.geri();
    else {
      sira -= 1;
      kaydirici?.scrollTo({ top: 0 });
    }
  }

  function bastan() {
    yanit = {};
    sira = 0;
  }

  function basla(id: string) {
    if (ilk) ui.karsila(id);
    else ui.git({ ad: "enstruman", id });
  }
</script>

<main class={["ekran", "test", { sonuc: bitti }]} bind:this={kaydirici}>
  <header class="ust-cubuk">
    <button type="button" class="ikon-dugme cerceveli" aria-label={t("Geri")} onclick={geri}><Simge ad="geri" /></button>
    <span class="orta-baslik sayi">{bitti ? t("Sana uygun {0} enstrüman", sonuc.length) : t("Soru {0} / {1}", sira + 1, liste.length)}</span>
    {#if !bitti}
      <button type="button" class="ikon-dugme" aria-label={t("Kapat")} onclick={() => ui.geri()}><Simge ad="kapat" /></button>
    {:else}
      <AnaSayfaDugmesi />
    {/if}
  </header>

  <div class="sayfa">
    {#if !bitti}
      <div class="adimlar" role="progressbar" aria-valuemin={1} aria-valuemax={liste.length} aria-valuenow={sira + 1} aria-label={t("Soru {0}/{1}", sira + 1, liste.length)}>
        {#each liste as s, i (s.id)}<i class={{ bitti: i < sira, simdi: i === sira }}></i>{/each}
      </div>
      {#key soru.id}
        <h1 class="h1 soru">{soru.soru}</h1>
        <p class="alt-yazi">{soru.alt}</p>
        <ul class="yanitlar" role="radiogroup" aria-label={soru.soru}>
          {#each soru.yanitlar as y (y.id)}
            {const aile = $derived(y.simge?.startsWith("aile-") ? y.simge.slice(5) : y.simge ? HEDEF_ALAN[y.simge]?.aile : undefined)}
            {const alan = $derived(y.simge?.startsWith("aile-") ? y.simge.slice(5) : y.simge ? HEDEF_ALAN[y.simge]?.alan : undefined)}
            {const cizgi = $derived(y.simge && !y.simge.startsWith("aile-") ? HEDEF_ALAN[y.simge]?.simge : undefined)}
            <li role="presentation">
              <button type="button" class={["yanit", { sec: yanit[soru.id] === y.id }]} role="radio" aria-checked={yanit[soru.id] === y.id} onclick={() => sec(soru.id, y.id)}>
                {#if alan}
                  <span class="damga alan aile-{alan}" aria-hidden="true">
                    {#if aile}<AileSimgesi {aile} boyut={29} />{:else if cizgi}<Simge ad={cizgi} boyut={27} />{/if}
                  </span>
                {/if}
                <span class="dolgu"><b>{y.ad}</b>{#if y.alt}<small>{y.alt}</small>{/if}</span>
                <span class="radyo" aria-hidden="true">{#if yanit[soru.id] === y.id}<Simge ad="tamam" boyut={13} kalinlik={2.8} />{/if}</span>
              </button>
            </li>
          {/each}
        </ul>
        {#if soru.id !== "hedef" && !yanit[soru.id]}
          <button type="button" class="emin-degilim" onclick={ileri}>{t("Emin değilim")}</button>
        {/if}
      {/key}
    {:else if sonuc.length}
      {const ilkO = $derived(sonuc[0])}
      <h1 class="h1 oneri-baslik">{t("İlk önerim: {0}", enstrumanAdi(ilkO.e))}</h1>
      <div class="oneri-resim alan aile-{ilkO.e.aile}">
        <EnstrumanResmi e={ilkO.e} olcek={0.74} />
        <span class={["rozet", "rozet-sol", { tam: ilkO.e.katman === "tam" }]}>{katmanRozeti(ui.katalog, ilkO.e)}</span>
        <span class="rozet rozet-sag sayi">{t("%{0} uyum", uyumYuzdesi(ilkO.puan))}</span>
      </div>
      <p class="govde">{altMetin(ilkO.e)}</p>
      {#if ilkO.nedenler.length}
        <ul class="nedenler" aria-label={t("Neden uygun")}>
          {#each ilkO.nedenler as n (n)}<li>{n}</li>{/each}
        </ul>
      {/if}
      <button type="button" class="bag once-tani" onclick={() => ui.git({ ad: "enstruman", id: ilkO.e.id })}>{t("{0} sayfasına bak", enstrumanAdi(ilkO.e))}<Simge ad="sag" boyut={16} /></button>

      {#if sonuc.length > 1}
        <h2 class="h2 diger-baslik">{t("Bunlar da sana uygun")}</h2>
        <ol class="digerleri">
          {#each sonuc.slice(1) as o, i (o.e.id)}
            <li>
              <button type="button" class="kart eslesme" onclick={() => ui.git({ ad: "enstruman", id: o.e.id })}>
                <span class="eslesme-resim"><EnstrumanResmi e={o.e} olcek={0.9} /></span>
                <span class="dolgu">
                  <b>{i + 2}. {enstrumanAdi(o.e)}</b>
                  <small class="koken">{koken(ui.katalog, o.e)} · <span class="sayi">{t("%{0} uyum", uyumYuzdesi(o.puan))}</span></small>
                  {#if o.nedenler.length}<span class="nedenler kucuk">{#each o.nedenler.slice(0, 2) as n (n)}<span>{n}</span>{/each}</span>{/if}
                </span>
                <Simge ad="sag" boyut={18} />
              </button>
            </li>
          {/each}
        </ol>
      {/if}
      <div class="son-satir">
        <button type="button" class="bag" onclick={bastan}><Simge ad="tekrar" boyut={16} /> {t("Testi yeniden yap")}</button>
        <button type="button" class="bag" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "tumu" } })}>{t("Tüm enstrümanlara bak")}</button>
      </div>
    {/if}
  </div>

  {#if bitti && sonuc.length}
    <div class="alt-alan">
      <div class="sayfa ic"><button type="button" class="dugme basla" onclick={() => basla(sonuc[0].e.id)}>{t("{0} ile başla", enstrumanAdi(sonuc[0].e))}<Simge ad="ileri" boyut={20} /></button></div>
    </div>
  {/if}
</main>

<style>
  .test.sonuc {
    display: flex;
    flex-direction: column;
  }

  .test.sonuc > .sayfa {
    flex: 1 0 auto;
  }

  .bosluk-44 {
    flex: 0 0 44px;
  }

  .adimlar {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
  }

  .adimlar i {
    flex: 1;
    height: 7px;
    border-radius: 7px;
    background: var(--cizgi);
    transition: background var(--hizli) var(--egri);
  }

  .adimlar i.bitti {
    background: var(--vurgu-yazi);
  }

  .adimlar i.simdi {
    border: 1px solid var(--vurgu-ustu);
    background: var(--vurgu);
  }

  .soru {
    margin-top: 28px;
  }

  .alt-yazi {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .yanitlar {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 22px 0 0;
    padding: 0;
    list-style: none;
  }

  .yanit {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 68px;
    padding: 10px 14px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 16px;
    box-shadow: var(--golge-kart);
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition:
      background var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .yanit.sec {
    padding: 9px 13px;
    border: 2px solid var(--vurgu-yazi);
    background: var(--vurgu-zemin);
  }

  .yanit b {
    display: block;
    font-size: 16px;
    font-weight: 650;
    line-height: 1.3;
  }

  .yanit small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.35;
  }

  .damga {
    display: grid;
    flex: none;
    place-items: center;
    width: 46px;
    height: 46px;
    border-radius: 15px;
  }

  .radyo {
    display: grid;
    flex: none;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
  }

  .sec .radyo {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: #fff;
  }

  .emin-degilim {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 48px;
    margin: 8px 0 calc(24px + var(--alt));
    color: var(--vurgu-yazi);
    font-size: 14.5px;
    font-weight: 700;
  }

  /* ---------- sonuç ---------- */
  .oneri-baslik {
    margin-top: 12px;
  }

  .oneri-resim {
    height: 170px;
    margin-top: 16px;
    border-radius: var(--r-kart);
    box-shadow: var(--golge-kart);
  }

  .rozet-sol,
  .rozet-sag {
    position: absolute;
    z-index: 2;
    inset-block-start: 14px;
    max-width: calc(50% - 18px);
  }

  .rozet-sol {
    inset-inline-start: 14px;
  }

  .rozet-sag {
    inset-inline-end: 14px;
    background: var(--kagit-sabit);
    color: #301c13;
  }

  .govde {
    margin-top: 16px;
    font-size: 16px;
    line-height: 1.5;
  }

  .nedenler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .nedenler li,
  .nedenler span {
    padding: 5px 9px;
    border-radius: 99px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 12.5px;
    font-weight: 650;
    line-height: 1.3;
  }

  .nedenler.kucuk {
    margin-top: 8px;
  }

  .nedenler.kucuk span {
    padding: 4px 7px;
    font-size: 12px;
  }

  .once-tani {
    margin-top: 6px;
    text-decoration: none;
  }

  .diger-baslik {
    margin: 22px 0 12px;
  }

  .digerleri {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .eslesme {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    padding: 10px;
    color: var(--murekkep);
    text-align: start;
  }

  .eslesme-resim {
    position: relative;
    display: block;
    flex: none;
    width: 76px;
    height: 76px;
    overflow: hidden;
    border-radius: 16px;
  }

  .eslesme b {
    display: block;
    font-family: var(--baslik);
    font-size: 19px;
    font-weight: 600;
    line-height: 1.2;
  }

  .koken {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 12.5px;
  }

  .eslesme > :global(svg:last-child) {
    flex: none;
    color: var(--ikincil);
  }

  .son-satir {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 16px;
    margin: 18px 0 24px;
  }

  .ic {
    padding: 0;
  }

  .basla {
    width: 100%;
  }
</style>
