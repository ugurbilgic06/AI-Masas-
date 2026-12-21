<script lang="ts">
  // Defter: okumaların ve kişinin notlarının listesi, aya göre gruplu. Hepsi yalnız telefonda durur.
  // Kayda dokununca ayrıntı (Kayit) açılır; üstten hızlı not eklenir.
  import { t, yerel } from "../dil/dil";
  import { defter, git, hazirlikAc, kaydirmaYeri, notEkle, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl, type DefterKaydi } from "../cekirdek/depo";
  import { sonZaman } from "../cekirdek/yardimci";
  import { turBul } from "../okuma/turler";
  import { kartAdi } from "../okuma/tarot";
  import { altigram, type Cizgi } from "../okuma/iching";
  import type { SimgeAdi } from "../tasarim/simgeler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  type Suzgec = "hepsi" | "okuma" | "not";
  let suzgec = $state<Suzgec>("hepsi");
  let yaziyor = $state(false);
  let not = $state("");

  const tum = $derived(defter());
  const okumaSayisi = $derived(tum.filter((k) => k.tur !== "not").length);
  const liste = $derived(tum.filter((k) => suzgec === "hepsi" || (suzgec === "not" ? k.tur === "not" : k.tur !== "not")));
  const gruplar = $derived.by(() => {
    const g: { ay: string; kayitlar: DefterKaydi[] }[] = [];
    for (const k of liste) {
      const ay = new Date(k.zaman).toLocaleDateString(yerel(), { month: "long", year: "numeric" });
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
        <h1 class="h1">{t("Journal")}</h1>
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

    {#if tum.length}
      <div class="segment suzgec" role="radiogroup" aria-label={t("Show")}>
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
    gap: 12px;
    padding-top: 22px;
  }
  .bas .h1 {
    margin-top: 6px;
  }
  .bas .dugme {
    display: inline-flex;
    gap: 6px;
  }
  .yazi {
    margin-top: 18px;
    padding: 4px 15px 14px;
  }
  .yazi-alt {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;
    margin-top: 10px;
  }
  .suzgec {
    display: grid;
    width: 100%;
    margin-top: 18px;
  }
  .ay-grubu {
    margin-top: 24px;
  }
  .ay-adi {
    margin-bottom: 10px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .kayitlar {
    display: grid;
    gap: 8px;
  }
  .kayit {
    display: flex;
    align-items: flex-start;
    gap: 13px;
    width: 100%;
    padding: 13px 14px;
    color: var(--murekkep);
    text-align: start;
  }
  .kucuk-foto {
    flex: 0 0 54px;
    width: 54px;
    height: 54px;
    border-radius: 12px;
    object-fit: cover;
  }
  .glif.buyuk {
    flex-basis: 54px;
    height: 54px;
    border-radius: 14px;
  }
  .ust {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  .ust b {
    font-size: 16px;
  }
  .zaman {
    flex: none;
    margin: 0 !important;
    font-size: 13px !important;
  }
  .niyet,
  .ozet,
  .ek {
    display: -webkit-box;
    margin-top: 4px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    font-size: 14.5px;
    line-height: 1.45;
  }
  .niyet {
    color: var(--vurgu-yazi);
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .ozet {
    color: var(--murekkep);
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .ek {
    color: var(--ikincil);
    font-size: 13.5px;
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .bos {
    display: grid;
    justify-items: center;
    gap: 10px;
    margin-top: 48px;
    text-align: center;
  }
  .bos :global(svg) {
    color: var(--vurgu-yazi);
  }
  .bos p {
    max-width: 34ch;
    color: var(--ikincil);
    line-height: 1.55;
  }
  .bos .dugme {
    margin-top: 8px;
  }
</style>
