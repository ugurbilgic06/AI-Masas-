<script lang="ts">
  let yol = $state("");

  // İpin düğümleri satırın gerçek konumunda kalır. Metin sarıldığında, yazı tipi
  // yüklendiğinde ve bir açıklama açıldığında tarayıcı değişen kutuları bildirir.
  function ipiCiz(svg: SVGSVGElement) {
    const alan = svg.parentElement!;
    const yumak = alan.querySelector<HTMLElement>(".top")!;
    const son = alan.querySelector<HTMLElement>(".urun")!;
    const satirlar = alan.querySelectorAll<HTMLElement>(".durak");

    function ciz() {
      let x = yumak.offsetLeft + yumak.offsetWidth / 2;
      let y = yumak.offsetTop + yumak.offsetHeight / 2;
      let d = `M${x} ${y}`;
      for (const no of alan.querySelectorAll<HTMLElement>(".no")) {
        const nx = no.offsetLeft + no.offsetWidth / 2;
        const ny = no.offsetTop + no.offsetHeight / 2;
        // Aydınlık temadaki dönüş, açılan metnin altındaki boşluktan geçer.
        if (Math.abs(nx - x) > alan.clientWidth / 2) {
          const orta = no.closest<HTMLElement>(".durak")!.offsetTop - 16;
          d += `V${orta - 18} Q${x} ${orta} ${x + 32} ${orta} H${nx - 32} Q${nx} ${orta} ${nx} ${ny}`;
        } else {
          const orta = (ny + y) / 2;
          d += `C${x} ${orta} ${nx} ${orta} ${nx} ${ny}`;
        }
        x = nx;
        y = ny;
      }
      const alt = alan.clientHeight - 8;
      const uc = son.offsetLeft + son.offsetWidth / 2;
      const bitis = son.offsetTop + son.offsetHeight * .73;
      const yon = Math.sign(uc - x);
      yol = d + `V${alt - 30} C${x} ${alt} ${x + yon * 36} ${alt} ${(x + uc) / 2} ${alt} S${uc} ${alt - 5} ${uc} ${bitis}`;
    }

    const goz = new ResizeObserver(ciz);
    for (const kutu of [alan, yumak, son, ...satirlar]) goz.observe(kutu);
    return () => goz.disconnect();
  }
</script>

<svg width="100%" height="100%" aria-hidden="true" fill="none" stroke-linecap="round" {@attach ipiCiz}>
  <defs>
    <linearGradient id="ip-rengi" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="var(--ip-bas)" />
      <stop offset=".34" stop-color="var(--yun-acik)" />
      <stop offset=".49" stop-color="var(--yun)" />
      <stop offset="1" stop-color="var(--ip-son)" />
    </linearGradient>
    <path id="ip-yolu" d={yol} />
  </defs>
  <use href="#ip-yolu" stroke="var(--ip-golge)" stroke-width="8" transform="translate(1 3)" />
  <use href="#ip-yolu" stroke="var(--ip-kenar)" stroke-width="7" />
  <use href="#ip-yolu" stroke="url(#ip-rengi)" stroke-width="5" />
  <use href="#ip-yolu" stroke="var(--yun-parlak)" stroke-dasharray=".9 4.5" stroke-width="2.3" opacity=".62" transform="translate(-.6 -.5)" />
  <use href="#ip-yolu" stroke="var(--yun-parlak)" stroke-width=".8" opacity=".38" transform="translate(-1.2 -1.2)" />
</svg>

<style>
  svg {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: -1;
  }
</style>
