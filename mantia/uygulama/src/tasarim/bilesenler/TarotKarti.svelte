<script module lang="ts">
  import { sigdir } from "../sigdir";

  /** Yan yana kartların kabına takılır: adlar ve etiketler kart enine sığana dek birlikte küçülür. */
  export const kartYazilari = sigdir(".konum", "figcaption b", ".ters-yazi");
</script>

<script lang="ts">
  // Tarot kartı: Mantia'nın kendi destesinden resmi ve sayısı, altında konumu, adı ve ters duruşu. Uygulamanın çektiği kart
  // kapalı başlar, rehber anlatınca döner.
  import { t } from "../../dil/dil";
  import { kartNo, kartResmi } from "../../okuma/deste";
  import type { Kart } from "../../okuma/motor.svelte";
  import { kartAdi } from "../../okuma/tarot";

  let {
    kart,
    boyut = "orta",
    kapali = false,
    hal = null,
    acilis = null,
  }: {
    kart: Kart;
    /** sahne: canlı okumanın ortasında, genişliği sahne verir. */
    boyut?: "kucuk" | "orta" | "sahne";
    kapali?: boolean;
    /** Rehber bu kartı ("parlak") ya da başka bir kartı ("sonuk") anlatıyor. */
    hal?: "parlak" | "sonuk" | null;
    /** Okuma sonucu ilk açılırken: kart kapalı gelir, bu sırayla (0, 1, 2) kendiliğinden döner. Süstür, yazısı hep yerindedir. */
    acilis?: number | null;
  } = $props();

  const resim = $derived(kartResmi(kart.kart));
  const no = $derived(kartNo(kart.kart));
  const konum = $derived(
    kart.pozisyon === "past" ? t("Past") : kart.pozisyon === "present" ? t("Present") : kart.pozisyon === "future" ? t("Future") : kart.pozisyon === "guidance" ? t("Guidance") : kart.pozisyon ?? "",
  );
</script>

