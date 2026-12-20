<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Paylaşım kartı: kendi işinin fotoğrafı, proje adı ve şema şeridi. Kart telefonda çizilir;
  // fotoğraf sunucuya gitmez, yalnız kullanıcının seçtiği uygulamaya paylaşılır.
  import { onDestroy } from "svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, ilerlemeOku, kartPaylas, paylasim } from "../cekirdek/uygulama.svelte";
  import { adrestenFoto, dosyadanFoto, kartCiz, kartIsaretleri, type KartFoto } from "../tasarim/paylasimKarti";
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
      const b = await kartCiz({ baslik: p.baslik, renk: p.renk, bitti, tamam, toplam, isaretler: kartIsaretleri(p), foto });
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
    <button class="dugme orta" disabled={gonderiliyor || hazirlaniyor} onclick={gonder}><Simge ad="paylas" />{t("Paylaş")}</button>
    <div class="ikili">
      <button class="dugme ince" disabled={hazirlaniyor} onclick={() => kameraGirdi?.click()}>{t("Yeni fotoğraf çek")}</button>
      <button class="dugme ince" disabled={hazirlaniyor} onclick={() => galeriGirdi?.click()}>{t("Galeriden seç")}</button>
    </div>
  {:else}
    <button class="dugme orta" disabled={hazirlaniyor} onclick={() => kameraGirdi?.click()}><Simge ad="foto" />{t("Fotoğraf çek")}</button>
    <button class="dugme ince" disabled={hazirlaniyor} onclick={() => galeriGirdi?.click()}>{t("Galeriden seç")}</button>
  {/if}
  <small>{t("Fotoğraf yalnız telefonunda işlenir; sen paylaşmadıkça hiçbir yere gitmez.")}</small>
</Yaprak>

<style>
  .kart {
    display: grid;
    place-items: center;
    width: min(100%, 40dvh);
    aspect-ratio: 4 / 5;
    margin: 0 auto 17px;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: var(--foto-kose);
    background: var(--kagit);
  }

  .kart:has(p) {
    background-color: var(--kagit);
    background-image: var(--kareli-kagit);
    background-position: center;
  }

  .kart img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .kart p {
    margin: 20px;
    padding: 14px 12px;
    background: var(--kagit);
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.48;
    text-align: center;
  }

  .hata {
    margin: -3px 0 13px;
    color: var(--tehlike);
    font-size: 15px;
    line-height: 1.4;
  }

  .ikili {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0;
    margin-top: 4px;
  }

  .ikili .dugme {
    position: relative;
    min-height: 48px;
    padding: 10px 6px;
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 550;
  }

  .ikili .dugme + .dugme::before {
    content: "";
    position: absolute;
    top: 12px;
    bottom: 12px;
    left: 0;
    width: 1px;
    background: var(--cizgi);
  }

  .ikili .dugme:disabled {
    color: var(--ikincil);
  }

  small {
    display: block;
    margin-top: 6px;
    padding-top: 12px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.42;
    text-align: center;
  }

  @media (max-width: 359px) {
    .ikili .dugme {
      font-size: 14px;
    }

    .kart p {
      margin: 12px;
      padding: 12px 8px;
      font-size: 15px;
    }
  }
</style>
