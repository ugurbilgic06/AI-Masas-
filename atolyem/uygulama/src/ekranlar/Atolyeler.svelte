<script lang="ts">
  import { t, tn } from "../cekirdek/dil";
  import { atolyeAc, atolyeProjeleri, atolyeler, katalogAc, neler, neProjeleri, yakindakiler } from "../cekirdek/uygulama.svelte";
  import { yeniMi } from "../icerik/tipler";
  import { kaydir } from "../tasarim/kaydir";
  import HesapYollari from "../tasarim/bilesenler/HesapYollari.svelte";
  import ServisUyarisi from "../tasarim/bilesenler/ServisUyarisi.svelte";
  import suna from "../varliklar/hoca/suna.webp";
  import mina from "../varliklar/hoca/mina.webp";
  import ela from "../varliklar/hoca/ela.webp";
  import kaan from "../varliklar/hoca/kaan.webp";

  const ustalar: Record<string, { ad: string; resim: string }> = {
    orgu: { ad: t("Suna"), resim: suna },
    nakis: { ad: t("Mina"), resim: mina },
    boncuk: { ad: t("Ela"), resim: ela },
    kil: { ad: t("Kaan"), resim: kaan },
  };
  const yamalar = import.meta.glob<string>("../varliklar/atolye/*.webp", { eager: true, import: "default" });
  const liste = $derived(
    atolyeler().map((a) => {
      const p = atolyeProjeleri(a.id);
      return { ...a, sayi: p.length, yeni: p.some((x) => yeniMi(x)), usta: ustalar[a.id], yama: yamalar[`../varliklar/atolye/${a.id}.webp`] };
    }),
  );
  const neListe = $derived(neler().map((n) => ({ ...n, sayi: neProjeleri(n).length })).filter((n) => n.sayi > 0));
  const yakinda = $derived(yakindakiler());
  let sira = $state(0);
  const buyuk = $derived(liste[sira] ?? liste[0]);

  function degistir(yon: number) {
    sira = (sira + yon + liste.length) % liste.length;
  }
</script>

