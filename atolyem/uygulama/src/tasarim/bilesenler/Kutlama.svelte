<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import { atolyesi, type Proje } from "../../icerik/tipler";
  import { atolyeUstasi, ustalar } from "../../icerik/ustalar";
  import { projeGorseli } from "../../icerik/gorseller";
  import suna from "../../varliklar/hoca/suna-kesik.webp";
  import ProjeGorsel from "./ProjeGorsel.svelte";
  import Simge from "./Simge.svelte";

  let { proje, kare, tamam }: { proje: Proje; kare: string | null; tamam: number } = $props();
  const urun = $derived(projeGorseli(proje));
  const usta = $derived(atolyeUstasi(atolyesi(proje)));
</script>

<section class="kutlama">
  <div class="sahne">
    <h1 aria-label={t("Proje bitti!")}>
      <svg viewBox="0 47 390 90" aria-hidden="true">
        <defs><path id="yay" d="M19 147Q195 57 371 147" /></defs>
        <text font-weight="700" font-size="55" letter-spacing="-1.5" text-anchor="middle">
          <textPath href="#yay" startOffset="50%" textLength="268" lengthAdjust="spacingAndGlyphs">{t("Proje bitti!")}</textPath>
        </text>
      </svg>
    </h1>
    <div class="isik"></div>
    <div class="zemin"></div>
    {#if urun.kesim && urun.kaynak}
      <img class="urun" src={urun.kaynak} alt={proje.baslik} />
    {:else}
      <div class="foto"><ProjeGorsel {proje} {kare} /></div>
    {/if}
    <svg class="ip" viewBox="0 0 233 61" fill="none" aria-hidden="true">
      <defs>
        <path id="yarn" d="M-8 34C28 42 53 15 79 24S96 50 78 46C53 40 86 20 117 28S164 46 218 27" />
      </defs>
      <use href="#yarn" stroke="var(--alkis-ip-kenar)" stroke-width="5" />
      <use href="#yarn" stroke="var(--alkis-ip)" stroke-width="3.8" />
      <use href="#yarn" stroke="var(--alkis-ip-isik)" stroke-width="1.7" stroke-dasharray="1.5 3.5" />
    </svg>
  </div>
  <div class="proje-adi">
    <h2>{proje.baslik}</h2>
    <p><Simge ad="tamam" kalinlik={2.5} />{t("{tamam} / {n} adım tamam", { tamam, n: proje.adimlar.length })}</p>
  </div>
  <div class="usta">
    {#if usta.resim}
      <img class={{ portre: usta !== ustalar.orgu }} src={usta === ustalar.orgu ? suna : usta.resim} alt={usta.ad} />
    {:else}
      <!-- Portresi olmayan hoca: yalnız alkışlayan eller; boşluk ellerin yerini tutar. -->
      <span class="yuzsuz"></span>
    {/if}
    <svg class="alkis" viewBox="0 0 158 111" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="skin" x1="0" y1="0" x2=".7" y2="1">
          <stop stop-color="var(--alkis-ten-parlak)" />
          <stop offset=".56" stop-color="var(--alkis-ten)" />
          <stop offset="1" stop-color="var(--alkis-ten-golge)" />
        </linearGradient>
        <linearGradient id="wool" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="var(--alkis-yun)" />
          <stop offset="1" stop-color="var(--alkis-yun-koyu)" />
        </linearGradient>
      </defs>
      <g class="sound" stroke="var(--alkis-ses)" stroke-width="2.8" stroke-linecap="round">
        <path d="M9 22L2 16M20 14L17 4M33 13L36 5" />
      </g>
      <g class="backhand" stroke-linecap="round" stroke-linejoin="round">
        <path d="M23 86Q26 73 22 64L14 39Q13 35 16 34Q19 33 21 39L25 49L19 28Q18 24 21 23Q25 22 26 27L32 44L26 24Q25 19 29 19Q32 19 33 24L39 43L35 28Q34 24 37 23Q40 22 42 27L49 49L51 42Q52 36 56 38Q59 39 58 45L56 62Q55 72 47 80L45 91Z" fill="var(--alkis-arka)" stroke="var(--alkis-cizgi)" stroke-width="1.5" />
        <path d="M25 49L28 57M32 44L35 54M39 43L42 52M50 49Q44 59 44 66M26 70Q34 74 44 71" stroke="var(--alkis-arka-iz)" stroke-width="1.4" />
        <path d="M6 111L14 86L20 77Q32 82 48 83L52 92L50 111Z" fill="url(#wool)" stroke="var(--alkis-kol-kenar)" stroke-width="1.7" />
        <path d="M17 85L12 103M23 85L18 106M29 87L26 108M35 88L34 109M42 88L41 109M48 90L47 109" stroke="var(--alkis-kol-lastik)" stroke-width="2" />
        <path d="M19 82Q32 88 48 87" stroke="var(--alkis-kol-isik)" stroke-width="1.5" />
      </g>
      <g class="fronthand" stroke-linecap="round" stroke-linejoin="round">
        <path d="M68 93L59 83Q48 80 42 73L20 51Q17 48 20 45Q22 43 26 46L38 56L20 37Q17 34 20 31Q23 29 27 33L44 49L28 30Q25 26 28 24Q31 22 34 25L51 44L39 29Q36 25 39 23Q42 21 45 25L64 47L60 36Q58 31 62 30Q65 29 68 35L77 51Q81 58 80 68L90 78Z" fill="url(#skin)" stroke="var(--alkis-cizgi)" stroke-width="1.6" />
        <path d="M38 56L46 63M44 49L53 58M51 44L60 54M64 47Q70 55 69 66M49 70Q57 78 68 75M73 75L79 80" stroke="var(--alkis-el-iz)" stroke-width="1.3" />
        <path d="M29 43L40 54M39 37L48 47M49 37L56 46" stroke="var(--alkis-el-isik)" stroke-width="1.6" />
        <path d="M60 111L57 98Q59 92 68 88L84 72Q89 69 94 74L113 90Q127 96 138 111Z" fill="url(#wool)" stroke="var(--alkis-on-kenar)" stroke-width="1.8" />
        <path d="M63 96Q78 87 90 73L101 82Q89 99 73 106Z" fill="var(--alkis-lastik)" stroke="var(--alkis-lastik-kenar)" stroke-width="1.4" />
        <path d="M66 95L76 104M71 91L81 101M76 87L86 97M81 83L91 92M86 78L96 87M90 75L100 83" stroke="var(--alkis-lastik-isik)" stroke-width="2" />
        <path d="M80 110Q89 103 97 107M89 103Q99 94 107 101M99 94Q107 88 115 96M105 111Q113 102 121 108" stroke="var(--alkis-orgu)" stroke-width="2.1" />
      </g>
    </svg>
  </div>
</section>

<style>
  .kutlama {
    position: relative;
    width: min(100%, 48dvh, 480px);
    margin: auto auto 0;
    container-type: inline-size;
    isolation: isolate;
  }

  .sahne {
    position: relative;
    aspect-ratio: 390 / 392;
    background: var(--son-hale);
  }
  h1 svg {
    width: 100%;
    fill: var(--son-baslik);
    filter: drop-shadow(0 3px 5px var(--urun-golge));
  }
  .isik {
    position: absolute;
    width: 66.67%;
    aspect-ratio: 1;
    top: 25%;
    left: 12%;
    border-radius: 50%;
    background: var(--son-disk);
    filter: blur(1.5px);
  }
  .zemin {
    position: absolute;
    inset: 71% 0 0;
    background: linear-gradient(var(--saydam), var(--kagit) 78%);
  }
  .zemin::before, .zemin::after {
    content: "";
    position: absolute;
    border-radius: 50%;
  }
  .zemin::before {
    inset: 46% 9% 0 0;
    background: var(--son-yansima);
    filter: blur(1.4px);
  }
  .zemin::after {
    inset: 66% 30% 19% 33%;
    background: var(--son-golge);
    filter: blur(5px);
  }
  .ip {
    position: absolute;
    inset: auto auto 0 0;
    width: 60%;
    filter: drop-shadow(0 3px 2px var(--ip-golge));
  }
  .urun, .foto {
    position: absolute;
    left: 15.67%;
    width: 59%;
    aspect-ratio: 1;
    filter: drop-shadow(8px 12px 9px var(--urun-golge));
  }
  .urun { top: 18%; rotate: 5deg; object-fit: contain; animation: minik-sicrayis .42s ease-in-out; }
  .foto { top: 25%; border-radius: var(--foto-kose); }
  .proje-adi {
    width: 54%;
    padding: 0 0 4.5% 5.9%;
    min-height: 23.6cqw;
  }
  h2 {
    font-size: clamp(22px, 9.6cqw, 40px);
    line-height: 1.26;
    letter-spacing: -.031em;
  }
  p {
    display: flex;
    gap: 7px;
    align-items: center;
    margin-top: 2px;
    font-size: clamp(13px, 4.1cqw, 17px);
    color: var(--son-vurgu);
    font-weight: 700;
    line-height: 1.55;
  }
  .usta {
    position: absolute;
    bottom: 0;
    right: .5%;
    width: 44.6%;
    overflow: hidden;
    filter: drop-shadow(0 5px 9px var(--urun-golge));
  }
  .usta img, .yuzsuz { display: block; width: 100%; aspect-ratio: 1; object-fit: contain; }
  .usta .portre { width: 82%; margin: 6% auto 2%; border-radius: 50%; object-fit: cover; }
  .alkis { position: absolute; bottom: 0; left: 0; width: 91%; }
  .alkis .backhand { transform-origin: 37px 85px; animation: arka 2.1s ease-in-out infinite; }
  .alkis .fronthand { transform-origin: 82px 88px; animation: on 2.1s ease-in-out infinite; }
  .alkis .sound { animation: ses 2.1s ease-out infinite; }
  @keyframes arka {
    0%, 21%, 42%, 100% { transform: rotate(-5deg); }
    10%, 31% { transform: rotate(4deg); }
  }
  @keyframes on {
    0%, 21%, 42%, 100% { transform: rotate(5deg); }
    10%, 31% { transform: rotate(-3deg); }
  }
  @keyframes ses {
    0%, 20%, 41%, 100% { opacity: .3; }
    10%, 31% { opacity: 1; }
  }
</style>
