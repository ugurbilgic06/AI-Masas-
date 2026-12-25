<script lang="ts">
  // Defter kaydının ayrıntısı: kişinin sorusu, okumanın sahnesi ve yorumu (SonucMasasi, okuma sonuyla aynı) ve kişinin notu.
  // Not alandan çıkınca kaydedilir; silmek iki dokunuş ister (sistem penceresi açılmaz).
  import { t } from "../dil/dil";
  import { saatDakika, tarih } from "../dil/tarih";
  import { defter, defterdenDevam, defterSil, devamEdilebilir, durum, geri, geriBakKaldir, hazirlikAc, kayitNotu, servisMesaji, ui, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { kareAl, type OkumaTuru } from "../cekirdek/depo";
  import { sonZaman } from "../cekirdek/yardimci";
  import { gunuGeldi } from "../cekirdek/geriBak";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { rehberBul } from "../okuma/rehberler";
  import { turBul } from "../okuma/turler";
  import { altigram, type Cizgi } from "../okuma/iching";
  import GeriBak from "../tasarim/bilesenler/GeriBak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import SonucMasasi from "../tasarim/bilesenler/SonucMasasi.svelte";
  import { belir } from "../tasarim/hareket";
  import { okumaPaylasimi } from "../paylasim/icerik";

  const k = $derived(defter().find((x) => x.id === ui.kayitId) ?? null);
  const foto = $derived(k?.foto ? kareAl(k.id) : null);
  const ag = $derived(k?.cizgiler?.length === 6 ? altigram(k.cizgiler as Cizgi[]) : null);
  const okumaMi = $derived(devamEdilebilir(k));
  const mesaj = $derived(servisMesaji());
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

  // Bu yılın kaydında yıl yazılmaz: tarih, saat ve süre tek satıra sığar.
  const yil = $derived(k && new Date(k.zaman).getFullYear() !== new Date().getFullYear() ? ({ year: "numeric" } as const) : {});
  const zaman = $derived(k ? `${tarih(new Date(k.zaman), { weekday: "long", day: "numeric", month: "long", ...yil })} · ${saatDakika(new Date(k.zaman))}` : "");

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
    <svelte:element this={k?.niyet ? "span" : "h1"} class="ust-baslik">{baslik}</svelte:element>
    <span class="ikon-dugme" aria-hidden="true"></span>
  </header>

  <div class="icerik">
    {#if !k}
      <p class="kucuk-not">{t("This entry was deleted.")}</p>
    {:else}
      {#if k.niyet}<h1 class={k.niyet.length > 60 ? "h2" : "h1"}><bdi>{k.niyet}</bdi></h1>{/if}
      <p class="ust-yazi zaman">
        <span>{zaman}</span>{#if k.dk}<span>{t("{0} min", k.dk)}</span>{/if}{#if k.son}<span>{t("Continued {0}", sonZaman(k.son))}</span>{/if}
      </p>

      {#if geriBakma}
        <section class="geri-bakma">
          <h2 class="h3">{t("Time to look back")}</h2>
          <p>{t("What has happened since this reading, and what do you think of it now?")}</p>
          <div>
            <button class="bag islem" onclick={() => geriBakKaldir(k.id)}>{t("Dismiss")}</button>
            <button class="dugme ince" onclick={() => notAlani?.focus()}>{t("Write a note")}</button>
          </div>
        </section>
      {/if}

      {#if k.tur === "not"}
        <blockquote class="not-kagidi" aria-label={t("Your note")}>{k.ozet}</blockquote>
      {:else}
        {#key k.id}
          <SonucMasasi
            kimlik={k.id}
            tur={k.tur}
            bolumler={k.bolumler}
            kartlar={k.kartlar}
            cizgiler={k.cizgiler}
            semboller={k.semboller}
            ozet={k.ozet}
            rehber={k.rehber ? rehberBul(k.rehber) : null}
            imza={k.rehber ? rehberBul(k.rehber).ad : ""}
            {foto}
          />
        {/key}
        {#if okumaMi}
          <button class="dugme devam" disabled={!!mesaj && (ucretliKapali() || !durum.servis)} onclick={devamEt}>{t("Continue this reading")}</button>
        {/if}
        <p class="eglence-notu">{t("For entertainment and self-reflection. Your guide is an AI and can be wrong.")}</p>
      {/if}

      {#if k.tur !== "not"}
        <section class="yaprakta" {@attach belir}>
          <label class="h3" for="ky-not">{t("Looking back")}</label>
          <textarea id="ky-not" bind:this={notAlani} class="satirli" rows="3" maxlength="2000" bind:value={not} onblur={notuKaydet} placeholder={t("Add a note: what happened next, how it felt…")}></textarea>
          {#if OZELLIKLER.geriBak && !geriBakma}<GeriBak id={k.id} />{/if}
        </section>
      {/if}

      {#if paylasilir}
        {#key k.id}<PaylasimSatiri hazirla={kartHazirla} />{/key}
      {/if}

      <div class="eylemler">
        {#if okumaMi}
          <button class="dugme ince" onclick={() => hazirlikAc(k.tur as OkumaTuru)}>{t("New reading")}</button>
        {/if}
        <button class={["bag", "islem", "sil", { onay: silOnay }]} onclick={sil}>{silOnay ? t("Tap again to delete") : t("Delete")}</button>
      </div>
    {/if}
  </div>
</div>

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.zaman {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.875rem;
  margin-top: 0.5rem;
  padding-bottom: 0.75rem; /* dönerek açılan kartın payı */
}

/* Geri bakma zamanı: ekrandaki tek dikkat isteyen kâğıt, üstünden defterin kurdelesi sarkar. */
.geri-bakma {
  position: relative;
  display: grid;
  gap: 0.5rem;
  margin-top: 1.25rem;
  padding: 1rem 1.125rem 0.75rem;
  padding-inline-start: 2.75rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.geri-bakma::before {
  position: absolute;
  top: -0.375rem;
  inset-inline-start: 1.125rem;
  width: 0.75rem;
  height: 3.75rem;
  background: var(--marka-isik);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%);
  content: "";
}

.geri-bakma p {
  line-height: 1.45;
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

/* Kişinin kendi notu: defterden bir sayfa, satırlara yazılmış. */
.not-kagidi {
  min-height: calc(var(--ekran) * 0.46);
  margin-top: 1.25rem;
  padding: 1rem 1.25rem 3rem;
  border-radius: var(--yaricap);
  background: var(--satirli) 0 1rem, var(--kart-isik);
  box-shadow: var(--yuksek-golge);
  font-size: 1.25rem;
  font-weight: 520;
  line-height: 2rem;
  white-space: pre-line;
  text-wrap: pretty;
  rotate: -0.8deg;
  -webkit-user-select: text;
  user-select: text;
}

.yaprakta {
  margin-top: 1.75rem;
  padding: 1.125rem 1.25rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.eylemler {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 2rem;
}

.devam {
  margin-top: 1.25rem;
}

.eylemler .sil {
  padding-inline: 0.5rem;
  color: var(--ikincil);
}

.eylemler .sil.onay {
  padding-inline: 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}
</style>
