<script lang="ts">
  import { t, tn } from "../cekirdek/dil";
  // Atölye sayfası (2.0): her atölye aynı iskeleti taşır: başlık ve açıklama, "Fotoğraftan yap", yarım kalanlar,
  // sonra vitrinin rafları (kategoriler, şu an viral, dünyadan, yeni başlayan, bütün projeler). Raflar sunucudan
  // gelir; çevrimdışıyken son vitrin ya da paketteki tanım kullanılır. Örgünün "Kendi işin" rafı korunur.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import ProjeKart from "../tasarim/bilesenler/ProjeKart.svelte";
  import ProjeSatir from "../tasarim/bilesenler/ProjeSatir.svelte";
  import {
    atolyeBilgi,
    atolyeProjeleri,
    atolyeVitrini,
    dersBaslat,
    desenAcik,
    desenler,
    fotografAc,
    geri,
    kalipAc,
    git,
    icerik,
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
  const sira = $derived(Math.max(1, (icerik.vitrin?.atolyeler ?? []).findIndex((a) => a.id === id) + 1));

  /** Bu atölyede yarım kalanlar, en son çalışılan başta. */
  const yarimlar = $derived(
    projeler.filter((p) => !projeBitti(p) && projeBasladi(p)).sort((a, b) => (ilerlemeOku(b.id).son ?? 0) - (ilerlemeOku(a.id).son ?? 0)),
  );
  const biten = $derived(projeler.filter(projeBitti).length);
  const raflar = $derived(vitrin?.raflar ?? []);
  const kategoriler = $derived(vitrin ? kategoriSay(vitrin, projeler) : []);
  const kartlar = (r: Raf) => rafProjeleri(r, projeBul);
  const ornekler = $derived(projeler.filter((p) => p.foto || p.id.startsWith("tig-") || p.id.startsWith("sis-") || p.id.startsWith("amigurumi-")).slice(0, 3));
</script>

{#snippet serit(baslik: string, sag: string | null, liste: Proje[], tumu: (() => void) | null, alt: string | null = null)}
  <section class="raf">
    <div class="bolum-bas">
      <h2 class="h3">{baslik}</h2>
      {#if tumu}
        <button class="tumu" onclick={tumu}>{t("Tümü")}<span class="mono">{sag}</span><Simge ad="sag" boyut={15} kalinlik={2} /></button>
      {:else if sag}
        <span>{sag}</span>
      {/if}
    </div>
    {#if alt}<p class="raf-alt">{alt}</p>{/if}
    <div class="serit">
      {#each liste as p (p.id)}<ProjeKart proje={p} />{/each}
    </div>
  </section>
{/snippet}

<div class="ekran masa sekmeli" style:--kare={at?.renk ?? "var(--alan)"}>
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket ust-etiket"><i class="renk-kare"></i>{t("Atölye {n}", { n: String(sira).padStart(2, "0") })}</span>
    <span class="etiket">{tn(projeler.length, "{n} proje")}</span>
  </header>

  {#if ornekler.length}
    <div class="vitrin-foto" aria-hidden="true">
      <span class="renk-alan"></span>
      {#each ornekler as p (p.id)}<span class="kucuk"><ProjeGorsel proje={p} /></span>{/each}
    </div>
  {/if}

  <section class="bas">
    <h1 class="h1">{at?.ad ?? ""}</h1>
    {#if at?.aciklama}<p>{at.aciklama}</p>{/if}
    <button class="foto-dugme" onclick={() => fotografAc(id)}>
      <Simge ad="foto" boyut={22} />
      <span>{at?.foto_dugme ?? t("Fotoğrafını çek, hocayla yap")}</span>
      <Simge ad="disari" boyut={18} />
    </button>
    {#if id === "dikis"}
      <!-- 2.1: dikiş atölyesinde ölçüden kalıp -->
      <button class="foto-dugme kalip-dugme" onclick={() => kalipAc()}>
        <Simge ad="kalip" boyut={22} />
        <span>{t("Ölçünle kalıp çıkar")}<small>{t("Kese, etek, tişört: A4 ya da Letter sayfalara")}</small></span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
  </section>

  {#if yarimlar.length}
    <section class="bolum">
      <div class="bolum-bas">
        <h2 class="h3">{t("Yarım kalanlar")}</h2>
        <span>{yarimlar.length}</span>
      </div>
      {#each yarimlar as p (p.id)}<ProjeSatir proje={p} etiket={false} />{/each}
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
        {@render serit(r.baslik ?? t("Projeler"), String(liste.length), liste, liste.length >= 4 ? () => katalogAc({ tur: "raf", id: r.id }, id) : null, r.alt)}
      {/if}
    {:else if r.tur === "kendi" && id === "orgu" && (serbest || desenAcik())}
      <section class="bolum son">
        <div class="bolum-bas"><h2 class="h3">{t("Kendi işin")}</h2></div>
        {#each desenler().filter((p) => !p.kaynak) as p (p.id)}<ProjeSatir proje={p} etiket={false} />{/each}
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
  .geri {
    margin-left: -11px;
  }

  .ust-cubuk {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
  }

  .ust-etiket {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--murekkep);
    font-weight: 650;
  }

  .vitrin-foto {
    display: grid;
    grid-template-columns: 1.15fr 1fr 1fr 1fr;
    gap: 4px;
    height: clamp(92px, 25vw, 132px);
    margin: 4px var(--kenar) 0;
  }

  .renk-alan {
    border-radius: var(--foto-kose);
    background-color: var(--kare);
    background-image: var(--kareli-kagit);
    background-position: center;
  }

  .kucuk {
    display: block;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .bas {
    padding: 16px var(--kenar) 0;
  }

  .bas p {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.42;
  }

  .foto-dugme {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr) 18px;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    margin-top: 16px;
    padding: 10px 16px;
    border-radius: var(--dugme-kose);
    background: var(--marka-zemin);
    box-shadow: inset 0 0 0 1.25px var(--marka);
    color: var(--murekkep);
    font-size: 16.5px;
    font-weight: 650;
    font-stretch: 94%;
    text-align: left;
  }

  .foto-dugme :global(svg:first-child) {
    color: var(--marka);
  }

  .foto-dugme:active {
    transform: scale(0.985);
  }

  .kalip-dugme {
    margin-top: 10px;
    background: var(--beyaz);
    box-shadow: inset 0 0 0 1.25px var(--murekkep);
  }

  .kalip-dugme :global(svg:first-child) {
    color: var(--murekkep);
  }

  .kalip-dugme small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 13.5px;
    font-weight: 450;
    font-stretch: 100%;
    line-height: 1.35;
  }

  .bolum {
    padding: 26px var(--kenar) 0;
  }

  .bolum.son {
    padding-top: 34px;
    padding-bottom: 4px;
  }

  .raf {
    padding-top: 32px;
  }

  .raf > .bolum-bas,
  .raf-alt {
    margin: 0 var(--kenar);
  }

  .raf-alt {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.38;
  }

  .tumu {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    align-self: center;
    margin: -12px -5px -12px 0;
    padding: 0 2px 0 12px;
    color: var(--murekkep);
    font-size: 14.5px;
    font-weight: 600;
  }

  .tumu:active {
    background: var(--dokunus);
  }

  .kategoriler {
    padding-top: 26px;
  }

  .kategoriler .etiket {
    margin: 0 var(--kenar);
    font-weight: 600;
  }

  .kategoriler .cipler {
    margin-top: 10px;
  }

  .tek {
    margin: 14px var(--kenar) 0;
  }

  .tum-raf {
    padding: 34px var(--kenar) 0;
  }

  .tum small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 500;
    text-transform: uppercase;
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

  .yazi .sade {
    display: block;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 430;
    line-height: 1.38;
  }
</style>
