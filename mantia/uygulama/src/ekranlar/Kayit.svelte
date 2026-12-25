<script lang="ts">
  // Defter kaydının ayrıntısı: kişinin sorusu, okunan şey ve bölümlerin metni (SonucMasasi, okuma sonuyla aynı), rehberin
  // özeti ve kişinin notu.
  // Not alandan çıkınca kaydedilir; silmek iki dokunuş ister (sistem penceresi açılmaz).
  import { t } from "../dil/dil";
  import { saatDakika, tarih } from "../dil/tarih";
  import { defter, defterdenDevam, defterSil, devamEdilebilir, durum, geri, geriBakKaldir, hazirlikAc, kayitNotu, servisMesaji, ui, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { kareAl, type OkumaTuru } from "../cekirdek/depo";
  import { sonZaman } from "../cekirdek/yardimci";
  import { gunuGeldi } from "../cekirdek/geriBak";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { turBul } from "../okuma/turler";
  import { altigram, type Cizgi } from "../okuma/iching";
  import GeriBak from "../tasarim/bilesenler/GeriBak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import SonucMasasi from "../tasarim/bilesenler/SonucMasasi.svelte";
  import { okumaPaylasimi } from "../paylasim/icerik";

  const k = $derived(defter().find((x) => x.id === ui.kayitId) ?? null);
  const foto = $derived(k?.foto ? kareAl(k.id) : null);
  const ag = $derived(k?.cizgiler?.length === 6 ? altigram(k.cizgiler as Cizgi[]) : null);
  const okumaMi = $derived(devamEdilebilir(k));
  const mesaj = $derived(servisMesaji());
  // Ana eylem sıradaki bölümdür; okunacak bölüm yoksa okumaya devam.
  const ilerler = $derived((k?.bolumler?.filter((b) => b.tip === "parca").length ?? 0) > 1);
  const baslik = $derived(!k ? "" : k.tur === "not" ? t("Note") : k.tur === "gunluk" ? t("Daily reading") : turBul(k.tur).ad());

  // Geri bakma zamanı geldiyse üstte sorulur; not yazınca ya da kapatınca kalkar.
  const geriBakma = $derived(OZELLIKLER.geriBak && !!k && gunuGeldi(k, Date.now()));
  let notAlani = $state<HTMLTextAreaElement>();

  let not = $state("");
  let silOnay = $state(false);
  let silZ = 0;
  let silAn = 0;
  $effect.pre(() => {
    not = k?.not ?? "";
  });

  const zaman = $derived(k ? `${tarih(new Date(k.zaman), { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${saatDakika(new Date(k.zaman))}` : "");

  function notuKaydet() {
    if (k && not.trim() !== (k.not ?? "")) kayitNotu(k.id, not);
  }

  /** Rehber bu okumayı hatırlayarak kaldığı yerden sürdürür (aynı defter kaydı güncellenir). */
  function devamEt() {
    if (!k) return;
    notuKaydet();
    defterdenDevam(k.id);
  }

  function sil() {
    if (!k) return;
    if (!silOnay) {
      silOnay = true;
      silAn = Date.now();
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 4000);
      return;
    }
    // Hızlı çift dokunuş onay sayılmaz.
    if (Date.now() - silAn < 600) return;
    defterSil(k.id);
    geri();
  }

  // Paylaşım kartı: okumanın özü (kartlar, altıgram, semboller, özet, fotoğraf). Kişinin kendi notları paylaşılmaz.
  const paylasilir = $derived(!!k && k.tur !== "not" && !!(k.ozet || k.kartlar?.length || k.semboller?.length || k.bolumler?.length || ag));
  function kartHazirla() {
    if (!k) return Promise.resolve(null);
    return okumaPaylasimi({
      tur: k.tur,
      turAd: baslik,
      zaman: k.zaman,
      ozet: k.ozet,
      kartlar: k.kartlar,
      cizgiler: k.cizgiler,
      semboller: k.semboller,
      bolumler: k.bolumler,
      foto,
    });
  }
