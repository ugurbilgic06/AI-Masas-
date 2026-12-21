<script lang="ts">
  // Akort ve "notayı bul" göstergesi: yay üstünde ibre (−50 … +50 sent), ortada duyulan nota.
  let { sent = null, ad = "", alt = "", tamam = false }: { sent?: number | null; ad?: string; alt?: string; tamam?: boolean } = $props();

  const aci = $derived(sent == null ? 0 : (Math.max(-50, Math.min(50, sent)) / 50) * 60);
  const isaretler = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50];
</script>

<div class={["gosterge", { tamam, bos: sent == null }]}>
  <svg viewBox="0 0 240 150" aria-hidden="true">
    {#each isaretler as s}
      {const a = $derived(((s / 50) * 60 * Math.PI) / 180)}
      {const uzun = $derived(s % 50 === 0 || s === 0)}
      <line x1={120 + Math.sin(a) * 104} y1={130 - Math.cos(a) * 104} x2={120 + Math.sin(a) * (uzun ? 88 : 95)} y2={130 - Math.cos(a) * (uzun ? 88 : 95)} class={["cizgi", { orta: s === 0 }]} />
    {/each}
    <path d="M{120 + Math.sin((-6 * Math.PI) / 180) * 112} {130 - Math.cos((-6 * Math.PI) / 180) * 112} A112 112 0 0 1 {120 + Math.sin((6 * Math.PI) / 180) * 112} {130 - Math.cos((6 * Math.PI) / 180) * 112}" class="hedef" />
    <g style:transform="rotate({aci}deg)" style:transform-origin="120px 130px" class="ibre-g">
      <line x1="120" y1="130" x2="120" y2="30" class="ibre" />
    </g>
    <circle cx="120" cy="130" r="7" class="mil" />
  </svg>
  <div class="ad">{ad || "–"}</div>
  <div class="alt">{alt}</div>
</div>

<style>
  .gosterge {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    max-width: 340px;
    margin-inline: auto;
  }

  svg {
    width: 100%;
    height: auto;
  }

  .cizgi {
    stroke: var(--kontrol-cizgi);
    stroke-width: 2;
    stroke-linecap: round;
  }

  .cizgi.orta {
    stroke: var(--basari);
    stroke-width: 3;
  }

  .hedef {
    fill: none;
    stroke: var(--basari);
    stroke-width: 6;
    stroke-linecap: round;
    opacity: 0.35;
  }

  .ibre-g {
    transition: transform 110ms linear;
  }

  .ibre {
    stroke: var(--vurgu);
    stroke-width: 3.5;
    stroke-linecap: round;
  }

  .tamam .ibre {
    stroke: var(--basari);
  }

  .bos .ibre {
    stroke: var(--soluk);
  }

  .mil {
    fill: var(--murekkep);
  }

  .ad {
    margin-top: -8px;
    font-family: var(--baslik);
    font-size: 64px;
    line-height: 1;
  }

  .tamam .ad {
    color: var(--basari);
  }

  .alt {
    min-height: 24px;
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 560;
    text-align: center;
  }

  .tamam .alt {
    color: var(--basari);
  }
</style>
