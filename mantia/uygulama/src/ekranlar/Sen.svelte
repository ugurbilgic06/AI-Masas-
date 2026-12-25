<script lang="ts">
  // Sen: üstte seçilebilir rehber madalyonları, altında kişinin kâğıdı (büyük üçlü) ve dakika bileti, masada insanlar ile
  // yıldız haritası, en altta çekmeceler: ayarlar, harita ayarları, yardım. Açıklamalar satırın adına dokununca açılır.
  import { onMount, type Snippet } from "svelte";
  import { slide } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { t, dil, DILLER, dilSecenekleri } from "../dil/dil";
  import {
    aboneMi, abonelikYonet, ayarYaz, benimHaritam, bildirimKapaliYazisi, bildirimMumkun, durum, git, gokBildirimiDegistir, gokBildirimiKur, gorunumSec, gunlukBildirimAc, gunlukBildirimKapat,
    gunlukBildirimKur, incelemeGirisi, isaretAdi, kaydet, kaydirmaYeri, kayit, kisiler, panelAc, planAdi, satisMumkun, ucretliKapali, verileriSil,
  } from "../cekirdek/uygulama.svelte";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { buyukUclu } from "../gok/kisi";
  import { ISARET_SEMBOL } from "../gok/temel";
  import Bilet from "../tasarim/bilesenler/Bilet.svelte";
  import GokTakvimi from "../tasarim/bilesenler/GokTakvimi.svelte";
  import RehberSahnesi from "../tasarim/bilesenler/RehberSahnesi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Tabak from "../tasarim/bilesenler/Tabak.svelte";
  import { taslakSil } from "./Hazirlik.svelte";
  import { belir, hareketAz } from "../tasarim/hareket";
  import { sigdir } from "../tasarim/sigdir";

  const k = $derived(benimHaritam());
  const uclu = $derived(k ? buyukUclu(k) : null);
  const kalanDk = $derived(Math.max(0, Math.floor((durum.kalan_sn ?? durum.hak_sn ?? 0) / 60)));
  const dilAdi = $derived(DILLER.find((d) => d.kod === dil())?.ad ?? "English");
  const cokDil = dilSecenekleri().length > 1;
  const gorunum = $derived(kayit.ayar.gorunum ?? "sistem");

  /** Açık çekmece ve açıklaması açılan satır: ikisinden de aynı anda bir tane. */
  let cekmece = $state("");
  let acilan = $state("");
  const sure = hareketAz() ? 0 : 260;

  let silOnay = $state(false);
  let siliniyor = $state(false);
  let silZ = 0;
  let silAn = 0;

  const saatYazisi = $derived.by(() => {
    const dk = kayit.bildirim?.dk ?? 8 * 60;
    return `${String(Math.floor(dk / 60)).padStart(2, "0")}:${String(dk % 60).padStart(2, "0")}`;
  });

  // Hatırlatma açık ama izin sonradan telefonun ayarından kapatılmış olabilir.
  let izinYok = $state(false);
  let gokIzniYok = $state(false);
  const izneBak = async () => {
    if (kayit.bildirim?.acik) izinYok = !(await gunlukBildirimKur()) && !!kayit.bildirim?.acik;
    if (kayit.gokBildirimi) gokIzniYok = !(await gokBildirimiKur()) && !!kayit.gokBildirimi;
  };
  onMount(() => {
    void izneBak();
    // Telefonun ayarlarından dönünce yazı güncellensin.
    const don = () => void (document.hidden || izneBak());
    document.addEventListener("visibilitychange", don);
    return () => document.removeEventListener("visibilitychange", don);
  });

  async function bildirimDegistir() {
    izinYok = false;
    if (kayit.bildirim?.acik) await gunlukBildirimKapat();
    else await gunlukBildirimAc(kayit.bildirim?.dk ?? 8 * 60);
  }
  async function gokDegistir() {
    gokIzniYok = false;
    await gokBildirimiDegistir(!kayit.gokBildirimi);
  }
  async function saatDegistir(e: Event) {
    const [s, d] = (e.currentTarget as HTMLInputElement).value.split(":").map(Number);
    if (Number.isNaN(s) || Number.isNaN(d)) return;
    kayit.bildirim = { acik: kayit.bildirim?.acik ?? false, dk: s * 60 + d };
    kaydet();
    await gunlukBildirimKur();
    if (kayit.gokBildirimi) await gokBildirimiKur();
  }

  async function sil() {
    if (!silOnay) {
      silOnay = true;
      silAn = Date.now();
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 5000);
      return;
    }
    // Hızlı çift dokunuş onay sayılmaz.
    if (Date.now() - silAn < 600) return;
    siliniyor = true;
    await verileriSil();
    taslakSil();
    siliniyor = false;
    silOnay = false;
  }