</script>

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={() => (notuKaydet(), geri())}><Simge ad="geri" /></button>
    <span class="ust-baslik">{baslik}</span>
    <span class="ikon-dugme" aria-hidden="true"></span>
  </header>

  <div class="icerik">
    {#if !k}
      <p class="kucuk-not">{t("This entry was deleted.")}</p>
    {:else}
      {#if k.niyet}<h1 class={k.niyet.length > 60 ? "h2" : "h1"}><bdi>{k.niyet}</bdi></h1>{/if}
      <p class="ust-yazi zaman">{zaman}{k.dk ? ` · ${t("{0} min", k.dk)}` : ""}</p>
      {#if k.son}<p class="ust-yazi">{t("Continued {0}", sonZaman(k.son))}</p>{/if}

      {#if geriBakma}
        <section class="geri-bakma">
          <h2 class="h3">{t("Time to look back")}</h2>
          <p>{t("What has happened since this reading, and what do you think of it now?")}</p>
          <div>
            <button class="bag" onclick={() => geriBakKaldir(k.id)}>{t("Dismiss")}</button>
            <button class="dugme ince" onclick={() => notAlani?.focus()}><Simge ad="kalem" boyut={17} />{t("Write a note")}</button>
          </div>
        </section>
      {/if}

      {#if k.tur === "not"}
        <section class="not-kagidi">
          <h2 class="h3">{t("Your note")}</h2>
          <blockquote>{k.ozet}</blockquote>
        </section>
      {:else}
        {#key k.id}
          <SonucMasasi
            tur={k.tur}
            bolumler={k.bolumler}
            kartlar={k.kartlar}
            cizgiler={k.cizgiler}
            semboller={k.semboller}
            sembolBaslik={t("Symbols")}
            {foto}
          />
        {/key}
        {#if k.ozet}
          <section class="bolum">
            <h2 class="h3">{t("Summary")}</h2>
            <blockquote class="ozet">{k.ozet}</blockquote>
          </section>
        {/if}
        <p class="eglence-notu">{t("For entertainment and self-reflection. Your guide is an AI and can be wrong.")}</p>
      {/if}

      {#if paylasilir}
        {#key k.id}<PaylasimSatiri hazirla={kartHazirla} />{/key}
      {/if}

      {#if k.tur !== "not"}
        <section class="bolum">
          <label class="h3" for="ky-not">{t("Looking back")}</label>
          <textarea id="ky-not" bind:this={notAlani} class="alan" rows="3" maxlength="2000" bind:value={not} onblur={notuKaydet} placeholder={t("Add a note: what happened next, how it felt…")}></textarea>
          {#if OZELLIKLER.geriBak && !geriBakma}<GeriBak id={k.id} />{/if}
        </section>
      {/if}

      <div class="eylemler">
        {#if okumaMi}
          <button class={["dugme", { ikincil: ilerler }]} disabled={!!mesaj && (ucretliKapali() || !durum.servis)} onclick={devamEt}><Simge ad="devam" boyut={18} />{t("Continue this reading")}</button>
          <small class="devam-notu">{t("Your guide remembers this reading and picks up where you left off.")}</small>
          <button class="bag" onclick={() => hazirlikAc(k.tur as OkumaTuru)}><Simge ad="yenile" boyut={17} />{t("New reading")}</button>
        {/if}
        <button class={["bag", "sil", { onay: silOnay }]} onclick={sil}><Simge ad="sil" boyut={17} />{silOnay ? t("Tap again to delete") : t("Delete")}</button>
      </div>
    {/if}
  </div>
</div>

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.zaman {
  margin-top: 0.5rem;
}

/* Geri bakma zamanı: ekrandaki tek dikkat isteyen kâğıt. */
.geri-bakma {
  display: grid;
  gap: 0.5rem;
  margin-top: 1.25rem;
  padding: 1rem 1.125rem;
  border-inline-start: 5px solid var(--vurgu);
  background: var(--beyaz);
}

.geri-bakma p {
  line-height: 1.5;
  text-wrap: pretty;
}

.geri-bakma div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem 1.25rem;
}

.geri-bakma .bag {
  color: var(--murekkep);
}

.ozet,
.not-kagidi blockquote {
  white-space: pre-line;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

.ozet {
  margin-top: 0.5rem;
  font-size: 1.1875rem;
  line-height: 1.5;
}

/* Kişinin kendi notu: masadaki tek kâğıt. */
.not-kagidi {
  margin-top: 1.25rem;
  padding: 1.375rem 1.25rem 1.75rem;
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
}

.not-kagidi blockquote {
  margin-top: 0.5rem;
  font-size: 1.1875rem;
  line-height: 1.5;
}

label.h3 {
  display: block;
  margin-bottom: 0.625rem;
}

.eylemler {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin-top: 2.25rem;
}

.eylemler .bag {
  color: var(--murekkep);
}

.devam-notu {
  max-width: 22rem;
  margin-top: -0.25rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.45;
  text-align: center;
  text-wrap: pretty;
}

.eylemler .sil {
  color: var(--ikincil);
}

.eylemler .sil.onay {
  padding-inline: 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}
</style>
