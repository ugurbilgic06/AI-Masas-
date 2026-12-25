<script lang="ts">
  // Uyum: masada karşı karşıya iki tabak, aralarında iki haritayı bağlayan boncuklu ip. Her boncuk bir açıdır; dokununca
  // anlamı (kolay, zor, birlik) ve sözü kâğıda gelir. İpin ortasında ikisinin genel tonu yazar. Kişi seçilmemişse eklenen insanların tabakları durur. Hesaplar telefonda
  // (iki haritanın açıları, burç elementleri, Çin burcu ilişkisi, yaşam yolu); uzun yorum abonelerde sunucudan.
  import { kucuk, t } from "../dil/dil";
  import type { Kisi } from "../cekirdek/depo";
  import { aboneMi, benimHaritam, geri, git, isaretAdi, kayit, kisiHaritasi, kisiler, ui, uyumYorumu } from "../cekirdek/uygulama.svelte";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { ilkBuyuk } from "../cekirdek/yardimci";
  import { buyukUclu, type KisiHaritasi } from "../gok/kisi";
  import { ISARET_SEMBOL, ELEMENT, type Cisim, type Isaret } from "../gok/temel";
  import { caprazAcilar, cinIliskisi, elementIliskisi, uyumTonu, type CaprazAci } from "../gok/uyum";
  import { aciAdi, cisimAdi } from "../icerik/anlamlar";
  import { aciSozu, sayiTipi } from "../icerik/harita-anlamlari";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Acilir from "../tasarim/bilesenler/Acilir.svelte";
  import IkiTakvim from "../tasarim/bilesenler/IkiTakvim.svelte";
  import SecilenKagit from "../tasarim/bilesenler/SecilenKagit.svelte";
  import SofraTabagi from "../tasarim/bilesenler/SofraTabagi.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import { kaldir, kondur } from "../tasarim/hareket";
  import { sigdir } from "../tasarim/sigdir";
  import { uyumPaylasimi } from "../paylasim/icerik";

  const ben = $derived(benimHaritam());
  const liste = $derived(kisiler());
  const secili = $derived(liste.find((k) => k.id === ui.kisiId) ?? null);
  const o = $derived(secili ? kisiHaritasi(secili) : null);
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const ILISKI: Record<NonNullable<Kisi["iliski"]>, string> = {
    partner: t("Partner"),
    crush: t("Crush"),
    friend: t("Friend"),
    family: t("Family"),
    other: t("Someone"),
  };

  const ozet = (k: KisiHaritasi | null) => (k ? buyukUclu(k) : null);

  const capraz = $derived(ben && o ? caprazAcilar(ben.harita, o.harita) : []);
  const ton = $derived(uyumTonu(capraz));

  // İp: iki tabağın altından sarkan eğri; boncuklar üstünde eşit aralıkla dizilir (350×282).
  const enSiki = $derived(capraz.slice(0, 7));
  const IP = { x1: 46, y1: 112, x2: 304, y2: 112, cx: 175, cy: 396 };
  const ipYolu = `M${IP.x1} ${IP.y1}Q${IP.cx} ${IP.cy} ${IP.x2} ${IP.y2}`;
  const ipte = (p: number) => ({
    x: (1 - p) ** 2 * IP.x1 + 2 * p * (1 - p) * IP.cx + p * p * IP.x2,
    y: (1 - p) ** 2 * IP.y1 + 2 * p * (1 - p) * IP.cy + p * p * IP.y2,
  });
  const boncuklar = $derived.by(() => {
    const adim = Array.from({ length: 101 }, (_, i) => ipte(0.12 + (0.76 * i) / 100));
    const yol = adim.reduce<number[]>((l, a, i) => [...l, i ? l[i - 1] + Math.hypot(a.x - adim[i - 1].x, a.y - adim[i - 1].y) : 0], []);
    return enSiki.map((aci, i) => {
      const hedef = enSiki.length === 1 ? yol[100] / 2 : (yol[100] * i) / (enSiki.length - 1);
      return { aci, ...adim[yol.findIndex((u) => u >= hedef - 1e-9)] };
    });
  });
  const hava = (x: CaprazAci) => (x.tur === "conjunction" ? "" : x.tur === "trine" || x.tur === "sextile" ? "uyumlu" : "gergin");
  const ACI_SEMBOL = { conjunction: "☌", sextile: "⚹", square: "□", trine: "△", opposition: "☍" } as const;
  // Açılışta ilk (en sıkı) boncuk seçilidir; ortadaki tona ya da seçili boncuğa dokununca genel söz gelir.
  let seciliAci = $state<number | null>(0);
  const tonYazisi = $derived.by(() => {
    if (!capraz.length) return { baslik: t("A quiet connection"), metin: t("Few close contacts between your charts: a bond you shape yourselves.") };
    if (ton.akis > ton.gerilim * 1.3) return { baslik: t("An easy flow"), metin: t("Lots of natural harmony between your charts. Being together tends to feel simple.") };
    if (ton.gerilim > ton.akis * 1.3) return { baslik: t("Spark and stretch"), metin: t("Strong chemistry with some friction, the kind that pushes you both to grow.") };
    return { baslik: t("A balanced mix"), metin: t("Ease and challenge in equal measure: comfort, with enough spark to keep things alive.") };
  });

  function ciftTemasi(a: Cisim | "asc", b: Cisim | "asc"): string {
    const cift = [a, b].sort().join("-");
    if (cift === "mars-venus") return t("attraction and chemistry");
    if (cift === "moon-sun") return t("deep understanding: one shines, the other feels at home");
    if (cift === "moon-moon") return t("emotional rhythm and comfort");
    if (cift === "sun-sun") return t("how your goals and egos mix");
    if (cift === "venus-venus") return t("shared tastes and ways of loving");
    if (cift === "mars-mars") return t("energy, drive and how you argue");
    if (cift === "mercury-mercury") return t("conversation and understanding");
    const s = new Set([a, b]);
    if (s.has("saturn")) return t("commitment, responsibility and tests");
    if (s.has("jupiter")) return t("generosity, optimism and growth");
    if (s.has("asc")) return t("first impressions and physical chemistry");
    if (s.has("venus")) return t("affection and appreciation");
    if (s.has("mercury")) return t("how you talk and think together");
    if (s.has("mars")) return t("passion and initiative");
    return t("feelings and closeness");
  }
  const aciSatiri = (x: CaprazAci) => t("Your {0} {1} their {2}", cisimAdi(x.ben), kucuk(aciAdi(x.tur)), cisimAdi(x.o));

  function elementCumlesi(a: Isaret, b: Isaret) {
    const r = elementIliskisi(a, b);
    const ea = kucuk(t(bas(ELEMENT[a])));
    const eb = kucuk(t(bas(ELEMENT[b])));
    return r === "same" ? t("Both {0}: you get each other quickly.", ea) : r === "complementary" ? t("{0} and {1} feed each other.", ilkBuyuk(ea), eb) : t("{0} and {1} work differently, which can teach you both.", ilkBuyuk(ea), eb);
  }

  const cinCumlesi = $derived.by(() => {
    if (!ben || !o) return "";
    const r = cinIliskisi(ben.cin.sutun.hayvan, o.cin.sutun.hayvan);
    return {
      same: t("Same animal: familiar, sometimes too alike."),
      trine: t("Natural allies: one of the luckiest pairings."),
      "secret-friend": t("Secret friends: a quiet, supportive bond."),
      clash: t("Opposite animals: a strong pull that needs patience."),
      neutral: t("A neutral pairing: it's up to you two."),
    }[r];
  });

  // Uzun yorum (abonelerde)
  let yorum = $state<{ baslik?: string; metin?: string } | null>(null);
  let yorumYukleniyor = $state(false);
  let yorumHatasi = $state("");
  let yorumKisi = "";
  $effect.pre(() => {
    if (secili?.id !== yorumKisi) {
      yorum = null;
      yorumHatasi = "";
      yorumKisi = secili?.id ?? "";
      seciliAci = 0;
    }
  });
  // Paylaşım: iki ad, uyumun tonu, yorum (varsa uzun yorum) ve burç, Ay ve yaşam yolu etiketleri.
  function kartHazirla() {
    if (!ben || !o || !secili) return Promise.resolve(null);
    const a = buyukUclu(ben);
    const b = buyukUclu(o);
    return uyumPaylasimi({
      ben: kayit.profil?.ad || t("Me"),
      o: secili.ad,
      ton: tonYazisi.baslik,
      metin: yorum?.metin ?? tonYazisi.metin,
      etiketler: [
        t("Suns: {0} and {1}", isaretAdi(a.gunes), isaretAdi(b.gunes)),
        t("Moons: {0} and {1}", isaretAdi(a.ay), isaretAdi(b.ay)),
        t("Life Paths {0} and {1}", ben.sayilar.yasamYolu, o.sayilar.yasamYolu),
      ],
    });
  }

  async function derinYorum() {
    if (!secili || yorumYukleniyor) return;
    yorumYukleniyor = true;
    yorumHatasi = "";
    const r = await uyumYorumu(secili);
    if (r.ok && r.metin) yorum = { baslik: r.baslik, metin: r.metin };
    else yorumHatasi = r.neden ?? t("Couldn't write your reading right now. Try again in a moment.");
    yorumYukleniyor = false;
  }

  /** Dokunulan tabak masadan kalkar, karşı karşıya duran çiftte yerine konur. */
  function kisiAc(k: Kisi, e: MouseEvent) {
    kaldir((e.currentTarget as Element).querySelector(".tabagi"));
    ui.kisiId = k.id;
    document.querySelector<HTMLElement>(".ekran")?.scrollTo({ top: 0 });
  }
  function yeniKisi() {
    ui.kisiId = null;
    git("kisi");
  }
