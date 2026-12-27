<script lang="ts">
  // Araçlar: akort (telefon dinler) ve metronom. Enstrüman alttan açılan panelden seçilir.
  import { onMount } from "svelte";
  import { t } from "../dil/dil";
  import { calisirkenAcik } from "../cekirdek/platform";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../icerik/katalog";
  import { Metronom } from "../ders/metronom.svelte";
  import { sesMotoru } from "../ders/ses";
  import AkortPaneli from "../ders/AkortPaneli.svelte";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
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

  let enstPaneli = $state(false);

  const metronom = new Metronom();
  // svelte-ignore state_referenced_locally
  metronom.degistir(80);

  onMount(() => {
    const ekraniBirak = calisirkenAcik();
    return () => {
      ekraniBirak();
      metronom.durdur();
      sesMotoru().mikrofonKapat();
    };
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
    <h1 class="gorunmez">{t("Araçlar")}</h1>
    <div class="ust-segment" role="tablist" aria-label={t("Araçlar")}>
      <button type="button" role="tab" class={{ sec: sekme === "akort" }} aria-selected={sekme === "akort"} onclick={() => sekmeSec("akort")}>{t("Akort")}</button>
      <button type="button" role="tab" class={{ sec: sekme === "metronom" }} aria-selected={sekme === "metronom"} onclick={() => sekmeSec("metronom")}>{t("Metronom")}</button>
    </div>

    {#if sekme === "akort"}
      {#if enst}
        {#key enst.id}
          <AkortPaneli {enst}>
            {#snippet basSecici()}
              <button type="button" class="secici" aria-haspopup="dialog" onclick={() => (enstPaneli = true)}><AileSimgesi aile={enst.aile} boyut={18} />{enstrumanAdi(enst)}<Simge ad="asagi" boyut={18} /></button>
            {/snippet}
          </AkortPaneli>
        {/key}
      {/if}
    {:else}
      <section class="kart metronom">
        <div class="vuruslar" aria-hidden="true">
          {#each { length: metronom.olcu } as _, i}
            <span class={{ yanik: metronom.vurus === i, ilk: i === 0 && metronom.olcu > 1 }}></span>
          {/each}
        </div>
        <div class="tempo-buyuk">
          <button type="button" class="ikon-dugme cerceveli buyuk" aria-label={t("Yavaşlat")} onclick={() => metronom.degistir(metronom.tempo - 1)}><Simge ad="eksi" /></button>
          <span class="deger"><b class="sayi">{metronom.tempo}</b><small>{t("vuruş/dk")}</small></span>
          <button type="button" class="ikon-dugme cerceveli buyuk" aria-label={t("Hızlandır")} onclick={() => metronom.degistir(metronom.tempo + 1)}><Simge ad="arti" /></button>
        </div>
        <input type="range" min="30" max="240" step="1" value={metronom.tempo} aria-label={t("Tempo")} oninput={(ev) => metronom.degistir(+(ev.currentTarget as HTMLInputElement).value)} />
        <div class="satirlar">
          <h2 class="h3">{t("Ölçü")}</h2>
          <div class="segment">
            {#each [2, 3, 4, 6] as o (o)}
              <button type="button" class={{ sec: metronom.olcu === o }} aria-pressed={metronom.olcu === o} onclick={() => (metronom.olcu = o)}>{o}</button>
            {/each}
          </div>
        </div>
      </section>
      <div class="iki">
        <button type="button" class="dugme ikincil" onclick={() => metronom.dokun()}>{t("Dokunarak ayarla")}</button>
        <button type="button" class="dugme" onclick={baslatDurdur}><Simge ad={metronom.calisiyor ? "dur" : "cal"} boyut={18} /> {metronom.calisiyor ? t("Durdur") : t("Başlat")}</button>
      </div>
    {/if}
  </div>
</main>

{#if enstPaneli}
  <Panel baslik={t("Enstrüman")} kapat={() => (enstPaneli = false)}>
    <div class="grup" role="radiogroup" aria-label={t("Enstrüman")}>
      {#each akortlular as e (e.id)}
        <button type="button" class="satir" role="radio" aria-checked={e.id === enst?.id} onclick={() => { enstId = e.id; enstPaneli = false; }}>
          <EnstrumanRozeti {e} boyut={44} />
          <span class="dolgu">{enstrumanAdi(e)}</span>
          {#if e.id === enst?.id}<Simge ad="tamam" boyut={20} />{/if}
        </button>
      {/each}
    </div>
  </Panel>
{/if}

<style>
  .ust-segment {
    display: flex;
    gap: 4px;
    margin-top: 16px;
    padding: 4px;
    border-radius: 17px;
    background: var(--keten);
  }

  .ust-segment button {
    flex: 1;
    min-height: 48px;
    padding-inline: 12px;
    border: 1px solid transparent;
    border-radius: 13px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 700;
  }

  .ust-segment button.sec {
    border-color: var(--kontrol-cizgi);
    background: var(--beyaz);
    box-shadow: 0 1px 4px rgb(48 28 19 / 7%);
    color: var(--murekkep);
  }

  .ust-segment + :global(*) {
    margin-top: 16px;
  }

  .metronom {
    display: grid;
    gap: 22px;
    margin-top: 16px;
    padding: 18px 12px;
    border-radius: var(--r-kart);
    grid-template-columns: minmax(0, 1fr);
  }

  .vuruslar {
    display: flex;
    justify-content: center;
    gap: 12px;
  }

  .vuruslar span {
    width: 24px;
    height: 24px;
    border: 2px solid var(--kontrol-cizgi);
    background: var(--keten);
    border-radius: 50%;
    transition: background-color 60ms linear;
  }

  .vuruslar span.ilk {
    border-color: var(--vurgu-yazi);
  }

  .vuruslar span.yanik {
    border-color: #835125;
    background: var(--altin);
  }

  .vuruslar span.yanik.ilk {
    background: var(--sari);
  }

  .tempo-buyuk {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .buyuk {
    width: 56px;
    height: 56px;
    background: var(--beyaz);
  }

  .deger {
    display: grid;
    justify-items: center;
    min-width: 0;
    flex: 1;
  }

  .deger b {
    font-family: var(--baslik);
    font-size: clamp(54px, 18vw, 76px);
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.05em;
  }

  .deger small {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
  }

  input[type="range"] {
    width: 100%;
    height: 48px;
    accent-color: var(--vurgu-yazi);
  }

  .satirlar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .satirlar .h3 {
    flex: none;
  }

  .iki {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 14px;
  }
</style>
