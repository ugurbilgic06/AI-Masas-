<script lang="ts">
  // Keşfet: dünyanın enstrümanları. Arama, aile ve bölge süzgeci; süzgeç yokken katmanlara göre bölümler.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { altMetin, enstrumanAdi, secenekAdi, suz } from "../icerik/katalog";
  import type { Enstruman } from "../icerik/tipler";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let arama = $state("");
  let aile = $state<string | null>(null);
  let bolge = $state<string | null>(null);

  const k = $derived(ui.katalog);
  const suzuldu = $derived(!!arama.trim() || !!aile || !!bolge);
  const sonuc = $derived(suz(k, { arama, aile, bolge }));
  const bolumler = $derived([
    { id: "tam", baslik: t("Derslerle öğren"), alt: t("Telefon dinler, canlı hoca düzeltir."), liste: k.enstrumanlar.filter((e) => e.katman === "tam") },
    { id: "baslangic", baslik: t("Dersleri yakında"), alt: t("Şimdilik hocayla tanış ve akort et."), liste: k.enstrumanlar.filter((e) => e.katman === "baslangic") },
    { id: "tanis", baslik: t("Dünyanın enstrümanlarıyla tanış"), alt: t("Canlı hoca anlatır, sorularını yanıtlar."), liste: k.enstrumanlar.filter((e) => e.katman === "tanis") },
  ]);
  const bolgeAdi = (id: string) => secenekAdi(k.bolgeler.find((b) => b.id === id));
</script>

{#snippet satir(e: Enstruman)}
  <li>
    <button type="button" class="satir" onclick={() => ui.git({ ad: "enstruman", id: e.id })}>
      <EnstrumanRozeti {e} boyut={46} />
      <span class="dolgu">{enstrumanAdi(e)}<small>{altMetin(e)}</small></span>
      <Simge ad="sag" boyut={18} />
    </button>
  </li>
{/snippet}

<main class="ekran sekmeli">
  <div class="sayfa">
    <header class="baslik">
      <p class="etiket">{t("Keşfet")}</p>
      <h1 class="h1">{t("Dünyanın {0} enstrümanı", k.enstrumanlar.length)}</h1>
    </header>

    <label class="arama">
      <Simge ad="ara" boyut={20} />
      <span class="gorunmez">{t("Enstrüman ara")}</span>
      <input type="search" bind:value={arama} placeholder={t("Ara: saz, flüt, Japonya...")} autocomplete="off" enterkeyhint="search" />
      {#if arama}<button type="button" class="ikon-dugme" aria-label={t("Aramayı temizle")} onclick={() => (arama = "")}><Simge ad="kapat" boyut={18} /></button>{/if}
    </label>

    <div class="cipler suzgec" role="group" aria-label={t("Aile")}>
      <button type="button" class={["cip", { sec: !aile }]} onclick={() => (aile = null)}>{t("Tüm aileler")}</button>
      {#each k.aileler as a (a.id)}
        <button type="button" class={["cip", { sec: aile === a.id }]} aria-pressed={aile === a.id} onclick={() => (aile = aile === a.id ? null : a.id)}>{secenekAdi(a)}</button>
      {/each}
    </div>
    <div class="cipler suzgec" role="group" aria-label={t("Bölge")}>
      <button type="button" class={["cip", { sec: !bolge }]} onclick={() => (bolge = null)}>{t("Tüm dünya")}</button>
      {#each k.bolgeler as b (b.id)}
        <button type="button" class={["cip", { sec: bolge === b.id }]} aria-pressed={bolge === b.id} onclick={() => (bolge = bolge === b.id ? null : b.id)}>{secenekAdi(b)}</button>
      {/each}
    </div>

    {#if suzuldu}
      <section class="bolum">
        <p class="kucuk soluk-yazi" aria-live="polite">{t("{0} enstrüman", sonuc.length)}</p>
        {#if sonuc.length}
          <ul class="liste">{#each sonuc as e (e.id)}{@render satir(e)}{/each}</ul>
        {:else}
          <p class="bos">{t("Bu aramayla enstrüman bulunamadı.")}</p>
        {/if}
      </section>
    {:else}
      {#each bolumler as b (b.id)}
        <section class="bolum">
          <div class="bolum-ust">
            <h2 class="h3">{b.baslik}</h2>
            <p class="kucuk soluk-yazi">{b.alt}</p>
          </div>
          {#if b.id === "tanis"}
            {#each k.bolgeler as bg (bg.id)}
              {const liste = $derived(b.liste.filter((e) => e.bolge === bg.id))}
              {#if liste.length}
                <h3 class="etiket bolge-adi">{bolgeAdi(bg.id)}</h3>
                <ul class="liste">{#each liste as e (e.id)}{@render satir(e)}{/each}</ul>
              {/if}
            {/each}
          {:else}
            <ul class="liste">{#each b.liste as e (e.id)}{@render satir(e)}{/each}</ul>
          {/if}
        </section>
      {/each}
    {/if}
  </div>
</main>

<style>
  .baslik {
    padding: 22px 0 16px;
  }

  .suzgec {
    margin-top: 10px;
  }

  .bolum-ust {
    margin-bottom: 4px;
  }

  .bolge-adi {
    margin: 18px 0 2px;
  }

  .liste .satir {
    gap: 12px;
    padding: 10px 0;
  }

  .bos {
    padding: 24px 0;
    color: var(--ikincil);
  }
</style>
