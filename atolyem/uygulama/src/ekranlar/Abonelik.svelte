<script lang="ts">
  // Abonelik: planı olanlara kalan süre ve yönetim, olmayanlara teklif.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { abonelikYonet, aboneMi, durum, geri, planAdi, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";

  const dk = $derived(Math.max(0, Math.floor((durum.kalan_sn ?? 0) / 60)));
</script>

<div class="ekran abonelik">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label="Geri"><Simge ad="geri" /></button>
    <span class="etiket">Abonelik</span>
  </header>

  <section class="bas">
    <h1 class="h1">Hocanla her ay çalış.</h1>
    <p>Canlı derste hoca işine bakar, sesle adım adım anlatır. Dakikaların her abonelik ayının başında yenilenir.</p>
  </section>

  {#if aboneMi()}
    <section class="plan">
      <span class="etiket">{planAdi(durum.plan)} aboneliği</span>
      <b class="h2">{dk} dk</b>
      <small>Bu ay kalan canlı ders süren.{durum.yenilenme ? ` ${tarihYaz(durum.yenilenme)} günü yenilenir.` : ""}</small>
      <button class="dugme ikincil orta" onclick={abonelikYonet}>Aboneliği yönet ya da iptal et</button>
    </section>
  {:else if satisMumkun()}
    <div class="teklif-yer">
      <Teklif baslik="Plan seç" />
    </div>
  {:else}
    <p class="bilgi">Abonelik şu an bu cihazda açılamıyor. Biraz sonra tekrar dene.</p>
  {/if}
</div>

<style>
  .geri {
    margin-left: -12px;
  }
  .bas {
    padding: 8px var(--kenar) 0;
  }
  .bas p {
    margin-top: 10px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .plan {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 24px var(--kenar) 0;
    padding-top: 16px;
    border-top: 1px solid var(--murekkep);
  }
  .plan small {
    font-size: 14px;
    color: var(--ikincil);
  }
  .plan .dugme {
    margin-top: 14px;
  }
  .teklif-yer {
    margin-top: 22px;
    padding: 20px var(--kenar) calc(24px + var(--alt));
    background: var(--beyaz);
    border-top: 1px solid var(--cizgi);
    flex: 1;
  }
  .bilgi {
    margin: 24px var(--kenar);
    color: var(--ikincil);
  }
</style>
