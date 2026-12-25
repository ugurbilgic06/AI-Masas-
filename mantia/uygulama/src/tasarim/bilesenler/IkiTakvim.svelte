<script lang="ts">
  // İkinizin takvimi: 30 günlük kâğıt cetvel, üstünde ikisine birden dokunan günler birer boncuk. Dokununca o günün tek
  // cümlesi yazılır. Boncuğun rengi ipteki gibidir: mavi kolay, kırmızı gergin, sarı ikisinden biraz.
  import { t } from "../../dil/dil";
  import { tarih } from "../../dil/tarih";
  import { cisimAdi } from "../../icerik/anlamlar";
  import type { Harita } from "../../gok/harita";
  import { ikinizinGunleri, TAKVIM_GUN, type OrtakGun } from "../../gok/ikiTakvim";
  import { ui } from "../../cekirdek/uygulama.svelte";

  let { ben, o }: { ben: Harita; o: Harita } = $props();

  // Gün dönünce yeniden hesaplanır, dakikada bir değil.
  const bugun = $derived(new Date(ui.an).setHours(0, 0, 0, 0));
  const gunler = $derived(ikinizinGunleri(ben, o, new Date(bugun)));
  let sira = $state<number | null>(null);
  const secili = $derived(gunler.find((g) => g.sira === sira) ?? gunler[0]);
  const cetvel = $derived(Array.from({ length: TAKVIM_GUN }, (_, i) => new Date(new Date(bugun).getFullYear(), new Date(bugun).getMonth(), new Date(bugun).getDate() + i)));

  const gunAdi = (d: Date) => tarih(d, { day: "numeric", month: "long" });
  const yer = (i: number) => `${(((i + 0.5) / TAKVIM_GUN) * 100).toFixed(2)}%`;
  function cumle(g: OrtakGun) {
    const x = [cisimAdi(g.gezen), cisimAdi(g.ben.nokta), cisimAdi(g.o.nokta)] as const;
    if (g.hava === "kolay") return t("{0} touches your {1} and their {2}: an easy day to spend together.", ...x);
    if (g.hava === "gergin") return t("{0} touches your {1} and their {2}: go gently with each other.", ...x);
    return t("{0} touches your {1} and their {2}: a little ease, a little spark.", ...x);
  }
</script>

{#if secili}
  <section class="iki-takvim yuzey">
    <h2 class="h3">{t("A calendar for two")}</h2>
    <div class="cetvel">
      {#each cetvel as d, i (i)}
        <i class={{ hafta: d.getDay() === 1, bugun: i === 0 }} style:inset-inline-start={yer(i)} aria-hidden="true"></i>
      {/each}
      {#each gunler as g, i (g.sira)}
        <button type="button" class={[g.hava, { on: g === secili }]} style:inset-inline-start={yer(g.sira)} style:animation-delay={`${200 + i * 70}ms`} aria-pressed={g === secili} aria-label={gunAdi(g.gun)} onclick={() => (sira = g.sira)}><span>{g.gun.getDate()}</span></button>
      {/each}
    </div>
    <div class="yazi" aria-live="polite">
      {#key secili.sira}<p class="cumle"><b>{gunAdi(secili.gun)}</b> {cumle(secili)}</p>{/key}
    </div>
  </section>
{/if}

<style>
.iki-takvim {
  margin-top: 1rem;
  padding: 1rem 1.125rem 1.125rem;
}

/* Cetvel: her gün bir çentik, haftanın başı uzun; ilk çentik bugündür. */
.cetvel {
  position: relative;
  height: 4.25rem;
  margin: 0.25rem 0.375rem 0.75rem;
  border-bottom: 2px solid var(--murekkep);
}

.cetvel i {
  position: absolute;
  bottom: 0;
  width: 1px;
  height: 0.5rem;
  background: var(--sinir);
}

.cetvel i.hafta {
  height: 0.875rem;
}

.cetvel i.bugun {
  width: 3px;
  height: 1.125rem;
  background: var(--vurgu);
}

button {
  position: absolute;
  bottom: 0.625rem;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-inline-start: -22px;
  animation: iner 340ms var(--egri) backwards;
}

/* Boncuğu cetveldeki gününe bağlayan iğne. */
button::after {
  position: absolute;
  bottom: -0.625rem;
  left: calc(50% - 1px);
  width: 2px;
  height: 1rem;
  background: var(--murekkep);
  content: "";
}

button span {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
  background: var(--boncuk-altin);
  box-shadow: var(--boncuk-golge);
  color: var(--boncuk-yazi);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  font-weight: 740;
  line-height: 1;
  transition: transform 240ms var(--egri);
}

.kolay span {
  background: var(--boncuk-mavi);
  color: var(--gok-yazi);
}

.gergin span {
  background: var(--boncuk-kirmizi);
  color: var(--gok-yazi);
}

button.on {
  z-index: 1;
}

button.on span {
  box-shadow: var(--boncuk-secili);
  transform: translateY(-5px) scale(1.16);
}

button:not(:disabled):active {
  opacity: 1;
  transform: translateY(2px);
}

.cumle {
  font-size: 1.0625rem;
  line-height: 1.45;
  text-wrap: pretty;
  animation: gelir 240ms var(--egri);
}

.cumle b {
  display: block;
  font-size: 1.1875rem;
  font-stretch: 93%;
}

@keyframes iner {
  from {
    opacity: 0;
    transform: translateY(-16px);
  }
}

@keyframes gelir {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
</style>
