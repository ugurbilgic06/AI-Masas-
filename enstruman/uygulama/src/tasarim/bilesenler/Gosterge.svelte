<script lang="ts">
  // Akort ve "notayı bul" göstergesi (yön A, kare 11): dinleme durumu, büyük nota (oktav alt simge), sent hapı ve
  // frekans, yatay ölçek (−50 … +50 sent) ortasında yeşil hedef alanı ve çam yeşili ibre, altında "Pes / Tiz" ve
  // ne yapılacağı. Ölçek ve nota sağdan sola yazılan dillerde de soldan sağa kalır.
  import { dil, t } from "../../dil/dil";
  import Simge from "./Simge.svelte";

  let {
    sent = null,
    ad = "",
    alt = "",
    tamam = false,
    hz = null,
    dinliyor = true,
  }: { sent?: number | null; ad?: string; alt?: string; tamam?: boolean; hz?: number | null; dinliyor?: boolean } = $props();

  // Ölçek: −50 sent x=17, 0 x=159, +50 sent x=301 (viewBox 318 genişlik).
  const ORTA = 159;
  const BIRIM = 142 / 50;
  const kayma = $derived(sent == null ? 0 : Math.max(-50, Math.min(50, sent)) * BIRIM);
  const cizgiler = Array.from({ length: 21 }, (_, i) => ({ x: 17 + i * 14.2, uzun: i % 5 === 0 })).filter((c) => Math.abs(c.x - ORTA) > 20);
  const etiketler = [
    { x: 17, y: "−50" },
    { x: 88, y: "−25" },
    { x: ORTA, y: "0" },
    { x: 230, y: "+25" },
    { x: 301, y: "+50" },
  ];
  // "La2" → "La" ve "2": oktav küçük yazılır.
  const parca = $derived(ad.match(/^(.*?\D)(-?\d+)$/));
  const sentYazi = $derived(sent == null ? "" : `${sent > 0.5 ? "+" : sent < -0.5 ? "−" : ""}${Math.abs(Math.round(sent))}`);
  const hzYazi = $derived(hz ? new Intl.NumberFormat(dil(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(hz) : "");
</script>

<div class={["gosterge", { tamam, bos: sent == null }]}>
  <div class={["dinleme", { kapali: !dinliyor }]}><Simge ad="dalga" boyut={18} />{dinliyor ? t("Dinliyorum") : t("Mikrofon kapalı")}</div>
  <div class={["nota", "sayi", { yok: !ad }]} dir="ltr">{#if parca}{parca[1]}<sub>{parca[2]}</sub>{:else}{ad || "—"}{/if}</div>
  <div class="olcum sayi">
    {#if sent != null}<span class={["sent", { iyi: tamam }]}>{t("{0} sent", sentYazi)}</span>{/if}
    {#if hzYazi}<span class="hz" dir="ltr">{hzYazi} Hz</span>{/if}
  </div>
  <svg class="olcek" viewBox="0 0 318 108" aria-hidden="true">
    <rect x={ORTA - 19} y="17" width="38" height="63" rx="14" class="hedef" />
    {#each cizgiler as c (c.x)}
      <line x1={c.x} x2={c.x} y1={c.uzun ? 34 : 40} y2={c.uzun ? 64 : 58} class="cizgi" />
    {/each}
    <line x1={ORTA} x2={ORTA} y1="19" y2="78" class="orta" />
    <g class="ibre" style:transform="translateX({kayma}px)">
      <line x1={ORTA} x2={ORTA} y1="22" y2="77" />
      <path d="M{ORTA - 9} 13H{ORTA + 9}L{ORTA} 24Z" />
      <circle cx={ORTA} cy="78" r="6" />
    </g>
    {#each etiketler as e (e.y)}
      <text x={e.x} y="100">{e.y}</text>
    {/each}
  </svg>
  <div class="uclar" dir="ltr"><span>{t("Pes")}</span><span>{t("Tiz")}</span></div>
  <p class="alt">{alt}</p>
</div>

<style>
  .gosterge {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    max-width: 360px;
    margin-inline: auto;
    text-align: center;
  }

  .dinleme {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--basari);
    font-size: 14px;
    font-weight: 700;
  }

  .dinleme.kapali {
    color: var(--ikincil);
  }

  .nota {
    margin-top: 6px;
    font-family: var(--baslik);
    font-size: 88px;
    font-weight: 800;
    line-height: 0.95;
    letter-spacing: -0.055em;
  }

  .nota sub {
    margin-left: 2px;
    font-size: 38px;
    letter-spacing: -0.02em;
    vertical-align: baseline;
  }

  .bos .nota {
    color: var(--soluk);
  }

  .nota.yok {
    color: var(--cizgi);
    font-weight: 300;
  }

  .tamam .nota {
    color: var(--basari);
  }

  .olcum {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 32px;
    margin-top: 8px;
  }

  .sent {
    padding: 5px 11px;
    border-radius: 99px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
    font-weight: 700;
  }

  .sent.iyi {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .hz {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 560;
  }

  .olcek {
    width: 100%;
    height: auto;
    margin-top: 8px;
    direction: ltr;
  }

  .hedef {
    fill: var(--vurgu-zemin);
  }

  .tamam .hedef {
    fill: var(--vurgu);
  }

  .cizgi {
    stroke: var(--kontrol-cizgi);
    stroke-width: 2.4;
    stroke-linecap: round;
  }

  .orta {
    stroke: var(--vurgu-yazi);
    stroke-width: 4;
    stroke-linecap: round;
  }

  .ibre {
    transition: transform 110ms linear;
  }

  .ibre line {
    stroke: var(--murekkep);
    stroke-width: 5;
    stroke-linecap: round;
  }

  .ibre path,
  .ibre circle {
    fill: var(--murekkep);
  }

  .bos .ibre {
    opacity: 0.28;
  }

  text {
    fill: var(--ikincil);
    font-family: var(--govde);
    font-size: 12px;
    font-weight: 600;
    text-anchor: middle;
  }

  .uclar {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding-inline: 2px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 560;
  }

  .alt {
    min-height: 28px;
    margin-top: 8px;
    font-family: var(--baslik);
    font-size: 22px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }

  .tamam .alt {
    color: var(--basari);
  }

  @media (prefers-reduced-motion: reduce) {
    .ibre {
      transition: none;
    }
  }
</style>
