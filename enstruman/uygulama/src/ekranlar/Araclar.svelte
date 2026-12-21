<script lang="ts">
  // Araçlar: akort (telefon dinler) ve metronom.
  import { onDestroy } from "svelte";
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../icerik/katalog";
  import { Metronom } from "../ders/metronom.svelte";
  import { sesMotoru } from "../ders/ses";
  import AkortPaneli from "../ders/AkortPaneli.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let { sekme: ilkSekme = "akort", enst: ilkEnst }: { sekme?: "akort" | "metronom"; enst?: string } = $props();

  // svelte-ignore state_referenced_locally
  let sekme = $state<"akort" | "metronom">(ilkSekme);
  const akortlular = $derived.by(() => {
    const benim = ui.kayit.enstrumanlar.map((id) => ui.enstruman(id)).filter((e) => !!e?.akortlar?.length);
    const tam = ui.katalog.enstrumanlar.filter((e) => e.katman === "tam" && e.akortlar?.length && !benim.some((b) => b!.id === e.id));
    return [...benim, ...tam].filter((e) => !!e);
  });
  // svelte-ignore state_referenced_locally
  let enstId = $state<string | undefined>(ilkEnst && ui.enstruman(ilkEnst)?.akortlar?.length ? ilkEnst : undefined);
  const enst = $derived(ui.enstruman(enstId) ?? akortlular[0]);

  // Seçili enstrüman çipi şeridin dışında kalmasın (ör. Keman beşinci sırada).
  let cipSeridi: HTMLDivElement | undefined = $state();
  $effect(() => {
    void enst?.id;
    cipSeridi?.querySelector<HTMLElement>(".sec")?.scrollIntoView({ block: "nearest", inline: "center" });
  });

  const metronom = new Metronom();
  // svelte-ignore state_referenced_locally
  metronom.degistir(80);

  onDestroy(() => {
    metronom.durdur();
    sesMotoru().mikrofonKapat();
  });

  function sekmeSec(s: "akort" | "metronom") {
    sekme = s;
    if (s === "akort") metronom.durdur();
    else sesMotoru().mikrofonKapat();
  }

  function baslatDurdur() {
    sesMotoru();
    if (metronom.calisiyor) metronom.durdur();
    else metronom.baslat();
  }
</script>

<main class="ekran sekmeli">
  <div class="sayfa">
    <header class="baslik">
      <p class="etiket">{t("Araçlar")}</p>
      <div class="segment" role="tablist" aria-label={t("Araçlar")}>
        <button type="button" role="tab" class={{ sec: sekme === "akort" }} aria-selected={sekme === "akort"} onclick={() => sekmeSec("akort")}>{t("Akort")}</button>
        <button type="button" role="tab" class={{ sec: sekme === "metronom" }} aria-selected={sekme === "metronom"} onclick={() => sekmeSec("metronom")}>{t("Metronom")}</button>
      </div>
    </header>

    {#if sekme === "akort"}
      <div class="cipler enstler" bind:this={cipSeridi} role="radiogroup" aria-label={t("Enstrüman")}>
        {#each akortlular as e (e.id)}
          <button type="button" class={["cip", { sec: e.id === enst?.id }]} role="radio" aria-checked={e.id === enst?.id} onclick={() => (enstId = e.id)}>{enstrumanAdi(e)}</button>
        {/each}
      </div>
      {#if enst}
        {#key enst.id}
          <AkortPaneli {enst} />
        {/key}
      {/if}
    {:else}
      <section class="metronom">
        <div class="vuruslar" aria-hidden="true">
          {#each { length: metronom.olcu } as _, i}
            <span class={{ yanik: metronom.vurus === i, ilk: i === 0 && metronom.olcu > 1 }}></span>
          {/each}
        </div>
        <div class="tempo-buyuk">
          <button type="button" class="ikon-dugme buyuk" aria-label={t("Yavaşlat")} onclick={() => metronom.degistir(metronom.tempo - 1)}><Simge ad="eksi" /></button>
          <span class="deger"><b class="sayi">{metronom.tempo}</b><small>{t("vuruş/dk")}</small></span>
          <button type="button" class="ikon-dugme buyuk" aria-label={t("Hızlandır")} onclick={() => metronom.degistir(metronom.tempo + 1)}><Simge ad="arti" /></button>
        </div>
        <input type="range" min="30" max="240" step="1" value={metronom.tempo} aria-label={t("Tempo")} oninput={(ev) => metronom.degistir(+(ev.currentTarget as HTMLInputElement).value)} />
        <div class="satirlar">
          <span class="etiket">{t("Ölçü")}</span>
          <div class="segment">
            {#each [2, 3, 4, 6] as o (o)}
              <button type="button" class={{ sec: metronom.olcu === o }} aria-pressed={metronom.olcu === o} onclick={() => (metronom.olcu = o)}>{o}</button>
            {/each}
          </div>
        </div>
        <div class="iki">
          <button type="button" class="dugme ikincil" onclick={() => metronom.dokun()}>{t("Dokunarak ayarla")}</button>
          <button type="button" class="dugme" onclick={baslatDurdur}><Simge ad={metronom.calisiyor ? "dur" : "cal"} boyut={18} /> {metronom.calisiyor ? t("Durdur") : t("Başlat")}</button>
        </div>
      </section>
    {/if}
  </div>
</main>

<style>
  .baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 22px 0 14px;
  }

  .enstler {
    margin-bottom: 8px;
  }

  .metronom {
    display: grid;
    gap: 22px;
    margin-top: 12px;
  }

  .vuruslar {
    display: flex;
    justify-content: center;
    gap: 12px;
  }

  .vuruslar span {
    width: 22px;
    height: 22px;
    border: 2px solid var(--kontrol-cizgi);
    border-radius: 50%;
    transition: background-color 60ms linear;
  }

  .vuruslar span.ilk {
    border-color: var(--vurgu);
  }

  .vuruslar span.yanik {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .vuruslar span.yanik.ilk {
    border-color: var(--pirinc);
    background: var(--pirinc);
  }

  .tempo-buyuk {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 18px;
  }

  .buyuk {
    width: 56px;
    height: 56px;
    border: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .deger {
    display: grid;
    justify-items: center;
    min-width: 140px;
  }

  .deger b {
    font-family: var(--baslik);
    font-size: 88px;
    font-weight: 400;
    line-height: 1;
  }

  .deger small {
    color: var(--ikincil);
    font-size: 13px;
  }

  input[type="range"] {
    width: 100%;
    accent-color: var(--vurgu);
  }

  .satirlar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .iki {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
</style>
