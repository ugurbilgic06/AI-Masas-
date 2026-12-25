<script lang="ts">
  // Mantia yazısı: dar ve sıkı harfler, i'nin noktası hilal.
  let { boyut = 34 }: { boyut?: number } = $props();
</script>

<span class="marka" style:font-size={`${boyut}px`} aria-label="Mantia" role="img">
  <span aria-hidden="true">Mant<span class="i">ı<svg viewBox="0 0 24 24"><path d="M19.8 14.6A8.3 8.3 0 1 1 9.4 4.2a6.6 6.6 0 0 0 10.4 10.4Z" /></svg></span>a</span>
</span>

<style>
.marka {
  display: inline-block;
  color: var(--murekkep);
  font-family: var(--baslik);
  font-weight: 760;
  font-stretch: 86%;
  font-optical-sizing: auto;
  line-height: 1.05;
  letter-spacing: -0.03em;
  white-space: nowrap;
}

.i {
  position: relative;
}

.i svg {
  position: absolute;
  top: 0.02em;
  left: 50%;
  width: 0.4em;
  height: 0.4em;
  fill: var(--vurgu-yazi);
  transform: translateX(-50%) rotate(-22deg);
}
</style>