</script>

<!-- Ayar satırı: adına dokununca açıklaması açılır, denetimi yanında ya da altında durur. -->
{#snippet ayar(kimlik: string, ad: string, aciklama: string, denetim: Snippet, altta = false, uyari = "")}
  <div class={["ayar", { altta }]}>
    {#if aciklama}
      <button class="ayar-adi ipuclu" aria-expanded={acilan === kimlik} onclick={() => (acilan = acilan === kimlik ? "" : kimlik)}><span>{ad}</span><span class="acilir-ok"><Simge ad="asagi" boyut={20} kalinlik={2.4} /></span></button>
    {:else}
      <span class="ayar-adi">{ad}</span>
    {/if}
    {@render denetim()}
    {#if uyari}<p class="uyari" role="status">{uyari}</p>{/if}
    {#if acilan === kimlik}<p transition:slide={{ duration: sure * 0.8, easing: cubicOut }}>{aciklama}</p>{/if}
  </div>
{/snippet}

{#snippet anahtar(ad: string, acik: boolean, degis: () => void)}
  <button class={["anahtar", { acik }]} role="switch" aria-checked={acik} aria-label={ad} onclick={degis}><i></i></button>
{/snippet}

{#snippet cekmeceler(kimlik: string, ad: string, ic: Snippet)}
  <section class={["cekmece", { acik: cekmece === kimlik }]}>
    <h2><button class="cekmece-yuz" aria-expanded={cekmece === kimlik} onclick={() => (cekmece = cekmece === kimlik ? "" : kimlik)}><span>{ad}</span><i class="kulp" aria-hidden="true"></i><span class="acilir-ok"><Simge ad="asagi" boyut={20} kalinlik={2.4} /></span></button></h2>
    {#if cekmece === kimlik}<div class="cekmece-ic" transition:slide={{ duration: sure, easing: cubicOut }}>{@render ic()}</div>{/if}
  </section>
{/snippet}

<div class="ekran sekmeli" {@attach kaydirmaYeri("sen")}>
  <div class="icerik">
    <section class="rehber"><RehberSahnesi /></section>

    <!-- Kişinin kâğıdı: adı ve üç tabakta Güneş, Ay, yükselen. -->
    <section class="kimlik yuzey">
      <header>
        <h1 class="h2">{kayit.profil?.ad || t("You")}</h1>
        {#if uclu}<button class="dugme ince" aria-label={t("Edit birth details")} onclick={() => git("kurulum")}>{t("Edit")}</button>{/if}
      </header>
      {#if uclu}
        <ul class="uclu" {@attach sigdir("b", "small")}>
          {#each [{ ad: t("Sun"), i: uclu.gunes }, { ad: t("Moon"), i: uclu.ay }, { ad: t("Rising"), i: uclu.yukselen }] as u, i (i)}
            <li>
              <Tabak boyut="100%" kirmizi={i === 1}><span class="isaret">{u.i ? ISARET_SEMBOL[u.i] : "?"}</span></Tabak>
              <b>{u.i ? isaretAdi(u.i) : "?"}</b><small>{u.ad}</small>
            </li>
          {/each}
        </ul>
      {:else}
        <p>{t("Unlock your chart, personal transits and compatibility.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}>{t("Add your birth details")}</button>
      {/if}
    </section>

    <section class="bilet-yer" aria-label={t("Plan")}>
      <Bilet
        dk={kalanDk}
        ad={planAdi(durum.plan)}
        not={durum.inceleme ? t("Review access · {0} min left today", kalanDk) : aboneMi() && durum.yenilenme ? t("renews {0}", tarihYaz(durum.yenilenme)) : t("Live reading time left.")}
      >
        {#if durum.inceleme}
          <!-- İnceleme erişiminde mağaza aboneliği yok: yönetim ve satın alma düğmeleri gösterilmez. -->
        {:else if aboneMi()}
          {#if satisMumkun()}<button class="dugme ince" onclick={() => panelAc("dakika")}>{t("Add minutes")}</button>{/if}
          <button class="dugme ince" aria-label={t("Manage or cancel subscription")} onclick={abonelikYonet}>{t("Manage or cancel")}</button>
        {:else if !ucretliKapali()}
          <button class="dugme ince koyu" onclick={() => git("abonelik")}>{t("See Mantia Plus")}</button>
        {/if}
      </Bilet>
    </section>

    <!-- Masadaki iki eşya: yıldız haritası ve insanların tabakları. -->
    <ul class="esyalar" {@attach sigdir("b")}>
      <li class="harita">
        <button onclick={() => git("gokyuzu")}>
          <svg class="esya" viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="96" class="pirinc" />
            <circle cx="100" cy="100" r="86" class="gok" />
            <circle cx="100" cy="100" r="60" class="cember" /><circle cx="100" cy="100" r="32" class="cember" />
            <path d="M100 14v172M14 100h172M39 39l122 122M161 39 39 161" class="cember" />
            <path d="m52 70 20-12 22 8 17 15 5 25 28 5 2-28-30-2M60 140l18-16 26 14 14 20" class="takim" />
            {#each [[52, 70, 3.4], [72, 58, 2.4], [94, 66, 2.6], [111, 81, 3], [116, 106, 2.4], [144, 111, 3.6], [146, 83, 2.6], [60, 140, 2.6], [78, 124, 3.4], [104, 138, 2.4], [118, 158, 3], [140, 48, 2], [36, 104, 1.8], [84, 32, 1.6], [160, 134, 1.8], [92, 168, 1.6], [126, 30, 1.5], [44, 120, 1.4]] as y, i (i)}<circle cx={y[0]} cy={y[1]} r={y[2]} class="yildiz" />{/each}
          </svg>
          <b>{t("Your star map")}</b>
        </button>
      </li>
      <li class="insanlar">
        <button onclick={() => git("uyum")}>
          <span class="esya iki-tabak" aria-hidden="true">
            <Tabak boyut="62%"><span class="isaret">{uclu ? ISARET_SEMBOL[uclu.gunes] : ""}</span></Tabak>
            <Tabak boyut="62%" kirmizi><span class="kac">{kisiler().length || "+"}</span></Tabak>
          </span>
          <b>{t("People and compatibility")}</b>
          <small>{kisiler().length === 1 ? t("1 person") : kisiler().length ? t("{0} people", kisiler().length) : t("Add a partner, friends or family")}</small>
        </button>
      </li>
    </ul>

    {#if OZELLIKLER.gokTakvimi}<GokTakvimi />{/if}

    <div class="dolap" {@attach belir}>
      {#snippet ayarlar()}
        {#snippet gorunumSecimi()}
          <div class="segment" role="radiogroup" aria-label={t("Appearance")}>
            <button role="radio" aria-checked={gorunum === "sistem"} class={{ sec: gorunum === "sistem" }} onclick={() => gorunumSec("sistem")}>{t("Auto")}</button>
            <button role="radio" aria-checked={gorunum === "acik"} class={{ sec: gorunum === "acik" }} onclick={() => gorunumSec("acik")}>{t("Day")}</button>
            <button role="radio" aria-checked={gorunum === "koyu"} class={{ sec: gorunum === "koyu" }} onclick={() => gorunumSec("koyu")}>{t("Night")}</button>
          </div>
        {/snippet}
        {@render ayar("gorunum", t("Appearance"), "", gorunumSecimi, true)}
        {#if cokDil}
          {#snippet dilDugmesi()}<button class="dugme ince" aria-label={`${t("Language")}: ${dilAdi}`} onclick={() => panelAc("dil")}>{dilAdi}</button>{/snippet}
          {@render ayar("dil", t("Language"), "", dilDugmesi)}
        {/if}
        {#if bildirimMumkun()}
          {#snippet sabah()}{@render anahtar(t("Morning reading reminder"), !!kayit.bildirim?.acik, bildirimDegistir)}{/snippet}
          {@render ayar("sabah", t("Morning reading reminder"), t("Each day's Moon and your reading"), sabah, false, izinYok ? bildirimKapaliYazisi() : "")}
          {#if kayit.bildirim?.acik}
            <label class="ayar">
              <span class="ayar-adi">{t("Reminder time")}</span>
              <input type="time" class="saat" value={saatYazisi} onchange={saatDegistir} />
            </label>
          {/if}
          {#if OZELLIKLER.gokBildirimleri}
            {#snippet gokBildirimi()}{@render anahtar(t("Sky alerts"), !!kayit.gokBildirimi, gokDegistir)}{/snippet}
            {@render ayar("gok", t("Sky alerts"), t("On new moons, full moons and your solar return."), gokBildirimi, false, gokIzniYok ? bildirimKapaliYazisi() : "")}
          {/if}
        {/if}
        {#snippet hafiza()}{@render anahtar(t("Guide remembers your readings"), kayit.ayar.hafiza !== false, () => ayarYaz("hafiza", kayit.ayar.hafiza === false))}{/snippet}
        {@render ayar("hafiza", t("Guide remembers your readings"), t("Short notes from up to six recent readings go to your guide with each reading. Your journal itself stays on this phone."), hafiza)}
        {#snippet kulaklik()}{@render anahtar(t("I use headphones"), !!kayit.ayar.kulaklik, () => ayarYaz("kulaklik", !kayit.ayar.kulaklik))}{/snippet}
        {@render ayar("kulaklik", t("I use headphones"), t("Your guide keeps listening while it speaks, so you can interrupt it."), kulaklik)}
      {/snippet}
      {@render cekmeceler("ayarlar", t("Settings"), ayarlar)}

      {#snippet haritaAyarlari()}
        {#snippet evler()}
          <div class="segment" role="radiogroup" aria-label={t("House system")}>
            <button role="radio" aria-checked={(kayit.ayar.evSistemi ?? "placidus") === "placidus"} class={{ sec: (kayit.ayar.evSistemi ?? "placidus") === "placidus" }} onclick={() => ayarYaz("evSistemi", "placidus")}>{t("Placidus")}</button>
            <button role="radio" aria-checked={kayit.ayar.evSistemi === "whole"} class={{ sec: kayit.ayar.evSistemi === "whole" }} onclick={() => ayarYaz("evSistemi", "whole")}>{t("Whole sign")}</button>
          </div>
        {/snippet}
        {@render ayar("evler", t("House system"), t("Placidus is the most common; Whole sign is the oldest."), evler, true)}
        {#snippet gunesSaati()}{@render anahtar(t("BaZi: true solar time"), kayit.ayar.gunesSaati ?? true, () => ayarYaz("gunesSaati", !(kayit.ayar.gunesSaati ?? true)))}{/snippet}
        {@render ayar("gunesSaati", t("BaZi: true solar time"), t("Traditional. Turn off to use clock time, like most apps."), gunesSaati)}
      {/snippet}
      {@render cekmeceler("harita", t("Chart settings"), haritaAyarlari)}

      {#snippet yardim()}
        <div class="yardim">
          <button class="cip" onclick={() => panelAc("bildir")}>{t("Report a problem")}</button>
          <button class="cip" onclick={() => disAc(yasalAdres("destek", dil()))}>{t("Help and contact")}</button>
          <button class="cip" onclick={() => disAc(yasalAdres("kosullar", dil()))}>{t("Terms of use")}</button>
          <button class="cip" onclick={() => disAc(yasalAdres("gizlilik", dil()))}>{t("Privacy")}</button>
          <button class="cip" onclick={() => disAc(yasalAdres("kaynaklar", dil()))}>{t("Sources and credits")}</button>
          {#if incelemeGirisi() && !durum.inceleme}
            <button class="cip" onclick={() => panelAc("inceleme")}>{t("Review access")}</button>
          {/if}
          <p>{t("Astronomy Engine, GeoNames, Hipparcos star data")}</p>
        </div>
      {/snippet}
      {@render cekmeceler("yardim", t("Help and legal"), yardim)}
    </div>

    <div class={["sil", { onay: silOnay }]} role="group">
      <button class="bag islem" onclick={sil} disabled={siliniyor}>{silOnay ? t("Tap again to delete everything") : t("Delete my data")}</button>
      {#if silOnay}<p role="status" transition:slide={{ duration: sure * 0.7 }}>{t("Birth details, people, journal and photos on this phone, and your account data on our server.")}</p>{/if}
    </div>

    <p class="eglence-notu">{t("Mantia {0}. For reflection and entertainment. Your guide is an AI, not a psychic.", SURUM)}</p>
  </div>
</div>

<style>
.rehber {
  padding-top: 0.875rem;
}

/* Kişinin kâğıdı. */
.kimlik {
  margin-top: 1.25rem;
  padding: 1rem 1.125rem 1.125rem;
}

.kimlik header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.kimlik h1 {
  min-width: 0;
}

.kimlik header .dugme {
  flex: none;
}

.kimlik > p {
  margin: 0.375rem 0 1rem;
  color: var(--ikincil);
  line-height: 1.45;
}

.uclu {
  display: grid;
  grid-template-columns: 1.28fr 1fr 1fr;
  align-items: end;
  gap: 0.5rem 1rem;
  margin-top: 0.625rem;
  text-align: center;
}

.uclu li {
  min-width: 0;
}

.uclu .isaret {
  font-size: 2.125rem;
}

.uclu li:first-child .isaret {
  font-size: 2.875rem;
}

.uclu b,
.uclu small {
  display: block;
  line-height: 1.2;
}

.uclu b {
  margin-top: 0.5rem;
  font-size: 1.125rem;
  font-weight: 690;
  font-stretch: 92%;
  letter-spacing: -0.012em;
}

.uclu small {
  color: var(--ikincil);
  font-size: 0.875rem;
}

.bilet-yer {
  margin-top: 1.25rem;
}

.dugme.koyu {
  background: var(--eylem-isik);
  box-shadow: var(--dugme-golge);
  color: var(--eylem-yazi);
}

/* Masadaki eşyalar. */
.esyalar {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  align-items: end;
  gap: 1rem;
  margin-top: 1.75rem;
}

.esyalar li {
  min-width: 0;
  align-self: start;
}

.esyalar button {
  display: block;
  width: 100%;
  text-align: center;
}

.esyalar button:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.esya {
  height: 7.75rem;
  margin: 0 auto 0.625rem;
  transition: transform 260ms var(--egri);
}

.esyalar button:active .esya {
  transform: translateY(-5px) scale(1.04) rotate(-1.5deg);
}

.esyalar b,
.esyalar small {
  display: block;
  line-height: 1.25;
}

.esyalar b {
  font-size: 1.0625rem;
  font-weight: 700;
  text-wrap: balance;
}

.esyalar small {
  margin-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
}

svg.esya {
  width: 7.75rem;
  border-radius: 50%;
  background: var(--kulp);
  box-shadow: var(--disk-golge);
}

.pirinc {
  fill: none;
  stroke: var(--pirinc-koyu);
  stroke-width: 1.5;
}

.gok {
  fill: var(--gok);
}

.cember {
  fill: none;
  stroke: var(--gok-ince);
  stroke-width: 1;
}

.takim {
  fill: none;
  stroke: var(--gok-altin-cizgi);
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.yildiz {
  fill: var(--yildiz);
}

.iki-tabak {
  position: relative;
  display: block;
  width: min(100%, 10.5rem);
}

.iki-tabak > :global(.tabak) {
  position: absolute;
}

.iki-tabak > :global(.tabak:first-child) {
  inset: 0 auto auto 0;
}

.iki-tabak > :global(.tabak:last-child) {
  inset: auto 0 0 auto;
}

.iki-tabak .isaret,
.kac {
  font-size: 2rem;
  line-height: 1;
}

.kac {
  font-family: var(--baslik);
  font-weight: 700;
}

/* Çekmeceli dolap: gömük yuvada üst üste yüzler, her birinde pirinç kulp. */
.dolap {
  display: grid;
  gap: 4px;
  margin-top: 2rem;
  padding: 5px;
  border-radius: calc(var(--kucuk-yaricap) + 3px);
  background: var(--oyuk-zemin);
  box-shadow: var(--cekmece-yuva);
}

.cekmece h2 {
  font-size: inherit;
}

.cekmece-yuz {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
  min-height: 4rem;
  padding: 0.75rem 1.125rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--kart-isik);
  box-shadow: var(--cekmece-yuz);
  font-size: 1.125rem;
  font-weight: 680;
  font-stretch: 95%;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.cekmece-yuz span {
  min-width: 0;
}

.cekmece-yuz:not(:disabled):active {
  transform: translateY(1px);
  opacity: 1;
}

.cekmece-yuz:active .kulp {
  transform: translateY(2px);
}

.acik > h2 > .cekmece-yuz {
  box-shadow: var(--kart-golge);
}

.kulp {
  flex: none;
  margin-inline-start: auto;
  width: 3.25rem;
  height: 1.125rem;
  border-radius: 0.25rem 0.25rem 0.875rem 0.875rem;
  background: var(--kulp);
  box-shadow: var(--kulp-golge);
  transition: transform 260ms var(--egri);
}

.acik .kulp {
  transform: translateY(3px);
}

.cekmece-ic {
  padding: 0.5rem 1.125rem 0.625rem;
}

.ayar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 0.875rem;
  padding-block: 0.5rem;
}

.ayar + .ayar {
  border-top: 1px solid var(--serit);
}

.ayar-adi {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  min-width: 0;
  min-height: 44px;
  font-weight: 620;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

/* Dar ekranda saat kutusu alt satıra iner, adı sözcük ortasından bölünmez. */
label.ayar .ayar-adi {
  flex: 1 0 auto;
}

.ipuclu {
  justify-content: space-between;
  gap: 0.5rem;
}

.ayar.altta .ayar-adi {
  flex-basis: 100%;
}

.ayar.altta .segment {
  display: grid;
  width: 100%;
  margin-bottom: 0.5rem;
}

.ayar .dugme {
  max-width: 60%;
}

.segment button {
  padding-inline: 0.5rem;
}

.ayar p {
  flex: 1 0 100%;
  padding-bottom: 0.5rem;
  color: var(--ikincil);
  line-height: 1.45;
  text-wrap: pretty;
}

.ayar .uyari {
  color: var(--uyari);
}

.saat {
  /* iPhone'da saat kutusu görünüm sıfırlanmadan kendi genişliğini alır (temel.css'teki tarih kutusu notu). */
  -webkit-appearance: none;
  appearance: none;
  min-width: 0;
  max-width: 100%;
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  border: 0;
  border-radius: var(--kucuk-yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
  color: var(--murekkep);
  font-weight: 640;
  font-variant-numeric: tabular-nums;
}

.yardim {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  padding-block: 0.625rem;
}

.yardim p {
  flex: 1 0 100%;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.4;
}

.sil {
  margin-top: 1rem;
  padding: 0.25rem 1rem;
  border-radius: var(--yaricap);
  text-align: center;
}

.sil .bag {
  color: var(--tehlike);
}

.sil.onay {
  background: var(--tehlike-zemin);
}

.sil p {
  padding-bottom: 0.75rem;
  color: var(--tehlike);
  line-height: 1.45;
}

.eglence-notu {
  margin-top: 1rem;
}

@media (max-width: 359px) {
  .uclu {
    column-gap: 0.75rem;
  }

  .iki-tabak {
    width: 100%;
  }
}

@media (min-width: 600px) {
  .ayar.altta .ayar-adi {
    flex-basis: 0;
  }

  .ayar.altta .segment {
    width: auto;
    min-width: 16rem;
    margin-block: 0.25rem;
  }

  .uclu {
    max-width: 26rem;
    margin-inline: auto;
  }
}
</style>
