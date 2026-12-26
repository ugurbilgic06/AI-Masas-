<script lang="ts">
  import { INGILIZCE, MARKA, seviyeAdi, t, tn } from "../cekirdek/dil";
  import { SUNUCU } from "../cekirdek/ortam";
  import { metinPaylas } from "../cekirdek/platform";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Klipler from "../tasarim/bilesenler/Klipler.svelte";
  import HesapYollari from "../tasarim/bilesenler/HesapYollari.svelte";
  import ServisUyarisi from "../tasarim/bilesenler/ServisUyarisi.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import {
    aboneMi,
    akisKartlari,
    atolyeBilgi,
    atolyeler,
    bildir,
    davet,
    desenler,
    dersBaslat,
    durum,
    git,
    ilerlemeOku,
    ilkKez,
    ilkProje,
    kaydedildiMi,
    kaydetDegistir,
    kayit,
    panelAc,
    projeBasladi,
    projeBitti,
    projeBul,
    sekmeAc,
    tumProjeler,
  } from "../cekirdek/uygulama.svelte";
  import { sonDers } from "../cekirdek/yardimci";
  import { kareAl } from "../cekirdek/depo";
  import { atolyesi, type Proje } from "../icerik/tipler";
  import type { AkisKarti } from "../cekirdek/api";

  const projeler = $derived(tumProjeler());
  const devam = $derived([...desenler(), ...projeler]
    .filter((p) => projeBasladi(p) && !projeBitti(p))
    .sort((a, b) => {
      if (a.id === kayit.son_proje) return -1;
      if (b.id === kayit.son_proje) return 1;
      return (ilerlemeOku(b.id).son ?? 0) - (ilerlemeOku(a.id).son ?? 0);
    }));
  const ilk = $derived(devam.length ? null : ilkProje());
  // İlk ders öncesi: ücretsiz süresi hiç harcanmamış telefonda. Süre sunucudan gelmeden yalnız ilk açılışta gösterilir.
  const tanisma = $derived(
    ilkKez() && !aboneMi() && !durum.paket_sn && durum.servis && !durum.ag_dolu && durum.hak_sn >= 60 &&
      (durum.kalan_sn == null ? !!kayit.ilk_acilis : (durum.taban_kalan_sn ?? durum.kalan_sn) >= durum.hak_sn),
  );
  const kisa = $derived(projeler.filter(({ sure_dk }) => sure_dk != null && sure_dk > 0 && sure_dk <= 60));
  const hediye = $derived(projeler.filter((p) => p.kategori?.includes("ozel-gun")));

  let secili = $state<string | null>(null);
  const kartlar = $derived(akisKartlari());
  const filtreler = $derived(atolyeler().filter((a) => kartlar.some((k) => k.atolye === a.id)));
  const gorunen = $derived(secili ? kartlar.filter((k) => k.atolye === secili) : kartlar);

  function etiketi(k: AkisKarti): string {
    if (k.tur === "kultur") return [t("DÜNYADAN"), k.bolge].filter(Boolean).join(" · ");
    return [k.platform, k.etiket].filter(Boolean).join(" · ");
  }

  function meta(p: Proje): string {
    return [atolyeBilgi(atolyesi(p))?.ad, seviyeAdi(p.seviye), p.sure_dk ? t("~{n} dk", { n: p.sure_dk }) : ""].filter(Boolean).join(" · ");
  }

  async function paylas(k: AkisKarti, p: Proje) {
    const adres = `https://${SUNUCU}/i/akis${INGILIZCE ? "?dil=en" : ""}`;
    const s = await metinPaylas(t("{baslik}: {proje}. {marka} ile canlı hocayla adım adım yapıyorum: {adres}", { baslik: k.baslik, proje: p.baslik, marka: MARKA, adres }));
    if (s === "kopyalandi") bildir(t("Yazı kopyalandı. İstediğin yere yapıştırabilirsin."));
  }
</script>

