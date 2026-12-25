<script module lang="ts">
  /** Kayda bakıp dönünce arama ve süzgeç kaldığı gibi durur; deftere başka yerden gelince boştur. */
  let kayitAcildi = false;
  let sakli: { suzgec: "hepsi" | "okuma" | "not"; arama: string; secili: string } = { suzgec: "hepsi", arama: "", secili: "" };
  /** Listeye bir seferde eklenen kayıt; 300 kayıtlık defter açılırken ve aranırken takılmasın. */
  const PARCA = 40;
  /** Çizilen kayıt sayısı: deftere dönünce liste kaydırıldığı yere kadar yine çizilir. */
  let cizilen = PARCA;
  /** Yazılmakta olan not: başka sekmeye geçip dönünce kaldığı gibi durur. */
  let taslak: string | null = null;
</script>

<script lang="ts">
  // Defter: okumaların ve kişinin notlarının listesi, aya göre gruplu. Hepsi yalnız telefonda durur.
  // Her okuma masadaki bir fiştir, türü yanındaki nesneden tanınır; kişinin notu nesnesiz kâğıttır.
  // Kayda dokununca ayrıntı (Kayit) açılır; üstten hızlı not eklenir. Defter büyüyünce arama ve örüntüler görünür.
  import { t } from "../dil/dil";
  import { tarih } from "../dil/tarih";
  import { benimHaritam, defter, geriBakilacaklar, geriBakKaldir, git, hazirlikAc, kaydirmaYeri, notEkle, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl, type DefterKaydi } from "../cekirdek/depo";
  import { onMount } from "svelte";
  import { sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { ARAMA_ESIK, aramaMetni, aramaUyar, oruntuler, type Oruntu } from "../cekirdek/defterArama";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { turBul } from "../okuma/turler";
  import { kartAdi, takimAdi } from "../okuma/tarot";
  import { altigram, type Cizgi } from "../okuma/iching";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { sigdir } from "../tasarim/sigdir";

  type Suzgec = "hepsi" | "okuma" | "not";
  const onceki = kayitAcildi ? sakli : { suzgec: "hepsi" as Suzgec, arama: "", secili: "" };
  kayitAcildi = false;
  let suzgec = $state<Suzgec>(onceki.suzgec);
  let yaziyor = $state(taslak !== null);
  let not = $state(taslak ?? "");
  $effect(() => void (taslak = yaziyor && not.trim() ? not : null));

  const tum = $derived(defter());
  // Geri bakma zamanı gelen okumalar; defter açıkken günü gelen, uygulamaya dönünce görünür.
  let simdi = $state(Date.now());
  /** En çok üçü görünür; biri kalkınca sıradaki gelir. */
  const bakilacak = $derived(geriBakilacaklar(simdi));
  onMount(() => {
    const don = () => void (simdi = Date.now());
    document.addEventListener("visibilitychange", don);
    return () => document.removeEventListener("visibilitychange", don);
  });

  const okumaSayisi = $derived(tum.filter((k) => k.tur !== "not").length);

  let arama = $state(onceki.arama);
  /** Seçili örüntünün anahtarı: liste onun kayıtlarına süzülür. */
  let secili = $state(onceki.secili);
  const aranir = $derived(OZELLIKLER.defterArama && (tum.length >= ARAMA_ESIK || !!arama));
  // Metinler ilk aramada bir kez hazırlanır, defter değişmedikçe yeniden kurulmaz.
  const metinler = $derived(new Map(tum.map((k) => [k.id, aramaMetni(k, [baslik(k), ayrinti(k)])])));
  const oruntu = $derived(OZELLIKLER.defterArama ? oruntuler(tum) : null);
  const desen = $derived(oruntu && secili ? ([...oruntu.kartlar, oruntu.takim, oruntu.ters, ...oruntu.semboller].find((o) => o?.anahtar === secili) ?? null) : null);
  const suzulu = $derived((aranir && !!arama.trim()) || !!desen);

  const liste = $derived(
    tum.filter(
      (k) =>
        (suzgec === "hepsi" || (suzgec === "not" ? k.tur === "not" : k.tur !== "not")) &&
        (!desen || desen.ids.has(k.id)) &&
        (!aranir || !arama.trim() || aramaUyar(metinler.get(k.id)!, arama)),
    ),
  );

  // Arama ya da süzgeç değişince liste yeniden baştan çizilir, sonuna yaklaştıkça uzar.
  let adet = $derived((void [arama, secili, suzgec], PARCA));
  adet = cizilen;
  $effect(() => void (cizilen = adet));
  const uzat = (simdiki: number) => (el: HTMLElement) => {
    const g = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && (adet = simdiki + PARCA), { root: el.closest(".ekran"), rootMargin: "1200px" });
    g.observe(el);
    return () => g.disconnect();
  };

  function desenSec(o: Oruntu) {
    secili = secili === o.anahtar ? "" : o.anahtar;
    // Örüntüler okumalardan gelir: Notlar seçiliyken liste boş kalmasın.
    if (secili && suzgec === "not") suzgec = "hepsi";
  }
  const gruplar = $derived.by(() => {
    const g: { ay: string; kayitlar: DefterKaydi[] }[] = [];
    for (const k of liste.slice(0, adet)) {
      const ay = tarih(new Date(k.zaman), { month: "long", year: "numeric" });
      if (g.at(-1)?.ay !== ay) g.push({ ay, kayitlar: [] });
      g.at(-1)!.kayitlar.push(k);
    }
    return g;
  });

  const baslik = (k: DefterKaydi) => (k.tur === "not" ? t("Note") : k.tur === "gunluk" ? t("Daily reading") : turBul(k.tur).ad());
  // Numeroloji kâğıdında ana ekrandaki gibi kişinin yaşam yolu sayısı yazar.
  const sayi = benimHaritam()?.sayilar.yasamYolu;
  function ayrinti(k: DefterKaydi): string {
    if (k.kartlar?.length) return k.kartlar.map((c) => kartAdi(c.kart) + (c.ters ? ` (${t("reversed")})` : "")).join(" · ");
    if (k.cizgiler?.length === 6) return t(altigram(k.cizgiler as Cizgi[]).ad);
    if (k.semboller?.length) return k.semboller.map((s) => s.ad).join(" · ");
    return "";
  }

  function ac(k: DefterKaydi) {
    kayitAcildi = true;
    sakli = { suzgec, arama, secili };
    ui.kayitId = k.id;
    git("kayit");
  }

  function kaydetNot() {
    if (!not.trim()) return;
    notEkle(not);
    not = "";
    yaziyor = false;
  }
