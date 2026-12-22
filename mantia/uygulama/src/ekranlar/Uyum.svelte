<script lang="ts">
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
        <Simge ad="uyum" boyut={36} kalinlik={1.4} />
        <h1 class="h3">{t("Start with your own chart")}</h1>
        <p>{t("Add your birth details first, then add the people in your life to compare charts.")}</p>
        <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
      </section>
    {:else if secili && o}
      {const a = $derived(ozet(ben)!)}
      {const b = $derived(ozet(o)!)}
      <section class="cift">
        <div class="kisi-sutun">
          <span class="ust-yazi">{kayit.profil?.ad || t("You")}</span>
          <span class="isaret buyuk">{ISARET_SEMBOL[a.gunes]}</span>
          <small>{isaretAdi(a.gunes)} · {t("Moon in {0}", isaretAdi(a.ay))}</small>
        </div>
        <Simge ad="kalp" boyut={22} />
        <div class="kisi-sutun">
          <span class="ust-yazi">{secili.ad}</span>
          <span class="isaret buyuk">{ISARET_SEMBOL[b.gunes]}</span>
          <small>{isaretAdi(b.gunes)} · {t("Moon in {0}", isaretAdi(b.ay))}</small>
        </div>
      </section>
      {#if secili.iliski}<p class="iliski"><span class="cip altin">{ILISKI[secili.iliski]}</span></p>{/if}

      <section class="yuzey ton">
        <h2 class="h3">{tonYazisi.baslik}</h2>
        <p>{tonYazisi.metin}</p>
      </section>

      <section class="bolum">
        <div class="bolum-baslik"><h2>{t("Signs")}</h2></div>
        <ul class="satirlar yuzey">
          <li>
            <span class="glif isaret" aria-hidden="true">☉</span>
            <span class="dolgu"><b>{t("Suns: {0} and {1}", isaretAdi(a.gunes), isaretAdi(b.gunes))}</b><small>{elementCumlesi(a.gunes, b.gunes)}</small></span>
          </li>
          <li>
            <span class="glif isaret" aria-hidden="true">☽</span>
            <span class="dolgu"><b>{t("Moons: {0} and {1}", isaretAdi(a.ay), isaretAdi(b.ay))}</b><small>{elementCumlesi(a.ay, b.ay)}</small></span>
          </li>
          <li>
            <span class="glif" aria-hidden="true">{ben.cin.sutun.hanzi[1]}</span>
            <span class="dolgu"><b>{t("Chinese zodiac: {0} and {1}", t(bas(ben.cin.sutun.hayvan)), t(bas(o.cin.sutun.hayvan)))}</b><small>{cinCumlesi}</small></span>
          </li>
          <li>
            <span class="glif kucuk-yazi" aria-hidden="true">{ben.sayilar.yasamYolu}·{o.sayilar.yasamYolu}</span>
            <span class="dolgu"><b>{t("Life Paths {0} and {1}", ben.sayilar.yasamYolu, o.sayilar.yasamYolu)}</b><small>{sayiTipi(ben.sayilar.yasamYolu)} · {sayiTipi(o.sayilar.yasamYolu)}</small></span>
          </li>
        </ul>
      </section>

      {#if capraz.length}
        <section class="bolum">
          <div class="bolum-baslik"><h2>{t("Where your charts meet")}</h2></div>
          <ul class="satirlar yuzey">
            {#each capraz.slice(0, 7) as x, i (i)}
              {const uyumlu = $derived(x.tur === "trine" || x.tur === "sextile")}
              <li>
                <span class={["glif", "isaret", { uyumlu, gergin: !uyumlu && x.tur !== "conjunction" }]} aria-hidden="true">{x.tur === "conjunction" ? "☌" : x.tur === "trine" ? "△" : x.tur === "sextile" ? "⚹" : x.tur === "square" ? "□" : "☍"}</span>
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
            <span class="cip altin">{t("Your reading")}</span>
            {#if yorum.baslik}<h2 class="h3">{yorum.baslik}</h2>{/if}
            <p>{yorum.metin}</p>
          </article>
        {:else if aboneMi()}
          <button class="dugme genis" onclick={derinYorum} disabled={yorumYukleniyor}>
            <Simge ad="yildiz" boyut={18} />{yorumYukleniyor ? t("Writing your reading…") : t("Write our compatibility reading")}
          </button>
          {#if yorumHatasi}<p class="kucuk-not">{yorumHatasi}</p>{/if}
        {:else}
          <button class="cagri yuzey" onclick={() => git("abonelik")}>
            <Simge ad="yildiz" boyut={22} />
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
        <ul class="kisiler">
          {#each liste as k (k.id)}
            {const kh = $derived(kisiHaritasi(k))}
            <li>
              <button class="kisi yuzey" onclick={() => kisiAc(k)}>
                <span class="glif isaret buyuk-glif" aria-hidden="true">{kh ? ISARET_SEMBOL[kh.harita.cisimler.sun.isaret] : "?"}</span>
                <span class="dolgu">
                  <b>{k.ad}</b>
                  <small>{k.iliski ? ILISKI[k.iliski] : ""}{kh ? `${k.iliski ? " · " : ""}${isaretAdi(kh.harita.cisimler.sun.isaret)} · ${t(bas(kh.cin.sutun.hayvan))}` : ""}</small>
                </span>
                <Simge ad="sag" boyut={18} />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <button class="dugme genis ekle" onclick={yeniKisi}><Simge ad="arti" boyut={18} />{t("Add someone")}</button>
      <p class="kucuk-not orta">{t("Their birth details stay on this phone. A compatibility reading sends only a summary of both charts.")}</p>
    {/if}
  </div>
</div>

<style>
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin-top: 2rem;
  padding: 2.625rem 1.25rem 1.75rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.625rem;
  background: var(--bos-isik), var(--beyaz);
  box-shadow: var(--kart-golge);
  text-align: center;
}

.bos :global(svg) {
  margin-bottom: 0.375rem;
  color: var(--vurgu-yazi);
}

.bos p,
.tanitim {
  max-width: 44ch;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.625rem;
}

.baslik {
  margin-top: 0.875rem;
}

.tanitim {
  margin-top: 0.75rem;
}

.cift {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  padding: 1.625rem 0.75rem;
  border: 1px solid var(--gok-ince);
  border-radius: 1.5rem;
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
  text-align: center;
}

.cift > :global(svg) {
  color: var(--gok-altin);
}

.kisi-sutun {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.kisi-sutun .ust-yazi {
  max-width: 100%;
  color: var(--gok-altin);
  overflow-wrap: anywhere;
}

.isaret.buyuk {
  display: grid;
  place-items: center;
  width: 4.375rem;
  height: 4.375rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 50%;
  background: var(--gok-yuzey);
  color: var(--gok-altin);
  font-size: 2.5rem;
  line-height: 1;
}

.kisi-sutun small {
  color: var(--gok-ikincil);
  font-size: 0.9375rem;
  line-height: 1.4;
  text-wrap: balance;
}

.iliski {
  margin-top: 0.875rem;
  text-align: center;
}

.ton {
  margin-top: 1.25rem;
  padding: 1.1875rem;
}

.ton p {
  margin-top: 0.625rem;
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.55;
}

.glif.kucuk-yazi {
  flex-basis: 2.75rem;
  border-radius: 0.875rem;
  font-size: 0.875rem;
  font-weight: 710;
}

.derin {
  display: grid;
  justify-items: start;
  gap: 0.875rem;
  padding: 1.25rem;
}

.derin p {
  font-size: 1.0625rem;
  line-height: 1.65;
  white-space: pre-line;
  text-wrap: pretty;
}

.kisiler {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.kisi {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  width: 100%;
  padding: 1.0625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.kisi b {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 520;
  letter-spacing: -0.015em;
}

.buyuk-glif {
  flex-basis: 3rem;
  height: 3rem;
  font-size: 1.5rem;
}

.ekle {
  margin-top: 1.25rem;
}

.orta {
  text-align: center;
}
</style>
