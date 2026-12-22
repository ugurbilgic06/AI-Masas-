<script lang="ts">
  // Tarot kartı: numara ve takım işareti, altında konumu, adı ve ters duruşu. Kartın resmi yoktur: rehber resmi anlatır,
  // kendi destesini gösteren kişi zaten görür. Uygulamanın çektiği kart kapalı başlar, rehber anlatınca döner.
  import { t } from "../../dil/dil";
  import { kartAdi, type TAKIMLAR } from "../../okuma/tarot";
  import type { Kart } from "../../okuma/motor.svelte";
  import { kartYuzu } from "../../okuma/yuz";

  let {
    kart,
    boyut = "orta",
    kapali = false,
    hal = null,
  }: {
    kart: Kart;
    /** sahne: canlı okumanın ortasında, genişliği sahne verir. */
    boyut?: "kucuk" | "orta" | "sahne";
    kapali?: boolean;
    /** Rehber bu kartı ("parlak") ya da başka bir kartı ("sonuk") anlatıyor. */
    hal?: "parlak" | "sonuk" | null;
  } = $props();

  /** Takım işaretleri, 24×24 çizgi: asa, kupa, kılıç, tılsım. */
  const TAKIM: Record<(typeof TAKIMLAR)[number], string> = {
    wands: "M12 21.5V6.8M12 6.8c-.2-2.2.9-3.9 3-4.6.5 2.3-.7 4.1-3 4.6ZM12 11.6c-2 .1-3.5-1.1-3.9-3.2 2.1-.4 3.8.9 3.9 3.2ZM12 15.6c2 .1 3.5-1.1 3.9-3.2-2.1-.4-3.8.9-3.9 3.2Z",
    cups: "M6.2 3.5h11.6c0 5.3-2.1 8.8-5.8 8.8S6.2 8.8 6.2 3.5ZM12 12.3v5.4M8 20.5c0-1.8 1.7-2.8 4-2.8s4 1 4 2.8H8Z",
    swords: "M12 2.5l1.7 2.4v10.6h-3.4V4.9L12 2.5ZM7.2 15.5h9.6M12 15.5v4.2M12 5.5v7.2M12 19.7a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z",
    pentacles: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 5.9l1.6 3.8 4.1.3-3.1 2.7 1 4L12 14.5l-3.6 2.2 1-4L6.3 10l4.1-.3L12 5.9Z",
  };
  const yuz = $derived(kartYuzu(kart.kart));
  const konum = $derived(
    kart.pozisyon === "past" ? t("Past") : kart.pozisyon === "present" ? t("Present") : kart.pozisyon === "future" ? t("Future") : kart.pozisyon === "guidance" ? t("Guidance") : kart.pozisyon ?? "",
  );
</script>

<figure class={["kart", boyut, hal, { ters: kart.ters, kapali }]}>
  <div class="govde" role="img" aria-hidden={!kapali} aria-label={kapali ? t("Face-down card") : undefined}>
    <div class="yuz">
      <span class="cerceve"></span>
      {#if yuz.no}<span class="no">{yuz.no}</span>{/if}
      {#if yuz.takim}<svg viewBox="0 0 24 24" class={["takim", { tek: !yuz.no }]}><path d={TAKIM[yuz.takim]} /></svg>{/if}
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
  flex: 0 1 6.5rem;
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

.kart.kucuk {
  flex-basis: auto;
  width: clamp(3.5rem, 17vw, 4.625rem);
  gap: 0.375rem;
}

/* Kart küçülse de adı sıkışmaz. */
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
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8%;
  overflow: hidden;
  border-radius: 0.75rem;
  background: var(--tarot-zemin);
  box-shadow: var(--tarot-golge);
  color: var(--gok-altin);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

.sirt {
  background: var(--tarot-sirt);
  transform: rotateY(180deg);
}

.parlak .yuz {
  box-shadow: var(--tarot-parlak);
}

.yuz::before,
.sirt::before {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 74%;
  aspect-ratio: 1;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
}

.sirt::before {
  width: 58%;
  border-color: var(--gok-parlak);
}

.cerceve {
  position: absolute;
  inset: 0.375rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 0.4375rem;
}

.cerceve::before,
.cerceve::after {
  position: absolute;
  left: 50%;
  width: 0.375rem;
  height: 0.375rem;
  border: 1px solid var(--gok-altin-cizgi);
  background: var(--gok-yuzey);
  content: "";
  transform: translateX(-50%) rotate(45deg);
}

.cerceve::before {
  top: 0.5rem;
}

.cerceve::after {
  bottom: 0.5rem;
}

/* Üstteki süs dolu: resimsiz kartın da başı belli olur. */
.yuz .cerceve::before {
  background: var(--gok-altin);
}

.no,
.takim,
.ay {
  position: relative;
}

.no {
  font-family: var(--baslik);
  font-size: clamp(1.125rem, 6vw, 1.625rem);
  font-weight: 530;
  line-height: 1;
  letter-spacing: -0.015em;
}

.takim,
.ay {
  width: 27%;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.takim.tek {
  width: 42%;
}

.ay {
  width: 30%;
  fill: currentColor;
  stroke: none;
  transform: rotate(-22deg);
}

.kucuk .no {
  font-size: 1.0625rem;
}

.sahne .no {
  font-size: calc(var(--kart-en) * 0.25);
}

.kucuk .cerceve {
  inset: 0.25rem;
}

.kucuk .cerceve::before,
.kucuk .cerceve::after {
  width: 0.25rem;
  height: 0.25rem;
}

/* Ters kart baş aşağı durur; sayısı düz kalır, yoksa IX ile XI, IV ile VI birbirine karışır. */
.ters .yuz,
.ters .no {
  transform: rotate(180deg);
}

figcaption {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-width: 100%;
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
  font-size: 0.75rem;
  font-weight: 670;
  letter-spacing: 0.055em;
  text-transform: uppercase;
}

.sahne .konum,
.sahne .ters-yazi {
  letter-spacing: 0.01em;
}

@media (max-height: 720px) {
  .kart.kucuk {
    width: 3.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kart,
  .govde {
    transition: none;
  }
}
</style>
