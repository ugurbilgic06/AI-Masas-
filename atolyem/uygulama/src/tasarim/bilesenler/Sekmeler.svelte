<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "../../cekirdek/dil";
  import { sekme, sekmeAc, type Sekme } from "../../cekirdek/uygulama.svelte";

  let { merkez }: { merkez?: Snippet } = $props();

  const SEKMELER: { id: Sekme; ad: string }[] = [
    { id: "kesfet", ad: t("Keşfet") },
    { id: "atolyeler", ad: t("Atölyeler") },
    { id: "fotograf", ad: t("Fotoğraftan yap") },
    { id: "projelerim", ad: t("Projelerim") },
  ];
</script>

<nav class={merkez ? "bolumler" : "sekmeler"} aria-label={t("Bölümler")}>
  {#each SEKMELER as s (s.id)}
    {const secili = $derived(merkez ? s.id === "kesfet" : sekme.aktif === s.id)}
    {#if merkez && s.id === "fotograf"}
      <div class="merkez">{@render merkez()}</div>
    {/if}
    <button class="sekme" aria-label={s.ad} aria-current={secili ? "page" : undefined} onclick={() => sekmeAc(s.id)}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        {#if s.id === "kesfet"}
          {#if secili}
            <circle cx="16" cy="16" r="13.4" fill="currentColor" stroke="none" />
            <path d="M24.3 7.7L18.8 18.8L7.7 24.3L13.2 13.2Z" fill="var(--pusula)" stroke="none" />
            <path d="M7.7 24.3L13.2 13.2L18.8 18.8Z" fill="var(--ibre)" stroke="none" />
            <circle cx="16" cy="16" r="1.7" fill="currentColor" stroke="none" />
          {:else}
            <circle cx="16" cy="16" r="12.5" />
            <path d="M23.7 8.3L18.7 18.7L8.3 23.7L13.3 13.3ZM13.3 13.3L18.7 18.7" />
          {/if}
        {:else if s.id === "atolyeler"}
          <circle cx="14.7" cy="18.5" r="10.8" fill={secili ? "currentColor" : "none"} stroke={secili ? "none" : "currentColor"} />
          <path stroke={secili ? "var(--secili)" : "currentColor"} stroke-width={secili ? 1.7 : 2}
            d="M7.4 10.6C14 11 20.7 15.3 24.5 22.8M4.7 14.5C11.7 15.1 18.1 19.2 21.5 26.6M4 19C9.7 19.6 14.9 23.3 17.1 29M16.5 13.4Q18.7 11.1 21.2 10M20.3 16.8Q22.1 14.7 24.4 13.9" />
          <path d="M11.8 8.1L15.7 2.8M18.9 8.5L24.6 3.5M21.4 27Q24.5 29.6 28.8 27.6" />
          <g fill="currentColor" stroke="none">
            <circle cx="15.7" cy="2.8" r="1.55" /><circle cx="24.6" cy="3.5" r="1.55" />
          </g>
        {:else if s.id === "fotograf"}
          <path fill={secili ? "currentColor" : "none"} d="M6.3 9H9L11.1 5.9Q11.8 4.9 13.1 4.9H18.9Q20.2 4.9 20.9 5.9L23 9H25.7Q29 9 29 12.4V23.6Q29 27 25.6 27H6.4Q3 27 3 23.6V12.4Q3 9 6.3 9Z" />
          <circle cx="16" cy="17.8" r="5.65" stroke={secili ? "var(--secili)" : "currentColor"} />
          <circle cx="24.5" cy="13" r="1.15" fill={secili ? "var(--secili)" : "currentColor"} stroke="none" />
        {:else}
          <path fill={secili ? "currentColor" : "none"} stroke={secili ? "none" : "currentColor"} d="M3.2 10V8.7Q3.2 5.4 6.6 5.4H12Q13.3 5.4 14.2 6.5L16.2 9H25.3Q28.8 9 28.8 12.5V23.2Q28.8 26.8 25.2 26.8H6.8Q3.2 26.8 3.2 23.2Z" />
          <path d="M3.2 13H28.8M12.3 19.3H19.7" stroke={secili ? "var(--secili)" : "currentColor"} />
        {/if}
      </svg>
      {#if merkez || secili}<span>{s.ad}</span>{/if}
    </button>
  {/each}
</nav>

<style>
  .sekmeler {
    position: fixed;
    left: calc(var(--sol) + clamp(10px, 50vw - 172px, 23px));
    right: calc(var(--sag) + clamp(10px, 50vw - 172px, 23px));
    bottom: var(--menu-alt);
    margin-inline: auto;
    max-width: 400px;
    z-index: 20;
    display: flex;
    padding: 6px;
    border-radius: 38px;
    border: 1px solid var(--menu-kenar);
    background: var(--menu);
    box-shadow: var(--menu-golge);
    color: var(--menu-simge);
  }

  .sekme {
    flex: 1 1 0;
    min-height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 31px;
    transition: transform var(--hizli) var(--egri);
  }

  .sekme[aria-current] {
    flex: 0 1 120px;
    padding: 4px 7px;
    background: var(--secili);
    box-shadow: inset 0 0 0 1px var(--secili-cizgi);
    color: var(--secili-yazi);
    font-size: 16px;
    font-weight: 800;
    line-height: 1.25;
    overflow-wrap: normal;
    letter-spacing: -.45px;
  }

  .sekme:nth-child(2)[aria-current] { flex-basis: 138px; }
  .sekme:nth-child(3)[aria-current] { flex-basis: 174px; font-size: 15px; gap: 7px; }
  .sekme:nth-child(4)[aria-current] { flex-basis: 144px; }

  :global(html:lang(en)) :where(.sekmeler) .sekme[aria-current] {
    flex-basis: auto;
    padding-inline: 13px;
  }

  svg {
    width: 30px;
    height: 30px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (prefers-color-scheme: light) {
    .sekmeler { max-width: 334px; }
  }

  @media (max-width: 359px) {
    .sekmeler .sekme[aria-current], :global(html:lang(en)) :where(.sekmeler) .sekme[aria-current] {
      font-size: 14px;
      gap: 5px;
      padding-inline: 8px;
    }
  }

  .bolumler {
    display: grid;
    grid-template: repeat(2, 1fr) / 1fr minmax(110px, 35%) 1fr;
    grid-auto-flow: column;
    align-items: center;
    gap: 8px 4px;
    margin: 15px var(--kenar) 18px;
    color: var(--menu-simge);
  }

  .merkez { grid-area: 1 / 2 / 3 / 3; }

  .bolumler .sekme {
    flex-direction: column;
    gap: 4px;
    min-height: 72px;
    padding: 5px 2px;
    font-size: clamp(12px, 3.25vw, 14px);
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -.3px;
  }

  .bolumler svg { width: 27px; height: 27px; }
  .bolumler .sekme:not([aria-current]) { background: var(--alan); }

  @media (prefers-reduced-motion: no-preference) {
    .sekme:active { transform: scale(.95); }
  }
</style>
