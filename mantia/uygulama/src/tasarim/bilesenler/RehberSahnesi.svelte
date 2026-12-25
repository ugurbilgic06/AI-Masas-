<script lang="ts">
  // Üç rehber madalyonu yan yana: seçilen öne gelir ve büyür, ötekiler iki yanında bekler. Adına dokununca nasıl konuştuğu
  // açılır (tarz açık verilirse hep görünür). Seçim bir sonraki okumada geçerli olur.
  import { slide } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { t } from "../../dil/dil";
  import { kayit, rehberSec } from "../../cekirdek/uygulama.svelte";
  import { titres } from "../../cekirdek/platform";
  import { REHBERLER, rehberBul } from "../../okuma/rehberler";
  import { hareketAz } from "../hareket";
  import RehberYuzu from "./RehberYuzu.svelte";

  let { tarz = false }: { tarz?: boolean } = $props();

  const secili = $derived(rehberBul(kayit.ayar.rehber));
  const no = $derived(REHBERLER.indexOf(secili));
  let acik = $state(false);
  const kimlik = $props.id();

  /** Seçilenin yanındaki yeri: 0 ortada, -1 ve 1 yanlarda. */
  const yer = (i: number) => ((i - no + REHBERLER.length + 1) % REHBERLER.length) - 1;

  function sec(id: string) {
    if (id === secili.id) return;
    rehberSec(id);
    titres("hafif");
  }
</script>

<div class="sahne" role="radiogroup" aria-label={t("Your guide")}>
  {#each REHBERLER as r, i (r.id)}
    <button class={["madalyon", { sec: r.id === secili.id }]} role="radio" aria-checked={r.id === secili.id} aria-label={`${r.ad}: ${r.unvan()}`} style:--yer={yer(i)} onclick={() => sec(r.id)}>
      <span class="yuz"><RehberYuzu rehber={r} boyut={136} /></span>
      <span class="ad">{r.ad}</span>
    </button>
  {/each}
</div>

<div class="soz">
  {#if tarz}
    <b>{secili.unvan()}</b>
    <!-- Üç yazı üst üste durur: seçim değişince kâğıdın boyu oynamaz. -->
    <div class="tarzlar">
      {#each REHBERLER as r (r.id)}<p class={{ gizli: r.id !== secili.id }} aria-hidden={r.id !== secili.id}>{r.tarz()}</p>{/each}
    </div>
  {:else}
    <button class="ipuclu" aria-expanded={acik} aria-controls={kimlik} onclick={() => (acik = !acik)}><span>{secili.unvan()}</span></button>
    {#if acik}<p id={kimlik} transition:slide={{ duration: hareketAz() ? 0 : 220, easing: cubicOut }}>{secili.tarz()}</p>{/if}
  {/if}
</div>

<style>
.sahne {
  position: relative;
  height: 12.25rem;
  --yon: 1;
}

:global([dir="rtl"]) .sahne {
  --yon: -1;
}

.madalyon {
  position: absolute;
  top: 0;
  left: 50%;
  display: grid;
  grid-template-columns: 100%;
  grid-template-rows: 9rem auto;
  justify-items: center;
  width: 6rem;
  height: 100%;
  margin-left: -3rem;
  transform: translateX(calc(var(--yer) * var(--yon) * clamp(5.75rem, 29vw, 8rem)));
  transition: transform 460ms var(--egri);
}

.madalyon.sec {
  z-index: 1;
  width: 9rem;
  margin-left: -4.5rem;
}

.madalyon:not(:disabled):active {
  transform: translateX(calc(var(--yer) * var(--yon) * clamp(5.75rem, 29vw, 8rem)));
  opacity: 1;
}

.yuz {
  display: grid;
  align-self: center;
  width: 136px;
  margin-inline: calc((100% - 136px) / 2);
  justify-self: start;
  transform: translateY(1.125rem) scale(0.56);
  transition: transform 460ms var(--egri);
}

.sec .yuz {
  transform: none;
}

.madalyon:not(.sec):active .yuz {
  transform: translateY(0.875rem) scale(0.6);
}

.ad {
  align-self: end;
  padding-block: 0.25rem 0.375rem;
  color: var(--ikincil);
  font-family: var(--baslik);
  font-size: 1.0625rem;
  font-weight: 640;
  line-height: 1.1;
}

.sec .ad {
  padding-bottom: 0;
  color: var(--murekkep);
  font-size: 2.125rem;
  font-weight: 680;
  font-stretch: 88%;
  letter-spacing: -0.024em;
}

.soz {
  max-width: 34ch;
  margin-inline: auto;
  text-align: center;
  text-wrap: balance;
}

.soz b {
  font-weight: 640;
}

.soz p {
  margin-top: 0.125rem;
  color: var(--ikincil);
  line-height: 1.45;
}

.tarzlar {
  display: grid;
}

.tarzlar p {
  grid-area: 1 / 1;
  transition: opacity 220ms var(--egri);
}

.tarzlar .gizli {
  opacity: 0;
}

.ipuclu {
  padding-inline: 0.75rem;
  color: var(--ikincil);
  font-weight: 560;
}

/* Altı noktalı yazı: dokununca açıklaması açılır. */
.ipuclu span {
  text-decoration: underline dotted;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 0.3em;
}

.ipuclu[aria-expanded="true"] span {
  text-decoration-color: transparent;
}
</style>
