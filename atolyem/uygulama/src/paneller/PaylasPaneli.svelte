<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Paylaşım kartı: kendi işinin fotoğrafı, proje adı ve şema şeridi. Kart telefonda çizilir;
  // fotoğraf sunucuya gitmez, yalnız kullanıcının seçtiği uygulamaya paylaşılır.
  import { onDestroy } from "svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, ilerlemeOku, kartPaylas, paylasim } from "../cekirdek/uygulama.svelte";
  import { adrestenFoto, dosyadanFoto, kartCiz, kartSeridi, type KartFoto } from "../tasarim/paylasimKarti";
  import type { Proje } from "../icerik/tipler";

  const p = paylasim.proje as Proje;
  const il = ilerlemeOku(p.id);
  const toplam = p.adimlar.length;
  const tamam = Math.min(il.tamam.length, toplam);
  const bitti = toplam > 0 && tamam >= toplam;

  let foto: KartFoto | null = null;
  let gorsel = $state<Blob | null>(null);
  let onizleme = $state<string | null>(null);
  let hazirlaniyor = $state(false);
  let gonderiliyor = $state(false);
  let hata = $state("");
  let kameraGirdi = $state<HTMLInputElement>();
  let galeriGirdi = $state<HTMLInputElement>();

  async function ciz() {
    if (!foto) return;
    hazirlaniyor = true;
    hata = "";
    try {
      const b = await kartCiz({ baslik: p.baslik, bitti, tamam, toplam, serit: kartSeridi(p), foto });
      gorsel = b;
      if (onizleme) URL.revokeObjectURL(onizleme);
      onizleme = URL.createObjectURL(b);
    } catch {
      hata = t("Kart hazırlanamadı. Başka bir fotoğraf dener misin?");
    }
    hazirlaniyor = false;
  }

  async function sec(e: Event) {
    const girdi = e.currentTarget as HTMLInputElement;
    const f = girdi.files?.[0];
    girdi.value = "";
    if (!f) return;
    hazirlaniyor = true;
    try {
      foto = await dosyadanFoto(f);
    } catch {
      hazirlaniyor = false;
      hata = t("Bu fotoğraf açılamadı. Başka bir fotoğraf seçer misin?");
      return;
    }
    await ciz();
  }

  async function gonder() {
    if (!gorsel || gonderiliyor) return;
    gonderiliyor = true;
    await kartPaylas(gorsel, p, bitti);
    gonderiliyor = false;
  }

  // Dersin son karesi varsa kart hemen onunla hazırlanır.
  if (paylasim.kare)
    adrestenFoto(paylasim.kare)
      .then((f) => {
        foto = f;
        return ciz();
      })
      .catch(() => {});

  onDestroy(() => {
    if (onizleme) URL.revokeObjectURL(onizleme);
  });
</script>

<Yaprak baslik={bitti ? t("İşini paylaş") : t("İlerlemeni paylaş")} kapat={geri}>
  <div class="kart">
    {#if onizleme}
      <img src={onizleme} alt={t("Paylaşım kartı: {proje}", { proje: p.baslik })} />
    {:else}
      <p>
        <Simge ad="foto" boyut={44} />
        {hazirlaniyor
          ? t("Kart hazırlanıyor…")
          : t("Kartta kendi işinin fotoğrafı olur. İşini masaya koy, ışığı önden al ve bir fotoğraf çek.")}
      </p>
    {/if}
  </div>
  {#if hata}<p class="hata" role="alert">{hata}</p>{/if}

  <input bind:this={kameraGirdi} type="file" accept="image/*" capture="environment" hidden onchange={sec} />
  <input bind:this={galeriGirdi} type="file" accept="image/*" hidden onchange={sec} />

  {#if onizleme}
    <button class="dugme" disabled={gonderiliyor || hazirlaniyor} onclick={gonder}><Simge ad="paylas" />{t("Paylaş")}</button>
    <div class="ikili">
      <button class="dugme ince" disabled={hazirlaniyor} onclick={() => kameraGirdi?.click()}>{t("Yeni fotoğraf çek")}</button>
      <button class="dugme ince" disabled={hazirlaniyor} onclick={() => galeriGirdi?.click()}>{t("Galeriden seç")}</button>
    </div>
  {:else}
    <button class="dugme" disabled={hazirlaniyor} onclick={() => kameraGirdi?.click()}><Simge ad="foto" />{t("Fotoğraf çek")}</button>
    <button class="dugme ince" disabled={hazirlaniyor} onclick={() => galeriGirdi?.click()}>{t("Galeriden seç")}</button>
  {/if}
  <small>{t("Fotoğraf yalnız telefonunda işlenir; sen paylaşmadıkça hiçbir yere gitmez.")}</small>
</Yaprak>

<style>
  .kart {
    display: grid;
    place-items: center;
    width: min(100%, 42dvh, 400px);
    aspect-ratio: 4 / 5;
    margin: 0 auto 18px;
    border-radius: 24px;
    background: var(--kagit);
    box-shadow: var(--golge);
  }
  .kart:has(p) {
    background: radial-gradient(ellipse at 50% 24%, var(--vurgu-zemin), var(--alan) 75%);
  }
  .kart img { width: 100%; border-radius: inherit; }
  .kart p {
    padding: 20px;
    color: var(--murekkep);
    font-size: 16px;
    line-height: 1.48;
    text-align: center;
    text-wrap: balance;
  }
  .kart p :global(svg) { margin: 0 auto 14px; color: var(--vurgu-yazi); }
  .hata { margin-bottom: 12px; color: var(--tehlike); font-size: 15px; }
  .ikili {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    margin-top: 8px;
  }
  .ikili .dugme {
    padding-inline: 6px;
    color: var(--murekkep);
    background: var(--alan);
    font-size: 14px;
  }
  .ikili .dugme:disabled { color: var(--ikincil); }
  small {
    display: block;
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.42;
    text-align: center;
  }
</style>
