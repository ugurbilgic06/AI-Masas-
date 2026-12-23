<script lang="ts">
  // Canlı hoca şeridi (yön A): dersin üstünde pembe hoca kartı, yazı her görünümde çam yeşili. Durum hapı, kalan
  // dakika, mikrofonu kapat, duraklat (süre işlemez), bitir; altyazı ve kamera önizlemesi (çerçeve köşeleriyle, üstünde
  // kamera çevirme); duruş ve yakın çekim. Şerit alçak kalır ki alıştırmanın resmi altında bütün görünsün: düğmeler tek
  // sırada (sığmazsa yana kayar), uzun altyazı küçülür. Hoca derse girerken kendiliğinden çağrılır; "Hocayı çağır" yalnız
  // başka ekrandan geri dönünce görünür. Kamera kapalıyken "Kamerayı aç": izin ancak o zaman istenir.
  import { t } from "../dil/dil";
  import type { CanliHoca } from "./canli.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import BildirPaneli from "./BildirPaneli.svelte";

  let { hoca, cagir, kapat, video = $bindable() }: { hoca: CanliHoca; cagir: () => void; kapat: () => void; video?: HTMLVideoElement } = $props();

  const durum = $derived(
    hoca.hal === "hazirlik" && !hoca.cagriliyor
      ? t("Canlı hoca hazır")
      : hoca.hal === "baglaniyor" || hoca.hal === "hazirlik"
        ? t("Hoca bağlanıyor…")
        : hoca.hal === "bekliyor"
          ? hoca.mola === "arka_plan"
            ? t("Ara verildi")
            : hoca.mola === "elle"
              ? t("Duraklatıldı")
              : t("Hoca beklemede")
          : hoca.alt === "konusuyor"
            ? t("Hoca konuşuyor")
            : hoca.alt === "dusunuyor"
              ? t("Hoca düşünüyor")
              : hoca.alt === "caliyor"
                ? t("Telefon dinliyor")
                : hoca.alt === "gosteriyor"
                  ? t("Hoca çalıyor")
                  : hoca.alt === "birlikte"
                    ? t("Birlikte çalıyorsunuz")
                    : t("Hoca dinliyor"),
  );
  // Kamera açılırken ve çevrilirken Android'in videonun ortasına koyduğu oynat simgesi görünmesin.
  const SAYDAM = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const dakika = $derived(Math.max(0, Math.ceil(hoca.kalan / 60)));
  let bildir = $state<{ ders: string; adim: number; sozler: string[] } | null>(null);
</script>

