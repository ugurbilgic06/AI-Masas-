<script lang="ts">
  // Koleksiyon: bir bölge, aile, hedef ya da hızlı seçimin enstrümanları (ya da hepsi, A'dan Z'ye). Başlık, tek satır
  // açıklama, etkin süzgeçler çip olarak, sıralama ve süzgeç paneli (aile, bölge, hedef, müzik sistemi, katman, zorluk,
  // bütçe, sessiz, taşınır).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { aramaTusu } from "../cekirdek/yardimci";
  import { secenekAdi } from "../icerik/katalog";
  import { HIZLI, butceAdi, hizliAdi, koleksiyonBasligi, koleksiyonSuzgeci, suz, suzgecSayisi, zorlukAdi, type Hizli, type Koleksiyon, type Siralama, type Suzgec } from "../icerik/kesif";
  import type { Katman, Secenek } from "../icerik/tipler";
  import { BOLGE_ALAN, HEDEF_ALAN, HIZLI_ALAN } from "../tasarim/alanlar";
  import { ENSTRUMAN_CIZIM } from "../tasarim/resimler";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import EnstrumanKarti from "../tasarim/bilesenler/EnstrumanKarti.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AnaSayfaDugmesi from "../tasarim/bilesenler/AnaSayfaDugmesi.svelte";

  let { k }: { k: Koleksiyon } = $props();

  const kat = $derived(ui.katalog);
  const bas = $derived(koleksiyonBasligi(kat, k));
  // Koleksiyonun kendi ölçütü sabit; kullanıcının eklediği süzgeç ayrı tutulur.
  const sabit = $derived(koleksiyonSuzgeci(k));
  let ek = $state<Suzgec>({});
  let sira = $state<Siralama>("onerilen");
  let panel = $state(false);
  let siraPanel = $state(false);
  let arama = $state("");
  let aramaAcik = $state(false);

  // Başlık kartının renk alanı ve resmi: koleksiyondaki ilk çizimli enstrüman, yoksa ailenin resmi.
  const alan = $derived(
    k.tur === "bolge" ? (BOLGE_ALAN[k.id]?.alan ?? "telli") : k.tur === "aile" ? k.id : k.tur === "hedef" ? (HEDEF_ALAN[k.id]?.alan ?? "telli") : k.tur === "hizli" ? (HIZLI_ALAN[k.id] ?? "telli") : "tahta",
  );
  const temel = $derived(suz(kat, sabit));
  const cizimli = $derived(temel.find((e) => ENSTRUMAN_CIZIM[e.id]));
  const resimAile = $derived(k.tur === "aile" ? k.id : (temel[0]?.aile ?? "telli"));
  const ustBaslik = $derived(
    k.tur === "bolge" ? t("Dünyayı dolaş") : k.tur === "aile" ? t("Ailelerine göre") : k.tur === "hedef" ? t("Hedefine göre") : t("Keşfet"),
  );
  const SIRALAR = $derived<[Siralama, string][]>([
    ["onerilen", t("Önerilen")],
    ["kolay", t("Kolaydan zora")],
    ["ad", t("A–Z")],
  ]);

  const birlesik = $derived<Suzgec>({
    ...ek,
    arama,
    aile: [...(sabit.aile ?? []), ...(ek.aile ?? [])],
    bolge: [...(sabit.bolge ?? []), ...(ek.bolge ?? [])],
    hedef: [...(sabit.hedef ?? []), ...(ek.hedef ?? [])],
    hizli: [...new Set([...(sabit.hizli ?? []), ...(ek.hizli ?? [])])],
  });
  const liste = $derived(suz(kat, birlesik, sira));
  const ekSayi = $derived(suzgecSayisi(ek) + (ek.hizli?.length ?? 0));

  type Cip = { etiket: string; kaldir: () => void };
  const cipler = $derived.by<Cip[]>(() => {
    const c: Cip[] = [];
    const ad = (l: Secenek[], id: string) => secenekAdi(l.find((x) => x.id === id));
    const liste = <K extends keyof Suzgec>(alan: K, etiket: (v: never) => string) =>
      ((ek[alan] as unknown[] | undefined) ?? []).forEach((v) =>
        c.push({ etiket: etiket(v as never), kaldir: () => (ek = { ...ek, [alan]: (ek[alan] as unknown[]).filter((x) => x !== v) }) }),
      );
    liste("hizli", (v: Hizli) => hizliAdi(v));
    liste("aile", (v: string) => ad(kat.aileler, v));
    liste("bolge", (v: string) => ad(kat.bolgeler, v));
    liste("hedef", (v: string) => ad(kat.hedefler, v));
    liste("sistem", (v: string) => ad(kat.sistemler, v));
    liste("katman", (v: string) => ad(kat.katmanlar, v));
    liste("zorluk", (v: number) => zorlukAdi(v));
    liste("butce", (v: number) => butceAdi(v));
    if (ek.sessiz) c.push({ etiket: t("Sessiz çalışma"), kaldir: () => (ek = { ...ek, sessiz: false }) });
    if (ek.tasinir) c.push({ etiket: t("Taşınır"), kaldir: () => (ek = { ...ek, tasinir: false }) });
    return c;
  });

  function degistir<K extends "aile" | "bolge" | "hedef" | "sistem" | "katman" | "zorluk" | "butce" | "hizli">(alan: K, v: NonNullable<Suzgec[K]>[number]) {
    const l = ((ek[alan] as unknown[] | undefined) ?? []).slice();
    const i = l.indexOf(v);
    if (i >= 0) l.splice(i, 1);
    else l.push(v);
    ek = { ...ek, [alan]: l };
  }
  const secili = (alan: keyof Suzgec, v: unknown) => ((ek[alan] as unknown[] | undefined) ?? []).includes(v);

  // Panelde gösterilen gruplar: koleksiyonun kendi ölçütü olan grup gizlenir (Anadolu koleksiyonunda bölge seçilmez).
  const gruplar = $derived(
    [
      { alan: "katman" as const, baslik: t("Ders durumu"), secenekler: kat.katmanlar.map((s) => ({ id: s.id as Katman, ad: secenekAdi(s) })) },
      { alan: "aile" as const, baslik: t("Aile"), secenekler: kat.aileler.map((s) => ({ id: s.id, ad: secenekAdi(s) })) },
      { alan: "bolge" as const, baslik: t("Bölge"), secenekler: kat.bolgeler.map((s) => ({ id: s.id, ad: secenekAdi(s) })) },
      { alan: "hedef" as const, baslik: t("Hedef"), secenekler: kat.hedefler.map((s) => ({ id: s.id, ad: secenekAdi(s) })) },
      { alan: "sistem" as const, baslik: t("Müzik sistemi"), secenekler: kat.sistemler.map((s) => ({ id: s.id, ad: secenekAdi(s) })) },
      { alan: "zorluk" as const, baslik: t("Başlaması"), secenekler: [1, 2, 3].map((z) => ({ id: z, ad: zorlukAdi(z) })) },
      { alan: "butce" as const, baslik: t("Bütçe"), secenekler: [1, 2, 3].map((b) => ({ id: b, ad: butceAdi(b) })) },
    ].filter((g) => !(sabit[g.alan] as unknown[] | undefined)?.length),
  );
  const hizlilar = $derived(HIZLI.filter((h) => !sabit.hizli?.includes(h)));
