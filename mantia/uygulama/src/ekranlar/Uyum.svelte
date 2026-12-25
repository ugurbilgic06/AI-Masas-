<script lang="ts">
  // Masada iki tabak yan yana: her birinin ortasında o kişinin Güneş burcu.
  // Uyum: kişinin eklediği insanlar (sevgili, arkadaş, aile) ve seçilen kişiyle uyum özeti. Hesaplar telefonda
  // (iki haritanın açıları, burç elementleri, Çin burcu ilişkisi, yaşam yolu); uzun yorum abonelerde sunucudan.
  import { kucuk, t } from "../dil/dil";
  import type { Kisi } from "../cekirdek/depo";
  import { aboneMi, benimHaritam, geri, git, isaretAdi, kayit, kisiHaritasi, kisiler, ui, uyumYorumu } from "../cekirdek/uygulama.svelte";
  import { ilkBuyuk } from "../cekirdek/yardimci";
  import { buyukUclu, type KisiHaritasi } from "../gok/kisi";
  import { ISARET_SEMBOL, ELEMENT, type Cisim, type Isaret } from "../gok/temel";
  import { caprazAcilar, cinIliskisi, elementIliskisi, uyumTonu, type CaprazAci } from "../gok/uyum";
  import { aciAdi, cisimAdi } from "../icerik/anlamlar";
  import { sayiTipi } from "../icerik/harita-anlamlari";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Tabak from "../tasarim/bilesenler/Tabak.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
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

  function kisiAc(k: Kisi) {
    ui.kisiId = k.id;
    document.querySelector<HTMLElement>(".ekran")?.scrollTo({ top: 0 });
  }
  function yeniKisi() {
    ui.kisiId = null;
    git("kisi");
  }
  function geriDon() {
    if (secili) ui.kisiId = null;
    else geri();
  }
