<script lang="ts">
  // Acil şef: pişirirken bir şey ters gidince tarifsiz, tek dokunuşla 3 dakikalık canlı yardım (tasarım: GPT-6.3 Astra).
  import { t } from "../../dil/dil";
  import { acilEtiketi } from "../../icerik/acil";
  import { ACIL_SORUNLARI, type AcilSorun } from "../../icerik/tipler";
  import Simge from "./Simge.svelte";

  let { baslat }: { baslat: (sorun: AcilSorun) => void } = $props();

  const baslikId = $props.id();
  const sorunlar = $derived(ACIL_SORUNLARI.map((id) => ({ id, ad: acilEtiketi(id) })));
</script>

<section class="acil-sef" aria-labelledby={baslikId}>
  <h2 class="h2" id={baslikId}>{t("Yemek mi bozuluyor?")}</h2>
  <p class="acil-alt">{t("Şef 3 dakikada tencerene bakar, kurtarma yolunu söyler.")}</p>

  <div class="sorunlar">
    {#each sorunlar as sorun (sorun.id)}
      <button type="button" class={["sorun uzun-ad", sorun.id === "diger" && "sorun-diger"]} onclick={() => baslat(sorun.id)}>
        {sorun.ad}
      </button>
    {/each}
  </div>

  <p class="acil-not">
    <span class="not-simge" aria-hidden="true"><Simge ad="saat" boyut={15} /></span>
    <span>{t("Süren şefe bağlanınca işler.")}</span>
  </p>
</section>

<style>
  .acil-sef {
    margin-block: 8px 10px;
    padding: 22px var(--kenar);
    background: var(--sef-satiri);
    overflow-wrap: anywhere;
  }
  h2 { color: var(--marka-yazi); }
  .acil-alt, .acil-not {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.42;
  }
  .sorunlar {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
    margin-top: 11px;
  }
  .sorun {
    grid-column: span 2;
    min-height: 44px;
    padding: 8px 3px;
    border-radius: 12px;
    background: var(--kagit);
    font-size: 15px;
    font-weight: 720;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .sorun:nth-child(n+4) { grid-column: span 3; }
  .acil-not { display: flex; align-items: center; gap: 6px; font-size: 14px; }
  @media (max-width: 375px) { .sorun { font-size: 13.5px; } }
</style>
