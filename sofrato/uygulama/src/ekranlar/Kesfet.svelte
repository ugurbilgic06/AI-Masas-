<script lang="ts">
  import { onDestroy } from "svelte";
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
  <div class="icerik">
    <header class="ust-alan">
      <div class="ust-icerik">
        <h1 class="h1">{t("Keşfet")}</h1>

        <div class="arama">
          <span class="arama-simge" aria-hidden="true">
            <Simge ad="ara" boyut={22} kalinlik={1.8} />
          </span>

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
          {/if}
        </div>
      </div>

      <div
        class="suzgecler"
        bind:this={suzgecSeridi}
        role="group"
        aria-label={t("Tarif süzgeçleri")}
      >
        {#if favoriSayisi || kesfet.favori}
          <button
            type="button"
            class={["suzgec", "favori", { etkin: kesfet.favori }]}
            aria-pressed={kesfet.favori}
            onclick={favoriSec}
          >
            <span class="suzgec-ic"><Simge ad="kalp" boyut={15} kalinlik={2.1} />{t("Favorilerim")}</span>
          </button>

          <span class="ayrac" aria-hidden="true"></span>
        {/if}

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

          <span class="ayrac" aria-hidden="true"></span>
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

          <span class="ayrac" aria-hidden="true"></span>
        {/if}

        {#each SURELER as sure (sure.dk)}
          <button
            type="button"
            class={["suzgec", { etkin: kesfet.sure === sure.dk }]}
            aria-pressed={kesfet.sure === sure.dk}
            onclick={() => sureSec(sure.dk)}
          >
            <span class="suzgec-ic">
              {sure.ad}
            </span>
          </button>
        {/each}

        <span class="ayrac" aria-hidden="true"></span>

        {#each SEVIYELER as seviye (seviye)}
          <button
            type="button"
            class={["suzgec", { etkin: kesfet.seviye === seviye }]}
            aria-pressed={kesfet.seviye === seviye}
            onclick={() => seviyeSec(seviye)}
          >
            <span class="suzgec-ic">{t(seviye)}</span>
          </button>
        {/each}

        <span class="ayrac" aria-hidden="true"></span>

        {#each DIYETLER as diyet (diyet)}
          <button
            type="button"
            class={["suzgec", { etkin: kesfet.diyet === diyet }]}
            aria-pressed={kesfet.diyet === diyet}
            onclick={() => diyetSec(diyet)}
          >
            <span class="suzgec-ic">{etiketAdi(diyet)}</span>
          </button>
        {/each}
      </div>
    </header>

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
                  </span>

                  <span class="kategori-metin">
                    <span class="kategori-adi uzun-ad">{ozet.raf.ad}</span>
                    <span class="kategori-sayi mono"> {t("{0} tarif", ozet.sayi)} </span>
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
  .ekran.kesfet {
    box-sizing: border-box;
    padding-top: 0;
    padding-bottom: calc(var(--menu) + 24px);
    color: var(--murekkep);
  }

  .icerik {
    width: 100%;
    max-width: 680px;
    margin-inline: auto;
  }

  h1,
  h2,
  h3,
  p {
    margin: 0;
  }

  .ust-alan {
    position: sticky;
    z-index: 10;
    top: 0;
    padding-top: var(--ust);
    background: var(--kagit);
    border-bottom: 1px solid var(--cizgi);
  }

  .ust-icerik {
    padding: 20px var(--kenar) 0;
  }

  .arama {
    display: flex;
    box-sizing: border-box;
    min-height: 54px;
    align-items: center;
    gap: 10px;
    margin-top: 17px;
    padding: 3px 5px 3px 15px;
    border: 1px solid var(--cizgi);
    border-radius: 15px;
    background: var(--beyaz);
    transition: border-color var(--hizli) var(--egri);
  }

  .arama:focus-within {
    border-color: var(--odak);
    outline: 1px solid var(--odak);
    outline-offset: 1px;
  }

  .arama-simge {
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    color: var(--ikincil);
  }

  .arama input {
    width: 100%;
    min-width: 0;
    min-height: 44px;
    flex: 1;
    padding: 0;
    border: 0;
    border-radius: 0;
    outline: none;
    appearance: none;
    background: var(--saydam);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 16px;
    font-weight: 500;
  }

  .arama input::placeholder {
    color: var(--ikincil);
    opacity: 1;
  }

  .arama input::-webkit-search-cancel-button {
    display: none;
  }

  .arama-temizle {
    flex: 0 0 44px;
    color: var(--ikincil);
  }

  .suzgecler {
    display: flex;
    overflow-x: auto;
    align-items: center;
    gap: 8px;
    padding: 10px var(--kenar) 11px;
    overscroll-behavior-inline: contain;
    scroll-padding-inline: var(--kenar);
    scrollbar-width: none;
  }

  .suzgecler::-webkit-scrollbar {
    display: none;
  }

  .suzgec {
    display: inline-flex;
    min-width: 44px;
    min-height: 44px;
    flex: 0 0 auto;
    align-items: center;
    padding: 0;
    border-radius: 22px;
    color: var(--murekkep);
    white-space: nowrap;
  }

  .suzgec-ic {
    display: inline-flex;
    box-sizing: border-box;
    min-height: 39px;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 7px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 24px;
    background: var(--beyaz);
    font-size: 14px;
    font-weight: 620;
    line-height: 1.2;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .suzgec.etkin .suzgec-ic {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .ayrac {
    width: 1px;
    height: 20px;
    flex: 0 0 1px;
    margin-inline: 3px;
    background: var(--cizgi);
  }

  .govde {
    padding: 24px var(--kenar) 0;
  }

  .kategoriler + .sonuclar {
    margin-top: 34px;
  }

  .kategori-izgara {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 20px 14px;
    margin-top: 16px;
  }

  .kategori {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: stretch;
    padding: 0;
    border-radius: 14px;
    color: var(--murekkep);
    text-align: start;
  }

  .kategori-resim {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    aspect-ratio: 1.25;
    border-radius: 14px;
    background: var(--tarif);
  }

  .kapak-yok {
    display: grid;
    width: 100%;
    height: 100%;
    place-items: center;
    background: var(--porselen);
    color: var(--vurgu-yazi);
  }

  .okul-simge {
    position: absolute;
    top: 9px;
    inset-inline-start: 9px;
    display: grid;
    width: 33px;
    height: 33px;
    place-items: center;
    border-radius: 50%;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
  }

  .kategori-metin {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 11px 2px 0;
  }

  .kategori-adi,
  .tarif-adi {
    font-family: var(--baslik);
    font-weight: 550;
    line-height: 1.18;
    letter-spacing: -0.027em;
    overflow-wrap: anywhere;
  }

  .kategori-adi {
    font-size: clamp(19px, calc(var(--en) * .05), 20px);
  }

  .kategori-sayi {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 530;
    line-height: 1.3;
  }

  .kategori.bos {
    box-sizing: border-box;
    min-height: 108px;
    justify-content: space-between;
    gap: 15px;
    padding: 15px 14px;
    border: 1px solid var(--cizgi);
    background: var(--keten);
    color: var(--ikincil);
    opacity: 1;
    cursor: default;
  }

  .kategori.bos .kategori-adi {
    font-size: 18px;
  }

  .yakinda {
    font-size: 13px;
    font-weight: 650;
    line-height: 1.3;
  }

  .sonuc-ust {
    margin-bottom: 5px;
  }

  .sonuc-baslik-satiri {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .sonuc-baslik-satiri h2 {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .temizle {
    min-width: 44px;
    min-height: 44px;
    flex: 0 0 auto;
    margin-block: -5px;
  }

  .raf-alt {
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .sonuc-sayi {
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 560;
  }

  .tarifler {
    display: flex;
    flex-direction: column;
  }

  .tarif-satiri {
    display: flex;
    width: 100%;
    min-height: 112px;
    align-items: center;
    gap: 14px;
    padding: 14px 0;
    color: var(--murekkep);
    text-align: start;
  }

  .tarif-satiri + .tarif-satiri {
    border-top: 1px solid var(--cizgi);
  }

  .tarif-resim {
    position: relative;
    display: block;
    overflow: hidden;
    width: 84px;
    height: 84px;
    flex: 0 0 84px;
    border-radius: 13px;
    background: var(--tarif);
  }

  .yeni {
    position: absolute;
    top: 6px;
    inset-inline-start: 6px;
    padding: 3px 7px;
    border-radius: 16px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 11px;
    font-weight: 750;
    line-height: 1.3;
  }

  .tarif-metin {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 5px;
  }

  .tarif-adi {
    font-size: 19px;
  }

  .tarif-alt {
    overflow: hidden;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.35;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tarif-bilgi,
  .sure {
    display: inline-flex;
    align-items: center;
  }

  .tarif-bilgi {
    flex-wrap: wrap;
    gap: 5px 6px;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 550;
    line-height: 1.25;
  }

  .sure {
    gap: 4px;
    white-space: nowrap;
  }

  .nokta {
    font-weight: 750;
  }

  .diyet-etiketi {
    padding: 3px 7px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    color: var(--ikincil);
    font-size: 11px;
    font-weight: 650;
    white-space: nowrap;
  }

  .yazdir {
    display: grid;
    width: 100%;
    gap: 12px;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .tarifler + .yazdir {
    margin-top: 24px;
  }

  .yazdir [role="alert"] {
    color: var(--tehlike);
  }

  .bos-sonuc {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 17px;
    padding: 28px 0 12px;
    text-align: center;
  }

  /* iPhone klavyesi sayfanın altını örter: "şefe yazdır" düğmesi yukarıda kalmalı. */
  .sonuc-ust.sakli {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .bos-sonuc.yazdirmali {
    gap: 12px;
    padding-top: 0;
  }

  .bos-cizim {
    width: 112px;
    height: auto;
    color: var(--ikincil);
  }

  .bos-sonuc h3 {
    max-width: 280px;
  }

  .bos-alt {
    max-width: 290px;
    margin: -4px 0 4px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  /* Seçili favori süzgecinde kalp dolar. */
  .suzgec.favori.etkin .suzgec-ic :global(svg) {
    fill: currentColor;
  }

  .bos-sonuc .dugme {
    min-height: 50px;
    padding-inline: 22px;
    font-size: 16px;
  }

  .dolap-bagi {
    min-height: 44px;
    max-width: 280px;
    padding: 2px 8px;
    line-height: 1.5;
    text-underline-offset: 3px;
  }

  @media (max-width: 353px) {
    .kategori-izgara {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 12px;
    }

    .kategori.bos {
      padding-inline: 12px;
    }

    .tarif-satiri {
      gap: 12px;
    }
  }

  @media (max-height: 500px) {
    .ust-icerik {
      padding-top: 10px;
    }

    .ust-icerik h1 {
      font-size: 28px;
    }

    .arama {
      margin-top: 9px;
    }

    .suzgecler {
      padding-block: 5px;
    }
  }
</style>
