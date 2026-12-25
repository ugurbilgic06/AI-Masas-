<script lang="ts">
  // Sesli okumanın sahnesi: harita sohbetinde kişinin çarkı, numerolojide sayıları, uygulamanın çektiği tarot kartları ya da
  // attığı paraların altıgramı durur; rehber neyi anlatıyorsa o parlar, kartlar anlatıldıkça döner. Zemin iki görünümde de
  // koyu masa örtüsüdür: çark tabak, sayılar taş, altıgram kâğıttır; örtüye doğrudan yazılan adlar krem renktedir.
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { benimHaritam, kayit } from "../../cekirdek/uygulama.svelte";
  import { t } from "../../dil/dil";
  import { kisiselDongu } from "../../gok/sayi";
  import { tarihCoz } from "../../gok/zaman";
  import { sayiAdi } from "../../icerik/dayanaklar";
  import { altigramYeri, haritaNoktalari, sayiDayanaklari, type SayiAdi, type YorumBolumu } from "../../okuma/dayanak";
  import { donusenCizgiler } from "../../okuma/iching";
  import type { Okuma } from "../../okuma/motor.svelte";
  import AltigramCizimi from "./AltigramCizimi.svelte";
  import HaritaCarki from "./HaritaCarki.svelte";
  import Nesne, { sayiTasi } from "./Nesne.svelte";
  import TarotKarti, { kartYazilari } from "./TarotKarti.svelte";

  let { d, bolum = null, yaziyor = false }: { d: Okuma; bolum?: YorumBolumu | null; /** Yorum hazırlanıyor. */ yaziyor?: boolean } = $props();

  const tur = $derived(d.tur.id);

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

  /** Şimdi anlatılan kart ("hepsi": bütün kartlar parlar). */
  const kart = $derived(tur === "tarot" ? (bolum?.kart ?? null) : null);
  const kartHali = (id: string) => (!kart ? null : kart === "hepsi" || kart === id ? "parlak" : "sonuk");

  const altigramda = $derived(tur === "iching" ? altigramYeri(bolum?.yer) : null);
  /** Rehber dönüşen altıgrama geçince sahnedeki altıgram da ona döner. */
  const gorunen = $derived(altigramda === "donusen" && d.altigram?.donusen ? { ...d.altigram.donusen, cizgiler: donusenCizgiler(d.cizgiler) } : d.altigram ? { ...d.altigram, cizgiler: d.cizgiler } : null);
  const gecis = $derived(prefersReducedMotion.current ? 0 : 600);
</script>

