<script lang="ts">
  // Harita: kişinin doğum haritası dört bölümde. Batı (çark, yazılı portre, büyük üçlü, gezegenler, açılar, element dengesi),
  // Vedik (Ay burcu, nakşatra, lagna, daşalar), Çin (yıl burcu, BaZi dört sütun, gün ustası, element dengesi,
  // Nine Star Ki; Kore Saju'su aynı sütunları okur), Daha fazla (numeroloji, Maya, Tay rengi, Kelt ağacı).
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
    return [gunYazisi, saat, dogum.yer.ad].join(" · ");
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
      <section class="bos yuzey">
        <Simge ad="harita" boyut={34} kalinlik={1.5} />
        <h2 class="h3">{t("Your chart starts with your birthday")}</h2>
        <p>{t("Add your birth date, time and place to see your Western, Vedic and Chinese charts, your numbers and more.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
      </section>
    {:else}
      <div class="segment bolumler" role="tablist" aria-label={t("Chart systems")} {@attach sigdir("button")}>
        {#each BOLUMLER as b (b.id)}
          <button role="tab" aria-selected={bolum === b.id} class={{ sec: bolum === b.id }} onclick={() => (bolum = b.id)}>{b.ad}</button>
        {/each}
      </div>

      {#if bolum === "bati"}
        {const uclu = $derived(buyukUclu(k))}
        <section class="cark-alani">
          <HaritaCarki harita={k.harita} />
          {#if k.saatBilinmiyor}
            <p class="kucuk-not orta">{t("Birth time unknown: houses and the rising sign aren't shown. Add your time to see them.")}</p>
          {/if}
        </section>

        {#if !ucretliKapali()}<Portre />{/if}

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Your Big Three")}</h2></div>
          <div class="uclu" {@attach sigdir("b")}>
            {#each [{ ad: t("Sun"), i: uclu.gunes, y: "gunes" as const }, { ad: t("Moon"), i: uclu.ay, y: "ay" as const }, { ad: t("Rising"), i: uclu.yukselen, y: "yukselen" as const }] as u (u.y)}
              <div class="yuzey uclu-kart">
                <span class={["isaret", "uclu-glif", { "soluk-yazi": !u.i }]} aria-hidden="true">{u.i ? ISARET_SEMBOL[u.i] : "?"}</span>
                <div class="uclu-ad">
                  <span class="ust-yazi">{u.ad}</span>
                  {#if u.i}<b>{isaretAdi(u.i)}</b>{/if}
                  <small>{u.i ? ucluRolu(u.y) : t("Needs your birth time.")}</small>
                </div>
                {#if u.i}<p>{ucluSozu(u.y, u.i)}</p>{/if}
              </div>
            {/each}
          </div>
          {#if k.ayBelirsiz}
            <p class="kucuk-not">{t("The Moon changed signs on your birthday, so your Moon sign depends on your birth time.")}</p>
          {/if}
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Planets")}</h2>{#if k.harita.evSistemi}<span class="cip">{k.harita.evSistemi === "placidus" ? "Placidus" : t("Whole sign")}</span>{/if}</div>
          <ul class="satirlar yuzey">
            {#each LISTE as c (c)}
              {const x = $derived(k.harita.cisimler[c])}
              <li>
                <span class="glif isaret" aria-hidden="true">{CISIM_SEMBOL[c]}</span>
                <span class="dolgu">
                  <b>{cisimAdi(c)} <span class="yer">{t("in {0}", isaretAdi(x.isaret))} <span class="isaret">{ISARET_SEMBOL[x.isaret]}</span> {derece(x.boylam)}</span></b>
                  <small>{gezegenAlani(c)}{#if x.ev}{" · "}{t("House {0}: {1}", x.ev, evAlani(x.ev))}{/if}</small>
                  {#if gezegenSozu(c, x.isaret)}<span class="soz">{gezegenSozu(c, x.isaret)}</span>{/if}
                </span>
                {#if x.geri}<span class="cip geri" title={t("Retrograde")}>{t("R")}</span>{/if}
              </li>
            {/each}
            {#if k.harita.asc != null && k.harita.mc != null}
              {#each [{ id: "asc" as const, b: k.harita.asc }, { id: "mc" as const, b: k.harita.mc }] as e (e.id)}
                {const i = $derived(isaretBul(e.b))}
                <li>
                  <span class="glif eksen" aria-hidden="true">{e.id === "asc" ? "AC" : "MC"}</span>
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
            <ul class="satirlar yuzey">
              {#each acilar as a, i (i)}
                {const uyumlu = $derived(a.tur === "trine" || a.tur === "sextile")}
                <li class="aci-satir">
                  <span class={["glif", "isaret", "aci", { uyumlu, gergin: a.tur === "square" || a.tur === "opposition" }]} aria-hidden="true">{ACI_SEMBOL[a.tur]}</span>
                  <span class="dolgu">
                    <b>{t("{0} {1} {2}", cisimAdi(a.a), kucuk(aciAdi(a.tur)), cisimAdi(a.b))}</b>
                    <small>{aciSozu(a.tur)} · {t("orb {0}°", ondalik(a.orb))}</small>
                  </span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}

        {#if denge}
          <section class="bolum">
            <div class="bolum-baslik"><h2>{t("Your balance")}</h2></div>
            <div class="yuzey denge">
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
        <div class="kutular-kap">
          <div class="kutular" {@attach sigdir("b", ".ust-yazi")}>
            <div class="yuzey kutu vurgulu">
              <span class="ust-yazi">{t("Moon sign (Rashi)")}</span>
              <b><span class="isaret">{ISARET_SEMBOL[v.ay.isaret]}</span> {isaretAdi(v.ay.isaret)}</b>
            </div>
            <div class="yuzey kutu">
              <span class="ust-yazi">{t("Ascendant (Lagna)")}</span>
              {#if v.lagna}<b><span class="isaret">{ISARET_SEMBOL[v.lagna.isaret]}</span> {isaretAdi(v.lagna.isaret)}</b>{:else}<b class="soluk-yazi">?</b>{/if}
            </div>
            <div class="yuzey kutu">
              <span class="ust-yazi">{t("Sun")}</span>
              <b><span class="isaret">{ISARET_SEMBOL[v.gunes.isaret]}</span> {isaretAdi(v.gunes.isaret)}</b>
            </div>
          </div>
        </div>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Your nakshatra")}</h2></div>
          <div class="yuzey ozel-kart">
            <span class="ust-yazi">{t("Moon in pada {0}", v.ay.naksatra.pada)}</span>
            <h3 class="h3">{v.ay.naksatra.ad}</h3>
            <p>{naksatraAnlami(v.ay.naksatra.no)}</p>
            <small>{t("Ruled by {0}. The 27 lunar mansions describe the Moon's mood and your instincts.", dasaAdi(v.ay.naksatra.efendi))}</small>
          </div>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Your life periods (dashas)")}</h2></div>
          {#if v.dasa}
            <div class="yuzey ozel-kart vurgulu">
              <span class="ust-yazi">{t("Now")}</span>
              <h3 class="h3">{t("{0} period", dasaAdi(v.dasa.efendi))}</h3>
              <p>{t("A chapter of {0}.", dasaAnlami(v.dasa.efendi))}</p>
              <small>{t("{0} to {1}", v.dasa.bas.getFullYear(), v.dasa.son.getFullYear())}{#if v.sonrakiDasa}{" · "}{t("Next: {0}", dasaAdi(v.sonrakiDasa.efendi))}{/if}</small>
            </div>
          {/if}
          <ol class="satirlar yuzey dasalar">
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
        <section class="cin-kahraman yuzey">
          <span class="hanzi-buyuk" aria-hidden="true">{yilSutunu.hanzi}</span>
          <span class="ust-yazi">{t("Chinese zodiac · {0}", k.cin.yil)}</span>
          <h2 class="h2" {@attach sigdir()}>{cinYilAdi(yilSutunu.element, yilSutunu.hayvan)}</h2>
          <p>{hayvanAnlami(yilSutunu.hayvan)} {t("{0} adds {1}.", t(bas(yilSutunu.element)), cinElementAnlami(yilSutunu.element))}</p>
          <small>{t("Your animal follows the Lunar New Year, so early-year birthdays can belong to the year before.")}</small>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Four Pillars (BaZi)")}</h2></div>
          <div class="sutunlar" {@attach sigdir(".sutun-ad", "small")}>
            {#each sutunlar as s (s.ad)}
              <div class={["yuzey", "sutun", { usta: s.usta }]}>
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
          <div class="yuzey ozel-kart vurgulu">
            <span class="ust-yazi">{t("Your Day Master")}</span>
            <h3 class="h3">{kutupluElement(k.bazi.gunUstasi.yang, k.bazi.gunUstasi.element)} · {usta.imge}</h3>
            <p>{usta.anlam}</p>
            <small>{t("In BaZi, the Day Master is you. Korean Saju (사주) reads the same four pillars.")}</small>
          </div>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Five elements")}</h2></div>
          <div class="yuzey denge">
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
          <div class="yuzey ozel-kart">
            <span class="ust-yazi">{DOKUZ_YILDIZ_KANJI[k.dokuzYildiz.yil]} · {t("Month star {0}", k.dokuzYildiz.ay)}</span>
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
          <div class="yuzey ozel-kart vurgulu">
            <span class="ust-yazi">{t("Life Path")}</span>
            <span class="buyuk-sayi">{s.yasamYolu}</span>
            <p>{sayiAnlami(s.yasamYolu)}</p>
          </div>
          <ul class="satirlar yuzey">
            <li>
              <span class="glif">{s.dogumGunu}</span>
              <span class="dolgu"><b>{t("Birthday number")}</b><small>{sayiSozu(s.dogumGunu, [s.yasamYolu])}</small></span>
            </li>
            {#if s.ad}
              <li><span class="glif">{s.ad.ifade}</span><span class="dolgu"><b>{t("Expression")}</b><small>{sayiSozu(s.ad.ifade, [s.yasamYolu, s.dogumGunu])}</small></span></li>
              <li><span class="glif">{s.ad.ruh}</span><span class="dolgu"><b>{t("Soul Urge")}</b><small>{sayiSozu(s.ad.ruh, [s.yasamYolu, s.dogumGunu, s.ad.ifade])}</small></span></li>
              <li><span class="glif">{s.ad.kisilik}</span><span class="dolgu"><b>{t("Personality")}</b><small>{sayiSozu(s.ad.kisilik, [s.yasamYolu, s.dogumGunu, s.ad.ifade, s.ad.ruh])}</small></span></li>
            {:else}
              <li>
                <span class="glif"><Simge ad="kalem" boyut={16} /></span>
                <button class="dolgu metin" onclick={() => git("kurulum")}><b>{t("Add your birth name")}</b><small>{t("Your full name at birth unlocks your Expression, Soul Urge and Personality numbers.")}</small></button>
              </li>
            {/if}
          </ul>
        </section>

        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Around the world")}</h2></div>
          <ul class="satirlar yuzey">
            <li>
              <span class="glif kucuk-yazi">{k.maya.ton}</span>
              <span class="dolgu"><b>{t("Maya day sign: {0} {1}", k.maya.ton, maya.ad)}</b><small>{maya.anlam} {t("From the 260-day Tzolk'in calendar.")}</small></span>
            </li>
            <li>
              <span class="glif renk" style:background={TAY_RENK[k.tay]} aria-hidden="true"></span>
              <span class="dolgu"><b>{t("Thai birthday color: {0}", tay.renk)}</b><small>{ilkBuyuk(t("Born on a {0}. In Thailand, people wear their birthday color for luck.", cumledeGun(tay.gun)))}</small></span>
            </li>
            <li>
              <span class="glif"><Simge ad="yaprak" boyut={17} /></span>
              <span class="dolgu"><b>{t("Celtic tree: {0}", kelt.ad)}</b><small>{kelt.anlam} {t("A modern tree calendar (Robert Graves, 1948).")}</small></span>
            </li>
          </ul>
        </section>
      {/if}

      {#key dogumYazisi}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your chart")} />{/key}

      <section class="bolum">
        <button class="cagri yuzey vurgu-cagri" onclick={() => hazirlikAc("harita")}>
          <Simge ad="sohbet" boyut={24} />
          <span class="dolgu"><b>{t("Talk it through with {0}", rehber.ad)}</b><small>{t("A live voice reading of your chart. Ask about love, work or what's ahead this year.")}</small></span>
          <Simge ad="sag" boyut={18} />
        </button>
        {#if OZELLIKLER.onundekiYil}
          <button class="cagri yuzey" onclick={() => git("yil")}>
            <Simge ad="takvim" boyut={24} />
            <span class="dolgu"><b>{t("Your year ahead")}</b><small>{t("Transits and eclipses on your chart, month by month.")}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
        <button class="cagri yuzey" onclick={() => git("gokyuzu")}>
          <Simge ad="gokyuzu" boyut={24} />
          <span class="dolgu"><b>{t("The sky the night you were born")}</b><small>{t("Your personal star map, ready to share.")}</small></span>
          <Simge ad="sag" boyut={18} />
        </button>
      </section>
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
  margin-top: 0.375rem;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 490;
  text-align: start;
}

.dogum span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin-top: 1.75rem;
  padding: 2.25rem 1.375rem;
  background: var(--bos-isik), var(--beyaz);
  text-align: center;
}

.bos :global(svg) {
  color: var(--vurgu-yazi);
}

.bos p {
  max-width: 36ch;
  color: var(--ikincil);
  line-height: 1.55;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.5rem;
}

.bolumler {
  display: grid;
  width: 100%;
  margin-top: 0.875rem;
}

.bolumler button {
  padding-inline: 0.25rem;
  font-size: 0.875rem;
}

.cark-alani {
  margin-top: 1.5rem;
}

.orta {
  text-align: center;
}

.uclu {
  display: grid;
  gap: 0.75rem;
}

.uclu-kart {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem 0.875rem;
  padding: 1.125rem;
  overflow-wrap: anywhere;
}

.uclu-glif {
  color: var(--vurgu-yazi);
  font-size: 2.125rem;
  line-height: 1;
  text-align: center;
}

.uclu-ad {
  display: grid;
  gap: 0.125rem;
  min-width: 0;
}

.uclu-kart p {
  grid-column: 1 / -1;
  line-height: 1.55;
  text-wrap: pretty;
}

.kutular {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5625rem;
}

.kutu {
  display: grid;
  align-content: start;
  gap: 0.5rem;
  min-width: 0;
  padding: 1rem 0.75rem;
  border-radius: 1.0625rem;
  overflow-wrap: anywhere;
}

.uclu-kart .ust-yazi,
.kutu .ust-yazi {
  font-size: 0.75rem;
  letter-spacing: 0.075em;
}

/* Vedik kutular: etiket bir ya da iki satır olsa da işaret ve burç adı üç kutuda aynı hizada (altta). */
.kutu {
  align-content: space-between;
}

.uclu-kart b,
.kutu b {
  font-family: var(--baslik);
  font-size: 1.125rem;
  font-weight: 520;
  line-height: 1.25;
  letter-spacing: -0.015em;
}

.uclu-kart b {
  font-size: 1.25rem;
}

.kutu b .isaret {
  display: block;
  margin-bottom: 0.375rem;
  color: var(--vurgu-yazi);
  font-size: 1.625rem;
}

.uclu-kart small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
}

.satirlar .soz {
  display: block;
  margin-top: 0.375rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.yer {
  color: var(--ikincil);
  font-weight: 510;
}

.cip.geri {
  flex: none;
  min-height: 1.75rem;
  padding: 0.25rem 0.5625rem;
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-size: 0.8125rem;
}

.glif.eksen {
  font-size: 0.8125rem;
  font-weight: 770;
}

.denge {
  display: grid;
  gap: 0.875rem;
  padding: 1.125rem;
}

.cubuk-satir {
  display: grid;
  grid-template-columns: minmax(4.75rem, 25%) minmax(0, 1fr) 1.75rem;
  align-items: center;
  gap: 0.75rem;
  font-size: 1rem;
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
  height: 0.5625rem;
  overflow: hidden;
  border-radius: 99px;
  background: var(--keten);
}

.cubuk i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--vurgu-sinir);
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
  padding-top: 0.875rem;
  border-top: 1px solid var(--cizgi);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

.tanitim {
  margin-top: 1.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.kutular-kap {
  margin-top: 1rem;
  container-type: inline-size;
}

.vurgulu,
.sutun.usta {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

.ozel-kart {
  display: grid;
  gap: 0.625rem;
  margin-top: 0.875rem;
  padding: 1.1875rem;
}

.bolum-baslik + .ozel-kart {
  margin-top: 0;
}

.ozel-kart p,
.cin-kahraman p {
  font-size: 1.0625rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.ozel-kart small,
.cin-kahraman small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.dasalar,
.ozel-kart + .satirlar {
  margin-top: 0.875rem;
}

.dasalar li.gecti {
  color: var(--ikincil);
}

.dasalar li.su {
  background: var(--vurgu-zemin);
}

.dasalar li.su .yillar {
  color: var(--vurgu-yazi);
}

.yillar {
  flex: 0 0 5.625rem;
  padding-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  line-height: 1.4;
}

.cin-kahraman {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin-top: 1.375rem;
  padding: 1.25rem 1.125rem;
  background: var(--bos-isik), var(--beyaz);
}

.cin-kahraman .ust-yazi {
  grid-column: 1;
  grid-row: 1;
}

.cin-kahraman .h2 {
  grid-column: 1;
  grid-row: 2;
}

.cin-kahraman p,
.cin-kahraman small {
  grid-column: 1 / -1;
}

.cin-kahraman p {
  margin-top: 0.375rem;
}

.hanzi-buyuk {
  grid-column: 2;
  grid-row: 1 / 3;
  color: var(--vurgu-yazi);
  font-size: clamp(2.25rem, 11vw, 3.75rem);
  line-height: 1;
}

.sutunlar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.375rem;
}

.sutun {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.375rem;
  padding: 0.875rem 0.125rem;
  border-radius: 1rem;
  text-align: center;
  overflow-wrap: anywhere;
}

.sutun-ad {
  margin-bottom: 0.25rem;
  color: var(--ikincil);
  font-size: 0.75rem;
  font-weight: 720;
  letter-spacing: 0.065em;
  text-transform: uppercase;
}

.hanzi {
  font-size: 1.875rem;
  line-height: 1.15;
}

.sutun small {
  color: var(--ikincil);
  font-size: 0.8125rem;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.ilk {
  margin-top: 1.5rem;
}

.buyuk-sayi {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 3.5rem;
  font-weight: 460;
  line-height: 1;
}

.glif.renk {
  border: 1px solid var(--sinir);
}

.glif.kucuk-yazi {
  font-size: 1rem;
  font-weight: 710;
}

.metin {
  text-align: start;
  color: var(--murekkep);
}

.vurgu-cagri {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

@media (max-width: 420px) {
  .kutu {
    padding-inline: 0.5rem;
  }
}

@media (max-width: 370px) {
  .bolumler button {
    font-size: 0.8125rem;
  }

  .sutunlar {
    gap: 0.3125rem;
  }
}

/* Dar ekranda ve büyük yazıda Vedik kutular alt alta: etiket solda, işaret ve burç adı sağda. */
@container (max-width: 18.5rem) {
  .kutular {
    grid-template-columns: minmax(0, 1fr);
  }

  .kutu {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
  }

  .kutu b {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .kutu b .isaret {
    margin-bottom: 0;
  }
}
</style>
