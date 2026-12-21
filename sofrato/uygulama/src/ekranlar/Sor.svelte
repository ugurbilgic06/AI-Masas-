<script lang="ts">
  // Şefe sor: pişirmeden önce şefle sesli sohbet (kamera açılmaz). Şef önerdiği tarifleri ekrana getirir; birine
  // dokununca ya da şef seçince tarif açılır. Şef katalogda olmayan bir yemeği yazdırırsa yazılırken burada beklenir.
  // Sohbet başka bir nedenle biterse neden, son öneriler ve yeniden sorma yolu kalır.
  import { onDestroy } from "svelte";
  import { fade } from "svelte/transition";
  import { t } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import TarifSatiri from "../tasarim/bilesenler/TarifSatiri.svelte";
  import { oneriyiAc, sohbet, sohbetiKapat, sorBaslat } from "../cekirdek/sohbet.svelte";
  import { aboneMi, geri, git, hareketAcik, kayit, satisMumkun, tarifBul } from "../cekirdek/uygulama.svelte";
  import { sefBul } from "../icerik/sefler";
  import type { Tarif } from "../icerik/tipler";

  const s = $derived(sohbet.etkin);
  const sef = $derived(s?.sef ?? sefBul(kayit.ayar.sef));
  const oneriler = $derived((s ? s.oneriler : sohbet.oneriler).map((id) => tarifBul(id)).filter((p): p is Tarif => !!p));
  const konusuyor = $derived(s?.hal === "canli" && s.alt === "konusuyor");
  const gecis = $derived(hareketAcik() ? 180 : 0);

  const durumYazisi = $derived.by(() => {
    if (!s) return "";
    if (s.hal === "baglaniyor") return t("{0} geliyor…", sef.ad);
    if (s.kapanis?.tur === "ac") return t("{0} açılıyor", tarifBul(s.kapanis.id)?.baslik ?? t("Tarif"));
    if (s.kapanis?.tur === "yeni") return t("{0} tarifini yazmaya hazırlanıyor", s.kapanis.baslik);
    if (s.alt === "konusuyor") return t("Konuşuyor");
    if (s.alt === "dusunuyor") return t("Düşünüyor");
    return s.mikrofonAcik ? t("Seni dinliyor") : t("Mikrofonun kapalı");
  });

  /** Sohbet ekranda bittiyse kullanıcıya söylenecek cümle. */
  const sonMetni = $derived.by(() => {
    const son = sohbet.son;
    if (!son) return "";
    switch (son.kod) {
      case "sor_sure":
        return t("Şefe sor konuşması birkaç dakikayla sınırlı. Önerilen tariflerden birini seçebilir ya da yeniden sorabilirsin.");
      case "sessiz":
        return t("Bir süredir ses gelmedi, sohbeti kapattım. İstediğinde yeniden sorabilirsin.");
      case "arka_plan":
        return t("Uygulamadan çıkınca sohbet kapandı. İstediğinde yeniden sorabilirsin.");
      default:
        return son.neden ?? t("Sohbet bitti. İstediğinde yeniden sorabilirsin.");
    }
  });
  const kota = $derived(sohbet.son?.kod === "kota");
  const sureEkle = $derived(kota && !aboneMi() && satisMumkun());

  function mikrofon() {
    if (!s) return;
    if (konusuyor) s.sesiKes();
    else s.mikrofonDegistir();
  }

  function bitir() {
    sohbetiKapat();
    git("mutfak", null);
  }

  // Ekrandan çıkılırsa (geri tuşu dahil) sohbet de biter: mikrofon açık kalmasın, süre boşa gitmesin.
  onDestroy(sohbetiKapat);
</script>

