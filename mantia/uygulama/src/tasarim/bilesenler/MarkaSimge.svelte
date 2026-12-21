<script lang="ts">
  // Paylaşım hedefinin dolgulu marka simgesi (Simple Icons, CC0); renk düğmeden gelir.
  import { MARKA_YOLU, type HedefAdi } from "../../paylasim/markalar";

  let { ad, boyut = 22 }: { ad: HedefAdi; boyut?: number } = $props();
</script>

<svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={MARKA_YOLU[ad]} /></svg>
