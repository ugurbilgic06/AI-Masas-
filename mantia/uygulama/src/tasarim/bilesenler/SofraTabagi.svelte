<script lang="ts">
  // Kişinin tabağı: porselen tabağın göbeğinde, tabağın eğimiyle yatırılmış mürekkep gibi Güneş burcunun işareti. ben: mavi boyalı tabak, ötekiler kırmızı.
  import Nesne from "./Nesne.svelte";
  let { glif = "", ben = false }: { glif?: string; ben?: boolean } = $props();
</script>

<span class={["tabagi", { ben }]} aria-hidden="true">
  <Nesne tur={ben ? "tabak" : "tabak2"} />
  {#key glif}<span class="isaret">{glif}</span>{/key}
</span>

<style>
.tabagi {
  position: relative;
  display: block;
  container-type: inline-size;
}

.tabagi > :global(.nesne) {
  -webkit-mask-image: var(--tabak-solma);
  mask-image: var(--tabak-solma);
}

.isaret {
  position: absolute;
  top: 44.4cqw;
  left: 50%;
  color: var(--levha-iz);
  font-size: 33cqw;
  line-height: 1;
  transform: translate(-50%, -50%) scaleY(0.79);
  opacity: 0.9;
  mix-blend-mode: multiply;
  animation: boyanir 420ms var(--egri);
}

.ben .isaret {
  color: var(--levha-cizgi);
}

@keyframes boyanir {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.35, 1.07);
  }
}
</style>
