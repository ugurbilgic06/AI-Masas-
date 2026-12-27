<script lang="ts">
  // Pişirme öncesi hazırlık (mise en place): malzemeler ve ekipman tezgâha, işaretlenir; şef burada seçilir.
  // İşaretlemek zorunlu değil. "Pişirmeye başla" dokunuşun içinde dersi açar (iOS sesi ancak böyle açılır).
  import { onMount } from "svelte";
  import { t } from "../dil/dil";
  import {
    dersBaslat,
    geri,
    git,
    hazirlik,
    hazirlikHepsi,
    hazirlikIsaretle,
    ilerlemeOku,
    ilerlemeSifirla,
    kayit,
    kisiOku,
    planlaAcik,
    servisMesaji,
    ui
  } from "../cekirdek/uygulama.svelte";
  import { okurkenAcik, titres } from "../cekirdek/platform";
  import { malzemeNotu, miktarYaz, oran } from "../icerik/olcu";
  import { sefBul } from "../icerik/sefler";
  import type { Tarif } from "../icerik/tipler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefSecici from "../tasarim/bilesenler/SefSecici.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import { vitrinKapagi } from "../tasarim/vitrin";
  import { kareAl } from "../cekirdek/depo";

  const BOS = { m: [] as number[], e: [] as number[] };
  const p = $derived(ui.tarif as Tarif);
  const sef = $derived(sefBul(kayit.ayar.sef));
  const kisi = $derived(kisiOku(p));
  const olcek = $derived(oran(p, kisi));
  const ekipman = $derived(p.ekipman ?? []);
  const isaretli = $derived(hazirlik[p.id] ?? BOS);
  const toplam = $derived(p.malzemeler.length + ekipman.length);
  const hazir = $derived(isaretli.m.length + isaretli.e.length);
  const hepsiHazir = $derived(toplam > 0 && hazir >= toplam);

  function isaretle(tur: "m" | "e", i: number) {
    hazirlikIsaretle(p.id, tur, i);
    titres(hepsiHazir ? "basari" : "hafif");
  }

  function hepsi() {
    hazirlikHepsi(p.id, p.malzemeler.length, ekipman.length);
    titres("hafif");
  }

  function basla() {
    const il = ilerlemeOku(p.id);
    if (p.adimlar.length > 0 && p.adimlar.every((_, i) => il.tamam.includes(i))) {
      ilerlemeSifirla(p);
    }
    dersBaslat(p);
  }

  onMount(okurkenAcik);
</script>

