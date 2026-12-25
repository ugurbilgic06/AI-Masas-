<script lang="ts">
  // Okuma sonu: başlıkta kişinin sorusu, altında okunan şey ve bölümlerin metni (SonucMasasi), rehberin özeti, paylaşım,
  // deftere not; süre bittiyse plan teklifi.
  import { onDestroy } from "svelte";
  import { t } from "../dil/dil";
  import { saatDakika } from "../dil/tarih";
  import { aboneMi, defter, devamKaydi, durum, git, hazirlikAc, kayitNotu, okuma, okumayaDevam, panelAc, satisMumkun, ucretliKapali, ui } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import type { Sonuc } from "../okuma/motor.svelte";
  import { rehberBul } from "../okuma/rehberler";
  import { kayit } from "../cekirdek/uygulama.svelte";
  import { altigram } from "../okuma/iching";
  import { okumaPaylasimi } from "../paylasim/icerik";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import GeriBak from "../tasarim/bilesenler/GeriBak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import SonucMasasi from "../tasarim/bilesenler/SonucMasasi.svelte";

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

  // Okumada bir şey bulunduysa başlık kişinin sorusudur; okumanın nasıl bittiği altında yazar.
  const icerikVar = !!(s.ozet || s.kartlar.length || s.semboller.length || s.bolumler.length || ag);
  const soru = icerikVar ? (defter().find((k) => k.id === okuma.defterId)?.niyet ?? null) : null;
  // Tek ana eylem: okuma olağan bittiyse sıradaki bölüm; kesildiyse ya da teklif varsa alttaki düğme.
  const sakin = $derived(s.kod !== "kullanici" || teklif || ek);
  const ilerler = $derived(!sakin && s.bolumler.filter((b) => b.tip === "parca").length > 1);

  const defterId = okuma.defterId;
  let not = $state(okuma.defterId ? (defter().find((k) => k.id === okuma.defterId)?.not ?? "") : "");
  let notKaydedildi = $state(false);
  function notuKaydet() {
    if (!defterId) return;
    kayitNotu(defterId, not);
    notKaydedildi = true;
  }
  /** Kaydet'e basılmadan alandan ya da ekrandan çıkılırsa yazılan kaybolmaz. */
  function notuSakla() {
    if (defterId && not.trim() !== (defter().find((k) => k.id === defterId)?.not ?? "")) notuKaydet();
  }
  onDestroy(notuSakla);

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
    {#if soru}
      <h1 class={soru.length > 60 ? "h2" : "h1"}><bdi>{soru}</bdi></h1>
      {#if baslik !== t("Your reading")}<p class="durum">{baslik}</p>{/if}
    {:else}
      <h1 class="h1">{baslik}</h1>
    {/if}
    {#if aciklama}<p class="aciklama">{aciklama}</p>{/if}

    <SonucMasasi
      tur={tur?.id ?? ""}
      bolumler={s.bolumler}
      kartlar={s.kartlar}
      cizgiler={s.cizgiler}
      semboller={s.semboller}
      sembolBaslik={tur?.id === "cay" ? t("In your leaves") : tur?.id === "el" ? t("In your palm") : t("In your cup")}
      foto={engel && !s.bolumler.length ? null : s.kare}
      {sakin}
    />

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

    <p class="eglence-notu">{t("For entertainment and self-reflection. Your guide is an AI and can be wrong.")}</p>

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
      <section class="bolum not">
        <div class="not-baslik">
          <h2 class="h3">{t("Saved to your journal")}</h2>
          <button class="bag" onclick={() => git("defter")}>{t("Open journal")}</button>
        </div>
        <textarea class="alan" rows="3" maxlength="2000" placeholder={t("How does it feel? Add a note for later.")} bind:value={not} oninput={() => (notKaydedildi = false)} onblur={notuSakla}></textarea>
        <div class="not-eylem">
          <button class="dugme ikincil orta" onclick={notuKaydet} disabled={notKaydedildi}>{notKaydedildi ? t("Saved") : t("Save note")}</button>
        </div>
        {#if OZELLIKLER.geriBak && okuma.defterId}<GeriBak id={okuma.defterId} />{/if}
      </section>
    {/if}

    <div class="eylemler">
      {#if devam}
        <button class={["dugme", { ikincil: ilerler }]} onclick={okumayaDevam}><Simge ad="devam" boyut={22} />{t("Continue where you left off")}</button>
        <p class="devam-notu">{t("{0} remembers where you were. Your minutes only run while {0} is with you.", rehber.ad)}</p>
      {:else if yeniden && tur}
        <button class="dugme" onclick={() => hazirlikAc(tur.id)}>{t("Try again")}</button>
      {/if}
      <button class={["dugme", { ikincil: devam || yeniden || teklif || ek || ilerler }]} onclick={() => git("oku")}>{t("Back to readings")}</button>
      <button class="bag bildir" onclick={() => panelAc("bildir")}><Simge ad="bayrak" boyut={16} />{t("Report a problem with this reading")}</button>
    </div>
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

.durum {
  margin-top: 0.5rem;
  color: var(--vurgu-yazi);
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.aciklama {
  margin-top: 0.5rem;
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.ozet {
  margin-top: 2rem;
}

.ozet blockquote {
  font-size: 1.3125rem;
  font-weight: 560;
  font-stretch: 94%;
  line-height: 1.38;
  letter-spacing: -0.012em;
  white-space: pre-line;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

.ozet figcaption {
  margin-top: 0.625rem;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 620;
}

.not-baslik {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  margin-bottom: 0.375rem;
}

.not-baslik .bag {
  color: var(--murekkep);
}

.not-eylem {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.75rem;
}

.not-eylem .dugme {
  min-height: 44px;
  padding: 0.5rem 1rem;
  font-size: 1rem;
}

.eylemler {
  display: grid;
  gap: 0.75rem;
  margin-top: 2.25rem;
}

.bildir {
  justify-self: center;
  color: var(--ikincil);
}

.devam-notu {
  margin-top: -0.25rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.45;
  text-align: center;
  text-wrap: pretty;
}
</style>
