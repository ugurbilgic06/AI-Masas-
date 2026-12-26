<script lang="ts">
  import SefSahnesi from "../tasarim/bilesenler/SefSahnesi.svelte";
  import AcilSef from "../tasarim/bilesenler/AcilSef.svelte";
  import { sofraOzeti, sofrayaGit } from "../cekirdek/sofra.svelte";
  import { sorBaslat } from "../cekirdek/sohbet.svelte";
  import SefSecici from "../tasarim/bilesenler/SefSecici.svelte";
  import { hizliSira, vitrinKapagi } from "../tasarim/vitrin";
  import { sefSuresi } from "../tasarim/sefSuresi";
  import { sayiYereli } from "../dil/bicim";
  import servisKaresi from "../../../web/tarifler/adim/mercimek-corbasi-7.jpg";
  import { t } from "../dil/dil";
  import { okulOzeti } from "../cekirdek/okul.svelte";
  import { flushSync, onMount } from "svelte";
  import {
    aboneMi,
    acilBaslat,
    davet,
    dersBaslat,
    desenAcik,
    durum,
    favorilereGit,
    favoriTarifler,
    git,
    icerik,
    kaydirmaYeri,
    kayit,
    kesfeteGit,
    okunanTarifler,
    panelAc,
    profileUyar,
    satisMumkun,
    planlaAcik,
    servisMesaji,
    tarifBul,
  } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { sonDers } from "../cekirdek/yardimci";
  import { eslesenler, malzemeler } from "../cekirdek/dolap.svelte";
  import { tarifFoto } from "../icerik/gorseller";
  import { izGecerli } from "../icerik/hafiza";
  import { rafOzetleri } from "../icerik/kesfet";
  import { raftaMi, SERBEST, yeniMi } from "../icerik/tipler";
  import { dersSirasi } from "../icerik/okul";
  import type { Tarif } from "../icerik/tipler";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import DilSecici from "../tasarim/bilesenler/DilSecici.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import { bugunkuTarifler, planaGit, planGunleri, gunler } from "../cekirdek/plan.svelte";
  import { gunAnahtari } from "../icerik/defter";

  function yemekAra() {
    kesfeteGit(null);
    // iOS klavyeyi yalnız dokunma olayı bitmeden verilen odakta açar.
    flushSync();
    document.querySelector<HTMLInputElement>("#kesfet-arama")?.focus();
  }

  let simdi = $state(Date.now());

  onMount(() => {
    const saat = window.setInterval(() => {
      simdi = Date.now();
    }, 30000);

    function yenile() {
      if (!document.hidden) simdi = Date.now();
    }

    document.addEventListener("visibilitychange", yenile);

    return () => {
      window.clearInterval(saat);
      document.removeEventListener("visibilitychange", yenile);
    };
  });

  const sayi = new Intl.NumberFormat(sayiYereli());

  // Haftalık menü: bugün planlı yemek varsa ilki öne çıkar; yoksa bu hafta planı var mı ona bakılır.
  let bugunku = $derived.by(() => {
    void simdi;
    return bugunkuTarifler();
  });
  let haftaPlanli = $derived.by(() => {
    void simdi;
    const plan = planGunleri();
    return gunler(0).some((g) => (plan[gunAnahtari(g.getTime())] ?? []).length > 0);
  });
  let serbest = $derived(tarifBul(SERBEST));

  const dakika = $derived(sefSuresi());

  let devam = $derived.by(() => {
    const p = tarifBul(kayit.son_tarif);
    if (!p || p.id === SERBEST || !p.adimlar.length) return null;

    const ilerleme = kayit.ilerleme[p.id];
    if (!ilerleme?.son) return null;
    if (simdi - ilerleme.son >= 24 * 60 * 60 * 1000) return null;
    // Şefle başlanmış pişirme ilk adımdayken de sürdürülür: fırın ısınırken telefon uygulamayı kapatmış olabilir.
    if (ilerleme.adim <= 0 && ilerleme.tamam.length === 0 && !izGecerli(ilerleme, simdi)) return null;
    if (p.adimlar.every((_, i) => ilerleme.tamam.includes(i))) return null;

    const sira = Math.max(0, Math.min(ilerleme.adim, p.adimlar.length - 1));
    return {
      p,
      sira,
      adim: p.adimlar[sira],
      tamam: ilerleme.tamam,
      son: ilerleme.son,
      kare: kareAl(p.id)
    };
  });

  // Tariflerim: bağlantıdan ya da fotoğraftan okutulan tariflerin hepsi.
  let okunanlar = $derived(okunanTarifler());
  // Favorilerim: en son eklenen başta, en çok 12 (hepsi Keşfet'te "Tümü" ile).
  let favoriListe = $derived(favoriTarifler().slice(0, 12));
  // Ana sayfada yalnız seçili raflar şerit olarak durur; bütün kategoriler Keşfet'te.
  const VITRIN = ["hizli", "viral", "ev", "okul"];
  const uygun = $derived(icerik.tarifler.filter((p) => p.id !== SERBEST && profileUyar(p)));
  const oneCikan = $derived(devam?.p ?? uygun[0]);
  const servisFotografi = $derived(oneCikan?.id === "mercimek-corbasi" && !devam?.kare);
  const okulDurumu = $derived(okulOzeti());
  const siradakiler = $derived(okulDurumu.dersler
    .filter((d) => d.durum !== "bitti" && profileUyar(d.tarif))
    .sort((a, b) => Number(b.durum === "yarim") - Number(a.durum === "yarim"))
    .slice(0, 3)
    .map((d) => d.tarif));
  const raflar = $derived.by(() => {
    // Mutfak profiline uymayanlar (kaçınılan malzeme, diyet) vitrine çıkmaz; Keşfet'te hepsi görülebilir.
    const gosterilen = new Set(favoriListe.slice(0, 3).map((p) => p.id));
    const tarifler = uygun.filter((p) => p.id !== oneCikan?.id);
    return VITRIN.map((id) => icerik.raflar.find((r) => r.id === id))
      .filter((raf) => !!raf)
      .map((raf) => ({
        raf,
        // Yeni tarifler başta, hızlı rafta kapak önceliği, diğerlerinde katalog sırası.
        tarifler: raf.id === "okul" ? siradakiler : tarifler
          .filter((p) => raftaMi(p, raf.id) && (raf.id !== "hizli" || !gosterilen.has(p.id)))
          .sort((a, b) => Number(yeniMi(b)) - Number(yeniMi(a)) ||
            (raf.id === "hizli" ? hizliSira(a) - hizliSira(b) : 0))
      }))
      .filter((grup) => grup.raf.id === "okul" ? okulDurumu.toplam > 0 : grup.tarifler.length > 0);
  });

  // Kategori kutuları: dolu raflar (vitrindeki viral ve okul hariç), en çok 6.
  let kategoriler = $derived(
    rafOzetleri(icerik.tarifler.filter(profileUyar), icerik.raflar, (p) => !!tarifFoto(p))
      .filter((o) => o.sayi > 0 && o.raf.id !== "viral" && o.raf.id !== "okul")
      .slice(0, 6)
  );

  let dolapAlt = $derived.by(() => {
    const n = malzemeler().length;
    if (!n) return t("Elindekileri yaz, şef ne pişireceğini söylesin.");
    const m = eslesenler().length;
    return `${t("{0} malzeme", n)} · ${m ? t("{0} tarif eşleşiyor", m) : t("şefe sor")}`;
  });

  let davetGoster = $derived(
    davet.acik &&
      davet.girebilir &&
      !Object.values(kayit.ilerleme).some((i) => Boolean(i.son))
  );

  function dakikaAc() {
    if (!aboneMi() && satisMumkun()) git("abonelik");
    else git("hesap");
  }
