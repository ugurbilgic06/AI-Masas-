<script lang="ts">
  import { MARKA, t, tn, YEREL } from "../cekirdek/dil";
  // Masa: açılışta senin işin ve kaldığın adım; altında vitrin (kategoriler ve raflar sunucudan gelir,
  // çevrimdışıyken son vitrin ya da paketteki tanım), en sonda kendi işin.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import {
    aboneMi,
    davet,
    dersBaslat,
    desenAcik,
    desenler,
    durum,
    git,
    icerik,
    ilerlemeOku,
    katalogAc,
    kayit,
    panelAc,
    projeBasladi,
    projeBitti,
    projeBul,
    projeMeta,
    satisMumkun,
    ui,
  } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { sonDers } from "../cekirdek/yardimci";
  import { kategoriSay, rafProjeleri, type Raf } from "../icerik/vitrin";
  import { SERBEST, type Proje } from "../icerik/tipler";

  const iki = (n: number) => String(n).padStart(2, "0");

  const projeler = $derived(icerik.projeler.filter((p) => p.id !== SERBEST));
  const serbest = $derived(projeBul(SERBEST));
  const devam = $derived.by(() => {
    const p = projeBul(kayit.son_proje);
    return p && p.id !== SERBEST && !projeBitti(p) && projeBasladi(p) ? p : null;
  });
  const oneri = $derived(devam ? null : (projeler.find((p) => !projeBasladi(p)) ?? projeler.find((p) => !projeBitti(p)) ?? null));
  const one = $derived(devam ?? oneri);
  const ilkKez = $derived(!Object.values(kayit.ilerleme).some((il) => il.son));
  const il = $derived(one ? ilerlemeOku(one.id) : null);
  const kare = $derived(devam ? kareAl(devam.id) : null);

  /** Masadaki projeden başka yarım kalanlar, en son çalışılan başta. */
  const yarimlar = $derived(
    projeler
      .filter((p) => p.id !== one?.id && !projeBitti(p) && projeBasladi(p))
      .sort((a, b) => (ilerlemeOku(b.id).son ?? 0) - (ilerlemeOku(a.id).son ?? 0)),
  );
  const biten = $derived(projeler.filter(projeBitti).length);
  const raflar = $derived(icerik.vitrin?.raflar ?? []);
  const kategoriler = $derived(icerik.vitrin ? kategoriSay(icerik.vitrin, projeler) : []);
  /** Rafın kartları; masada duran proje rafta yinelenmez. */
  const kartlar = (r: Raf) => rafProjeleri(r, projeBul).filter((p) => p.id !== one?.id);

  const sure = $derived.by(() => {
    if (durum.kalan_sn == null) return null;
    const dk = Math.floor(durum.kalan_sn / 60);
    const sayi = dk < 1 ? t("<1 dk") : t("{n} dk", { n: dk });
    if (aboneMi()) return { sayi, ek: t("bu ay") };
    if (durum.kalan_sn < 15) return { sayi: "", ek: t("Deneme bitti") };
    // Ücretsiz süre bittiyse kalan süre satın alınan ek dakikadır.
    if ((durum.paket_sn ?? 0) > 0 && (durum.taban_kalan_sn ?? 0) < 15) return { sayi, ek: t("ek") };
    return { sayi, ek: t("deneme") };
  });

  function sureDokun() {
    if (!aboneMi() && satisMumkun()) git("abonelik");
    else panelAc("hesap");
  }
</script>

