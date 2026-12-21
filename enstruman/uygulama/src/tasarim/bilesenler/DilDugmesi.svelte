<script lang="ts">
  // İlk ekranda ve Hesap'ta: dil değiştirme (ülkenin dili ne olursa olsun herkes kendi dilini seçebilsin).
  import { DILLER, dil, t } from "../../dil/dil";
  import { ui } from "../../cekirdek/uygulama.svelte";
  import Panel from "./Panel.svelte";
  import Simge from "./Simge.svelte";

  let { genis = false, afis = false }: { genis?: boolean; afis?: boolean } = $props();
  let acik = $state(false);
  const ad = DILLER.find((d) => d.kod === dil())?.ad ?? "";
</script>

<button type="button" class={genis ? "satir" : ["dil-dugme", { afis }]} aria-label={t("Dil: {0}. Değiştir", ad)} onclick={() => (acik = true)}>
  <Simge ad="dunya" boyut={genis ? 22 : 18} />
  {#if genis}
    <span class="dolgu">{t("Dil")}<small>{ad}</small></span>
    <Simge ad="sag" boyut={18} />
  {:else}
    <span>{ad}</span>
    <Simge ad="asagi" boyut={14} kalinlik={2.2} />
  {/if}
</button>

{#if acik}
  <Panel baslik={t("Dil")} kapat={() => (acik = false)}>
    <ul>
      {#each DILLER as d (d.kod)}
        <li>
          <button type="button" class="satir" lang={d.kod} aria-pressed={d.kod === dil()} onclick={() => ui.dilDegistir(d.kod)}>
            <span class="dolgu">{d.ad}</span>
            {#if d.kod === dil()}<Simge ad="tamam" />{/if}
          </button>
        </li>
      {/each}
    </ul>
    <p class="kucuk soluk-yazi not">{t("Canlı hoca seçtiğin dilde konuşur. Yeni diller geliyor.")}</p>
  </Panel>
{/if}

<style>
  .dil-dugme {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 8px 13px 8px 12px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  /* Karşılama afişinin limon zemininde: kâğıt zemin, çam çerçeve (her iki görünümde aynı). */
  .dil-dugme.afis {
    border-color: #102e28;
    background: var(--kagit-sabit);
    color: #102e28;
  }

  .not {
    margin-top: 14px;
  }
</style>
