<script lang="ts">
  // Teknik gösterimi: çizimli kareler, kare yazısı, önceki/sonraki ve oynat. Canlı derste hoca kareleri goster
  // aracıyla ilerletir (kullanıcı onunla birlikte yapar); kullanıcı oklarla gezebilir ya da oynatıp hareketi
  // döngüde izleyebilir. Sahneye dokunmak sonraki kareye geçer.
  import { t } from "../../cekirdek/dil";
  import { teknikCizimi, teknikYazi, type Teknik } from "../../icerik/teknikler";
  import Hareket from "./Hareket.svelte";
  import Simge from "./Simge.svelte";
  import "../teknik.css";

  let {
    teknik,
    kare = $bindable(0),
    oynat = $bindable(false),
  }: { teknik: Teknik; kare?: number; oynat?: boolean; } = $props();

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

  export function bastan() {
    kare = 0;
    oynat = true;
  }

  function git(yeni: number) {
    oynat = false;
    kare = Math.max(0, Math.min(n - 1, yeni));
  }
</script>

<section class="gosterim" aria-label={t("Gösterim: {ad}", { ad })}>
  <Hareket metin={teknikYazi(teknik.kareler[k])} boyut={49} />
  <button class="sahne teknik-sahne" data-kare={k} onclick={() => git((k + 1) % n)} aria-label={t("Sonraki kare")}>
    {@html svg}
  </button>
  <div class="alt">
    <button onclick={() => git(k - 1)} disabled={k === 0} aria-label={t("Önceki kare")}><Simge ad="geri" /></button>
    <p>{ad} <span class="mono">{k + 1}/{n}</span></p>
    {#if n > 1}
      <button onclick={() => (oynat = !oynat)} aria-pressed={oynat} aria-label={oynat ? t("Durdur") : t("Oynat")}>
        <Simge ad={oynat ? "dur" : "devam"} />
      </button>
    {/if}
    <button onclick={() => git(k + 1)} disabled={k === n - 1} aria-label={t("Sonraki kare")}><Simge ad="sag" /></button>
  </div>
</section>

<style>
  .gosterim {
    display: grid;
    grid-template-rows: auto minmax(86px, 1fr) auto;
    min-width: 0;
    text-align: center;
    padding-top: 10px;
  }

  /* Çizimdeki ip ve tığ ekran kenarına kadar uzanır. */
  .sahne {
    position: relative;
    background: var(--goster-isik);
    width: calc(100% + 2 * var(--pay, 0px));
    margin-inline-start: calc(-1 * var(--pay, 0px));
  }

  .sahne :global(.teknik-svg) {
    position: absolute;
    inset: 0;
    height: 100%;
    filter: drop-shadow(0 3px 8px var(--urun-golge));
  }

  .alt { display: flex; align-items: center; justify-content: center; color: var(--marka); }
  .alt p { font-size: 15px; font-weight: 800; }
  .mono { color: var(--ikincil); margin-left: 4px; }
  .alt button { display: grid; place-items: center; border-radius: 50%; }
  .alt button:disabled { opacity: .45; }
  .alt button[aria-pressed="true"] { background: var(--marka-zemin); }
</style>
