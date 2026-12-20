<script lang="ts">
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
    if (bitti(p)) return "BİTTİ";
    if (basladi(p)) return `${ilerlemeOku(p.id).tamam.length}/${n} ADIM · YARIM`;
    return [yeniMi(p) ? "YENİ" : "", `${n} ADIM`, p.sure_dk ? `${p.sure_dk} DK` : "", p.seviye ?? ""].filter(Boolean).join(" · ");
  }

  const sure = $derived.by(() => {
    if (durum.kalan_sn == null) return null;
    const dk = Math.floor(durum.kalan_sn / 60);
    const sayi = dk < 1 ? "<1 dk" : `${dk} dk`;
    if (aboneMi()) return { sayi, ek: "bu ay" };
    if (durum.kalan_sn < 15) return { sayi: "", ek: "Deneme bitti" };
    return { sayi, ek: "deneme" };
  });

  function sureDokun() {
    if (!aboneMi() && satisMumkun()) git("abonelik");
    else panelAc("hesap");
  }
</script>

<div class="ekran masa">
  <header class="ust-cubuk">
    <span class="marka">Atölyem</span>
    <div class="sag">
      {#if sure}
        <button class="sure" onclick={sureDokun}>
          <Simge ad="saat" boyut={18} />
          <span>{#if sure.sayi}<b>{sure.sayi}</b>{" "}{/if}{sure.ek}</span>
        </button>
      {/if}
      <button class="ikon-dugme" onclick={() => panelAc("hesap")} aria-label="Hesap ve ayarlar"><Simge ad="ayar" /></button>
    </div>
  </header>

  {#if ui.yuklendi && !durum.servis}
    <p class="duyuru">Canlı hoca şu an kapalı. Biraz sonra tekrar dene.</p>
  {/if}

  {#if one && il}
    <section class="is">
      <ProjeGorsel proje={one} {kare} konum="50% 58%" />
      <span class="etk mono">
        {#if devam}SON DERS · {il.son ? sonDers(il.son).toLocaleUpperCase("tr") : "YARIM KALDI"}{:else if ilkKez}İLK DERS İÇİN{:else}SIRADAKİ PROJE{/if}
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
        <button class="dugme" onclick={() => dersBaslat(one)}>Derse devam et<Simge ad="ileri" boyut={24} /></button>
        <button class="dugme ince" onclick={() => git("proje", one)}>Tarife bak</button>
      {:else}
        {#if one.alt}<p class="alt">{one.alt}</p>{/if}
        <span class="meta mono">{meta(one)}</span>
        <button class="dugme" onclick={() => git("proje", one)}>Başla<Simge ad="ileri" boyut={24} /></button>
        {#if ilkKez && davet.acik && davet.girebilir}
          <button class="dugme ince" onclick={() => panelAc("davet")}>Davet kodun var mı?</button>
        {/if}
      {/if}
    </section>
  {/if}

  <section class="bolum">
    <div class="bolum-bas">
      <h2 class="h3">{one ? "Diğer projeler" : "Projeler"}</h2>
      <span>{biten ? `${biten}/${projeler.length} bitti` : `${projeler.length} proje`}</span>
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
      <div class="bolum-bas"><h2 class="h3">Kendi işin</h2></div>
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
            <b>Desenini getir</b>
            <span class="sade">Desenin fotoğrafını çek, hoca o desenle ders versin.</span>
          </span>
          <Simge ad="sag" boyut={18} />
        </button>
      {/if}
      {#if serbest}
      <button class="satir proje" onclick={() => dersBaslat(serbest)}>
        <span class="kucuk-foto"><ProjeGorsel proje={serbest} konum="50% 40%" /></span>
        <span class="yazi">
          <b>Serbest ders</b>
          <span class="sade">{serbest.alt}</span>
        </span>
        <Simge ad="sag" boyut={18} />
      </button>
      {/if}
    </section>
  {/if}
</div>

<style>
  .marka {
    font-size: 22px;
    font-weight: 800;
    font-stretch: 72%;
    letter-spacing: -0.01em;
  }
  .sag {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-right: -10px;
  }
  .sure {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 44px;
    padding: 0 8px;
    font-size: 13px;
    color: var(--ikincil);
  }
  .sure b {
    color: var(--murekkep);
    font-weight: 600;
  }
  .duyuru {
    margin: 4px var(--kenar) 12px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
  }
  .is {
    position: relative;
    height: min(292px, 36dvh);
    flex: none;
  }
  .etk {
    position: absolute;
    left: var(--kenar);
    bottom: 14px;
    padding: 6px 9px;
    border-radius: 6px;
    background: var(--beyaz);
    font-size: 11.5px;
  }
  .govde {
    padding: 22px var(--kenar) 0;
    display: flex;
    flex-direction: column;
  }
  .adim {
    display: flex;
    gap: 12px;
    align-items: baseline;
    margin: 12px 0 14px;
    font-size: 17px;
  }
  .adim .mono {
    font-size: 13px;
    font-weight: 600;
    color: var(--vurgu-yazi);
  }
  .alt {
    margin-top: 10px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .meta {
    margin-top: 10px;
    font-size: 11.5px;
    color: var(--ikincil);
    text-transform: uppercase;
  }
  .govde .dugme:not(.ince) {
    margin-top: 20px;
  }
  .govde .ince {
    margin-top: 4px;
  }
  .bolum {
    padding: 26px var(--kenar) 0;
  }
  .bolum.son {
    padding-bottom: calc(28px + var(--alt));
  }
  .bolum-bas {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: 4px;
  }
  .bolum-bas span {
    font-size: 15px;
    color: var(--ikincil);
  }
  .proje {
    display: grid;
    grid-template-columns: 64px 1fr 20px;
    color: var(--murekkep);
  }
  .proje > :global(svg) {
    color: var(--soluk);
  }
  .kucuk-foto {
    width: 64px;
    height: 64px;
    border-radius: 4px;
    overflow: hidden;
  }
  .simge-kutu {
    display: grid;
    place-items: center;
    background: var(--beyaz);
    box-shadow: inset 0 0 0 1px var(--cizgi);
    color: var(--murekkep);
  }
  .yazi b {
    display: block;
    margin-bottom: 5px;
    font-size: 17px;
    font-weight: 620;
  }
  .yazi .mono {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    color: var(--ikincil);
    text-transform: uppercase;
  }
  .yazi .bitti-yazi {
    color: var(--murekkep);
  }
  .yazi .sade {
    display: block;
    font-size: 14px;
    color: var(--ikincil);
  }
</style>