{#snippet raf(baslik: string, liste: Proje[])}
  {#if liste.length}
    <section class="raf">
      <h2>{baslik}</h2>
      <div class="serit">
        {#each liste as p (p.id)}<ProjeKart proje={p} ilk={p.id === ilk?.id} />{/each}
      </div>
    </section>
  {/if}
{/snippet}

<div class="ekran kesfet sekmeli">
  <Klipler />
  <ServisUyarisi />
  {#if tanisma}
    <p class="tanisma">
      <b>{durum.kalan_sn == null
        ? t("Canlı dersi ücretsiz dene. Hesap gerekmez.")
        : t("İlk {n} dakika canlı ders ücretsiz. Hesap gerekmez.", { n: Math.floor(durum.hak_sn / 60) })}</b>
      {t("Hocan yapay zekâ: kameradan ellerine bakar, sesle anlatır.")}
    </p>
  {/if}

  {#if devam.length}
    <section class="raf devam">
      <h2>{t("Kaldığın yer")}</h2>
      <div class="serit">
        {#each devam as p (p.id)}
          {const il = $derived(ilerlemeOku(p.id))}
          {const adim = $derived(p.adimlar[il.adim]?.baslik)}
          {const ilerleme = $derived(t("{tamam}/{n} adım", { tamam: il.tamam.length, n: p.adimlar.length }))}
          <article data-proje={p.id} style:--ip={p.renk}>
            <button class="devam-foto" onclick={() => git("proje", p)} title={[ilerleme, il.son && sonDers(il.son)].filter(Boolean).join(" · ")}>
              <span class="kapak"><ProjeGorsel proje={p} kare={kareAl(p.id)} /></span>
              <b>{p.baslik}</b>
              <span>{adim || ilerleme}</span>
            </button>
            <button class="oynat" aria-label={t("Derse devam et") + " · " + p.baslik} onclick={() => dersBaslat(p)}>
              <Simge ad="devam" boyut={22} />
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="17" pathLength="100" stroke-dasharray={100 * il.tamam.length / p.adimlar.length + " 100"} />
              </svg>
            </button>
          </article>
        {/each}
      </div>
    </section>
  {/if}

  {@render raf(t("Bir saatte biter"), kisa)}
  {@render raf(t("Hediye ve özel gün"), hediye)}

  <section class="akis">
    {#if kartlar.length}
      <div class="bolum-bas">
        <h2 class="h3">{t("Şu an öne çıkanlar")}</h2>
        <span>{t("HAFTALIK")}</span>
      </div>
      {#if filtreler.length > 1}
        <div class="cipler">
          <button class={["cip", { secili: !secili }]} aria-pressed={!secili} onclick={() => (secili = null)}>{t("Hepsi")}</button>
          {#each filtreler as a (a.id)}
            <button class={["cip", { secili: secili === a.id }]} aria-pressed={secili === a.id} onclick={() => (secili = a.id)} style:--kare={a.renk ?? "var(--cizgi-guclu)"}>
              <i class="renk-kare"></i>{a.kisa}
            </button>
          {/each}
        </div>
      {/if}

      <div class="kartlar">
        {#each gorunen as k (k.id)}
          {const p = $derived(projeBul(k.proje))}
          {#if p}
            <article class="kart" data-proje={p.id} style:--ip={p.renk}>
              <button class="kart-foto" onclick={() => git("proje", p)} aria-label={[p.baslik, etiketi(k), t("Örnek çalışma")].join(", ")}>
                <ProjeGorsel proje={p} />
                <span class="kaynak-etiket mono" lang={k.tur === "kultur" ? undefined : "en"}>{etiketi(k)}</span>
                <span class="ornek mono">{t("Örnek çalışma")}</span>
              </button>
              <h3 class="kart-baslik">{k.baslik}</h3>
              <p class="kart-metin">{k.metin}</p>
              {#if k.kaynak}<p class="kaynak mono">{t("Kaynak: {kaynak}", { kaynak: k.kaynak })}</p>{/if}
              <p class="proje-meta mono" style:--kare={atolyeBilgi(atolyesi(p))?.renk ?? "var(--cizgi-guclu)"}><i class="renk-kare"></i>{meta(p)}</p>
              <div class="eylem">
                <button class="dugme" onclick={() => git("proje", p)} aria-label={t("Hocayla yap") + ": " + p.baslik}>{t("Hocayla yap")}<Simge ad="ileri" boyut={22} /></button>
                <button class={["ikon-dugme kutu", { dolu: kaydedildiMi(p.id) }]} onclick={() => kaydetDegistir(p)} aria-pressed={kaydedildiMi(p.id)} aria-label={kaydedildiMi(p.id) ? t("Kaydedildi") : t("Kaydet")}>
                  <Simge ad={kaydedildiMi(p.id) ? "kaydedildi" : "kaydet"} />
                </button>
                <button class="ikon-dugme kutu" onclick={() => paylas(k, p)} aria-label={t("Paylaş")}><Simge ad="paylas" /></button>
              </div>
            </article>
          {/if}
        {/each}
      </div>
    {/if}
    <button class="dugme ikincil hepsi" onclick={() => sekmeAc("atolyeler")}>
      <span>{t("Bütün atölyeler")}<small class="mono">{tn(projeler.length, "{n} proje")}</small></span>
      <Simge ad="ileri" boyut={22} />
    </button>
  </section>

  <footer>
    <HesapYollari satir />
    {#if davet.acik}
      <button class="satir" onclick={() => panelAc("davet")}>
        <Simge ad="paylas" />
        <span>{davet.girebilir ? t("Davet kodun var mı?") : t("Davet kodu")}</span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
  </footer>
</div>

<style>
  .ekran.kesfet::before { background: var(--klip-durum); }

  .tanisma {
    margin: 0 var(--kenar) 18px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .tanisma b { display: block; color: var(--murekkep); font-weight: 700; }

  .raf { margin-bottom: 8px; }
  .devam { margin-bottom: 17px; }
  .raf h2 {
    margin-inline: var(--kenar);
    font-size: clamp(23px, 6.67vw, 28px);
    line-height: 34px;
    letter-spacing: -.5px;
  }

  .devam .serit { grid-auto-columns: 164px; grid-template-columns: 174px; }
  @media (prefers-color-scheme: light) {
    .raf h2 { font-size: clamp(23px, 6.93vw, 28px); line-height: 35px; letter-spacing: -.65px; }
  }
  .devam article {
    position: relative;
    scroll-snap-align: start;
  }

  .devam-foto {
    width: 100%;
    display: flex;
    flex-direction: column;
    text-align: left;
    font-size: 13px;
    line-height: 20px;
    color: var(--ikincil);
  }

  .kapak {
    width: 100%;
    height: 109px;
    border-radius: var(--foto-kose);
  }

  .devam-foto b {
    margin-top: 7px;
    font-size: 15px;
    letter-spacing: -.4px;
    line-height: 23px;
    color: var(--murekkep);
  }

  .oynat {
    position: absolute;
    right: 5px;
    top: 60px;
    display: grid;
    place-items: center;
    color: var(--oynat-yazi);
  }

  .oynat::before, .oynat > svg {
    content: "";
    position: absolute;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--oynat);
    box-shadow: var(--oynat-golge);
  }

  .oynat > svg {
    transform: rotate(-90deg);
    box-shadow: none;
    background: none;
    fill: none;
    stroke: var(--oynat-halka);
    stroke-width: 2;
  }

  .oynat :global(svg:first-child) { position: relative; fill: currentColor; }
  footer { display: grid; gap: 8px; margin: 26px var(--kenar) 0; }
  footer span { flex: 1; }

  .akis {
    padding-top: 6px;
  }

  .akis > .bolum-bas {
    margin: 0 var(--kenar);
  }

  .akis > .cipler {
    margin-top: 14px;
  }

  .cip .renk-kare {
    width: 9px;
    height: 9px;
  }

  .kartlar {
    margin: 0 var(--kenar);
  }

  .kart {
    margin-top: 22px;
    padding-bottom: 12px;
  }

  .kart-foto {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .kart-foto:active {
    opacity: 0.94;
  }

  .kaynak-etiket,
  .ornek {
    position: absolute;
    max-width: calc(100% - 20px);
    padding: 6px 9px 5px;
    border-radius: 15px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 11px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: 0.04em;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .kaynak-etiket {
    top: 10px;
    left: 10px;
    box-shadow: var(--golge);
  }

  .ornek {
    right: 10px;
    bottom: 10px;
    padding: 4px 7px 3px;
    background: var(--murekkep);
    color: var(--beyaz);
    font-size: 10px;
    font-weight: 550;
  }

  .kart-baslik {
    margin-top: 14px;
    font-size: 25px;
    font-weight: 600;
    line-height: 1.08;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .kart-metin {
    margin-top: 7px;
    font-size: 16px;
    line-height: 1.42;
  }

  .kaynak {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
  }

  .proje-meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 550;
  }

  .eylem {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 48px 48px;
    gap: 8px;
    align-items: center;
    margin-top: 14px;
  }

  .eylem .dugme {
    min-height: 52px;
    font-size: 16px;
    padding-inline: 10px;
  }

  .kutu {
    width: 48px;
    height: 48px;
    min-height: 48px;
    border-radius: var(--dugme-kose);
    box-shadow: inset 0 0 0 1.25px var(--cizgi-guclu);
  }

  .kutu.dolu {
    background: var(--secili);
    box-shadow: none;
    color: var(--secili-yazi);
  }

  .hepsi {
    width: calc(100% - 2 * var(--kenar));
    margin: 26px var(--kenar) 0;
  }

  .hepsi small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 500;
  }

  /* Açılmış iPhone Duo ve tablet: kartlar iki sütun, düğmeler aynı hizada. */
  @media (min-width: 600px) {
    .kartlar {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 20px;
    }

    .kart {
      display: flex;
      flex-direction: column;
    }

    .eylem {
      margin-top: auto;
      padding-top: 14px;
    }
  }
</style>