</script>

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geri}><Simge ad="geri" /></button>
    {#if secili}
      <h1 class="ust-baslik" {@attach sigdir()}>{t("Compatibility")}</h1>
      <button class="dugme ince" onclick={() => git("kisi")}>{t("Edit")}</button>
    {/if}
  </header>

  <div class="icerik">
    {#if !ben}
      <section class="bos">
        {@render bosMasa()}
        <h1 class="h2">{t("Start with your own chart")}</h1>
        <p>{t("Add your birth details first, then add the people in your life to compare charts.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
      </section>
    {:else if secili && o}
      {const a = $derived(ozet(ben)!)}
      {const b = $derived(ozet(o)!)}
      {#key secili.id}
        <section class="cift">
          <div class="adlar">
            <div>
              <h2 {@attach sigdir()}>{kayit.profil?.ad || t("You")}</h2>
              <p>{isaretAdi(a.gunes)}</p>
            </div>
            <div>
              <h2 {@attach sigdir()}>{secili.ad}</h2>
              <p class="ayrik">{#if secili.iliski}<span>{ILISKI[secili.iliski]}</span>{/if}<span>{isaretAdi(b.gunes)}</span></p>
            </div>
          </div>
          <div class={["masa", { ipsiz: !boncuklar.length }]}>
            <svg viewBox="0 0 350 282" aria-hidden="true"><path d={ipYolu} class="ip-golge" /><path d={ipYolu} class="ip" /></svg>
            <span class="tabak-yeri sol"><SofraTabagi ben glif={ISARET_SEMBOL[a.gunes]} /></span>
            <span class="tabak-yeri sag" {@attach kondur}><SofraTabagi glif={ISARET_SEMBOL[b.gunes]} /></span>
            {#if boncuklar.length}
              <button type="button" class={["ton", { on: seciliAci == null }]} aria-pressed={seciliAci == null} onclick={() => (seciliAci = null)}><span>{tonYazisi.baslik}</span></button>
            {/if}
            {#each boncuklar as x, i (i)}
              <button
                type="button"
                class={["boncuk", hava(x.aci), { on: seciliAci === i }]}
                style:left={`${((x.x / 350) * 100).toFixed(2)}%`}
                style:top={`${((x.y / 282) * 100).toFixed(2)}%`}
                style:animation-delay={`${320 + i * 45}ms`}
                aria-pressed={seciliAci === i}
                aria-label={aciSatiri(x.aci)}
                onclick={() => (seciliAci = seciliAci === i ? null : i)}><span class="isaret">{ACI_SEMBOL[x.aci.tur]}</span></button
              >
            {/each}
          </div>
        </section>
      {/key}

      {#if seciliAci != null && enSiki[seciliAci]}
        {const x = $derived(enSiki[seciliAci])}
        <SecilenKagit anahtar={`${secili.id}-${seciliAci}`} ust={aciSozu(x.tur)} baslik={aciSatiri(x)} metin={ilkBuyuk(ciftTemasi(x.ben, x.o))} />
      {:else}
        <SecilenKagit anahtar={`${secili.id}-ton`} baslik={tonYazisi.baslik} metin={tonYazisi.metin} />
      {/if}

      {#if OZELLIKLER.ikiTakvim}{#key secili.id}<IkiTakvim ben={ben.harita} o={o.harita} />{/key}{/if}

      <section class="uzun">
        {#if yorum}
          <article class="yuzey derin">
            <p class="ust-yazi">{t("Your reading")}</p>
            {#if yorum.baslik}<h2 class="h2">{yorum.baslik}</h2>{/if}
            <p class="metin">{yorum.metin}</p>
          </article>
        {:else if aboneMi()}
          <button class="dugme genis" onclick={derinYorum} disabled={yorumYukleniyor} aria-busy={yorumYukleniyor}>
            {yorumYukleniyor ? t("Writing your reading…") : t("Write our compatibility reading")}
          </button>
          {#if yorumHatasi}<p class="kucuk-not" role="alert">{yorumHatasi}</p>{/if}
        {:else}
          <button class="dugme" onclick={() => git("abonelik")}>{t("Your full compatibility reading")}</button>
          <p class="kucuk-not orta">{t("A personal write-up of your two charts: love, friction and what makes you click. Included with Mantia Plus.")}</p>
        {/if}
      </section>

      <div class="yuzey ayrintilar">
        <Acilir baslik={t("Signs")}>
          <ul class="cizgili">
            <li>
              <span class="im isaret" aria-hidden="true">☉</span>
              <span class="dolgu"><b>{t("Suns: {0} and {1}", isaretAdi(a.gunes), isaretAdi(b.gunes))}</b><small>{elementCumlesi(a.gunes, b.gunes)}</small></span>
            </li>
            <li>
              <span class="im isaret" aria-hidden="true">☽</span>
              <span class="dolgu"><b>{t("Moons: {0} and {1}", isaretAdi(a.ay), isaretAdi(b.ay))}</b><small>{elementCumlesi(a.ay, b.ay)}</small></span>
            </li>
            <li>
              <span class="im" aria-hidden="true">{ben.cin.sutun.hanzi[1]}</span>
              <span class="dolgu"><b>{t("Chinese zodiac: {0} and {1}", t(bas(ben.cin.sutun.hayvan)), t(bas(o.cin.sutun.hayvan)))}</b><small>{cinCumlesi}</small></span>
            </li>
            <li>
              <span class="im rakam" aria-hidden="true">{ben.sayilar.yasamYolu}</span>
              <span class="dolgu"><b>{t("Life Paths {0} and {1}", ben.sayilar.yasamYolu, o.sayilar.yasamYolu)}</b><small class="ayrik"><span>{sayiTipi(ben.sayilar.yasamYolu)}</span><span>{sayiTipi(o.sayilar.yasamYolu)}</span></small></span>
            </li>
          </ul>
        </Acilir>
        {#if capraz.length}
          <Acilir baslik={t("Where your charts meet")}>
            <ul class="cizgili">
              {#each enSiki as x, i (i)}
                <li>
                  <span class={["im", "isaret", hava(x)]} aria-hidden="true">{ACI_SEMBOL[x.tur]}</span>
                  <span class="dolgu"><b>{aciSatiri(x)}</b><small>{ilkBuyuk(ciftTemasi(x.ben, x.o))}</small></span>
                </li>
              {/each}
            </ul>
            {#if o.saatBilinmiyor || ben.saatBilinmiyor}
              <p class="kucuk-not">{t("Without both birth times, rising signs and the Moon's exact place are left out.")}</p>
            {/if}
          </Acilir>
        {/if}
      </div>

      {#key `${secili.id}:${yorum?.metin ?? ""}`}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your match")} />{/key}
      <p class="eglence-notu">{t("For reflection and fun. No chart decides a relationship; the two of you do.")}</p>
    {:else}
      <h1 class="h1 baslik" {@attach sigdir()}>{t("Compatibility")}</h1>
      {#if liste.length}
        <ul class={["sofra", { tek: liste.length === 1 }]}>
          {#each liste as k (k.id)}
            {const kh = $derived(kisiHaritasi(k))}
            <li>
              <button class="kisi" onclick={(e) => kisiAc(k, e)}>
                <SofraTabagi glif={kh ? ISARET_SEMBOL[kh.harita.cisimler.sun.isaret] : "?"} />
                <b>{k.ad}</b>
                <small class="ayrik">
                  {#if k.iliski}<span>{ILISKI[k.iliski]}</span>{/if}
                  {#if kh}<span>{isaretAdi(kh.harita.cisimler.sun.isaret)}</span>{/if}
                </small>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        {@render bosMasa()}
        <p class="tanitim">{t("Add your partner, a crush, friends or family to see how your charts meet.")}</p>
      {/if}
      <button class="dugme genis ekle" onclick={yeniKisi}>{t("Add someone")}</button>
      <p class="kucuk-not orta">{t("Their birth details stay on this phone. A compatibility reading sends only a summary of both charts.")}</p>
    {/if}
  </div>
</div>

{#snippet bosMasa()}
  <div class="masa bos-masa" aria-hidden="true">
    <svg viewBox="0 0 350 282"><path d={ipYolu} class="ip-golge" /><path d={ipYolu} class="ip" /></svg>
    <span class="tabak-yeri sol"><SofraTabagi ben glif={ben ? ISARET_SEMBOL[ben.harita.cisimler.sun.isaret] : ""} /></span>
    <span class="tabak-yeri sag"><SofraTabagi /></span>
  </div>
{/snippet}

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.bos,
.tanitim {
  text-align: center;
}

.bos p,
.tanitim {
  max-width: 34ch;
  margin: 0.625rem auto 0;
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.45;
  text-wrap: balance;
}

.bos .dugme {
  margin-top: 1.375rem;
}

.baslik {
  margin-top: 0.25rem;
}

.orta {
  text-align: center;
}

.cift {
  max-width: 28rem;
  margin: 0 auto;
}

.adlar {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

/* Yazı yönüne göre baştaki kişi "ben"dir; masa da aynı sırayla kurulur. */
.adlar > div:last-child {
  text-align: end;
}

.adlar .ayrik {
  justify-content: flex-end;
}

.adlar h2 {
  font-size: 1.75rem;
  font-weight: 670;
  font-stretch: 89%;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.adlar p {
  margin-top: 0.125rem;
  color: var(--ikincil);
  line-height: 1.35;
}

.masa {
  position: relative;
  aspect-ratio: 350 / 282;
  max-width: 28rem;
  margin: 0.25rem auto 0.875rem;
}

.masa.ipsiz {
  margin-bottom: -10%;
}

.masa svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  animation: ip-sarkar 520ms 120ms var(--egri) backwards;
  transform-origin: 50% 40%;
}

.ip,
.ip-golge {
  fill: none;
  stroke: var(--vurgu);
  stroke-width: 2.4;
}

.ip-golge {
  stroke: var(--murekkep);
  opacity: 0.2;
  transform: translate(3px, 7px);
}

:global(:root[data-gorunum="koyu"]) .ip-golge {
  stroke: var(--kamera);
  opacity: 0.55;
}

/* Tabaklar iki yandan gelip karşı karşıya durur. */
.tabak-yeri {
  position: absolute;
  top: 0;
  width: 49%;
}

.tabak-yeri.sol {
  inset-inline-start: -2%;
  animation: soldan 460ms var(--egri) backwards;
}

.tabak-yeri.sag {
  inset-inline-end: -2%;
  animation: sagdan 460ms var(--egri) backwards;
}

/* İpin kucağında genel ton. */
.ton {
  position: absolute;
  top: 63%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 38%;
  min-height: 3.25rem;
  font-size: 1.125rem;
  font-weight: 670;
  font-stretch: 91%;
  line-height: 1.15;
  letter-spacing: -0.014em;
  text-align: center;
  text-wrap: balance;
  transform: translate(-50%, -50%);
}

.ton span {
  max-width: 100%;
  overflow-wrap: anywhere;
  border-bottom: 1px dotted var(--sinir);
}

.ton.on span {
  border-bottom: 2px solid var(--vurgu);
}

.ton:not(:disabled):active {
  transform: translate(-50%, calc(-50% + 2px));
}

@media (max-width: 359px) {
  .ton {
    top: 58%;
    width: 34%;
    font-size: 0.9375rem;
  }
}

.boncuk {
  position: absolute;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -22px 0 0 -22px;
  color: var(--boncuk-yazi);
  animation: dizilir 300ms var(--egri) backwards;
}

.boncuk::before {
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  background: var(--boncuk-altin);
  box-shadow: var(--boncuk-golge);
  content: "";
  transition: transform 240ms var(--egri);
}

.boncuk.uyumlu::before {
  background: var(--boncuk-mavi);
}

.boncuk.gergin::before {
  background: var(--boncuk-kirmizi);
}

.boncuk.uyumlu,
.boncuk.gergin {
  color: var(--gok-yazi);
}

.boncuk .isaret {
  position: relative;
  font-size: 1.1875rem;
  line-height: 1;
  transition: transform 240ms var(--egri);
}

.boncuk.on {
  z-index: 1;
}

.boncuk.on::before {
  box-shadow: var(--boncuk-secili);
  transform: scale(1.22);
}

.boncuk.on .isaret {
  transform: scale(1.22);
}

.boncuk:not(:disabled):active {
  opacity: 1;
  transform: translateY(2px);
}

.uzun {
  margin-top: 1.25rem;
}

.ayrintilar {
  margin-top: 1.5rem;
  padding: 0.25rem 1.125rem;
}

.ayrintilar :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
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

.derin {
  display: grid;
  gap: 0.375rem;
  padding: 1.25rem 1.125rem 1.5rem;
}

.derin .metin {
  margin-top: 0.375rem;
  font-size: 1.0625rem;
  line-height: 1.55;
  white-space: pre-line;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

/* Kurulu sofra: tabaklar iki sırada, ikinci sıra yarım tabak aşağıda. */
.sofra {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem 1rem;
  margin: 0.75rem 0 0;
}

.sofra li:nth-child(even) {
  margin-top: 2.25rem;
}

.sofra li:nth-child(n + 3):nth-child(odd) {
  margin-top: -1.25rem;
}

.sofra.tek {
  grid-template-columns: minmax(0, 17rem);
  justify-content: center;
}

.kisi {
  display: block;
  width: 100%;
  text-align: center;
}

.kisi > :global(.tabagi) {
  transition: transform 260ms var(--egri);
}

.kisi:not(:disabled):active {
  opacity: 1;
  transform: none;
}

.kisi:active > :global(.tabagi) {
  transform: translateY(-5px) scale(1.04);
}

.kisi b {
  display: block;
  font-size: 1.375rem;
  font-weight: 670;
  font-stretch: 91%;
  line-height: 1.15;
  letter-spacing: -0.014em;
}

.kisi small {
  justify-content: center;
  margin-top: 0.125rem;
  color: var(--ikincil);
  line-height: 1.35;
}

.ekle {
  margin-top: 2rem;
}

@keyframes soldan {
  from {
    opacity: 0;
    transform: translateX(-44px) rotate(-14deg);
  }
}

@keyframes sagdan {
  from {
    opacity: 0;
    transform: translateX(44px) rotate(14deg);
  }
}

@keyframes ip-sarkar {
  from {
    opacity: 0;
    transform: scaleY(0.2);
  }
}

@keyframes dizilir {
  from {
    opacity: 0;
    transform: translateY(-18px) scale(0.5);
  }
}
</style>
