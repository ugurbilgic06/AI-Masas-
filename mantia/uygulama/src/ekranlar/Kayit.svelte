<script lang="ts">
  // Defter kaydının ayrıntısı: fotoğraf, niyet, rehberin özeti ve yorumunun yazısı, kartlar, altıgram, semboller ve
  // kişinin notu.
  // Not alandan çıkınca kaydedilir; silmek iki dokunuş ister (sistem penceresi açılmaz).
  import { t } from "../dil/dil";
  import { saatDakika, tarih } from "../dil/tarih";
  import { defter, defterdenDevam, defterSil, devamEdilebilir, durum, geri, geriBakKaldir, hazirlikAc, kayitNotu, servisMesaji, ui, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { kareAl, type OkumaTuru } from "../cekirdek/depo";
  import { sonZaman } from "../cekirdek/yardimci";
  import { gunuGeldi } from "../cekirdek/geriBak";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { turBul } from "../okuma/turler";
  import { altigram, altigramSimgesi, type Cizgi } from "../okuma/iching";
  import GeriBak from "../tasarim/bilesenler/GeriBak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarotKarti, { kartYazilari } from "../tasarim/bilesenler/TarotKarti.svelte";
  import { sigdir } from "../tasarim/sigdir";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import YorumMetni from "../tasarim/bilesenler/YorumMetni.svelte";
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
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 4000);
      return;
    }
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
      <p class="ust-yazi zaman">{zaman}{k.dk ? ` · ${t("{0} min", k.dk)}` : ""}</p>
      {#if k.son}<p class="ust-yazi devam-zaman">{t("Continued {0}", sonZaman(k.son))}</p>{/if}

      {#if geriBakma}
        <section class="geri-bakma yuzey">
          <h2 class="h3">{t("Time to look back")}</h2>
          <p>{t("What has happened since this reading, and what do you think of it now?")}</p>
          <div>
            <button class="bag" onclick={() => geriBakKaldir(k.id)}>{t("Dismiss")}</button>
            <button class="dugme ince" onclick={() => notAlani?.focus()}><Simge ad="kalem" boyut={17} />{t("Write a note")}</button>
          </div>
        </section>
      {/if}

      {#if foto}<img src={foto} alt={t("Photo from your reading")} class="foto" />{/if}

      {#if k.niyet}
        <section class="bolum kucuk-bolum">
          <h2 class="etiket-baslik">{t("You asked")}</h2>
          <p class="niyet">“{k.niyet}”</p>
        </section>
      {/if}

      {#if k.kartlar?.length}
        <div class="kartlar" {@attach kartYazilari}>{#each k.kartlar as c, i (i)}<TarotKarti kart={c} />{/each}</div>
      {/if}

      {#if ag}
        <div class="altigram yuzey">
          <AltigramCizimi cizgiler={k.cizgiler as Cizgi[]} genislik={84} />
          <div {@attach sigdir("b", "small")}>
            <span class="hanzi">{altigramSimgesi(ag.no)}</span>
            <b>{ag.no}. {t(ag.ad)}</b>
            {#if ag.donusen}<small>{t("Changing to {0}. {1}", ag.donusen.no, t(ag.donusen.ad))}</small>{/if}
          </div>
        </div>
      {/if}

      {#if k.ozet}
        <section class="bolum kucuk-bolum">
          <h2 class="etiket-baslik">{k.tur === "not" ? t("Your note") : t("Summary")}</h2>
          <blockquote class="ozet">{k.ozet}</blockquote>
        </section>
      {/if}

      {#if k.bolumler?.length}
        <section class="bolum kucuk-bolum okunan">
          <h2 class="etiket-baslik">{t("Your reading")}</h2>
          <YorumMetni tur={k.tur} bolumler={k.bolumler} cizgiler={k.cizgiler} {foto} />
        </section>
      {:else if k.semboller?.length}
        <section class="bolum kucuk-bolum">
          <h2 class="etiket-baslik">{t("Symbols")}</h2>
          <ul class="satirlar yuzey">
            {#each k.semboller as s, i (i)}
              <li><span class="glif" aria-hidden="true"><Simge ad="yildiz" boyut={15} /></span><span class="dolgu"><b>{s.ad}</b>{#if s.anlam}<small>{s.anlam}</small>{/if}</span></li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if paylasilir}
        {#key k.id}<PaylasimSatiri hazirla={kartHazirla} />{/key}
      {/if}

      {#if k.tur !== "not"}
        <section class="bolum kucuk-bolum">
          <label class="etiket-baslik" for="ky-not">{t("Looking back")}</label>
          <textarea id="ky-not" bind:this={notAlani} class="alan" rows="3" maxlength="2000" bind:value={not} onblur={notuKaydet} placeholder={t("Add a note: what happened next, how it felt…")}></textarea>
          {#if OZELLIKLER.geriBak && !geriBakma}<GeriBak id={k.id} />{/if}
        </section>
      {/if}

      <div class="eylemler">
        {#if okumaMi}
          <button class="dugme" disabled={!!mesaj && (ucretliKapali() || !durum.servis)} onclick={devamEt}><Simge ad="devam" boyut={18} />{t("Continue this reading")}</button>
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
  margin-top: 0.75rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  letter-spacing: 0.075em;
}

.devam-zaman {
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  letter-spacing: 0.075em;
}

.devam-notu {
  max-width: 22rem;
  margin-top: -0.25rem;
  color: var(--ikincil);
  font-size: 0.875rem;
  line-height: 1.45;
  text-align: center;
  text-wrap: pretty;
}

.geri-bakma {
  display: grid;
  gap: 0.625rem;
  margin-top: 1rem;
  padding: 1.125rem;
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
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
  gap: 0.25rem 1rem;
}

.geri-bakma .dugme {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
}

.foto {
  width: 100%;
  max-height: calc(var(--ekran) * 0.55);
  margin-top: 1rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.375rem;
  background: var(--kamera);
  object-fit: contain;
}

.kucuk-bolum {
  margin-top: 1.75rem;
}

.etiket-baslik {
  display: block;
  margin-bottom: 0.75rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 720;
  letter-spacing: 0.105em;
  text-transform: uppercase;
}

.okunan :global(.yorum-metni) {
  margin-top: 0;
}

.niyet {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 1.4375rem;
  font-style: italic;
  font-weight: 430;
  line-height: 1.4;
  letter-spacing: -0.015em;
  text-wrap: pretty;
}

.kartlar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.625rem;
  margin-top: 1.5rem;
}

.altigram {
  display: flex;
  align-items: center;
  gap: 1.125rem;
  margin-top: 1.5rem;
  padding: 1.125rem;
}

.altigram div {
  display: grid;
  gap: 0.375rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.hanzi {
  color: var(--vurgu-yazi);
  font-size: 2rem;
  line-height: 1;
}

.altigram small {
  color: var(--ikincil);
  font-size: 1rem;
}

.ozet {
  padding-inline-start: 1rem;
  border-inline-start: 2px solid var(--vurgu-sinir);
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 430;
  line-height: 1.58;
  letter-spacing: -0.01em;
  white-space: pre-line;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

.eylemler {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin-top: 2rem;
}

.sil {
  color: var(--ikincil);
}

.sil.onay {
  padding-inline: 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}
</style>
