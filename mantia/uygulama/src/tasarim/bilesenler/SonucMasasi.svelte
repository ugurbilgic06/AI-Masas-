<script lang="ts">
  // Okunan şeyin masadaki hâli (okuma sonu ve defter kaydı): kahve ve çayda fotoğraf baskısı, tarotta dizili kartlar, el
  // falında avuç çizimi, I Ching'de altıgram; harita ve numerolojide yalnız bölümlerin adları. Bir bölüm seçilince metni
  // kâğıtta açılır, sıradakiyle ilerlenir; yorumun tamamı da aynı kâğıtta okunur.
  import { prefersReducedMotion } from "svelte/motion";
  import { t } from "../../dil/dil";
  import { bolumEtiketleri } from "../../icerik/dayanaklar";
  import { altigramYeri, elBolgesi, konularaBol, type YorumBolumu } from "../../okuma/dayanak";
  import { altigram, altigramSimgesi, donusenCizgiler, type Cizgi } from "../../okuma/iching";
  import type { Kart, Sembol } from "../../okuma/motor.svelte";
  import { sigdir } from "../sigdir";
  import AltigramCizimi from "./AltigramCizimi.svelte";
  import Dayanaklar from "./Dayanaklar.svelte";
  import ElCizimi from "./ElCizimi.svelte";
  import TarotKarti, { kartYazilari } from "./TarotKarti.svelte";
  import YorumMetni from "./YorumMetni.svelte";

  let {
    tur,
    bolumler = [],
    kartlar = [],
    cizgiler = [],
    semboller = [],
    sembolBaslik = "",
    foto = null,
    sakin = false,
  }: {
    tur: string;
    bolumler?: YorumBolumu[];
    kartlar?: Kart[];
    cizgiler?: number[];
    /** Yorumun yazısı yoksa (eski kayıt, yarıda kalan okuma) bulunanların listesi. */
    semboller?: Sembol[];
    sembolBaslik?: string;
    foto?: string | null;
    /** Ekranın ana eylemi başka bir düğme: "sıradaki" çizgili durur. */
    sakin?: boolean;
  } = $props();

  type Adim = { ad: string; konu: string | null; bas: string[]; parca: YorumBolumu | null; son: string[] };

  /** Kâğıtta tek tek açılan bölümler. Yorumun ilk sözü başlığın önüne geçmesin diye yalnız metnin tamamında durur; sorulan
   *  konunun ilk sözü ise sorunun yanıtıdır, bölümüyle açılır. */
  const adimlar = $derived(
    konularaBol(bolumler).flatMap(({ konu, bolumler: b }): Adim[] => {
      const metin = (tip: string) => b.filter((x) => x.tip === tip).map((x) => x.metin);
      const [ilk, son] = [metin("ilk"), metin("son")];
      const parcalar = b.filter((x) => x.tip === "parca");
      if (!parcalar.length) return [{ ad: konu ?? t("Your reading"), konu, bas: ilk, parca: null, son }];
      return parcalar.map((p, i) => ({
        ad: p.baslik ?? konu ?? t("Your reading"),
        konu,
        bas: konu && !i ? ilk : [],
        parca: p,
        son: i === parcalar.length - 1 ? son : [],
      }));
    }),
  );
  let sira = $state(0);
  let tamami = $state(false);
  const no = $derived(Math.min(sira, adimlar.length - 1));
  const adim = $derived(adimlar[no] as Adim | undefined);
  const yer = $derived(adim?.parca?.yer);

  const fincan = $derived(tur === "kahve" || tur === "cay");
  /** Fotoğraftaki işaretler: yalnız yeri bilinen bölümler. Aynı şekle iki kez dönülmüşse orada tek işaret durur. */
  const isaretler = $derived.by(() => {
    const m = new Map<string, { x: number; y: number; adimlar: number[] }>();
    adimlar.forEach(({ parca }, i) => {
      if (!fincan || !parca?.kutu) return;
      const [x1, y1, x2, y2] = parca.kutu;
      const x = m.get(parca.kutu.join());
      if (x) x.adimlar.push(i);
      else m.set(parca.kutu.join(), { x: (x1 + x2) / 20, y: (y1 + y2) / 20, adimlar: [i] });
    });
    return [...m.values()];
  });

  const kartAdimi = (id: string) => adimlar.findIndex((a) => a.parca?.kart === id);
  const kartHali = (id: string) => (!adim?.parca?.kart || tamami ? null : adim.parca.kart === "hepsi" || adim.parca.kart === id ? "parlak" : "sonuk");

  const ag = $derived(cizgiler.length === 6 ? altigram(cizgiler as Cizgi[]) : null);
  const agYeri = $derived(ag && !tamami ? altigramYeri(yer) : null);
  const el = $derived(tur === "el" && adimlar.some((a) => elBolgesi(a.parca?.yer)));

  /** Listede adı yazan bölümler: tarotta kartın kendisine dokunulur, listeye yalnız kartı olmayanlar kalır. */
  const liste = $derived(
    adimlar
      .map((a, i) => ({ ad: a.ad, i, isaret: tur === "harita" || tur === "sayi" ? glifler(a.parca) : "" }))
      .filter(({ i }) => adimlar.length > 1 && !kartlar.some((k) => kartAdimi(k.kart) === i)),
  );
  const glifler = (b: YorumBolumu | null) =>
    b ? bolumEtiketleri(tur, b).map((e) => e.glif).filter(Boolean).slice(0, 2).join(" ") : "";
  const yanda = $derived((fincan && !!foto && !!adimlar.length) || el);

  let kok = $state<HTMLElement>();
  let baslik = $state<HTMLElement>();
  function sec(i: number, dugmeden = false) {
    sira = i;
    tamami = false;
    if (!dugmeden) return;
    // Sıradaki bölüm masada da görünsün: ekran masanın başına döner, ekran okuyucu yeni başlıktan sürer.
    kok?.scrollIntoView({ block: "start", behavior: prefersReducedMotion.current ? "auto" : "smooth" });
    baslik?.focus({ preventScroll: true });
  }
  function tamaminiAc() {
    tamami = !tamami;
    if (!tamami) kok?.scrollIntoView({ block: "start" });
  }
