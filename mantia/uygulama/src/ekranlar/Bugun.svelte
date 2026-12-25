<script lang="ts">
  // Bugün: kişiye özel ya da burca göre günlük yorum, Ay, sırada ne var, transitler, numeroloji, retrolar, yaklaşan gök olayları,
  // melek sayısı. Hesaplar telefonda; yorum metni sunucudan (o gün telefonda saklanır).
  import { untrack } from "svelte";
  import { dil, t } from "../dil/dil";
  import { ondalik, yuzde } from "../dil/sayi";
  import { saatDakika, tarih } from "../dil/tarih";
  import { aboneMi, benimHaritam, bildir, bugunTarih, git, gunlukBildirimAc, gunlukYorum, hatirlatmaDaveti, hatirlatmaDavetiVar, isaretAdi, isaretHatirla, kaydirmaYeri, kayit, kisiselYorum, kisiselYorumHazir, satisMumkun, ui } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { ayDurumu, ayGirisi, bostaAy, duruslar, geriGidenler, girisler, gunesDonusu, olayListesi, saturnDonusu, sonrakiEvreler, transitler, tutulmalar, type AnaEvre, type GokOlayi, type Transit, type Tutulma } from "../gok/gunluk";
  import { kisiselDongu, melekSayisi } from "../gok/sayi";
  import { CISIM_SEMBOL, ISARETLER, ISARET_SEMBOL, isaretBul, type Isaret } from "../gok/temel";
  import { tarihCoz } from "../gok/zaman";
  import { ayBurcuAnlami, cisimAdi, evreAdi, evreAnlami, geriAnlami, kisiselGunAnlami, melekAnlami, transitCumlesi } from "../icerik/anlamlar";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import { sigdir } from "../tasarim/sigdir";
  import { gunlukPaylasimi } from "../paylasim/icerik";

  // Gün (gece yarısı, ertesi gün öne gelen uygulama) ya da saat dönünce ekran yeni ana geçer; arada hesaplar yinelenmez.
  const gun = $derived(bugunTarih(new Date(ui.an)));
  const saatDilimi = $derived(`${gun} ${new Date(ui.an).getHours()}`);
  const simdi = $derived.by(() => {
    void saatDilimi;
    return new Date(untrack(() => ui.an));
  });
  const ay = $derived(ayDurumu(simdi));
  const yarinAy = $derived(ayDurumu(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1, 12)));
  const k = benimHaritam();
  const gunesIsareti: Isaret | null = k ? k.harita.cisimler.sun.isaret : null;
  let secilenIsaret = $state<Isaret>(gunesIsareti ?? ISARETLER.find((i) => i === kayit.isaret) ?? isaretBul(0));
  const isaret = $derived(gunesIsareti ?? secilenIsaret);

  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const gunVeSaat = (d: Date) => t("{0}, {1}", tarih(d, { weekday: "short", day: "numeric", month: "short" }), saatDakika(d));
  const gunKaldi = (d: Date) => Math.max(0, Math.ceil((d.getTime() - simdi.getTime()) / 86_400_000));

  // Ağır hesaplar ilk çizimden sonra.
  let hesap = $state<{
    giris: { an: Date; isaret: Isaret };
    bosta: { bas: Date; bit: Date; simdi: boolean };
    geri: ReturnType<typeof geriGidenler>;
    olaylar: GokOlayi[];
    transit: Transit[];
    saturn: ReturnType<typeof saturnDonusu>;
    donus: Date | null;
  } | null>(null);
  /** Yarın ya da sonraki ilk gök olayı. */
  const siradaki = $derived(hesap?.olaylar.find((o) => o.an >= new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1)));
  let tumTransitler = $state(false);

  // Günlük yorum
  let yorum = $state<{ baslik?: string; metin?: string; kisisel: boolean } | null>(null);
  let yorumYukleniyor = $state(true);
  let yorumHatasi = $state("");
  /** En son istek: başka burç seçilince ya da gün dönünce geç gelen yanıt ekrana yazılmaz. */
  let istek = 0;
  let yorumIzi = "";

  async function yorumYukle() {
    const no = ++istek;
    const iz = `${gun} ${isaret}`;
    if (iz !== yorumIzi) yorum = null;
    yorumIzi = iz;
    yorumYukleniyor = true;
    yorumHatasi = "";
    let yeni: typeof yorum = null;
    let hata = "";
    if (k && (aboneMi() || kisiselYorumHazir())) {
      const r = await kisiselYorum();
      if (r.ok && r.metin) yeni = { baslik: r.baslik, metin: r.metin, kisisel: true };
      else hata = r.neden ?? t("Couldn't write your reading right now. Try again in a moment.");
    }
    if (!yeni) {
      const r = await gunlukYorum(isaret);
      if (r) yeni = { baslik: r.baslik, metin: r.metin, kisisel: false };
      else hata ||= navigator.onLine === false ? t("Couldn't connect. Check your internet and try again.") : t("Couldn't write your reading right now. Try again in a moment.");
    }
    if (no !== istek) return;
    yorum = yeni;
    yorumHatasi = hata;
    yorumYukleniyor = false;
  }

  function isaretSec(i: Isaret) {
    secilenIsaret = i;
    isaretHatirla(i);
  }

  // Gün, burç ya da plan değişince (bildirimden açılışta plan ekrandan sonra okunur).
  const abone = $derived(aboneMi());
  $effect(() => {
    void [gun, isaret, abone];
    untrack(() => void yorumYukle());
  });

  $effect(() => {
    const an = simdi;
    const z = window.setTimeout(() => {
      hesap = {
        giris: ayGirisi(an),
        bosta: bostaAy(an),
        geri: geriGidenler(an),
        olaylar: olayListesi({
          durus: duruslar(an, 60),
          gir: girisler(an, 30, ["sun", "mercury", "venus", "mars", "jupiter", "saturn"]),
          evre: sonrakiEvreler(an, 4),
          tutulma: tutulmalar(an, 365).slice(0, 4),
        }),
        transit: k ? transitler(k.harita, an) : [],
        saturn: k ? saturnDonusu(k.harita, an) : null,
        donus: k ? gunesDonusu(k.harita, an) : null,
      };
    }, 30);
    return () => clearTimeout(z);
  });

  // Sabah hatırlatmasına davet: yorum okunduktan sonra, bir kez.
  const davet = $derived(!!yorum && hatirlatmaDavetiVar());
  $effect(() => {
    if (davet) hatirlatmaDaveti("goruldu");
  });
  async function hatirlatmaAc() {
    if (await gunlukBildirimAc()) bildir(t("Reminder set for {0}.", saatDakika(new Date(2000, 0, 1, 8))));
  }

  // Numeroloji
  const dogum = kayit.profil?.dogum ? tarihCoz(kayit.profil.dogum.tarih) : null;
  const dongu = $derived(dogum ? kisiselDongu(dogum.ay, dogum.gun, { yil: simdi.getFullYear(), ay: simdi.getMonth() + 1, gun: simdi.getDate() }) : null);

  // Melek sayısı
  let melekGirdi = $state("");
  const melek = $derived(melekSayisi(melekGirdi));
  const melekOkuma = $derived(melek ? melekAnlami(melek.sayi, melek.desen, melek.kok) : null);

  // Paylaşım: günün yorumu, burç, Ay'ın evresi ve burcu.
  const kartHazirla = () =>
    gunlukPaylasimi({
      isaretAd: isaretAdi(isaret),
      baslik: yorum?.baslik,
      metin: yorum?.metin ?? "",
      kisisel: !!yorum?.kisisel,
      evre: evreAdi(ay.evre),
      ay: t("Moon in {0}", isaretAdi(ay.isaret)),
    });

  // Dolunayın halk adı (Cold Moon, Wolf Moon) İngilizcede yerleşiktir, öteki dillerde yalnız "dolunay" denir.
  const evreYazi = (e: AnaEvre) =>
    e.tur === "full"
      ? (e.ad && dil() === "en" ? t("{0} Moon", bas(e.ad === "hunters" ? "hunter's" : e.ad)) : t("Full Moon")) + (e.super ? ` · ${t("supermoon")}` : "") + (e.mavi ? ` · ${t("blue moon")}` : "")
      : e.tur === "new"
        ? t("New Moon")
        : e.tur === "first-quarter"
          ? t("First quarter")
          : t("Last quarter");
  const tutulmaYazi = (x: Tutulma) => (x.tur === "solar" ? t("{0} solar eclipse", t(bas(x.cesit))) : t("{0} lunar eclipse", t(bas(x.cesit))));
