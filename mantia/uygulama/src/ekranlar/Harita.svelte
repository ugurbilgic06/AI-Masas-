<script lang="ts">
  // Harita: kişinin doğum haritası dört bölümde. Batı (çark, yazılı portre, büyük üçlü, gezegenler, açılar, element dengesi),
  // Vedik (Ay burcu, nakşatra, lagna, daşalar), Çin (yıl burcu, BaZi dört sütun, gün ustası, element dengesi,
  // Nine Star Ki; Kore Saju'su aynı sütunları okur), Daha fazla (numeroloji, Maya, Tay rengi, Kelt ağacı).
  // Bölümler bir dosyanın sekmeleridir: seçilenin bütün yazısı tek kâğıtta durur, içinde ayrıca kutu yoktur.
  // Hepsi telefonda hesaplanır; rehberle konuşma "harita" okuması olarak açılır.
  import { cinYilAdi, kutupluElement } from "../dil/cin-adi";
  import { kucuk, t } from "../dil/dil";
  import { ondalik } from "../dil/sayi";
  import { cumledeGun, saatDakika, tarih } from "../dil/tarih";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { ilkBuyuk } from "../cekirdek/yardimci";
  import { benimHaritam, git, hazirlikAc, isaretAdi, kaydirmaYeri, kayit, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { buyukUclu, yerelDogum } from "../gok/kisi";
  import { CISIM_SEMBOL, CISIMLER, ELEMENT, GEZEGENLER, ISARET_SEMBOL, NITELIK, dereceDakika, isaretBul, type Cisim, type Element, type Isaret, type Nitelik } from "../gok/temel";
  import { dasalar, yildizsal } from "../gok/vedik";
  import { CIN_ELEMENTLERI, DALLAR, DOKUZ_YILDIZ_KANJI, dalElementi, type CinElement, type Sutun } from "../gok/cin";
  import { TAY_RENK } from "../gok/sayi";
  import { aciAdi, cisimAdi } from "../icerik/anlamlar";
  import {
    aciSozu, cinElementAnlami, dasaAdi, dasaAnlami, dokuzYildizAnlami, elementAnlami, evAlani, gezegenAlani, gezegenSozu,
    gunUstasiAnlami, hayvanAnlami, keltAnlami, mayaAnlami, naksatraAnlami, nitelikAnlami, sayiAnlami, sayiTipi, tayAnlami, ucluRolu, ucluSozu,
  } from "../icerik/harita-anlamlari";
  import { rehberBul } from "../okuma/rehberler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import HaritaCarki from "../tasarim/bilesenler/HaritaCarki.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import Portre from "../tasarim/bilesenler/Portre.svelte";
  import { sigdir } from "../tasarim/sigdir";
  import { haritaPaylasimi } from "../paylasim/icerik";

  type Bolum = "bati" | "vedik" | "cin" | "diger";
  const BOLUMLER: { id: Bolum; ad: string }[] = [
    { id: "bati", ad: t("Western") },
    { id: "vedik", ad: t("Vedic") },
    { id: "cin", ad: t("Chinese") },
    { id: "diger", ad: t("More") },
  ];
  let bolum = $state<Bolum>("bati");

  const k = $derived(benimHaritam());
  const dogum = $derived(kayit.profil?.dogum);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const dogumYazisi = $derived.by(() => {
    if (!dogum) return "";
    const y = yerelDogum(dogum);
    if (!y) return "";
    const [yil, ay, gun] = dogum.tarih.split("-").map(Number);
    const gunYazisi = tarih(new Date(yil, ay - 1, gun), { day: "numeric", month: "long", year: "numeric" });
    const saat = dogum.saat ? saatDakika(new Date(2000, 0, 1, +dogum.saat.slice(0, 2), +dogum.saat.slice(3, 5))) : t("time unknown");
    return [gunYazisi, saat, dogum.yer.ad].join(", ");
  });

  const derece = (boylam: number) => {
    const d = dereceDakika(boylam);
    return `${d.derece}°${String(d.dakika).padStart(2, "0")}′`;
  };

  /** Aynı sayı yeniden çıkınca sözü yinelenmez, yalnız adı yazılır. */
  const sayiSozu = (n: number, oncekiler: number[]) => (oncekiler.includes(n) ? sayiTipi(n) : sayiAnlami(n));

  const ACI_SEMBOL = { conjunction: "☌", sextile: "⚹", square: "□", trine: "△", opposition: "☍" } as const;

  // Batı: element ve nitelik dengesi (on gezegen; yükselen biliniyorsa o da sayılır).
  const denge = $derived.by(() => {
    if (!k) return null;
    const isaretler: Isaret[] = GEZEGENLER.map((c) => k.harita.cisimler[c].isaret);
    if (k.harita.asc != null) isaretler.push(isaretBul(k.harita.asc));
    const el: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
    const ni: Record<Nitelik, number> = { cardinal: 0, fixed: 0, mutable: 0 };
    for (const i of isaretler) {
      el[ELEMENT[i]]++;
      ni[NITELIK[i]]++;
    }
    const enCokEl = (Object.keys(el) as Element[]).sort((a, b) => el[b] - el[a])[0];
    const enCokNi = (Object.keys(ni) as Nitelik[]).sort((a, b) => ni[b] - ni[a])[0];
    return { el, ni, toplam: isaretler.length, enCokEl, enCokNi };
  });

  const acilar = $derived(k ? k.harita.acilar.slice(0, 12) : []);
  let tumAcilar = $state(false);
  const gorunenAcilar = $derived(tumAcilar ? acilar : acilar.slice(0, 5));

  // Paylaşım: büyük üçlü, yaşam yolu ve Çin burcu (doğum tarihi, saati ve yeri karta yazılmaz).
  function kartHazirla() {
    if (!k) return Promise.resolve(null);
    const u = buyukUclu(k);
    return haritaPaylasimi({
      gunes: isaretAdi(u.gunes),
      ay: isaretAdi(u.ay),
      yukselen: u.yukselen ? isaretAdi(u.yukselen) : null,
      yasamYolu: k.sayilar.yasamYolu,
      yasamAnlami: sayiAnlami(k.sayilar.yasamYolu),
      cin: t("Chinese zodiac: {0}", t(bas(k.cin.sutun.hayvan))),
    });
  }

  // Vedik: daşa zaman çizelgesi (doğumdan sonraki dokuz büyük dönem).
  const dasaListesi = $derived(k ? dasalar(k.an, yildizsal(k.harita.cisimler.moon.boylam, k.an), 9) : []);
  const simdi = Date.now();

  // Çin: dört sütun, saat → yıl (geleneksel okuma sırası sağdan sola: yıl en sağda).
  const sutunlar = $derived.by(() => {
    if (!k) return [];
    const b = k.bazi;
    return [
      { ad: t("Hour"), s: b.saat },
      { ad: t("Day"), s: b.gun, usta: true },
      { ad: t("Month"), s: b.ay },
      { ad: t("Year"), s: b.yil },
    ] as { ad: string; s: Sutun | null; usta?: boolean }[];
  });
  const dalEl = (s: Sutun): CinElement => dalElementi(DALLAR.indexOf(s.dal));
  const EL_RENK: Record<CinElement, string> = { wood: "var(--agac)", fire: "var(--ates)", earth: "var(--toprak)", metal: "var(--metal)", water: "var(--su)" }; // renkler temel.css'te, iki görünüm için
  const elementToplam = $derived(k ? Object.values(k.bazi.elementler).reduce((a, b) => a + b, 0) : 1);

  const LISTE: Cisim[] = [...CISIMLER];
</script>

{#snippet gecisler()}
  <section class="bolum">
    <button class="konus" onclick={() => hazirlikAc("harita")}>
      <span class="dolgu"><b>{t("Talk it through with {0}", rehber.ad)}</b><small>{t("A live voice reading of your chart. Ask about love, work or what's ahead this year.")}</small></span>
      <Simge ad="sag" boyut={20} />
    </button>
    {#if OZELLIKLER.onundekiYil}
      <button class="gecis ilk-gecis" onclick={() => git("yil")}>
        <span class="dolgu"><b>{t("Your year ahead")}</b><small>{t("Transits and eclipses on your chart, month by month.")}</small></span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
    <button class="gecis" onclick={() => git("gokyuzu")}>
      <span class="dolgu"><b>{t("The sky the night you were born")}</b><small>{t("Your personal star map, ready to share.")}</small></span>
      <Simge ad="sag" boyut={18} />
    </button>
  </section>
{/snippet}

<div class="ekran sekmeli" {@attach kaydirmaYeri("harita")}>
  <div class="icerik">
    <header class="bas">
      <p class="ust-yazi">{kayit.profil?.ad ? t("{0}'s chart", kayit.profil.ad) : t("Your chart")}</p>
      <h1 class="h1">{t("Birth chart")}</h1>
      {#if dogumYazisi}
        <button class="dogum" onclick={() => git("kurulum")}>
          <span>{dogumYazisi}</span>
          <Simge ad="kalem" boyut={16} />
        </button>
      {/if}
    </header>

    {#if !k}
      <section class="bos">
        <div class="bos-cizim"><Nesne tur="harita" /></div>
        <h2 class="h2">{t("Your chart starts with your birthday")}</h2>
        <p>{t("Add your birth date, time and place to see your Western, Vedic and Chinese charts, your numbers and more.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
      </section>
    {:else}
      <div class="sekmeler" role="tablist" aria-label={t("Chart systems")} {@attach sigdir("button")}>
        {#each BOLUMLER as b (b.id)}
          <button role="tab" id="hr-{b.id}" aria-controls="hr-dosya" aria-selected={bolum === b.id} class={{ sec: bolum === b.id }} onclick={() => (bolum = b.id)}>{b.ad}</button>
        {/each}
      </div>

      <div class="dosya yuzey" id="hr-dosya" role="tabpanel" aria-labelledby="hr-{bolum}">
      {#if bolum === "bati"}
        {const uclu = $derived(buyukUclu(k))}
        <section class="cark-alani">
          <HaritaCarki harita={k.harita} />
          {#if k.saatBilinmiyor}
            <p class="kucuk-not orta">{t("Birth time unknown: houses and the rising sign aren't shown. Add your time to see them.")}</p>
          {/if}
        </section>

        {#if !ucretliKapali()}<Portre />{/if}
        {@render gecisler()}

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Your Big Three")}</h2></div>
          <div class="uclu" {@attach sigdir("b")}>
            {#each [{ ad: t("Sun"), i: uclu.gunes, y: "gunes" as const }, { ad: t("Moon"), i: uclu.ay, y: "ay" as const }, { ad: t("Rising"), i: uclu.yukselen, y: "yukselen" as const }] as u (u.y)}
              <div class="uclu-bolum">
                <p class="ust-yazi ayrik"><span class="uclu-ne">{u.ad}</span><span>{u.i ? ucluRolu(u.y) : t("Needs your birth time.")}</span></p>
                <h3>{#if u.i}<b>{isaretAdi(u.i)}</b>{/if} <span class={["isaret", { "soluk-yazi": !u.i }]} aria-hidden="true">{u.i ? ISARET_SEMBOL[u.i] : "?"}</span></h3>
                {#if u.i}<p>{ucluSozu(u.y, u.i)}</p>{/if}
              </div>
            {/each}
          </div>
          {#if k.ayBelirsiz}
            <p class="kucuk-not">{t("The Moon changed signs on your birthday, so your Moon sign depends on your birth time.")}</p>
          {/if}
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Planets")}</h2>{#if k.harita.evSistemi}<span class="ust-yazi">{k.harita.evSistemi === "placidus" ? "Placidus" : t("Whole sign")}</span>{/if}</div>
          <ul class="cizgili">
            {#each LISTE as c (c)}
              {const x = $derived(k.harita.cisimler[c])}
              <li>
                <span class="im isaret" aria-hidden="true">{CISIM_SEMBOL[c]}</span>
                <span class="dolgu">
                  <b>{cisimAdi(c)} <span class="yer">{t("in {0}", isaretAdi(x.isaret))} <span class="isaret">{ISARET_SEMBOL[x.isaret]}</span> {derece(x.boylam)}</span></b>
                  <small class="ayrik"><span>{gezegenAlani(c)}</span>{#if x.geri}<span class="geri">{t("Retrograde")}</span>{/if}{#if x.ev}<span>{t("House {0}: {1}", x.ev, evAlani(x.ev))}</span>{/if}</small>
                  {#if gezegenSozu(c, x.isaret)}<span class="soz">{gezegenSozu(c, x.isaret)}</span>{/if}
                </span>
              </li>
            {/each}
            {#if k.harita.asc != null && k.harita.mc != null}
              {#each [{ id: "asc" as const, b: k.harita.asc }, { id: "mc" as const, b: k.harita.mc }] as e (e.id)}
                {const i = $derived(isaretBul(e.b))}
                <li>
                  <span class="im eksen" aria-hidden="true">{e.id === "asc" ? "AC" : "MC"}</span>
                  <span class="dolgu">
                    <b>{cisimAdi(e.id)} <span class="yer">{t("in {0}", isaretAdi(i))} <span class="isaret">{ISARET_SEMBOL[i]}</span> {derece(e.b)}</span></b>
                    <small>{e.id === "asc" ? ucluRolu("yukselen") : t("Your public image and direction in life.")}</small>
                  </span>
                </li>
              {/each}
            {/if}
          </ul>
        </section>

        {#if acilar.length}
          <section class="bolum">
            <div class="bolum-baslik"><h2>{t("Key aspects")}</h2></div>
            <ul class="cizgili">
              {#each gorunenAcilar as a, i (i)}
                {const uyumlu = $derived(a.tur === "trine" || a.tur === "sextile")}
                <li class="aci-satir">
                  <span class={["im", "isaret", "aci", { uyumlu, gergin: a.tur === "square" || a.tur === "opposition" }]} aria-hidden="true">{ACI_SEMBOL[a.tur]}</span>
                  <span class="dolgu">
                    <b>{t("{0} {1} {2}", cisimAdi(a.a), kucuk(aciAdi(a.tur)), cisimAdi(a.b))}</b>
                    <!-- Açı türünün anlamı ilk geçtiği satırda yazar. -->
                    {#if gorunenAcilar.findIndex((x) => x.tur === a.tur) === i}<small>{aciSozu(a.tur)}</small>{/if}
                  </span>
                  <span class="orb">{t("orb {0}°", ondalik(a.orb))}</span>
                </li>
              {/each}
            </ul>
            {#if acilar.length > 5}
              <button class="bag" onclick={() => (tumAcilar = !tumAcilar)}>{tumAcilar ? t("Show fewer") : t("Show all {0}", acilar.length)}</button>
            {/if}
          </section>
        {/if}

        {#if denge}
          <section class="bolum">
            <div class="bolum-baslik"><h2>{t("Your balance")}</h2></div>
            <div class="denge">
              {#each Object.entries(denge.el) as [e, n] (e)}
                <div class="cubuk-satir">
                  <span>{t(bas(e))}</span>
                  <span class="cubuk"><i style:width="{(n / denge.toplam) * 100}%" class={["el-" + e]}></i></span>
                  <b>{n}</b>
                </div>
              {/each}
              <p class="denge-not">{t("Mostly {0}: {1}.", kucuk(t(bas(denge.enCokEl))), elementAnlami(denge.enCokEl))} {t("Your strongest mode is {0}, {1}.", kucuk(t(bas(denge.enCokNi))), nitelikAnlami(denge.enCokNi))}</p>
            </div>
          </section>
        {/if}
      {:else if bolum === "vedik"}
        {const v = $derived(k.vedik)}
        <p class="tanitim">{t("Vedic (Jyotish) astrology uses the sidereal zodiac, which sits about {0}° behind the Western one, so your signs may differ.", Math.round(v.ayanamsa))}</p>
        <dl class="tablo">
          <div class="bas-satir">
            <dt>{t("Moon sign (Rashi)")}</dt>
            <dd>{isaretAdi(v.ay.isaret)} <span class="isaret" aria-hidden="true">{ISARET_SEMBOL[v.ay.isaret]}</span></dd>
          </div>
          <div>
            <dt>{t("Ascendant (Lagna)")}</dt>
            {#if v.lagna}<dd>{isaretAdi(v.lagna.isaret)} <span class="isaret" aria-hidden="true">{ISARET_SEMBOL[v.lagna.isaret]}</span></dd>{:else}<dd class="soluk-yazi">?</dd>{/if}
          </div>
          <div>
            <dt>{t("Sun")}</dt>
            <dd>{isaretAdi(v.gunes.isaret)} <span class="isaret" aria-hidden="true">{ISARET_SEMBOL[v.gunes.isaret]}</span></dd>
          </div>
        </dl>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Your nakshatra")}</h2></div>
          <div class="yazi">
            <span class="ust-yazi">{t("Moon in pada {0}", v.ay.naksatra.pada)}</span>
            <h3 class="h3">{v.ay.naksatra.ad}</h3>
            <p>{naksatraAnlami(v.ay.naksatra.no)}</p>
            <small>{t("Ruled by {0}. The 27 lunar mansions describe the Moon's mood and your instincts.", dasaAdi(v.ay.naksatra.efendi))}</small>
          </div>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Your life periods (dashas)")}</h2></div>
          {#if v.dasa}
            <div class="yazi">
              <span class="ust-yazi">{t("Now")}</span>
              <h3 class="h3">{t("{0} period", dasaAdi(v.dasa.efendi))}</h3>
              <p>{t("A chapter of {0}.", dasaAnlami(v.dasa.efendi))}</p>
              <small class="ayrik"><span>{t("{0} to {1}", v.dasa.bas.getFullYear(), v.dasa.son.getFullYear())}</span>{#if v.sonrakiDasa}<span>{t("Next: {0}", dasaAdi(v.sonrakiDasa.efendi))}</span>{/if}</small>
            </div>
          {/if}
          <ol class="cizgili dasalar">
            {#each dasaListesi as d (d.bas.getTime())}
              {const su = $derived(d.bas.getTime() <= simdi && simdi < d.son.getTime())}
              <li class={{ su, gecti: d.son.getTime() <= simdi }}>
                <span class="yillar">{d.bas.getFullYear()}–{d.son.getFullYear()}</span>
                <span class="dolgu"><b>{dasaAdi(d.efendi)}</b><small>{dasaAnlami(d.efendi)}</small></span>
              </li>
            {/each}
          </ol>
        </section>
      {:else if bolum === "cin"}
        {const yilSutunu = $derived(k.cin.sutun)}
        {const usta = $derived(gunUstasiAnlami(k.bazi.gunUstasi.gok))}
        {const yildiz = $derived(dokuzYildizAnlami(k.dokuzYildiz.yil))}
        <section class="cin-kahraman">
          <span class="muhur" aria-hidden="true">{yilSutunu.hanzi}</span>
          <span class="ust-yazi">{t("Chinese zodiac · {0}", k.cin.yil)}</span>
          <h2 class="h2" {@attach sigdir()}>{cinYilAdi(yilSutunu.element, yilSutunu.hayvan)}</h2>
          <p>{hayvanAnlami(yilSutunu.hayvan)} {t("{0} adds {1}.", t(bas(yilSutunu.element)), cinElementAnlami(yilSutunu.element))}</p>
          <small>{t("Your animal follows the Lunar New Year, so early-year birthdays can belong to the year before.")}</small>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Four Pillars (BaZi)")}</h2></div>
          <div class="sutunlar" {@attach sigdir(".sutun-ad", "small")}>
            {#each sutunlar as s (s.ad)}
              <div class={["sutun", { usta: s.usta }]}>
                <span class="sutun-ad">{s.ad}</span>
                {#if s.s}
                  <span class="hanzi" style:color={EL_RENK[s.s.element]}>{s.s.hanzi[0]}</span>
                  <small>{kutupluElement(s.s.yang, s.s.element)}</small>
                  <span class="hanzi" style:color={EL_RENK[dalEl(s.s)]}>{s.s.hanzi[1]}</span>
                  <small>{t(bas(s.s.hayvan))}</small>
                {:else}
                  <span class="hanzi soluk-yazi">?</span>
                  <small>{t("Needs time")}</small>
                {/if}
              </div>
            {/each}
          </div>
          <div class="yazi">
            <span class="ust-yazi">{t("Your Day Master")}</span>
            <h3 class="h3 ayrik"><span>{kutupluElement(k.bazi.gunUstasi.yang, k.bazi.gunUstasi.element)}</span><span class="imge">{usta.imge}</span></h3>
            <p>{usta.anlam}</p>
            <small>{t("In BaZi, the Day Master is you. Korean Saju (사주) reads the same four pillars.")}</small>
          </div>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Five elements")}</h2></div>
          <div class="denge">
            {#each CIN_ELEMENTLERI as e (e)}
              <div class="cubuk-satir">
                <span>{t(bas(e))}</span>
                <span class="cubuk"><i style:width="{(k.bazi.elementler[e] / elementToplam) * 100}%" style:background={EL_RENK[e]}></i></span>
                <b>{k.bazi.elementler[e]}</b>
              </div>
            {/each}
            <p class="denge-not">{t("Counted from the stems and branches of your pillars. Elements you have little of are often the ones you seek out.")}</p>
          </div>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Nine Star Ki")}</h2></div>
          <div class="yazi">
            <span class="ust-yazi ayrik"><span>{DOKUZ_YILDIZ_KANJI[k.dokuzYildiz.yil]}</span><span>{t("Month star {0}", k.dokuzYildiz.ay)}</span></span>
            <h3 class="h3">{yildiz.ad}</h3>
            <p>{yildiz.soz}</p>
            <small>{t("A Japanese system built on the magic square of the I Ching. Your year star is your core nature.")}</small>
          </div>
        </section>
      {:else}
        {const s = $derived(k.sayilar)}
        {const maya = $derived(mayaAnlami(k.maya.isaret))}
        {const tay = $derived(tayAnlami(k.tay))}
        {const kelt = $derived(keltAnlami(k.kelt))}
        <section class="bolum ilk">
          <div class="bolum-baslik"><h2>{t("Numerology")}</h2></div>
          <div class="yol">
            <div class="yol-kagit"><Nesne tur="sayi" sayi={s.yasamYolu} /></div>
            <div>
              <h3 class="h3">{t("Life Path")} <span class="yalniz-okuyucu">{s.yasamYolu}</span></h3>
              <p>{sayiAnlami(s.yasamYolu)}</p>
            </div>
          </div>
          <ul class="cizgili">
            <li>
              <span class="im rakam">{s.dogumGunu}</span>
              <span class="dolgu"><b>{t("Birthday number")}</b><small>{sayiSozu(s.dogumGunu, [s.yasamYolu])}</small></span>
            </li>
            {#if s.ad}
              <li><span class="im rakam">{s.ad.ifade}</span><span class="dolgu"><b>{t("Expression")}</b><small>{sayiSozu(s.ad.ifade, [s.yasamYolu, s.dogumGunu])}</small></span></li>
              <li><span class="im rakam">{s.ad.ruh}</span><span class="dolgu"><b>{t("Soul Urge")}</b><small>{sayiSozu(s.ad.ruh, [s.yasamYolu, s.dogumGunu, s.ad.ifade])}</small></span></li>
              <li><span class="im rakam">{s.ad.kisilik}</span><span class="dolgu"><b>{t("Personality")}</b><small>{sayiSozu(s.ad.kisilik, [s.yasamYolu, s.dogumGunu, s.ad.ifade, s.ad.ruh])}</small></span></li>
            {:else}
              <li>
                <span class="im"><Simge ad="kalem" boyut={18} /></span>
                <button class="dolgu metin" onclick={() => git("kurulum")}><b>{t("Add your birth name")}</b><small>{t("Your full name at birth unlocks your Expression, Soul Urge and Personality numbers.")}</small></button>
              </li>
            {/if}
          </ul>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Around the world")}</h2></div>
          <ul class="cizgili">
            <li>
              <span class="im rakam">{k.maya.ton}</span>
              <span class="dolgu"><b>{t("Maya day sign: {0} {1}", k.maya.ton, maya.ad)}</b><small>{maya.anlam} {t("From the 260-day Tzolk'in calendar.")}</small></span>
            </li>
            <li>
              <span class="im renk" style:background={TAY_RENK[k.tay]} aria-hidden="true"></span>
              <span class="dolgu"><b>{t("Thai birthday color: {0}", tay.renk)}</b><small>{ilkBuyuk(t("Born on a {0}. In Thailand, people wear their birthday color for luck.", cumledeGun(tay.gun)))}</small></span>
            </li>
            <li>
              <span class="im"><Simge ad="yaprak" boyut={20} /></span>
              <span class="dolgu"><b>{t("Celtic tree: {0}", kelt.ad)}</b><small>{kelt.anlam} {t("A modern tree calendar (Robert Graves, 1948).")}</small></span>
            </li>
          </ul>
        </section>
      {/if}
      </div>

      {#key dogumYazisi}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your chart")} />{/key}

      {#if bolum !== "bati"}{@render gecisler()}{/if}
      <p class="eglence-notu">{t("Mantia is for reflection and entertainment. Astrology describes possibilities, not certainties.")}</p>
    {/if}
  </div>
</div>

<style>
.dogum {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  color: var(--ikincil);
  text-align: start;
}

.dogum span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.bos {
  margin-top: 1rem;
}

.bos-cizim {
  width: min(17rem, 78%);
  margin: 0 0 1.5rem -8%;
}

.bos p {
  max-width: 40ch;
  margin-top: 0.75rem;
  line-height: 1.5;
}

.bos .dugme {
  margin-top: 1.375rem;
}

/* Dosya sekmeleri: seçilen sekme altındaki kâğıtla birleşir. Kâğıt ekranın iki yanına yaklaşır, uzun yazıya yer açılır. */
.sekmeler {
  --tasma: calc(var(--kenar) - 0.5rem);
  position: sticky;
  z-index: 2;
  top: var(--ust);
  background: var(--kagit);
  display: grid;
  grid-auto-columns: minmax(0, auto);
  grid-auto-flow: column;
  gap: 0.1875rem;
  margin: 0.75rem calc(-1 * var(--tasma)) 0;
}

.sekmeler button {
  display: grid;
  place-items: center;
  min-height: 2.875rem;
  padding: 0.5rem 0.375rem;
  border-radius: var(--yaricap) var(--yaricap) 0 0;
  background: var(--keten);
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 640;
  line-height: 1.2;
  text-align: center;
}

.sekmeler button.sec {
  background: var(--beyaz);
  color: var(--murekkep);
}

.sekmeler button:active {
  transform: none;
}

.dosya {
  margin-inline: calc(0.5rem - var(--kenar));
  padding: 1.25rem calc(var(--kenar) - 0.5rem) 1.75rem;
  border-start-start-radius: 0;
  border-start-end-radius: 0;
}

.dosya > :global(.bolum:first-child),
.dosya > .ilk {
  margin-top: 0;
}

.cark-alani {
  margin-inline: -0.5rem;
}

.orta {
  text-align: center;
}

.uclu-bolum {
  padding-block: 1rem;
  border-top: 1px solid var(--cizgi);
}

.uclu-bolum:last-child {
  padding-bottom: 0;
}

.uclu-ne {
  color: var(--murekkep);
  font-weight: 700;
}

.uclu-bolum h3 {
  margin-top: 0.125rem;
  font-size: 1.75rem;
  font-weight: 660;
  font-stretch: 90%;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.uclu-bolum h3 b {
  font-weight: inherit;
}

.uclu-bolum h3 .isaret {
  font-size: 0.85em;
}

.uclu-bolum p:last-child {
  margin-top: 0.375rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.uclu-bolum > .ust-yazi {
  margin: 0;
}

.soz {
  display: block;
  margin-top: 0.3125rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.yer {
  font-weight: 480;
}

.geri {
  flex: none;
  color: var(--uyari);
  font-weight: 740;
}

.orb {
  flex: none;
  max-width: 30%;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.im.eksen {
  font-size: 0.875rem;
  font-weight: 740;
}

.im.uyumlu {
  color: var(--uyumlu);
}

.im.gergin {
  color: var(--gergin);
}

.im.rakam {
  font-size: 1.5rem;
  font-weight: 700;
  font-stretch: 85%;
}

.im.renk {
  width: 1.625rem;
  height: 1.625rem;
  border: 1px solid var(--sinir);
}

.denge {
  display: grid;
  gap: 0.75rem;
}

.cubuk-satir {
  display: grid;
  grid-template-columns: minmax(4.75rem, 25%) minmax(0, 1fr) 1.75rem;
  align-items: center;
  gap: 0.75rem;
  font-weight: 600;
}

.cubuk-satir span {
  overflow-wrap: anywhere;
}

.cubuk-satir b {
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.cubuk {
  height: 0.625rem;
  border-bottom: 1px solid var(--cizgi);
}

.cubuk i {
  display: block;
  height: 100%;
}

.cubuk i.el-fire {
  background: var(--ates);
}

.cubuk i.el-earth {
  background: var(--toprak);
}

.cubuk i.el-air {
  background: var(--hava);
}

.cubuk i.el-water {
  background: var(--su);
}

.denge-not {
  margin-top: 0.25rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.tanitim {
  color: var(--ikincil);
  line-height: 1.5;
  text-wrap: pretty;
}

.tablo {
  margin-top: 1.125rem;
}

.tablo div {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  padding-block: 0.6875rem;
  border-top: 1px solid var(--cizgi);
}

.tablo div:last-child {
  border-bottom: 1px solid var(--cizgi);
}

.tablo dt {
  color: var(--ikincil);
}

.tablo dd {
  font-size: 1.125rem;
  font-weight: 680;
}

.tablo .bas-satir {
  align-items: center;
  border-top: 2px solid var(--murekkep);
}

.tablo .bas-satir dd {
  font-size: 1.75rem;
  font-weight: 660;
  font-stretch: 90%;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.yazi {
  display: grid;
  gap: 0.375rem;
}

.sutunlar + .yazi {
  margin-top: 1.25rem;
}

.yazi p,
.cin-kahraman p {
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.yazi small,
.cin-kahraman small {
  color: var(--ikincil);
  line-height: 1.45;
}

.imge {
  color: var(--ikincil);
  font-weight: 500;
}

.dasalar,
.yol + .cizgili {
  margin-top: 1.125rem;
}

.dasalar li.gecti,
.dasalar li.gecti .dolgu b {
  color: var(--ikincil);
  font-weight: 480;
}

.dasalar li.su .yillar {
  color: var(--vurgu-yazi);
  font-weight: 740;
}

.yillar {
  flex: 0 0 5.875rem;
  color: var(--ikincil);
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
}

.cin-kahraman {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.25rem 1rem;
}

.cin-kahraman .ust-yazi {
  grid-column: 1;
  grid-row: 1;
  align-self: end;
}

.cin-kahraman .h2 {
  grid-column: 1;
  grid-row: 2;
  align-self: start;
}

.cin-kahraman p,
.cin-kahraman small {
  grid-column: 1 / -1;
}

.cin-kahraman p {
  margin-top: 0.5rem;
}

/* Yılın iki harfi mühür gibi basılır. */
.muhur {
  grid-column: 2;
  grid-row: 1 / 3;
  box-sizing: content-box;
  width: 1em;
  padding: 0.4375rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--vurgu);
  color: var(--ters);
  font-size: 2.125rem;
  line-height: 1.12;
  text-align: center;
  word-break: break-all;
  transform: rotate(1.5deg);
}

/* Dört sütun tek çizelgedir; gün ustasının sütunu boyalıdır. */
.sutunlar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-block: 2px solid var(--murekkep);
}

.sutun {
  display: grid;
  align-content: start;
  gap: 0.125rem;
  padding: 0.625rem 0.0625rem 0.75rem;
  text-align: center;
  overflow-wrap: anywhere;
}

.sutun + .sutun {
  border-inline-start: 1px solid var(--cizgi);
}

.sutun.usta {
  background: var(--keten);
}

/* Adı iki satıra inen sütun öbürlerinin harflerini kaydırmaz (eski tarayıcıda sütunlar kendi boyundadır). */
@supports (grid-template-rows: subgrid) {
  .sutunlar {
    grid-template-rows: repeat(5, auto);
  }

  .sutun {
    grid-row: span 5;
    grid-template-rows: subgrid;
  }
}

.sutun-ad {
  font-size: 0.9375rem;
  font-weight: 680;
  line-height: 1.3;
}

.hanzi {
  margin-top: 0.375rem;
  font-size: 2.125rem;
  line-height: 1.15;
}

.sutun small {
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.25;
}

.yol {
  display: flex;
  align-items: center;
  gap: 1.125rem;
}

.yol-kagit {
  flex: 0 0 6.25rem;
  margin: -0.375rem;
}

.yol > div:last-child {
  min-width: 0;
}

.yol p {
  margin-top: 0.25rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.metin {
  color: var(--murekkep);
  text-align: start;
}

/* Rehberle konuşma: masaya bırakılmış fiş (ana ekrandaki gibi köşesi kıvrık). */
.konus {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  margin-bottom: 1.25rem;
  padding: 1rem 1.125rem 1.125rem;
  background: var(--beyaz);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 15px), calc(100% - 15px) 100%, 0 100%);
}

:global([dir="rtl"]) .konus {
  clip-path: polygon(0 0, 100% 0, 100% 100%, 15px 100%, 0 calc(100% - 15px));
}

.konus:focus-visible {
  outline-offset: -4px;
}

.konus b {
  display: block;
  font-size: 1.375rem;
  font-weight: 660;
  font-stretch: 93%;
  line-height: 1.2;
}

@media (max-width: 370px) {
  .sekmeler button {
    padding-inline: 0.125rem;
    font-size: 0.9375rem;
  }
}
</style>
