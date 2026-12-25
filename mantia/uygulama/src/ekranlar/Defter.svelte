<script lang="ts">
  // Defter: okumaların ve kişinin notlarının listesi, aya göre gruplu. Hepsi yalnız telefonda durur.
  // Kayda dokununca ayrıntı (Kayit) açılır; üstten hızlı not eklenir.
  import { t } from "../dil/dil";
  import { tarih } from "../dil/tarih";
  import { defter, geriBakilacaklar, geriBakKaldir, git, hazirlikAc, kaydirmaYeri, notEkle, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl, type DefterKaydi } from "../cekirdek/depo";
  import { onMount } from "svelte";
  import { sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { turBul } from "../okuma/turler";
  import { kartAdi } from "../okuma/tarot";
  import { altigram, type Cizgi } from "../okuma/iching";
  import type { SimgeAdi } from "../tasarim/simgeler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { sigdir } from "../tasarim/sigdir";

  type Suzgec = "hepsi" | "okuma" | "not";
  let suzgec = $state<Suzgec>("hepsi");
  let yaziyor = $state(false);
  let not = $state("");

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
  const liste = $derived(tum.filter((k) => suzgec === "hepsi" || (suzgec === "not" ? k.tur === "not" : k.tur !== "not")));
  const gruplar = $derived.by(() => {
    const g: { ay: string; kayitlar: DefterKaydi[] }[] = [];
    for (const k of liste) {
      const ay = tarih(new Date(k.zaman), { month: "long", year: "numeric" });
      if (g.at(-1)?.ay !== ay) g.push({ ay, kayitlar: [] });
      g.at(-1)!.kayitlar.push(k);
    }
    return g;
  });

  const baslik = (k: DefterKaydi) => (k.tur === "not" ? t("Note") : k.tur === "gunluk" ? t("Daily reading") : turBul(k.tur).ad());
  const simge = (k: DefterKaydi): SimgeAdi => (k.tur === "not" ? "kalem" : k.tur === "gunluk" ? "bugun" : turBul(k.tur).simge);
  function ayrinti(k: DefterKaydi): string {
    if (k.kartlar?.length) return k.kartlar.map((c) => kartAdi(c.kart) + (c.ters ? ` (${t("reversed")})` : "")).join(" · ");
    if (k.cizgiler?.length === 6) return t(altigram(k.cizgiler as Cizgi[]).ad);
    if (k.semboller?.length) return k.semboller.map((s) => s.ad).join(" · ");
    return "";
  }

  function ac(k: DefterKaydi) {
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

<div class="ekran sekmeli" {@attach kaydirmaYeri("defter")}>
  <div class="icerik">
    <header class="bas">
      <div>
        <p class="ust-yazi">{!tum.length ? t("Private to this phone") : okumaSayisi === 1 ? t("1 reading") : t("{0} readings", okumaSayisi)}</p>
        <h1 class="h1" {@attach sigdir()}>{t("Journal")}</h1>
      </div>
      {#if !yaziyor}
        <button class="dugme ince" onclick={() => (yaziyor = true)}><Simge ad="arti" boyut={18} />{t("Note")}</button>
      {/if}
    </header>

    {#if yaziyor}
      <section class="yazi yuzey">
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
        <ul class="satirlar yuzey">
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
      <div class="segment suzgec" role="radiogroup" aria-label={t("Show")} {@attach sigdir("button")}>
        <button role="radio" aria-checked={suzgec === "hepsi"} class={{ sec: suzgec === "hepsi" }} onclick={() => (suzgec = "hepsi")}>{t("All")}</button>
        <button role="radio" aria-checked={suzgec === "okuma"} class={{ sec: suzgec === "okuma" }} onclick={() => (suzgec = "okuma")}>{t("Readings")}</button>
        <button role="radio" aria-checked={suzgec === "not"} class={{ sec: suzgec === "not" }} onclick={() => (suzgec = "not")}>{t("Notes")}</button>
      </div>

      {#each gruplar as g (g.ay)}
        <section class="bolum ay-grubu">
          <h2 class="ay-adi">{g.ay}</h2>
          <ul class="kayitlar">
            {#each g.kayitlar as k (k.id)}
              {const foto = $derived(k.foto ? kareAl(k.id) : null)}
              {const ek = $derived(ayrinti(k))}
              <li>
                <button class="kayit yuzey" onclick={() => ac(k)}>
                  {#if foto}
                    <img src={foto} alt="" class="kucuk-foto" loading="lazy" />
                  {:else}
                    <span class="glif buyuk" aria-hidden="true"><Simge ad={simge(k)} boyut={20} /></span>
                  {/if}
                  <span class="dolgu">
                    <span class="ust">
                      <b>{baslik(k)}</b>
                      <small class="zaman">{sonZaman(k.zaman)}</small>
                    </span>
                    {#if k.niyet}<span class="niyet">“{k.niyet}”</span>{/if}
                    {#if k.ozet}<span class="ozet">{k.ozet}</span>{/if}
                    {#if ek}<span class="ek">{ek}</span>{/if}
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {:else}
        <p class="kucuk-not">{suzgec === "not" ? t("No notes yet.") : t("No readings yet.")}</p>
      {/each}
    {:else if !yaziyor}
      <section class="bos">
        <Simge ad="defter" boyut={36} kalinlik={1.4} />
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
  border-color: var(--vurgu-sinir);
  border-radius: 99px;
  background: var(--vurgu-zemin);
}

.yazi {
  margin-top: 1.25rem;
  padding: 0.25rem 1rem 0.875rem;
}

.yazi-alt {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 0.75rem;
}

.yazi-alt .dugme:not(:disabled) {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
}

.bakma {
  margin-top: 1.5rem;
}

.bakma ul {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

.bakma li {
  align-items: center;
  padding: 0.75rem 1rem;
}

.bakma .dolgu {
  text-align: start;
}

.suzgec {
  display: grid;
  width: 100%;
  margin-top: 1.375rem;
}

.ay-grubu {
  margin-top: 1.875rem;
}

.ay-adi {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-bottom: 0.875rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 710;
  letter-spacing: 0.105em;
  line-height: 1.4;
  text-transform: uppercase;
}

.ay-adi::after {
  flex: 1;
  height: 1px;
  background: var(--cizgi);
  content: "";
}

.kayitlar {
  display: grid;
  gap: 0.75rem;
}

.kayit {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  width: 100%;
  padding: 1.0625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.kucuk-foto,
.glif.buyuk {
  flex: 0 0 3.125rem;
  width: 3.125rem;
  height: 3.5rem;
  border-radius: 1.625rem 1.625rem 0.875rem 0.875rem;
}

.kucuk-foto {
  border: 1px solid var(--cizgi);
  object-fit: cover;
}

.ust {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.625rem;
}

.ust b {
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 530;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.ust .zaman {
  margin: 0;
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 490;
  font-variant-numeric: tabular-nums;
}

.niyet,
.ozet,
.ek {
  display: -webkit-box;
  margin-top: 0.4375rem;
  overflow: hidden;
  -webkit-box-orient: vertical;
  font-size: 1rem;
  line-height: 1.45;
}

.niyet {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-style: italic;
  font-weight: 430;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.ozet {
  color: var(--murekkep);
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.ek {
  color: var(--ikincil);
  font-size: 0.9375rem;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin-top: 2rem;
  padding: 2.625rem 1.25rem 1.375rem;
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

.bos p {
  max-width: 34ch;
  color: var(--ikincil);
  line-height: 1.55;
  text-wrap: pretty;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.625rem;
}
</style>