</script>

{#snippet cip(o: Oruntu, ad: string)}
  <button class={["cip", { sec: secili === o.anahtar }]} aria-pressed={secili === o.anahtar} onclick={() => desenSec(o)}><span>{ad}</span><b>{o.ids.size}</b></button>
{/snippet}

<div class="ekran sekmeli" {@attach kaydirmaYeri("defter")}>
  <div class="icerik">
    <header class="bas">
      <div>
        <p class="ust-yazi">{!okumaSayisi ? t("Private to this phone") : okumaSayisi === 1 ? t("1 reading") : t("{0} readings", okumaSayisi)}</p>
        <h1 class="h1" {@attach sigdir()}>{t("Journal")}</h1>
      </div>
      {#if !yaziyor}
        <button class="dugme ince" onclick={() => (yaziyor = true)}><Simge ad="arti" boyut={18} />{t("Note")}</button>
      {/if}
    </header>

    {#if yaziyor}
      <section class="yazi">
        <label class="alan-etiket" for="df-not">{t("What's on your mind?")}</label>
        <!-- svelte-ignore a11y_autofocus -->
        <textarea id="df-not" class="alan" rows="4" maxlength="2000" bind:value={not} autofocus placeholder={t("A dream, a feeling, a sign you noticed…")}></textarea>
        <div class="yazi-alt">
          <button class="bag" onclick={() => ((yaziyor = false), (not = ""))}>{t("Cancel")}</button>
          <button class="dugme ince" disabled={!not.trim()} onclick={kaydetNot}>{t("Save")}</button>
        </div>
      </section>
    {/if}

    {#if bakilacak.length}
      <section class="bolum bakma">
        <div class="bolum-baslik"><h2>{t("Time to look back")}</h2></div>
        <ul>
          {#each bakilacak.slice(0, 3) as k (k.id)}
            <li>
              <button class="dolgu" onclick={() => ac(k)}>
                <b>{baslik(k)} · {tarihYaz(k.zaman)}</b>
                <small>{t("What has happened since this reading, and what do you think of it now?")}</small>
              </button>
              <button class="ikon-dugme" onclick={() => geriBakKaldir(k.id)} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if tum.length}
      {#if aranir}
        <div class="arama">
          <Simge ad="ara" boyut={19} />
          <input class="alan" type="search" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder={t("Search your journal")} aria-label={t("Search your journal")} bind:value={arama} onkeydown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          {#if arama}<button class="ikon-dugme" aria-label={t("Clear search")} onclick={() => (arama = "")}><Simge ad="kapat" boyut={16} /></button>{/if}
        </div>
      {/if}

      <div class="segment suzgec" role="radiogroup" aria-label={t("Show")} {@attach sigdir("button")}>
        <button role="radio" aria-checked={suzgec === "hepsi"} class={{ sec: suzgec === "hepsi" }} onclick={() => (suzgec = "hepsi")}>{t("All")}</button>
        <button role="radio" aria-checked={suzgec === "okuma"} class={{ sec: suzgec === "okuma" }} onclick={() => (suzgec = "okuma")}>{t("Readings")}</button>
        <button role="radio" aria-checked={suzgec === "not"} class={{ sec: suzgec === "not" }} onclick={() => (suzgec = "not")}>{t("Notes")}</button>
      </div>

      {#if oruntu && (desen || !arama.trim())}
        <section class="oruntu">
          <div class="oruntu-bas"><h2 class="h3">{t("Patterns")}</h2><small>{t("{0} readings", okumaSayisi)}</small></div>
          {#if oruntu.kartlar.length || oruntu.takim || oruntu.ters}
            <div class="ciplar" role="group" aria-label={t("Cards")}>
              <span class="cip-ad">{t("Cards")}</span>
              {#each oruntu.kartlar as o (o.anahtar)}{@render cip(o, kartAdi(o.kart))}{/each}
              {#if oruntu.takim}{@render cip(oruntu.takim, takimAdi(oruntu.takim.takim))}{/if}
              {#if oruntu.ters}{@render cip(oruntu.ters, t("Reversed"))}{/if}
            </div>
          {/if}
          {#if oruntu.semboller.length}
            <div class="ciplar" role="group" aria-label={t("Symbols")}>
              <span class="cip-ad">{t("Symbols")}</span>
              {#each oruntu.semboller as o (o.anahtar)}{@render cip(o, o.ad)}{/each}
            </div>
          {/if}
        </section>
      {/if}
      {#if suzulu && liste.length}<p class="kucuk-not" role="status">{liste.length === 1 ? t("1 entry") : t("{0} entries", liste.length)}</p>{/if}

      {#each gruplar as g (g.ay)}
        <section class="bolum ay-grubu">
          <h2 class="ay-adi">{g.ay}</h2>
          <ul class="kayitlar">
            {#each g.kayitlar as k (k.id)}
              {const foto = $derived(k.foto ? kareAl(k.id) : null)}
              {const ek = $derived(ayrinti(k))}
              <li>
                <button class={["kayit", { not: k.tur === "not" }]} onclick={() => ac(k)}>
                  {#if k.tur !== "not"}
                    <span class="cizim" aria-hidden="true">{#if k.tur === "gunluk"}<Simge ad="bugun" boyut={30} />{:else}<Nesne tur={k.tur} {sayi} />{/if}</span>
                  {/if}
                  <span class="fis">
                    <span class="ust">
                      <b>{baslik(k)}</b>
                      <small class="zaman">{sonZaman(k.zaman)}</small>
                    </span>
                    <span class="govde">
                      <span class="dolgu">
                        {#if k.niyet}<span class="niyet"><bdi>{k.niyet}</bdi></span>{/if}
                        {#if k.ozet}<span class="ozet">{k.ozet}</span>{/if}
                        {#if ek}<span class="ek">{ek}</span>{/if}
                      </span>
                      {#if foto}<img src={foto} alt="" class="kucuk-foto" loading="lazy" decoding="async" />{/if}
                    </span>
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {:else}
        <p class="kucuk-not" role="status">{suzulu ? t("Nothing found in your journal.") : suzgec === "not" ? t("No notes yet.") : t("No readings yet.")}</p>
      {/each}
      {#if liste.length > adet}<div {@attach uzat(adet)}></div>{/if}
    {:else if !yaziyor}
      <section class="bos">
        <span class="bos-cizim"><Nesne tur="kahve" /></span>
        <h2 class="h3">{t("Your journal is empty")}</h2>
        <p>{t("Every reading lands here with its photo, cards and summary, so you can look back and see what came true for you.")}</p>
        <button class="dugme" onclick={() => hazirlikAc("kahve")}>{t("Start a reading")}</button>
        <button class="bag" onclick={() => (yaziyor = true)}>{t("Or write a note")}</button>
      </section>
    {/if}
  </div>
</div>

<style>
.bas {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.875rem;
}

.bas > div {
  min-width: 0;
}

.bas .dugme {
  flex: none;
  gap: 0.375rem;
  border: 2px solid var(--murekkep);
  color: var(--murekkep);
}

.yazi {
  margin-top: 1.25rem;
  padding: 0.25rem 1.125rem 0.875rem;
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
}

.yazi-alt {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1.25rem;
  margin-top: 0.75rem;
}

.yazi-alt .bag {
  color: var(--murekkep);
}

.yazi-alt .dugme:not(:disabled) {
  border-color: var(--eylem);
  background: var(--eylem);
  color: var(--eylem-yazi);
}

/* Geri bakma zamanı: ekrandaki tek dikkat isteyen kâğıt. */
.bakma {
  margin-top: 1.5rem;
  padding: 0.875rem 0.25rem 0.375rem 1.125rem;
  border-inline-start: 5px solid var(--vurgu);
  background: var(--beyaz);
}

:global([dir="rtl"]) .bakma {
  padding: 0.875rem 1.125rem 0.375rem 0.25rem;
}

.bakma .bolum-baslik {
  margin-bottom: 0.125rem;
}

.bakma .bolum-baslik h2 {
  font-size: 1.25rem;
}

.bakma li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
}

.bakma li + li {
  border-top: 1px solid var(--cizgi);
}

.arama {
  position: relative;
  margin-top: 1.375rem;
}

.arama > :global(svg) {
  position: absolute;
  top: 50%;
  inset-inline-start: 0.9375rem;
  color: var(--ikincil);
  transform: translateY(-50%);
  pointer-events: none;
}

.arama .alan {
  padding-inline: 2.75rem 3rem;
  appearance: none;
}

.arama .alan::-webkit-search-cancel-button {
  display: none;
}

.arama .ikon-dugme {
  position: absolute;
  top: 50%;
  inset-inline-end: 0.3125rem;
  margin-top: -22px;
  color: var(--ikincil);
}

.suzgec {
  display: grid;
  width: 100%;
  margin-top: 1.375rem;
}

.arama + .suzgec {
  margin-top: 0.75rem;
}

.oruntu {
  display: grid;
  gap: 0.875rem;
  margin-top: 1.5rem;
}

.oruntu-bas {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
}

.oruntu-bas small {
  color: var(--ikincil);
  font-size: 0.9375rem;
}

.ciplar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.cip-ad {
  flex-basis: 100%;
  margin-bottom: -0.25rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
}

.cip b {
  font-variant-numeric: tabular-nums;
}

.ay-grubu {
  margin-top: 2rem;
}

.ay-adi {
  margin-bottom: 0.75rem;
  font-size: 1.375rem;
  font-weight: 660;
  font-stretch: 92%;
  line-height: 1.2;
  letter-spacing: -0.014em;
}

/* Görünmeyen fişler çizilmez: uzun defter kaydırılırken takılmasın. Pay, gölge kesilmesin diye. */
.kayitlar li {
  content-visibility: auto;
  contain-intrinsic-size: auto 8rem;
  margin-inline: -0.375rem;
  padding: 0.25rem 0.375rem 0.75rem;
}

.kayit {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  width: 100%;
  color: var(--murekkep);
  text-align: start;
}

.cizim {
  flex: 0 0 3.5rem;
  display: grid;
  place-items: center;
  width: 3.5rem;
  min-height: 3.5rem;
}

.cizim > :global(.nesne) {
  filter: none;
}

.fis {
  flex: 1 1 auto;
  min-width: 0;
  padding: 0.75rem 1rem 0.9375rem;
  background: var(--beyaz);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 15px), calc(100% - 15px) 100%, 0 100%);
}

:global([dir="rtl"]) .fis {
  clip-path: polygon(0 0, 100% 0, 100% 100%, 15px 100%, 0 calc(100% - 15px));
}

/* Kişinin kendi notu: kâğıt değil, örtünün üstüne düşülmüş yazı. */
.kayit.not .fis {
  padding: 0.25rem 0 0.375rem 0.875rem;
  border-inline-start: 3px solid var(--sinir);
  background: none;
  clip-path: none;
}

:global([dir="rtl"]) .kayit.not .fis {
  padding: 0.25rem 0.875rem 0.375rem 0;
}

.govde {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.kucuk-foto {
  flex: none;
  width: 3.25rem;
  height: 3.75rem;
  margin-top: 0.4375rem;
  object-fit: cover;
}

.ust {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 0.625rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.35;
}

.ust b {
  font-weight: 680;
}

.ust .zaman {
  margin: 0;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

.niyet,
.ozet,
.ek {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.niyet {
  margin-top: 0.1875rem;
  font-size: 1.1875rem;
  font-weight: 660;
  font-stretch: 93%;
  line-height: 1.22;
  letter-spacing: -0.012em;
}

.ozet {
  margin-top: 0.3125rem;
  font-size: 1rem;
  line-height: 1.42;
}

.not .ozet {
  font-size: 1.0625rem;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.ek {
  margin-top: 0.3125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.4;
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
  text-align: center;
}

.bos-cizim {
  width: min(13rem, 60%);
  margin-bottom: 0.5rem;
}

.bos p {
  max-width: 34ch;
  color: var(--ikincil);
  line-height: 1.5;
  text-wrap: pretty;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.625rem;
}

.bos .bag {
  color: var(--murekkep);
}
</style>
