<script lang="ts">
  // Vuruş deseni: A aşağı, Y yukarı, X susturarak vuruş, V vurgulu aşağı, - boş. Çalarken o anki kutu yanar.
  import { t } from "../../dil/dil";

  let { desen, olcu = 4, vurus = -1 }: { desen: string; olcu?: number; vurus?: number } = $props();

  const kutular = $derived(desen.split(/\s+/).filter(Boolean));
  const adim = $derived(olcu / Math.max(1, kutular.length));
  const etkinKutu = $derived(vurus < 0 ? -1 : Math.floor(((vurus % olcu) + 1e-6) / adim));
  const AD: Record<string, string> = { A: t("aşağı"), Y: t("yukarı"), X: t("susturarak"), V: t("vurgulu aşağı"), "-": t("boş") };
  const sayim = $derived(
    kutular.map((_, i) => {
      const v = i * adim;
      return Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v) + 1) : t("ve");
    }),
  );
</script>

<div class="desen" role="img" aria-label={kutular.map((k) => AD[k] ?? k).join(", ")}>
  {#each kutular as k, i}
    <div class={["kutu", { etkin: i === etkinKutu, bos: k === "-" }]}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {#if k === "A" || k === "V"}
          <path d="M12 4v15M6 13l6 6 6-6" stroke-width={k === "V" ? 3 : 2} />
        {:else if k === "Y"}
          <path d="M12 20V5M6 11l6-6 6 6" />
        {:else if k === "X"}
          <path d="m7 7 10 10M17 7 7 17" />
        {:else}
          <path d="M9 12h6" />
        {/if}
      </svg>
      <span>{sayim[i]}</span>
    </div>
  {/each}
</div>

<style>
  .desen {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 6px;
  }

  .kutu {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 8px 2px 6px;
    border: 1px solid var(--cizgi);
    border-radius: 12px;
    background: var(--beyaz);
    color: var(--murekkep);
    transition: background-color 80ms linear;
  }

  .kutu svg {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .kutu span {
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 600;
  }

  .kutu.bos {
    color: var(--soluk);
  }

  .kutu.etkin {
    border-color: var(--vurgu-ustu);
    background: var(--vurgu);
    color: var(--vurgu-ustu);
  }

  .kutu.etkin span {
    color: var(--vurgu-ustu);
  }
</style>
