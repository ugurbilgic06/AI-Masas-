<script lang="ts">
  // Bugün: kişiye özel ya da burca göre günlük yorum, Ay, sırada ne var, transitler, numeroloji, retrolar, yaklaşan gök olayları,
  // melek sayısı. Hesaplar telefonda; yorum metni sunucudan (o gün telefonda saklanır). Yorum, masaya bırakılmış günün
  // kâğıdıdır; Ay köşesine konmuş bir tabaktır, gerisi örtünün üstünde ince çizgili satırlardır.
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
  import Tabak from "../tasarim/bilesenler/Tabak.svelte";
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
  // Doğum bilgisi yoksa burç seçilmeden yorum gösterilmez: kişi başkasının burcunu okumasın.
  let secilenIsaret = $state<Isaret | null>(gunesIsareti ?? ISARETLER.find((i) => i === kayit.isaret) ?? null);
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
  /** "The sky this month": önümüzdeki 31 gün; yukarıda yazan sıradaki olay yinelenmez, tutulmalar kendi bölümündedir. */
  const buAy = $derived(hesap?.olaylar.filter((o) => o.ne !== "tutulma" && o !== siradaki && o.an.getTime() - simdi.getTime() < 31 * 86_400_000) ?? []);
  const tutulmaListesi = $derived(hesap?.olaylar.filter((o) => o.ne === "tutulma" && o !== siradaki) ?? []);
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
    if (!isaret) {
      yorum = null;
      yorumYukleniyor = false;
      return;
    }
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
      isaretAd: isaret ? isaretAdi(isaret) : "",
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
      <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[o.x.cisim]}</span>
      <span class="dolgu yan">
        <b>{o.x.tur === "retrograde" ? t("{0} turns retrograde", cisimAdi(o.x.cisim)) : t("{0} turns direct", cisimAdi(o.x.cisim))}</b>
        <small class="ayrik"><span>{tarihYaz(o.an.getTime())}</span><span>{o.x.derece}° {isaretAdi(o.x.isaret)}</span></small>
      </span>
    {:else if o.ne === "evre"}
      <span class="im" aria-hidden="true"><AyEvresi aci={o.x.tur === "new" ? 0 : o.x.tur === "first-quarter" ? 90 : o.x.tur === "full" ? 180 : 270} aydinlik={o.x.tur === "new" ? 0 : o.x.tur === "full" ? 1 : 0.5} boyut={22} /></span>
      <span class="dolgu yan"><b>{t("{0} in {1}", evreYazi(o.x), isaretAdi(o.x.isaret))}</b><small>{gunVeSaat(o.an)}</small></span>
    {:else if o.ne === "giris"}
      <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[o.x.cisim]}</span>
      <span class="dolgu yan"><b>{t("{0} enters {1}", cisimAdi(o.x.cisim), isaretAdi(o.x.isaret))}</b><small class="ayrik"><span>{tarihYaz(o.an.getTime())}</span>{#if o.x.geri}<span>{t("retrograde")}</span>{/if}</small></span>
    {:else}
      <span class="im" aria-hidden="true"><Simge ad={o.x.tur === "solar" ? "gunes" : "ay"} boyut={20} /></span>
      <span class="dolgu yan"><b>{t("{0} in {1}", tutulmaYazi(o.x), isaretAdi(o.x.isaret))}</b><small>{tarihYaz(o.an.getTime())} {o.an.getFullYear()}</small></span>
    {/if}
  </li>
{/snippet}

<svelte:window ononline={() => !yorum && !yorumYukleniyor && void yorumYukle()} />

<div class="ekran sekmeli" {@attach kaydirmaYeri("bugun")}>
  <div class="icerik">
    <header class="bas">
      <h1 class="h1">{t("Today")}</h1>
    </header>

    <section class="yaprak yuzey">
      <p class="gun">
        <span class="yalniz-okuyucu">{tarih(simdi, { weekday: "long", day: "numeric", month: "long" })}</span>
        <span class="gun-sayi" aria-hidden="true">{simdi.getDate()}</span>
        <span class="gun-ad" aria-hidden="true"><b>{tarih(simdi, { weekday: "long" })}</b> <span>{tarih(simdi, { month: "long", year: "numeric" })}</span></span>
      </p>
      <span class="ay-tabak"><Tabak boyut="100%"><AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={84} /></Tabak></span>

      <div class="yorum-ust">
        <h2 {@attach sigdir()}>{yorum?.kisisel ? t("Your reading") : isaret ? t("{0} today", isaretAdi(isaret)) : t("Your sign")}</h2>
        {#if yorum?.kisisel}<span class="cip">{t("Personal")}</span>{/if}
      </div>

      {#if !k}
        <div class="isaretler" role="radiogroup" aria-label={t("Your sign")} {@attach sigdir("small")}>
          {#each ISARETLER as i (i)}
            <button role="radio" aria-checked={secilenIsaret === i} class={["isaret-dugme", { sec: secilenIsaret === i }]} onclick={() => isaretSec(i)}>
              <span class="isaret" aria-hidden="true">{ISARET_SEMBOL[i]}</span>
              <small>{isaretAdi(i)}</small>
            </button>
          {/each}
        </div>
      {/if}

      {#if isaret}
      <article class="yorum" aria-busy={yorumYukleniyor}>
        {#if yorumYukleniyor && !yorum}
          <div class="iskelet" aria-hidden="true"><i></i><i></i><i></i></div>
        {:else if yorum?.metin}
          {#if yorum.baslik}<h3 class="h2">{yorum.baslik}</h3>{/if}
          <p>{yorum.metin}</p>
        {/if}
        {#if yorumHatasi}<p class="kucuk-not">{yorumHatasi}</p>{/if}
        {#if !yorumYukleniyor && (yorumHatasi || !yorum)}<button class="dugme ikincil tekrar" onclick={() => void yorumYukle()}>{t("Try again")}</button>{/if}
      </article>
      {/if}
    </section>

    {#if yorum && !yorumYukleniyor}
      {#key `${isaret}:${yorum?.metin ?? ""}`}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share today's reading")} />{/key}
    {/if}

    {#if davet || (!yorum?.kisisel && (!k || satisMumkun()))}
      <div class="cagrilar">
        {#if davet}
          <div class="davet">
            <button class="gecis" onclick={hatirlatmaAc}>
              <span class="dolgu"><b>{t("Morning reading reminder")}</b><small>{t("Each day's Moon and your reading")}</small></span>
            </button>
            <button class="ikon-dugme" onclick={() => hatirlatmaDaveti("kapat")} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
          </div>
        {/if}
        {#if !yorum?.kisisel}
          {#if !k}
            <button class="gecis" onclick={() => git("kurulum")}>
              <span class="dolgu"><b>{t("Make Today about you")}</b><small>{t("Add your birth details to see the transits touching your own chart.")}</small></span>
              <Simge ad="sag" boyut={18} />
            </button>
          {:else if satisMumkun()}
            <button class="gecis" onclick={() => git("abonelik")}>
              <span class="dolgu"><b>{t("Your personal daily reading")}</b><small>{t("Written each morning from your chart and today's transits. Included with Mantia Plus.")}</small></span>
              <Simge ad="sag" boyut={18} />
            </button>
          {/if}
        {/if}
      </div>
    {/if}

    <section class="bolum ay-bolum">
      <h2 class="h2" {@attach sigdir()}>{t("Moon in {0}", isaretAdi(ay.isaret))} <span class="isaret" aria-hidden="true">{ISARET_SEMBOL[ay.isaret]}</span></h2>
      <p class="ust-yazi ayrik"><span>{evreAdi(ay.evre)}</span><span>{yuzde(ay.aydinlik)}</span></p>
      <p class="ay-metin">{evreAnlami(ay.evre)} {ayBurcuAnlami(ay.isaret)}</p>
      {#if hesap}
        <p class="ay-alt">
          {#if hesap.bosta.simdi}<b>{t("Void of course until {0}", saatDakika(hesap.bosta.bit))}</b>{/if}
          <span>{t("Enters {0} {1}", isaretAdi(hesap.giris.isaret), gunVeSaat(hesap.giris.an))}</span>
        </p>
      {/if}
    </section>

    {#if hesap}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Coming up")}</h2></div>
        <ul class="cizgili">
          <li>
            <span class="im" aria-hidden="true"><AyEvresi aci={yarinAy.aci} aydinlik={yarinAy.aydinlik} boyut={22} /></span>
            <span class="dolgu"><b>{t("Moon in {0}", isaretAdi(yarinAy.isaret))}</b><small class="ayrik"><span>{t("Tomorrow")}</span><span>{evreAdi(yarinAy.evre)}</span></small></span>
          </li>
          {#if siradaki}{@render olaySatiri(siradaki)}{/if}
        </ul>
      </section>
    {/if}

    {#if k && hesap}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Transits to your chart")}</h2></div>
        {#if hesap.transit.length}
          <ul class="cizgili">
            {#each hesap.transit.slice(0, tumTransitler ? 24 : 5) as x, i (i)}
              {const c = $derived(transitCumlesi(x.transit, x.natal, x.tur))}
              <li>
                <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[x.transit]}</span>
                <span class="dolgu">
                  <b>{c.baslik}</b>
                  <small class="ayrik"><span>{c.tema}</span><span>{ondalik(x.orb)}°, {x.yaklasiyor ? t("building") : t("easing")}</span></small>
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

        {#if hesap.saturn || hesap.donus}
          <ul class="cizgili donusler">
            {#if hesap.saturn}
              <li>
                <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL.saturn}</span>
                <span class="dolgu">
                  <b>{hesap.saturn.durum === "active" ? t("Your Saturn return is here") : hesap.saturn.durum === "approaching" ? t("Your Saturn return is approaching") : t("You've just come through your Saturn return")}</b>
                  <small>{t("Saturn comes back to where it was when you were born, about every 29 years. It's a classic time to grow up a little more: commitments, limits and what you're building.")}</small>
                  <small class="tarihler">{t("Exact: {0}", hesap.saturn.gecisler.map((d) => tarihYaz(d.getTime()) + " " + d.getFullYear()).join(" · "))}</small>
                </span>
              </li>
            {/if}
            {#if hesap.donus}
              <li>
                <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL.sun}</span>
                <span class="dolgu">
                  <b>{gunKaldi(hesap.donus) === 0 ? t("Happy solar return!") : t("Solar return in {0} days", gunKaldi(hesap.donus))}</b>
                  <small>{t("The Sun returns to its exact birth position on {0}. Your astrological new year.", tarihYaz(hesap.donus.getTime()))}</small>
                </span>
              </li>
            {/if}
          </ul>
        {/if}
      </section>
    {/if}

    {#if dongu}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Your numbers today")}</h2></div>
        <div class="bugun-sayi">
          <b>{dongu.gun}</b>
          <p><span class="ust-yazi">{t("Day")}</span>{kisiselGunAnlami(dongu.gun)}</p>
        </div>
        <dl class="dongu">
          <div><dt>{t("Personal year")}</dt><dd>{dongu.yil}</dd></div>
          <div><dt>{t("Month")}</dt><dd>{dongu.ay}</dd></div>
        </dl>
      </section>
    {/if}

    {#if hesap}
      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("The sky this month")}</h2></div>
        <ul class="cizgili">
          {#each hesap.geri.filter((c) => c !== "pluto" || hesap!.geri.length < 3) as c (c)}
            <li>
              <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[c]}</span>
              <span class="dolgu"><b>{t("{0} is retrograde", cisimAdi(c))}</b><small>{geriAnlami(c)}</small></span>
            </li>
          {/each}
          {#each buAy as o, i (i)}{@render olaySatiri(o)}{/each}
        </ul>
      </section>
      {#if tutulmaListesi.length}
        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Eclipses ahead")}</h2></div>
          <ul class="cizgili">
            {#each tutulmaListesi as o, i (i)}{@render olaySatiri(o)}{/each}
          </ul>
        </section>
      {/if}
    {:else}
      <div class="iskelet bolum" aria-hidden="true"><i></i><i></i><i></i></div>
    {/if}

    <section class="bolum">
      <div class="bolum-baslik"><h2>{t("Seeing a number?")}</h2></div>
      <input class="alan" type="text" inputmode="numeric" maxlength="8" placeholder={t("Like 11:11 or 444")} bind:value={melekGirdi} aria-label={t("Angel number")} />
      {#if melek && melekOkuma}
        <div class="melek" aria-live="polite">
          <b class="melek-sayi">{melek.sayi}</b>
          <div><p>{t("Often read as a sign of {0}.", melekOkuma.anlam)}</p><small>{melekOkuma.desen}</small></div>
        </div>
      {/if}
    </section>

    <p class="eglence-notu">{t("For entertainment and self-reflection, not prediction or advice.")}</p>
  </div>
</div>

<style>
/* Günün kâğıdı: köşesine Ay'ın tabağı konmuş takvim yaprağı. */
.yaprak {
  position: relative;
  margin-top: 1.125rem;
  padding: 1rem 1.125rem 1.5rem;
}

.gun {
  min-height: 7rem;
}

.gun-sayi {
  display: block;
  font-size: 6.75rem;
  font-weight: 700;
  font-stretch: 75%;
  font-variant-numeric: lining-nums;
  line-height: 0.86;
  letter-spacing: -0.02em;
}

.gun-ad {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.5rem;
  margin-top: 0.625rem;
  font-size: 1.0625rem;
  line-height: 1.3;
}

.gun-ad span {
  color: var(--ikincil);
}

.ay-tabak {
  position: absolute;
  top: -3.25rem;
  inset-inline-end: -0.5rem;
  width: 9.75rem;
}

.ay-tabak :global(.ic svg) {
  width: 56%;
  height: 56%;
}

.yorum-ust {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.625rem;
  margin-top: 1.125rem;
  padding-top: 1.125rem;
  border-top: 2px solid var(--murekkep);
}

.yorum-ust h2 {
  min-width: 0;
  color: var(--ikincil);
  font-size: 1.0625rem;
  font-weight: 640;
  line-height: 1.3;
}

.isaretler {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0.5rem -0.375rem 0.625rem;
}

.isaret-dugme {
  display: grid;
  place-items: center;
  min-height: 3.75rem;
  padding: 0.25rem;
  border-radius: var(--kucuk-yaricap);
  font-size: 1.5rem;
  line-height: 1.1;
}

.isaret-dugme small {
  max-width: 100%;
  font-size: 0.875rem;
}

.isaret-dugme.sec {
  background: var(--eylem);
  color: var(--eylem-yazi);
}

.yorum {
  margin-top: 0.375rem;
}

.yorum .iskelet {
  padding-block: 0.75rem;
}

.yorum p {
  margin-top: 0.75rem;
  font-size: 1.125rem;
  line-height: 1.5;
  white-space: pre-line;
  text-wrap: pretty;
}

.yorum .kucuk-not {
  font-size: 1rem;
}

.yorum .tekrar {
  margin-top: 1rem;
}

.cagrilar {
  margin-top: 1.75rem;
}

.davet {
  display: flex;
  align-items: center;
  border-top: 1px solid var(--serit);
}

.davet:last-child {
  border-bottom: 1px solid var(--serit);
}

.davet .gecis {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  border: 0;
}

.ay-bolum .isaret {
  font-size: 0.85em;
}

.ay-bolum .ust-yazi {
  margin-top: 0.3125rem;
}

.ay-metin {
  margin-top: 0.75rem;
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.ay-alt {
  display: grid;
  gap: 0.125rem;
  margin-top: 0.75rem;
  color: var(--ikincil);
}

.ay-alt b {
  color: var(--murekkep);
}

/* Olayın adı başta, günü satırın sonunda; sığmazsa altına iner. */
.dolgu.yan {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
}

.donusler {
  margin-top: 1.25rem;
}

.dolgu .tarihler {
  margin-top: 0.375rem;
  color: var(--murekkep);
  font-weight: 650;
}

/* Günün sayısı büyük; yıl ve ay altında iki kısa satır. */
.bugun-sayi {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.bugun-sayi > b {
  flex: none;
  font-size: 5rem;
  font-weight: 700;
  font-stretch: 80%;
  line-height: 0.85;
  letter-spacing: -0.03em;
}

.bugun-sayi p {
  min-width: 0;
  font-size: 1.0625rem;
  line-height: 1.45;
  text-wrap: pretty;
}

.bugun-sayi .ust-yazi {
  display: block;
}

.dongu {
  margin-top: 1rem;
}

.dongu div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.5rem;
  border-top: 1px solid var(--serit);
}

.dongu div:last-child {
  border-bottom: 1px solid var(--serit);
}

.dongu dt {
  color: var(--ikincil);
}

.dongu dd {
  font-size: 1.25rem;
  font-weight: 700;
}

.melek {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 1rem;
  margin-top: 1rem;
}

.melek-sayi {
  font-size: 2.75rem;
  font-weight: 700;
  font-stretch: 80%;
  line-height: 1.1;
}

.melek div {
  flex: 1 1 11rem;
  min-width: 0;
}

.melek small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
}

@media (max-width: 370px) {
  .ay-tabak {
    width: 8.25rem;
  }

  .gun-sayi {
    font-size: 5.75rem;
  }

  .gun {
    min-height: 6rem;
  }
}
</style>