<div class={["sahne", { yaziyor }]}>
  {#if tur === "harita" && k}
    <div class="cark-kutu"><HaritaCarki harita={k.harita} vurgu={noktalar} /></div>
  {:else if tur === "sayi" && sayilar.length}
    <ul class="sayilar">
      {#each sayilar as s (s.ad)}
        <li class={{ parlak: anilan.includes(s.ad), sonuk: anilan.length > 0 && !anilan.includes(s.ad) }}>
          {#if sayiTasi(s.sayi)}<span class="tas"><Nesne tur="sayi" sayi={s.sayi} /></span><span class="yalniz-okuyucu">{s.sayi}</span>{:else}<b>{s.sayi}</b>{/if}
          <span>{sayiAdi(s.ad)}</span>
        </li>
      {/each}
    </ul>
  {:else if tur === "tarot"}
    <div class={["kartlar", { tek: d.kartlar.length === 1 }]} {@attach kartYazilari}>
      {#each d.kartlar as k (k.kart)}
        <TarotKarti kart={k} boyut="sahne" kapali={!d.acikMi(k.kart)} hal={kartHali(k.kart)} />
      {/each}
    </div>
  {:else if tur === "iching" && gorunen}
    {#key gorunen.no}
      <div class="altigram" in:fade={{ duration: gecis }}>
        <AltigramCizimi cizgiler={gorunen.cizgiler} vurgu={typeof altigramda === "number" ? altigramda : null} />
        <p><b>{gorunen.no}</b>{t(gorunen.ad)}</p>
      </div>
    {/key}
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
  color: var(--gok-yazi);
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
  --beyaz: var(--levha);
  --kagit: var(--levha);
  --keten: var(--porselen-alt);
  --murekkep: var(--levha-yazi);
  --ikincil: var(--levha-yazi);
  --soluk: var(--levha-cizgi);
  --cizgi: var(--levha-cizgi);
  --sinir: var(--levha-cizgi);
  --vurgu-yazi: var(--levha-iz);
  --vurgu-zemin: var(--levha);
  --vurgu-sinir: var(--levha-iz);
  --uyumlu: var(--levha-cizgi);
  --gergin: var(--levha-iz);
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
  background: var(--levha);
  color: var(--levha-yazi);
  font-family: var(--baslik);
  font-size: clamp(1.75rem, 17cqh, 3.125rem);
  font-weight: 700;
  font-stretch: 88%;
  line-height: 1;
  transition: transform 0.4s var(--egri);
}

.tas {
  width: clamp(3.25rem, 30cqh, 5.75rem);
  margin-bottom: -0.25rem;
  transition: transform 0.4s var(--egri);
}

.sayilar .parlak .tas {
  transform: translateY(-0.375rem) scale(1.16);
}

.sayilar .sonuk {
  opacity: 0.62;
}

.sayilar .parlak {
  color: var(--murekkep);
}

.sayilar .parlak b {
  background: var(--gok-altin);
  transform: scale(1.12);
}

.kartlar {
  --kart-en: min(28cqw, calc((100cqh - 5.25rem) * 0.61), 11rem);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: min(4cqw, 1.25rem);
  width: 100%;
}

.kartlar.tek {
  --kart-en: min(48cqw, calc((100cqh - 5.25rem) * 0.61), 14rem);
}

.altigram {
  --altigram-cizgi: var(--levha-yazi);
  --altigram-zemin: var(--levha);
  --altigram-degisen: var(--levha-iz);
  display: grid;
  gap: clamp(0.5rem, 5cqh, 1.25rem);
  justify-items: center;
  width: 100%;
}

.altigram :global(svg) {
  width: min(58cqw, calc((100cqh - 4.5rem) * 1), 17rem);
  height: auto;
  padding: 7%;
  border-radius: 2px;
  background: var(--levha-isik);
  box-shadow: var(--yuksek-golge);
  rotate: -1.2deg;
}

.altigram p {
  display: flex;
  align-items: baseline;
  gap: 0.625rem;
  max-width: 88cqw;
  color: var(--murekkep);
  font-family: var(--baslik);
  font-size: 1.375rem;
  font-weight: 640;
  font-stretch: 92%;
  line-height: 1.2;
  text-align: center;
  text-wrap: balance;
}

.altigram b {
  color: var(--vurgu-yazi);
  font-weight: 640;
}

/* Kısa telefon: tek kartın adı yanına geçer, üç kartta açılan kartın konumu yazılmaz, altıgramın adı küçülür. */
@container (max-height: 13rem) {
  .kartlar {
    --kart-en: min(28cqw, calc((100cqh - 4rem) * 0.61), 11rem);
  }

  .kartlar :global(.kart:not(.kapali) .konum) {
    display: none;
  }

  .kartlar.tek {
    --kart-en: min(40cqw, calc(100cqh * 0.57), 14rem);
  }

  .kartlar.tek :global(.kart) {
    flex-direction: row;
    gap: 1.125rem;
    width: auto;
    text-align: left;
  }

  .kartlar.tek :global(.kart .konum) {
    display: block;
  }

  .altigram {
    gap: 0.625rem;
  }

  .altigram :global(svg) {
    width: min(58cqw, calc((100cqh - 2.5rem) * 1), 17rem);
  }

  .altigram p {
    font-size: 1.0625rem;
  }
}

/* Kapanışta sayfa büyür: üç kartın adı da yazılmaz, kart okunur kalır. */
@container (max-height: 9rem) {
  .kartlar:not(.tek) {
    --kart-en: min(28cqw, calc(100cqh * 0.57), 11rem);
  }

  .kartlar:not(.tek) :global(figcaption) {
    display: none;
  }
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
