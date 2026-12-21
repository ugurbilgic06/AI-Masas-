<script lang="ts">
  // Canlı hoca şeridi: dersin üstünde koyu "sahne" bandı. Hocanın durumu ve altyazısı, kamera önizlemesi,
  // mikrofon ve bitir düğmeleri. Hazırlıkta "Hocayı çağır" (iOS'ta ses ve kamera bir dokunuşla açılır).
  import { t } from "../dil/dil";
  import type { CanliHoca } from "./canli.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let { hoca, cagir, kapat, video = $bindable() }: { hoca: CanliHoca; cagir: () => void; kapat: () => void; video?: HTMLVideoElement } = $props();

  const durum = $derived(
    hoca.hal === "hazirlik"
      ? t("Canlı hoca hazır")
      : hoca.hal === "baglaniyor"
        ? t("Hoca bağlanıyor…")
        : hoca.hal === "bekliyor"
          ? hoca.mola === "arka_plan"
            ? t("Ara verildi")
            : t("Hoca beklemede")
          : hoca.alt === "konusuyor"
            ? t("Hoca konuşuyor")
            : hoca.alt === "dusunuyor"
              ? t("Hoca düşünüyor")
              : hoca.alt === "caliyor"
                ? t("Sen çal, telefon dinliyor")
                : t("Hoca dinliyor"),
  );
  const dakika = $derived(Math.max(0, Math.ceil(hoca.kalan / 60)));
</script>

