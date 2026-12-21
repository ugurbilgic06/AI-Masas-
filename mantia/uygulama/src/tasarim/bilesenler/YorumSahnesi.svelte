<script lang="ts">
  // Sesli okumanın sahnesi: harita sohbetinde kişinin çarkı, numerolojide sayıları durur; rehber neyi anlatıyorsa o
  // parlar. Zemin iki görünümde de gece göğüdür, çizimin renkleri burada gökyüzü renklerine çevrilir.
  import { benimHaritam, kayit } from "../../cekirdek/uygulama.svelte";
  import { kisiselDongu } from "../../gok/sayi";
  import { tarihCoz } from "../../gok/zaman";
  import { sayiAdi } from "../../icerik/dayanaklar";
  import { haritaNoktalari, sayiDayanaklari, type SayiAdi, type YorumBolumu } from "../../okuma/dayanak";
  import HaritaCarki from "./HaritaCarki.svelte";

  let { tur, bolum = null, yaziyor = false }: { tur: "harita" | "sayi"; bolum?: YorumBolumu | null; /** Yorum hazırlanıyor. */ yaziyor?: boolean } = $props();

  const k = $derived(benimHaritam());
  const noktalar = $derived(tur === "harita" ? haritaNoktalari(bolum?.yer) : []);
  const anilan = $derived(tur === "sayi" ? sayiDayanaklari(bolum?.yer).map((x) => x.ad) : []);

  const sayilar = $derived.by((): { ad: SayiAdi; sayi: number }[] => {
    const d = kayit.profil?.dogum ? tarihCoz(kayit.profil.dogum.tarih) : null;
    if (!k || !d) return [];
    const n = k.sayilar;
    const simdi = new Date();
    const yil = kisiselDongu(d.ay, d.gun, { yil: simdi.getFullYear(), ay: simdi.getMonth() + 1, gun: simdi.getDate() }).yil;
    return [
      { ad: "yasamYolu", sayi: n.yasamYolu },
      { ad: "dogumGunu", sayi: n.dogumGunu },
      { ad: "yil", sayi: yil },
      ...(n.ad ? ([{ ad: "ifade", sayi: n.ad.ifade }, { ad: "ruh", sayi: n.ad.ruh }, { ad: "kisilik", sayi: n.ad.kisilik }] as const) : []),
    ];
  });
</script>

<div class={["sahne", { yaziyor }]}>
  {#if tur === "harita" && k}
    <div class="cark-kutu"><HaritaCarki harita={k.harita} vurgu={noktalar} /></div>
  {:else if tur === "sayi" && sayilar.length}
    <ul class="sayilar">
      {#each sayilar as s (s.ad)}
        <li class={{ parlak: anilan.includes(s.ad), sonuk: anilan.length > 0 && !anilan.includes(s.ad) }}>
          <b>{s.sayi}</b>
          <span>{sayiAdi(s.ad)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
.sahne {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  container-type: size;
  --beyaz: var(--gok);
  --keten: var(--gok-yuzey);
  --kagit: var(--gok-derin);
  --murekkep: var(--gok-yazi);
  --ikincil: var(--gok-ikincil);
  --soluk: var(--gok-soluk);
  --cizgi: var(--gok-cizgi);
  --sinir: var(--gok-cizgi);
  --vurgu-yazi: var(--gok-altin);
  --vurgu-zemin: var(--gok-altin-zemin);
  --vurgu-sinir: var(--gok-altin-cizgi);
  --uyumlu: var(--gok-mavi);
  --gergin: var(--gok-kirmizi);
}

.cark-kutu {
  width: min(94cqw, 98cqh, 31rem);
}

.yaziyor > * {
  animation: dusunur 2.4s ease-in-out infinite;
}

.sayilar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.5rem, 5cqh, 1.375rem) 0.5rem;
  width: min(92cqw, 25rem);
}

.sayilar li {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.4375rem;
  min-width: 0;
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 620;
  line-height: 1.25;
  text-align: center;
  transition: opacity 0.4s ease;
}

.sayilar span {
  max-width: 100%;
  hyphens: auto;
  overflow-wrap: anywhere;
}

.sayilar b {
  display: grid;
  place-items: center;
  width: clamp(2.75rem, 24cqh, 4.625rem);
  aspect-ratio: 1;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 50%;
  background: var(--beyaz);
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: clamp(1.375rem, 11cqh, 2.125rem);
  font-weight: 480;
  line-height: 1;
  transition: transform 0.4s var(--egri);
}

.sayilar .sonuk {
  opacity: 0.42;
}

.sayilar .parlak {
  color: var(--murekkep);
}

.sayilar .parlak b {
  border: 2px solid var(--vurgu-yazi);
  background: var(--vurgu-zemin);
  transform: scale(1.12);
}

@keyframes dusunur {
  50% {
    opacity: 0.6;
  }
}

@media (prefers-reduced-motion: reduce) {
  .yaziyor > * {
    animation: none;
  }
}
</style>
