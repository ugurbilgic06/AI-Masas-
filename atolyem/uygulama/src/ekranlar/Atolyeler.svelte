<script lang="ts">
  // Atölyeler: her atölye bir satır (renk kutusu, proje sayısı, yeni etiketi); altında atölyeler arası
  // "Ne yapmak istiyorsun" ızgarası ve yakında açılacak atölyeler.
  import { t, tn } from "../cekirdek/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import UstMarka from "../tasarim/bilesenler/UstMarka.svelte";
  import { atolyeAc, atolyeProjeleri, atolyeler, katalogAc, neler, neProjeleri, yakindakiler } from "../cekirdek/uygulama.svelte";
  import { yeniMi } from "../icerik/tipler";

  const liste = $derived(
    atolyeler().map((a) => {
      const p = atolyeProjeleri(a.id);
      return { ...a, sayi: p.length, yeni: p.some((x) => yeniMi(x)) };
    }),
  );
  const neListe = $derived(neler().map((n) => ({ ...n, sayi: neProjeleri(n).length })).filter((n) => n.sayi > 0));
  const yakinda = $derived(yakindakiler());
</script>

<div class="ekran atolyeler sekmeli">
  <UstMarka baslik={t("Atölyeler")} />

  <section class="liste">
    {#each liste as a, i (a.id)}
      <button class="satir at" onclick={() => atolyeAc(a.id)} style:--kare={a.renk ?? "var(--alan)"}>
        <span class="kutu" aria-hidden="true"><span class="mono">{String(i + 1).padStart(2, "0")}</span></span>
        <span class="yazi">
          <span class="ad">
            <b>{a.ad}</b>
            <span class="mono sayi">{tn(a.sayi, "{n} proje")}</span>
            {#if a.yeni}<span class="mono yeni">{t("YENİ")}</span>{/if}
          </span>
          {#if a.aciklama}<span class="aciklama">{a.aciklama}</span>{/if}
        </span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/each}
  </section>

  {#if neListe.length}
    <section class="ne">
      <h2 class="etiket">{t("Ne yapmak istiyorsun?")}</h2>
      <div class="izgara">
        {#each neListe as n (n.id)}
          <button class="ne-hucre" onclick={() => katalogAc({ tur: "ne", id: n.id })}>
            <span>{n.ad}</span>
            <span class="mono">{n.sayi}</span>
          </button>
        {/each}
      </div>
    </section>
  {/if}

  {#if yakinda.length}
    <section class="yakinda">
      <h2 class="etiket">{t("Yakında")}</h2>
      <div class="yakinda-liste">
        {#each yakinda as y (y.ad)}
          <span class="yakinda-cip" style:--kare={y.renk ?? "var(--cizgi-guclu)"}><i class="renk-kare"></i>{y.ad}</span>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .liste {
    margin: 4px var(--kenar) 0;
    border-bottom: 1px solid var(--cizgi);
  }

  .at {
    display: grid;
    grid-template-columns: 58px minmax(0, 1fr) 18px;
    gap: 14px;
    align-items: center;
    min-height: 82px;
    padding: 12px 0;
    color: var(--murekkep);
  }

  .liste .at:first-child {
    border-top: 1px solid var(--murekkep);
  }

  .at > :global(svg) {
    justify-self: end;
    color: var(--ikincil);
  }

  .kutu {
    position: relative;
    display: block;
    width: 58px;
    height: 58px;
    border-radius: 4px;
    background-color: var(--kare);
    background-image: var(--kareli-kagit);
    background-position: center;
  }

  .kutu .mono {
    position: absolute;
    left: 6px;
    bottom: 4px;
    color: var(--murekkep);
    font-size: 11px;
    font-weight: 650;
  }

  .yazi {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .ad {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 9px;
  }

  .ad b {
    font-size: 20px;
    font-weight: 740;
    font-stretch: 84%;
    line-height: 1.15;
    letter-spacing: -0.015em;
  }

  .sayi {
    color: var(--ikincil);
    font-size: 11.5px;
  }

  .yeni {
    color: var(--marka);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
  }

  .aciklama {
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.35;
  }

  .ne,
  .yakinda {
    margin: 30px var(--kenar) 0;
  }

  .ne .etiket,
  .yakinda .etiket {
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
    color: var(--murekkep);
    font-weight: 650;
  }

  .izgara {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 18px;
  }

  .ne-hucre {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 52px;
    padding: 8px 0;
    border-bottom: 1px solid var(--cizgi);
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 600;
    font-stretch: 94%;
    text-align: left;
  }

  .ne-hucre:active {
    background: var(--dokunus);
  }

  .ne-hucre .mono {
    color: var(--ikincil);
    font-size: 12px;
  }

  .yakinda-liste {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 12px;
  }

  .yakinda-cip {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 36px;
    padding: 0 12px;
    border-radius: 6px;
    box-shadow: inset 0 0 0 1px var(--cizgi);
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 550;
  }
</style>
