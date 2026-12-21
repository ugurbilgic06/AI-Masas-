<script lang="ts">
  // Koleksiyon: bir bölge, aile, hedef ya da hızlı seçimin enstrümanları (ya da hepsi, A'dan Z'ye). Başlık, tek satır
  // açıklama, etkin süzgeçler çip olarak, sıralama ve süzgeç paneli (aile, bölge, hedef, müzik sistemi, katman, zorluk,
  // bütçe, sessiz, taşınır).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { secenekAdi } from "../icerik/katalog";
  import { HIZLI, butceAdi, hizliAdi, koleksiyonBasligi, koleksiyonSuzgeci, suz, suzgecSayisi, zorlukAdi, type Hizli, type Koleksiyon, type Siralama, type Suzgec } from "../icerik/kesif";
  import type { Katman, Secenek } from "../icerik/tipler";
  import EnstrumanKarti from "../tasarim/bilesenler/EnstrumanKarti.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let { k }: { k: Koleksiyon } = $props();

  const kat = $derived(ui.katalog);
  const bas = $derived(koleksiyonBasligi(kat, k));
  // Koleksiyonun kendi ölçütü sabit; kullanıcının eklediği süzgeç ayrı tutulur.
  const sabit = $derived(koleksiyonSuzgeci(k));
  let ek = $state<Suzgec>({});
  let sira = $state<Siralama>("onerilen");
  let panel = $state(false);
  let arama = $state("");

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
    <button type="button" class="ikon-dugme" aria-label={t("Geri")} onclick={() => ui.geri()}><Simge ad="geri" /></button>
    <span class="etiket">{t("Keşfet")}</span>
  </header>

  <div class="sayfa">
    <h1 class="h1">{bas.baslik}</h1>
    {#if bas.alt}<p class="aciklama">{bas.alt}</p>{/if}

    {#if k.tur === "tumu"}
      <label class="arama">
        <Simge ad="ara" boyut={20} />
        <span class="gorunmez">{t("Enstrüman ara")}</span>
        <input type="search" bind:value={arama} placeholder={t("{0} enstrüman içinde ara", kat.enstrumanlar.length)} autocomplete="off" />
      </label>
    {/if}

    <div class="arac-satiri">
      <button type="button" class={["cip", { sec: ekSayi > 0 }]} onclick={() => (panel = true)}>
        <Simge ad="ayar" boyut={16} /> {t("Süz")}{#if ekSayi}<b class="sayi"> · {ekSayi}</b>{/if}
      </button>
      <div class="segment kucuk-segment" role="radiogroup" aria-label={t("Sırala")}>
        {#each [["onerilen", t("Önerilen")], ["kolay", t("Kolaydan")], ["ad", t("A–Z")]] as [id, ad] (id)}
          <button type="button" role="radio" aria-checked={sira === id} class={{ sec: sira === id }} onclick={() => (sira = id as Siralama)}>{ad}</button>
        {/each}
      </div>
    </div>

    {#if cipler.length}
      <div class="cipler etkin" aria-label={t("Etkin süzgeçler")}>
        {#each cipler as c (c.etiket)}
          <button type="button" class="cip sec" onclick={c.kaldir} aria-label={t("{0} süzgecini kaldır", c.etiket)}>{c.etiket} <Simge ad="kapat" boyut={14} /></button>
        {/each}
        <button type="button" class="bag" onclick={() => (ek = {})}>{t("Temizle")}</button>
      </div>
    {/if}

    <p class="sayac" aria-live="polite">{t("{0} enstrüman", liste.length)}</p>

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
  .aciklama {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .arama {
    margin-top: 16px;
  }

  .arac-satiri {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 16px;
  }

  .kucuk-segment {
    flex: 0 1 auto;
  }

  .etkin {
    margin-top: 10px;
  }

  .sayac {
    margin: 14px 0 8px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .liste {
    display: flex;
    flex-direction: column;
    gap: 10px;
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
  }

  .panel-alt .dugme:first-child {
    flex: 0 0 auto;
  }
</style>
