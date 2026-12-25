<script module lang="ts">
  import type { GokOlayi, SaturnDonusu, Transit } from "../gok/gunluk";
  import type { Cisim, Isaret } from "../gok/temel";

  type Hesap = {
    giris: { an: Date; isaret: Isaret };
    bosta: { bas: Date; bit: Date; simdi: boolean };
    geri: Cisim[];
    olaylar: GokOlayi[];
    transit: Transit[];
    saturn: SaturnDonusu | null;
    donus: Date | null;
  };
  /** Saat ve harita başına bir kez hesaplanır: sekmeye dönünce beklenmez. */
  let sonHesap: { saat: string; harita: unknown; hesap: Hesap } | null = null;
</script>

<script lang="ts">
  // Bugün: o günün sahnesi. Büyük Ay ve gün, altında günün kâğıdı (kişiye özel ya da burca göre yorum: iki satırı görünür,
  // dokununca tamamı), günün kartı, önündeki ay; transitler, kişisel sayılar, tutulmalar ve melek sayısı tek kâğıtta kapalı
  // satırlardır. Paylaşım sayfanın sonundadır.
  // Hesaplar telefonda; yorum metni sunucudan (o gün telefonda saklanır).
  import { untrack } from "svelte";
  import { t } from "../dil/dil";
  import { ondalik, yuzde } from "../dil/sayi";
  import { saatDakika, tarih } from "../dil/tarih";
  import { aboneMi, benimHaritam, bildir, bugunTarih, git, gunlukBildirimAc, gunlukYorum, hatirlatmaDaveti, hatirlatmaDavetiVar, isaretAdi, isaretHatirla, kaydirmaYeri, kayit, kisiselYorum, kisiselYorumHazir, satisMumkun, ui } from "../cekirdek/uygulama.svelte";
  import { bekle, gunFarki, tarihYaz } from "../cekirdek/yardimci";
  import { ayDurumu, ayGirisi, bostaAy, duruslar, geriGidenler, girisler, gunesDonusu, olayListesi, saturnDonusu, sonrakiEvreler, transitler, tutulmalar } from "../gok/gunluk";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { kisiselDongu, melekSayisi } from "../gok/sayi";
  import { ISARETLER, ISARET_SEMBOL } from "../gok/temel";
  import { tarihCoz } from "../gok/zaman";
  import { ayBurcuAnlami, cisimAdi, evreAdi, evreAnlami, geriAnlami, kisiselGunAnlami, melekAnlami, transitCumlesi } from "../icerik/anlamlar";
  import { tutulmaAdi } from "../icerik/gok-olaylari";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import Acilir from "../tasarim/bilesenler/Acilir.svelte";
  import AySeridi from "../tasarim/bilesenler/AySeridi.svelte";
  import GununKarti from "../tasarim/bilesenler/GununKarti.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import TransitCizimi from "../tasarim/bilesenler/TransitCizimi.svelte";
  import TutulmaCizimi from "../tasarim/bilesenler/TutulmaCizimi.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import YeniAyNiyeti from "../tasarim/bilesenler/YeniAyNiyeti.svelte";
  import { belir, egil, kondur } from "../tasarim/hareket";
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
  /** Ay ekranın yarısından biraz fazlasıdır. */
  const ayBoyu = Math.round(Math.min(212, window.innerWidth * 0.54));
  const k = benimHaritam();
  const gunesIsareti: Isaret | null = k ? k.harita.cisimler.sun.isaret : null;
  // Doğum bilgisi yoksa burç seçilmeden yorum gösterilmez: kişi başkasının burcunu okumasın.
  let secilenIsaret = $state<Isaret | null>(gunesIsareti ?? ISARETLER.find((i) => i === kayit.isaret) ?? null);
  const isaret = $derived(gunesIsareti ?? secilenIsaret);

  const gunVeSaat = (d: Date) => t("{0}, {1}", tarih(d, { weekday: "short", day: "numeric", month: "short" }), saatDakika(d));
  const tamTarih = (d: Date) => tarih(d, { day: "numeric", month: "long", year: "numeric" });

  // Ağır hesaplar ilk çizimden sonra.
  let hesap = $state.raw<Hesap | null>(sonHesap?.saat === untrack(() => saatDilimi) && sonHesap.harita === (k?.harita ?? null) ? sonHesap.hesap : null);
  /** Ekranın altında kurulan bölüm sayısı. */
  let kurulan = $state(0);
  const tutulmaListesi = $derived(hesap?.olaylar.flatMap((o) => (o.ne === "tutulma" ? [o.x] : [])) ?? []);
  const geriler = $derived(hesap?.geri.filter((c) => c !== "pluto" || hesap!.geri.length < 3) ?? []);

  // Dokununca açılanlar.
  let ayAcik = $state(false);
  let yorumAcik = $state(false);
  let burcSeciliyor = $state(false);
  let geriSecili = $state("");
  let tutulmaNo = $state(0);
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
    if (iz !== yorumIzi) {
      yorum = null;
      yorumAcik = false;
    }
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
    burcSeciliyor = false;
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
    const saat = saatDilimi;
    let gecerli = true;
    /** Araya bir kare girer: uzun hesap dokunuşu bekletmez. */
    const ara = async <T,>(f: () => T): Promise<T | undefined> => {
      await bekle(16);
      return gecerli ? f() : undefined;
    };
    void (async () => {
      if (!untrack(() => kurulan)) await ara(() => ++kurulan);
      if (sonHesap?.saat !== saat || sonHesap.harita !== (k?.harita ?? null)) {
        const giris = await ara(() => ({ giris: ayGirisi(an), geri: geriGidenler(an), gir: girisler(an, 30, ["sun", "mercury", "venus", "mars", "jupiter", "saturn"]) }));
        const bosta = await ara(() => bostaAy(an));
        const durus: ReturnType<typeof duruslar> = [];
        for (const c of ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as const) durus.push(...((await ara(() => duruslar(an, 60, [c]))) ?? []));
        const evre = await ara(() => sonrakiEvreler(an, 5));
        const tutulma = await ara(() => tutulmalar(an, 365).slice(0, 4));
        const kisisel = await ara(() => ({
          transit: k ? transitler(k.harita, an) : [],
          // Gün başından aranır: dönüş anı geçse de o gün boyunca kutlanır.
          donus: k ? gunesDonusu(k.harita, new Date(an.getFullYear(), an.getMonth(), an.getDate())) : null,
        }));
        const saturn = await ara(() => (k ? saturnDonusu(k.harita, an) : null));
        if (!gecerli || !giris || !bosta || !evre || !tutulma || !kisisel) return;
        sonHesap = {
          saat,
          harita: k?.harita ?? null,
          hesap: { giris: giris.giris, geri: giris.geri, bosta, olaylar: olayListesi({ durus, gir: giris.gir, evre, tutulma }), ...kisisel, saturn: saturn ?? null },
        };
      }
      hesap = sonHesap.hesap;
      while (untrack(() => kurulan) < 3) if ((await ara(() => ++kurulan)) === undefined) return;
    })();
    return () => (gecerli = false);
  });

  /** Kapalı transit satırının özeti: doğum günü yaklaştıysa o, yoksa en dar açı. */
  const transitOzeti = $derived.by(() => {
    if (!hesap) return "";
    const kaldi = hesap.donus ? gunFarki(hesap.donus, simdi) : 9;
    if (kaldi <= 0) return t("Happy solar return!");
    if (kaldi === 1) return t("Solar return tomorrow");
    const x = hesap.transit[0];
    return x ? transitCumlesi(x.transit, x.natal, x.tur).baslik : t("No close transits today. A quiet sky for you.");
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
</script>

<svelte:window ononline={() => !yorum && !yorumYukleniyor && void yorumYukle()} />

{#snippet transitBasligi(x: Transit, buyuk: boolean)}
  <span class={["transit-bas", { buyuk }]}>
    <TransitCizimi {x} {buyuk} />
    <b>{transitCumlesi(x.transit, x.natal, x.tur).baslik}</b>
  </span>
{/snippet}

{#snippet satir(ad: string, ozet: string)}
  <span class="ozet-satir"><b>{ad}</b><small>{ozet}</small></span>
{/snippet}

<div class="ekran sekmeli" {@attach kaydirmaYeri("bugun")}>
  <div class="icerik">
    <!-- Günün sahnesi: tarih ve o geceki Ay. Ay'a dokununca burcu ve evresi anlatılır. -->
    <header class="sahne">
      <h1>
        <span class="yalniz-okuyucu">{t("Today")}, {tarih(simdi, { weekday: "long", day: "numeric", month: "long" })}</span>
        <span class="gun-ad" aria-hidden="true" {@attach sigdir()}>{tarih(simdi, { weekday: "long" })}</span>
        <span class="gun-sayi" aria-hidden="true">{simdi.getDate()}</span>
        <span class="gun-ay" aria-hidden="true">{tarih(simdi, { month: "long", year: "numeric" })}</span>
      </h1>
      <button class="buyuk-ay" onclick={() => (ayAcik = !ayAcik)} aria-label={t("Moon in {0}", isaretAdi(ay.isaret))} aria-expanded={ayAcik} {@attach kondur}>
        <span class="tut" {@attach egil(7)}><AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={ayBoyu} /></span>
      </button>
    </header>

    <section class="ay-bolum">
      <Acilir bind:acik={ayAcik}>
        {#snippet baslik()}
          <span class="ay-ad"><b>{t("Moon in {0}", isaretAdi(ay.isaret))}</b> <small>{evreAdi(ay.evre)}</small></span>
        {/snippet}
        <p class="ay-metin">{evreAnlami(ay.evre)} {ayBurcuAnlami(ay.isaret)}</p>
        <p class="ay-alt ayrik">
          <span>{yuzde(ay.aydinlik)}</span>
          {#if hesap}
            {#if hesap.bosta.simdi}<b>{t("Void of course until {0}", saatDakika(hesap.bosta.bit))}</b>{/if}
            <span>{t("Enters {0} {1}", isaretAdi(hesap.giris.isaret), gunVeSaat(hesap.giris.an))}</span>
          {/if}
        </p>
      </Acilir>
    </section>

    <section class="yaprak yuzey">
      <div class="yorum-ust">
        <h2 {@attach sigdir()}>{yorum?.kisisel ? t("Your reading") : isaret ? t("{0} today", isaretAdi(isaret)) : t("Your sign")}</h2>
        {#if yorum?.kisisel}<span class="cip">{t("Personal")}</span>{/if}
        {#if !k && isaret}<button class="dugme ince" aria-expanded={burcSeciliyor} onclick={() => (burcSeciliyor = !burcSeciliyor)}>{burcSeciliyor ? t("Cancel") : t("Change")}</button>{/if}
      </div>

      {#if !k && (!isaret || burcSeciliyor)}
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
            {#key yorumAcik}<p class={{ kisa: !yorumAcik }}>{yorum.metin}</p>{/key}
            <button class="bag tamami" aria-expanded={yorumAcik} onclick={() => (yorumAcik = !yorumAcik)}>{yorumAcik ? t("Show less") : t("Read it all")}</button>
          {/if}
          {#if yorumHatasi}<p class="kucuk-not">{yorumHatasi}</p>{/if}
          {#if !yorumYukleniyor && (yorumHatasi || !yorum)}<button class="dugme ikincil tekrar" onclick={() => void yorumYukle()}>{t("Try again")}</button>{/if}
        </article>
      {/if}
    </section>

    {#if OZELLIKLER.gununKarti}{#if kurulan}<GununKarti {gun} />{:else}<div class="kart-yatagi"></div>{/if}{/if}
    {#if OZELLIKLER.yeniAyNiyeti}<YeniAyNiyeti an={simdi} />{/if}

    {#if davet || (!yorum?.kisisel && (!k || satisMumkun()))}
      <div class="fisler">
        {#if davet}
          <div class="fis">
            <button class="fis-dugme" onclick={hatirlatmaAc}><b>{t("Morning reading reminder")}</b><small>{t("Each day's Moon and your reading")}</small></button>
            <button class="ikon-dugme" onclick={() => hatirlatmaDaveti("kapat")} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
          </div>
        {/if}
        {#if !yorum?.kisisel}
          {#if !k}
            <div class="fis">
              <button class="fis-dugme" onclick={() => git("kurulum")}><b>{t("Make Today about you")}</b><small>{t("Add your birth details")}</small></button>
            </div>
          {:else if satisMumkun()}
            <div class="fis">
              <button class="fis-dugme" onclick={() => git("abonelik")}><b>{t("Your personal daily reading")}</b><small>{t("Written each morning from your chart and today's transits. Included with Mantia Plus.")}</small></button>
            </div>
          {/if}
        {/if}
      </div>
    {/if}

    <!-- Ekranın altı ilk kareden sonra, bölüm bölüm kurulur; yeri baştan ayrılmıştır. -->
    <section class={["bolum", { "serit-yatagi": !hesap || kurulan < 2 }]}>
      {#if hesap && kurulan > 1}
        <div class="bolum-baslik"><h2>{t("The sky this month")}</h2></div>
        {#key gun}<AySeridi an={simdi} olaylar={hesap.olaylar} />{/key}
        {#if geriler.length}
          <div class="geriler">
            <h3>{t("Retrograde")}</h3>
            {#each geriler as c (c)}
              <button class={["cip", { sec: geriSecili === c }]} aria-expanded={geriSecili === c} aria-label={t("{0} is retrograde", cisimAdi(c))} onclick={() => (geriSecili = geriSecili === c ? "" : c)}>{cisimAdi(c)}</button>
            {/each}
          </div>
          {#each geriler.filter((c) => c === geriSecili) as c (c)}<p class="acilan-metin">{geriAnlami(c)}</p>{/each}
        {/if}
      {/if}
    </section>

    <section class={["bolum", "ayrintilar", "yuzey", { "satir-yatagi": !hesap || kurulan < 3 }]}>
      {#if hesap && kurulan > 2}
        {#if k}
          <Acilir>
            {#snippet baslik()}{@render satir(t("Transits to your chart"), transitOzeti)}{/snippet}
            <div class="transitler">
              {#each hesap.transit.slice(0, tumTransitler ? 24 : 3) as x, i (`${x.transit}${x.natal}${x.tur}`)}
                <Acilir>
                  {#snippet baslik()}{@render transitBasligi(x, i === 0)}{/snippet}
                  <p>{transitCumlesi(x.transit, x.natal, x.tur).tema}</p>
                  <p class="ikincil-yazi">{ondalik(x.orb)}°, {x.yaklasiyor ? t("building") : t("easing")}</p>
                </Acilir>
              {:else}
                <p class="kucuk-not sakin">{t("No close transits today. A quiet sky for you.")}</p>
              {/each}
              {#if hesap.transit.length > 3}
                <button class="bag hepsi" onclick={() => (tumTransitler = !tumTransitler)}>{tumTransitler ? t("Show fewer") : t("Show all {0}", hesap.transit.length)}</button>
              {/if}
              {#if hesap.saturn}
                <Acilir baslik={hesap.saturn.durum === "active" ? t("Your Saturn return is here") : hesap.saturn.durum === "approaching" ? t("Your Saturn return is approaching") : t("You've just come through your Saturn return")}>
                  <p>{t("Saturn comes back to where it was when you were born, about every 29 years. It's a classic time to grow up a little more: commitments, limits and what you're building.")}</p>
                  <p class="ikincil-yazi">{t("Exact: {0}", hesap.saturn.gecisler.map(tamTarih).join(" · "))}</p>
                </Acilir>
              {/if}
              {#if hesap.donus}
                {const kaldi = $derived(gunFarki(hesap.donus, simdi))}
                <Acilir baslik={kaldi <= 0 ? t("Happy solar return!") : kaldi === 1 ? t("Solar return tomorrow") : t("Solar return in {0} days", kaldi)}>
                  <p>{t("The Sun returns to its exact birth position on {0}. Your astrological new year.", tarihYaz(hesap.donus.getTime()))}</p>
                </Acilir>
              {/if}
            </div>
          </Acilir>
        {/if}
        {#if dongu}
          <Acilir>
            {#snippet baslik()}{@render satir(t("Your numbers today"), `${dongu.gun} · ${dongu.ay} · ${dongu.yil}`)}{/snippet}
            <dl class="taslar">
              <div class="gun-tasi"><dt>{t("Today")}</dt><dd><span class="yalniz-okuyucu">{dongu.gun}</span><Nesne tur="sayi" sayi={dongu.gun} /></dd></div>
              <div><dt>{t("Month")}</dt><dd><span class="yalniz-okuyucu">{dongu.ay}</span><Nesne tur="sayi" sayi={dongu.ay} /></dd></div>
              <div><dt>{t("Year")}</dt><dd><span class="yalniz-okuyucu">{dongu.yil}</span><Nesne tur="sayi" sayi={dongu.yil} /></dd></div>
            </dl>
            <p class="gun-sozu">{kisiselGunAnlami(dongu.gun)}</p>
          </Acilir>
        {/if}
        {#if tutulmaListesi.length}
          {const x = $derived(tutulmaListesi[tutulmaNo] ?? tutulmaListesi[0])}
          <Acilir>
            {#snippet baslik()}{@render satir(t("Eclipses ahead"), tamTarih(tutulmaListesi[0].an))}{/snippet}
            <div class="tutulmalar">
              {#each tutulmaListesi as y, i (y.an.getTime())}
                <button class={{ sec: y === x }} aria-pressed={y === x} aria-label={`${tutulmaAdi(y)}, ${tamTarih(y.an)}`} onclick={() => (tutulmaNo = i)}><TutulmaCizimi x={y} /></button>
              {/each}
            </div>
            <p class="tutulma-ad" aria-live="polite"><b>{tutulmaAdi(x)}</b> <span>{tamTarih(x.an)}</span></p>
          </Acilir>
        {/if}
        <Acilir baslik={t("Seeing a number?")}>
          <input class="alan melek-alan" type="text" inputmode="numeric" maxlength="8" placeholder={t("Like 11:11 or 444")} bind:value={melekGirdi} aria-label={t("Angel number")} />
          {#if melek && melekOkuma}
            <div class="melek" aria-live="polite">
              <p>{t("Often read as a sign of {0}.", melekOkuma.anlam)}</p>
              <small>{melekOkuma.desen}</small>
            </div>
          {/if}
        </Acilir>
      {/if}
    </section>

    {#if yorum && !yorumYukleniyor && kurulan > 2}
      {#key `${isaret}:${yorum?.metin ?? ""}`}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share today's reading")} />{/key}
    {/if}

    <p class="eglence-notu">{t("For entertainment and self-reflection, not prediction or advice.")}</p>
  </div>
</div>

<style>
/* Sahne: gün solda, Ay sağda; Ay'ın ışığı örtüye düşer. */
.sahne {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 calc(-1 * var(--kenar));
  padding: 1.75rem var(--kenar) 0.75rem;
  /* Ay ışığı yana taşar, sayfayı genişletmez. */
  overflow-x: clip;
}

h1 {
  position: relative;
  z-index: 1;
  flex: 1 1 0;
  min-width: 0;
  font-size: 1rem;
  font-weight: 450;
  /* Uzun gün ve ay adları Ay'ın karanlık kenarına değmeden kırılır. */
  padding-inline-end: 0.5rem;
}

.gun-ad {
  display: block;
  font-size: 1.375rem;
  font-weight: 690;
  font-stretch: 90%;
  line-height: 1.2;
  letter-spacing: -0.014em;
}

.gun-sayi {
  display: block;
  margin-block: 0.375rem 0.5rem;
  margin-inline-start: -0.04em;
  font-size: clamp(6rem, 33vw, 8.5rem);
  font-weight: 700;
  font-stretch: 75%;
  font-variant-numeric: lining-nums;
  line-height: 0.8;
  letter-spacing: -0.03em;
}

.gun-ay {
  display: block;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 560;
  line-height: 1.3;
}

.buyuk-ay {
  --ay-golge: var(--ay-sahne-golge);
  position: relative;
  flex: none;
  border-radius: 50%;
}

.buyuk-ay::before {
  position: absolute;
  inset: -34%;
  background: var(--ay-isik);
  content: "";
  pointer-events: none;
}

.buyuk-ay:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.tut {
  position: relative;
  display: block;
}

.ay-bolum {
  position: relative;
  margin-top: 0.25rem;
}

.ay-ad {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.625rem;
}

.ay-ad small {
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 500;
}

.ay-metin,
.acilan-metin {
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.ay-alt {
  margin-top: 0.5rem;
  color: var(--ikincil);
}

.ay-alt b {
  color: var(--murekkep);
}

/* Günün kâğıdı. Yazının tamamı kâğıda dokununca açılır. */
.yaprak {
  position: relative;
  margin-top: 0.5rem;
  padding: 1rem 1.125rem 0.625rem;
}

.yorum-ust {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.625rem;
}

.yorum-ust h2 {
  min-width: 0;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 620;
  line-height: 1.3;
}

.yorum-ust button,
.isaretler {
  position: relative;
  z-index: 1;
}

.isaretler {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.25rem;
  margin: 0.75rem -0.375rem 0.625rem;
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
  background: var(--eylem-isik);
  box-shadow: var(--secim-golge);
  color: var(--eylem-yazi);
}

.yorum {
  margin-top: 0.25rem;
}

.yorum .iskelet {
  padding-block: 0.75rem;
}

.yorum p {
  margin-top: 0.5rem;
  font-size: 1.125rem;
  line-height: 1.5;
  white-space: pre-line;
  text-wrap: pretty;
  animation: gel 300ms var(--egri);
}

.yorum .kisa {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

@keyframes gel {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

/* Düğmenin alanı bütün kâğıttır. */
.tamami::after {
  position: absolute;
  inset: 0;
  border-radius: var(--yaricap);
  content: "";
}

.tamami:not(:disabled):active {
  transform: none;
}

.yorum .kucuk-not {
  font-size: 1rem;
}

.yorum .tekrar {
  position: relative;
  z-index: 1;
  margin-block: 1rem 0.5rem;
}

.fisler {
  display: grid;
  gap: 0.875rem;
  margin-top: 1.75rem;
}

/* Masadaki kâğıt fiş (Oku ekranındakiyle aynı). */
.fis {
  display: flex;
  align-items: center;
  padding: 0.625rem 0.25rem 0.625rem 1rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
  rotate: -0.6deg;
}

.fis + .fis {
  rotate: 0.5deg;
}

:global([dir="rtl"]) .fis {
  padding: 0.625rem 1rem 0.625rem 0.25rem;
}

.fis-dugme {
  flex: 1 1 auto;
  min-width: 0;
}

.fis b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.3;
}

.fis small {
  display: block;
  margin-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.4;
  text-wrap: pretty;
}

/* Kurulmamış bölüm kendi yerini tutar: sayfa boyu ve kaydırma yeri oynamaz. */
.kart-yatagi {
  height: 15.5625rem;
  margin-top: 2.25rem;
}

.serit-yatagi {
  min-height: 18.875rem;
}

.satir-yatagi {
  min-height: 16.25rem;
}

/* Tek kâğıt: her satırda ad ve bir satır özet, ayrıntısı dokununca. */
.ayrintilar {
  padding: 0.25rem 1.125rem;
}

.ayrintilar > :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

/* Açık satırın içindeki kapalı satırların işareti kapalı durur. */
.ayrintilar :global(.acilir .acilir:not(.acik) .ok) {
  transform: none;
}

.ozet-satir {
  display: block;
}

.ozet-satir b,
.ozet-satir small {
  display: block;
}

.ozet-satir small {
  margin-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  text-wrap: balance;
}

.geriler {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.875rem;
}

.geriler h3 {
  margin-inline-end: 0.375rem;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 560;
}

.acilan-metin {
  margin-top: 0.75rem;
  animation: gel 260ms var(--egri);
}

.transitler :global(.acilir + .acilir),
.transitler :global(.bag + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.transitler .ikincil-yazi {
  color: var(--ikincil);
}

.transitler .sakin {
  padding-block: 0.5rem 1rem;
}

.transitler .hepsi {
  width: 100%;
  border-top: 1px solid var(--cizgi);
}

.transit-bas {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}

.transit-bas b {
  min-width: 0;
  font-size: 1rem;
  font-weight: 660;
}

/* En dar açı günün transitidir: büyük çizilir. */
.transit-bas.buyuk {
  flex-direction: column;
  align-items: stretch;
  gap: 1rem;
  padding-block: 0.875rem 0.25rem;
}

.transit-bas.buyuk b {
  font-size: 1.375rem;
  font-weight: 680;
  font-stretch: 93%;
  line-height: 1.2;
  letter-spacing: -0.014em;
}

/* Üç taş: günün sayısı önde ve büyük, ay ve yıl arkada. */
.taslar {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1fr;
  align-items: end;
  gap: 0.25rem;
  text-align: center;
}

.taslar div {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  align-self: stretch;
  justify-content: flex-start;
  min-width: 0;
}

.taslar dd {
  width: 100%;
  max-width: 11rem;
}

.taslar dt {
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 560;
  line-height: 1.3;
}

.taslar .gun-tasi dt {
  color: var(--murekkep);
  font-weight: 700;
}

.gun-sozu {
  margin-top: 0.75rem;
  font-size: 1.0625rem;
  line-height: 1.45;
  text-wrap: pretty;
}

.tutulmalar {
  display: flex;
  justify-content: center;
  margin-inline: calc(-1 * var(--kenar));
  padding: 0.75rem var(--kenar);
  /* Güneş'in halesi yana taşar, sayfayı genişletmez. */
  overflow-x: clip;
}

/* Seçilen öne gelir, ötekiler geride küçük durur. */
.tutulmalar button {
  flex: 0 1 6.5rem;
  border-radius: 50%;
  transform: scale(0.58);
  transition: transform 320ms var(--egri);
}

.tutulmalar button:not(:disabled):active {
  transform: scale(0.64);
}

.tutulmalar button.sec,
.tutulmalar button.sec:active {
  z-index: 1;
  transform: none;
}

.tutulma-ad {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  margin-top: 0.75rem;
}

.tutulma-ad b {
  font-size: 1.25rem;
  font-weight: 690;
  font-stretch: 94%;
  line-height: 1.3;
}

.tutulma-ad span {
  color: var(--ikincil);
}

.melek-alan {
  font-size: 1.75rem;
  font-weight: 700;
  font-stretch: 84%;
  letter-spacing: 0.02em;
  text-align: center;
}

.melek-alan::placeholder {
  font-size: 1.125rem;
  font-weight: 500;
  font-stretch: 100%;
  letter-spacing: 0;
}

.melek {
  margin-top: 0.875rem;
  animation: gel 260ms var(--egri);
}

.melek p {
  font-size: 1.125rem;
  font-weight: 620;
  line-height: 1.4;
}

.melek small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
}

@media (max-width: 350px) {
  .kart-yatagi {
    height: 12.6875rem;
  }
}

@media (max-width: 370px) {
  .gun-ad {
    font-size: 1.1875rem;
  }

  .transit-bas {
    gap: 0.625rem;
  }
}
</style>