<div class="ekran sor">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Şefe sor")}</span>
    <span class="bosluk" aria-hidden="true"></span>
  </header>

  <section class="sahne" aria-label={t("Şefle sohbet")}>
    <span class={["yuz", { konusuyor, bekliyor: s?.hal === "baglaniyor" }]}>
      <SefYuzu {sef} boyut={136} konusuyor={konusuyor || !!sohbet.yaziyor} hareketli />
    </span>

    {#if s}
      <p class="durum" role="status">{durumYazisi}</p>
      {#if s.altyazi && s.hal === "canli"}
        <p class="altyazi" aria-live="polite" transition:fade={{ duration: gecis }}>
          <span class="altyazi-etiket">{sef.ad}</span>
          <span>{s.altyazi}</span>
        </p>
      {:else if s.hal === "canli" && !oneriler.length}
        <p class="ipucu">{t("Ne canın çektiğini söyle. Örneğin: hafif bir akşam yemeği, elimde tavuk ve pirinç var ya da tatlı bir şey.")}</p>
      {/if}
    {:else if sohbet.yaziyor}
      <h1 class="h2 orta-baslik">{t("{0} tarifini yazıyorum", sohbet.yaziyor)}</h1>
      <p class="durum" role="status">{t("Malzemeler ve adımlar birkaç saniyede hazır.")}</p>
      <span class="yaziyor" aria-hidden="true"><i></i><i></i><i></i></span>
    {:else if sohbet.son}
      <h1 class="h2 orta-baslik">{kota ? t("Canlı şef süren bitti") : t("Sohbet bitti")}</h1>
      <p class="durum">{sonMetni}</p>
    {/if}
  </section>

  {#if oneriler.length && !sohbet.yaziyor}
    <section class="oneriler" aria-labelledby="sor-oneriler">
      <h2 id="sor-oneriler" class="etiket">{t("Şefin önerileri")}</h2>
      <div class="liste">
        {#each oneriler as p (p.id)}
          <TarifSatiri tarif={p} ac={() => oneriyiAc(p.id)} boyut={64} />
        {/each}
      </div>
    </section>
  {/if}

  <div class="kumanda">
    {#if s}
      <button
        class={["mik", { kapali: !s.mikrofonAcik && !konusuyor }]}
        aria-pressed={konusuyor ? undefined : s.mikrofonAcik}
        disabled={s.hal !== "canli" || !!s.kapanis}
        onclick={mikrofon}
      >
        <Simge ad={konusuyor ? "dur" : s.mikrofonAcik ? "mik" : "mik-kapali"} boyut={24} kalinlik={1.9} />
        <span>{konusuyor ? t("Sözünü kes") : s.mikrofonAcik ? t("Mikrofon açık") : t("Mikrofon kapalı")}</span>
      </button>
      <button class="dugme ikincil bitir" onclick={bitir}>
        <Simge ad="kapat" boyut={20} kalinlik={2} />
        <span>{t("Bitir")}</span>
      </button>
    {:else if !sohbet.yaziyor}
      {#if sureEkle}
        <button class="dugme" onclick={() => git("abonelik", null)}>{t("Süre ekle")}</button>
      {:else if !kota}
        <button class="dugme" onclick={sorBaslat}>
          <Simge ad="mik" boyut={22} kalinlik={2} />
          <span>{t("Yeniden sor")}</span>
        </button>
      {/if}
      <button class="dugme ikincil" onclick={() => git("mutfak", null)}>{t("Mutfağa dön")}</button>
    {/if}
  </div>
</div>

<style>
  .sor {
    display: flex;
    flex-direction: column;
    padding-block-end: calc(var(--alt) + 16px);
  }

  .bosluk {
    inline-size: 44px;
  }

  .sahne {
    display: grid;
    justify-items: center;
    gap: 14px;
    padding-block: 12px 8px;
    padding-inline: var(--kenar);
    text-align: center;
  }

  .yuz {
    display: inline-grid;
    place-items: center;
    padding: 10px;
    border-radius: 50%;
    background: var(--porselen);
    transition: transform 240ms var(--egri);
  }

  .yuz.konusuyor {
    transform: scale(1.03);
  }

  .yuz.bekliyor {
    opacity: 0.72;
  }

  .durum {
    margin: 0;
    color: var(--ikincil);
    font-size: 15.5px;
    font-weight: 620;
    line-height: 1.4;
    max-inline-size: 30em;
  }

  .orta-baslik {
    margin: 0;
    max-inline-size: 16em;
  }

  .altyazi {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 12px 16px;
    max-inline-size: 34em;
    border-radius: 16px;
    background: var(--altyazi);
    color: var(--kamera-yazi);
    font-size: 16.5px;
    line-height: 1.45;
    text-align: start;
  }

  .altyazi-etiket {
    color: var(--altyazi-etiket);
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  .ipucu {
    margin: 0;
    max-inline-size: 30em;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .yaziyor {
    display: inline-flex;
    gap: 7px;
  }

  .yaziyor i {
    inline-size: 9px;
    block-size: 9px;
    border-radius: 50%;
    background: var(--vurgu);
    animation: nokta 1.2s var(--egri) infinite;
  }

  .yaziyor i:nth-child(2) {
    animation-delay: 0.15s;
  }

  .yaziyor i:nth-child(3) {
    animation-delay: 0.3s;
  }

  @keyframes nokta {
    0%,
    80%,
    100% {
      opacity: 0.25;
    }
    40% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .yaziyor i {
      animation: none;
      opacity: 0.7;
    }
    .yuz {
      transition: none;
    }
  }

  .oneriler {
    display: grid;
    gap: 10px;
    padding-block: 14px 6px;
    padding-inline: var(--kenar);
  }

  .oneriler h2 {
    margin: 0;
  }

  .liste {
    display: grid;
    gap: 10px;
  }

  .kumanda {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-block-start: auto;
    padding-block: 18px 0;
    padding-inline: var(--kenar);
  }

  .kumanda > :only-child {
    grid-column: 1 / -1;
  }

  .kumanda:not(:has(.mik)) {
    grid-template-columns: 1fr;
  }

  .mik {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 58px;
    padding: 12px 14px;
    border: 1px solid var(--vurgu);
    border-radius: 14px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 16px;
    font-weight: 700;
  }

  .mik.kapali {
    border-color: var(--kontrol-cizgi);
    background: var(--beyaz);
    color: var(--ikincil);
  }

  .mik:disabled {
    opacity: 0.48;
  }

  .bitir {
    min-height: 58px;
  }
</style>