<section class="sahne" aria-label={t("Canlı hoca")}>
  <div class="ust">
    <span class={["nokta", hoca.hal, hoca.alt]} aria-hidden="true"></span>
    <span class="durum" aria-live="polite">{durum}</span>
    {#if hoca.hal === "canli" || hoca.hal === "bekliyor"}<span class="kalan">{t("{0} dk", dakika)}</span>{/if}
    {#if hoca.hal !== "hazirlik"}
      <button type="button" class="ikon" aria-label={hoca.mikrofonAcik ? t("Mikrofonu kapat") : t("Mikrofonu aç")} aria-pressed={!hoca.mikrofonAcik} onclick={() => hoca.mikrofonDegistir()}><Simge ad={hoca.mikrofonAcik ? "mik" : "mik-kapali"} boyut={20} /></button>
    {/if}
    <button type="button" class="ikon" aria-label={t("Canlı hocayı bitir")} onclick={kapat}><Simge ad="kapat" boyut={20} /></button>
  </div>

  <div class="govde">
    <div class="soz">
      {#if hoca.hal === "hazirlik"}
        <p>{t("Telefonu, hoca ellerini ve enstrümanını görecek şekilde karşına koy. Kulaklık takarsan hoca seni daha iyi duyar.")}</p>
        <button type="button" class="cagir" onclick={cagir}><Simge ad="hoca" boyut={20} /> {t("Hocayı çağır")}</button>
      {:else if hoca.hal === "bekliyor"}
        <p>{hoca.mola === "arka_plan" ? t("Uygulamaya döndüğünde hoca kaldığınız yerden sürer.") : t("Bir süredir sessizdin; süren işlemiyor. Konuşunca ya da Devam'a basınca hoca döner.")}</p>
        <button type="button" class="cagir" onclick={() => hoca.devamEt()}>{t("Devam")}</button>
      {:else if hoca.not}
        <p class="not">{hoca.not}</p>
      {:else if hoca.altyazi}
        <p class="altyazi">{hoca.altyazi}</p>
      {:else if hoca.hal === "canli"}
        <p class="soluk">{hoca.alt === "caliyor" ? t("Çalarken hoca seni duymaz; telefon notalarını ölçüp hocaya yollar.") : t("Konuş, sor ya da çal. Hoca seni dinliyor.")}</p>
      {/if}
      {#if hoca.uyari}<p class="uyari">{hoca.uyari}</p>{/if}
      {#if hoca.hatirlandi}<p class="hatir">{t("Hoca not aldı: {0}", hoca.hatirlandi)}</p>{/if}
    </div>
    <div class={["kamera", { gizli: !hoca.kameraAcik }]}>
      <!-- svelte-ignore a11y_media_has_caption -->
      <video bind:this={video} class={{ ayna: hoca.ayna }} muted playsinline></video>
      {#if hoca.yakinSayim}<span class="sayim">{hoca.yakinSayim}</span>{/if}
      {#if hoca.flas}<span class="flas"></span>{/if}
    </div>
  </div>

  {#if hoca.hal === "canli"}
    <div class="eylemler">
      <button type="button" class="kucuk-dugme" onclick={() => hoca.kontrolIste()}>{t("Duruşuma bak")}</button>
      {#if hoca.kameraAcik}
        <button type="button" class="kucuk-dugme" onclick={() => hoca.yakindanBak()}>{t("Yakından göster")}</button>
        <button type="button" class="kucuk-dugme" aria-label={t("Kamerayı çevir")} onclick={() => hoca.kameraCevir()}><Simge ad="kamera" boyut={18} /></button>
      {/if}
      {#if hoca.alt === "konusuyor"}<button type="button" class="kucuk-dugme" onclick={() => hoca.sesiKes()}>{t("Sözünü kes")}</button>{/if}
    </div>
  {/if}
</section>

<style>
  .sahne {
    position: sticky;
    z-index: 20;
    top: 0;
    margin: 0 calc(-1 * var(--kenar));
    padding: 10px var(--kenar) 12px;
    background: var(--sahne);
    color: var(--sahne-yazi);
    box-shadow: 0 6px 18px rgb(0 0 0 / 18%);
  }

  .ust {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
  }

  .nokta {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--sahne-ikincil);
  }

  .nokta.canli {
    background: #5fd28a;
  }

  .nokta.canli.konusuyor {
    background: var(--sahne-vurgu);
    animation: nabiz 1s ease-in-out infinite;
  }

  .nokta.canli.caliyor {
    background: #ffcf6b;
  }

  .nokta.baglaniyor {
    animation: nabiz 0.8s ease-in-out infinite;
  }

  @keyframes nabiz {
    50% {
      opacity: 0.35;
    }
  }

  .durum {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 15px;
    font-weight: 640;
  }

  .kalan {
    color: var(--sahne-ikincil);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .ikon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--sahne-yazi);
  }

  .ikon:active {
    background: var(--sahne-plaka);
  }

  .govde {
    display: flex;
    gap: 12px;
    margin-top: 6px;
  }

  .soz {
    display: grid;
    flex: 1 1 auto;
    align-content: start;
    gap: 8px;
    min-width: 0;
    font-size: 16px;
    line-height: 1.4;
  }

  .altyazi {
    font-family: var(--baslik);
    font-size: 21px;
    line-height: 1.25;
  }

  .not {
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--sahne-plaka);
    font-size: 18px;
    font-weight: 620;
  }

  .soluk {
    color: var(--sahne-ikincil);
    font-size: 14.5px;
  }

  .uyari {
    color: #ffcf6b;
    font-size: 14px;
  }

  .hatir {
    color: var(--sahne-vurgu);
    font-size: 13.5px;
  }

  .cagir {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 10px 18px;
    border-radius: 14px;
    background: var(--sahne-yazi);
    color: var(--sahne);
    font-size: 16px;
    font-weight: 680;
  }

  .kamera {
    position: relative;
    flex: none;
    width: 78px;
    height: 104px;
    overflow: hidden;
    border-radius: 12px;
    background: var(--sahne-plaka);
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

  .sayim {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgb(0 0 0 / 40%);
    font-family: var(--baslik);
    font-size: 44px;
  }

  .flas {
    position: absolute;
    inset: 0;
    background: white;
    opacity: 0.85;
  }

  .eylemler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
  }

  .kucuk-dugme {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 38px;
    padding: 6px 12px;
    border: 1px solid var(--sahne-cizgi);
    border-radius: 99px;
    color: var(--sahne-yazi);
    font-size: 14px;
    font-weight: 600;
  }
</style>
