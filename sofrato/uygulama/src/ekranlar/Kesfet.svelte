<script lang="ts">
  import { onDestroy, tick } from "svelte";
  import { sorBaslat } from "../cekirdek/sohbet.svelte";
  import AltMenu from "../tasarim/bilesenler/AltMenu.svelte";
  import { aramaDurumu, aramaTarifi, sefOnerisiAcik } from "../cekirdek/dolap.svelte";
  import { t } from "../dil/dil";
  import {
    aktarimIste,
    aktarimOnayli,
    basaKaydir,
    desenler,
    favoriler,
    git,
    icerik,
    kaydirmaYeri,
    kesfet,
    kesfetProfil,
    profil,
    profileUyar
  } from "../cekirdek/uygulama.svelte";
  import { profilSuzer } from "../icerik/profil";
  import { eylemTusuMu } from "../cekirdek/yardimci";
  import {
    bosSecim,
    DIYETLER,
    rafOzetleri,
    secimVar,
    sefTarifiOner,
    SEVIYELER,
    SURELER,
    tarifAra
  } from "../icerik/kesfet";
  import { etiketAdi, yeniMi } from "../icerik/tipler";
  import { tarifFoto } from "../icerik/gorseller";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";

  type Tarif = (typeof icerik.tarifler)[number];

  let aramaAlani = $state<HTMLInputElement>();
  let suzgecSeridi = $state<HTMLDivElement>();

  const secili = $derived(secimVar(kesfet));

  const seciliRaf = $derived(
    icerik.raflar.find((raf) => raf.id === kesfet.raf)
  );

  // Mutfak profilinde diyet ya da kaçınılan malzeme varsa "Profilime uygun" süzgeci görünür (açık başlar).
  const profilVar = $derived(profilSuzer(profil()));
  const profilSuzgeci = $derived(profilVar && kesfetProfil.acik);
  const liste = $derived(profilSuzgeci ? icerik.tarifler.filter(profileUyar) : icerik.tarifler);
  const gizli = $derived(profilSuzgeci ? icerik.tarifler.length - liste.length : 0);

  const kategoriler = $derived(
    rafOzetleri(liste, icerik.raflar, (p) => !!tarifFoto(p))
  );

  // Seçim yokken de tarifAra: "Kendi yemeğin" listede yer almaz, sıra katalog sırası. Favori süzgecinde profil
  // süzgeci uygulanmaz: kullanıcının kendi seçtiği tarif gizlenmesin.
  const favoriSayisi = $derived(favoriler().length);
  const kayitli = $derived(profilSuzgeci ? desenler().filter(profileUyar) : desenler());
  const sonuclar = $derived(tarifAra(kesfet.favori ? icerik.tarifler : liste, icerik.raflar, kesfet, favoriler(), kayitli));
  const q = $derived(kesfet.sorgu.trim());
  const yazdirabilir = $derived(sefOnerisiAcik() && sefTarifiOner(q, sonuclar));
  let hata = $state("");
  let ayrildi = false;
  onDestroy(() => { ayrildi = true; });

  async function yazdir() {
    if (aramaDurumu.yaziyor || !yazdirabilir) return;
    if (!aktarimOnayli("yazi")) return aktarimIste("yazi", () => void yazdir());
    const baslik = q;
    hata = "";
    const sonuc = await aramaTarifi(baslik);
    if (ayrildi || q !== baslik) return;
    if (sonuc.tarif) git("tarif", sonuc.tarif);
    else hata = sonuc.neden ?? t("Tarif şu an hazırlanamadı. Bir daha dener misin?");
  }

  // Görünür şeritte daima iki tam seçim vardır. Sağdan sola düzende ileri yön de değişir.
  function seridiKaydir(yon: number) {
    if (!suzgecSeridi) return;
    const isaret = getComputedStyle(suzgecSeridi).direction === "rtl" ? -1 : 1;
    suzgecSeridi.scrollBy({ left: isaret * yon * (suzgecSeridi.clientWidth + 8) / 2 });
  }

  async function secimiGoster(dugme: HTMLButtonElement) {
    await tick();
    if (secili) dugme.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function profilSuzgeciDegistir() {
    kesfetProfil.acik = !kesfetProfil.acik;
    basaKaydir("kesfet");
  }

  function kategoriSec(id: string) {
    kesfet.raf = id;
    suzgecSeridi?.scrollTo({ left: 0, behavior: "instant" });
    basaKaydir("kesfet");
  }

  function kategoriKaldir() {
    kesfet.raf = null;
    basaKaydir("kesfet");
  }

  function aramayiTemizle() {
    kesfet.sorgu = "";
    aramaAlani?.focus({ preventScroll: true });
    basaKaydir("kesfet");
  }

  function temizle() {
    Object.assign(kesfet, bosSecim());
    suzgecSeridi?.scrollTo({ left: 0, behavior: "instant" });
    basaKaydir("kesfet");
  }

  function sureSec(dk: number) {
    kesfet.sure = kesfet.sure === dk ? null : dk;
    basaKaydir("kesfet");
  }

  function seviyeSec(seviye: string) {
    kesfet.seviye = kesfet.seviye === seviye ? null : seviye;
    basaKaydir("kesfet");
  }

  function favoriSec() {
    kesfet.favori = !kesfet.favori;
    basaKaydir("kesfet");
  }

  function diyetSec(diyet: string) {
    kesfet.diyet = kesfet.diyet === diyet ? null : diyet;
    basaKaydir("kesfet");
  }

  function diyetEtiketi(p: Tarif): string {
    if (p.diyet?.includes("vegan")) return etiketAdi("vegan");
    if (p.diyet?.includes("vejetaryen")) return etiketAdi("vejetaryen");
    return "";
  }
</script>

{#snippet sefDugmesi()}
  {#if yazdirabilir}
    <div class="yazdir">
      {#if sonuclar.length}<p>{t("Aradığın bu değil mi?")}</p>{/if}
      <button class="dugme" disabled={aramaDurumu.yaziyor} onclick={yazdir}>
        {aramaDurumu.yaziyor ? t("Şef tarifi yazıyor…") : t("“{0}” tarifini şefe yazdır", q)}
      </button>
      {#if hata}<p role="alert">{hata}</p>{/if}
    </div>
  {/if}
{/snippet}

{#snippet tarifSatiri(p: Tarif)}
  <button
    type="button"
    class="tarif-satiri"
    onclick={() => git("tarif", p)}
  >
    <span
      class="tarif-resim"
      style:--tarif={p.renk || "var(--vurgu)"}
    >
      <TarifGorsel tarif={p} />

      {#if yeniMi(p)}
        <span class="yeni">{t("Yeni")}</span>
      {/if}
    </span>

    <span class="tarif-metin">
      <span class="tarif-adi uzun-ad">{p.baslik}</span>

      {#if p.alt}
        <span class="tarif-alt">{p.alt}</span>
      {/if}

      {#if p.sure_dk || p.seviye || diyetEtiketi(p)}
        <span class="tarif-bilgi">
          {#if p.sure_dk}
            <span class="sure mono">
              <Simge ad="saat" boyut={15} kalinlik={1.9} /> {t("{0} dk", p.sure_dk)} </span>
          {/if}

          {#if p.sure_dk && p.seviye}
            <span class="nokta" aria-hidden="true">·</span>
          {/if}

          {#if p.seviye}
            <span>{t(p.seviye)}</span>
          {/if}

          {#if diyetEtiketi(p)}
            <span class="diyet-etiketi">{diyetEtiketi(p)}</span>
          {/if}
        </span>
      {/if}
    </span>
  </button>
{/snippet}

<div class="ekran kesfet" {@attach kaydirmaYeri("kesfet")}>
  <header class="ust-alan">
    <h1 class="h1">{t("Keşfet")}</h1>
    <button class="sef-sor" onclick={sorBaslat}><Simge ad="sesDalgasi" boyut={33} />{t("Şefe sor")}</button>
  </header>
  <AltMenu aktif="kesfet" />
  <div class="icerik">
    <div class="ust-icerik">
      <div class="arama">
        <input
          id="kesfet-arama"
          bind:this={aramaAlani}
          bind:value={kesfet.sorgu}
          type="search"
          aria-label={t("Tarif ya da malzeme ara")}
          placeholder={t("Tarif ya da malzeme ara")}
          enterkeyhint="search"
          autocomplete="off"
          maxlength={60}
          oninput={() => { hata = ""; basaKaydir("kesfet"); }}
          onkeydown={(event) => {
            if (eylemTusuMu(event)) {
              event.currentTarget.blur();
            }
          }}
        />

        {#if kesfet.sorgu}
          <button
            type="button"
            class="ikon-dugme arama-temizle"
            aria-label={t("Aramayı temizle")}
            onclick={aramayiTemizle}
          >
            <Simge ad="kapat" boyut={19} kalinlik={2} />
          </button>
        {:else}
          <button type="button" class="ikon-dugme arama-ac" aria-label={t("Ara")} onclick={() => aramaAlani?.focus()}>
            <Simge ad="ara" />
          </button>
        {/if}
      </div>

      <div class={["secimler", { serit: secili }]}>
        {#if secili}
          <button class="ikon-dugme" aria-label={t("Önceki")} onclick={() => seridiKaydir(-1)}><Simge ad="geri" /></button>
        {/if}
        <div
          class={["suzgecler", { profilli: profilVar }]}
          bind:this={suzgecSeridi}
          role="group"
          aria-label={t("Tarif süzgeçleri")}
        >
          <button
            type="button"
            class={["suzgec", "favori", { etkin: kesfet.favori }]}
            aria-pressed={kesfet.favori}
            onclick={favoriSec}
          >
            <span class="suzgec-ic">{t("Favorilerim")}</span>
          </button>
          {#if profilVar}
            <button
              type="button"
              class={["suzgec", { etkin: kesfetProfil.acik }]}
              aria-pressed={kesfetProfil.acik}
              aria-label={kesfetProfil.acik && gizli ? t("Profilime uygun: profiline uymayan {0} tarif gizli", gizli) : t("Profilime uygun")}
              onclick={profilSuzgeciDegistir}
            >
              <span class="suzgec-ic">{t("Profilime uygun")}</span>
            </button>
          {/if}

          {#if kesfet.raf}
            <button
              type="button"
              class="suzgec etkin"
              aria-label={t("{0} seçimini kaldır", seciliRaf?.ad ?? t("Kategori"))}
              aria-pressed="true"
              onclick={kategoriKaldir}
            >
              <span class="suzgec-ic">
                {seciliRaf?.ad ?? t("Kategori")}
                <Simge ad="kapat" boyut={15} kalinlik={2.2} />
              </span>
            </button>
          {/if}

          {#each SURELER as sure (sure.dk)}
            <button
              type="button"
              class={["suzgec", { etkin: kesfet.sure === sure.dk }]}
              aria-pressed={kesfet.sure === sure.dk}
              onclick={(e) => { sureSec(sure.dk); void secimiGoster(e.currentTarget); }}
            >
              <span class="suzgec-ic">
                {sure.ad}
              </span>
            </button>
          {/each}

          {#each SEVIYELER as seviye (seviye)}
            <button
              type="button"
              class={["suzgec", { etkin: kesfet.seviye === seviye }]}
              aria-pressed={kesfet.seviye === seviye}
              onclick={(e) => { seviyeSec(seviye); void secimiGoster(e.currentTarget); }}
            >
              <span class="suzgec-ic">{t(seviye)}</span>
            </button>
          {/each}

          {#each DIYETLER as diyet (diyet)}
            <button
              type="button"
              class={["suzgec", { etkin: kesfet.diyet === diyet }]}
              aria-pressed={kesfet.diyet === diyet}
              onclick={(e) => { diyetSec(diyet); void secimiGoster(e.currentTarget); }}
            >
              <span class="suzgec-ic">{etiketAdi(diyet)}</span>
            </button>
          {/each}
        </div>
        {#if secili}
          <button class="ikon-dugme" aria-label={t("Sonraki")} onclick={() => seridiKaydir(1)}><Simge ad="sag" /></button>
        {/if}
      </div>
    </div>

    <main class="govde">
      {#if !secili}
        <section class="kategoriler" aria-labelledby="kategori-baslik">
          <h2 class="h2" id="kategori-baslik">{t("Kategoriler")}</h2>

          <div class="kategori-izgara">
            {#each kategoriler as ozet (ozet.raf.id)}
              <button
                type="button"
                class={["kategori", { bos: ozet.sayi === 0 }]}
                disabled={ozet.sayi === 0}
                onclick={() => (ozet.raf.id === "okul" ? git("okul", null) : kategoriSec(ozet.raf.id))}
              >
                {#if ozet.sayi > 0}
                  <span
                    class="kategori-resim"
                    style:--tarif={ozet.kapak?.renk || "var(--vurgu)"}
                  >
                    {#if ozet.kapak}
                      <TarifGorsel tarif={ozet.kapak} />
                    {:else}
                      <span class="kapak-yok">
                        <Simge ad="mutfak" boyut={34} kalinlik={1.5} />
                      </span>
                    {/if}

                    {#if ozet.raf.id === "okul"}
                      <span class="okul-simge" aria-hidden="true">
                        <Simge ad="sef" boyut={19} kalinlik={1.8} />
                      </span>
                    {/if}
                    <span class="kategori-sayi mono">{t("{0} tarif", ozet.sayi)}</span>
                  </span>

                  <span class="kategori-metin">
                    <span class="kategori-adi uzun-ad">{ozet.raf.ad}</span>
                    {#if ozet.raf.alt}<small>{ozet.raf.alt}</small>{/if}
                  </span>
                {:else}
                  <span class="kategori-adi uzun-ad">{ozet.raf.ad}</span>
                  <span class="yakinda">{t("Yakında")}</span>
                {/if}
              </button>
            {/each}
          </div>
        </section>
      {/if}

      <section class="sonuclar" aria-labelledby="sonuc-baslik">
        <div class={["sonuc-ust", { sakli: !sonuclar.length && yazdirabilir }]}>
          <div class="sonuc-baslik-satiri">
            <h2 class="h2" id="sonuc-baslik">
              {#if seciliRaf}
                {seciliRaf.ad}
              {:else if kesfet.favori && !kesfet.sorgu.trim()} {t("Favorilerim")}
              {:else if secili} {t("Sonuçlar")} {:else} {t("Bütün tarifler")} {/if}
            </h2>

            {#if secili && sonuclar.length > 0}
              <button
                type="button"
                class="bag temizle"
                onclick={temizle}
              > {t("Temizle")} </button>
            {/if}
          </div>

          {#if seciliRaf?.alt}
            <p class="raf-alt">{seciliRaf.alt}</p>
          {/if}

          <p class="sonuc-sayi mono" aria-live="polite" aria-atomic="true"> {t("{0} tarif", sonuclar.length)} </p>
        </div>

        {#if sonuclar.length > 0}
          <div class="tarifler">
            {#each sonuclar as p (p.id)}
              {@render tarifSatiri(p)}
            {/each}
          </div>
          {@render sefDugmesi()}
        {:else}
          <div class={["bos-sonuc", { yazdirmali: yazdirabilir }]}>
            {#if !yazdirabilir}<svg
              class="bos-cizim"
              viewBox="0 0 120 94"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M19 48h63c0 17-13 29-31.5 29S19 65 19 48Z"
                fill="var(--keten)"
              />
              <path d="M15 48h71M36 77h29M28 83h46" />
              <path d="M34 39c-7-8 6-11 0-20M49 39c-7-8 6-12 0-23" />
              <circle
                cx="78"
                cy="32"
                r="19"
                fill="var(--kagit)"
                stroke="var(--vurgu-yazi)"
                stroke-width="2.4"
              />
              <path
                d="m92 46 14 14c3 3 7-1 4-4L96 42"
                stroke="var(--vurgu-yazi)"
                stroke-width="2.4"
              />
              <path
                d="M70 32h16"
                stroke="var(--vurgu-yazi)"
                stroke-width="2.4"
              />
              <path d="M17 28h8M21 24v8M99 12h7M102.5 8.5v7" />
            </svg>{/if}

            {#if kesfet.favori && !favoriSayisi}
              <h3 class="h3">{t("Henüz favorin yok.")}</h3>
              <p class="bos-alt">{t("Beğendiğin bir tarifte \"Favorilere ekle\"ye dokun; burada ve Mutfak'ta dursun.")}</p>
            {:else}
              <h3 class="h3">{t("Bu aramaya uyan tarif yok.")}</h3>
            {/if}

            {@render sefDugmesi()}

            <button
              type="button"
              class="dugme ikincil orta"
              onclick={temizle}
            > {t("Süzgeçleri temizle")} </button>

            <button
              type="button"
              class="bag dolap-bagi"
              onclick={() => git("dolap")}
            > {t("Elindekilerle ne pişirebileceğini Dolap'a sor")} </button>
          </div>
        {/if}
      </section>
    </main>
  </div>
</div>

<style>
  .kesfet { padding-bottom: calc(var(--alt) + 24px); }
  .icerik { max-width: 720px; margin-inline: auto; }
  .ust-alan {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 23px var(--kenar) 17px;
    background: var(--menu-zemin);
    color: var(--ters);
  }
  .ust-alan h1 { font-size: 36px; min-width: 0; }
  .sef-sor {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    max-width: 55%;
    min-width: 0;
    padding: 4px 12px;
    background: var(--baslik-dugme);
    color: var(--baslik-sure);
    font-size: 15px;
    font-weight: 720;
    border-radius: 24px;
    text-align: center;
    line-height: 1.22;
  }
  .ust-icerik { padding: 20px var(--kenar) 2px; }
  .arama {
    display: flex;
    min-height: 54px;
    align-items: center;
    padding: 3px 6px;
    padding-inline-start: 14px;
    border-radius: 14px;
    background: var(--keten);
  }
  .arama:focus-within { outline: 2px solid var(--odak); }
  .arama input {
    width: 0;
    min-width: 0;
    min-height: 44px;
    flex: 1;
    padding: 0;
    border: 0;
    outline: none;
    appearance: none;
    background: var(--saydam);
    font-size: 16px;
  }
  .arama input::placeholder { color: var(--ikincil); opacity: 1; }
  .arama input::-webkit-search-cancel-button { display: none; }
  .ust-icerik .ikon-dugme {
    background: var(--sef-satiri);
    border-radius: 12px;
    color: var(--marka-yazi);
  }
  .secimler { margin-top: 12px; }
  .suzgecler {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 7px;
  }
  .suzgec {
    grid-column: span 2;
    display: flex;
    justify-content: center;
    align-items: center;
    min-width: 0;
    padding: 7px 2px;
    border-radius: 12px;
    background: var(--keten);
    font-size: 14px;
    font-weight: 720;
    line-height: 1.2;
    letter-spacing: -.18px;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .suzgec-ic { display: flex; align-items: center; gap: 4px; min-width: 0; }
  .suzgec.etkin { background: var(--murekkep); color: var(--kagit); }
  .suzgecler:not(.profilli) .suzgec:nth-last-child(-n+2) { grid-column: span 3; }
  .serit { display: flex; gap: 8px; align-items: center; }
  .serit .suzgecler {
    display: flex;
    flex: 1;
    min-width: 0;
    gap: 8px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }
  .serit .suzgecler::-webkit-scrollbar { display: none; }
  .serit .suzgec {
    flex: 0 0 calc((100% - 8px) / 2);
    scroll-snap-align: start;
    padding-inline: 5px;
  }
  .serit .suzgec:focus-visible { outline-offset: -3px; }
  .govde { padding: 23px var(--kenar) 0; }
  .kategoriler + .sonuclar { margin-top: 34px; }
  .kategori-izgara {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 13px;
    margin-top: 10px;
  }
  .kategori {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    border-radius: 16px;
    text-align: start;
  }
  .kategori-resim, .tarif-resim {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    height: 124px;
    border-radius: 15px;
    background: var(--tarif);
  }
  .kapak-yok { display: grid; height: 100%; place-items: center; background: var(--porselen); color: var(--marka-yazi); }
  .okul-simge {
    position: absolute;
    top: 8px;
    inset-inline-start: 8px;
    display: grid;
    width: 32px;
    height: 32px;
    place-items: center;
    border-radius: 50%;
    background: var(--kagit);
    color: var(--marka-yazi);
  }
  .kategori-adi, .tarif-adi { display: block; font: 660 19px/1.14 var(--baslik); letter-spacing: -.56px; }
  .kategori-metin { min-width: 0; }
  .kategori-metin small { display: block; margin-top: 5px; font-size: 14px; font-weight: 540; line-height: 1.42; color: var(--ikincil); }
  .kategori:first-child:not(.bos) {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: minmax(0, 1.04fr) minmax(0, 1fr);
    gap: 15px;
    align-items: center;
    overflow: hidden;
    background: var(--sef-satiri);
  }
  .kategori:first-child .kategori-resim { height: 145px; border-radius: 0; }
  .kategori:first-child .kategori-metin { padding-block: 10px; padding-inline-end: 12px; }
  .kategori:first-child .kategori-adi { font-size: 24px; letter-spacing: -.8px; }
  .kategori:first-child small { color: var(--murekkep); font-size: 15px; }
  .kategori-sayi, .yeni {
    position: absolute;
    inset-inline-start: 7px;
    bottom: 7px;
    padding: 5px 8px;
    border-radius: 9px;
    background: var(--menu-zemin);
    color: var(--ters);
    font-size: 14px;
    font-weight: 730;
    line-height: 1.22;
  }
  .yeni { padding-block: 4px; color: var(--marka); background: var(--ters); font-size: 13px; font-weight: 790; }
  .kategori.bos { min-height: 124px; justify-content: space-between; padding: 15px; background: var(--keten); color: var(--ikincil); }
  .yakinda { font-size: 14px; font-weight: 650; }
  .sonuc-ust { margin-bottom: 5px; }
  .sonuc-baslik-satiri { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .temizle { flex-shrink: 0; margin-block: -6px; max-width: 48%; text-decoration: none; }
  .raf-alt { margin-top: 6px; color: var(--ikincil); font-size: 15px; line-height: 1.42; }
  .sonuc-sayi { margin-top: 8px; color: var(--marka-yazi); font-size: 15px; font-weight: 710; }
  .tarif-satiri { display: flex; width: 100%; align-items: center; gap: 13px; padding: 11px 0; text-align: start; }
  .tarif-satiri + .tarif-satiri { border-top: 2px solid var(--cizgi); }
  .tarif-resim { flex: 0 0 102px; height: 114px; }
  .tarif-metin { flex: 1; min-width: 0; }
  .tarif-alt { display: block; color: var(--ikincil); font-size: 14px; margin-top: 3px; line-height: 1.42; }
  .tarif-bilgi, .sure { display: flex; align-items: center; gap: 4px; }
  .tarif-bilgi { flex-wrap: wrap; margin-top: 6px; color: var(--ikincil); font-size: 14px; font-weight: 660; }
  .sure :global(svg), .diyet-etiketi { color: var(--marka-yazi); }
  .diyet-etiketi { margin-inline-start: 5px; }
  .yazdir { display: grid; width: 100%; gap: 12px; text-align: center; }
  .tarifler + .yazdir { margin-top: 24px; }
  .yazdir [role="alert"] { color: var(--tehlike); }
  .bos-sonuc { display: flex; flex-direction: column; align-items: center; gap: 17px; padding: 28px 0 12px; text-align: center; }
  .sonuc-ust.sakli { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .bos-sonuc.yazdirmali { gap: 12px; padding-top: 0; }
  .bos-cizim { width: 112px; height: auto; color: var(--ikincil); }
  .bos-alt { max-width: 290px; color: var(--ikincil); font-size: 15px; line-height: 1.45; }
  .bos-sonuc .dugme { min-height: 50px; font-size: 16px; }
  .dolap-bagi { max-width: 280px; padding: 2px 8px; line-height: 1.5; text-align: center; }
  @media (max-width: 375px) {
    .suzgec { font-size: 13.5px; }
    .ust-alan h1 { font-size: 31px; }
  }
  @media (max-width: 349px) {
    .suzgec { font-size: 13px; }
    .tarif-resim { flex-basis: 86px; height: 98px; }
    .kategori:first-child .kategori-adi { font-size: 21px; }
  }
</style>
