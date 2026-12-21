<script lang="ts">
  // Müzik Hocam işareti "Karşılık": iki nota başı ve onları bağlayan esnek çizgi (yazısız). Renk currentColor;
  // varsayılan çam yeşili. Limon zeminde, hoca pembesinde ve kâğıt zeminde kullanılır.
  import { ISARET } from "../resimler";

  let { boyut = 32, renk = "#102e28" }: { boyut?: number; renk?: string } = $props();
</script>

<svg width={boyut} height={boyut} viewBox="0 0 512 512" style:color={renk} aria-hidden="true">{@html ISARET}</svg>
