<script lang="ts">
  // "Sana uygun enstrümanı bul": 6 kısa soru, sonra en uygun üç enstrüman nedenleriyle. Yanıtlar telefonda kalır.
  // İlk açılıştan (ilk=true) gelince "Bununla başla" seçimi kaydeder ve Çalış'a geçer; Keşfet'ten gelince enstrüman sayfasını açar.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../icerik/katalog";
  import { koken, katmanRozeti } from "../icerik/kesif";
  import { oner, sorular, uyumYuzdesi, type SoruId, type Yanitlar } from "../icerik/test";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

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

<main class="ekran test" bind:this={kaydirici}>
  <header class="ust-cubuk">
    <button type="button" class="ikon-dugme" aria-label={t("Geri")} onclick={geri}><Simge ad="geri" /></button>
    {#if !bitti}
      <div class="ilerleme" role="progressbar" aria-valuemin={1} aria-valuemax={liste.length} aria-valuenow={sira + 1} aria-label={t("Soru {0}/{1}", sira + 1, liste.length)}>
        {#each liste as s, i (s.id)}<i class={{ dolu: i <= sira }}></i>{/each}
      </div>
      <span class="sayac sayi">{sira + 1}/{liste.length}</span>
    {:else}
      <span class="etiket">{t("Sana uygun enstrüman")}</span>
    {/if}
  </header>

  <div class="sayfa">
    {#if !bitti}
      {#key soru.id}
        <h1 class="h1 soru">{soru.soru}</h1>
        <p class="alt-yazi">{soru.alt}</p>
        <ul class={["yanitlar", { genis: soru.yanitlar.length > 4 && soru.yanitlar.every((y) => !y.alt) }]} role="radiogroup" aria-label={soru.soru}>
          {#each soru.yanitlar as y (y.id)}
            <li>
              <button type="button" class={["yanit", { sec: yanit[soru.id] === y.id }]} role="radio" aria-checked={yanit[soru.id] === y.id} onclick={() => sec(soru.id, y.id)}>
                {#if y.simge?.startsWith("aile-")}
                  <span class="yanit-simge" style:--renk="var(--{y.simge})"><AileSimgesi aile={y.simge.slice(5)} boyut={22} /></span>
                {/if}
                <span class="dolgu"><b>{y.ad}</b>{#if y.alt}<small>{y.alt}</small>{/if}</span>
                <span class="halka" aria-hidden="true">{#if yanit[soru.id] === y.id}<Simge ad="tamam" boyut={15} kalinlik={2.6} />{/if}</span>
              </button>
            </li>
          {/each}
        </ul>
        {#if soru.id !== "hedef" && !yanit[soru.id]}
          <button type="button" class="bag atla" onclick={ileri}>{t("Bu soruyu geç")}</button>
        {/if}
      {/key}
    {:else}
      <h1 class="h1">{t("Sana en uygun üç enstrüman")}</h1>
      <p class="alt-yazi">{t("Yanıtlarına göre sıraladık. Hepsinde akort ve canlı hoca var.")}</p>
      <ol class="sonuclar">
        {#each sonuc as o, i (o.e.id)}
          <li class={["sonuc", "kart", { ilk: i === 0 }]}>
            <div class="sonuc-ust">
              <EnstrumanRozeti e={o.e} boyut={i === 0 ? 64 : 52} />
              <div class="dolgu">
                <p class="etiket">{koken(ui.katalog, o.e)}</p>
                <h2 class="h2">{enstrumanAdi(o.e)}</h2>
                <p class="rozet">{katmanRozeti(ui.katalog, o.e)}</p>
              </div>
              <span class="uyum sayi" aria-label={t("Uyum %{0}", uyumYuzdesi(o.puan))}>%{uyumYuzdesi(o.puan)}</span>
            </div>
            {#if o.nedenler.length}
              <ul class="nedenler" aria-label={t("Neden uygun")}>
                {#each o.nedenler as n (n)}<li class="cip kucuk-cip"><Simge ad="tamam" boyut={13} kalinlik={2.4} /> {n}</li>{/each}
              </ul>
            {/if}
            <div class="sonuc-dugmeler">
              <button type="button" class={["dugme", { ikincil: i > 0 }]} onclick={() => basla(o.e.id)}>{t("Bununla başla")}</button>
              {#if ilk}<button type="button" class="bag" onclick={() => ui.git({ ad: "enstruman", id: o.e.id })}>{t("Önce tanı")}</button>{/if}
            </div>
          </li>
        {/each}
      </ol>
      <div class="son-satir">
        <button type="button" class="bag" onclick={bastan}><Simge ad="tekrar" boyut={16} /> {t("Testi yeniden yap")}</button>
        <button type="button" class="bag" onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "tumu" } })}>{t("Tüm enstrümanlara bak")}</button>
      </div>
    {/if}
  </div>
</main>

<style>
  .test .ust-cubuk {
    gap: 12px;
  }

  .ilerleme {
    display: flex;
    flex: 1;
    gap: 5px;
    min-width: 0;
  }

  .ilerleme i {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    background: var(--keten);
    transition: background var(--hizli) var(--egri);
  }

  .ilerleme i.dolu {
    background: var(--vurgu);
  }

  .sayac {
    min-width: 36px;
    color: var(--ikincil);
    font-size: 14px;
    text-align: end;
  }

  .soru {
    margin-top: 10px;
    text-wrap: balance;
  }

  .alt-yazi {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .yanitlar {
    display: grid;
    gap: 10px;
    margin: 22px 0 0;
    padding: 0;
    list-style: none;
  }

  .yanitlar.genis {
    grid-template-columns: 1fr 1fr;
  }

  .yanit {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 64px;
    padding: 12px 14px;
    border: 1.5px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition:
      border-color var(--hizli) var(--egri),
      background var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .yanit:active {
    transform: scale(0.985);
  }

  .yanit.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .yanit b {
    display: block;
    font-size: 16.5px;
    font-weight: 650;
    line-height: 1.3;
  }

  .yanit small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
  }

  .yanit-simge {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--renk) 14%, var(--beyaz));
    color: var(--renk);
  }

  .halka {
    display: grid;
    flex: none;
    place-items: center;
    width: 24px;
    height: 24px;
    margin-inline-start: auto;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
    color: var(--ters);
  }

  .sec .halka {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .atla {
    display: block;
    margin: 14px auto 0;
  }

  .sonuclar {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
  }

  .sonuc {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
  }

  .sonuc.ilk {
    border-color: var(--vurgu);
    box-shadow: 0 0 0 1px var(--vurgu);
  }

  .sonuc-ust {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .rozet {
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .uyum {
    flex: none;
    align-self: flex-start;
    padding: 4px 9px;
    border-radius: 999px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 700;
  }

  .nedenler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .kucuk-cip {
    min-height: 30px;
    padding: 4px 10px;
    font-size: 13.5px;
  }

  .sonuc-dugmeler {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .sonuc-dugmeler .dugme {
    flex: 1;
  }

  .son-satir {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px 18px;
    margin: 18px 0 calc(24px + var(--alt));
  }
</style>
