<script lang="ts">
  // Tarot kartı karosu: resim yok (kullanıcının destesi kendi resmidir); numara, ad, konum ve ters işareti.
  import { t } from "../../dil/dil";
  import { BUYUK, kartAdi } from "../../okuma/tarot";
  import type { Kart } from "../../okuma/motor.svelte";

  let { kart, kucuk = false }: { kart: Kart; kucuk?: boolean } = $props();

  const ROMA = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
  const buyukNo = $derived((BUYUK as readonly string[]).indexOf(kart.kart));
  const takim = $derived(/-of-([a-z]+)$/.exec(kart.kart)?.[1] ?? null);
  const TAKIM_ISARET: Record<string, string> = { wands: "\u2660", cups: "\u2665", swords: "\u2663", pentacles: "\u2666" };
  const konum = $derived(
    kart.pozisyon === "past" ? t("Past") : kart.pozisyon === "present" ? t("Present") : kart.pozisyon === "future" ? t("Future") : kart.pozisyon === "guidance" ? t("Guidance") : kart.pozisyon ?? "",
  );
</script>

<figure class={["kart", { kucuk, ters: kart.ters }]}>
  <div class="yuz" aria-hidden="true">
    <span class="no">{buyukNo >= 0 ? ROMA[buyukNo] : takim ? TAKIM_ISARET[takim] : ""}</span>
    <span class="cerceve"></span>
  </div>
  <figcaption>
    {#if konum}<span class="konum">{konum}</span>{/if}
    <b>{kartAdi(kart.kart)}</b>
    {#if kart.ters}<span class="ters-yazi">{t("Reversed")}</span>{/if}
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
}

.kart.kucuk {
  flex-basis: auto;
  width: clamp(3.5rem, 17vw, 4.625rem);
  gap: 0.375rem;
}

.yuz {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 0.61;
  overflow: hidden;
  border-radius: 0.75rem;
  background: var(--tarot-zemin);
  box-shadow: var(--tarot-golge);
  color: var(--gok-altin);
}

.yuz::before {
  position: absolute;
  z-index: -1;
  width: 74%;
  aspect-ratio: 1;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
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

.no {
  font-family: var(--baslik);
  font-size: clamp(1.125rem, 6vw, 1.625rem);
  font-weight: 530;
  line-height: 1;
  letter-spacing: -0.015em;
}

.kucuk .no {
  font-size: 1.125rem;
}

.kucuk .cerceve {
  inset: 0.25rem;
}

.kucuk .cerceve::before,
.kucuk .cerceve::after {
  width: 0.25rem;
  height: 0.25rem;
}

.ters .yuz {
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

.kucuk figcaption b {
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

@media (max-height: 720px) {
  .kart.kucuk {
    width: 3.25rem;
  }
}
</style>
