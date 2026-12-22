<script lang="ts">
  // Teknik gösterimi: çizimli kareler, kare yazısı, önceki/sonraki ve oynat. Canlı derste hoca kareleri goster
  // aracıyla ilerletir (kullanıcı onunla birlikte yapar); kullanıcı oklarla gezebilir ya da oynatıp hareketi
  // döngüde izleyebilir. Sahneye dokunmak sonraki kareye geçer.
  import { t } from "../../cekirdek/dil";
  import { teknikCizimi, teknikYazi, type Teknik } from "../../icerik/teknikler";
  import Simge from "./Simge.svelte";
  import "../teknik.css";

  let {
    teknik,
    kare = $bindable(0),
    oynat = $bindable(false),
    onkapat,
  }: { teknik: Teknik; kare?: number; oynat?: boolean; onkapat?: () => void } = $props();

  const OYNAT_MS = 3200;
  const n = $derived(teknik.kareler.length);
  const k = $derived(Math.max(0, Math.min(n - 1, kare)));
  const ad = $derived(teknikYazi(teknik.ad));
  let svg = $state("");

  $effect(() => {
    const id = teknik.id;
    let iptal = false;
    svg = "";
    void teknikCizimi(id).then((s) => {
      if (!iptal) svg = s;
    });
    return () => {
      iptal = true;
    };
  });

  $effect(() => {
    if (!oynat || n < 2) return;
    const z = setInterval(() => (kare = (k + 1) % n), OYNAT_MS);
    return () => clearInterval(z);
  });

  function git(yeni: number) {
    oynat = false;
    kare = Math.max(0, Math.min(n - 1, yeni));
  }
</script>

<section class="gosterim" aria-label={t("Gösterim: {ad}", { ad })}>
  <div class="ust">
    <span class="ad"><span class="etiket mono">{t("GÖSTERİM")}</span><b>{ad}</b></span>
    {#if n > 1}
      <button class="ikon" onclick={() => (oynat = !oynat)} aria-pressed={oynat} aria-label={oynat ? t("Durdur") : t("Oynat")}>
        <Simge ad={oynat ? "dur" : "devam"} boyut={20} />
      </button>
    {/if}
    {#if onkapat}
      <button class="ikon" onclick={onkapat} aria-label={t("Gösterimi kapat")}><Simge ad="kapat" boyut={20} /></button>
    {/if}
  </div>
  <div class="cubuk" aria-hidden="true">
    {#each teknik.kareler as _, i (i)}<i class={{ dolu: i <= k }}></i>{/each}
  </div>
  <button class="sahne teknik-sahne" data-kare={k} onclick={() => git(k + 1 < n ? k + 1 : 0)} aria-label={t("Sonraki kare")}>
    {@html svg}
  </button>
  <div class="alt">
    <button class="ikon" onclick={() => git(k - 1)} disabled={k === 0} aria-label={t("Önceki kare")}><Simge ad="geri" boyut={22} /></button>
    <p aria-live="polite"><span class="mono">{k + 1}/{n}</span>{teknikYazi(teknik.kareler[k])}</p>
    <button class="ikon" onclick={() => git(k + 1)} disabled={k === n - 1} aria-label={t("Sonraki kare")}><Simge ad="sag" boyut={22} /></button>
  </div>
</section>

<style>
  .gosterim {
    margin-top: 6px;
  }

  .ust {
    display: flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
  }

  .ad {
    display: flex;
    flex: 1 1 auto;
    align-items: baseline;
    gap: 9px;
    min-width: 0;
  }

  .ad .etiket {
    flex: none;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.035em;
  }

  .ad b {
    overflow: hidden;
    font-size: 20px;
    font-weight: 720;
    font-stretch: 90%;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ikon {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
    padding: 0;
    border-radius: 8px;
    color: var(--murekkep);
  }

  .ikon:disabled {
    color: var(--cizgi-guclu);
    opacity: 1;
  }

  .ikon[aria-pressed="true"] {
    background: var(--alan);
  }

  .cubuk {
    display: flex;
    gap: 4px;
    margin: 2px 0 8px;
  }

  .cubuk i {
    flex: 1 1 0;
    height: 3px;
    border-radius: 2px;
    background: var(--cizgi);
  }

  .cubuk i.dolu {
    background: var(--murekkep);
  }

  .sahne {
    display: block;
    width: 100%;
    aspect-ratio: 256 / 160;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: 8px;
    background: var(--kagit);
  }

  .alt {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    align-items: center;
    gap: 6px;
    min-height: 58px;
    margin-top: 4px;
  }

  .alt p {
    font-size: clamp(17px, 4.6vw, 19px);
    font-weight: 520;
    line-height: 1.34;
    letter-spacing: -0.004em;
  }

  .alt .mono {
    margin-right: 8px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 600;
    vertical-align: 1px;
  }

  /* Kısa ekran (iPhone SE): çizim biraz küçülür, dört satırlık kare yazısı alttaki düğmelerin altında kalmaz.
     Enine geniş pencerede çizim yandaki sayfadadır, yer vardır. */
  @media (max-height: 700px) and (orientation: portrait) {
    .gosterim {
      margin-top: 0;
    }

    .sahne {
      width: 86%;
      margin-inline: auto;
    }

    .alt {
      margin-top: 2px;
    }
  }

  @media (max-height: 600px) and (orientation: portrait) {
    .sahne {
      width: 66%;
    }
  }
</style>