<figure class={["kart", boyut, hal, { ters: kart.ters, kapali, acilis: acilis !== null }]} style:--sira={acilis}>
  <div class="govde" role="img" aria-hidden={!kapali} aria-label={kapali ? t("Face-down card") : undefined}>
    <div class="yuz">
      {#if resim}<img src={resim} alt="" draggable="false" />{/if}
      <span class="cerceve"></span>
      {#if no}<span class="no"><b>{no}</b></span>{/if}
      <span class="parilti"></span>
    </div>
    <div class="sirt">
      <span class="cerceve"></span>
      <svg viewBox="0 0 24 24" class="ay"><path d="M19.8 14.6A8.3 8.3 0 1 1 9.4 4.2a6.6 6.6 0 0 0 10.4 10.4Z" /></svg>
    </div>
  </div>
  <figcaption>
    {#if konum}<span class="konum">{konum}</span>{/if}
    {#if !kapali}
      <b>{kartAdi(kart.kart)}</b>
      {#if kart.ters}<span class="ters-yazi">{t("Reversed")}</span>{/if}
    {/if}
  </figcaption>
</figure>

<style>
.kart {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  width: min(6.5rem, calc((100% - 1.5rem) / 3));
  min-width: 0;
  text-align: center;
  perspective: 50rem;
  transition:
    opacity 0.5s ease,
    transform 0.6s var(--egri);
}

/* Yanında başka kart yoksa resmi görülsün diye büyür. */
.kart.orta:only-child {
  width: min(10rem, 60%);
}

/* Kart küçülse de adı sıkışmaz: yazının enini kabı verir. */
.kart.kucuk {
  --kart-en: clamp(3.5rem, 17vw, 4.625rem);
  flex: none;
  width: 100%;
  gap: 0.375rem;
}

.kart.sahne {
  flex: none;
  width: max(var(--kart-en), min(30cqw, 6.5rem));
}

.kart.sonuk {
  opacity: 0.5;
}

.kart.sahne.sonuk {
  transform: scale(0.94);
}

.kart.sahne.parlak {
  transform: scale(1.07);
}

.govde {
  position: relative;
  width: 100%;
  aspect-ratio: 0.61;
  transform-style: preserve-3d;
  transition: transform 0.95s var(--egri);
}

.kucuk .govde,
.sahne .govde {
  width: var(--kart-en);
}

.kapali .govde {
  transform: rotateY(180deg);
}

.yuz,
.sirt {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 0.375rem;
  background: var(--tarot-zemin);
  box-shadow: var(--tarot-golge);
  color: var(--gok-altin);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

.sirt {
  display: grid;
  place-items: center;
  background: var(--tarot-sirt);
  transform: rotateY(180deg);
}

.yuz img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Kartın kenar çizgisi gölgenin içe dönük kısmıdır: resmin altında kalmasın diye üstünde yinelenir. */
.yuz::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: var(--tarot-golge);
  content: "";
}

.parlak .yuz,
.parlak .yuz::after {
  box-shadow: var(--tarot-parlak);
}

.sirt::before {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 58%;
  aspect-ratio: 1;
  border: 1px solid var(--gok-parlak);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
}

/* Eğilen kartın (hareket.ts egil) yüzünden ışık geçer; durunca söner. */
.parilti {
  position: absolute;
  inset: 0;
  background: var(--parilti) var(--px, 0%) 0 / 260% 100% no-repeat;
  opacity: 0;
  transition: opacity 260ms ease;
}

:global(:active) > .kart .parilti {
  opacity: 1;
}

.cerceve {
  position: absolute;
  inset: 0.3125rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 0.1875rem;
}

.sirt .cerceve::before,
.sirt .cerceve::after {
  position: absolute;
  left: 50%;
  width: 0.375rem;
  height: 0.375rem;
  border: 1px solid var(--gok-altin-cizgi);
  background: var(--gok-yuzey);
  content: "";
  transform: translateX(-50%) rotate(45deg);
}

.sirt .cerceve::before {
  top: 0.5rem;
}

.sirt .cerceve::after {
  bottom: 0.5rem;
}

.ay {
  position: relative;
  width: 30%;
  fill: currentColor;
  transform: rotate(-22deg);
}

/* Sayı, çerçevenin üst kenarından sarkan küçük bir etikettedir. */
.no {
  position: absolute;
  top: 0.3125rem;
  left: 50%;
  padding: 0.2em 0.6em 0.3em;
  border: 1px solid var(--gok-parlak);
  border-top: 0;
  border-radius: 0 0 0.5em 0.5em;
  background: var(--gok-derin);
  font-family: var(--baslik);
  font-size: 0.75rem;
  line-height: 1;
  transform: translateX(-50%);
  white-space: nowrap;
}

.no b {
  display: block;
  font-weight: 600;
}

.orta:only-child .no {
  font-size: 1rem;
}

.sahne .no {
  font-size: max(0.6875rem, calc(var(--kart-en) * 0.095));
}

.kucuk .cerceve {
  inset: 0.1875rem;
}

.kucuk .no {
  top: 0.1875rem;
  font-size: 0.625rem;
}

/* Ters kart baş aşağı durur; sayısı düz kalır, yoksa IX ile XI, IV ile VI birbirine karışır. */
.ters .yuz,
.ters .no b {
  transform: rotate(180deg);
}

/* Üç kart 900 ms içinde açılmış olur. */
.acilis .govde {
  animation: don 520ms var(--egri) calc(80ms + var(--sira) * 140ms) backwards;
}

.acilis figcaption {
  animation: adlan 240ms ease-out calc(360ms + var(--sira) * 140ms) backwards;
}

@keyframes don {
  from {
    transform: translateY(0) translateZ(0) rotateY(180deg);
  }

  45% {
    transform: translateY(-2%) translateZ(1rem) rotateY(100deg);
  }

  to {
    transform: translateY(0) translateZ(0) rotateY(0deg);
  }
}

@keyframes adlan {
  from {
    opacity: 0;
  }
}

figcaption {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
  font-size: 0.875rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

figcaption b {
  font-size: 1rem;
  font-weight: 660;
  text-wrap: balance;
}

.kucuk figcaption b,
.sahne figcaption b {
  font-size: 0.875rem;
}

.konum,
.ters-yazi {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 560;
}

@media (max-height: 720px) {
  .kart.kucuk {
    --kart-en: 3.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kart,
  .govde {
    transition: none;
  }
}
</style>