{#snippet yama(a: typeof buyuk)}
  <span class="yama" style:--kare={a.renk ?? "var(--alan)"}>
    {#if a.yama}<img src={a.yama} alt="" draggable="false" />{/if}
    {#if a.yeni}<small>{t("YENİ")}</small>{/if}
  </span>
{/snippet}

<div class="ekran atolyeler sekmeli">
  <h1>{t("Atölyeler")}</h1>
  <ServisUyarisi />
  <section class="vitrin" data-yama={buyuk.id} {@attach (el) => kaydir(el, degistir)}>
    <button class="at buyuk" onclick={() => atolyeAc(buyuk.id)}>
      <span class="sahne">
        <span class="isik"></span>
        <span class="zemin"></span>
        {#key buyuk.id}{@render yama(buyuk)}{/key}
        <span class="isaretler" aria-hidden="true">
          {#each liste as a (a.id)}<i class={{ secili: a.id === buyuk.id }}></i>{/each}
        </span>
      </span>
      <span class="bilgi">
        {#if buyuk.usta}
          <span class="usta"><img src={buyuk.usta.resim} alt="" draggable="false" />{buyuk.usta.ad}</span>
        {/if}
        <span class="yazi">
          <b>{buyuk.ad}</b>
          <span class="alt">
            <strong>{tn(buyuk.sayi, "{n} proje")}</strong>
            {#if buyuk.aciklama}<span>{buyuk.aciklama}</span>{/if}
          </span>
        </span>
      </span>
    </button>
    <div class="diger">
      {#each liste.filter((a) => a.id !== buyuk.id) as a (a.id)}
        <button class="at" data-yama={a.id} onclick={() => atolyeAc(a.id)}>
          {@render yama(a)}
          <b>{a.ad}</b>
          <span>{tn(a.sayi, "{n} proje")}</span>
        </button>
      {/each}
    </div>
  </section>

  {#if neListe.length}
    <section class="ne">
      <h2>{t("Ne yapmak istiyorsun?")}</h2>
      {#each neListe as n (n.id)}
        <button class="satir ne-hucre" onclick={() => katalogAc({ tur: "ne", id: n.id })}>
          <span>{n.ad}</span><b>{n.sayi}</b>
        </button>
      {/each}
    </section>
  {/if}

  {#if yakinda.length}
    <section class="yakinda">
      <h2>{t("Yakında")}</h2>
      <div class="yakinda-liste">
        {#each yakinda as y (y.ad)}
          <span style:--kare={y.renk ?? "var(--cizgi-guclu)"}><i class="renk-kare"></i>{y.ad}</span>
        {/each}
      </div>
    </section>
  {/if}
  <footer><HesapYollari satir /></footer>
</div>

<style>
  h1 {
    position: relative;
    z-index: 1;
    text-align: center;
    font-size: clamp(32px, 10vw, 39px);
    line-height: 58px;
    letter-spacing: -1px;
  }

  .vitrin {
    touch-action: pan-y pinch-zoom;
    margin-inline: auto;
    width: min(100%, 480px);
  }

  .buyuk { width: 100%; display: block; }
  .sahne {
    display: block;
    position: relative;
    isolation: isolate;
    aspect-ratio: 390 / 334;
    width: 100%;
    margin-inline: auto;
  }

  .isik {
    position: absolute;
    inset: -7.5% 0 -3%;
    background: radial-gradient(ellipse 62% 53% at 50% 51%, var(--yama-parilti), var(--atolye-orta) 59%, var(--kagit));
  }

  .isik::before, .isik::after, .zemin::before, .zemin::after, .yama::before, .buyuk .yama::after {
    content: "";
    position: absolute;
    border-radius: inherit;
    inset: 0;
  }

  .isik::before {
    inset: 10.84% 11.28% auto;
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(circle at 34% 23%, var(--atolye-parlak), var(--saydam) 60%), var(--yama-isik);
    box-shadow: 0 0 48px var(--yama-parilti), inset -29px -45px 73px var(--yama-derin);
    filter: blur(1.8px);
    mask-image: linear-gradient(var(--kagit) 60%, var(--saydam) 99%);
  }

  .isik::after { background: linear-gradient(var(--saydam) 67%, var(--kagit) 95%); }

  .zemin {
    position: absolute;
    inset: 78.15% 3.08% 3.3%;
    background: radial-gradient(ellipse closest-side, var(--yama-isik), var(--yama-derin) 54%, var(--saydam));
    opacity: .91;
    border-radius: 50%;
  }

  .zemin::before { inset: 11% 7%; border: 1.5px solid var(--atolye-halka); filter: blur(1.5px); }
  .zemin::after { inset: 34% 20%; background: var(--atolye-golge); filter: blur(6px); transform: rotate(-2deg); }

  .yama {
    display: block;
    position: relative;
    width: 69.35%;
    aspect-ratio: 1;
    border-radius: 13px 12px 14px 11px;
    transform: rotate(-5deg);
    box-shadow: var(--yama-golge);
    background: var(--kare) var(--kareli-kagit);
  }

  .yama img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
  .yama::before { box-shadow: var(--yama-kenar); }
  [data-yama="boncuk"] .yama { transform: rotate(5deg); }
  [data-yama="kil"] .yama { transform: rotate(-3deg); }

  .buyuk .yama {
    position: absolute;
    left: 17.69%;
    top: 6%;
    width: 64.62%;
    border-radius: 29px 26px 31px 25px;
    transform: perspective(900px) rotateY(7deg) rotateZ(-5deg);
    box-shadow: var(--yama-buyuk-golge);
  }

  .buyuk .yama::after {
    inset: 3.57%;
    border: 2px dashed var(--dikis);
    border-radius: 22px 20px 24px 18px;
    opacity: .85;
    filter: drop-shadow(0 1px 1px var(--dikis-golge));
  }

  .isaretler {
    position: absolute;
    inset: 91.32% 0 1.2%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
  }

  .isaretler i {
    width: 12px;
    height: 7px;
    transform: rotate(-24deg);
    border: 1.6px solid var(--soluk);
    border-radius: 55%;
  }

  i.secili {
    width: 23px;
    height: 11px;
    background: var(--marka);
    border: 0;
    border-radius: 75% 15%;
    transform: rotate(14deg);
  }

  .bilgi {
    position: relative;
    display: flex;
    align-items: center;
    gap: 5%;
    margin: 0 4% 0 10%;
    text-align: left;
  }

  .usta {
    display: grid;
    justify-items: center;
    gap: 3px;
    flex: none;
    width: 19.6%;
    font-size: 14px;
    line-height: 20px;
    font-weight: 800;
    color: var(--marka);
  }

  .usta img {
    width: 88%;
    aspect-ratio: 1;
    border-radius: 50%;
    object-fit: cover;
    box-shadow: 0 0 0 2px var(--usta-kenar), var(--golge);
  }

  .yazi { min-width: 0; }
  .yazi b, .diger b { display: block; font-family: var(--baslik); font-weight: 600; }
  .yazi b { font-size: clamp(30px, 9.74vw, 38px); line-height: 1.23; letter-spacing: -.9px; }
  [data-yama="boncuk"] .yazi b { font-size: clamp(24px, 7.95vw, 31px); }
  :global(html:lang(en)) [data-yama="orgu"] .yazi b { font-size: clamp(20px, 6.5vw, 28px); }

  .alt {
    display: flex;
    align-items: baseline;
    gap: 17px;
    margin-top: 5px;
    color: var(--ikincil);
    font-size: clamp(13px, 3.85vw, 15px);
    line-height: 23px;
    letter-spacing: -.35px;
  }

  .alt strong, .ne b { color: var(--marka); }
  .alt strong { flex: none; }
  .vitrin:not([data-yama="orgu"]) .alt span, :global(html:lang(en)) .alt span { font-size: 13px; line-height: 19px; }
  .alt span { position: relative; }
  .alt span::before {
    content: "";
    position: absolute;
    left: -11px;
    top: 10px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--soluk);
  }

  .diger {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 18px;
    padding: 21px 2.3% 0;
    margin-top: 13px;
    background: linear-gradient(90deg, var(--saydam), var(--atolye-cizgi) 25% 75%, var(--saydam)) center top / 83% 1px no-repeat;
  }

  .diger button { display: flex; flex-direction: column; align-items: center; color: var(--ikincil); font-size: 14px; line-height: 21px; }
  :global(html:lang(en)) .diger b { line-height: 20px; text-wrap: balance; }
  .diger b { margin-top: 12px; font-size: clamp(14px, 4.36vw, 17px); letter-spacing: -.3px; line-height: 25px; color: var(--murekkep); }
  small {
    position: absolute;
    top: -5px;
    right: -5px;
    z-index: 1;
    padding: 3px 7px;
    border-radius: 14px;
    background: var(--marka);
    color: var(--marka-yazi);
    box-shadow: var(--golge);
    font-size: 10px;
    line-height: 15px;
    font-weight: 800;
  }
  .buyuk small { top: 4%; right: -3%; font-size: 11px; padding: 5px 10px; }
  .ne, .yakinda, footer { margin: 32px var(--kenar) 0; }
  h2 { margin-bottom: 12px; font-size: 27px; line-height: 37px; }
  .satir { justify-content: space-between; font-weight: 700; }
  .yakinda-liste { display: flex; flex-wrap: wrap; gap: 8px; }
  .yakinda-liste span { display: flex; align-items: center; gap: 7px; padding: 9px 12px; border-radius: 24px; background: var(--alan); color: var(--ikincil); font-size: 14px; }

  /* Kısa ekranlarda üç küçük yamaya da yer bırak. */
  @media (max-height: 720px) {
    h1 { line-height: 50px; font-size: 32px; }
    .sahne { width: min(100%, max(214px, (100dvh - var(--ust) - var(--menu-pay) - 252px) * 390 / 334)); }
    .diger { margin-top: 8px; padding-top: 14px; }
    .diger b { margin-top: 6px; line-height: 21px; }
    .diger .yama { width: 61%; }
    .yazi b { font-size: 27px; }
  }

  @media (min-width: 481px), (max-height: 790px) {
    .isik { mask-image: linear-gradient(90deg, var(--saydam), var(--kagit) 12% 88%, var(--saydam)); }
  }
  @media (prefers-reduced-motion: no-preference) {
    .buyuk .yama { animation: inis .42s var(--egri); }
    @keyframes inis { from { translate: 0 -14px; scale: .95 1.04; } 60% { translate: 0 3px; scale: 1.04 .95; } }
    button:active .yama { scale: .96; }
  }
</style>
