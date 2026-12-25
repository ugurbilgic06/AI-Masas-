<script lang="ts">
  // Transitin çizimi: gökteki gezegen (dolu) doğum haritasındaki noktaya (kâğıt) yaklaşır. Açı ne kadar darsa iki taş o
  // kadar yakındır, tam açıda değerler. Çizginin rengi açının uyumlu ya da gergin olduğunu söyler. Anlamı yanında yazar.
  import type { Transit } from "../../gok/gunluk";
  import { CISIM_SEMBOL } from "../../gok/temel";

  let { x, buyuk = false }: { x: Transit; buyuk?: boolean } = $props();

  const sembol = (c: Transit["natal"]) => (c === "asc" ? "AC" : c === "mc" ? "MC" : CISIM_SEMBOL[c]);
  const ton = $derived(x.tur === "trine" || x.tur === "sextile" ? "uyumlu" : x.tur === "square" || x.tur === "opposition" ? "gergin" : "");
  const aralik = $derived(Math.min(1, x.orb / 3));
</script>

<span class={["transit", ton, { buyuk }]} style:--aralik={aralik} aria-hidden="true">
  <i class="tas gokte isaret">{sembol(x.transit)}</i>
  <i class="tel"></i>
  <i class={["tas isaret", { harf: x.natal === "asc" || x.natal === "mc" }]}>{sembol(x.natal)}</i>
</span>

<style>
.transit {
  --tas: 1.75rem;
  --renk: var(--ikincil);
  display: flex;
  flex: none;
  align-items: center;
  /* Aralık sola açılır: kâğıt taşlar alt alta aynı hizada durur. */
  justify-content: flex-end;
  width: 5.25rem;
}

.buyuk {
  --tas: 4.25rem;
  justify-content: flex-start;
  width: 100%;
}

.uyumlu {
  --renk: var(--uyumlu);
}

.gergin {
  --renk: var(--gergin);
}

.tas {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--tas);
  height: var(--tas);
  border-radius: 50%;
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
  font-size: calc(var(--tas) * 0.54);
  font-style: normal;
  line-height: 1;
}

.tas.harf {
  font-size: calc(var(--tas) * 0.36);
  font-weight: 720;
}

.tas.gokte {
  background: var(--eylem-isik);
  box-shadow: var(--secim-golge);
  color: var(--eylem-yazi);
}

.tel {
  flex: none;
  width: calc(var(--aralik) * 1.75rem);
  height: 3px;
  background: var(--renk);
}

.buyuk .tel {
  width: calc(var(--aralik) * (100% - 2 * var(--tas)));
  height: 4px;
}
</style>
