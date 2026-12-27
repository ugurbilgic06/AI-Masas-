<script lang="ts">
  import { t } from "../dil/dil";
  // Paylaşım kartı: kendi tabağının fotoğrafı, tarif adı ve adım şeridi. Kart telefonda çizilir;
  // fotoğraf sunucuya gitmez, yalnız kullanıcının seçtiği uygulamaya paylaşılır.
  import { onDestroy } from "svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, ilerlemeOku, kartPaylas, paylasim } from "../cekirdek/uygulama.svelte";
  import { adrestenFoto, dosyadanFoto, kartCiz, type KartFoto } from "../tasarim/paylasimKarti";
  import type { Tarif } from "../icerik/tipler";

  const p = paylasim.tarif as Tarif;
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
      const b = await kartCiz({ baslik: p.baslik, renk: p.renk, bitti, tamam, toplam, foto });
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

<Yaprak baslik={bitti ? t("Tabağını paylaş") : t("İlerlemeni paylaş")} kapat={geri}>
  <div class="kart">
    {#if onizleme}
      <img src={onizleme} alt={t("Paylaşım kartı: {0}", p.baslik)} />
    {:else}
      <p>
        {hazirlaniyor
          ? t("Kart hazırlanıyor…")
          : t("Kartta kendi tabağının fotoğrafı olur. Tabağını masaya koy, ışığı önden al ve bir fotoğraf çek.")}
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
    width: min(100%, calc(var(--ekran) * 0.4));
    aspect-ratio: 4 / 5;
    margin: 0 auto 14px;
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: 8px;
    background: var(--kagit);
  }
  .kart img {
    display: block;
    width: 100%;
    height: 100%;
  }
  .kart p {
    padding: 0 28px;
    font-size: 15.5px;
    line-height: 1.45;
    text-align: center;
    color: var(--ikincil);
  }
  .hata {
    margin: -4px 0 10px;
    font-size: 14px;
    color: var(--tehlike);
  }
  .ikili {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  small {
    display: block;
    margin-top: 8px;
    font-size: 12.5px;
    line-height: 1.4;
    text-align: center;
    color: var(--ikincil);
  }
</style>