</script>

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geriDon}><Simge ad="geri" /></button>
    <span class="ust-baslik" {@attach sigdir()}>{secili ? secili.ad : t("Compatibility")}</span>
    {#if secili}
      <button class="ikon-dugme" aria-label={t("Edit")} onclick={() => git("kisi")}><Simge ad="kalem" /></button>
    {:else}
      <!-- Listenin altındaki "Add someone" düğmesi tek ekleme yolu; üstte ikinci bir artı yok. -->
      <span class="ikon-dugme" aria-hidden="true"></span>
    {/if}
  </header>

  <div class="icerik">
    {#if !ben}
      <section class="bos">
        <div class="iki" aria-hidden="true"><Tabak boyut="58%">{""}</Tabak><Tabak boyut="58%" kirmizi>{""}</Tabak></div>
        <h1 class="h2">{t("Start with your own chart")}</h1>
        <p>{t("Add your birth details first, then add the people in your life to compare charts.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
      </section>
    {:else if secili && o}
      {const a = $derived(ozet(ben)!)}
      {const b = $derived(ozet(o)!)}
      <section class="cift">
        <div class="iki">
          <Tabak boyut="54%"><span class="isaret buyuk">{ISARET_SEMBOL[a.gunes]}</span></Tabak>
          <Tabak boyut="54%" kirmizi><span class="isaret buyuk">{ISARET_SEMBOL[b.gunes]}</span></Tabak>
        </div>
        <div class="kisi-sutun">
          <h2>{kayit.profil?.ad || t("You")}</h2>
          <p>{isaretAdi(a.gunes)}</p>
          <p>{t("Moon in {0}", isaretAdi(a.ay))}</p>
        </div>
        <div class="kisi-sutun">
          <h2>{secili.ad}</h2>
          {#if secili.iliski}<p>{ILISKI[secili.iliski]}</p>{/if}
          <p>{isaretAdi(b.gunes)}</p>
          <p>{t("Moon in {0}", isaretAdi(b.ay))}</p>
        </div>
      </section>

      <section class="yuzey ton">
        <h2 class="h2">{tonYazisi.baslik}</h2>
        <p>{tonYazisi.metin}</p>
      </section>

      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Signs")}</h2></div>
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
      </section>

      {#if capraz.length}
        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Where your charts meet")}</h2></div>
          <ul class="cizgili">
            {#each capraz.slice(0, 7) as x, i (i)}
              {const uyumlu = $derived(x.tur === "trine" || x.tur === "sextile")}
              <li>
                <span class={["im", "isaret", { uyumlu, gergin: !uyumlu && x.tur !== "conjunction" }]} aria-hidden="true">{x.tur === "conjunction" ? "☌" : x.tur === "trine" ? "△" : x.tur === "sextile" ? "⚹" : x.tur === "square" ? "□" : "☍"}</span>
                <span class="dolgu"><b>{aciSatiri(x)}</b><small>{ilkBuyuk(ciftTemasi(x.ben, x.o))}</small></span>
              </li>
            {/each}
          </ul>
          {#if o.saatBilinmiyor || ben.saatBilinmiyor}
            <p class="kucuk-not">{t("Without both birth times, rising signs and the Moon's exact place are left out.")}</p>
          {/if}
        </section>
      {/if}

      <section class="bolum">
        {#if yorum}
          <article class="yuzey derin">
            <p class="ust-yazi">{t("Your reading")}</p>
            {#if yorum.baslik}<h2 class="h2">{yorum.baslik}</h2>{/if}
            <p class="metin">{yorum.metin}</p>
          </article>
        {:else if aboneMi()}
          <button class="dugme genis" onclick={derinYorum} disabled={yorumYukleniyor}>
            {yorumYukleniyor ? t("Writing your reading…") : t("Write our compatibility reading")}
          </button>
          {#if yorumHatasi}<p class="kucuk-not">{yorumHatasi}</p>{/if}
        {:else}
          <button class="gecis" onclick={() => git("abonelik")}>
            <span class="dolgu"><b>{t("Your full compatibility reading")}</b><small>{t("A personal write-up of your two charts: love, friction and what makes you click. Included with Mantia Plus.")}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
      </section>
      {#key `${secili.id}:${yorum?.metin ?? ""}`}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your match")} />{/key}
      <p class="eglence-notu">{t("For reflection and fun. No chart decides a relationship; the two of you do.")}</p>
    {:else}
      <h1 class="h1 baslik" {@attach sigdir()}>{t("Compatibility")}</h1>
      <p class="tanitim">{t("Add your partner, a crush, friends or family to see how your charts meet.")}</p>
      {#if liste.length}
        <ul class="cizgili kisiler">
          {#each liste as k (k.id)}
            {const kh = $derived(kisiHaritasi(k))}
            <li>
              <button class="kisi" onclick={() => kisiAc(k)}>
                <Tabak boyut="4.5rem" kirmizi><span class="isaret kucuk">{kh ? ISARET_SEMBOL[kh.harita.cisimler.sun.isaret] : "?"}</span></Tabak>
                <span class="dolgu">
                  <b>{k.ad}</b>
                  <small class="ayrik">
                    {#if k.iliski}<span>{ILISKI[k.iliski]}</span>{/if}
                    {#if kh}<span>{isaretAdi(kh.harita.cisimler.sun.isaret)}</span><span>{t(bas(kh.cin.sutun.hayvan))}</span>{/if}
                  </small>
                </span>
                <Simge ad="sag" boyut={18} />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <button class="dugme genis ekle" onclick={yeniKisi}>{t("Add someone")}</button>
      <p class="kucuk-not">{t("Their birth details stay on this phone. A compatibility reading sends only a summary of both charts.")}</p>
    {/if}
  </div>
</div>

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.bos {
  margin-top: 1rem;
}

.bos .iki {
  width: min(20rem, 92%);
  margin-bottom: 1.5rem;
}

.bos p,
.tanitim {
  max-width: 44ch;
  margin-top: 0.625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.bos .dugme {
  margin-top: 1.375rem;
}

.baslik {
  margin-top: 0.25rem;
}

/* İki tabak birbirine değer. */
.iki {
  display: flex;
  justify-content: space-between;
}

.iki > :global(:last-child) {
  margin-inline-start: -8%;
}

.cift {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.875rem 1rem;
  max-width: 28rem;
  margin: 0.25rem auto 0;
}

.cift .iki {
  grid-column: 1 / -1;
  margin-inline: -0.5rem;
}

.isaret.buyuk {
  font-size: clamp(3.25rem, 17vw, 4.75rem);
  line-height: 1;
}

.isaret.kucuk {
  font-size: 1.625rem;
  line-height: 1;
}

.kisi-sutun {
  min-width: 0;
  color: var(--ikincil);
  line-height: 1.4;
  text-align: center;
}

.kisi-sutun h2 {
  color: var(--murekkep);
  font-size: 1.5rem;
  font-weight: 680;
  font-stretch: 90%;
  line-height: 1.15;
  letter-spacing: -0.018em;
}

.ton {
  margin-top: 1.5rem;
  padding: 1.25rem 1.125rem 1.375rem;
}

.ton p {
  margin-top: 0.5rem;
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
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
}

.kisiler {
  margin-top: 1.25rem;
}

.kisiler > li {
  padding: 0;
}

.kisi {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  width: 100%;
  padding-block: 0.625rem;
  text-align: start;
}

.kisi b {
  font-size: 1.375rem;
  font-weight: 660;
  font-stretch: 92%;
  line-height: 1.2;
}

.ekle {
  margin-top: 1.25rem;
}
</style>