<section class="sahne" aria-label={t("Canlı hoca")}>
  <div class="ust">
    <span class={["durum-hap", hoca.cagriliyor && hoca.hal === "hazirlik" ? "baglaniyor" : hoca.hal, hoca.alt]}>
      <span class="nokta" aria-hidden="true"></span>
      <span class="durum" aria-live="polite">{durum}</span>
    </span>
    {#if hoca.hal === "canli" || hoca.hal === "bekliyor"}<span class="kalan sayi"><Simge ad="saat" boyut={16} />{t("{0} dk", dakika)}</span>{/if}
    <span class="bosluk"></span>
    {#if hoca.hal === "canli" || hoca.hal === "bekliyor"}<button type="button" class="ikon" aria-label={t("Hocayı bildir")} onclick={() => (bildir = hoca.bildirimBilgisi())}><Simge ad="bayrak" boyut={19} /></button>{/if}
    <button type="button" class="ikon bitir" aria-label={t("Canlı hocayı bitir")} onclick={kapat}><Simge ad="kapat" boyut={20} /></button>
  </div>

  <div class="govde">
    <div class="soz">
      {#if hoca.hal === "hazirlik" && hoca.cagriliyor}
        <p class="izin">{t("Telefon sorunca mikrofona izin ver: hoca seni ancak öyle duyar.")}</p>
      {:else if hoca.hal === "hazirlik"}
        <p>{t("Telefonu, hoca ellerini ve enstrümanını görecek şekilde karşına koy. Kulaklık takarsan hoca seni daha iyi duyar.")}</p>
        <button type="button" class="dugme koyu orta cagir" onclick={cagir}><Simge ad="hoca" boyut={20} /> {t("Hocayı çağır")}</button>
      {:else if hoca.hal === "bekliyor"}
        <p>{hoca.mola === "arka_plan" ? t("Uygulamaya döndüğünde hoca kaldığınız yerden sürer.") : hoca.mola === "elle" ? t("Süren işlemiyor. Hazır olunca Devam'a bas.") : t("Bir süredir sessizdin; süren işlemiyor. Konuşunca ya da Devam'a basınca hoca döner.")}</p>
        <button type="button" class="dugme koyu orta cagir" onclick={() => hoca.devamEt()}><Simge ad="cal" boyut={18} /> {t("Devam")}</button>
      {:else}
        <span class="kim"><Simge ad="dalga" boyut={16} />{t("Yapay zekâ hocan")}</span>
        {#if hoca.not}
          <p class="not">{hoca.not}</p>
        {:else if hoca.altyazi}
          <p class={["altyazi", { uzun: hoca.altyazi.length > 72 }]}>{hoca.altyazi}</p>
        {:else if hoca.hal === "canli"}
          <p class="soluk">
            {hoca.alt === "caliyor"
              ? t("Çalarken hoca seni duymaz; telefon notalarını ölçüp hocaya yollar.")
              : hoca.alt === "gosteriyor"
                ? t("Ekrana bak: hoca önce kendisi çalıyor.")
                : hoca.alt === "birlikte"
                  ? t("İmleci takip et ve hocayla birlikte çal. Hoca kameradan elini izliyor; telefon bu turda ölçmez.")
                  : t("Konuş, sor ya da çal. Hoca seni dinliyor.")}
          </p>
        {/if}
      {/if}
      {#if hoca.uyari}<p class="uyari">{hoca.uyari}</p>{/if}
      {#if hoca.hatirlandi}<p class="hatir"><Simge ad="yildiz" boyut={15} />{t("Hoca not aldı: {0}", hoca.hatirlandi)}</p>{/if}
    </div>
    <div class={["kamera", { gizli: !hoca.kameraAcik }]}>
      <!-- svelte-ignore a11y_media_has_caption -->
      <video bind:this={video} class={{ ayna: hoca.ayna }} poster={SAYDAM} muted playsinline></video>
      <svg class="cerceve" viewBox="0 0 84 112" preserveAspectRatio="none" aria-hidden="true"><path d="M8 22V12q0-4 4-4h10M62 8h10q4 0 4 4v10M76 90v10q0 4-4 4H62M22 104H12q-4 0-4-4V90" /></svg>
      {#if hoca.hal === "canli"}<button type="button" class="cevir" aria-label={t("Kamerayı çevir")} onclick={() => hoca.kameraCevir()}><span><Simge ad="kamera" boyut={17} /></span></button>{/if}
      {#if hoca.yakinSayim}<span class="sayim">{hoca.yakinSayim}</span>{/if}
      {#if hoca.flas}<span class="flas"></span>{/if}
    </div>
  </div>

  {#if hoca.hal === "canli"}
    <div class="eylemler">
      <button type="button" class="ikon" aria-label={hoca.mikrofonAcik ? t("Mikrofonu kapat") : t("Mikrofonu aç")} aria-pressed={!hoca.mikrofonAcik} onclick={() => hoca.mikrofonDegistir()}><Simge ad={hoca.mikrofonAcik ? "mik" : "mik-kapali"} boyut={20} /></button>
      <button type="button" class="ikon" aria-label={t("Duraklat")} onclick={() => hoca.duraklat()}><Simge ad="duraklat" boyut={20} kalinlik={2.6} /></button>
      {#if !hoca.kameraAcik}<button type="button" class="kucuk-dugme kamera-ac" disabled={hoca.kameraAciliyor} onclick={() => hoca.kamerayiAc(video ?? null)}><Simge ad="kamera" boyut={18} />{t("Kamerayı aç")}</button>{/if}
      {#if hoca.alt === "konusuyor"}
        <button type="button" class="kucuk-dugme" onclick={() => hoca.sesiKes()}>{t("Sözünü kes")}</button>
      {:else if hoca.kameraAcik}
        <button type="button" class="kucuk-dugme" onclick={() => hoca.kontrolIste()}><Simge ad="el" boyut={17} />{t("Duruşuma bak")}</button>
      {/if}
      {#if hoca.kameraAcik}<button type="button" class="kucuk-dugme" onclick={() => hoca.yakindanBak()}><Simge ad="ara" boyut={17} />{t("Yakından göster")}</button>{/if}
    </div>
  {/if}
</section>

{#if bildir}
  <BildirPaneli kapat={() => (bildir = null)} ders={bildir.ders} adim={bildir.adim} sozler={bildir.sozler} />
{/if}

<style>
  .sahne {
    /* Dar düzen ekranın değil şeridin enine bakar: katlanan iPhone'da ekran geniş, uygulamaya kalan yer dardır. */
    container-type: inline-size;
    position: sticky;
    z-index: 20;
    top: var(--ust);
    margin: 0 calc(-1 * var(--kenar));
    padding: 10px var(--kenar) 14px;
    border-radius: 0 0 26px 26px;
    background: var(--hoca);
    color: #102e28;
    box-shadow: 0 10px 24px rgb(16 46 40 / 16%);
  }

  .ust {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
  }

  .durum-hap {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: min-content;
    min-height: 34px;
    padding: 4px 12px;
    border-radius: 18px;
    background: rgb(16 46 40 / 96%);
    color: #fff;
  }

  .nokta {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #a9b7b1;
  }

  .canli .nokta {
    background: #bef544;
  }

  .canli.konusuyor .nokta {
    background: #ffafd4;
    animation: nabiz 1s ease-in-out infinite;
  }

  .canli.caliyor .nokta {
    background: #ffda57;
  }

  .canli.gosteriyor .nokta,
  .canli.birlikte .nokta {
    background: #bef544;
    animation: nabiz 0.6s ease-in-out infinite;
  }

  .baglaniyor .nokta {
    animation: nabiz 0.8s ease-in-out infinite;
  }

  @keyframes nabiz {
    50% {
      opacity: 0.35;
    }
  }

  /* Dar ekranda kesilmesin: sığmayan durum ikinci satıra iner. */
  .durum {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.12;
  }

  .kalan {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 5px;
    min-height: 34px;
    padding: 0 10px;
    border-radius: 99px;
    background: #fffef9;
    font-size: 13px;
    font-weight: 700;
  }

  .bosluk {
    flex: 1 1 0;
    margin-inline: -4px;
  }

  @container (max-width: 372px) {
    .durum-hap {
      gap: 6px;
      padding-inline: 10px;
    }

    .durum {
      font-size: 13px;
    }

    .kalan :global(svg) {
      display: none;
    }
  }

  .ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 1.5px solid #102e28;
    border-radius: 50%;
    background: #fffef9;
    color: #102e28;
  }

  .ikon[aria-pressed="true"] {
    background: #102e28;
    color: #fff;
  }

  .ikon.bitir {
    border-color: #ac2048;
    background: #ac2048;
    color: #fff;
  }

  .ikon:active {
    transform: scale(0.96);
  }

  .govde {
    display: flex;
    gap: 12px;
    margin-top: 10px;
  }

  .soz {
    display: grid;
    flex: 1 1 auto;
    align-content: start;
    gap: 8px;
    min-width: 0;
    font-size: 16px;
    font-weight: 560;
    line-height: 1.4;
  }

  .kim {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
  }

  .altyazi {
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 700;
    line-height: 1.28;
    letter-spacing: -0.01em;
  }

  .altyazi.uzun {
    font-size: 17px;
    line-height: 1.3;
  }

  .not {
    padding: 10px 12px;
    border-radius: 14px;
    background: #fffef9;
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 700;
  }

  .soluk {
    color: rgb(16 46 40 / 78%);
    font-size: 15px;
  }

  .uyari {
    padding: 8px 10px;
    border-radius: 12px;
    background: #ffe9bd;
    color: #773c00;
    font-size: 14px;
    font-weight: 600;
  }

  .hatir {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13.5px;
    font-weight: 600;
  }

  /* İzin daha önce verildiyse yazı görünmeden hoca bağlanır. */
  .izin {
    animation: belir 0.2s 0.6s both;
  }

  @keyframes belir {
    from {
      opacity: 0;
    }
  }

  .cagir {
    justify-self: start;
    background: #102e28;
    color: #fff;
  }

  .kamera {
    position: relative;
    flex: none;
    width: 84px;
    height: 112px;
    overflow: hidden;
    border-radius: 16px;
    background: rgb(16 46 40 / 96%);
  }

  .kamera.gizli {
    display: none;
  }

  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  video.ayna {
    transform: scaleX(-1);
  }

  .cerceve {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: #fff;
    stroke-width: 2.5;
    stroke-linecap: round;
    pointer-events: none;
  }

  .sayim {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgb(16 46 40 / 55%);
    color: #fff;
    font-family: var(--baslik);
    font-size: 44px;
    font-weight: 800;
  }

  .flas {
    position: absolute;
    inset: 0;
    background: white;
    opacity: 0.85;
  }

  /* Dokunma alanı 44 piksel, görünen daire küçük (önizlemeyi örtmesin). */
  .cevir {
    position: absolute;
    right: -2px;
    bottom: -2px;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }

  .cevir span {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 1.5px solid #102e28;
    border-radius: 50%;
    background: #fffef9;
    color: #102e28;
  }

  .eylemler {
    display: flex;
    gap: 6px;
    margin: 12px calc(-1 * var(--kenar)) 0;
    padding-inline: var(--kenar);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .eylemler::-webkit-scrollbar {
    display: none;
  }

  .kucuk-dugme {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 6px 14px;
    border: 1.5px solid #102e28;
    border-radius: 99px;
    background: #fffef9;
    color: #102e28;
    font-size: 14px;
    font-weight: 700;
  }

  .kucuk-dugme:active {
    transform: scale(0.97);
  }

  .kamera-ac {
    background: #bef544;
  }

  /* Telefonda iki yazılı düğme de (çoğu dilde) kaydırmadan görünsün. */
  @container (max-width: 412px) {
    .kucuk-dugme {
      padding-inline: 11px;
      font-size: 13.5px;
    }

    .kucuk-dugme:not(.kamera-ac) :global(svg) {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .nokta {
      animation: none !important;
    }
  }
</style>
