<script lang="ts">
  import type { Tarif } from "../../icerik/tipler";
  import { malzemeNotu, miktarYaz, oran } from "../../icerik/olcu";
  import { turkceMi, yerel } from "../../dil/dil";

  let { tarif, kisi, kisa = false, satirIci = false }: { tarif: Tarif; kisi: number; kisa?: boolean; satirIci?: boolean } = $props();
  const olcek = $derived(oran(tarif, kisi));
  const satirlar = $derived(tarif.malzemeler.map((m) => ({
    ad: m.ad, miktar: miktarYaz(m, olcek), not: malzemeNotu(m, olcek)
  })));

  // En çok üç tam kayıt. Kalan sayı da iki satırlık ölçüye dahil.
  const ozetler = $derived.by(() => {
    const ilk = satirlar.slice(0, 3).map(({ ad, miktar }) =>
      (turkceMi() ? [miktar, ad] : [ad, miktar]).filter(Boolean).join(" "));
    return ilk.map((_, i) => {
      const kalan = satirlar.length - (i + 1);
      return ilk.slice(0, i + 1).join(", ") + (kalan ? `\u00a0+${kalan.toLocaleString(yerel())}` : "");
    }).reverse();
  });
  let secim = $state(0);

  function ozetiSigdir(alan: HTMLElement) {
    const adaylar = ozetler;
    let kare = 0;
    let en = 0;
    function olc() {
      if (!alan.isConnected || !alan.clientWidth) return;
      en = alan.clientWidth;
      const ornek = document.createElement("span");
      ornek.style.cssText = "position:absolute;inset-inline:0;top:0;visibility:hidden";
      alan.append(ornek);
      const sinir = 2 * parseFloat(getComputedStyle(alan).lineHeight) + 1;
      let i = 0;
      for (; i < adaylar.length - 1; i++) {
        ornek.textContent = adaylar[i];
        if (ornek.offsetHeight <= sinir) break;
      }
      ornek.remove();
      secim = i;
    }
    // Özet kısalınca değişen yükseklik yeni bir ölçüm başlatmasın.
    const boyut = new ResizeObserver(() => {
      if (alan.clientWidth !== en) {
        cancelAnimationFrame(kare);
        kare = requestAnimationFrame(olc);
      }
    });
    boyut.observe(alan);
    void document.fonts.ready.then(olc);
    return () => {
      cancelAnimationFrame(kare);
      boyut.disconnect();
    };
  }
</script>

{#if kisa}
  <span class="ozet" {@attach ozetiSigdir}>{ozetler[secim] ?? ozetler[0]}</span>
{:else}
  <ul class={["malzeme-listesi", { "satir-ici": satirIci }]}>
    {#each satirlar as { ad, miktar, not }}
      <li>
        <div class="malzeme-satir">
          <span class="malzeme-ad">{ad}{#if satirIci && not}<small>{not}</small>{/if}</span>
          {#if miktar}
            {#if !satirIci}<span class="nokta" aria-hidden="true"></span>{/if}
            <span class="miktar mono">{miktar}</span>
          {/if}
        </div>
        {#if !satirIci && not}
          <span class="malzeme-not">{not}</span>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .ozet {
    display: block;
    position: relative;
    overflow-wrap: anywhere;
  }

  .malzeme-listesi {
    margin-top: 12px;
  }

  .malzeme-listesi li {
    padding: 9px 0;
  }

  .malzeme-satir {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 17px;
    line-height: 1.35;
  }

  .malzeme-ad {
    min-width: 0;
    font-weight: 520;
    overflow-wrap: anywhere;
  }

  .nokta {
    flex: 1;
    min-width: 12px;
    border-bottom: 1px dotted var(--soluk);
  }

  .miktar {
    flex-shrink: 0;
    max-width: 52%;
    color: var(--tarif-yazi, var(--vurgu-yazi));
    font-weight: 680;
    text-align: end;
    overflow-wrap: anywhere;
  }

  .malzeme-not {
    display: block;
    margin-top: 2px;
    overflow-wrap: anywhere;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .satir-ici { margin-top: 0; }
  .satir-ici li { padding: 13px 0; }
  .satir-ici li + li { border-top: 2px solid var(--cizgi); }
  .satir-ici .malzeme-satir { align-items: center; gap: 12px; font-size: 16px; }
  .satir-ici .malzeme-ad { flex: 1; font-weight: 620; }
  .satir-ici small {
    display: block;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 510;
    line-height: 1.42;
  }
  .satir-ici .miktar {
    max-width: 47%;
    font-size: 15px;
    font-weight: 750;
    color: var(--murekkep);
    font-variant-numeric: normal;
  }
</style>