</script>

{#snippet olaySatiri(o: GokOlayi)}
  <li>
    {#if o.ne === "durus"}
      <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[o.x.cisim]}</span>
      <span class="dolgu">
        <b>{o.x.tur === "retrograde" ? t("{0} turns retrograde", cisimAdi(o.x.cisim)) : t("{0} turns direct", cisimAdi(o.x.cisim))}</b>
        <small>{tarihYaz(o.an.getTime())} · {o.x.derece}° {isaretAdi(o.x.isaret)}</small>
      </span>
    {:else if o.ne === "evre"}
      <span class="glif" aria-hidden="true"><AyEvresi aci={o.x.tur === "new" ? 0 : o.x.tur === "first-quarter" ? 90 : o.x.tur === "full" ? 180 : 270} aydinlik={o.x.tur === "new" ? 0 : o.x.tur === "full" ? 1 : 0.5} boyut={24} /></span>
      <span class="dolgu"><b>{t("{0} in {1}", evreYazi(o.x), isaretAdi(o.x.isaret))}</b><small>{gunVeSaat(o.an)}</small></span>
    {:else if o.ne === "giris"}
      <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[o.x.cisim]}</span>
      <span class="dolgu"><b>{t("{0} enters {1}", cisimAdi(o.x.cisim), isaretAdi(o.x.isaret))}</b><small>{tarihYaz(o.an.getTime())}{o.x.geri ? ` · ${t("retrograde")}` : ""}</small></span>
    {:else}
      <span class="glif" aria-hidden="true"><Simge ad={o.x.tur === "solar" ? "gunes" : "ay"} boyut={20} /></span>
      <span class="dolgu"><b>{t("{0} in {1}", tutulmaYazi(o.x), isaretAdi(o.x.isaret))}</b><small>{tarihYaz(o.an.getTime())} {o.an.getFullYear()}</small></span>
    {/if}
  </li>
{/snippet}

