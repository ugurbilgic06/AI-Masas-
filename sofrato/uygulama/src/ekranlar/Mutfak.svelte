<script lang="ts">
  import SefSahnesi from "../tasarim/bilesenler/SefSahnesi.svelte";
  import AcilSef from "../tasarim/bilesenler/AcilSef.svelte";
  import { sofraOzeti, sofrayaGit } from "../cekirdek/sofra.svelte";
  import { sorBaslat } from "../cekirdek/sohbet.svelte";
  import { sefBul } from "../icerik/sefler";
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
    ui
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

  let abone = $derived(aboneMi());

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

  let dakika = $derived.by(() => {
    const kalan = durum.kalan_sn;
    if (kalan === null) return null;
    const dk = kalan < 15 ? 0 : Math.ceil(kalan / 60);
    const kisa = t("{0} dk", dk);
    if (kalan < 15 && !abone) return { uzun: t("Deneme bitti"), kisa };
    // Satın alınmış ek dakika varsa süre ne yalnız bu ayın ne de denemenin.
    if ((durum.paket_sn ?? 0) > 0) return { uzun: kisa, kisa };
    return { uzun: abone ? t("{0} dk bu ay", dk) : t("{0} dk deneme", dk), kisa };
  });

  // Uzun yazı başlığa sığmıyorsa düğmede yalnız dakika yazar ("45 min"); tam yazı erişilebilir adda kalır.
  let sureKisa = $state(false);
  function sureSigdir(el: HTMLElement) {
    const cubuk = el.closest("header")!;
    const [marka, hesap, yazi, olcu] = [".marka", ".hesap", ".sure", ".sure-olcusu"].map((x) => cubuk.querySelector<HTMLElement>(x)!);
    const izle = new ResizeObserver(() => {
      const b = getComputedStyle(cubuk);
      const bosluk = [b.paddingLeft, b.paddingRight, b.columnGap].reduce((a, x) => a + (parseFloat(x) || 0), 0);
      const kalan = cubuk.clientWidth - bosluk - marka.offsetWidth - hesap.offsetWidth;
      sureKisa = olcu.offsetWidth - yazi.offsetWidth > kalan;
    });
    for (const x of [cubuk, marka, olcu]) izle.observe(x);
    return () => izle.disconnect();
  }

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
  const VITRIN = ["viral", "hizli", "ev", "okul"];
  const okulDurumu = $derived(okulOzeti());
  const siradakiler = $derived(okulDurumu.dersler
    .filter((d) => d.durum !== "bitti" && profileUyar(d.tarif))
    .sort((a, b) => Number(b.durum === "yarim") - Number(a.durum === "yarim"))
    .slice(0, 3)
    .map((d) => d.tarif));
  let raflar = $derived.by(() => {
    // Mutfak profiline uymayanlar (kaçınılan malzeme, diyet) vitrine çıkmaz; Keşfet'te hepsi görülebilir.
    const tarifler = icerik.tarifler.filter((p) => p.id !== SERBEST && profileUyar(p));
    return VITRIN.map((id) => icerik.raflar.find((r) => r.id === id))
      .filter((raf) => !!raf)
      .map((raf) => ({
        raf,
        // Yeni eklenenler (Yeni rozetli) şeridin başına; kendi aralarında katalog sırası korunur.
        tarifler: raf.id === "okul" ? siradakiler : tarifler
          .filter((p) => raftaMi(p, raf.id))
          .sort((a, b) => Number(yeniMi(b)) - Number(yeniMi(a)))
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

  function bilgi(p: Tarif) {
    const bilgiler: string[] = [];
    if (p.sure_dk) bilgiler.push(t("{0} dk", p.sure_dk));
    if (p.seviye) bilgiler.push(t(p.seviye));
    if (!bilgiler.length && p.adimlar.length) {
      bilgiler.push(t("{0} adım", p.adimlar.length));
    }
    return bilgiler.join(" · ");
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
          <span class="kart-resim">
            <TarifGorsel tarif={p} kare={p.desen ? kareAl(p.id) : null} />
            {#if yeniMi(p)}
              <span class="yeni">{t("Yeni")}</span>
            {/if}
          </span>

          <span class="kart-metin">
            {#if okul}
              <span class="ders-no mono"> {t("Ders {0}", String(dersSirasi(p.id) || i + 1).padStart(2, "0"))} </span>
            {/if}
            <span class="kart-isim uzun-ad">{p.baslik}</span>
            {#if bilgi(p)}
              <span class="kart-bilgi mono">
                {#if p.sure_dk}
                  <Simge ad="saat" boyut={15} />
                {/if}
                {bilgi(p)}
              </span>
            {/if}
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

    <div class="hesap">
      <DilSecici />
      {#if dakika !== null}
        <button
          class={["dakika", { bitti: (durum.kalan_sn ?? 0) < 15 }]}
          aria-label={dakika.uzun}
          {@attach sureSigdir}
          onclick={dakikaAc}
        >
          <Simge ad="saat" boyut={16} kalinlik={2} />
          <span class="mono sure">{sureKisa ? dakika.kisa : dakika.uzun}</span>
          <span class="mono sure-olcusu" aria-hidden="true">{dakika.uzun}</span>
        </button>
      {/if}
    </div>
  </header>

  <div class="giris">
    {#if servisMesaji()}
      <div class="servis" role="status">
        <Simge ad="uyari" boyut={21} />
        <p>{servisMesaji()}</p>
        {#if planlaAcik()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
      </div>
    {/if}

    <button class="yemek-ara" onclick={yemekAra}>
      <Simge ad="ara" boyut={22} kalinlik={1.8} />
      {t("Yemek ara")}
    </button>

    {#if devam}
      {const a = $derived(devam)}
      <section
        class="devam"
        style:--tarif={a.p.renk || "var(--vurgu)"}
        aria-label={t("Kaldığın yer")}
      >
        <div class="devam-bilgi">
          <div class="devam-gorsel">
            <TarifGorsel tarif={a.p} kare={a.kare} />
          </div>
          <div class="devam-metin">
            <div class="devam-zaman">
              <span>{t("Kaldığın yer")}</span>
              <span>{sonDers(a.son)}</span>
            </div>
            <h2 class="h3">{a.p.baslik}</h2>
            <p> {t("Adım {0}/{1} · {2}", a.sira + 1, a.p.adimlar.length, a.adim.baslik)} </p>
          </div>
        </div>

        <div class="ilerleme">
          <Ilerleme
            toplam={a.p.adimlar.length}
            tamam={a.tamam}
            simdi={a.sira}
          />
        </div>

        <div class="devam-eylemleri">
          <button
            class="dugme"
            onclick={() => dersBaslat(a.p)}
          > {t("Pişirmeye devam et")} </button>
          <button
            class="dugme ince orta"
            onclick={() => git("tarif", a.p)}
          > {t("Tarife bak")} </button>
        </div>
      </section>
    {/if}

    <!-- Şef ön planda: Şefe sor (sesle ne pişireceğini seçme) ve kendi yemeğini şefle pişirme -->
    <SefSahnesi
      sef={sefBul(kayit.ayar.sef)}
      dolapSayisi={malzemeler().length}
      {sorBaslat}
      serbestBaslat={() => serbest && dersBaslat(serbest)}
    />

    {#if serbest}
      <!-- Acil şef: tuzu kaçtı, dibi tuttu... tek dokunuşla 3 dakikalık kurtarma -->
      <AcilSef baslat={acilBaslat} />
    {/if}

    {#if desenAcik()}
      <!-- Gördüğünü pişir: bağlantıdan, yemek ya da tarif fotoğrafından şefle pişirme -->
      <button class="gor-kart" onclick={() => git("desen", null)}>
        <span class="gor-metin">
          <span class="gor-baslik">{t("Gördüğünü pişir")}</span>
          <span class="gor-alt">{t("TikTok, YouTube ya da Instagram'daki tarifi getir, şefle pişir.")}</span>
          <span class="gor-kaynaklar" aria-hidden="true">
            <span>TikTok</span><span>YouTube</span><span>Instagram</span>
          </span>
        </span>
        <svg class="gor-cizim" viewBox="0 0 96 112" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <g transform="rotate(-8 48 58)">
            <rect x="24" y="14" width="48" height="86" rx="9" />
            <path d="M42 22h12" />
            <path class="oynat" d="M42 48v20l17-10z" />
          </g>
          <g class="kivilcim">
            <path d="M80 22c-5-5 3-9-2-15" />
            <path d="M88 34c-4-4 3-7-1-12" />
            <path d="M12 72c4 3 0 8 5 11" />
          </g>
        </svg>
      </button>
    {/if}

    {#if bugunku.length}
      {const p = $derived(bugunku[0])}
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
    {:else}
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

  {#each raflar as grup, sira (grup.raf.id)}
    {const okul = $derived(grup.raf.id === "okul")}
    {#if sira === 1 && kategoriler.length}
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
    <section
      class={["raf", { okul }]}
      aria-labelledby={"raf-" + grup.raf.id}
    >
      <div class="raf-baslik">
        {#if okul}
          <h2 id={"raf-" + grup.raf.id}>
            <button class="kategori-baslik okul-ust" onclick={() => git("okul", null)}>
              <span class="raf-isim h2"><Simge ad="sef" boyut={28} kalinlik={1.5} />{grup.raf.ad}</span>
              <span class="okul-sayi mono">{t("{0}/{1} ders", okulDurumu.biten, okulDurumu.toplam)}</span>
              <Simge ad="sag" boyut={22} />
            </button>
          </h2>
        {:else}
          <div class="raf-isim">
            <h2 class="h2" id={"raf-" + grup.raf.id}>{grup.raf.ad}</h2>
          </div>
        {/if}
        {#if grup.raf.alt}
          <p>{grup.raf.alt}</p>
        {/if}
      </div>

      {@render serit(grup.tarifler, okul)}
    </section>
  {/each}
</div>

<style>
  .mutfak {
    padding-bottom: calc(var(--menu) + 24px);
  }

  .baslik-cubugu {
    min-height: 79px;
    gap: 8px;
    padding-top: 12px;
    padding-inline-end: calc(var(--kenar) - 8px);
    padding-bottom: 13px;
  }

  .marka {
    flex-shrink: 0;
    direction: ltr; /* yaprak sağdan sola yazıda da son harfin üstünde dursun */
    padding-bottom: 4px;
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: clamp(32px, calc(var(--en) * .092), 42px);
    font-weight: 630;
    font-optical-sizing: auto;
    line-height: 1;
    letter-spacing: -0.07em;
  }

  .marka span {
    position: relative;
  }

  .marka svg {
    position: absolute;
    top: 0.04em;
    right: -0.075em;
    width: 0.39em;
    fill: var(--marka);
    transform: rotate(-10deg);
  }

  .hesap,
  .dakika {
    display: flex;
    align-items: center;
  }

  .hesap {
    gap: 3px;
  }

  .dakika {
    position: relative;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 12px;
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 680;
    white-space: nowrap;
  }

  .dakika::before {
    position: absolute;
    z-index: 0;
    inset: 5px 0;
    border-radius: 30px;
    background: var(--vurgu-zemin);
    content: "";
  }

  .dakika :global(svg),
  .dakika span {
    position: relative;
  }

  .dakika .sure-olcusu {
    position: absolute;
    inset-inline-end: 0;
    visibility: hidden;
  }

  .dakika.bitti {
    color: var(--tehlike);
  }

  .giris {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 0 var(--kenar);
  }

  .yemek-ara {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 54px;
    padding: 8px 15px;
    border: 1px solid var(--cizgi);
    border-radius: 15px;
    background: var(--beyaz);
    color: var(--ikincil);
    font-size: 16px;
    font-weight: 500;
  }

  .servis {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
    font-weight: 540;
  }

  .devam {
    padding: 16px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
  }

  .devam-bilgi {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .devam-gorsel {
    flex: 0 0 72px;
    width: 72px;
    height: 82px;
    overflow: hidden;
    border-radius: 10px;
  }

  .devam-metin {
    flex: 1;
    min-width: 0;
  }

  .devam-zaman {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 8px;
    margin-bottom: 4px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 520;
  }

  .devam-zaman span:first-child {
    color: var(--vurgu-yazi);
    font-weight: 730;
  }

  .devam-metin h2 {
    overflow-wrap: anywhere;
  }

  .devam-metin p {
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
  }

  .ilerleme {
    margin: 16px 0;
  }

  .devam-eylemleri {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .devam-eylemleri .dugme:first-child {
    flex: 1;
    min-height: 54px;
    padding: 12px;
    font-size: 16px;
  }

  .devam-eylemleri .ince {
    padding: 8px;
    white-space: nowrap;
  }

  .gor-kart {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 132px;
    padding: 18px 16px 18px 18px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--porselen);
    color: var(--murekkep);
    text-align: start;
  }

  .gor-metin {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .gor-baslik {
    font-family: var(--baslik);
    font-size: clamp(21px, calc(var(--en) * .056), 27px);
    font-weight: 560;
    line-height: 1.1;
    letter-spacing: -0.03em;
  }

  .gor-alt {
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.35;
    text-wrap: pretty;
  }

  .gor-kaynaklar {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 12px;
  }

  .gor-kaynaklar span {
    padding: 3px 8px;
    border: 1px solid var(--cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 11.5px;
    font-weight: 680;
  }

  .gor-cizim {
    flex: none;
    width: 64px;
    height: 80px;
    stroke: var(--murekkep);
    stroke-width: 2;
  }

  .gor-cizim .oynat {
    fill: var(--vurgu);
    stroke: var(--vurgu);
  }

  .gor-cizim .kivilcim {
    stroke: var(--vurgu);
  }

  .davet {
    align-self: center;
    margin: -7px 0 -10px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 560;
  }

  .raf {
    margin-top: 31px;
  }

  .raf-baslik {
    padding: 0 var(--kenar);
  }

  .raf-isim {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .raf-baslik p {
    margin-top: 5px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.4;
  }

  .serit {
    display: flex;
    align-items: stretch;
    gap: 14px;
    overflow-x: auto;
    padding: 15px var(--kenar) 5px;
    scroll-padding-inline: var(--kenar);
    scroll-snap-type: x proximity;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .serit::-webkit-scrollbar {
    display: none;
  }

  .kart-yeri {
    flex: 0 0 clamp(148px, calc(var(--en) * .435), 222px);
    min-width: 0;
    scroll-snap-align: start;
  }

  .kart {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    height: 100%;
    border-radius: 13px;
  }

  .kart-resim {
    position: relative;
    display: block;
    width: 100%;
    overflow: hidden;
    aspect-ratio: 1.22;
    border-radius: 13px;
    background: var(--tarif);
  }

  .yeni {
    position: absolute;
    top: 9px;
    inset-inline-start: 9px;
    padding: 4px 9px;
    border-radius: 20px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 12px;
    font-weight: 750;
    line-height: 1.25;
  }

  .kart-metin {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    min-width: 0;
    padding: 11px 2px 0;
  }

  .kart-isim {
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 540;
    line-height: 1.18;
    letter-spacing: -0.027em;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }

  .kart-bilgi {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 530;
    line-height: 1.4;
  }

  .okul {
    padding: 25px 0 20px;
    background: var(--murekkep);
    color: var(--porselen);
  }

  .okul .raf-isim {
    color: var(--porselen);
  }

  .okul .raf-baslik p {
    color: var(--kamera-ikincil);
  }

  .okul .okul-ust {
    width: 100%;
    min-height: 48px;
    align-items: center;
    text-align: start;
    color: var(--kamera-vurgu);
  }

  .okul-sayi {
    margin-inline-start: auto;
    font-size: 14px;
  }

  .okul .tum-dersler {
    justify-content: center;
  }

  .okul .kart-yeri {
    flex-basis: clamp(260px, calc(var(--en) * .78), 365px);
  }

  .okul .kart {
    flex-direction: row;
    align-items: center;
    gap: 14px;
    min-height: 124px;
    padding: 14px;
    background: var(--kagit);
    color: var(--murekkep);
    --odak: var(--kamera-vurgu);
  }

  .okul .kart-resim {
    flex: 0 0 86px;
    width: 86px;
    aspect-ratio: 0.9;
    border-radius: 9px;
  }

  .okul .kart-metin {
    padding: 0;
  }

  .okul .kart-isim {
    font-size: 19px;
  }

  .okul .yeni {
    top: 5px;
    inset-inline-start: 5px;
    padding: 3px 6px;
    font-size: 11px;
  }

  .ders-no {
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 720;
  }

  .dolap-kart {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 76px;
    padding: 14px 16px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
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
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: var(--vurgu-zemin);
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
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 560;
    line-height: 1.2;
    letter-spacing: -0.025em;
  }

  .dolap-alt {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
  }

  .kategori-baslik {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .favoriler .kategori-baslik {
    align-items: center;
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
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 18px 14px;
    padding: 15px var(--kenar) 0;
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
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 550;
    line-height: 1.2;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }

  .kategori-sayi {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 560;
  }

  @media (max-width: 355px) {
    .baslik-cubugu {
      gap: 4px;
    }

    .marka {
      font-size: 29px;
    }

    .dakika {
      gap: 4px;
      padding: 0 8px;
      font-size: 12px;
    }






    .devam-eylemleri {
      flex-direction: column;
      gap: 0;
    }

    .devam-eylemleri .dugme:first-child {
      flex: none;
    }
  }

  @media (min-width: 650px) {
    .giris {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(285px, 1fr));
    }

    .servis,
    .davet {
      grid-column: 1 / -1;
    }

    .davet {
      justify-self: center;
    }


    .raf {
      margin-top: 38px;
    }

    .serit {
      gap: 18px;
    }
  }
</style>
