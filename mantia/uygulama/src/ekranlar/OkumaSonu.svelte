<script lang="ts">
  // Okuma sonu: rehberin özeti ve anlattığı yorumun yazısı, bulunan semboller, kartlar ya da altıgram; deftere not; süre
  // bittiyse plan teklifi.
  import { t } from "../dil/dil";
  import { saatDakika } from "../dil/tarih";
  import { aboneMi, defter, devamKaydi, durum, git, hazirlikAc, kayitNotu, okuma, okumayaDevam, panelAc, satisMumkun, ucretliKapali, ui } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import type { Sonuc } from "../okuma/motor.svelte";
  import { rehberBul } from "../okuma/rehberler";
  import { kayit } from "../cekirdek/uygulama.svelte";
  import { altigram, altigramSimgesi } from "../okuma/iching";
  import { okumaPaylasimi } from "../paylasim/icerik";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import GeriBak from "../tasarim/bilesenler/GeriBak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import TarotKarti, { kartYazilari } from "../tasarim/bilesenler/TarotKarti.svelte";
  import { sigdir } from "../tasarim/sigdir";
  import AltigramCizimi from "../tasarim/bilesenler/AltigramCizimi.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import YorumMetni from "../tasarim/bilesenler/YorumMetni.svelte";

  const s = okuma.sonuc as Sonuc;
  const tur = ui.tur;
  const rehber = rehberBul(okuma.rehberId ?? kayit.ayar.rehber);
  const saatYazi = saatDakika(new Date());
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok", "bolge", "bolge_el", "el_onay", "yas"];
  const engel = ENGEL.includes(s.kod);
  // Plan ya da dakika alınınca engel kalkar: ekran satıştan okumaya döner.
  const dakikaVar = $derived((durum.kalan_sn ?? 0) >= 15);
  const acildi = $derived((s.kod === "kota" && dakikaVar) || ((s.kod === "ip_tavan" || s.kod === "gunluk_tavan") && dakikaVar && (aboneMi() || !!durum.paket_sn)));
  const kota = $derived(s.kod === "kota" && !acildi);
  // Ücretsiz süre bitti ya da bugünkü ücretsiz okumalar (bu ağda ya da herkeste) doldu: plan ve paketle hemen sürer.
  const teklif = $derived(!acildi && (kota || s.kod === "ip_tavan" || s.kod === "gunluk_tavan") && !aboneMi() && satisMumkun());
  const ek = $derived(kota && aboneMi() && !durum.inceleme && satisMumkun());
  const ag = s.cizgiler.length === 6 ? altigram(s.cizgiler) : null;
  const kayitVar = !!okuma.defterId && defter().some((k) => k.id === okuma.defterId);
  // Kaldığın yerden devam: bu okumanın kaydı 30 dk içindeyse (izin, bölge ya da günlük sınır engeli yoksa, dakika varsa).
  const DEVAMSIZ = ["izin", "yas", "bolge", "bolge_el", "el_onay", "anahtar_yok", "gunluk_tavan", "ip_tavan"];
  const devam = $derived.by(() => {
    const d = devamKaydi();
    if (!d || d.kimlik !== okuma.kimlik || (DEVAMSIZ.includes(s.kod) && !acildi) || ucretliKapali()) return false;
    return durum.kalan_sn == null || durum.kalan_sn >= 15;
  });
  const YENIDEN = ["izin", "baglanti", "arka_plan", "yogun", "el_onay"];
  const yeniden = $derived(acildi || YENIDEN.includes(s.kod));

  const baslik = $derived.by(() => {
    if (kota && durum.inceleme) return t("The reading stopped.");
    if (kota) return aboneMi() ? t("This month's live minutes are used up.") : t("Your free minutes are used up.");
    if (s.kod === "izin") return t("Mantia needs camera and microphone access.");
    // Hiç başlamadan biten okuma "kesildi" demez.
    if (!acildi && !s.sureDk && (engel || s.kod === "baglanti")) return t("This reading couldn't start.");
    if (s.kod === "baglanti") return t("The connection dropped.");
    if (s.kod === "yogun") return t("All our guides are busy right now.");
    if (s.kod === "arka_plan") return t("The reading ended while you were away.");
    if (engel && !acildi) return t("The reading stopped.");
    if (s.ozet) return t("Your reading");
    if (s.sureDk === 1) return t("1 minute with {0}", rehber.ad);
    if (s.sureDk > 0) return t("{0} minutes with {1}", s.sureDk, rehber.ad);
    return t("Reading ended.");
  });

  const aciklama = $derived.by(() => {
    if (acildi) return "";
    if (kota) {
      if (durum.inceleme) return t("Today's review minutes are used up. They renew tomorrow.");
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

  // Paylaşım: rehberin kapanış sözü ve özeti (yoksa son notu), kartlar, altıgram ya da semboller ve okumanın fotoğrafı.
  const paylasilir = !engel && !!(s.ozet || s.sonNot || s.kartlar.length || s.semboller.length || s.bolumler.length || ag);
  const bitisAni = Date.now();
  const kartHazirla = () =>
    okumaPaylasimi({
      tur: tur?.id ?? "reading",
      turAd: tur ? tur.ad() : "Mantia",
      zaman: bitisAni,
      ozet: s.ozet ?? s.sonNot,
      kartlar: s.kartlar,
      cizgiler: s.cizgiler,
      semboller: s.semboller,
      bolumler: s.bolumler,
      foto: tur?.kamera ? s.kare : null,
    });
</script>

<div class="ekran son">
  <header class="ust-cubuk">
    <button class="ikon-dugme" onclick={() => git("oku")} aria-label={t("Back to readings")}><Simge ad="kapat" /></button>
    <span class="sag">
      <span class="etiket">{tur ? t("{0} · {1}", tur.ad(), saatYazi) : saatYazi}</span>
    </span>
  </header>

  <div class="icerik govde">
    <h1 class="h1">{baslik}</h1>
    {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

    {#if s.kare && !engel}
      <img class="kare" src={s.kare} alt={t("Photo from your reading")} />
    {/if}

    {#if s.kartlar.length}
      <div class="kartlar" {@attach kartYazilari}>
        {#each s.kartlar as k, i (i)}<TarotKarti kart={k} />{/each}
      </div>
    {/if}

    {#if ag}
      <div class="altigram yuzey">
        <AltigramCizimi cizgiler={s.cizgiler} genislik={96} />
        <div {@attach sigdir("b", "small")}>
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

    {#if s.bolumler.length && tur}
      <YorumMetni tur={tur.id} bolumler={s.bolumler} cizgiler={s.cizgiler} foto={s.kare} kisa />
    {:else if s.semboller.length}
      <section class="bolum">
        <h2 class="h3">{tur?.id === "cay" ? t("In your leaves") : tur?.id === "el" ? t("In your palm") : t("In your cup")}</h2>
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

    {#if paylasilir}
      <PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your reading")} />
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
        {#if OZELLIKLER.geriBak && okuma.defterId}<GeriBak id={okuma.defterId} />{/if}
      </section>
    {/if}

    <div class="eylemler">
      {#if devam}
        <button class="dugme" onclick={okumayaDevam}><Simge ad="devam" boyut={22} />{t("Continue where you left off")}</button>
        <p class="devam-notu">{t("{0} remembers where you were. Your minutes only run while {0} is with you.", rehber.ad)}</p>
      {:else if yeniden && tur}
        <button class="dugme" onclick={() => hazirlikAc(tur.id)}>{t("Try again")}</button>
      {/if}
      <button class={["dugme", { ikincil: devam || yeniden || teklif || ek }]} onclick={() => git("oku")}>{t("Back to readings")}</button>
      <button class="bag bildir" onclick={() => panelAc("bildir")}><Simge ad="bayrak" boyut={16} />{t("Report a problem with this reading")}</button>
    </div>

    <p class="eglence-notu">{t("For entertainment and self-reflection. Your guide is an AI and can be wrong.")}</p>
  </div>
</div>

<style>
.son {
  padding-bottom: calc(2rem + var(--alt));
}

.sag {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.sag .etiket {
  text-align: end;
  overflow-wrap: anywhere;
}

.govde {
  padding-top: 0.5rem;
  padding-bottom: 0.75rem;
}

.aciklama {
  margin-top: 0.75rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

.kare {
  width: 100%;
  max-height: min(calc(var(--ekran) * 0.46), 24rem);
  margin-top: 1.375rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.5rem;
  background: var(--kamera);
  object-fit: contain;
}

.kartlar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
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
  font-size: 2.125rem;
  line-height: 1;
}

.altigram b {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 520;
  line-height: 1.25;
}

.altigram small {
  color: var(--ikincil);
  font-size: 1rem;
}

.ozet {
  margin-top: 1.5rem;
  padding: 1.25rem;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--sicak-kart);
  box-shadow: var(--kart-golge);
}

.ozet::before {
  display: block;
  width: 2.375rem;
  height: 2px;
  margin-bottom: 0.875rem;
  border-radius: 99px;
  background: var(--vurgu-sinir);
  content: "";
}

.ozet blockquote {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 440;
  line-height: 1.52;
  letter-spacing: -0.012em;
  white-space: pre-line;
  text-wrap: pretty;
}

.ozet figcaption {
  margin-top: 0.875rem;
  color: var(--vurgu-yazi);
  font-size: 0.9375rem;
  font-weight: 680;
}

.semboller {
  margin-top: 0.625rem;
}

.semboller li {
  display: grid;
  grid-template-columns: 1.25rem minmax(0, 1fr);
  align-items: start;
  gap: 0.75rem;
  padding: 0.875rem 0;
  color: var(--vurgu-yazi);
}

.semboller li + li {
  border-top: 1px solid var(--cizgi);
}

.semboller b {
  display: block;
  color: var(--murekkep);
  font-size: 1.0625rem;
  line-height: 1.3;
}

.semboller small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.not {
  padding: 1.125rem;
}

.not-baslik {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-bottom: 0.875rem;
  color: var(--vurgu-yazi);
}

.not-baslik b {
  color: var(--murekkep);
  font-size: 1rem;
}

.not-eylem {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.not-eylem .dugme {
  background: var(--vurgu-zemin);
}

.not-eylem .dugme:disabled {
  background: var(--pasif);
}

.eylemler {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.875rem;
}

.bildir {
  justify-self: center;
  color: var(--ikincil);
  font-size: 1rem;
}

.devam-notu {
  margin-top: -0.25rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.5;
  text-align: center;
}
</style>
