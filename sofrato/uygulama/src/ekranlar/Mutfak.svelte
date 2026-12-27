<script lang="ts">
  import SefSahnesi from "../tasarim/bilesenler/SefSahnesi.svelte";
  import AcilSef from "../tasarim/bilesenler/AcilSef.svelte";
  import { sofraOzeti, sofrayaGit } from "../cekirdek/sofra.svelte";
  import { sorBaslat } from "../cekirdek/sohbet.svelte";
  import AltMenu from "../tasarim/bilesenler/AltMenu.svelte";
  import DefterFoto from "../tasarim/bilesenler/DefterFoto.svelte";
  import { kayitAc } from "../cekirdek/defter.svelte";
  import { hizliSira, vitrinKapagi } from "../tasarim/vitrin";
  import { sefSuresi } from "../tasarim/sefSuresi";
  import { tarihBicimi } from "../dil/bicim";
  import servisKaresi from "../../../web/tarifler/adim/mercimek-corbasi-7.jpg";
  import { t } from "../dil/dil";
  import { okulOzeti } from "../cekirdek/okul.svelte";
  import { flushSync, onMount } from "svelte";
  import {
    CANLI_ESIK_SN,
    aboneMi,
    acilBaslat,
    davet,
    dersBaslat,
    defter,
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

  const tarih = tarihBicimi({ day: "numeric", month: "long", year: "numeric" });
  const sonYemekler = $derived(defter().slice(0, 3));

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

  // Aynı süre, iz ve tamamlanma koşulları bütün yarım yemekler için geçerli.
  function yarimTarif(id?: string | null) {
    const p = tarifBul(id);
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
      son: ilerleme.son
    };
  }
  const yarimlar = $derived(Object.keys(kayit.ilerleme)
    .map(yarimTarif)
    .filter((a) => a !== null)
    .sort((a, b) => b.son - a.son));
  const devam = $derived(yarimlar.find((a) => a.p.id === kayit.son_tarif) ?? yarimlar[0]);
  const devamKaresi = $derived(devam ? kareAl(devam.p.id) : null);
  const digerleri = $derived(yarimlar.filter((a) => a !== devam));

  // Tariflerim: bağlantıdan ya da fotoğraftan okutulan tariflerin hepsi.
  let okunanlar = $derived(okunanTarifler());
  // Favorilerim: en son eklenen başta, en çok 12 (hepsi Keşfet'te "Tümü" ile).
  let favoriListe = $derived(favoriTarifler().slice(0, 12));
  // Ana sayfada yalnız seçili raflar şerit olarak durur; bütün kategoriler Keşfet'te.
  const VITRIN = ["hizli", "viral", "ev", "okul"];
  const uygun = $derived(icerik.tarifler.filter((p) => p.id !== SERBEST && profileUyar(p)));
  const oneCikan = $derived(devam?.p ?? uygun[0]);
  const servisFotografi = $derived(oneCikan?.id === "mercimek-corbasi" && !devamKaresi);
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
            {#if yeniMi(p)}<span class="yeni">{t("Yeni")}</span>{/if}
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
  <header class="ust-cubuk baslik-cubugu">
    <h1 class="marka">Sofrat<span>o<svg
          viewBox="0 0 22 13"
          aria-hidden="true"
        >
          <path d="M9 12C2 12 0 7 1 2C7 2 10 5 9 12ZM10 12C10 5 15 1 22 1C21 8 17 12 10 12Z" />
        </svg></span>
    </h1>

    {#if dakika}
      <button class={["dakika", { bitti: (durum.kalan_sn ?? 0) < CANLI_ESIK_SN }]} aria-label={dakika} onclick={dakikaAc}>
        <Simge ad="saat" boyut={19} /><span class="sure">{dakika}</span>
      </button>
    {/if}
    <DilSecici sade />
  </header>

  <SefSahnesi dolapSayisi={malzemeler().length} {sorBaslat} />
  <AltMenu aktif="mutfak" />

  <div class="akis">
    <button class="yemek-ara" onclick={yemekAra}>
      <Simge ad="ara" /><span>{t("Yemek ara")}</span><Simge ad="ileri" boyut={20} />
    </button>
    {#if serbest}
      <button class="serbest" onclick={() => serbest && dersBaslat(serbest)}>
        <Simge ad="kamera" /><span>{t("Kendi yemeğimi pişireceğim")}</span><Simge ad="sag" boyut={17} />
      </button>
    {/if}

    {#if servisMesaji()}
      <div class="servis" role="status">
        <Simge ad="uyari" boyut={21} />
        <p>{servisMesaji()}</p>
        {#if planlaAcik()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
      </div>
    {/if}

    {#if oneCikan}
      {const p = $derived(oneCikan)}
      <section class={["vitrin", { devam: !!devam }]} aria-labelledby="vitrin-adi">
        <div class="raf-baslik">
          <h2 class="h2" id="vitrin-adi">{devam ? t("Kaldığın yer") : t("Keşfet")}</h2>
          {#if devam}<time datetime={new Date(devam.son).toISOString()}>{sonDers(devam.son, simdi)}</time>{/if}
        </div>
        <button class="tarife-bak" aria-label={t("Tarife bak") + ", " + p.baslik}
          aria-describedby={devam ? "devam-bilgisi" : undefined}
          onclick={() => git("tarif", p)}>
          <span class="devam-gorsel">
            <TarifGorsel tarif={p} kare={devamKaresi} kapak={servisFotografi ? servisKaresi : vitrinKapagi(p)} />
          </span>
          <span class="tarif-metin">
            <b class="uzun-ad">{p.baslik}</b>
            {#if devam}
              <small>{t("Adım {0}/{1}", devam.sira + 1, p.adimlar.length)}</small>
              <strong>{devam.adim.baslik}</strong>
              <span class="ilerleme">
                <Ilerleme toplam={p.adimlar.length} tamam={devam.tamam} simdi={devam.sira} />
              </span>
            {:else}
              {@render bilgi(p)}
              <span class="tarif-bagi">{t("Tarife bak")} <Simge ad="ileri" boyut={18} /></span>
            {/if}
          </span>
          {#if devam}<Simge ad="sag" boyut={18} />{/if}
        </button>
        {#if devam}
          <span class="okuyucu" id="devam-bilgisi">
            {t("Adım {0}/{1} · {2}", devam.sira + 1, p.adimlar.length, devam.adim.baslik)}.
            {t("{0} adımın {1} tanesi bitti", p.adimlar.length, devam.tamam.length)}
          </span>
          <button class="dugme" onclick={() => dersBaslat(p)}>
            <Simge ad="devam" />{t("Pişirmeye devam et")}
          </button>
        {/if}
      </section>
    {/if}

    {#if digerleri.length}
      <details class="yarimlar">
        <summary>{t("Diğer yarım tarifler")} ({digerleri.length})</summary>
        {#each digerleri as a (a.p.id)}
          <button class="dolap-kart" onclick={() => git("tarif", a.p)}>
            <span class="dolap-metin">
              <b>{a.p.baslik}</b><small>{t("Adım {0}/{1} · {2}", a.sira + 1, a.p.adimlar.length, a.adim.baslik)}</small>
            </span>
            <Simge ad="sag" />
          </button>
        {/each}
      </details>
    {/if}

    {#if sonYemekler.length}
      <section class="gecmis" aria-labelledby="son-yemekler">
        <div class="raf-baslik">
          <h2 class="h2" id="son-yemekler">{t("Pişirdiklerin")}</h2>
          <button class="bag" onclick={() => git("defter", null)}>{t("Tümü")}<Simge ad="sag" boyut={17} /></button>
        </div>
        {#each sonYemekler as k (k.id)}
          <button class="dolap-kart" onclick={() => kayitAc(k.id)}>
            <span class="defter-foto"><DefterFoto kayit={k} /></span>
            <span class="dolap-metin"><b>{k.baslik}</b><small>{tarih(k.zaman)}</small></span>
            <Simge ad="sag" />
          </button>
        {/each}
      </section>
    {/if}

    {#if bugunku.length}
      <section class="menu-kart" aria-labelledby="bugun">
        <div class="raf-baslik">
          <h2 class="h2" id="bugun">{t("Bugün menüde")}</h2>
          <span>{t("{0} yemek", bugunku.length)}</span>
        </div>
        <div class="yemekler">
          {#each bugunku as p, i}
            <button class="menu-ana" onclick={() => git("tarif", p)}>
              <span class="menu-gorsel"><TarifGorsel tarif={p} /></span>
              <span class="kart-isim uzun-ad">{p.baslik}</span><Simge ad="sag" boyut={17} />
              {#if i === 0 && bugunku.length > 1}
                <span class="okuyucu">{t("ve {0} yemek daha", bugunku.length - 1)}</span>
              {/if}
              {@render bilgi(p)}
            </button>
          {/each}
        </div>
        <button class="bag menu-alt" onclick={() => planaGit("menu")}>
          {t("Haftalık menüyü aç")}<Simge ad="ileri" boyut={17} />
        </button>
      </section>
    {/if}

    <div class="giris">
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

      {#if davetGoster}
        <button class="bag davet" onclick={() => panelAc("davet")}> {t("Davet kodun var mı?")} </button>
      {/if}
    </div>

    {#if serbest}<AcilSef baslat={acilBaslat} />{/if}
    <div class="giris">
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

    </div>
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
            <h2 class="h2" id="raf-favoriler">{t("Favorilerim")}</h2>
          </div>
          <button class="bag" onclick={favorilereGit}>{t("Tümü")}<Simge ad="sag" boyut={17} /></button>
        </div>
        {@render serit(favoriListe)}
      </section>
    {/if}

    {@render rafBolumu("hizli")}

    {@render rafBolumu("viral")}

    {#if kategoriler.length}
      <section class="raf kategoriler" aria-labelledby="raf-kategoriler">
        <div class="raf-baslik kategori-baslik">
          <h2 class="h2" id="raf-kategoriler">{t("Kategoriler")}</h2>
          <button class="bag" onclick={() => kesfeteGit(null)}>{t("Tümü")}<Simge ad="sag" boyut={17} /></button>
        </div>
        <ul class="kategori-izgara">
          {#each kategoriler as k (k.raf.id)}
            <li>
              <button class="kategori" onclick={() => kesfeteGit(k.raf.id)}>
                <span class="kategori-resim" style:--tarif={k.kapak?.renk || "var(--vurgu)"}>
                  {#if k.kapak}<TarifGorsel tarif={k.kapak} />{/if}
                  <span class="kategori-sayi">{t("{0} tarif", k.sayi)}</span>
                </span>
                <span class="kategori-ad uzun-ad">{k.raf.ad}</span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {@render rafBolumu("ev")}
    {@render rafBolumu("okul")}
  </div>
</div>

{#snippet bilgi(p: Tarif)}
  <span class="kart-bilgi">
    {#if p.sure_dk != null}<span><Simge ad="saat" boyut={16} />{t("{0} dk", p.sure_dk)}</span>{/if}
    {#if p.seviye}<span>{t(p.seviye)}</span>{/if}
  </span>
{/snippet}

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

      {#if grup.raf.alt}<p class="raf-alt">{grup.raf.alt}</p>{/if}
      {@render serit(grup.tarifler, okul)}
    </section>
  {/if}
{/snippet}

<style>
  .mutfak { padding-bottom: calc(var(--alt) + 24px); }
  .akis { max-width: 720px; margin-inline: auto; }
  .baslik-cubugu {
    gap: 6px;
    min-height: 0;
    padding: 9px 14px 9px var(--kenar);
    background: var(--espresso);
    color: var(--ters);
  }
  .marka {
    flex: none;
    direction: ltr;
    margin-inline-end: auto;
    font: 790 32px/1 var(--baslik);
    letter-spacing: -1.95px;
    white-space: nowrap;
  }
  :global([dir="rtl"]) .marka { margin-left: auto; margin-right: 0; }
  .marka span { position: relative; }
  .marka svg {
    position: absolute;
    top: -.04em;
    left: .06em;
    width: .47em;
    fill: var(--somon);
    transform: rotate(-14deg);
  }
  .dakika {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 0;
    padding: 4px 12px;
    border-radius: 24px;
    background: var(--baslik-dugme);
    color: var(--baslik-sure);
    font-size: 14px;
    font-weight: 720;
    line-height: 1.22;
    text-align: center;
  }
  .dakika.bitti { color: var(--somon); }
  .yemek-ara, .serbest, .tarif-bagi, .raf-baslik, .raf-isim,
  .devam-gorsel, .tarife-bak, .dolap-kart, .kart-bilgi, .kart-bilgi span {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .yemek-ara, .serbest {
    width: calc(100% - 2 * var(--kenar));
    margin-inline: var(--kenar);
    min-height: 48px;
    border-radius: 14px;
    padding: 8px 16px;
    font-size: 17px;
    font-weight: 720;
    line-height: 1.22;
    letter-spacing: -.35px;
  }
  .yemek-ara { margin-block: 15px 2px; background: var(--keten); }
  .serbest { padding-inline: 4px; color: var(--marka-yazi); font-size: 16px; }
  .yemek-ara span, .serbest span { flex: 1; min-width: 0; }
  .servis {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: 12px var(--kenar);
    padding: 15px;
    border-radius: 14px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
  }
  .vitrin, .menu-kart, .gecmis, .yarimlar, .raf { padding: 20px var(--kenar); }
  .devam { background: var(--keten); padding-top: 18px; margin-block: 9px 13px; }
  .devam + .menu-kart, .devam + .gecmis { padding-top: 9px; }
  .raf-baslik { justify-content: space-between; gap: 5px; margin-bottom: 10px; }
  .devam .raf-baslik { margin-bottom: 13px; }
  .raf-baslik > span, time, .okul-sayi {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 660;
    text-align: end;
  }
  time::first-letter { text-transform: uppercase; }
  .tarife-bak { width: 100%; gap: 13px; }
  .devam-gorsel, .defter-foto, .menu-gorsel, .kart-resim, .kategori-resim {
    display: block;
    overflow: hidden;
    border-radius: 15px;
  }
  .devam-gorsel { flex: 0 0 44%; height: 155px; }
  .devam .devam-gorsel { flex-basis: 30%; height: 105px; }
  .tarif-metin { flex: 1; min-width: 0; }
  .tarif-metin b { font: 700 23px/1.1 var(--baslik); }
  .devam b { font-size: 21px; font-weight: 680; line-height: 1.08; letter-spacing: -.7px; }
  .tarif-metin small { display: block; margin-top: 6px; color: var(--marka-yazi); font-size: 14px; font-weight: 750; }
  .tarif-metin strong { display: block; font-size: 15px; line-height: 1.3; }
  .tarif-bagi { margin-top: 16px; color: var(--marka-yazi); font-weight: 770; }
  .ilerleme { display: block; margin-top: 10px; }
  .ilerleme :global(.adimli i) { height: 7px; border-radius: 3px; }
  .ilerleme :global(.adimli i.simdi) { background: var(--adim-simdi); border: 0; }
  .devam .dugme { margin-top: 15px; }
  .yarimlar { padding-block: 4px; }
  summary { min-height: 44px; padding-block: 12px; color: var(--marka-yazi); font-weight: 720; cursor: pointer; }
  .yemekler, .kategori-izgara {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 13px;
  }
  .menu-ana {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px 4px;
    min-width: 0;
    padding-bottom: 6px;
  }
  .menu-gorsel { grid-column: 1/-1; height: 105px; }
  .menu-ana .kart-bilgi { grid-column: 1/-1; margin-top: 0; }
  .menu-ana > :global(svg), .dolap-kart :global(svg), .tarife-bak > :global(svg), .kart-bilgi :global(svg) { color: var(--marka-yazi); }
  .bag { font-weight: 720; text-decoration: none; }
  .giris { padding-inline: var(--kenar); }
  .dolap-kart { gap: 13px; width: 100%; min-height: 60px; padding: 11px 0; }
  .dolap-kart + .dolap-kart { border-top: 2px solid var(--cizgi); }
  .dolap-metin { flex: 1; min-width: 0; }
  .dolap-baslik, .dolap-metin b { font-size: 16.5px; font-weight: 770; line-height: 1.22; }
  .dolap-alt, .dolap-metin small, .raf-alt {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.42;
  }
  .dolap-ikon { flex: none; }
  .defter-foto { flex: 0 0 62px; height: 62px; }
  .raf { padding-block: 22px 10px; }
  .raf .bag { margin-block: -7px; gap: 2px; }
  .raf-alt { margin: -3px 0 12px; font-size: 15px; }
  .serit {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: calc((100% - 13px) / 2);
    gap: 13px;
    padding-block: 3px 8px;
    scroll-snap-type: x mandatory;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--marka-yazi) var(--saydam);
  }
  .kart-yeri { min-width: 0; scroll-snap-align: start; }
  .kart, .kategori { display: block; width: 100%; text-align: start; }
  .kart:focus-visible { outline-offset: -3px; }
  .kart-resim, .kategori-resim { position: relative; height: 130px; margin-bottom: 10px; }
  .kart-metin, .ders-no, .kart-isim, .kategori-ad { display: block; }
  .kart-isim, .kategori-ad { font: 660 19px/1.14 var(--baslik); letter-spacing: -.56px; }
  .ders-no { margin-bottom: 4px; color: var(--ikincil); font-size: 14px; }
  .kart-bilgi { flex-wrap: wrap; gap: 6px 11px; margin-top: 6px; font-size: 14px; color: var(--ikincil); font-weight: 660; }
  .kart-bilgi span { gap: 5px; }
  .yeni, .kategori-sayi {
    position: absolute;
    inset-inline-start: 7px;
    bottom: 7px;
    border-radius: 9px;
    padding: 4px 8px;
    background: var(--ters);
    color: var(--marka);
    font-size: 13px;
    font-weight: 790;
  }
  .kategori-sayi { background: var(--menu-zemin); color: var(--ters); font-size: 14px; }
  .kategori-resim { height: 124px; }
  .okul-ust, .tum-dersler { display: flex; align-items: center; gap: 6px; width: 100%; }
  .okul h2 { width: 100%; }
  .okul-sayi { margin-inline-start: auto; }
  .tum-dersler { height: 100%; justify-content: center; color: var(--marka-yazi); }
  @media (min-width: 620px) {
    .serit { grid-auto-columns: calc((100% - 39px) / 4); }
    .kategori-izgara { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (max-width: 349px) {
    .marka { font-size: 26px; }
    .dakika { padding-inline: 8px; font-size: 13px; }
    .baslik-cubugu { padding-inline: 12px; }
    .tarife-bak { gap: 9px; }
    .devam .devam-gorsel { flex-basis: 26%; height: 98px; }
  }
  @media (max-height: 690px) {
    .yemek-ara { min-height: 44px; margin-block: 9px 0; }
    .serbest { min-height: 44px; }
    .devam { margin-top: 1px; padding-block: 13px; }
    .devam .raf-baslik { margin-bottom: 10px; }
    .devam .devam-gorsel { height: 88px; }
    .devam b { font-size: 19px; }
    .devam .dugme { margin-top: 11px; min-height: 49px; }
  }
  @media (max-width: 349px) and (max-height: 599px) {
    .baslik-cubugu { padding-block: 4px; }
    .serbest { font-size: 15px; }
    .devam { padding: 9px 16px; }
    .devam .raf-baslik { margin-bottom: 7px; }
    .devam .devam-gorsel { height: 80px; }
    .devam b { font-size: 18px; }
    .tarif-metin small { margin-top: 2px; }
    .ilerleme { margin-top: 5px; }
    .devam .dugme { min-height: 46px; margin-top: 8px; padding-block: 10px; }
  }
</style>
