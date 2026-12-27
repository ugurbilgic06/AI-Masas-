<script lang="ts">
  // Koleksiyon: bir bölge, aile, hedef ya da hızlı seçimin enstrümanları (ya da hepsi, A'dan Z'ye). Başlık, tek satır
  // açıklama, etkin süzgeçler çip olarak, sıralama ve süzgeç paneli (aile, bölge, hedef, müzik sistemi, katman, zorluk,
  // bütçe, sessiz, taşınır).
  import { tick } from "svelte";
  import { t } from "../dil/dil";
  import { ui, type Ekran } from "../cekirdek/uygulama.svelte";
  import { aramaTusu } from "../cekirdek/yardimci";
  import { aileTurleri, ulkeGruplari } from "../icerik/gruplar";
  import { secenekAdi } from "../icerik/katalog";
  import { HIZLI, butceAdi, hizliAdi, koleksiyonBasligi, koleksiyonSuzgeci, suz, suzgecSayisi, zorlukAdi, type Siralama, type Suzgec } from "../icerik/kesif";
  import type { Katman, Secenek } from "../icerik/tipler";
  import { AILE_CALGISI, BOLGE_ALAN, HEDEF_ALAN, HIZLI_ALAN, ULKE_CALGISI } from "../tasarim/alanlar";
  import { kapak, kartResmi } from "../tasarim/resimler";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import AltTurKartlari from "../tasarim/bilesenler/AltTurKartlari.svelte";
  import UlkeKartlari from "../tasarim/bilesenler/UlkeKartlari.svelte";
  import Bayrak from "../tasarim/bilesenler/Bayrak.svelte";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import EnstrumanKarti from "../tasarim/bilesenler/EnstrumanKarti.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AnaSayfaDugmesi from "../tasarim/bilesenler/AnaSayfaDugmesi.svelte";

  let { ekran = $bindable() }: { ekran: Extract<Ekran, { ad: "koleksiyon" }> } = $props();
  const k = $derived(ekran.k);

  const kat = $derived(ui.katalog);
  const bas = $derived(koleksiyonBasligi(kat, k));
  // Koleksiyonun kendi ölçütü sabit; kullanıcının eklediği süzgeç ayrı tutulur.
  const sabit = $derived(koleksiyonSuzgeci(k));
  const ek = $derived<Suzgec>(ekran.ek ?? {});
  const sira = $derived(ekran.sira ?? "onerilen");
  let panel = $state(false);
  let siraPanel = $state(false);
  const aramaAcik = $derived(ekran.arama !== undefined && k.tur !== "tumu");
  let aramaKutusu = $state<HTMLInputElement>();

  async function aramaDegistir() {
    if (aramaAcik) {
      delete ekran.arama;
      return;
    }
    ekran.arama = "";
    // Ayrıntıdan dönünce klavye açılıp listeyi arama kutusuna kaydırmasın.
    await tick();
    aramaKutusu?.focus();
  }

  // Başlık kartının renk alanı ve resmi: koleksiyondaki ilk çizimli enstrüman, yoksa ailenin resmi.
  const alan = $derived(
    k.tur === "bolge" ? (BOLGE_ALAN[k.id]?.alan ?? "telli") : k.tur === "aile" ? k.id : k.tur === "hedef" ? (HEDEF_ALAN[k.id]?.alan ?? "telli") : k.tur === "hizli" ? (HIZLI_ALAN[k.id] ?? "telli") : "tahta",
  );
  const temel = $derived(suz(kat, sabit));
  const turler = $derived(k.tur === "aile" && !k.tumu && !k.altTur ? aileTurleri(kat, k.id) : []);
  const ulkeler = $derived(k.tur === "bolge" ? ulkeGruplari(kat).filter((u) => u.bolge === k.id) : []);
  const ulke = $derived(k.tur === "ulke" ? k.id : undefined);
  const manzara = $derived(ulke && kapak(ulke));
  const resim = $derived(kartResmi(temel,
    k.tur === "aile" && !k.altTur ? AILE_CALGISI[k.id] : k.tur === "bolge" ? BOLGE_ALAN[k.id]?.resim : ulke ? ULKE_CALGISI[ulke] : undefined,
  ));
  const ustBaslik = $derived(
    k.tur === "ulke" ? secenekAdi(kat.bolgeler.find((b) => b.id === k.bolge)) :
    k.tur === "aile" && k.altTur ? secenekAdi(kat.aileler.find((a) => a.id === k.id)) :
    k.tur === "bolge" ? t("Dünyayı dolaş") : k.tur === "aile" ? t("Ailelerine göre") : k.tur === "hedef" ? t("Hedefine göre") : t("Keşfet"),
  );
  const tumCalgilar = $derived(aramaAcik || !!ekran.tumCalgilar);
  function bolgeGorunumu(tumu: boolean) {
    ekran.tumCalgilar = tumu;
    if (!tumu) delete ekran.arama;
  }

  const SIRALAR = $derived<[Siralama, string][]>([
    ["onerilen", t("Önerilen")],
    ["kolay", t("Kolaydan zora")],
    ["ad", t("A–Z")],
  ]);

  const birlesik = $derived<Suzgec>({
    ...sabit,
    ...ek,
    arama: ekran.arama,
    aile: [...(sabit.aile ?? []), ...(ek.aile ?? [])],
    bolge: [...(sabit.bolge ?? []), ...(ek.bolge ?? [])],
    hedef: [...(sabit.hedef ?? []), ...(ek.hedef ?? [])],
    hizli: [...new Set([...(sabit.hizli ?? []), ...(ek.hizli ?? [])])],
  });
  const liste = $derived(suz(kat, birlesik, sira));
  const ilkSecim = $derived(k.tur === "aile" && ekran.ilkSecim);
  const ekSayi = $derived(suzgecSayisi(ek) + (ek.hizli?.length ?? 0));

  type CokluAlan = "aile" | "bolge" | "hedef" | "sistem" | "katman" | "zorluk" | "butce" | "hizli";
  type Cip = { id: string; etiket: string; kaldir: () => void };
  const cipler = $derived.by<Cip[]>(() => {
    const c: Cip[] = [];
    const ad = (l: Secenek[], id: string) => secenekAdi(l.find((x) => x.id === id));
    const liste = <K extends CokluAlan>(alan: K, etiket: (v: NonNullable<Suzgec[K]>[number]) => string) => {
      const secimler = ek[alan] ?? [];
      for (const v of secimler) {
        c.push({
          id: `${alan}:${v}`,
          etiket: etiket(v),
          kaldir: () => (ekran.ek = { ...ek, [alan]: secimler.filter((x) => x !== v) }),
        });
      }
    };
    liste("hizli", hizliAdi);
    liste("aile", (v) => ad(kat.aileler, v));
    liste("bolge", (v) => ad(kat.bolgeler, v));
    liste("hedef", (v) => ad(kat.hedefler, v));
    liste("sistem", (v) => ad(kat.sistemler, v));
    liste("katman", (v) => ad(kat.katmanlar, v));
    liste("zorluk", zorlukAdi);
    liste("butce", butceAdi);
    if (ek.sessiz) c.push({ id: "sessiz", etiket: t("Sessiz çalışma"), kaldir: () => (ekran.ek = { ...ek, sessiz: false }) });
    if (ek.tasinir) c.push({ id: "tasinir", etiket: t("Taşınır"), kaldir: () => (ekran.ek = { ...ek, tasinir: false }) });
    return c;
  });

  function degistir<K extends CokluAlan>(alan: K, v: NonNullable<Suzgec[K]>[number]) {
    const l = ((ek[alan] as unknown[] | undefined) ?? []).slice();
    const i = l.indexOf(v);
    if (i >= 0) l.splice(i, 1);
    else l.push(v);
    ekran.ek = { ...ek, [alan]: l };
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
      <button type="button" class="ikon-dugme cerceveli" aria-label={t("Enstrüman ara")} aria-expanded={aramaAcik} onclick={aramaDegistir}><Simge ad={aramaAcik ? "kapat" : "ara"} /></button>
    {/if}
    <AnaSayfaDugmesi />
  </header>

  <div class="sayfa">
    {#if ulke}
      {#if manzara}
        <img class="kapak" src={manzara} alt="" />
      {:else if resim}
        <div class="kapak sade"><EnstrumanResmi e={resim} /></div>
      {/if}
      <div class="ulke-baslik"><Bayrak kod={ulke} /><h1 class="h1">{bas.baslik}</h1></div>
    {:else}
      <section class="kahraman alan aile-{alan}">
        <span class="kahraman-resim">
          {#if resim}
            <EnstrumanResmi e={resim} zemin={false} olcek={1} />
          {:else}
            <AileSimgesi aile={alan} boyut={80} />
          {/if}
        </span>
        <h1 class="h1">{bas.baslik}</h1>
        {#if bas.alt}<p>{bas.alt}</p>{:else if k.tur === "aile" && k.altTur}<p>{t("{0} çalgı", temel.length)}</p>{/if}
      </section>
    {/if}

    {#if k.tur === "bolge"}
      <div class="segment bolge-secim" role="group" aria-label={t("Bölge görünümü")}>
        <button type="button" class={{ sec: !tumCalgilar }} aria-pressed={!tumCalgilar} onclick={() => bolgeGorunumu(false)}>{t("Ülkeler")} ({ulkeler.length})</button>
        <button type="button" class={{ sec: tumCalgilar }} aria-pressed={tumCalgilar} onclick={() => bolgeGorunumu(true)}>{t("Tüm çalgılar")} ({temel.length})</button>
      </div>
    {/if}

    {#if k.tur === "aile" && turler.length && !aramaAcik}
      <AltTurKartlari aile={k.id} {turler} toplam={temel.length} {ilkSecim} />
    {:else if k.tur === "bolge" && !tumCalgilar}
      {#if ulkeler.length}
        <UlkeKartlari {ulkeler} />
      {:else}
        <p class="bos kart">{t("{0} ülke", 0)}</p>
      {/if}
    {:else}
      {#if k.tur === "tumu" || aramaAcik}
        <label class="arama">
          <Simge ad="ara" boyut={20} />
          <span class="gorunmez">{t("Enstrüman ara")}</span>
          <input type="search" bind:this={aramaKutusu} bind:value={ekran.arama} placeholder={k.tur === "tumu" ? t("{0} enstrüman içinde ara", kat.enstrumanlar.length) : t("Bu listede ara")} autocomplete="off" enterkeyhint="search" onkeydown={aramaTusu} />
        </label>
      {/if}

      <div class="cipler etkin" role="group" aria-label={t("Süzgeçler")}>
        <button type="button" class={["cip", { sec: ekSayi > 0 }]} onclick={() => (panel = true)}>
          <Simge ad="suz" boyut={16} /> {t("Süz")}{#if ekSayi}<b class="sayi"> · {ekSayi}</b>{/if}
        </button>
        {#each cipler as c (c.id)}
          <button type="button" class="cip sec" data-suzgec={c.id} onclick={c.kaldir} aria-label={t("{0} süzgecini kaldır", c.etiket)}>{c.etiket} <Simge ad="kapat" boyut={14} /></button>
        {/each}
        {#if cipler.length}<button type="button" class="cip" onclick={() => (ekran.ek = {})}>{t("Temizle")}</button>{/if}
      </div>

      <div class="liste-baslik">
        <h2 class="h2 sayi" aria-live="polite">{t("{0} enstrüman", liste.length)}</h2>
        <button type="button" class="sirala" onclick={() => (siraPanel = true)}><Simge ad="sirala" boyut={16} />{SIRALAR.find(([id]) => id === sira)?.[1]}</button>
      </div>

      {#if liste.length}
        <ul class="liste">
          {#each liste as e (e.id)}
            <li><EnstrumanKarti {e} {ulke} sec={ilkSecim ? () => e.katman === "tam" ? ui.karsila(e.id) : ui.karsilaGor(e.id) : undefined} /></li>
          {/each}
        </ul>
      {:else}
        <div class="bos kart">
          <p>{t("Bu süzgeçlere uyan enstrüman yok.")}</p>
          <button type="button" class="dugme ikincil" onclick={() => { ekran.ek = {}; if (ekran.arama) ekran.arama = ""; }}>{t("Süzgeçleri temizle")}</button>
        </div>
      {/if}
    {/if}
  </div>
</main>

{#if siraPanel}
  <Panel baslik={t("Sırala")} kapat={() => (siraPanel = false)}>
    <ul class="sira-listesi" role="radiogroup" aria-label={t("Sırala")}>
      {#each SIRALAR as [id, ad] (id)}
        <li>
          <button type="button" class={["sira-satir", { sec: sira === id }]} role="radio" aria-checked={sira === id} onclick={() => { ekran.sira = id; siraPanel = false; }}>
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
          <button type="button" class={["cip", { sec: !!ek.sessiz }]} aria-pressed={!!ek.sessiz} onclick={() => (ekran.ek = { ...ek, sessiz: !ek.sessiz })}>{t("Sessiz çalışma")}</button>
          <button type="button" class={["cip", { sec: !!ek.tasinir }]} aria-pressed={!!ek.tasinir} onclick={() => (ekran.ek = { ...ek, tasinir: !ek.tasinir })}>{t("Taşınır")}</button>
        </div>
      </section>
      <div class="panel-alt">
        <button type="button" class="dugme ikincil" onclick={() => (ekran.ek = {})}>{t("Temizle")}</button>
        <button type="button" class="dugme" onclick={() => (panel = false)}>{t("{0} enstrümanı göster", liste.length)}</button>
      </div>
    </div>
  </Panel>
{/if}

<style>
  .sayfa { padding-bottom: calc(28px + var(--alt)); }
  .kahraman {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 142px;
    box-shadow: var(--golge-kart);
    margin-top: 4px;
    padding: 20px;
    padding-inline-end: 39%;
    border-radius: 24px;
  }
  .kahraman-resim {
    position: absolute;
    inset-inline-end: 3%;
    width: 35%;
    height: 84%;
    top: 8%;
    display: grid;
    place-items: center;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
  .kahraman .h1 { font-size: clamp(27px, 8.2vw, 32px); line-height: 1.03; -webkit-hyphens: auto; hyphens: auto; }
  .kahraman p { overflow-wrap: anywhere; margin-top: 11px; font-size: 13.5px; line-height: 1.4; }
  .bolge-secim { width: 100%; margin-top: 16px; }
  .bolge-secim button { padding-inline: 6px; }
  .kapak { display: block; width: 100%; overflow: hidden; border-radius: var(--r-kart); box-shadow: var(--golge-kart); }
  .sade { height: clamp(148px, 22vh, 250px); }
  .ulke-baslik { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 18px; }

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
    margin: 0;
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