{#snippet satir(p: Proje, kare: string | null = null)}
  <button class="satir proje" onclick={() => git("proje", p)}>
    <span class="kucuk-foto"><ProjeGorsel proje={p} {kare} /></span>
    <span class="yazi">
      <b>{p.baslik}</b>
      <span class={["mono", { "bitti-yazi": projeBitti(p) }]}>
        {#if projeBitti(p)}<Simge ad="tamam" boyut={12} kalinlik={2.6} />{/if}{projeMeta(p)}
      </span>
    </span>
    <Simge ad="sag" boyut={18} />
  </button>
{/snippet}

{#snippet serit(baslik: string, sag: string | null, liste: Proje[], tumu: (() => void) | null, alt: string | null = null)}
  <section class="raf">
    <div class="bolum-bas">
      <h2 class="h3">{baslik}</h2>
      {#if tumu}
        <button class="tumu" onclick={tumu}>{t("Tümü")}<span class="mono">{sag}</span><Simge ad="sag" boyut={15} kalinlik={2} /></button>
      {:else if sag}
        <span>{sag}</span>
      {/if}
    </div>
    {#if alt}<p class="raf-alt">{alt}</p>{/if}
    <div class="serit">
      {#each liste as p (p.id)}<ProjeKart proje={p} />{/each}
    </div>
  </section>
{/snippet}

<div class="ekran masa">
  <header class="ust-cubuk">
    <span class="marka">{MARKA}</span>
    <div class="sag">
      {#if sure}
        <button class="sure" onclick={sureDokun}>
          <Simge ad="saat" boyut={18} />
          <span>{#if sure.sayi}<b>{sure.sayi}</b>{" "}{/if}{sure.ek}</span>
        </button>
      {/if}
      <button class="ikon-dugme" onclick={() => panelAc("hesap")} aria-label={t("Hesap ve ayarlar")}><Simge ad="ayar" /></button>
    </div>
  </header>

  {#if ui.yuklendi && !durum.servis}
    <p class="duyuru">{t("Canlı hoca şu an kapalı. Biraz sonra tekrar dene.")}</p>
  {/if}

  {#each raflar as r (r.id)}
    {#if r.tur === "devam"}
      {#if one && il}
        <section class="is">
          <ProjeGorsel proje={one} {kare} konum="50% 58%" />
          <span class="etk mono">
            {#if devam}{t("SON DERS")} · {il.son ? sonDers(il.son).toLocaleUpperCase(YEREL) : t("YARIM KALDI")}{:else if ilkKez}{t("İLK DERS İÇİN")}{:else}{t("SIRADAKİ PROJE")}{/if}
          </span>
        </section>
        <section class="govde">
          <h1 class="h1">{one.baslik}</h1>
          {#if devam}
            <div class="adim">
              <span class="mono">{iki(il.adim + 1)}/{iki(one.adimlar.length)}</span>
              <span>{one.adimlar[il.adim]?.baslik}</span>
            </div>
            <Ilerleme toplam={one.adimlar.length} tamam={il.tamam} simdi={il.adim} />
            <button class="dugme" onclick={() => dersBaslat(one)}>{t("Derse devam et")}<Simge ad="ileri" boyut={24} /></button>
            <button class="dugme ince" onclick={() => git("proje", one)}>{t("Tarife bak")}</button>
          {:else}
            {#if one.alt}<p class="alt">{one.alt}</p>{/if}
            <span class="meta mono">{projeMeta(one)}</span>
            <button class="dugme" onclick={() => git("proje", one)}>{t("Başla")}<Simge ad="ileri" boyut={24} /></button>
            {#if ilkKez && davet.acik && davet.girebilir}
              <button class="dugme ince" onclick={() => panelAc("davet")}>{t("Davet kodun var mı?")}</button>
            {/if}
          {/if}
        </section>
      {/if}
      {#if yarimlar.length}
        <section class="bolum">
          <div class="bolum-bas">
            <h2 class="h3">{t("Yarım kalanlar")}</h2>
            <span>{yarimlar.length}</span>
          </div>
          {#each yarimlar as p (p.id)}{@render satir(p)}{/each}
        </section>
      {/if}
    {:else if r.tur === "kategoriler" && kategoriler.length}
      <section class="kategoriler">
        <h2 class="etiket">{r.baslik ?? t("Kategoriler")}</h2>
        <div class="cipler">
          {#each kategoriler as k (k.id)}
            <button class="cip" onclick={() => katalogAc({ tur: "kategori", id: k.id })}>{k.ad}<span class="mono">{k.sayi}</span></button>
          {/each}
        </div>
      </section>
    {:else if r.tur === "tek"}
      {const p = $derived(rafProjeleri(r, projeBul)[0])}
      {#if p}
        <section class="raf">
          <div class="bolum-bas"><h2 class="h3">{r.baslik ?? t("Haftanın projesi")}</h2></div>
          <div class="tek"><ProjeKart proje={p} genis alt={r.alt ?? p.alt} /></div>
        </section>
      {/if}
    {:else if r.tur === "liste" && r.id === "tum"}
      <section class="raf tum-raf">
        <button class="dugme ikincil tum" onclick={() => katalogAc({ tur: "tum" })}>
          <span>{r.baslik ?? t("Bütün projeler")}<small class="mono">{biten ? t("{biten}/{n} bitti", { biten, n: projeler.length }) : tn(projeler.length, "{n} proje")}</small></span>
          <Simge ad="ileri" boyut={22} />
        </button>
      </section>
    {:else if r.tur === "liste"}
      {const liste = $derived(kartlar(r))}
      {#if liste.length}
        {@render serit(r.baslik ?? t("Projeler"), String(liste.length), liste, liste.length >= 4 ? () => katalogAc({ tur: "raf", id: r.id }) : null, r.alt)}
      {/if}
    {:else if r.tur === "kendi" && (serbest || desenAcik() || desenler().length)}
      <section class="bolum son">
        <div class="bolum-bas"><h2 class="h3">{t("Kendi işin")}</h2></div>
        {#each desenler() as p (p.id)}{@render satir(p, kareAl(p.id))}{/each}
        {#if desenAcik()}
          <button class="satir proje" onclick={() => git("desen", null)}>
            <span class="kucuk-foto simge-kutu"><Simge ad="foto" boyut={26} /></span>
            <span class="yazi">
              <b>{t("Desenini getir")}</b>
              <span class="sade">{t("Desenin fotoğrafını çek, hoca o desenle ders versin.")}</span>
            </span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
        {#if serbest}
          <button class="satir proje" onclick={() => dersBaslat(serbest)}>
            <span class="kucuk-foto"><ProjeGorsel proje={serbest} konum="50% 40%" /></span>
            <span class="yazi">
              <b>{t("Serbest ders")}</b>
              <span class="sade">{serbest.alt}</span>
            </span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
      </section>
    {/if}
  {/each}
</div>

<style>
  .masa {
    padding-bottom: calc(24px + var(--alt));
  }

  .marka {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    flex: none;
    color: var(--murekkep);
    font-size: 26px;
    font-weight: 830;
    font-stretch: 71%;
    line-height: 1;
    letter-spacing: -0.025em;
  }

  .marka::after {
    content: "";
    width: 24px;
    border-top: 3px dashed var(--vurgu);
  }

  .sag {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    margin-right: -10px;
  }

  .sure {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 44px;
    min-height: 44px;
    padding: 4px 8px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 480;
    line-height: 1.25;
    text-align: right;
  }

  .sure b {
    color: var(--murekkep);
    font-family: var(--mono);
    font-size: 13px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    word-spacing: -0.22em;
  }

  .sure:active {
    background: var(--dokunus);
  }

  .duyuru {
    margin: 4px var(--kenar) 12px;
    padding: 11px 12px;
    border-left: 3px solid var(--uyari);
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14.5px;
    line-height: 1.4;
  }

  .is {
    position: relative;
    height: clamp(178px, 28dvh, 254px);
    flex: none;
    margin: 3px var(--kenar) 0;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .etk {
    position: absolute;
    bottom: 0;
    left: 0;
    max-width: 100%;
    padding: 7px 11px 6px 10px;
    border-left: 3px solid var(--vurgu);
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: 0.02em;
    overflow-wrap: anywhere;
  }

  .govde {
    display: flex;
    flex-direction: column;
    padding: 15px var(--kenar) 0;
  }

  .govde .h1 {
    font-size: clamp(39px, 11.9vw, 51px);
    font-stretch: 72%;
    letter-spacing: -0.027em;
  }

  .adim {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin: 12px 0 10px;
    font-size: 17px;
    font-weight: 560;
    line-height: 1.32;
  }

  .adim > span:last-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .adim .mono {
    flex: none;
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.035em;
  }

  .alt {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.4;
  }

  .meta {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.45;
    letter-spacing: 0.015em;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .govde .dugme:not(.ince) {
    margin-top: 16px;
  }

  .govde .ince {
    margin-top: 1px;
    color: var(--murekkep);
    font-size: 15.5px;
  }

  .bolum {
    padding: 22px var(--kenar) 0;
  }

  .bolum.son {
    padding-top: 34px;
    padding-bottom: 4px;
  }

  /* Vitrin rafları: başlık kenar boşluğunda, kartlar kenardan kenara kayar. */
  .raf {
    padding-top: 32px;
  }

  .raf > .bolum-bas,
  .raf-alt {
    margin: 0 var(--kenar);
  }

  .raf-alt {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.38;
  }

  .tumu {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    align-self: center;
    margin: -12px -5px -12px 0;
    padding: 0 2px 0 12px;
    color: var(--murekkep);
    font-size: 14.5px;
    font-weight: 600;
  }

  .tumu:active {
    background: var(--dokunus);
  }

  .serit {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: clamp(136px, 38.5vw, 176px);
    gap: 14px;
    padding: 14px var(--kenar) 2px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 var(--kenar);
    scrollbar-width: none;
  }

  .serit::-webkit-scrollbar {
    display: none;
  }

  .kategoriler {
    padding-top: 26px;
  }

  .kategoriler .etiket {
    margin: 0 var(--kenar);
    font-weight: 600;
  }

  .kategoriler .cipler {
    margin-top: 10px;
  }

  .tek {
    margin: 14px var(--kenar) 0;
  }

  .tum-raf {
    padding: 34px var(--kenar) 0;
  }

  .tum small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 500;
    text-transform: uppercase;
  }

  .bolum-bas {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
  }

  .bolum-bas .h3 {
    font-size: 21px;
    font-weight: 740;
    font-stretch: 81%;
    letter-spacing: -0.016em;
  }

  .bolum-bas span {
    flex: none;
    color: var(--ikincil);
    font-family: var(--mono);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .bolum.son .bolum-bas {
    justify-content: flex-start;
  }

  .bolum.son .bolum-bas::after {
    content: "";
    align-self: center;
    width: 32px;
    border-top: 3px dashed var(--vurgu);
  }

  .proje {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr) 18px;
    gap: 12px;
    align-items: center;
    min-height: 76px;
    padding: 10px 0;
    color: var(--murekkep);
  }

  .bolum-bas + .proje {
    border-top: 0;
  }

  .proje > :global(svg) {
    justify-self: end;
    color: var(--ikincil);
  }

  .kucuk-foto {
    display: block;
    width: 56px;
    height: 56px;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .simge-kutu {
    display: grid;
    place-items: center;
    border: 1px solid var(--cizgi);
    background-color: var(--beyaz);
    background-image: var(--kareli-kagit);
    background-position: center;
    color: var(--murekkep);
  }

  .yazi {
    min-width: 0;
  }

  .yazi b {
    display: block;
    margin-bottom: 4px;
    font-size: 18px;
    font-weight: 680;
    font-stretch: 91%;
    line-height: 1.22;
    letter-spacing: -0.012em;
    overflow-wrap: anywhere;
  }

  .yazi .mono {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--ikincil);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.45;
    letter-spacing: 0;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .yazi .bitti-yazi {
    color: var(--murekkep);
    font-weight: 600;
  }

  .yazi .bitti-yazi :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }

  .yazi .sade {
    display: block;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 430;
    line-height: 1.38;
  }

  @media (max-width: 359px) {
    .marka {
      gap: 6px;
      font-size: 24px;
    }

    .marka::after {
      width: 15px;
    }

    .sure {
      gap: 4px;
      padding: 4px;
      font-size: 12px;
    }

    .sure b {
      font-size: 12px;
    }

    .proje {
      grid-template-columns: 50px minmax(0, 1fr) 16px;
      gap: 10px;
    }

    .kucuk-foto {
      width: 50px;
      height: 50px;
    }

    .yazi b {
      font-size: 17px;
    }

    .adim {
      gap: 9px;
      font-size: 16px;
    }
  }

  @media (max-height: 680px) {
    .is {
      height: clamp(152px, 25dvh, 184px);
    }

    .govde {
      padding-top: 13px;
    }

    .bolum {
      padding-top: 17px;
    }
  }
</style>
