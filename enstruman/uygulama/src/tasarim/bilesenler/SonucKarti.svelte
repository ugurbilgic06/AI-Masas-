<script lang="ts">
  // Çalışın sonucu: başlık, puan ve telefonun duyduklarından satırlar.
  import { t } from "../../dil/dil";
  import type { Sonuc } from "../../muzik/degerlendir";
  import Simge from "./Simge.svelte";

  let { sonuc }: { sonuc: Sonuc } = $props();
</script>

<section class={["sonuc", { basarili: sonuc.basarili }]} aria-live="polite">
  <div class="ust">
    <span class="damga" aria-hidden="true"><Simge ad={sonuc.basarili ? "yildiz" : "kulaklik"} boyut={22} /></span>
    <div class="dolgu">
      <h3 class="h3">{sonuc.baslik}</h3>
      {#if sonuc.puan > 0}<span class="kucuk soluk-yazi">{t("Puan {0}/100", sonuc.puan)}</span>{/if}
    </div>
  </div>
  <ul>
    {#each sonuc.satirlar as s, i (i)}
      <li class={`durum-${s.durum}`}><span class="isaret" aria-hidden="true"></span><span class="metin">{s.metin}</span></li>
    {/each}
  </ul>
</section>

<style>
  .sonuc {
    padding: 16px 16px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
  }

  .sonuc.basarili {
    border-color: color-mix(in srgb, var(--basari) 35%, transparent);
  }

  .ust {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .damga {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: var(--keten);
    color: var(--ikincil);
  }

  .basarili .damga {
    background: var(--pirinc-zemin);
    color: var(--pirinc);
  }

  ul {
    display: grid;
    gap: 8px;
    margin-top: 12px;
  }

  li {
    display: flex;
    gap: 10px;
    font-size: 15px;
    line-height: 1.4;
  }

  .metin {
    color: var(--murekkep);
  }

  .isaret {
    flex: none;
    width: 8px;
    height: 8px;
    margin-top: 7px;
    border-radius: 50%;
    background: currentColor;
  }
</style>
