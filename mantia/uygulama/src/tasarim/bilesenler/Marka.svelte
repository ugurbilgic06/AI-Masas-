<script lang="ts">
  // Mantia yazısı: ince serif harfler, i'nin noktası hilal.
  let { boyut = 34 }: { boyut?: number } = $props();
</script>

<span class="marka" style:font-size={`${boyut}px`} aria-label="Mantia" role="img">
  <span aria-hidden="true">Mant<span class="i">ı<svg viewBox="0 0 24 24"><path d="M19.8 14.6A8.3 8.3 0 1 1 9.4 4.2a6.6 6.6 0 0 0 10.4 10.4Z" /></svg></span>a</span>
</span>

<style>
  .marka {
    display: inline-block;
    color: var(--vurgu-yazi);
    font-family: var(--baslik);
    font-weight: 480;
    font-optical-sizing: auto;
    letter-spacing: 0.04em;
    line-height: 1;
  }
  .i {
    position: relative;
  }
  .i svg {
    position: absolute;
    top: -0.06em;
    left: 50%;
    width: 0.34em;
    height: 0.34em;
    fill: currentColor;
    transform: translateX(-46%) rotate(-18deg);
  }
</style>