</script>

{#snippet adlar()}
  {#if liste.length}
    <ol class={["adlar", { yan: yanda, tek: kartlar.length > 0 }]}>
      {#each liste as { ad, i, isaret } (i)}
        {const secili = $derived(i === no && !tamami)}
        <li>
          <button class={{ secili }} aria-pressed={secili} onclick={() => sec(i)}>
            {#if !kartlar.length}<span class="no isaret">{isaret || i + 1}</span>{/if}<span class="ad">{ad}</span>
          </button>
        </li>
      {/each}
    </ol>
  {/if}
{/snippet}

{#snippet baski()}
  <div class="baski">
    <div class="resim">
      <img src={foto} alt={t("Photo from your reading")} />
      {#each isaretler as x (x.adimlar[0])}
        {const secili = $derived(!tamami && x.adimlar.includes(no))}
        <!-- Aynı bölümler yandaki listede de var: ekran okuyucu ve klavye oradan seçer. -->
        <button class={["igne", { secili }]} style:left={`${x.x}%`} style:top={`${x.y}%`} tabindex="-1" aria-hidden="true" onclick={() => sec(x.adimlar[0])}><i>{(secili ? no : x.adimlar[0]) + 1}</i></button>
      {/each}
    </div>
  </div>
{/snippet}

<div class="sonuc-masasi" bind:this={kok}>
  {#if kartlar.length}
    <div class="kartlar" {@attach kartYazilari}>
      {#each kartlar as k, i (i)}
        {const hedef = $derived(kartAdimi(k.kart))}
        {#if hedef >= 0}
          <button class={["kart-yeri", kartHali(k.kart)]} aria-pressed={hedef === no && !tamami} onclick={() => sec(hedef)}><TarotKarti kart={k} /></button>
        {:else}
          <div class={["kart-yeri", kartHali(k.kart)]}><TarotKarti kart={k} /></div>
        {/if}
      {/each}
    </div>
  {/if}

  {#if ag}
    <div class="altigram">
      <div class="yaprak">
        <AltigramCizimi cizgiler={agYeri === "donusen" && ag.donusen ? donusenCizgiler(cizgiler as Cizgi[]) : (cizgiler as Cizgi[])} genislik={132} vurgu={typeof agYeri === "number" ? agYeri : null} />
      </div>
      <div class="altigram-ad" {@attach sigdir("b", "small")}>
        <span class="hanzi">{altigramSimgesi(ag.no)}</span>
        <b>{ag.no}. {t(ag.ad)}</b>
        {#if ag.donusen}<small>{t("Changing to {0}. {1}", ag.donusen.no, t(ag.donusen.ad))}</small>{/if}
      </div>
    </div>
  {/if}

  {#if yanda}
    <div class="yan-yana">
      {#if el}
        <div class="yaprak el"><ElCizimi vurgu={tamami ? null : elBolgesi(yer)} boyut={150} sol={adim?.parca?.sol ?? adimlar[0]?.parca?.sol} /></div>
      {:else}
        {@render baski()}
      {/if}
      {@render adlar()}
    </div>
  {:else}
    {#if fincan && foto}{@render baski()}{/if}
    {@render adlar()}
  {/if}

  {#if adim}
    <section class="kagit" aria-label={t("Your reading")}>
      {#if tamami}
        <YorumMetni {tur} {bolumler} {cizgiler} {foto} />
      {:else}
        {const p = $derived(adim.parca)}
        {const ust = $derived(p?.anlam ?? p?.baslik ?? (adim.konu ? null : adim.ad))}
        {#if adim.konu}<p class="konu">{t("You asked")} <q><bdi>{adim.konu}</bdi></q></p>{/if}
        {#if p?.anlam && p.baslik}<p class="kunye">{p.baslik}</p>{/if}
        {#if ust}<h2 class="h2" tabindex="-1" bind:this={baslik}>{ust}</h2>{/if}
        {#if p && !fincan && !el}<Dayanaklar etiketler={bolumEtiketleri(tur, p, cizgiler)} />{/if}
        <div class="metin">
          {#each adim.bas as x, i (i)}<p>{x}</p>{/each}
          {#if p}<p>{p.metin}</p>{/if}
          {#each adim.son as x, i (i)}<p class="kapanis">{x}</p>{/each}
        </div>
      {/if}
      {#if !tamami && adimlar[no + 1]}
        <button class={["dugme", { ikincil: sakin }]} onclick={() => sec(no + 1, true)}>{t("Next: {0}", adimlar[no + 1].ad)}</button>
      {/if}
      {#if bolumler.length > 1}
        <button class="bag" aria-expanded={tamami} onclick={tamaminiAc}>{tamami ? t("Show less") : t("Read it all")}</button>
      {/if}
    </section>
  {:else if semboller.length}
    <section class="kagit">
      <h2 class="h3">{sembolBaslik}</h2>
      <ul class="semboller">
        {#each semboller as x, i (i)}
          <li><b>{x.ad}</b>{#if x.anlam}<small>{x.anlam}</small>{/if}</li>
        {/each}
      </ul>
    </section>
  {/if}

  <!-- Kartların, paraların fotoğrafı: yanında çizimleri zaten durduğu için kâğıdın altında, küçük. -->
  {#if foto && !fincan}<div class="ek-foto">{@render baski()}</div>{/if}
</div>

<style>
.sonuc-masasi {
  display: grid;
  gap: 1.25rem;
  margin-top: 1.25rem;
  scroll-margin-top: 0.5rem;
}

.sonuc-masasi > :global(*) {
  min-width: 0;
}

.yan-yana {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  align-items: start;
  gap: 1rem;
}

/* Beyaz kenarlı baskı: masada hafif eğik durur. Fotoğrafın tamamı görünür, işaretler onun yüzdesiyle yerleşir. */
.baski {
  justify-self: center;
  width: fit-content;
  max-width: 100%;
  padding: 0.5625rem 0.5625rem 1.5rem;
  background: var(--levha);
  box-shadow: var(--kart-golge);
  transform: rotate(-1.5deg);
}

.resim {
  position: relative;
}

.resim img {
  max-height: min(calc(var(--ekran) * 0.46), 24rem);
  background: var(--kamera);
}

.igne {
  position: absolute;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -22px 0 0 -22px;
}

.igne i {
  display: grid;
  place-items: center;
  width: 1.6875rem;
  height: 1.6875rem;
  border-radius: 50%;
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  font-size: 0.9375rem;
  font-style: normal;
  font-weight: 720;
  line-height: 1;
}

.igne.secili {
  z-index: 1;
}

.igne.secili i {
  background: var(--vurgu);
  color: var(--ters);
}

.ek-foto {
  display: grid;
}

.ek-foto .resim img {
  max-height: 14rem;
}

.adlar {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 1rem;
}

.adlar.yan,
.adlar.tek {
  grid-template-columns: minmax(0, 1fr);
}

.adlar.tek {
  justify-items: center;
  margin-block: -0.75rem;
}

.adlar button {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  width: 100%;
  padding: 0.625rem 0;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.2;
  text-align: start;
}

.adlar.yan button {
  gap: 0.4375rem;
  padding: 0.5rem 0;
}

.adlar.tek button {
  justify-content: center;
}

.no {
  flex: none;
  min-width: 0.75rem;
  font-weight: 720;
}

.ad {
  min-width: 0;
  hyphens: auto;
}

.adlar .secili {
  color: var(--murekkep);
  font-weight: 760;
}

.secili .no {
  color: var(--vurgu-yazi);
}

.secili .ad {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.25em;
}

/* Açılım: kartlar masaya yan yana dizilir, okunan kart öne kalkar. */
.kartlar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-start;
  gap: 0.75rem;
  padding-top: 0.5rem;
}

.kart-yeri {
  flex: 0 1 auto;
  width: min(8.5rem, calc((100% - 1.5rem) / 3));
  min-width: 0;
  transition: transform 260ms var(--egri);
}

.kart-yeri:only-child {
  width: min(11rem, 60%);
}

.kart-yeri > :global(.kart.orta) {
  width: 100%;
}

.kart-yeri.parlak {
  transform: translateY(-0.5rem);
}

.kart-yeri :global(.govde) {
  transition: opacity 260ms ease;
}

.kart-yeri.sonuk :global(.govde) {
  opacity: 0.68;
}

.kart-yeri.parlak :global(figcaption b) {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.25em;
}

/* Çizim kâğıdı: el ve altıgram. */
.yaprak {
  display: grid;
  place-items: center;
  padding: 1rem;
  background: var(--levha);
  box-shadow: var(--kart-golge);
  --altigram-cizgi: var(--levha-yazi);
  --altigram-zemin: var(--levha);
  --altigram-degisen: var(--levha-iz);
  --el-dolgu: none;
  --el-sinir: var(--levha-cizgi);
  --el-cizgi: var(--levha-cizgi);
  --el-vurgu: var(--levha-iz);
}

.yaprak :global(svg) {
  max-width: 100%;
  height: auto;
}

.yaprak.el {
  transform: rotate(-1.5deg);
}

.altigram {
  display: flex;
  align-items: center;
  gap: 1.125rem;
}

.altigram .yaprak {
  flex: 0 1 auto;
}

.altigram-ad {
  display: grid;
  flex: 1 1 7rem;
  gap: 0.375rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.hanzi {
  font-size: 2.125rem;
  line-height: 1;
}

.altigram-ad b {
  font-size: 1.375rem;
  font-weight: 680;
  font-stretch: 92%;
  line-height: 1.15;
  letter-spacing: -0.015em;
}

.altigram-ad small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.35;
}

.kagit {
  position: relative;
  display: grid;
  gap: 0.75rem;
  padding: 1.375rem 1.25rem 0.875rem;
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
}

/* Kâğıt fotoğrafın alt kenarının üstüne biner. */
.yan-yana + .kagit {
  margin-top: -1.75rem;
}

.yan-yana .adlar {
  padding-bottom: 1rem;
}

.kagit > .h2:focus-visible {
  outline-offset: 6px;
}

.kagit > .h2:focus:not(:focus-visible) {
  outline: none;
}

.kunye {
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 620;
  line-height: 1.3;
}

.kunye + .h2 {
  margin-top: -0.375rem;
}

.konu {
  color: var(--ikincil);
  line-height: 1.4;
}

.konu q {
  display: block;
  color: var(--murekkep);
  font-size: 1.1875rem;
  font-weight: 640;
  line-height: 1.25;
}

.metin {
  display: grid;
  gap: 0.75rem;
  font-size: 1.0625rem;
  line-height: 1.55;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

.kapanis {
  padding-top: 0.75rem;
  border-top: 1px solid var(--cizgi);
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.35;
}

.kagit .dugme {
  margin-top: 0.375rem;
}

.kagit .bag {
  justify-self: center;
  color: var(--murekkep);
}

.semboller li {
  padding: 0.75rem 0;
}

.semboller li + li {
  border-top: 1px solid var(--cizgi);
}

.semboller b {
  display: block;
  font-size: 1.0625rem;
  line-height: 1.3;
}

.semboller small {
  display: block;
  margin-top: 0.125rem;
  color: var(--ikincil);
  line-height: 1.45;
}

@media (min-width: 560px) {
  .yan-yana {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 1.75rem;
  }

  .yan-yana .baski {
    max-width: 22rem;
  }
}
</style>
