<script lang="ts">
  // Müzik Hocam işareti (yazısız). Geçici çizim; marka tasarımı gelince yerine konur.
  let { boyut = 32 }: { boyut?: number } = $props();
</script>

<svg width={boyut} height={boyut} viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="30" fill="var(--vurgu)" />
  <path d="M27 42V19l15-4v23" fill="none" stroke="var(--ters)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="22.5" cy="42" r="5" fill="var(--ters)" />
  <circle cx="37.5" cy="38" r="5" fill="var(--ters)" />
</svg>
