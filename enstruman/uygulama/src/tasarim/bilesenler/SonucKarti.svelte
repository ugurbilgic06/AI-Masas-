<script lang="ts">
  // Çalışın sonucu: başlık, puan ve telefonun duyduklarından satırlar.
  import { t } from "../../dil/dil";
  import type { Sonuc } from "../../muzik/degerlendir";
  import Dalgalar from "./Dalgalar.svelte";
  import Simge from "./Simge.svelte";

  let { sonuc }: { sonuc: Sonuc } = $props();
</script>

<section class={["sonuc", "canli-kart", { basarili: sonuc.basarili }]} aria-live="polite">
  <Dalgalar />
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
    --basari: #a5e5c9;
    --uyari: var(--sari);
    --tehlike: #ffb697;
    --ikincil: #ffebc4;
    --murekkep: #fff6e7;
  }

  .sonuc.basarili {
    border-color: var(--basari-cizgi);
  }

  h3 { color: var(--sari); font-weight: 500; }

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
    background: var(--altin);
    color: #351a09;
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
