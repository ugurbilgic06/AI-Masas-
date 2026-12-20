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
    margin-left: -11px;
  }

  .bas {
    padding: 13px var(--kenar) 0;
  }

  .bas .h1 {
    font-size: clamp(38px, 11.3vw, 48px);
    font-stretch: 73%;
  }

  .bas p {
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.47;
  }

  .plan {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin: 25px var(--kenar) 0;
    padding: 18px 0 calc(24px + var(--alt));
    border-top: 1px solid var(--murekkep);
  }

  .plan .h2 {
    margin: 1px 0;
    font-size: clamp(42px, 12vw, 54px);
    font-weight: 760;
    font-stretch: 76%;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -0.025em;
  }

  .plan small {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .plan .dugme {
    margin-top: 17px;
  }

  .teklif-yer {
    flex: 1;
    margin-top: 24px;
    padding: 21px var(--kenar) calc(24px + var(--alt));
    border-top: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .bilgi {
    margin: 24px var(--kenar) calc(24px + var(--alt));
    padding-top: 16px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.5;
  }
</style>