</script>

<main class="ekran koleksiyon">
  <header class="ust-cubuk">
    <button type="button" class="ikon-dugme cerceveli" aria-label={t("Geri")} onclick={() => ui.geri()}><Simge ad="geri" /></button>
    <span class="orta-baslik">{ustBaslik}</span>
    {#if k.tur !== "tumu"}
      <button type="button" class="ikon-dugme cerceveli" aria-label={t("Enstrüman ara")} aria-expanded={aramaAcik} onclick={() => { aramaAcik = !aramaAcik; if (!aramaAcik) arama = ""; }}><Simge ad={aramaAcik ? "kapat" : "ara"} /></button>
    {/if}
    <AnaSayfaDugmesi />
  </header>

  <div class="sayfa">
    <section class="kahraman alan aile-{alan}">
      {#if cizimli}
        <svg class="kahraman-resim" viewBox="0 0 600 420" aria-hidden="true">{@html ENSTRUMAN_CIZIM[cizimli.id]}</svg>
      {:else}
        <span class="kahraman-resim aile-resmi" aria-hidden="true"><AileSimgesi aile={resimAile} boyut={104} kalinlik={1.3} /></span>
      {/if}
      <h1 class="kahraman-baslik">{bas.baslik}</h1>
      {#if bas.alt}<p class="kahraman-alt">{bas.alt}</p>{/if}
    </section>

    {#if k.tur === "tumu" || aramaAcik}
      <label class="arama">
        <Simge ad="ara" boyut={20} />
        <span class="gorunmez">{t("Enstrüman ara")}</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input type="search" bind:value={arama} placeholder={k.tur === "tumu" ? t("{0} enstrüman içinde ara", kat.enstrumanlar.length) : t("Bu listede ara")} autocomplete="off" enterkeyhint="search" onkeydown={aramaTusu} autofocus={aramaAcik} />
      </label>
    {/if}

    <div class="cipler etkin" role="group" aria-label={t("Süzgeçler")}>
      <button type="button" class={["cip", { sec: ekSayi > 0 }]} onclick={() => (panel = true)}>
        <Simge ad="suz" boyut={16} /> {t("Süz")}{#if ekSayi}<b class="sayi"> · {ekSayi}</b>{/if}
      </button>
      {#each cipler as c (c.etiket)}
        <button type="button" class="cip sec" onclick={c.kaldir} aria-label={t("{0} süzgecini kaldır", c.etiket)}>{c.etiket} <Simge ad="kapat" boyut={14} /></button>
      {/each}
      {#if cipler.length}<button type="button" class="cip" onclick={() => (ek = {})}>{t("Temizle")}</button>{/if}
    </div>

    <div class="liste-baslik">
      <h2 class="h2 sayi" aria-live="polite">{t("{0} enstrüman", liste.length)}</h2>
      <button type="button" class="sirala" onclick={() => (siraPanel = true)}><Simge ad="sirala" boyut={16} />{SIRALAR.find(([id]) => id === sira)?.[1]}</button>
    </div>


    {#if liste.length}
      <ul class="liste">
        {#each liste as e (e.id)}<li><EnstrumanKarti {e} /></li>{/each}
      </ul>
    {:else}
      <div class="bos kart">
        <p>{t("Bu süzgeçlere uyan enstrüman yok.")}</p>
        <button type="button" class="dugme ikincil" onclick={() => { ek = {}; arama = ""; }}>{t("Süzgeçleri temizle")}</button>
      </div>
    {/if}
  </div>
</main>

{#if siraPanel}
  <Panel baslik={t("Sırala")} kapat={() => (siraPanel = false)}>
    <ul class="sira-listesi" role="radiogroup" aria-label={t("Sırala")}>
      {#each SIRALAR as [id, ad] (id)}
        <li>
          <button type="button" class={["sira-satir", { sec: sira === id }]} role="radio" aria-checked={sira === id} onclick={() => { sira = id; siraPanel = false; }}>
            <span class="dolgu">{ad}</span>
            <span class="radyo" aria-hidden="true">{#if sira === id}<Simge ad="tamam" boyut={14} kalinlik={2.8} />{/if}</span>
          </button>
        </li>
      {/each}
    </ul>
  </Panel>
{/if}

{#if panel}
  <Panel baslik={t("Süz")} kapat={() => (panel = false)}>
    <div class="suzgec">
      {#if hizlilar.length}
        <section>
          <h3 class="etiket">{t("Hızlı seçim")}</h3>
          <div class="sec-cipler">
            {#each hizlilar as h (h)}
              <button type="button" class={["cip", { sec: secili("hizli", h) }]} aria-pressed={secili("hizli", h)} onclick={() => degistir("hizli", h)}>{hizliAdi(h)}</button>
            {/each}
          </div>
        </section>
      {/if}
      {#each gruplar as g (g.alan)}
        <section>
          <h3 class="etiket">{g.baslik}</h3>
          <div class="sec-cipler">
            {#each g.secenekler as s (s.id)}
              <button type="button" class={["cip", { sec: secili(g.alan, s.id) }]} aria-pressed={secili(g.alan, s.id)} onclick={() => degistir(g.alan, s.id as never)}>{s.ad}</button>
            {/each}
          </div>
        </section>
      {/each}
      <section>
        <h3 class="etiket">{t("Çalışma yeri")}</h3>
        <div class="sec-cipler">
          <button type="button" class={["cip", { sec: !!ek.sessiz }]} aria-pressed={!!ek.sessiz} onclick={() => (ek = { ...ek, sessiz: !ek.sessiz })}>{t("Sessiz çalışma")}</button>
          <button type="button" class={["cip", { sec: !!ek.tasinir }]} aria-pressed={!!ek.tasinir} onclick={() => (ek = { ...ek, tasinir: !ek.tasinir })}>{t("Taşınır")}</button>
        </div>
      </section>
      <div class="panel-alt">
        <button type="button" class="dugme ikincil" onclick={() => (ek = {})}>{t("Temizle")}</button>
        <button type="button" class="dugme" onclick={() => (panel = false)}>{t("{0} enstrümanı göster", liste.length)}</button>
      </div>
    </div>
  </Panel>
{/if}

<style>
  .bosluk-44 {
    flex: 0 0 44px;
  }

  /* Başlık kartı: koleksiyonun renk alanı, sağ üstte eğik çizim. */
  .kahraman {
    min-height: 151px;
    box-shadow: var(--golge-kart);
    margin-top: 4px;
    padding: 20px;
    border-radius: 25px;
  }

  .kahraman-resim {
    position: absolute;
    z-index: -1;
    width: 133px;
    height: 133px;
    top: 50%;
    right: 5px;
    transform: translateY(-50%);
    filter: drop-shadow(-3px 4px 3px #49210359);
  }

  .aile-resmi {
    display: grid;
    place-items: center;
    opacity: 0.9;
  }

  .kahraman-baslik {
    max-width: calc(100% - 118px);
    font-family: var(--baslik);
    font-size: 32px;
    font-weight: 450;
    line-height: 1;
    letter-spacing: -0.035em;
    overflow-wrap: anywhere;
  }

  .kahraman-alt {
    overflow-wrap: anywhere;
    max-width: min(262px, calc(100% - 112px));
    margin-top: 12px;
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.4;
  }

  .arama {
    margin-top: 12px;
  }

  .etkin {
    margin-top: 12px;
  }

  .liste-baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 8px 0 8px;
  }

  .sirala {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 700;
  }

  .liste {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0 0 calc(28px + var(--alt));
    padding: 0;
    list-style: none;
  }

  .bos {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 18px;
  }

  .sira-listesi {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .sira-satir {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    padding: 10px 14px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 650;
    text-align: start;
  }

  .sira-satir.sec {
    padding: 9px 13px;
    border: 2px solid var(--vurgu-yazi);
    background: var(--vurgu-zemin);
  }

  .radyo {
    display: grid;
    flex: none;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
  }

  .sec .radyo {
    border-color: var(--vurgu);
    background: var(--vurgu);
    color: var(--vurgu-ustu);
  }

  .suzgec {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .sec-cipler {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }

  .sec-cipler .cip {
    white-space: normal;
    max-width: 100%;
  }

  .panel-alt {
    position: sticky;
    bottom: 0;
    display: flex;
    gap: 10px;
    padding: 12px 0 var(--alt);
    background: var(--beyaz);
  }

  .panel-alt .dugme {
    flex: 1;
    width: auto;
    padding-inline: 8px;
  }

  .panel-alt .dugme:first-child {
    flex: 0 1 auto;
    max-width: 40%;
  }
</style>
