<script lang="ts">
  // Süre ve ders denetimleri sabit, hoca kartı ve gerçek kamera görüntüsü dersin kaydırılan alanında.
  import Dalgalar from "../tasarim/bilesenler/Dalgalar.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";
  import { t } from "../dil/dil";
  import type { CanliHoca } from "./canli.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import BildirPaneli from "./BildirPaneli.svelte";

  let { hoca, cagir, kapat, video = $bindable(), cubukBoyu = $bindable(0) }: { hoca: CanliHoca; cagir: () => void; kapat: () => void; video?: HTMLVideoElement; cubukBoyu?: number } = $props();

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

<section class={["sahne", { kamerali: hoca.kameraAcik, bekle: hoca.hal === "bekliyor" || hoca.hal === "hazirlik" }]} aria-label={t("Canlı hoca")}>
  <div class="ust">
    {#if hoca.hal === "canli" || hoca.hal === "bekliyor"}<span class="kalan sayi"><Simge ad="saat" boyut={16} />{t("{0} dk", dakika)}</span>{/if}
    {#if hoca.hal === "canli" || hoca.hal === "bekliyor"}<button type="button" class="ikon" aria-label={t("Hocayı bildir")} onclick={() => (bildir = hoca.bildirimBilgisi())}><Simge ad="bayrak" boyut={19} /></button>{/if}
    <button type="button" class="ikon bitir" aria-label={t("Canlı hocayı bitir")} onclick={kapat}><Simge ad="kapat" boyut={20} /></button>
  </div>

  <div class="govde">
    <div class="soz canli-kart">
      <Dalgalar />
      <div class="hoca">
        <Isaret boyut={44} />
        <div class="dolgu">
          {#if hoca.hal !== "hazirlik" && hoca.hal !== "bekliyor"}<span class="kim">{t("Yapay zekâ hocan")}</span>{/if}
          <span class={["durum-hap", hoca.cagriliyor && hoca.hal === "hazirlik" ? "baglaniyor" : hoca.hal, hoca.alt]}>
            <span class="nokta" aria-hidden="true"></span>
            <span class="durum" aria-live="polite">{durum}</span>
          </span>
        </div>
      </div>
      {#if hoca.hal === "hazirlik" && hoca.cagriliyor}
        <p class="izin">{t("Telefon sorunca mikrofona izin ver: hoca seni ancak öyle duyar.")}</p>
      {:else if hoca.hal === "hazirlik"}
        <p>{t("Telefonu, hoca ellerini ve enstrümanını görecek şekilde karşına koy. Kulaklık takarsan hoca seni daha iyi duyar.")}</p>
        <button type="button" class="dugme pirinc orta cagir" onclick={cagir}><Simge ad="hoca" boyut={20} /> {t("Hocayı çağır")}</button>
      {:else if hoca.hal === "bekliyor"}
        <p>{hoca.mola === "arka_plan" ? t("Uygulamaya döndüğünde hoca kaldığın yerden sürdürür.") : hoca.mola === "elle" ? t("Süren işlemiyor. Hazır olunca Devam'a bas.") : t("Bir süredir sessizdin; süren işlemiyor. Konuşunca ya da Devam'a basınca hoca döner.")}</p>
        <button type="button" class="dugme pirinc orta cagir" onclick={() => hoca.devamEt()}><Simge ad="cal" boyut={18} /> {t("Devam")}</button>
      {:else}
        {#if hoca.not}
          <p class="not">{hoca.not}</p>
        {:else if hoca.altyazi}
          <p class={["altyazi", { uzun: hoca.altyazi.length > 72 }]}>{hoca.altyazi}</p>
        {:else if hoca.hal === "canli" && hoca.alt !== "dusunuyor" && hoca.alt !== "konusuyor"}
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
    <div class="eylemler" bind:offsetHeight={cubukBoyu}>
      <button type="button" class="ikon" aria-label={hoca.mikrofonAcik ? t("Mikrofonu kapat") : t("Mikrofonu aç")} aria-pressed={!hoca.mikrofonAcik} onclick={() => hoca.mikrofonDegistir()}><Simge ad={hoca.mikrofonAcik ? "mik" : "mik-kapali"} boyut={20} /><span>{hoca.mikrofonAcik ? t("Mikrofonu kapat") : t("Mikrofonu aç")}</span></button>
      <button type="button" class="ikon" aria-label={t("Duraklat")} onclick={() => hoca.duraklat()}><Simge ad="duraklat" boyut={20} kalinlik={2.6} />{t("Duraklat")}</button>
      {#if !hoca.kameraAcik}<button type="button" class="kucuk-dugme kamera-ac" disabled={hoca.kameraAciliyor} onclick={() => hoca.kamerayiAc(video ?? null)}><Simge ad="kamera" boyut={18} />{t("Kamerayı aç")}</button>{/if}
      {#if hoca.alt === "konusuyor"}
        <button type="button" class="kucuk-dugme kes" onclick={() => hoca.sesiKes()}>{t("Sözünü kes")}</button>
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
  .sahne { margin-block: 10px; }
  .ust {
    position: fixed;
    top: var(--ust);
    right: calc(var(--sag) + 6px);
    height: 58px;
    z-index: 12;
    display: flex;
    align-items: center;
    color: var(--vurgu-yazi);
  }
  .kalan, .ikon, .cevir, .eylemler button, .hoca, .durum-hap, .hatir {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .kalan { max-width: 76px; overflow-wrap: anywhere; color: var(--murekkep); font-size: 13px; font-weight: 600; }
  .ikon, .cevir, .eylemler button { justify-content: center; }
  .bitir { background: var(--tehlike-zemin); color: var(--tehlike); border-radius: 50%; }
  .govde { display: flex; flex-direction: column; gap: 10px; }
  .soz { padding: 11px 14px; overflow-wrap: anywhere; }
  .hoca { gap: 10px; }
  .kim { font-size: 16px; font-weight: 600; }
  .durum-hap { color: var(--sari); font-size: 13px; font-weight: 550; }
  .nokta { width: 6px; height: 6px; border-radius: 50%; background: #ffce76; }
  .dusunuyor .nokta, .konusuyor .nokta, .baglaniyor .nokta { animation: nabiz 1.4s ease-in-out infinite; }
  @keyframes nabiz { 50% { box-shadow: 0 0 0 4px #ffce7644; } }
  p { margin-top: 8px; font-size: 16px; line-height: 1.4; }
  .soluk, .hatir, .uzun { color: #ffebc4; font-size: 14px; }
  .uyari { border-top: 1px solid #f9d28b66; padding-top: 6px; color: #ffdf99; }
  .cagir { margin-top: 10px; }
  .kamera {
    order: -1;
    position: relative;
    height: clamp(194px, 32vh, 360px);
    overflow: hidden;
    border: 1px solid #d7b379;
    border-radius: 16px;
    background: var(--kamera-zemin);
  }
  .bekle .kamera { order: 1; }
  .kamera.gizli { display: none; }
  video { width: 100%; height: 100%; object-fit: cover; }
  video.ayna { transform: scaleX(-1); }
  .cerceve, .sayim, .flas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .cerceve { fill: none; stroke: #fff2da; stroke-width: 2; }
  .cerceve path { vector-effect: non-scaling-stroke; }
  .sayim { display: grid; place-items: center; background: #181720cc; color: white; font: 500 44px var(--baslik); }
  .flas { background: #ffffffdd; }
  .cevir {
    position: absolute;
    right: 12%;
    bottom: 10%;
    color: white;
    border: 1px solid #fff9;
    border-radius: 50%;
    background: var(--kamera-zemin);
  }
  .eylemler {
    position: fixed;
    z-index: 15;
    bottom: 0;
    left: var(--sol);
    right: var(--sag);
    max-width: 640px;
    margin-inline: auto;
    display: flex;
    border-top: 1px solid var(--cizgi);
    padding: 5px 4px calc(8px + var(--alt));
    background: var(--serit);
  }
  .eylemler button {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: break-word;
    -webkit-hyphens: auto;
    hyphens: auto;
    flex-direction: column;
    gap: 4px;
    min-height: 56px;
    font-size: 12px;
    font-weight: 550;
    line-height: 1.2;
    text-align: center;
    color: var(--ikincil);
    padding: 2px 4px;
  }
  .eylemler button + button::before {
    position: absolute;
    left: 0;
    height: 28px;
    border-left: 1px solid var(--cizgi);
    content: "";
  }
  .eylemler button[aria-pressed="true"], .eylemler .kes, .eylemler .kamera-ac { color: var(--vurgu-yazi); background: var(--keten); border-radius: 13px; }
  @media (max-height: 770px) {
    .soz { padding: 8px 10px; }
    p { font-size: 15px; margin-top: 5px; line-height: 1.32; }
    .eylemler { padding-block: 3px calc(5px + var(--alt)); }
  }
</style>
