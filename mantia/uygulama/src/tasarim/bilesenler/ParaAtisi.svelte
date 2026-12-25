<script lang="ts">
  // I Ching paraları havaya atılır, dönerek düşer ve yerlerinde durur (16 karelik dönüş: tasarim/nesneler/uret.py, "paradon").
  // Bir kez oynar; hareket azaltılmışsa paralar masada durur.
  import { hareketAz } from "../hareket";
  import Nesne, { nesneResmi } from "./Nesne.svelte";

  let ucuyor = $state(!hareketAz());
  const serit = `url("${nesneResmi("paradon")}")`;
</script>

<span class="atis" aria-hidden="true">
  <span class={["duran", { ucuyor }]}><Nesne tur="iching" /></span>
  {#if ucuyor}
    {#each [0, 1, 2] as i (i)}
      <span class="para p{i}" onanimationend={(e) => i === 2 && e.animationName.includes("ucus") && (ucuyor = false)}><i style:background-image={serit}></i></span>
    {/each}
  {/if}
</span>

<style>
.atis {
  position: relative;
  display: block;
}

.duran {
  display: block;
  transition: opacity 120ms linear;
}

.duran.ucuyor {
  opacity: 0;
}

.para {
  position: absolute;
  top: 18%;
  left: 5%;
  width: 40%;
  aspect-ratio: 1;
  animation: ucus 900ms cubic-bezier(0.3, 0, 0.6, 1) both;
}

.p1 {
  left: 47%;
  animation-delay: 70ms;
}

.p2 {
  top: 40%;
  left: 27%;
  animation-delay: 140ms;
}

.para i {
  display: block;
  width: 100%;
  height: 100%;
  background-size: 1600% 100%;
  animation: don 450ms steps(15) 2;
}

@keyframes ucus {
  0% {
    transform: translateY(26%) scale(0.9);
    animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
  }

  45% {
    transform: translateY(-85%) scale(1.2);
    animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5);
  }

  100% {
    transform: none;
  }
}

@keyframes don {
  to {
    background-position-x: 100%;
  }
}
</style>