</script>

{#snippet serit(tarifler: Tarif[], okul = false)}
  <ul class="serit">
    {#each tarifler as p, i (p.id)}
      <li class="kart-yeri" style:--tarif={p.renk || "var(--vurgu)"}>
        <button
          class="kart"
          onclick={() => git("tarif", p)}
        >
          <span class="kart-resim" data-tarif={p.id}>
            <TarifGorsel tarif={p} kapak={vitrinKapagi(p)} kare={p.desen ? kareAl(p.id) : null} konum="50% 53%" />
          </span>

          <span class="kart-metin">
            {#if okul}
              <span class="ders-no mono"> {t("Ders {0}", String(dersSirasi(p.id) || i + 1).padStart(2, "0"))} </span>
            {/if}
            <span class="kart-isim uzun-ad">{p.baslik}</span>
            <span class="kart-bilgi">
              {#if p.sure_dk != null}
                <span><Simge ad="saat" boyut={14} />{t("{0} dk", p.sure_dk)}</span>
              {/if}
              {#if p.seviye}
                <span>{t(p.seviye)}</span>
              {:else if p.sure_dk == null && p.adimlar.length}
                <span>{t("{0} adım", p.adimlar.length)}</span>
              {/if}
            </span>
            {#if yeniMi(p)}<span class="yeni">{t("Yeni")}</span>{/if}
          </span>
        </button>
      </li>
    {/each}
    {#if okul}
      <li class="kart-yeri">
        <button class="kart tum-dersler" onclick={() => git("okul", null)}>
          <span class="h3">{t("Tüm dersler")}</span>
          <Simge ad="sag" boyut={22} />
        </button>
      </li>
    {/if}
  </ul>
{/snippet}

<div class="ekran mutfak" {@attach kaydirmaYeri("mutfak")}>
  <header class={["ust-cubuk baslik-cubugu", { sureli: !!dakika }]}>
    <h1 class="marka">Sofrat<span>o<svg
          viewBox="0 0 22 13"
          aria-hidden="true"
        >
          <path d="M9 12C2 12 0 7 1 2C7 2 10 5 9 12ZM10 12C10 5 15 1 22 1C21 8 17 12 10 12Z" />
        </svg></span>
    </h1>

    <div class="ust-eylemler">
      <button class="yemek-ara" onclick={yemekAra}>
        <Simge ad="ara" boyut={20} />
        <span>{t("Yemek ara")}</span>
      </button>
      {#if dakika}
        <button class={["dakika", { bitti: (durum.kalan_sn ?? 0) < 15 }]} aria-label={dakika} onclick={dakikaAc}>
          <Simge ad="saat" boyut={18} /><span class="sure">{dakika}</span>
        </button>
      {/if}
    </div>
    <DilSecici sade />
  </header>

  <section class={["vitrin", { devam: !!devam }]} aria-label={devam ? t("Kaldığın yer") : t("Keşfet")}>
    {#if oneCikan}
      {const p = $derived(oneCikan)}
      <button
        class={["devam-gorsel", { "servis-karesi": servisFotografi }]}
        aria-label={t("Tarife bak") + ", " + p.baslik}
        onclick={() => git("tarif", p)}
      >
        <TarifGorsel
          tarif={p}
          kare={devam?.kare}
          kapak={servisFotografi ? servisKaresi : vitrinKapagi(p)}
          konum="var(--konum, 50% 50%)"
        />
      </button>
      <h2 class={{ uzun: p.baslik.length > 32 }}>
        <button class="tarife-bak" onclick={() => git("tarif", p)}>
          <span class="uzun-ad">{p.baslik}</span>
          {#if devam}<Simge ad="sag" boyut={24} />{/if}
        </button>
      </h2>
      {#if devam}
        {const a = $derived(devam)}
        <div class="devam-zaman">
          <span class="okuyucu">{t("Adım {0}/{1} · {2}", a.sira + 1, a.p.adimlar.length, a.adim.baslik)}</span>
          <b dir="ltr" aria-hidden="true">{sayi.format(a.sira + 1)}/{sayi.format(p.adimlar.length)}</b>
          <span aria-hidden="true">{a.adim.baslik}</span>
          <time datetime={new Date(a.son).toISOString()}>{sonDers(a.son, simdi)}</time>
        </div>
        <div class="ilerleme">
          <Ilerleme toplam={p.adimlar.length} tamam={a.tamam} simdi={a.sira} />
        </div>
      {:else}
        <div class="ozet">
          {#if p.sure_dk != null}<span><Simge ad="saat" boyut={19} />{t("{0} dk", p.sure_dk)}</span>{/if}
          {#if p.seviye}<span><Simge ad="sef" boyut={20} />{t(p.seviye)}</span>{/if}
        </div>
      {/if}
    {/if}

    {#if servisMesaji()}
      <div class="servis" role="status">
        <Simge ad="uyari" boyut={21} />
        <p>{servisMesaji()}</p>
        {#if planlaAcik()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
      </div>
    {/if}

    <div class="devam-eylemleri">
      {#if devam}
        <button class="dugme" onclick={() => devam && dersBaslat(devam.p)}>
          <span>{t("Pişirmeye devam et")}</span><Simge ad="ileri" boyut={20} />
        </button>
      {:else if oneCikan}
        <button class="dugme" onclick={() => git("tarif", oneCikan)}>
          <span>{t("Tarife bak")}</span><Simge ad="ileri" boyut={20} />
        </button>
      {/if}
    </div>
  </section>

  <section class="sef-sahnesi" aria-label={t("Şefe sor")}>
    <SefSecici />
    <button class="sor" onclick={sorBaslat}>
      <Simge ad="mik" boyut={22} /><span>{t("Şefe sor")}</span>
    </button>
  </section>

  {#if bugunku.length}
    {const p = $derived(bugunku[0])}
    <div class="bugun">
      <div class="menu-kart">
        <button class="menu-ana" onclick={() => git("tarif", p)}>
          <span class="menu-gorsel" aria-hidden="true"><TarifGorsel tarif={p} /></span>
          <span class="dolap-metin">
            <span class="menu-etiket">{t("Bugün menüde")}</span>
            <span class="dolap-baslik">{p.baslik}</span>
            {#if bugunku.length > 1}
              <span class="dolap-alt">{t("ve {0} yemek daha", bugunku.length - 1)}</span>
            {/if}
          </span>
          <Simge ad="sag" boyut={20} kalinlik={2} />
        </button>
        <button class="menu-alt" onclick={() => planaGit("menu")}>
          <Simge ad="plan" boyut={17} /> {t("Haftalık menüyü aç")}
        </button>
      </div>
    </div>
  {/if}

  {#if okunanlar.length}
    <section class="raf" aria-labelledby="raf-tariflerim">
      <div class="raf-baslik">
        <h2 class="h2" id="raf-tariflerim">{t("Tariflerim")}</h2>
      </div>
      {@render serit(okunanlar)}
    </section>
  {/if}

  {#if favoriListe.length}
    <section class="raf favoriler" aria-labelledby="raf-favoriler">
      <div class="raf-baslik kategori-baslik">
        <div class="raf-isim">
          <span class="favori-simge" aria-hidden="true"><Simge ad="kalp" boyut={22} kalinlik={1.9} /></span>
          <h2 class="h2" id="raf-favoriler">{t("Favorilerim")}</h2>
        </div>
        <button class="bag" onclick={favorilereGit}>{t("Tümü")}</button>
      </div>
      {@render serit(favoriListe)}
    </section>
  {/if}

  {@render rafBolumu("hizli")}

  <div class="giris">
    <SefSahnesi
      dolapSayisi={malzemeler().length}
      {sorBaslat}
      serbestBaslat={serbest ? () => serbest && dersBaslat(serbest) : undefined}
    />
    {#if serbest}
      <!-- Acil şef: tuzu kaçtı, dibi tuttu... tek dokunuşla 3 dakikalık kurtarma -->
      <AcilSef baslat={acilBaslat} />
    {/if}

    {#if desenAcik()}
      <!-- Gördüğünü pişir: bağlantıdan, yemek ya da tarif fotoğrafından şefle pişirme -->
      <button class="gor-kart dolap-kart" onclick={() => git("desen", null)}>
        <span class="dolap-ikon"><Simge ad="foto" boyut={26} /></span>
        <span class="dolap-metin">
          <span class="dolap-baslik">{t("Gördüğünü pişir")}</span>
          <span class="dolap-alt">{t("TikTok, YouTube ya da Instagram'daki tarifi getir, şefle pişir.")}</span>
        </span>
        <Simge ad="sag" boyut={20} kalinlik={2} />
      </button>
    {/if}

    {#if !bugunku.length}
      <button class="dolap-kart" onclick={() => planaGit("menu")}>
        <span class="dolap-ikon" aria-hidden="true"><Simge ad="plan" boyut={26} kalinlik={1.6} /></span>
        <span class="dolap-metin">
          <span class="dolap-baslik">{haftaPlanli ? t("Bugün plan boş") : t("Haftanı planla")}</span>
          <span class="dolap-alt">{haftaPlanli ? t("Menüne bir yemek ekle ya da şefe sor.") : t("Haftalık menünü kur, alışveriş listesi kendiliğinden çıksın.")}</span>
        </span>
        <Simge ad="sag" boyut={20} kalinlik={2} />
      </button>
    {/if}

    <button class="dolap-kart sofra-kart" onclick={sofrayaGit}>
      <span class="dolap-ikon" aria-hidden="true"><Simge ad="tabak" boyut={27} kalinlik={1.6} /></span>
      <span class="dolap-metin">
        <span class="dolap-baslik">{t("Sofra kur")}</span>
        <span class="dolap-alt">{sofraOzeti()}</span>
      </span>
      <Simge ad="sag" boyut={20} kalinlik={2} />
    </button>

    <button class="dolap-kart" onclick={() => git("dolap", null)}>
      <span class="dolap-ikon" aria-hidden="true"><Simge ad="dolap" boyut={27} kalinlik={1.6} /></span>
      <span class="dolap-metin">
        <span class="dolap-baslik">{t("Dolabında ne var?")}</span>
        <span class="dolap-alt">{dolapAlt}</span>
      </span>
      <Simge ad="sag" boyut={20} kalinlik={2} />
    </button>

    {#if davetGoster}
      <button class="bag davet" onclick={() => panelAc("davet")}> {t("Davet kodun var mı?")} </button>
    {/if}
  </div>

  {@render rafBolumu("viral")}

  {#if kategoriler.length}
    <section class="raf kategoriler" aria-labelledby="raf-kategoriler">
      <div class="raf-baslik kategori-baslik">
        <h2 class="h2" id="raf-kategoriler">{t("Kategoriler")}</h2>
        <button class="bag" onclick={() => kesfeteGit(null)}>{t("Tümü")}</button>
      </div>
      <ul class="kategori-izgara">
        {#each kategoriler as k (k.raf.id)}
          <li>
            <button class="kategori" onclick={() => kesfeteGit(k.raf.id)}>
              <span class="kategori-resim" style:--tarif={k.kapak?.renk || "var(--vurgu)"}>
                {#if k.kapak}<TarifGorsel tarif={k.kapak} />{/if}
              </span>
              <span class="kategori-ad uzun-ad">{k.raf.ad}</span>
              <span class="kategori-sayi">{t("{0} tarif", k.sayi)}</span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {@render rafBolumu("ev")}
  {@render rafBolumu("okul")}
</div>

{#snippet rafBolumu(id: string)}
  {const grup = $derived(raflar.find((g) => g.raf.id === id))}
  {#if grup}
    {const okul = $derived(id === "okul")}
    <section
      class={["raf", { okul }]}
      aria-labelledby={"raf-" + id}
    >
      <div class="raf-baslik kategori-baslik">
        {#if okul}
          <h2 id={"raf-" + id}>
            <button class="kategori-baslik okul-ust" onclick={() => git("okul", null)}>
              <span class="raf-isim h2"><Simge ad="sef" boyut={28} kalinlik={1.5} />{grup.raf.ad}</span>
              <span class="okul-sayi mono">{t("{0}/{1} ders", okulDurumu.biten, okulDurumu.toplam)}</span>
              <Simge ad="sag" boyut={22} />
            </button>
          </h2>
        {:else}
          <div class="raf-isim">
            <h2 class="h2" id={"raf-" + id}>{grup.raf.ad}</h2>
          </div>
          <button class="bag" onclick={() => kesfeteGit(id)}>
            {t("Tümü")}<Simge ad="sag" boyut={17} />
          </button>
        {/if}
      </div>

      {@render serit(grup.tarifler, okul)}
      {#if grup.raf.alt}<p class="raf-alt">{grup.raf.alt}</p>{/if}
    </section>
  {/if}
{/snippet}

<style>
  .mutfak {
    --kenar: clamp(16px, calc(var(--en) * .0513), 32px);
    --vurgu: var(--marka);
    --vurgu-yazi: var(--marka-yazi);
    padding-block: max(47px, var(--ust)) calc(var(--menu) + 24px);
    overflow-wrap: anywhere;
  }

  .baslik-cubugu {
    gap: 9px;
    min-height: 0;
    padding-block: 0 7px;
    padding-inline-end: calc(var(--kenar) - 9px);
  }

  .marka {
    direction: ltr;
    flex: none;
    padding-bottom: 3px;
    font-family: var(--baslik);
    font-size: clamp(30px, calc(var(--en) * .092), 42px);
    font-weight: 650;
    line-height: 1;
    letter-spacing: -.072em;
    white-space: nowrap;
  }

  .marka span { position: relative; }
  .marka svg {
    position: absolute;
    top: .04em;
    right: -.075em;
    width: .39em;
    fill: var(--marka);
    transform: rotate(-10deg);
  }

  .ust-eylemler, .yemek-ara, .sor, .dakika, .ozet span, .sef-sahnesi, .tarife-bak {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Logo ve dil sabit kalır. Arama ile süre yalnız toplam genişlikleri sığmazsa sarılır. */
  .ust-eylemler {
    min-width: 0;
    margin-inline-start: auto;
    flex-wrap: wrap;
    column-gap: inherit;
  }
  .yemek-ara, .dakika {
    min-width: 44px;
    max-width: 100%;
    min-height: 44px;
    text-align: center;
  }
  .yemek-ara {
    gap: 9px;
    padding: 4px 16px;
    border-radius: 9px;
    background: var(--keten);
    color: var(--arama-yazi);
    font-weight: 610;
    line-height: 1.24;
  }
  .dakika {
    gap: 4px;
    color: var(--sure-yazi);
    font-size: 14px;
    font-weight: 580;
    line-height: 1.25;
  }
  .dakika.bitti { color: var(--tehlike); }

  .vitrin { padding: 0 var(--kenar) 14px; }
  .devam-gorsel {
    display: block;
    margin-inline: calc(-1 * var(--kenar));
    width: var(--en);
    height: clamp(164px, calc(var(--ekran) * .32 - 49px), 430px);
    margin-bottom: 9px;
    overflow: hidden;
  }

  .servis-karesi { --konum: 50% 79%; }
  .servis-karesi :global(img) {
    transform: scale(1.1);
    transform-origin: 50% 66%;
  }

  .vitrin h2 {
    font-family: var(--baslik);
    font-size: clamp(29px, calc(var(--en) * .089), 43px);
    font-weight: 730;
    font-variation-settings: "opsz" 102;
    line-height: 1.1;
    letter-spacing: -.009em;
    word-spacing: .025em;
  }

  .tarife-bak {
    width: 100%;
    min-height: 48px;
    gap: 12px;
    justify-content: space-between;
    font: inherit;
    font-variation-settings: inherit;
    letter-spacing: inherit;
    word-spacing: inherit;
  }

  .tarife-bak :global(svg), .ozet :global(svg), .devam-zaman b { color: var(--marka-yazi); }

  .devam-zaman {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 2px 10px;
    margin-top: 1px;
    font-weight: 605;
    line-height: 1.3;
  }
  .devam-zaman b { font-weight: 765; font-variant-numeric: tabular-nums; }
  time {
    margin-inline-start: auto;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 525;
  }
  .ilerleme { margin-block: 9px 14px; }
  .ozet {
    display: flex;
    flex-wrap: wrap;
    gap: 5px 18px;
    margin: 6px 0 15px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 590;
  }
  .ozet span { gap: 6px; }
  .servis {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-block: 8px 12px;
    color: var(--uyari);
    font-size: 14px;
    line-height: 1.35;
  }

  .devam-eylemleri .dugme {
    display: flex;
    min-height: 52px;
    padding: 10px 17px;
    border: none;
    border-radius: 9px;
    letter-spacing: -.022em;
    font-weight: 710;
  }
  .sef-sahnesi {
    gap: 12px;
    padding: 10px var(--kenar);
    background: var(--sef-satiri);
  }
  .sor {
    min-width: 44px;
    gap: 7px;
    max-width: 48%;
    min-height: 44px;
    color: var(--marka-yazi);
    font-weight: 735;
    line-height: 1.24;
  }

  .giris, .bugun {
    margin: 15px var(--kenar);
    display: flex;
    flex-direction: column;
    gap: 0;
  }
  .giris :global(.acil-sef) { margin-block: 14px; }

  .davet {
    align-self: center;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 560;
  }

  .raf {
    padding: 7px var(--kenar) 5px;
  }
  .raf-baslik {
    display: flex;
    align-items: center;
    min-height: 44px;
    margin-bottom: 5px;
  }
  .raf-baslik .bag {
    gap: 3px;
    min-width: 44px;
    text-decoration: none;
    font-weight: 710;
  }
  .raf-isim { display: flex; align-items: center; gap: 10px; }
  .raf .h2 {
    font-size: clamp(23px, calc(var(--en) * .064), 30px);
    font-weight: 705;
    font-variation-settings: "opsz" 78;
    line-height: 1.1;
    letter-spacing: -.012em;
    word-spacing: .025em;
    text-wrap: pretty;
  }
  .raf-alt {
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .serit {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: calc((100% - 22px) / 3);
    gap: 11px;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .serit::-webkit-scrollbar { display: none; }
  .kart-yeri { min-width: 0; scroll-snap-align: start; }
  .kart {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    height: 100%;
    border-radius: 8px;
  }
  .kart:focus-visible { outline-offset: -3px; }
  .kart-resim {
    display: block;
    width: 100%;
    overflow: hidden;
    aspect-ratio: 1.42;
    border-radius: 8px;
    background: var(--tarif);
  }
  .kart-resim[data-tarif="menemen"] :global(img) { transform: scale(1.23); }
  .kart-resim[data-tarif="kisir"] :global(img) { transform: scale(1.32); transform-origin: 60% 53%; }
  .kart-resim[data-tarif="magnolia"] :global(img) { transform: scale(1.36); transform-origin: 39% 55%; }
  .kart-metin {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding-top: 8px;
    font-size: 14.5px;
    font-weight: 680;
    line-height: 1.19;
    letter-spacing: -.015em;
  }
  .kart-bilgi {
    display: flex;
    flex-wrap: wrap;
    gap: 3px 8px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.38;
  }
  .kart-bilgi span { display: flex; align-items: center; gap: 3px; }
  .yeni {
    margin-top: 9px;
    padding: 3px 6px;
    border-radius: 7px;
    background: var(--keten);
    color: var(--marka-yazi);
    font-size: 12px;
  }
  .okul-ust {
    width: 100%;
    min-height: 48px;
    color: var(--marka-yazi);
  }
  .okul h2 { width: 100%; }
  .okul-sayi { margin-inline-start: auto; font-size: 14px; }
  .tum-dersler {
    min-height: 64px;
    justify-content: center;
    align-items: center;
    background: var(--keten);
    color: var(--marka-yazi);
  }
  .ders-no { color: var(--marka-yazi); font-size: 13px; font-weight: 720; }

  .dolap-kart {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 56px;
    padding: 12px 0;
    border-bottom: 1px solid var(--cizgi);
    color: var(--murekkep);
  }

  .menu-kart {
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
  }

  .menu-ana {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 84px;
    padding: 12px 16px 12px 12px;
    color: var(--murekkep);
    text-align: start;
  }

  .menu-ana > :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  .menu-gorsel {
    flex: none;
    width: 60px;
    height: 60px;
    overflow: hidden;
    border-radius: 12px;
    background: var(--keten);
  }

  .menu-etiket {
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .menu-alt {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 46px;
    padding: 0 16px;
    border-top: 1px solid var(--cizgi);
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 650;
  }

  .dolap-ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 26px;
    height: 26px;
    color: var(--vurgu-yazi);
  }

  .dolap-metin {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .dolap-baslik {
    font-size: 16.5px;
    font-weight: 680;
    line-height: 1.24;
  }

  .dolap-alt {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
  }

  .kategori-baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .favori-simge {
    display: inline-flex;
    color: var(--marka);
  }

  .favori-simge :global(svg) {
    fill: currentColor;
  }

  .kategori-izgara {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px 11px;
  }

  .kategori {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    width: 100%;
  }

  .kategori-resim {
    position: relative;
    display: block;
    width: 100%;
    margin-bottom: 7px;
    overflow: hidden;
    aspect-ratio: 1.3;
    border-radius: 13px;
    background: var(--tarif);
  }

  .kategori-ad {
    font-size: 14.5px;
    font-weight: 680;
    line-height: 1.2;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }

  .kategori-sayi {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 560;
  }

  @media (max-height: 730px) {
    .baslik-cubugu { padding-bottom: 6px; }
    .devam-gorsel {
      height: clamp(150px, calc(var(--ekran) * .28 - 3px), 203px);
      margin-bottom: 6px;
    }
    .servis-karesi { --konum: 50% 66%; }
    .servis-karesi :global(img) { transform: scale(1.04); }
    .vitrin { padding-bottom: 13px; }
    .ilerleme { margin-bottom: 13px; }
    .devam-eylemleri .dugme { min-height: 48px; }
  }

  @media (max-height: 600px) {
    /* Arama ve süre iki sıraya çıksa da her birinin dokunma alanı 44 px kalır. */
    .baslik-cubugu { padding-bottom: 3px; }
    .devam-gorsel {
      height: clamp(72px, calc(var(--ekran) * .21), 126px);
      margin-bottom: 4px;
    }
    .vitrin h2 { font-size: clamp(22px, calc(var(--en) * .07), 28px); }
    .vitrin h2.uzun { font-size: clamp(18px, calc(var(--en) * .056), 24px); }
    .tarife-bak { min-height: 44px; gap: 6px; }
    .tarife-bak .uzun-ad {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      overflow: hidden;
    }
    .devam-zaman { column-gap: 6px; }
    .ilerleme { margin-block: 6px 10px; }
  }

  @media (min-height: 601px) and (max-height: 660px) {
    /* Tamilce tarif adı beş satıra çıkar: ana düğme ilk ekranda kalsın. */
    :global(:lang(ta)) .devam-gorsel { height: 100px; }
    :global(:lang(ta)) .vitrin h2.uzun { font-size: 20px; }
  }

  @media (max-width: 519px) {
    .baslik-cubugu.sureli { gap: 6px; }
    .sureli .marka { font-size: calc(var(--en) * .07); }
    .sureli .yemek-ara { padding-inline: 6px; gap: 4px; font-size: 14px; }
    .sureli .ust-eylemler :global(svg) { width: 16px; height: 16px; }
    .dakika { font-size: 13px; }
  }

  @media (max-width: 389px) {
    .sureli .yemek-ara :global(svg) { display: none; }
  }

  @media (max-width: 375px) {
    .yemek-ara { padding-inline: 13px; }
    .devam-zaman { font-size: 15px; }
    time { font-size: 13px; }
    .devam-eylemleri .dugme { font-size: 16px; }
  }

  @media (max-width: 359px) {
    .baslik-cubugu.sureli { gap: 4px; }
    .sureli .yemek-ara { font-size: 13px; padding-inline: 5px; }
    .dakika { font-size: 12px; }
  }

  @media (max-width: 344px) {
    .mutfak { --kenar: 13px; }
    .marka { font-size: 28px; }
    .yemek-ara { padding-inline: 8px; font-size: 14px; }
    .devam-eylemleri .dugme { font-size: 15px; gap: 5px; }
  }

  @media (min-width: 650px) {
    .giris {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(285px, 1fr));
    }
    .davet { grid-column: 1 / -1; justify-self: center; }
    .serit { grid-auto-columns: calc((100% - 33px) / 4); }
  }
</style>
