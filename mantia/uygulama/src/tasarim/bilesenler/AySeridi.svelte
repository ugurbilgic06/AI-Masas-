<script lang="ts">
  // Önündeki ay: her gün o günün Ay'ı. Gök olayı olan gün kâğıdın üstünde durur; dokunulan günün Ay'ı ve olayları altta yazar.
  import { onMount, untrack } from "svelte";
  import { bekle } from "../../cekirdek/yardimci";
  import { t } from "../../dil/dil";
  import { kisaGun, tarih } from "../../dil/tarih";
  import { ayDurumu, type GokOlayi } from "../../gok/gunluk";
  import { CISIM_SEMBOL } from "../../gok/temel";
  import { evreAdi } from "../../icerik/anlamlar";
  import { olayYazisi } from "../../icerik/gok-olaylari";
  import { isaretAdi } from "../../cekirdek/uygulama.svelte";
  import AyEvresi from "./AyEvresi.svelte";

  let { an, olaylar }: { an: Date; olaylar: GokOlayi[] } = $props();

  const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  // Yarından başlayarak otuz bir gün; bugünün Ay'ı ekranın başındadır.
  const gunler = $derived(
    Array.from({ length: 31 }, (_, i) => {
      const d = new Date(an.getFullYear(), an.getMonth(), an.getDate() + 1 + i, 12);
      return { d, bas: gunBasi(d), ay: ayDurumu(d), olaylar: olaylar.filter((o) => gunBasi(o.an) === gunBasi(d)) };
    }),
  );
  /** Yarın bir şey yoksa sıradaki olayın günü açık gelir. */
  let secili = $state(untrack(() => gunler.find((g) => g.olaylar.length)?.bas ?? gunler[0].bas));
  const gun = $derived(gunler.find((g) => g.bas === secili) ?? gunler[0]);
  const isaret = (o: GokOlayi) => (o.ne === "durus" || o.ne === "giris" ? CISIM_SEMBOL[o.x.cisim] : "");

  /** Ay'ların yüzü çizilir (her biri ayrı tuval): önce şeritte görünenler, kalanı sonraki karelerde. */
  let cizilen = $state(4);
  onMount(() => {
    let acik = true;
    void (async () => {
      while (acik && cizilen < 31) {
        await bekle(24);
        cizilen += 4;
      }
    })();
    return () => (acik = false);
  });
  const ilk = untrack(() => gunler.findIndex((g) => g.bas === secili));

  /** Seçili gün şeridin ortasında açılır (sağdan sola dillerde de). */
  const ortala = (el: HTMLElement) => {
    const e = el.querySelector<HTMLElement>(".sec");
    if (e) el.scrollLeft = e.offsetLeft - (el.clientWidth - e.offsetWidth) / 2;
  };
</script>

<div class="serit" role="group" aria-label={t("Coming up")} {@attach (el) => untrack(() => ortala(el))}>
  {#each gunler as g, i (g.bas)}
    <button
      class={{ sec: g.bas === gun.bas, olayli: g.olaylar.length }}
      aria-pressed={g.bas === gun.bas}
      aria-label={[tarih(g.d, { weekday: "long", day: "numeric", month: "long" }), evreAdi(g.ay.evre), ...g.olaylar.map((o) => olayYazisi(o).ad)].join(", ")}
      onclick={() => (secili = g.bas)}
    >
      <small>{kisaGun(g.d)}</small>
      <span class="ay">{#if Math.abs(i - ilk) < cizilen}<AyEvresi aci={g.ay.aci} aydinlik={g.ay.aydinlik} boyut={34} />{:else}<span class="ay-bos"></span>{/if}{#if g.olaylar.some(isaret)}<i class="isaret">{g.olaylar.map(isaret).join("")}</i>{/if}</span>
      <b>{g.d.getDate()}</b>
    </button>
  {/each}
</div>

<div class="gun" aria-live="polite">
  {#key gun.bas}
    <div class="ic">
      <p class="ust-yazi">{tarih(gun.d, { weekday: "long", day: "numeric", month: "long" })}</p>
      {#if gun.olaylar.length}
        {#each gun.olaylar as o, i (i)}
          {const y = $derived(olayYazisi(o))}
          <p class="olay"><b>{y.ad}</b>{#if y.ek}<span>{y.ek}</span>{/if}</p>
        {/each}
      {:else}
        <p class="olay"><b>{t("Moon in {0}", isaretAdi(gun.ay.isaret))}</b><span>{evreAdi(gun.ay.evre)}</span></p>
      {/if}
    </div>
  {/key}
</div>

<style>
/* Örtüye gömük yatak: kenardan kenara uzanır, parmakla kaydırılır. */
.serit {
  position: relative;
  display: flex;
  gap: 0.125rem;
  margin-inline: calc(-1 * var(--kenar));
  padding: 0.625rem var(--kenar);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
  scrollbar-width: none;
}

.serit::-webkit-scrollbar {
  display: none;
}

button {
  display: grid;
  flex: 0 0 3.125rem;
  justify-items: center;
  align-content: start;
  gap: 0.3125rem;
  padding-block: 0.5rem;
  border-radius: var(--dugme-yaricap);
  line-height: 1.2;
}

button small {
  color: var(--ikincil);
  font-size: 0.8125rem;
  white-space: nowrap;
}

button b {
  font-size: 1.0625rem;
  font-variant-numeric: tabular-nums;
}

.ay {
  position: relative;
}

.ay-bos {
  display: block;
  width: 34px;
  height: 34px;
}

/* Burç değiştiren ya da dönen gezegenin işareti Ay'ın kenarına iliştirilir. */
.ay i {
  position: absolute;
  inset-block-start: -0.375rem;
  inset-inline-end: -0.5rem;
  min-width: 1.25rem;
  padding-inline: 0.1875rem;
  border-radius: 99px;
  background: var(--marka-isik);
  box-shadow: var(--secim-golge);
  color: var(--ters);
  font-size: 0.875rem;
  font-style: normal;
  line-height: 1.25rem;
  text-align: center;
}

.olayli {
  background: var(--kart-isik);
  box-shadow: var(--secim-golge);
}

.sec {
  background: var(--eylem-isik);
  box-shadow: var(--secim-golge);
  color: var(--eylem-yazi);
}

.sec small {
  color: inherit;
}

button:focus-visible {
  outline-offset: -3px;
}

/* Günler arasında gezerken alttaki yazı sayfayı oynatmasın. */
.gun {
  min-height: 4.5rem;
  margin-top: 0.875rem;
}

.ic {
  animation: gel 260ms var(--egri);
}

@keyframes gel {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

.olay {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  margin-top: 0.125rem;
}

.olay b {
  font-size: 1.25rem;
  font-weight: 690;
  font-stretch: 94%;
  line-height: 1.3;
  letter-spacing: -0.012em;
}

.olay span {
  color: var(--ikincil);
}
</style>
