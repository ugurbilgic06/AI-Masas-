<script lang="ts">
  // Harita: kişinin doğum haritası dört sekmede, her biri kendi nesnesiyle. Batı (pirinç çark), Vedik (kare harita),
  // Çin (mühür taşları), Numeroloji (sayı taşları ve dünya takvimleri). Hepsi telefonda hesaplanır; ilk bakışta çizim ve
  // seçilenin kısa sözü durur, ayrıntı dokununca açılır. Rehberle konuşma "harita" okuması olarak açılır.
  import { t } from "../dil/dil";
  import { saatDakika, tarih } from "../dil/tarih";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { benimHaritam, git, hazirlikAc, isaretAdi, kaydirmaYeri, kayit, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { ayDurumu } from "../gok/gunluk";
  import { buyukUclu, yerelDogum } from "../gok/kisi";
  import { sayiAnlami } from "../icerik/harita-anlamlari";
  import { rehberBul } from "../okuma/rehberler";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import Portre from "../tasarim/bilesenler/Portre.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";
  import { sigdir } from "../tasarim/sigdir";
  import { haritaPaylasimi } from "../paylasim/icerik";
  import Bati from "./harita/Bati.svelte";
  import Cin from "./harita/Cin.svelte";
  import Sayilar from "./harita/Sayilar.svelte";
  import Vedik from "./harita/Vedik.svelte";

  type Bolum = "bati" | "vedik" | "cin" | "diger";
  const BOLUMLER: { id: Bolum; ad: string }[] = [
    { id: "bati", ad: t("Western") },
    { id: "vedik", ad: t("Vedic") },
    { id: "cin", ad: t("Chinese") },
    { id: "diger", ad: t("Numerology") },
  ];
  let bolum = $state<Bolum>("bati");
  let dosya = $state<HTMLElement>();

  const k = $derived(benimHaritam());
  const dogum = $derived(kayit.profil?.dogum);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Doğduğu gecenin Ay'ı: yıldız haritasının kapağında. */
  const dogumAyi = $derived(k ? ayDurumu(k.an) : null);

  const dogumYazisi = $derived.by(() => {
    if (!dogum) return "";
    const y = yerelDogum(dogum);
    if (!y) return "";
    const [yil, ay, gun] = dogum.tarih.split("-").map(Number);
    const gunYazisi = tarih(new Date(yil, ay - 1, gun), { day: "numeric", month: "long", year: "numeric" });
    const saat = dogum.saat ? saatDakika(new Date(2000, 0, 1, +dogum.saat.slice(0, 2), +dogum.saat.slice(3, 5))) : t("time unknown");
    return [gunYazisi, saat, dogum.yer.ad].join(", ");
  });

  /** Aşağıdayken sekme değişince yeni bölüm baştan görünür. */
  function sekmeAc(b: Bolum) {
    bolum = b;
    const ekran = dosya?.closest(".ekran");
    if (!dosya || !ekran) return;
    const fark = dosya.getBoundingClientRect().top - ekran.getBoundingClientRect().top - 76;
    if (fark < 0) ekran.scrollTop += fark;
  }

  /** Sekmeler arasında ok tuşları. */
  function tus(e: KeyboardEvent) {
    const yon = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!yon) return;
    e.preventDefault();
    const i = BOLUMLER.findIndex((b) => b.id === bolum);
    const y = BOLUMLER[(i + yon * (document.documentElement.dir === "rtl" ? -1 : 1) + BOLUMLER.length) % BOLUMLER.length];
    sekmeAc(y.id);
    document.getElementById(`hr-${y.id}`)?.focus();
  }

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
</script>

