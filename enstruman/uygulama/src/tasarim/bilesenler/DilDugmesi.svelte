<script lang="ts">
  // İlk ekranda ve Hesap'ta: dil değiştirme (ülkenin dili ne olursa olsun herkes kendi dilini seçebilsin).
  import { DILLER, dil, t } from "../../dil/dil";
  import { ui } from "../../cekirdek/uygulama.svelte";
  import Panel from "./Panel.svelte";
  import Simge from "./Simge.svelte";

  let { genis = false }: { genis?: boolean } = $props();
  let acik = $state(false);
  const ad = DILLER.find((d) => d.kod === dil())?.ad ?? "";
</script>

<button type="button" class={genis ? "satir" : "dil-dugme"} aria-label={t("Dil: {0}. Değiştir", ad)} onclick={() => (acik = true)}>
  <Simge ad="dunya" boyut={genis ? 22 : 19} />
  {#if genis}
    <span class="dolgu">{t("Dil")}<small>{ad}</small></span>
    <Simge ad="sag" boyut={18} />
  {:else}
    <span>{ad}</span>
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
    <p class="kucuk soluk-yazi not">{t("Ders metinlerinin İngilizcesi hazırlanıyor; canlı hoca seçtiğin dilde konuşur. Yeni diller geliyor.")}</p>
  </Panel>
{/if}

<style>
  .dil-dugme {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 6px 13px 6px 10px;
    border: 1px solid var(--cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    font-size: 14.5px;
    font-weight: 600;
  }

  .not {
    margin-top: 14px;
  }
</style>
