<script lang="ts">
  // Okuma sonu: rehberin özeti, bulunan semboller, kartlar ya da altıgram; deftere not; süre bittiyse plan teklifi.
  import { t } from "../dil/dil";
  import { aboneMi, defter, durum, git, hazirlikAc, kayitNotu, metniPaylas, okuma, panelAc, satisMumkun, ui } from "../cekirdek/uygulama.svelte";
  import { saatDakika, tarihYaz } from "../cekirdek/yardimci";
  import type { Sonuc } from "../okuma/motor.svelte";
  import { rehberBul } from "../okuma/rehberler";
  import { kayit } from "../cekirdek/uygulama.svelte";
  import { altigram, altigramSimgesi } from "../okuma/iching";
  import { kartAdiEn } from "../okuma/tarot";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import TarotKarti from "../tasarim/bilesenler/TarotKarti.svelte";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";

  const s = okuma.sonuc as Sonuc;
  const tur = ui.tur;
  const rehber = rehberBul(kayit.ayar.rehber);
  const saatYazi = saatDakika(new Date());
  const kota = s.kod === "kota";
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok", "bolge", "yas"];
  const engel = ENGEL.includes(s.kod);
  const teklif = $derived(kota && !aboneMi() && satisMumkun());
  const ek = $derived(kota && aboneMi() && satisMumkun());
  const ag = s.cizgiler.length === 6 ? altigram(s.cizgiler) : null;
  const kayitVar = !!okuma.defterId && defter().some((k) => k.id === okuma.defterId);

  const baslik = (() => {
    if (kota) return aboneMi() ? t("This month's live minutes are used up.") : t("Your free minutes are used up.");
    if (s.kod === "izin") return t("Mantia needs camera and microphone access.");
    if (s.kod === "baglanti") return t("The connection dropped.");
    if (s.kod === "arka_plan") return t("Reading paused.");
    if (engel) return t("The reading stopped.");
    if (s.ozet) return t("Your reading");
    if (s.sureDk > 0) return t("{0} minutes with {1}", s.sureDk, rehber.ad);
    return t("Reading ended.");
  })();

  const aciklama = $derived.by(() => {
    if (kota) {
      if (aboneMi()) return t("Your plan's minutes are used up for this month.") + (durum.yenilenme ? " " + t("They renew on {0}.", tarihYaz(durum.yenilenme)) : "");
      return teklif ? "" : t("Live readings need a plan. Your charts, the daily sky and your journal stay free.");
    }
    if (s.neden && s.kod !== "kullanici") return s.neden;
    return "";
  });

  let not = $state(okuma.defterId ? (defter().find((k) => k.id === okuma.defterId)?.not ?? "") : "");
  let notKaydedildi = $state(false);
  function notuKaydet() {
    if (!okuma.defterId) return;
    kayitNotu(okuma.defterId, not);
    notKaydedildi = true;
  }

  function paylasMetni() {
    const parcalar = [tur ? tur.ad() : "Mantia"];
    if (s.kartlar.length) parcalar.push(s.kartlar.map((k) => kartAdiEn(k.kart) + (k.ters ? " (reversed)" : "")).join(" · "));
    if (ag) parcalar.push(`${ag.no}. ${ag.ad}`);
    if (s.semboller.length) parcalar.push(s.semboller.map((x) => x.ad).join(", "));
    if (s.ozet) parcalar.push(s.ozet);
    parcalar.push(t("Read with Mantia · for reflection, not prediction"));
    return parcalar.join("\n\n");
  }
</script>