<div class="ekran sekmeli" {@attach kaydirmaYeri("harita")}>
  <div class="icerik">
    <header class="bas">
      <h1 class="h1" {@attach sigdir()}>{kayit.profil?.ad ? t("{0}'s chart", kayit.profil.ad) : t("Your chart")}</h1>
      {#if dogumYazisi}
        <button class="dogum" aria-label={`${dogumYazisi}. ${t("Edit birth details")}`} onclick={() => git("kurulum")}>{dogumYazisi}</button>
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
      <div class="segment sekmeler" role="tablist" tabindex="-1" aria-label={t("Chart systems")} onkeydown={tus} {@attach sigdir("button")}>
        {#each BOLUMLER as b (b.id)}
          <button role="tab" id="hr-{b.id}" aria-controls="hr-dosya" aria-selected={bolum === b.id} tabindex={bolum === b.id ? 0 : -1} class={{ sec: bolum === b.id }} onclick={() => sekmeAc(b.id)}>{b.ad}</button>
        {/each}
      </div>

      <div class={["dosya", bolum]} id="hr-dosya" role="tabpanel" aria-labelledby="hr-{bolum}" bind:this={dosya}>
        {#if bolum === "bati"}
          <Bati {k} />
        {:else if bolum === "vedik"}
          <Vedik {k} />
        {:else if bolum === "cin"}
          <Cin {k} />
        {:else}
          <Sayilar {k} />
        {/if}
      </div>

      <section class="konus">
        <RehberYuzu {rehber} boyut={64} />
        <button class="dugme" onclick={() => hazirlikAc("harita")}>{t("Talk it through with {0}", rehber.ad)}</button>
      </section>

      {#if bolum === "bati" && !ucretliKapali()}<Portre />{/if}

      <section class="kapilar">
        <button class="gece" onclick={() => git("gokyuzu")}>
          <Yildizlar adet={70} />
          {#if dogumAyi}<span class="dogum-ayi"><AyEvresi aci={dogumAyi.aci} aydinlik={dogumAyi.aydinlik} boyut={64} /></span>{/if}
          <b>{t("The sky the night you were born")}</b>
        </button>
        {#if OZELLIKLER.onundekiYil}
          <button class="yil" onclick={() => git("yil")}>
            <b>{t("Your year ahead")}</b>
            <span class="aylar" aria-hidden="true">{#each { length: 12 } as _, i (i)}<i></i>{/each}</span>
          </button>
        {/if}
      </section>

      {#key dogumYazisi}<PaylasimSatiri hazirla={kartHazirla} baslik={t("Share your chart")} />{/key}
      <p class="eglence-notu">{t("Mantia is for reflection and entertainment. Astrology describes possibilities, not certainties.")}</p>
    {/if}
  </div>
</div>

<style>
.sekmeli .bas {
  padding-top: 1.125rem;
}

.sekmeli .bas .h1 {
  margin-top: 0;
}

.dogum {
  min-height: 44px;
  color: var(--ikincil);
  line-height: 1.35;
  text-align: start;
  text-decoration: underline;
  text-decoration-color: var(--sinir);
  text-decoration-style: dotted;
  text-underline-offset: 0.25em;
}

.bos {
  text-align: center;
}

.bos-cizim {
  width: min(20rem, 88%);
  margin: 0.5rem auto 1rem;
}

.bos p {
  max-width: 36ch;
  margin: 0.75rem auto 0;
  color: var(--ikincil);
  line-height: 1.5;
  text-wrap: balance;
}

.bos .dugme {
  margin-top: 1.5rem;
}

/* Sekmeler kaydırırken üstte kalır: yatağın zemini örtünün rengidir, altından yazı geçmez. */
.sekmeler {
  position: sticky;
  z-index: 3;
  top: calc(var(--ust) + 0.5rem);
  display: grid;
  width: 100%;
  margin-top: 0.375rem;
  background-color: var(--kagit);
}

@media (max-width: 370px) {
  .sekmeler button {
    padding-inline: 0.125rem;
    letter-spacing: -0.02em;
  }
}

.dosya {
  padding-top: 1.25rem;
}

.konus {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-top: 1.375rem;
}

.konus .dugme {
  flex: 1;
  width: auto;
  min-width: 0;
}

/* İki kapı yan yana: doğduğu gecenin karanlık göğü ve önündeki yılın kâğıt yaprağı. */
.kapilar {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.kapilar > :only-child {
  grid-column: 1 / -1;
}

.gece {
  position: relative;
  display: grid;
  align-content: end;
  width: 100%;
  min-height: 10.5rem;
  padding: 1rem;
  overflow: hidden;
  border-radius: var(--yaricap);
  background: var(--gece);
  box-shadow: var(--kart-golge);
  color: var(--gok-yazi);
}

.gece:not(:disabled):active,
.yil:not(:disabled):active {
  box-shadow: var(--basili-golge);
  opacity: 1;
  transform: translateY(3px);
}

.dogum-ayi {
  position: absolute;
  top: 1rem;
  inset-inline-end: 1rem;
}

.gece b {
  position: relative;
  max-width: 12em;
  font-size: 1.1875rem;
  font-weight: 660;
  font-stretch: 91%;
  line-height: 1.15;
  letter-spacing: -0.016em;
  text-wrap: balance;
}

.yil {
  display: grid;
  align-content: space-between;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.yil b {
  font-size: 1.1875rem;
  font-weight: 680;
  font-stretch: 91%;
  line-height: 1.15;
  letter-spacing: -0.014em;
  text-wrap: balance;
}

.aylar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.3125rem;
}

.aylar i {
  aspect-ratio: 1.25;
  border-radius: 3px;
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
}

.aylar i:first-child {
  background: var(--marka-isik);
}
</style>
