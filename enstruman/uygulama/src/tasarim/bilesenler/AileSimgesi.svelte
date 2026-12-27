<script lang="ts">
  // Enstrüman ailesinin resmi (24×24 çizgi; Keşfet aile kutuları, test yanıtları, bölge kutuları).
  import { AILE_RESIM } from "../resimler";

  let { aile, boyut = 24, kalinlik = 1.85 }: { aile: string; boyut?: number; kalinlik?: number } = $props();
</script>

<svg
  width={boyut}
  height={boyut}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={kalinlik}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true">{@html AILE_RESIM[aile] ?? AILE_RESIM.telli}</svg
>
