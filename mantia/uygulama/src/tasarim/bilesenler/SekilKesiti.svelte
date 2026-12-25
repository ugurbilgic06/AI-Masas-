<script lang="ts">
  // Fincanda anlatılan şekil: okumanın fotoğrafından kesilmiş küçük yuvarlak. Kesit ayrıca saklanmaz, fotoğraftan çizilir.
  import type { Kutu } from "../../okuma/dayanak";

  let { foto, kutu, boyut = 74 }: { /** Görsel adresi (data:). */ foto: string; kutu: Kutu; boyut?: number } = $props();

  let g = $state(0);
  let y = $state(0);

  /** Şeklin çevresinden kare bir pay alınır, fotoğrafın dışına taşmaz. */
  const yerlesim = $derived.by(() => {
    if (!g) return "";
    const [x1, y1, x2, y2] = kutu.map((k, i) => (k / 1000) * (i % 2 ? y : g));
    const kenar = Math.min(g, y, Math.max(x2 - x1, y2 - y1, Math.min(g, y) * 0.12) * 1.3);
    const bas = (orta: number, boy: number) => Math.min(Math.max(orta - kenar / 2, 0), boy - kenar);
    const o = boyut / kenar;
    return `width:${g * o}px;transform:translate(${-bas((x1 + x2) / 2, g) * o}px,${-bas((y1 + y2) / 2, y) * o}px)`;
  });

  function yuklendi(e: Event) {
    const r = e.currentTarget as HTMLImageElement;
    [g, y] = [r.naturalWidth, r.naturalHeight];
  }
</script>

<span class="kesit" style:width={`${boyut}px`} style:height={`${boyut}px`} aria-hidden="true">
  <img src={foto} alt="" style={yerlesim} class={{ hazir: g > 0 }} onload={yuklendi} />
</span>

<style>
.kesit {
  position: relative;
  display: block;
  flex: none;
  box-sizing: content-box;
  margin: -3px;
  overflow: hidden;
  border: 3px solid var(--levha);
  border-radius: 50%;
  background: var(--keten);
  box-shadow: var(--kagit-dugme);
}

img {
  position: absolute;
  top: 0;
  left: 0;
  max-width: none;
  transform-origin: 0 0;
  visibility: hidden;
}

img.hazir {
  visibility: visible;
}
</style>
