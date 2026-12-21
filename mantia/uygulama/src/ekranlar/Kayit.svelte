<script lang="ts">
  // Defter kaydının ayrıntısı: fotoğraf, niyet, rehberin özeti, kartlar, altıgram, semboller ve kişinin notu.
  // Not alandan çıkınca kaydedilir; silmek iki dokunuş ister (sistem penceresi açılmaz).
  import { t, yerel } from "../dil/dil";
  import { defter, defterSil, geri, hazirlikAc, kayitNotu, metniPaylas, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl, type OkumaTuru } from "../cekirdek/depo";
  import { saatDakika } from "../cekirdek/yardimci";
  import { turBul } from "../okuma/turler";
  import { kartAdi } from "../okuma/tarot";
  import { altigram, altigramSimgesi, type Cizgi } from "../okuma/iching";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarotKarti from "../tasarim/bilesenler/TarotKarti.svelte";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";

  const k = $derived(defter().find((x) => x.id === ui.kayitId) ?? null);
  const foto = $derived(k?.foto ? kareAl(k.id) : null);
  const ag = $derived(k?.cizgiler?.length === 6 ? altigram(k.cizgiler as Cizgi[]) : null);
  const okumaMi = $derived(!!k && k.tur !== "not" && k.tur !== "gunluk");
  const baslik = $derived(!k ? "" : k.tur === "not" ? t("Note") : k.tur === "gunluk" ? t("Daily reading") : turBul(k.tur).ad());

  let not = $state("");
  let silOnay = $state(false);
  let silZ = 0;
  $effect.pre(() => {
    not = k?.not ?? "";
  });

  const zaman = $derived(k ? `${new Date(k.zaman).toLocaleDateString(yerel(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${saatDakika(new Date(k.zaman))}` : "");

  function notuKaydet() {
    if (k && not.trim() !== (k.not ?? "")) kayitNotu(k.id, not);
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

  function paylas() {
    if (!k) return;
    const satirlar = [`${baslik} · ${new Date(k.zaman).toLocaleDateString(yerel(), { day: "numeric", month: "long" })}`];
    if (k.niyet) satirlar.push(`“${k.niyet}”`);
    if (k.kartlar?.length) satirlar.push(k.kartlar.map((c) => kartAdi(c.kart) + (c.ters ? ` (${t("reversed")})` : "")).join(" · "));
    if (ag) satirlar.push(`${altigramSimgesi(ag.no)} ${ag.no}. ${t(ag.ad)}`);
    if (k.ozet) satirlar.push(k.ozet);
    if (k.semboller?.length) satirlar.push(k.semboller.map((s) => s.ad).join(" · "));
    satirlar.push(t("From my Mantia journal"));
    void metniPaylas(satirlar.join("\n\n"));
  }
</script>

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={() => (notuKaydet(), geri())}><Simge ad="geri" /></button>
    <span class="ust-baslik">{baslik}</span>
    {#if k}<button class="ikon-dugme" aria-label={t("Share")} onclick={paylas}><Simge ad="paylas" /></button>{/if}
  </header>

  <div class="icerik">
    {#if !k}
      <p class="kucuk-not">{t("This entry was deleted.")}</p>
    {:else}
      <p class="ust-yazi zaman">{zaman}{k.dk ? ` · ${t("{0} min", k.dk)}` : ""}</p>

      {#if foto}<img src={foto} alt={t("Photo from your reading")} class="foto" />{/if}

      {#if k.niyet}
        <section class="bolum kucuk-bolum">
          <h2 class="etiket-baslik">{t("You asked")}</h2>
          <p class="niyet">“{k.niyet}”</p>
        </section>
      {/if}

      {#if k.kartlar?.length}
        <div class="kartlar">{#each k.kartlar as c, i (i)}<TarotKarti kart={c} />{/each}</div>
      {/if}

      {#if ag}
        <div class="altigram yuzey">
          <AltigramCizimi cizgiler={k.cizgiler as Cizgi[]} genislik={84} />
          <div>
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

      {#if k.semboller?.length}
        <section class="bolum kucuk-bolum">
          <h2 class="etiket-baslik">{t("Symbols")}</h2>
          <ul class="satirlar yuzey">
            {#each k.semboller as s, i (i)}
              <li><span class="glif" aria-hidden="true"><Simge ad="yildiz" boyut={15} /></span><span class="dolgu"><b>{s.ad}</b>{#if s.anlam}<small>{s.anlam}</small>{/if}</span></li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if k.tur !== "not"}
        <section class="bolum kucuk-bolum">
          <label class="etiket-baslik" for="ky-not">{t("Looking back")}</label>
          <textarea id="ky-not" class="alan" rows="3" maxlength="2000" bind:value={not} onblur={notuKaydet} placeholder={t("Add a note: what happened next, how it felt…")}></textarea>
        </section>
      {/if}

      <div class="eylemler">
        {#if okumaMi}
          <button class="dugme" onclick={() => hazirlikAc(k.tur as OkumaTuru)}><Simge ad="yenile" boyut={18} />{t("New reading")}</button>
        {/if}
        <button class={["bag", "sil", { onay: silOnay }]} onclick={sil}><Simge ad="sil" boyut={17} />{silOnay ? t("Tap again to delete") : t("Delete")}</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .ust-baslik {
    flex: 1;
    font-weight: 700;
    text-align: center;
  }
  .icerik {
    padding-bottom: calc(36px + var(--alt));
  }
  .zaman {
    margin-top: 8px;
    color: var(--ikincil);
    letter-spacing: 0.06em;
  }
  .foto {
    display: block;
    width: 100%;
    max-height: 62vh;
    margin-top: 14px;
    border-radius: 18px;
    object-fit: cover;
  }
  .kucuk-bolum {
    margin-top: 22px;
  }
  .etiket-baslik {
    display: block;
    margin-bottom: 8px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .niyet {
    color: var(--vurgu-yazi);
    font-family: var(--baslik);
    font-size: 20px;
    line-height: 1.4;
  }
  .kartlar {
    display: flex;
    justify-content: center;
    gap: 10px;
    margin-top: 20px;
  }
  .altigram {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 20px;
    padding: 16px;
  }
  .altigram div {
    display: grid;
    gap: 3px;
  }
  .hanzi {
    color: var(--vurgu-yazi);
    font-size: 28px;
    line-height: 1;
  }
  .altigram small {
    color: var(--ikincil);
  }
  .ozet {
    margin: 0;
    padding-inline-start: 14px;
    border-inline-start: 3px solid var(--vurgu);
    font-family: var(--baslik);
    font-size: 18px;
    line-height: 1.55;
    white-space: pre-line;
  }
  .eylemler {
    display: grid;
    justify-items: center;
    gap: 10px;
    margin-top: 30px;
  }
  .eylemler .dugme {
    display: flex;
    gap: 8px;
    width: 100%;
  }
  .sil {
    color: var(--ikincil);
  }
  .sil.onay {
    color: var(--tehlike);
  }
</style>
