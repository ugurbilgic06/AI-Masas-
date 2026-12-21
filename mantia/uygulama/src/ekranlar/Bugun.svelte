<script lang="ts">
  // Bugün: Ay, kişiye özel ya da burca göre günlük yorum, transitler, numeroloji, retrolar, yaklaşan gök olayları,
  // melek sayısı. Hesaplar telefonda; yorum metni sunucudan (yoksa telefondaki kısa anlamlardan).
  import { onMount } from "svelte";
  import { t, yerel } from "../dil/dil";
  import { aboneMi, benimHaritam, git, gunlukYorum, isaretAdi, kaydirmaYeri, kayit, kisiselYorum, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { saatDakika, tarihYaz } from "../cekirdek/yardimci";
  import { ayDurumu, ayGirisi, bostaAy, duruslar, geriGidenler, girisler, gunesDonusu, saturnDonusu, sonrakiEvreler, transitler, tutulmalar, type AnaEvre, type Durus, type Giris, type Transit, type Tutulma } from "../gok/gunluk";
  import { kisiselDongu, melekSayisi } from "../gok/sayi";
  import { CISIM_SEMBOL, ISARETLER, ISARET_SEMBOL, isaretBul, type Isaret } from "../gok/temel";
  import { tarihCoz } from "../gok/zaman";
  import { ayBurcuAnlami, cisimAdi, evreAdi, evreAnlami, geriAnlami, kisiselGunAnlami, melekAnlami, transitCumlesi } from "../icerik/anlamlar";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";

  const simdi = new Date();
  const ay = ayDurumu(simdi);
  const k = benimHaritam();
  const gunesIsareti: Isaret | null = k ? k.harita.cisimler.sun.isaret : null;
  let secilenIsaret = $state<Isaret>(gunesIsareti ?? isaretBul(0));
  const isaret = $derived(gunesIsareti ?? secilenIsaret);

  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const gunVeSaat = (d: Date) => t("{0}, {1}", d.toLocaleDateString(yerel(), { weekday: "short", day: "numeric", month: "short" }), saatDakika(d));
  const gunKaldi = (d: Date) => Math.max(0, Math.ceil((d.getTime() - simdi.getTime()) / 86_400_000));

  // Ağır hesaplar ilk çizimden sonra.
  let hesap = $state<{
    giris: { an: Date; isaret: Isaret };
    bosta: { bas: Date; bit: Date; simdi: boolean };
    geri: ReturnType<typeof geriGidenler>;
    durus: Durus[];
    gir: Giris[];
    evre: AnaEvre[];
    tutulma: Tutulma[];
    transit: Transit[];
    saturn: ReturnType<typeof saturnDonusu>;
    donus: Date | null;
  } | null>(null);
  let tumTransitler = $state(false);

  // Günlük yorum
  let yorum = $state<{ baslik?: string; metin?: string; kisisel: boolean } | null>(null);
  let yorumYukleniyor = $state(true);
  let yorumHatasi = $state("");

  async function yorumYukle() {
    yorumYukleniyor = true;
    yorumHatasi = "";
    if (k && aboneMi()) {
      const r = await kisiselYorum();
      if (r.ok && r.metin) yorum = { baslik: r.baslik, metin: r.metin, kisisel: true };
      else yorumHatasi = r.neden ?? t("Couldn't load your reading. Pull down to try again later.");
    }
    if (!yorum) {
      const r = await gunlukYorum(isaret);
      yorum = r?.metin ? { baslik: r.baslik, metin: r.metin, kisisel: false } : null;
    }
    yorumYukleniyor = false;
  }

  async function isaretSec(i: Isaret) {
    secilenIsaret = i;
    yorum = null;
    await yorumYukle();
  }

  onMount(() => {
    const z = window.setTimeout(() => {
      hesap = {
        giris: ayGirisi(simdi),
        bosta: bostaAy(simdi),
        geri: geriGidenler(simdi),
        durus: duruslar(simdi, 60),
        gir: girisler(simdi, 30, ["sun", "mercury", "venus", "mars", "jupiter", "saturn"]),
        evre: sonrakiEvreler(simdi, 4),
        tutulma: tutulmalar(simdi, 365).slice(0, 4),
        transit: k ? transitler(k.harita, simdi) : [],
        saturn: k ? saturnDonusu(k.harita, simdi) : null,
        donus: k ? gunesDonusu(k.harita, simdi) : null,
      };
    }, 30);
    void yorumYukle();
    return () => clearTimeout(z);
  });

  // Numeroloji
  const dogum = kayit.profil?.dogum ? tarihCoz(kayit.profil.dogum.tarih) : null;
  const dongu = dogum ? kisiselDongu(dogum.ay, dogum.gun, { yil: simdi.getFullYear(), ay: simdi.getMonth() + 1, gun: simdi.getDate() }) : null;

  // Melek sayısı
  let melekGirdi = $state("");
  const melek = $derived(melekSayisi(melekGirdi));
  const melekOkuma = $derived(melek ? melekAnlami(melek.sayi, melek.desen, melek.kok) : null);

  // Yerel yedek yorum: Ay evresi + Ay burcu + kişisel gün.
  const yedek = $derived([evreAnlami(ay.evre), ayBurcuAnlami(ay.isaret), dongu ? kisiselGunAnlami(dongu.gun) : ""].filter(Boolean).join(" "));

  const evreYazi = (e: AnaEvre) =>
    e.tur === "full"
      ? e.ad
        ? t("{0} Moon", t(bas(e.ad === "hunters" ? "hunter's" : e.ad))) + (e.super ? ` · ${t("supermoon")}` : "") + (e.mavi ? ` · ${t("blue moon")}` : "")
        : t("Full Moon")
      : e.tur === "new"
        ? t("New Moon")
        : e.tur === "first-quarter"
          ? t("First quarter")
          : t("Last quarter");
  const tutulmaYazi = (x: Tutulma) => (x.tur === "solar" ? t("{0} solar eclipse", t(bas(x.cesit))) : t("{0} lunar eclipse", t(bas(x.cesit))));
</script>

<div class="ekran sekmeli" {@attach kaydirmaYeri("bugun")}>
  <div class="icerik">
    <header class="bas">
      <p class="ust-yazi">{simdi.toLocaleDateString(yerel(), { weekday: "long", day: "numeric", month: "long" })}</p>
      <h1 class="h1">{t("Today")}</h1>
    </header>

    <section class="ay-karti">
      <div class="ay-ust">
        <AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={84} />
        <div>
          <p class="ust-yazi">{evreAdi(ay.evre)} · {Math.round(ay.aydinlik * 100)}%</p>
          <h2>{t("Moon in {0}", isaretAdi(ay.isaret))} <span class="isaret">{ISARET_SEMBOL[ay.isaret]}</span></h2>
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

    <section class="bolum">
      <div class="bolum-baslik">
        <h2>{yorum?.kisisel ? t("Your reading") : t("{0} today", isaretAdi(isaret))}</h2>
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
        {:else}
          <p>{yedek}</p>
        {/if}
        {#if yorumHatasi}<p class="kucuk-not">{yorumHatasi}</p>{/if}
      </article>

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
                  <small>{c.tema} · {x.orb.toFixed(1)}° · {x.yaklasiyor ? t("building") : t("easing")}</small>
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
        <div class="sayilar">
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
          {#each hesap.durus as x, i (i)}
            <li>
              <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[x.cisim]}</span>
              <span class="dolgu">
                <b>{x.tur === "retrograde" ? t("{0} turns retrograde", cisimAdi(x.cisim)) : t("{0} turns direct", cisimAdi(x.cisim))}</b>
                <small>{tarihYaz(x.an.getTime())} · {x.derece}° {isaretAdi(x.isaret)}</small>
              </span>
            </li>
          {/each}
          {#each hesap.evre as e, i (i)}
            <li>
              <span class="glif" aria-hidden="true"><AyEvresi aci={e.tur === "new" ? 0 : e.tur === "first-quarter" ? 90 : e.tur === "full" ? 180 : 270} aydinlik={e.tur === "new" ? 0 : e.tur === "full" ? 1 : 0.5} boyut={24} /></span>
              <span class="dolgu"><b>{t("{0} in {1}", evreYazi(e), isaretAdi(e.isaret))}</b><small>{gunVeSaat(e.an)}</small></span>
            </li>
          {/each}
          {#each hesap.gir as g, i (i)}
            <li>
              <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[g.cisim]}</span>
              <span class="dolgu"><b>{t("{0} enters {1}", cisimAdi(g.cisim), isaretAdi(g.isaret))}</b><small>{tarihYaz(g.an.getTime())}{g.geri ? ` · ${t("retrograde")}` : ""}</small></span>
            </li>
          {/each}
          {#each hesap.tutulma as x, i (i)}
            <li>
              <span class="glif" aria-hidden="true"><Simge ad={x.tur === "solar" ? "gunes" : "ay"} boyut={20} /></span>
              <span class="dolgu"><b>{t("{0} in {1}", tutulmaYazi(x), isaretAdi(x.isaret))}</b><small>{tarihYaz(x.an.getTime())} {x.an.getFullYear()}</small></span>
            </li>
          {/each}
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
  .bas {
    padding-top: 22px;
  }
  .bas .h1 {
    margin-top: 6px;
  }
  .ay-karti {
    margin-top: 20px;
    padding: 20px 18px 18px;
    border-radius: 22px;
    background:
      radial-gradient(90% 120% at 100% 0%, #31284a 0%, transparent 65%),
      linear-gradient(160deg, #18131f, #0f0c16);
    color: var(--gok-yazi);
    --vurgu-yazi: #e3c27f;
  }
  .ay-ust {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .ay-ust h2 {
    margin-top: 4px;
    font-family: var(--baslik);
    font-size: 26px;
    font-weight: 520;
    line-height: 1.15;
  }
  .ay-ust .isaret {
    color: #e9cc8e;
  }
  .ay-metin {
    margin-top: 14px;
    color: #d8cfe4;
    font-size: 16px;
    line-height: 1.55;
  }
  .ay-alt {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 14px;
  }
  .ay-alt .cip {
    background: rgb(255 255 255 / 8%);
    color: #e6ddf0;
    font-size: 13px;
  }
  .ay-alt .uyari-cip {
    background: rgb(227 179 92 / 18%);
    color: #f0c977;
  }
  .isaretler {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
    margin-bottom: 12px;
  }
  .isaret-dugme {
    display: grid;
    place-items: center;
    height: 46px;
    border: 1px solid var(--cizgi);
    border-radius: 12px;
    background: var(--beyaz);
    color: var(--ikincil);
    font-size: 22px;
  }
  .isaret-dugme.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }
  .yorum {
    padding: 18px;
  }
  .yorum .h3 {
    margin-bottom: 8px;
  }
  .yorum p {
    font-size: 16.5px;
    line-height: 1.6;
    white-space: pre-line;
    text-wrap: pretty;
  }
  .ozel {
    display: flex;
    gap: 13px;
    margin-top: 10px;
    padding: 15px;
  }
  .ozel b {
    display: block;
    font-size: 16px;
  }
  .ozel small {
    display: block;
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.5;
  }
  .ozel .tarihler {
    color: var(--vurgu-yazi);
    font-weight: 650;
  }
  .sayilar {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .sayilar div {
    display: grid;
    gap: 2px;
    padding: 12px 14px;
  }
  .sayilar span {
    color: var(--ikincil);
    font-size: 12.5px;
    font-weight: 700;
  }
  .sayilar b {
    font-family: var(--baslik);
    font-size: 30px;
    font-weight: 520;
    line-height: 1.1;
  }
  .altin-kutu {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }
  .melek {
    margin-top: 10px;
    padding: 15px;
  }
  .melek-sayi {
    color: var(--vurgu-yazi);
    font-family: var(--baslik);
    font-size: 28px;
    font-weight: 520;
    letter-spacing: 0.06em;
  }
  .melek p {
    margin-top: 6px;
    font-size: 16px;
    line-height: 1.5;
  }
  .melek small {
    display: block;
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 13.5px;
  }
</style>