<div class="ekran hazirlik">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}>
      <Simge ad="geri" />
    </button>
    <span>{t("Hazırlık")}</span>
  </header>

  <div class="sayfa">
    <div class="tanitim">
      <header class="giris">
        <div class="kapak">
          <TarifGorsel tarif={p} kare={p.desen ? kareAl(p.id) : null} kapak={vitrinKapagi(p)} />
        </div>
        <div>
          <h1>{p.baslik}</h1>
          <p>{t("Malzemeleri tezgâha diz, hazır olanı işaretle.")}</p>
        </div>
      </header>
      <section class="sef-karti" aria-label={t("Şefin")}>
        <span class="okuyucu">{t("Seninle pişirecek")} </span>
        <SefSecici />
      </section>
    </div>

    <div class="tezgah">
      <div class={["durum", { tamam: hepsiHazir }]}>
        <div class="durum-ust">
          <span class="durum-yazi mono" aria-live="polite">
            {#if hepsiHazir}
              <span class="hazir-isareti" aria-hidden="true">
                <Simge ad="tamam" boyut={16} kalinlik={2.6} />
              </span>
              {t("Her şey tezgâhta")}
            {:else}
              {t("{0}/{1} hazır", hazir, toplam)}
            {/if}
          </span>

          <button class="bag" onclick={hepsi}>
            {hepsiHazir ? t("İşaretleri kaldır") : t("Hepsi hazır")}
          </button>
        </div>

        <div
          class="cubuk"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={toplam}
          aria-valuenow={hazir}
          aria-label={t("Hazırlık")}
        >
          <i style:inline-size="{toplam ? Math.round((hazir / toplam) * 100) : 0}%"></i>
        </div>
      </div>

      {#if p.malzemeler.length}
        <section class="bolum" aria-labelledby="hz-malzeme">
          <div class="bolum-basi">
            <h2 class="h3" id="hz-malzeme">{t("Malzemeler")}</h2>

            {#if p.kisi}
              <span class="mono porsiyon">{t("{0} kişilik", kisi)}</span>
            {/if}
          </div>

          <ul class="liste">
            {#each p.malzemeler as m, i}
              {const tamam = $derived(isaretli.m.includes(i))}
              {const miktar = $derived(miktarYaz(m, olcek))}
              {const not = $derived(malzemeNotu(m, olcek))}
              <li class={{ tamam }}>
                <button
                  class="isaret"
                  role="checkbox"
                  aria-checked={tamam}
                  onclick={() => isaretle("m", i)}
                >
                  <span class="kutu" aria-hidden="true">
                    <Simge ad="tamam" boyut={17} kalinlik={2.7} />
                  </span>

                  <span class="metin">
                    {m.ad}
                    {#if not}<small>{not}</small>{/if}
                  </span>
                  {#if miktar}<span class="miktar mono">{miktar}</span>{/if}
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if ekipman.length}
        <section class="bolum" aria-labelledby="hz-ekipman">
          <h2 class="h3" id="hz-ekipman">{t("Ekipman")}</h2>

          <ul class="ekipmanlar">
            {#each ekipman as parca, i}
              {const tamam = $derived(isaretli.e.includes(i))}
              <li>
                <button
                  class="isaret"
                  role="checkbox"
                  aria-checked={tamam}
                  onclick={() => isaretle("e", i)}
                >
                  <span class="kutu" aria-hidden="true">
                    {#if tamam}
                      <Simge ad="tamam" boyut={16} kalinlik={2.5} />
                    {/if}
                  </span>
                  {parca}
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if p.guvenlik?.length}
        <aside class="dikkat">
          <span class="dikkat-ikon" aria-hidden="true">
            <Simge ad="uyari" boyut={21} />
          </span>

          <div>
            <b>{t("Dikkat et")}</b>
            {#each p.guvenlik as not}
              <p>{not}</p>
            {/each}
          </div>
        </aside>
      {/if}
    </div>

    <footer class="eylemler eylem-icerik">
      {#if servisMesaji()}
        <div class="servis" role="status">
          <Simge ad="uyari" boyut={18} />
          <p>{servisMesaji()}</p>
          {#if planlaAcik()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
        </div>
      {/if}

      <button class="dugme basla" onclick={basla}>
        <Simge ad="kamera" boyut={21} kalinlik={2.3} />
        {t("Pişirmeye başla")}
      </button>

      <p class={["not", { hazir: hepsiHazir }]}>
        {hepsiHazir
          ? t("{0} seni bekliyor.", sef.ad)
          : t("İşaretlemek zorunlu değil; istediğin an başlayabilirsin.")}
      </p>
    </footer>
  </div>
</div>

<style>
  .hazirlik { overflow-wrap: anywhere; }
  .ust-cubuk {
    justify-content: flex-start;
    gap: 6px;
    min-height: 68px;
    padding: 12px;
    background: var(--espresso);
    color: var(--ters);
    font: 650 24px/1.1 var(--baslik);
    letter-spacing: -.65px;
  }
  .geri { background: var(--saydam-dugme); color: inherit; }
  .sayfa { max-width: 680px; margin-inline: auto; }
  .tanitim {
    padding: 20px var(--kenar) 14px;
    background: var(--sef-satiri);
  }
  .giris, .durum-ust, .bolum-basi, .isaret {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  .giris { justify-content: flex-start; }
  .giris > div { min-width: 0; }
  .kapak { flex: 0 0 28%; height: 90px; overflow: hidden; border-radius: 15px; }
  .giris h1, .bolum h2, .durum-yazi {
    font: 690 25px/1.06 var(--baslik);
    letter-spacing: -.9px;
  }
  .giris p, .dikkat p, .not, .servis { font-size: 15px; line-height: 1.42; }
  .giris p { margin-top: 2px; }
  .sef-karti { margin-top: 13px; }
  .tezgah { padding: 21px var(--kenar) 0; }
  .durum-ust { margin-bottom: 10px; }
  .durum-ust .bag { margin-block: -7px; max-width: 48%; text-decoration: none; line-height: 1.2; }
  .durum-yazi { display: inline-flex; gap: 7px; align-items: center; }
  .tamam .durum-yazi, .isaret[aria-checked=true] .miktar { color: var(--basari); }
  .cubuk { height: 10px; border-radius: 6px; background: var(--keten); }
  .cubuk i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--basari);
    transition: inline-size 220ms var(--egri);
  }
  .bolum { margin-top: 24px; }
  .bolum-basi, .bolum > h2 { margin-bottom: 4px; }
  .porsiyon { color: var(--ikincil); font-size: 14px; }
  li + li { border-top: 2px solid var(--cizgi); }
  .isaret {
    justify-content: flex-start;
    width: 100%;
    min-height: 52px;
    gap: 12px;
    padding: 10px 0;
    font-size: 16px;
    font-weight: 660;
    line-height: 1.35;
  }
  .kutu {
    display: grid;
    place-items: center;
    flex: 0 0 27px;
    height: 27px;
    border: 2px solid var(--kontrol-cizgi);
    border-radius: 8px;
    color: var(--saydam);
  }
  .isaret[aria-checked=true] { color: var(--ikincil); }
  .isaret[aria-checked=true] .kutu {
    background: var(--basari);
    border-color: var(--basari);
    color: var(--kagit);
  }
  .metin { flex: 1; min-width: 0; }
  .metin small {
    display: block;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 510;
    line-height: 1.42;
  }
  .miktar { max-width: 45%; font-size: 15px; font-weight: 750; text-align: end; }
  .dikkat, .servis {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 12px;
    padding: 15px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    border-radius: 14px;
  }
  .dikkat p { margin: 4px 0; }
  .dikkat-ikon { flex: none; }
  .servis { margin: 0 0 12px; }
  .eylemler { padding: 24px var(--kenar) calc(28px + var(--alt)); border: 0; }
  .not { margin-top: 10px; color: var(--ikincil); }
  .not.hazir { color: var(--basari); }
  @media (max-width: 349px) {
    .durum-yazi, .bolum h2, .giris h1 { font-size: 22px; }
    .miktar { max-width: 42%; }
  }
</style>
