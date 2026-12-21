<script lang="ts">
  // Enstrüman ailesinin çizgi simgesi (Keşfet aile kutuları, test yanıtları).
  import type { SimgeAdi } from "../simgeler";
  import Simge from "./Simge.svelte";

  let { aile, boyut = 24 }: { aile: string; boyut?: number } = $props();

  const AILE: Record<string, SimgeAdi> = {
    telli: "gitar",
    yayli: "keman",
    klavyeli: "piyano",
    kamisli: "aile-kamisli",
    tahta: "aile-tahta",
    bakir: "aile-bakir",
    davul: "aile-davul",
    ezgili: "aile-ezgili",
    ses: "mik",
  };
</script>

<Simge ad={AILE[aile] ?? "nota"} {boyut} kalinlik={1.7} />
