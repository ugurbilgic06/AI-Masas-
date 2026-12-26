<script lang="ts">
  // Günün kartı: masada yüzü kapalı bir kart. Dokununca kalkıp döner; adı ve sözü yanında belirir. Açılan kart gün
  // boyunca açık kalır, istenirse deftere yazılır.
  import { t } from "../../dil/dil";
  import { bildir, defter, gunlukKartEkle, kaydet, kayit } from "../../cekirdek/uygulama.svelte";
  import { gununKarti } from "../../cekirdek/gununKarti";
  import { gununSozu } from "../../icerik/gununKarti";
  import { kartAdi } from "../../okuma/tarot";
  import { egil, hareketAz } from "../hareket";
  import { sigdir } from "../sigdir";
  import TarotKarti from "./TarotKarti.svelte";

  /** gun: yerel tarih (YYYY-AA-GG). */
  let { gun }: { gun: string } = $props();

  const kart = $derived(gununKarti(kayit.cihaz, gun));
  const acik = $derived(kayit.gununKarti?.tarih === gun);
  /** Defterden silinen kart yeniden yazılabilir. */
  const yazili = $derived(acik && defter().some((k) => k.id === kayit.gununKarti?.kayitId));
  const ters = $derived(kart.ters ? t("Upside down: take it a little slower.") : "");

  function cevir(e: MouseEvent) {
    if (acik) return;
    kayit.gununKarti = { tarih: gun };
    kaydet();
    if (hareketAz()) return;
    (e.currentTarget as HTMLElement).closest("section")?.querySelector(".kalkan")?.animate(
      [{ transform: "none" }, { transform: "translateY(-18px) scale(1.09)", offset: 0.4 }, { transform: "none" }],
      { duration: 900, easing: "cubic-bezier(0.22, 0.72, 0.28, 1)" },
    );
  }

  function yaz() {
    if (yazili) return;
    kayit.gununKarti = { tarih: gun, kayitId: gunlukKartEkle(kart, [gununSozu(kart.kart), ters].filter(Boolean).join(" ")) };
    kaydet();
    bildir(t("Saved to your journal"));
  }
</script>

{#key gun}
  <section class={["gunun-karti", { acik }]} aria-labelledby="gk-baslik">
    <button class="kart-yeri" onclick={cevir} disabled={acik} aria-label={acik ? kartAdi(kart.kart) : `${t("Today's card")}. ${t("Tap to turn it over")}`}>
      <span class="kalkan"><span class="tut" {@attach egil(10)}><TarotKarti {kart} kapali={!acik} /></span></span>
    </button>
    <div class="yazi" aria-live="polite">
      {#if acik}
        <h2 id="gk-baslik" class="ust-yazi">{t("Today's card")}</h2>
        <p class="kart-adi" {@attach sigdir()}>{kartAdi(kart.kart)}</p>
        <p class="soz">{gununSozu(kart.kart)}</p>
        {#if ters}<p class="ters">{ters}</p>{/if}
        {#if yazili}
          <p class="ust-yazi yazildi">{t("Saved to your journal")}</p>
        {:else}
          <button class="dugme ince" onclick={yaz}>{t("Save")}</button>
        {/if}
      {:else}
        <h2 id="gk-baslik" class="kart-adi">{t("Today's card")}</h2>
        <!-- Yazıya dokunan da kartı çevirir; klavye ve okuyucu kartın kendi düğmesini kullanır. -->
        <button class="ust-yazi" tabindex="-1" aria-hidden="true" onclick={cevir}>{t("Tap to turn it over")}</button>
      {/if}
    </div>
  </section>
{/key}

<style>
.gunun-karti {
  display: grid;
  grid-template-columns: minmax(0, 9.5rem) minmax(0, 1fr);
  align-items: center;
  gap: 1.375rem;
  margin-top: 2.25rem;
}

.kart-yeri {
  display: block;
  width: 100%;
  border-radius: 0.375rem;
  rotate: -2.5deg;
  transition: rotate 700ms var(--egri);
}

.acik .kart-yeri {
  rotate: 0deg;
}

.kart-yeri:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.kalkan,
.tut {
  display: block;
}

/* Kart kabı doldurur; adı yanda yazdığı için altındaki yazısı gizlenir. */
.tut :global(.kart.orta:only-child) {
  width: 100%;
}

.tut :global(figcaption) {
  display: none;
}

.tut :global(.yuz),
.tut :global(.sirt) {
  box-shadow: var(--kart-kalin-golge);
}

.kart-adi {
  font-size: 1.75rem;
  font-weight: 660;
  font-stretch: 90%;
  line-height: 1.1;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.kart-adi + .ust-yazi {
  margin-top: 0.375rem;
}

h2.ust-yazi {
  margin-bottom: 0.25rem;
}

.soz {
  margin-top: 0.5rem;
  font-size: 1.125rem;
  line-height: 1.4;
  text-wrap: pretty;
}

.ters {
  margin-top: 0.375rem;
  color: var(--ikincil);
  line-height: 1.4;
}

.dugme.ince {
  margin-top: 0.875rem;
}

.yazildi {
  margin-top: 0.875rem;
}

/* Kart dönerken yazı onu bekler, sonra tek seferde belirir. */
.acik .yazi > * {
  animation: gel 360ms var(--egri) backwards;
}

.acik .yazi > :nth-child(n + 2) {
  animation-delay: 220ms;
}

.acik .yazi > :nth-child(n + 3) {
  animation-delay: 320ms;
}

@keyframes gel {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

@media (max-width: 350px) {
  .gunun-karti {
    grid-template-columns: minmax(0, 7.75rem) minmax(0, 1fr);
    gap: 1rem;
  }

  .kart-adi {
    font-size: 1.5rem;
  }
}
</style>
