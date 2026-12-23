<script lang="ts">
  // İki satıra sığan en büyük punto. Çok uzun anlatımda okunur boyda kaydırılır.
  let { metin, boyut = 46, satir = 2 }: { metin: string; boyut?: number; satir?: number } = $props();
  let alan: HTMLHeadingElement;
  let genislik = $state(0);
  let kayar = $state(false);
  let oran = $state(0);

  function konum() {
    oran = alan.scrollTop / Math.max(1, alan.scrollHeight - alan.clientHeight);
  }

  $effect(() => {
    if (!genislik) return;
    void metin;
    const ust = boyut;
    const adet = satir;
    function sigdir() {
      let alt = 18, yuksek = ust;
      while (alt < yuksek) {
        const dene = Math.ceil((alt + yuksek) / 2);
        alan.style.fontSize = dene + "px";
        if (alan.scrollHeight <= Math.ceil(dene * 1.16 * adet)) alt = dene;
        else yuksek = dene - 1;
      }
      alan.style.fontSize = alt + "px";
      alan.scrollTop = 0;
      kayar = alan.scrollHeight > alan.clientHeight + 1;
      konum();
    }
    sigdir();
    document.fonts.addEventListener("loadingdone", sigdir);
    return () => document.fonts.removeEventListener("loadingdone", sigdir);
  });
</script>

<div class="metin">
  <h2 bind:this={alan} bind:clientWidth={genislik} style:--satir={satir} onscroll={konum} aria-live="polite">{metin}</h2>
  {#if kayar}<i aria-hidden="true" style:--konum={oran}></i>{/if}
</div>

<style>
  .metin { position: relative; min-width: 0; }
  i {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: var(--cizgi);
    border-radius: 3px;
  }
  i::after {
    content: "";
    display: block;
    height: 40%;
    transform: translateY(calc(var(--konum) * 150%));
    background: var(--marka);
    border-radius: inherit;
  }
  h2 {
    width: 100%;
    min-width: 0;
    max-height: calc(var(--satir) * 1.16em);
    overflow-y: auto;
    font-size: 32px;
    line-height: 1.16;
    letter-spacing: -.025em;
    color: var(--marka);
    text-shadow: var(--ders-golge);
    scrollbar-width: none;
  }

  h2:has(+ i) { padding-right: 9px; }
  h2::first-line { color: var(--murekkep); }
</style>
