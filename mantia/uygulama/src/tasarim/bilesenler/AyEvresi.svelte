<script module lang="ts">
  // Ay'ın yüzü: NASA/GSFC LROC haritasından (kamu malı), tasarim/nesneler/ay.py. Bir kez açılır, her boyda yeniden kullanılır.
  import { nesneResmi } from "./Nesne.svelte";
  let yuz: Promise<HTMLImageElement> | null = null;
  const yuzAl = () =>
    (yuz ??= new Promise((tamam, olmadi) => {
      const r = new Image();
      r.onload = () => tamam(r);
      r.onerror = () => ((yuz = null), olmadi(new Error("ay")));
      r.src = nesneResmi("ay")!;
    }));
</script>

<script lang="ts">
  // Ay evresi: gerçek yüzey, o günün ışığıyla gölgelenir. aci: 0 yeni ay, 180 dolunay (büyürken sağ yarı aydınlık).
  let { aci, aydinlik, boyut = 56 }: { aci: number; aydinlik: number; boyut?: number } = $props();

  let tuval = $state<HTMLCanvasElement>();
  $effect(() => {
    const el = tuval;
    if (!el) return;
    const n = Math.min(420, Math.round(boyut * Math.min(3, window.devicePixelRatio || 1)));
    // Işığın yönü evreden gelir; kenardaki geçiş yumuşaktır, karanlık yüzde dünyadan yansıyan hafif ışık kalır.
    const a = (aci * Math.PI) / 180;
    const [ix, iz] = [Math.sin(a), -Math.cos(a)];
    let gecerli = true;
    yuzAl()
      .then((r) => {
        const c = el.getContext("2d");
        if (!gecerli || !c) return;
        el.width = el.height = n;
        c.drawImage(r, 0, 0, n, n);
        const v = c.getImageData(0, 0, n, n);
        for (let y = 0, i = 0; y < n; y++)
          for (let x = 0; x < n; x++, i += 4) {
            if (!v.data[i + 3]) continue;
            const u = ((x + 0.5) / n) * 2 - 1;
            const w = ((y + 0.5) / n) * 2 - 1;
            const z = Math.sqrt(Math.max(0, 1 - u * u - w * w));
            const k = Math.min(1, Math.max(0, (u * ix + z * iz) * 3.2 + 0.12));
            const g = 0.13 + 0.87 * k * k * (3 - 2 * k);
            v.data[i] *= g;
            v.data[i + 1] *= g + (1 - g) * 0.025;
            v.data[i + 2] *= g + (1 - g) * 0.1;
          }
        c.putImageData(v, 0, 0);
      })
      .catch(() => {});
    return () => (gecerli = false);
  });
</script>

<canvas bind:this={tuval} style:width={`${boyut}px`} style:height={`${boyut}px`} data-aydinlik={Math.round(aydinlik * 100)} aria-hidden="true"></canvas>

<style>
canvas {
  display: block;
  flex: none;
  border-radius: 50%;
  background: var(--ay-karanlik);
  box-shadow: var(--ay-golge);
}
</style>