<div class="ekran son">
  <header class="ust-cubuk">
    <button class="ikon-dugme" onclick={() => git("oku")} aria-label={t("Back to readings")}><Simge ad="kapat" /></button>
    <span class="sag">
      <span class="etiket">{tur ? t("{0} · {1}", tur.ad(), saatYazi) : saatYazi}</span>
      {#if !engel && (s.ozet || s.kartlar.length || s.semboller.length || ag)}
        <button class="ikon-dugme" onclick={() => metniPaylas(paylasMetni())} aria-label={t("Share")}><Simge ad="paylas" /></button>
      {/if}
    </span>
  </header>

  <div class="icerik govde">
    <h1 class="h1">{baslik}</h1>
    {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

    {#if s.kare && !engel}
      <img class="kare" src={s.kare} alt={t("The last view from your reading")} />
    {/if}

    {#if s.kartlar.length}
      <div class="kartlar">
        {#each s.kartlar as k, i (i)}<TarotKarti kart={k} />{/each}
      </div>
    {/if}

    {#if ag}
      <div class="altigram yuzey">
        <AltigramCizimi cizgiler={s.cizgiler} genislik={96} />
        <div>
          <span class="hanzi">{altigramSimgesi(ag.no)}</span>
          <b>{ag.no}. {t(ag.ad)}</b>
          {#if ag.donusen}
            <small>{t("Changing to {0}. {1}", ag.donusen.no, t(ag.donusen.ad))}</small>
          {/if}
        </div>
      </div>
    {/if}

    {#if s.ozet}
      <figure class="ozet">
        <blockquote>{s.ozet}</blockquote>
        <figcaption>{rehber.ad}</figcaption>
      </figure>
    {:else if s.sonNot && !engel}
      <figure class="ozet">
        <blockquote>{s.sonNot}</blockquote>
        <figcaption>{t("{0}'s last note", rehber.ad)}</figcaption>
      </figure>
    {/if}

    {#if s.semboller.length}
      <section class="bolum">
        <h2 class="h3">{tur?.id === "cay" ? t("In your leaves") : t("In your cup")}</h2>
        <ul class="semboller">
          {#each s.semboller as x, i (i)}
            <li>
              <Simge ad="yildiz" boyut={16} kalinlik={2} />
              <span><b>{x.ad}</b>{#if x.anlam}<small>{x.anlam}</small>{/if}</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if teklif}
      <div class="bolum">
        <Teklif baslik={t("Keep reading with your guide")} aciklama={t("Plans include live minutes every month and a personal daily reading built from your chart.")} />
      </div>
    {:else if ek}
      <div class="bolum">
        <Teklif teklif="dakika" baslik={t("Need a few more minutes?")} aciklama={t("Minute packs never expire and are used after your monthly minutes.")} />
      </div>
    {/if}

    {#if kayitVar}
      <section class="bolum not yuzey">
        <div class="not-baslik">
          <Simge ad="defter" boyut={19} />
          <b>{t("Saved to your journal")}</b>
        </div>
        <textarea class="alan" rows="3" maxlength="2000" placeholder={t("How does it feel? Add a note for later.")} bind:value={not} oninput={() => (notKaydedildi = false)}></textarea>
        <div class="not-eylem">
          <button class="bag" onclick={() => git("defter")}>{t("Open journal")}</button>
          <button class="dugme ince orta" onclick={notuKaydet} disabled={notKaydedildi}>{notKaydedildi ? t("Saved") : t("Save note")}</button>
        </div>
      </section>
    {/if}

    <div class="eylemler">
      {#if (s.kod === "izin" || s.kod === "baglanti" || s.kod === "arka_plan") && tur}
        <button class="dugme" onclick={() => hazirlikAc(tur.id)}>{t("Try again")}</button>
      {/if}
      <button class={["dugme", { ikincil: s.kod === "izin" || s.kod === "baglanti" || s.kod === "arka_plan" }]} onclick={() => git("oku")}>{t("Back to readings")}</button>
      <button class="bag bildir" onclick={() => panelAc("bildir")}><Simge ad="bayrak" boyut={16} />{t("Report a problem with this reading")}</button>
    </div>

    <p class="eglence-notu">{t("For entertainment and self-reflection. Your guide is an AI and can be wrong.")}</p>
  </div>
</div>

<style>
  .son {
    padding-bottom: calc(28px + var(--alt));
  }
  .sag {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .govde {
    padding-bottom: 12px;
  }
  .aciklama {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.5;
  }
  .kare {
    width: 100%;
    max-height: 340px;
    margin-top: 20px;
    border-radius: 20px;
    object-fit: cover;
  }
  .kartlar {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 14px;
    margin-top: 22px;
  }
  .altigram {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-top: 22px;
    padding: 16px;
  }
  .altigram div {
    display: grid;
    gap: 4px;
  }
  .hanzi {
    color: var(--vurgu-yazi);
    font-size: 34px;
    line-height: 1;
  }
  .altigram b {
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 560;
  }
  .altigram small {
    color: var(--ikincil);
    font-size: 14px;
  }
  .ozet {
    margin: 24px 0 0;
    padding: 18px 18px 16px;
    border-inline-start: 3px solid var(--vurgu);
    border-radius: 0 16px 16px 0;
    background: var(--vurgu-zemin);
  }
  .ozet blockquote {
    margin: 0;
    font-family: var(--baslik);
    font-size: 19px;
    font-weight: 420;
    line-height: 1.5;
    white-space: pre-line;
    text-wrap: pretty;
  }
  .ozet figcaption {
    margin-top: 10px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 700;
  }
  .semboller {
    display: grid;
    gap: 12px;
    margin-top: 12px;
  }
  .semboller li {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr);
    gap: 10px;
    color: var(--vurgu-yazi);
  }
  .semboller b {
    display: block;
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 700;
  }
  .semboller small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.45;
  }
  .not {
    padding: 16px;
  }
  .not-baslik {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
    color: var(--vurgu-yazi);
  }
  .not-baslik b {
    color: var(--murekkep);
    font-size: 16px;
  }
  .not-eylem {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 10px;
  }
  .eylemler {
    display: grid;
    gap: 10px;
    margin-top: 28px;
  }
  .bildir {
    justify-self: center;
    color: var(--ikincil);
    font-size: 14px;
    text-decoration: none;
  }
</style>
