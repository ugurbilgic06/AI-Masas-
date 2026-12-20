<script lang="ts">
  import { MARKA, seviyeAdi, t, tn, YEREL } from "../cekirdek/dil";
  // Masa: açılışta senin işin ve kaldığın adım. Katalog değil, çalışma masası.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import { aboneMi, davet, dersBaslat, desenAcik, desenler, durum, git, icerik, ilerlemeOku, kayit, panelAc, projeBul, satisMumkun, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { sonDers } from "../cekirdek/yardimci";
  import { SERBEST, yeniMi, type Proje } from "../icerik/tipler";

  const iki = (n: number) => String(n).padStart(2, "0");
  const bitti = (p: Proje) => ilerlemeOku(p.id).tamam.length >= p.adimlar.length;
  const basladi = (p: Proje) => {
    const il = ilerlemeOku(p.id);
    return il.tamam.length > 0 || il.adim > 0 || !!il.son;
  };
  const grup = (p: Proje) => (bitti(p) ? 2 : basladi(p) ? 0 : 1);

  const projeler = $derived(icerik.projeler.filter((p) => p.id !== SERBEST));
  const serbest = $derived(projeBul(SERBEST));
  const devam = $derived.by(() => {
    const p = projeBul(kayit.son_proje);
    return p && p.id !== SERBEST && !bitti(p) && basladi(p) ? p : null;
  });
  const oneri = $derived(devam ? null : (projeler.find((p) => !basladi(p)) ?? projeler.find((p) => !bitti(p)) ?? null));
  const one = $derived(devam ?? oneri);
  const biten = $derived(projeler.filter(bitti).length);
  const ilkKez = $derived(!Object.values(kayit.ilerleme).some((il) => il.son));
  const il = $derived(one ? ilerlemeOku(one.id) : null);
  const kare = $derived(devam ? kareAl(devam.id) : null);

  const liste = $derived(
    projeler
      .filter((p) => p.id !== one?.id)
      .sort(
        (a, b) =>
          grup(a) - grup(b) ||
          (grup(a) === 0 ? (ilerlemeOku(b.id).son ?? 0) - (ilerlemeOku(a.id).son ?? 0) : 0) ||
          projeler.indexOf(a) - projeler.indexOf(b),
      ),
  );

  function meta(p: Proje): string {
    const n = p.adimlar.length;
    if (bitti(p)) return t("BİTTİ");
    if (basladi(p)) return t("{tamam}/{n} ADIM · YARIM", { tamam: ilerlemeOku(p.id).tamam.length, n });
    return [yeniMi(p) ? t("YENİ") : "", tn(n, "{n} ADIM"), p.sure_dk ? t("{n} DK", { n: p.sure_dk }) : "", seviyeAdi(p.seviye)].filter(Boolean).join(" · ");
  }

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
        <span class="meta mono">{meta(one)}</span>
        <button class="dugme" onclick={() => git("proje", one)}>{t("Başla")}<Simge ad="ileri" boyut={24} /></button>
        {#if ilkKez && davet.acik && davet.girebilir}
          <button class="dugme ince" onclick={() => panelAc("davet")}>{t("Davet kodun var mı?")}</button>
        {/if}
      {/if}
    </section>
  {/if}

  <section class="bolum">
    <div class="bolum-bas">
      <h2 class="h3">{one ? t("Diğer projeler") : t("Projeler")}</h2>
      <span>{biten ? t("{biten}/{n} bitti", { biten, n: projeler.length }) : tn(projeler.length, "{n} proje")}</span>
    </div>
    {#each liste as p (p.id)}
      <button class="satir proje" onclick={() => git("proje", p)}>
        <span class="kucuk-foto"><ProjeGorsel proje={p} /></span>
        <span class="yazi">
          <b>{p.baslik}</b>
          <span class={["mono", { "bitti-yazi": bitti(p) }]}>
            {#if bitti(p)}<Simge ad="tamam" boyut={12} kalinlik={2.6} />{/if}{meta(p)}
          </span>
        </span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/each}
  </section>

  {#if serbest || desenAcik() || desenler().length}
    <section class="bolum son">
      <div class="bolum-bas"><h2 class="h3">{t("Kendi işin")}</h2></div>
      {#each desenler() as p (p.id)}
        <button class="satir proje" onclick={() => git("proje", p)}>
          <span class="kucuk-foto"><ProjeGorsel proje={p} kare={kareAl(p.id)} /></span>
          <span class="yazi">
            <b>{p.baslik}</b>
            <span class={["mono", { "bitti-yazi": bitti(p) }]}>
              {#if bitti(p)}<Simge ad="tamam" boyut={12} kalinlik={2.6} />{/if}{meta(p)}
            </span>
          </span>
          <Simge ad="sag" boyut={18} />
        </button>
      {/each}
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
    padding-top: 28px;
    padding-bottom: 4px;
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
