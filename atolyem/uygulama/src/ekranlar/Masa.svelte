<script lang="ts">
  import { t, tn } from "../cekirdek/dil";
  // Atölye sayfası (2.0): her atölye aynı iskeleti taşır: başlık ve açıklama, "Fotoğraftan yap", yarım kalanlar,
  // sonra vitrinin rafları (kategoriler, şu an viral, dünyadan, yeni başlayan, bütün projeler). Raflar sunucudan
  // gelir; çevrimdışıyken son vitrin ya da paketteki tanım kullanılır. Örgünün "Kendi işin" rafı korunur.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import ListeBasligi from "../tasarim/bilesenler/ListeBasligi.svelte";
  import ProjeIzgarasi from "../tasarim/bilesenler/ProjeIzgarasi.svelte";
  import {
    atolyeBilgi,
    atolyeProjeleri,
    atolyeVitrini,
    dersBaslat,
    desenAcik,
    desenler,
    fotografAc,
    kalipAc,
    git,
    ilerlemeOku,
    katalogAc,
    projeBasladi,
    projeBitti,
    projeBul,
    ui,
  } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { kategoriSay, rafProjeleri, type Raf } from "../icerik/vitrin";
  import { SERBEST, type Proje } from "../icerik/tipler";

  const id = $derived(ui.atolye);
  const at = $derived(atolyeBilgi(id));
  const projeler = $derived(atolyeProjeleri(id));
  const vitrin = $derived(atolyeVitrini(id));
  const serbest = $derived(id === "orgu" ? projeBul(SERBEST) : null);

  /** Bu atölyede yarım kalanlar, en son çalışılan başta. */
  const yarimlar = $derived(
    projeler.filter((p) => !projeBitti(p) && projeBasladi(p)).sort((a, b) => (ilerlemeOku(b.id).son ?? 0) - (ilerlemeOku(a.id).son ?? 0)),
  );
  const kendi = $derived(desenler().filter((p) => !p.kaynak));
  const biten = $derived(projeler.filter(projeBitti).length);
  const raflar = $derived(vitrin?.raflar ?? []);
  const kategoriler = $derived(vitrin ? kategoriSay(vitrin, projeler) : []);
  const kartlar = (r: Raf) => rafProjeleri(r, projeBul);
</script>

<div class="ekran masa sekmeli">
  <ListeBasligi baslik={at?.ad ?? ""} sayi={projeler.length} />
  <section class="bas">
    <button class="foto-dugme" onclick={() => fotografAc(id)}>
      <Simge ad="foto" boyut={22} />
      <span>{at?.foto_dugme ?? t("Fotoğrafını çek, hocayla yap")}</span>
      <Simge ad="disari" boyut={18} />
    </button>
    {#if at?.aciklama}<p>{at.aciklama}</p>{/if}
    {#if id === "dikis"}
      <!-- 2.1: dikiş atölyesinde ölçüden kalıp -->
      <button class="satir kalip-dugme" onclick={() => kalipAc()}>
        <Simge ad="kalip" boyut={22} />
        <span>{t("Ölçünle kalıp çıkar")}<small>{t("Kese, etek, tişört: A4 ya da Letter sayfalara")}</small></span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
  </section>

  {#if yarimlar.length}
    <section class="raf">
      <div class="bolum-bas">
        <h2 class="h3">{t("Yarım kalanlar")}</h2>
        <span>{yarimlar.length}</span>
      </div>
      <ProjeIzgarasi liste={yarimlar} kare />
    </section>
  {/if}

  {#each raflar as r (r.id)}
    {#if r.tur === "kategoriler" && kategoriler.length}
      <section class="kategoriler">
        <h2 class="etiket">{r.baslik ?? t("Kategoriler")}</h2>
        <div class="cipler">
          {#each kategoriler as k (k.id)}
            <button class="cip" onclick={() => katalogAc({ tur: "kategori", id: k.id }, id)}>{k.ad}<span class="mono">{k.sayi}</span></button>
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
        <button class="dugme ikincil tum" onclick={() => katalogAc({ tur: "tum" }, id)}>
          <span>{r.baslik ?? t("Bütün projeler")}<small class="mono">{biten ? t("{biten}/{n} bitti", { biten, n: projeler.length }) : tn(projeler.length, "{n} proje")}</small></span>
          <Simge ad="ileri" boyut={22} />
        </button>
      </section>
    {:else if r.tur === "liste"}
      {const liste = $derived(kartlar(r))}
      {#if liste.length}
        <section class="raf">
          <div class="bolum-bas">
            <h2 class="h3">{r.baslik ?? t("Projeler")}</h2>
            {#if liste.length >= 4}
              <button class="tumu" onclick={() => katalogAc({ tur: "raf", id: r.id }, id)}>
                {t("Tümü")}<span>{liste.length}</span><Simge ad="sag" boyut={15} kalinlik={2} />
              </button>
            {:else}
              <span>{liste.length}</span>
            {/if}
          </div>
          {#if r.alt}<p class="raf-alt">{r.alt}</p>{/if}
          <ProjeIzgarasi {liste} />
        </section>
      {/if}
    {:else if r.tur === "kendi" && id === "orgu" && (serbest || desenAcik())}
      <section class="raf son">
        <div class="bolum-bas"><h2 class="h3">{t("Kendi işin")}</h2></div>
        {#if kendi.length}<ProjeIzgarasi liste={kendi} kare />{/if}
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
            <span class="kucuk-foto"><ProjeGorsel proje={serbest} kare={kareAl(serbest.id)} konum="50% 40%" /></span>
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
  .bas { margin-inline: var(--kenar); text-align: center; }
  .bas p { margin-top: 8px; color: var(--ikincil); font-size: 14px; }
  .foto-dugme {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 50px;
    padding: 10px 15px;
    border-radius: var(--dugme-kose);
    background: var(--secili);
    box-shadow: inset 0 0 0 1px var(--secili-cizgi);
    color: var(--secili-yazi);
    font-size: 15px;
    font-weight: 800;
    text-align: left;
    transition: transform var(--hizli) var(--egri);
  }

  .foto-dugme span { flex: 1; }
  .kalip-dugme { margin-top: 8px; font-size: 15px; font-weight: 800; }
  .kalip-dugme > span { flex: 1; }
  .foto-dugme:active { transform: scale(.985); }
  .raf, .kategoriler { padding-top: 22px; }
  .bolum-bas { margin: 0 var(--kenar) 12px; align-items: center; gap: 0 8px; }
  .raf-alt { margin: 0 var(--kenar) 12px; font-size: 15px; color: var(--ikincil); }
  .tumu {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--marka);
    font-size: 15px;
    font-weight: 800;
  }
  .kategoriler .etiket { margin: 0 var(--kenar) 8px; }
  .tek, .tum-raf { margin-inline: var(--kenar); }
  .tum small { display: block; font-size: 14px; color: var(--ikincil); }

  .son .proje { margin: 12px var(--kenar) 0; width: calc(100% - 2 * var(--kenar)); }

  .proje {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr) 18px;
    gap: 12px;
    align-items: center;
    min-height: 76px;
    padding: 10px;
    color: var(--murekkep);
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
    background: var(--marka-zemin);
    color: var(--marka);
  }

  .yazi {
    min-width: 0;
  }

  .yazi b {
    display: block;
    margin-bottom: 4px;
    font-size: 18px;
    font-weight: 680;
    font-family: var(--baslik);
    line-height: 1.22;
    letter-spacing: -0.012em;
    overflow-wrap: anywhere;
  }

  .yazi .sade {
    display: block;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.38;
  }
</style>