<svelte:window ononline={() => !yorum && !yorumYukleniyor && void yorumYukle()} />

<div class="ekran sekmeli" {@attach kaydirmaYeri("bugun")}>
  <div class="icerik">
    <header class="bas">
      <p class="ust-yazi">{tarih(simdi, { weekday: "long", day: "numeric", month: "long" })}</p>
      <h1 class="h1">{t("Today")}</h1>
    </header>

    <section class="bolum">
      <div class="bolum-baslik">
        <h2 {@attach sigdir()}>{yorum?.kisisel ? t("Your reading") : t("{0} today", isaretAdi(isaret))}</h2>
        {#if yorum?.kisisel}<span class="cip altin">{t("Personal")}</span>{/if}
      </div>

      {#if !k}
        <div class="isaretler" role="radiogroup" aria-label={t("Your sign")}>
          {#each ISARETLER as i (i)}
            <button role="radio" aria-checked={secilenIsaret === i} class={["isaret-dugme", { sec: secilenIsaret === i }]} onclick={() => isaretSec(i)} aria-label={isaretAdi(i)}>
              <span class="isaret">{ISARET_SEMBOL[i]}</span>
            </button>
          {/each}
        </div>
      {/if}

      <article class="yorum yuzey" aria-busy={yorumYukleniyor}>
        {#if yorumYukleniyor && !yorum}
          <div class="iskelet" aria-hidden="true"><i></i><i></i><i></i></div>
        {:else if yorum?.metin}
          {#if yorum.baslik}<h3 class="h3">{yorum.baslik}</h3>{/if}
          <p>{yorum.metin}</p>
        {/if}
        {#if yorumHatasi}<p class="kucuk-not">{yorumHatasi}</p>{/if}
        {#if !yorumYukleniyor && (yorumHatasi || !yorum)}<button class="dugme ikincil tekrar" onclick={() => void yorumYukle()}>{t("Try again")}</button>{/if}
      </article>

      {#if yorum && !yorumYukleniyor}
        {#key `${isaret}:${yorum?.metin ?? ""}`}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share today's reading")} />{/key}
      {/if}

      {#if davet}
        <div class="davet yuzey">
          <button class="davet-dugme" onclick={hatirlatmaAc}>
            <Simge ad="zil" boyut={22} />
            <span class="dolgu"><b>{t("Morning reading reminder")}</b><small>{t("Each day's Moon and your reading")}</small></span>
          </button>
          <button class="ikon-dugme" onclick={() => hatirlatmaDaveti("kapat")} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
        </div>
      {/if}

      {#if !yorum?.kisisel}
        {#if !k}
          <button class="cagri yuzey" onclick={() => git("kurulum")}>
            <Simge ad="harita" boyut={22} />
            <span class="dolgu"><b>{t("Make Today about you")}</b><small>{t("Add your birth details to see the transits touching your own chart.")}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {:else if satisMumkun()}
          <button class="cagri yuzey" onclick={() => git("abonelik")}>
            <Simge ad="kilit" boyut={22} />
            <span class="dolgu"><b>{t("Your personal daily reading")}</b><small>{t("Written each morning from your chart and today's transits. Included with Mantia Plus.")}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
      {/if}
    </section>

    <section class="ay-karti">
      <div class="ay-ust">
        <AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={84} />
        <div>
          <p class="ust-yazi">{evreAdi(ay.evre)} · {yuzde(ay.aydinlik)}</p>
          <h2 {@attach sigdir()}>{t("Moon in {0}", isaretAdi(ay.isaret))} <span class="isaret">{ISARET_SEMBOL[ay.isaret]}</span></h2>
        </div>
      </div>
      <p class="ay-metin">{evreAnlami(ay.evre)} {ayBurcuAnlami(ay.isaret)}</p>
      {#if hesap}
        <div class="ay-alt">
          {#if hesap.bosta.simdi}
            <span class="cip uyari-cip"><Simge ad="kum" boyut={15} />{t("Void of course until {0}", saatDakika(hesap.bosta.bit))}</span>
          {/if}
          <span class="cip">{t("Enters {0} {1}", isaretAdi(hesap.giris.isaret), gunVeSaat(hesap.giris.an))}</span>
        </div>
      {/if}
    </section>

    {#if hesap}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Coming up")}</h2></div>
        <ul class="satirlar yuzey">
          <li>
            <span class="glif" aria-hidden="true"><AyEvresi aci={yarinAy.aci} aydinlik={yarinAy.aydinlik} boyut={24} /></span>
            <span class="dolgu"><b>{t("Moon in {0}", isaretAdi(yarinAy.isaret))}</b><small>{t("{0} · {1}", t("Tomorrow"), evreAdi(yarinAy.evre))}</small></span>
          </li>
          {#if siradaki}{@render olaySatiri(siradaki)}{/if}
        </ul>
      </section>
    {/if}

    {#if k && hesap}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Transits to your chart")}</h2></div>
        {#if hesap.transit.length}
          <ul class="satirlar yuzey">
            {#each hesap.transit.slice(0, tumTransitler ? 24 : 5) as x, i (i)}
              {const c = $derived(transitCumlesi(x.transit, x.natal, x.tur))}
              <li>
                <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[x.transit]}</span>
                <span class="dolgu">
                  <b>{c.baslik}</b>
                  <small>{c.tema} · {ondalik(x.orb)}° · {x.yaklasiyor ? t("building") : t("easing")}</small>
                </span>
              </li>
            {/each}
          </ul>
          {#if hesap.transit.length > 5}
            <button class="bag" onclick={() => (tumTransitler = !tumTransitler)}>{tumTransitler ? t("Show fewer") : t("Show all {0}", hesap.transit.length)}</button>
          {/if}
        {:else}
          <p class="kucuk-not">{t("No close transits today. A quiet sky for you.")}</p>
        {/if}

        {#if hesap.saturn}
          <div class="ozel yuzey">
            <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL.saturn}</span>
            <div>
              <b>{hesap.saturn.durum === "active" ? t("Your Saturn return is here") : hesap.saturn.durum === "approaching" ? t("Your Saturn return is approaching") : t("You've just come through your Saturn return")}</b>
              <small>{t("Saturn comes back to where it was when you were born, about every 29 years. It's a classic time to grow up a little more: commitments, limits and what you're building.")}</small>
              <small class="tarihler">{t("Exact: {0}", hesap.saturn.gecisler.map((d) => tarihYaz(d.getTime()) + " " + d.getFullYear()).join(" · "))}</small>
            </div>
          </div>
        {/if}

        {#if hesap.donus}
          <div class="ozel yuzey">
            <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL.sun}</span>
            <div>
              <b>{gunKaldi(hesap.donus) === 0 ? t("Happy solar return!") : t("Solar return in {0} days", gunKaldi(hesap.donus))}</b>
              <small>{t("The Sun returns to its exact birth position on {0}. Your astrological new year.", tarihYaz(hesap.donus.getTime()))}</small>
            </div>
          </div>
        {/if}
      </section>
    {/if}

    {#if dongu}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Your numbers today")}</h2></div>
        <div class="sayilar" {@attach sigdir("span")}>
          <div class="yuzey"><span>{t("Personal year")}</span><b>{dongu.yil}</b></div>
          <div class="yuzey"><span>{t("Month")}</span><b>{dongu.ay}</b></div>
          <div class="yuzey altin-kutu"><span>{t("Day")}</span><b>{dongu.gun}</b></div>
        </div>
        <p class="kucuk-not">{kisiselGunAnlami(dongu.gun)}</p>
      </section>
    {/if}

    {#if hesap}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("The sky this month")}</h2></div>
        <ul class="satirlar yuzey">
          {#each hesap.geri.filter((c) => c !== "pluto" || hesap!.geri.length < 3) as c (c)}
            <li>
              <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[c]}</span>
              <span class="dolgu"><b>{t("{0} is retrograde", cisimAdi(c))}</b><small>{geriAnlami(c)}</small></span>
            </li>
          {/each}
          {#each hesap.olaylar as o, i (i)}{@render olaySatiri(o)}{/each}
        </ul>
      </section>
    {:else}
      <div class="iskelet bolum" aria-hidden="true"><i></i><i></i><i></i></div>
    {/if}

    <section class="bolum">
      <div class="bolum-baslik"><h2>{t("Seeing a number?")}</h2></div>
      <input class="alan" type="text" inputmode="numeric" maxlength="8" placeholder={t("Like 11:11 or 444")} bind:value={melekGirdi} aria-label={t("Angel number")} />
      {#if melek && melekOkuma}
        <div class="melek yuzey" aria-live="polite">
          <b class="melek-sayi">{melek.sayi}</b>
          <p>{t("Often read as a sign of {0}.", melekOkuma.anlam)}</p>
          <small>{melekOkuma.desen}</small>
        </div>
      {/if}
    </section>

    <p class="eglence-notu">{t("For entertainment and self-reflection, not prediction or advice.")}</p>
  </div>
</div>

<style>
.ay-karti {
  position: relative;
  isolation: isolate;
  margin-top: 2rem;
  overflow: hidden;
  padding: 1.3125rem 1.1875rem;
  border: 1px solid var(--gok-ince);
  border-radius: 1.5rem;
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
}

.ay-ust {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.ay-ust::before {
  position: absolute;
  z-index: -1;
  top: 50%;
  inset-inline-start: calc(42px - 3.1875rem);
  width: 6.375rem;
  height: 6.375rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  box-shadow: var(--ay-hale);
  content: "";
  transform: translateY(-50%);
}

.ay-ust > div {
  min-width: 0;
}

.ay-ust .ust-yazi {
  color: var(--gok-altin);
  font-size: 0.75rem;
  letter-spacing: 0.095em;
}

.ay-ust h2 {
  margin-top: 0.375rem;
  font-family: var(--baslik);
  font-size: clamp(1.375rem, 6.25vw, 1.875rem);
  font-weight: 505;
  line-height: 1.16;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.ay-ust .isaret {
  color: var(--gok-altin);
  font-size: 0.9em;
}

.ay-metin {
  margin-top: 1.125rem;
  color: var(--gok-yazi);
  font-size: 1.0625rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.ay-alt {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.875rem;
  border-top: 1px solid var(--gok-ince);
}

.ay-alt .cip {
  min-height: 1.75rem;
  padding: 0.3125rem 0.625rem;
  background: var(--gok-yuzey);
  color: var(--gok-ikincil);
  font-size: 0.875rem;
}

.ay-alt .uyari-cip {
  background: var(--gok-altin-zemin);
  color: var(--gok-altin);
}

.isaretler {
  display: grid;
  grid-template-columns: repeat(6, minmax(44px, 1fr));
  gap: 0.375rem;
  margin-bottom: 0.875rem;
}

.isaret-dugme {
  display: grid;
  place-items: center;
  min-height: 3rem;
  border: 1px solid var(--sinir);
  border-radius: 0.9375rem;
  background: var(--beyaz);
  color: var(--ikincil);
  font-size: 1.375rem;
}

.isaret-dugme.sec {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  box-shadow: var(--secim-golge);
}

.yorum {
  padding: 1.3125rem 1.1875rem;
}

.yorum .h3 {
  margin-bottom: 0.75rem;
  color: var(--vurgu-yazi);
  font-size: 1.5rem;
}

.yorum p {
  font-size: 1.0625rem;
  line-height: 1.65;
  white-space: pre-line;
  text-wrap: pretty;
}

.yorum .kucuk-not {
  font-size: 1rem;
}

.yorum .kucuk-not:first-child {
  margin-top: 0;
}

.yorum .tekrar {
  margin-top: 1rem;
}

.davet {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-top: 1.5rem;
  padding: 0.375rem;
}

.davet-dugme {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 0.8125rem;
  min-width: 0;
  padding: 0.625rem;
  color: var(--murekkep);
  text-align: start;
}

.davet-dugme > :global(svg) {
  flex: 0 0 auto;
  color: var(--vurgu-yazi);
}

.davet b {
  font-size: 1.0625rem;
  line-height: 1.35;
}

.ozel {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  margin-top: 0.75rem;
  padding: 1rem;
}

.ozel b,
.ozel small {
  display: block;
  font-size: 1rem;
}

.ozel small {
  margin-top: 0.375rem;
  color: var(--ikincil);
  line-height: 1.5;
}

.ozel .tarihler {
  margin-top: 0.625rem;
  color: var(--vurgu-yazi);
  font-weight: 650;
}

.sayilar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5625rem;
}

.sayilar div {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.625rem;
  min-height: 6.25rem;
  padding: 0.9375rem 0.75rem;
}

.sayilar span {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 650;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.sayilar b {
  font-family: var(--baslik);
  font-size: 2.125rem;
  font-weight: 490;
  line-height: 1;
}

.altin-kutu {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
  color: var(--vurgu-yazi);
}

.melek {
  margin-top: 0.75rem;
  padding: 1.125rem;
}

.melek-sayi {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 2rem;
  font-weight: 490;
  line-height: 1.2;
  letter-spacing: 0.045em;
}

.melek p,
.melek small {
  display: block;
  margin-top: 0.5rem;
  font-size: 1rem;
  line-height: 1.5;
}

.melek small {
  color: var(--ikincil);
}

@media (max-width: 370px) {
  .ay-karti {
    padding-inline: 1rem;
  }

  .ay-ust {
    gap: 0.75rem;
  }
}
</style>
