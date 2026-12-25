<script module lang="ts">
  /** Bu oturumda sahnesi açılmış okumalar: kartlar bir kez döner, sonraki açılışta yerlerinde durur. */
  const acildi = new Set<string>();
</script>

<script lang="ts">
  // Okunan şeyin masadaki sahnesi (okuma sonu ve defter kaydı). Tarotta kartlar kapalı gelip tek tek döner, I Ching'de çizgiler
  // alttan üste kurulur, el falında avuç çizgileri çizilir, kahve ve çayda işaretler fotoğrafın ya da tabağın üstünde belirir;
  // haritada kişinin çarkı, numerolojide anılan sayıların taşları durur. Altındaki kâğıtta önce yorumun öz cümlesi yazar;
  // karta, işarete ya da bölümün adına dokununca kâğıtta o bölüm açılır, yorumun tamamı da aynı kâğıtta okunur.
  import { untrack } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { t } from "../../dil/dil";
  import { benimHaritam } from "../../cekirdek/uygulama.svelte";
  import { ilkCumle } from "../../cekirdek/yardimci";
  import { bolumEtiketleri } from "../../icerik/dayanaklar";
  import { altigramYeri, elBolgesi, haritaNoktalari, konularaBol, sayiDayanaklari, type YorumBolumu } from "../../okuma/dayanak";
  import { altigram, altigramSimgesi, donusenCizgiler, type Cizgi } from "../../okuma/iching";
  import type { Kart, Sembol } from "../../okuma/motor.svelte";
  import type { Rehber } from "../../okuma/rehberler";
  import { egil } from "../hareket";
  import { sigdir } from "../sigdir";
  import Acilir from "./Acilir.svelte";
  import AltigramCizimi from "./AltigramCizimi.svelte";
  import Dayanaklar from "./Dayanaklar.svelte";
  import ElCizimi from "./ElCizimi.svelte";
  import HaritaCarki from "./HaritaCarki.svelte";
  import Nesne, { sayiTasi } from "./Nesne.svelte";
  import RehberYuzu from "./RehberYuzu.svelte";
  import SekilKesiti from "./SekilKesiti.svelte";
  import Simge from "./Simge.svelte";
  import TarotKarti, { kartYazilari } from "./TarotKarti.svelte";
  import YorumMetni from "./YorumMetni.svelte";

  let {
    kimlik,
    tur,
    bolumler = [],
    kartlar = [],
    cizgiler = [],
    semboller = [],
    foto = null,
    ozet = null,
    rehber = null,
    imza = "",
  }: {
    /** Okumanın defter kaydı: sahnenin açılışı bir kez oynar. */
    kimlik: string | null;
    tur: string;
    bolumler?: YorumBolumu[];
    kartlar?: Kart[];
    cizgiler?: number[];
    /** Yorumun yazısı yoksa (eski kayıt, yarıda kalan okuma) bulunanlar. */
    semboller?: Sembol[];
    foto?: string | null;
    /** Rehberin özeti ya da son notu. */
    ozet?: string | null;
    rehber?: Rehber | null;
    /** Öz cümlenin altındaki ad ("Selene", "Selene's last note"). */
    imza?: string;
  } = $props();

  const ilkAcilis = untrack(() => !kimlik || !acildi.has(kimlik));
  untrack(() => kimlik && acildi.add(kimlik));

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

  /** Öz cümle: rehberin kapanış sözü; yoksa özetin ilk cümlesi. Özetin kendisi altındaki satırda açılır. */
  const kapanis = $derived(bolumler.filter((b) => b.tip === "son" && !b.konu).at(-1)?.metin.trim() ?? "");
  const oz = $derived(kapanis || ilkCumle(ozet?.trim() ?? ""));
  const ozetAcilir = $derived(!!ozet?.trim() && ozet.trim() !== oz);

  let sira = $state<number | null>(null);
  let sembol = $state<number | null>(null);
  let tamami = $state(false);
  /** Kâğıtta açık bölüm; null: öz cümle. Öz cümle yoksa ilk bölüm açıktır. */
  const no = $derived(sira === null ? (oz || !adimlar.length ? null : 0) : Math.min(sira, adimlar.length - 1));
  const adim = $derived(no === null ? null : ((adimlar[no] as Adim | undefined) ?? null));
  const secili = (i: number) => i === no && !tamami;
  const yer = $derived(tamami ? undefined : adim?.parca?.yer);

  const fincan = $derived(tur === "kahve" || tur === "cay");
  /** Fotoğraftaki işaretler: yalnız yeri bilinen bölümler. Aynı şekle iki kez dönülmüşse orada tek işaret durur. */
  const isaretler = $derived.by(() => {
    const m = new Map<string, { sol: number; ust: number; en: number; boy: number; adimlar: number[] }>();
    adimlar.forEach(({ parca }, i) => {
      if (!fincan || !foto || !parca?.kutu) return;
      const [x1, y1, x2, y2] = parca.kutu;
      const x = m.get(parca.kutu.join());
      if (x) x.adimlar.push(i);
      else m.set(parca.kutu.join(), { sol: x1 / 10, ust: y1 / 10, en: (x2 - x1) / 10, boy: (y2 - y1) / 10, adimlar: [i] });
    });
    return [...m.values()];
  });

  const kartAdimi = (id: string) => adimlar.findIndex((a) => a.parca?.kart === id);
  const kartHali = (id: string) => (!adim?.parca?.kart || tamami ? null : adim.parca.kart === "hepsi" || adim.parca.kart === id ? "parlak" : "sonuk");

  const ag = $derived(cizgiler.length === 6 ? altigram(cizgiler as Cizgi[]) : null);
  const agYeri = $derived(ag ? altigramYeri(yer) : null);
  const el = $derived(tur === "el" && adimlar.some((a) => elBolgesi(a.parca?.yer)));

  const k = $derived(tur === "harita" || tur === "sayi" ? benimHaritam() : null);
  /** Numeroloji: yorumda anılan sayıların taşları; ilki (yoksa kişinin yaşam yolu) büyük durur. */
  const taslar = $derived.by(() => {
    if (tur !== "sayi") return [];
    const m = new Map<number, number>();
    adimlar.forEach((a, i) => sayiDayanaklari(a.parca?.yer).forEach(({ sayi }) => sayi && sayiTasi(sayi) && !m.has(sayi) && m.set(sayi, i)));
    return m.size ? [...m].slice(0, 5).map(([sayi, i]) => ({ sayi, i })) : [{ sayi: k?.sayilar.yasamYolu ?? "?", i: -1 }];
  });
  const adimSayilari = $derived(sayiDayanaklari(yer).map((x) => x.sayi));

  /** Fotoğrafsız fincan: işaretler tabağın üstünde kâğıt etiketlerdir. Tabağa altı ad sığar, kalanı altındaki sırada. */
  const TABAK = 6;
  const tabakta = $derived(fincan && !foto);
  type Ad = { ad: string; i: number; isaret: string; sembol: boolean };
  /** Dokunulan adlar: bölümler (tarotta kartın kendisine dokunulur, yalnız kartı olmayanlar kalır), bölüm yoksa semboller. */
  const adlar = $derived<Ad[]>(
    adimlar.length
      ? adimlar
          .map((a, i) => ({ ad: a.ad, i, isaret: isaretler.length ? String(i + 1) : tur === "harita" ? glifler(a.parca) : "", sembol: false }))
          .filter(({ i }) => adimlar.length > 1 && !kartlar.some((x) => kartAdimi(x.kart) === i))
      : semboller.map((x, i) => ({ ad: x.ad, i, isaret: "", sembol: true })),
  );
  const glifler = (b: YorumBolumu | null) =>
    b ? bolumEtiketleri(tur, b).map((e) => e.glif).filter(Boolean).slice(0, 2).join(" ") : "";
  const adSecili = (a: Ad) => (a.sembol ? sembol === a.i : secili(a.i));

  let kok = $state<HTMLElement>();
  let kagit = $state<HTMLElement>();
  let baslik = $state<HTMLElement>();
  let adSirasi = $state<HTMLElement>();
  function sec(i: number, sonraki = false) {
    // Açık bölümün kartına ya da adına yeniden dokununca öz cümleye dönülür.
    sira = !sonraki && secili(i) && oz ? null : i;
    tamami = false;
    const davranis = prefersReducedMotion.current ? "auto" : "smooth";
    requestAnimationFrame(() => {
      const ad = adSirasi?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (ad && adSirasi) adSirasi.scrollTo({ left: ad.offsetLeft - (adSirasi.clientWidth - ad.offsetWidth) / 2, behavior: davranis });
      if (sonraki) {
        // Sıradaki bölüm masada da görünsün: ekran masanın başına döner, ekran okuyucu yeni başlıktan sürer.
        kok?.scrollIntoView({ block: "start", behavior: davranis });
        baslik?.focus({ preventScroll: true });
      } else if (sira !== null && kagit) {
        // Açılan bölümün başı görünsün, sahne de ekranda kalsın.
        const fazla = kagit.getBoundingClientRect().top - innerHeight * 0.52;
        if (fazla > 0) kagit.closest(".ekran")?.scrollBy({ top: fazla, behavior: davranis });
      }
    });
  }
  const adSec = (a: Ad) => (a.sembol ? (sembol = sembol === a.i ? null : a.i) : sec(a.i));
  function kapat() {
    sira = null;
    baslik = undefined;
    requestAnimationFrame(() => kagit?.focus({ preventScroll: true }));
  }
  function tamaminiAc() {
    tamami = !tamami;
    if (!tamami) kok?.scrollIntoView({ block: "start" });
  }
</script>

{#snippet adDugmesi(a: Ad, sinif: string, i: number)}
  <button class={[sinif, { sec: adSecili(a) }]} aria-pressed={adSecili(a)} style:--sira={i} onclick={() => adSec(a)}>
    {#if a.isaret}<span class="isaret">{a.isaret}</span>{/if}{a.ad}
  </button>
{/snippet}

{#snippet baski()}
  <div class="baski" {@attach egil(6)}>
    <div class="resim">
      <img src={foto} alt={t("Photo from your reading")} />
      {#each isaretler as x, i (x.adimlar[0])}
        {const acik = $derived(!tamami && no !== null && x.adimlar.includes(no))}
        {#if acik}<span class="halka" style:left={`${x.sol}%`} style:top={`${x.ust}%`} style:width={`${x.en}%`} style:height={`${x.boy}%`}></span>{/if}
        <!-- Aynı bölümler alttaki sırada da var: ekran okuyucu ve klavye oradan seçer. -->
        <button class={["igne", { sec: acik, ilk: ilkAcilis }]} style:left={`${acik ? x.sol : x.sol + x.en / 2}%`} style:top={`${acik ? x.ust : x.ust + x.boy / 2}%`} style:--sira={i} tabindex="-1" aria-hidden="true" onclick={() => sec(x.adimlar[0])}><i>{(acik && no !== null ? no : x.adimlar[0]) + 1}</i></button>
      {/each}
    </div>
  </div>
{/snippet}

<div class="sonuc-masasi" bind:this={kok}>
  <div class={["sahne", { ilk: ilkAcilis }]}>
    {#if kartlar.length}
      <div class={["kartlar", { tek: kartlar.length === 1 }]} {@attach kartYazilari}>
        {#each kartlar as k, i (i)}
          {const hedef = $derived(kartAdimi(k.kart))}
          {#if hedef >= 0}
            <button class={["kart-yeri", kartHali(k.kart)]} aria-pressed={secili(hedef)} onclick={() => sec(hedef)}><span class="tutulan" {@attach egil(12)}><TarotKarti kart={k} acilis={ilkAcilis ? i : null} /></span></button>
          {:else}
            <div class={["kart-yeri", kartHali(k.kart)]}><span class="tutulan" {@attach egil(12)}><TarotKarti kart={k} acilis={ilkAcilis ? i : null} /></span></div>
          {/if}
        {/each}
      </div>
    {:else if ag}
      <div class="altigram">
        <div class="yaprak" {@attach egil(6)}>
          <AltigramCizimi cizgiler={agYeri === "donusen" && ag.donusen ? donusenCizgiler(cizgiler as Cizgi[]) : (cizgiler as Cizgi[])} genislik={196} vurgu={typeof agYeri === "number" ? agYeri : null} kur={ilkAcilis} />
        </div>
        <span class="paralar"><Nesne tur="iching" /></span>
        <div class="altigram-ad" {@attach sigdir("b", "small")}>
          <b><span class="hanzi">{altigramSimgesi(ag.no)}</span> {ag.no}. {t(ag.ad)}</b>
          {#if ag.donusen}<small>{t("Changing to {0}. {1}", ag.donusen.no, t(ag.donusen.ad))}</small>{/if}
        </div>
      </div>
    {:else if el}
      <div class="yaprak el" {@attach egil(6)}><ElCizimi vurgu={elBolgesi(yer)} boyut={208} sol={adim?.parca?.sol ?? adimlar[0]?.parca?.sol} cizil={ilkAcilis} /></div>
    {:else if fincan && foto}
      {@render baski()}
    {:else if tabakta && adlar.length}
      <div class="tabak">
        <Nesne tur={tur === "cay" ? "tabak2" : "tabak"} />
        {#each adlar.slice(0, TABAK) as a, i (a.i)}{@render adDugmesi(a, `etiketli y${i}`, i)}{/each}
      </div>
    {:else if tur === "harita" && k}
      <div class="cark"><HaritaCarki harita={k.harita} vurgu={haritaNoktalari(yer)} /></div>
    {:else if taslar.length}
      <div class={["taslar", `n${taslar.length}`]}>
        {#each taslar as x, i (x.sayi)}
          <!-- Bölümlerin adları altta da yazar; taş yalnız parmakla dokunulan kısayoldur. -->
          <button class={["tas", { parlak: adimSayilari.includes(Number(x.sayi)), sonuk: adimSayilari.length > 0 && !adimSayilari.includes(Number(x.sayi)) }]} style:--sira={i} tabindex="-1" aria-hidden="true" disabled={x.i < 0} onclick={() => sec(x.i)}><Nesne tur="sayi" sayi={x.sayi} /></button>
        {/each}
      </div>
    {:else if tur}
      <div class={["tek-nesne", tur]}><Nesne tur={tur as "kahve"} canli /></div>
    {/if}
  </div>

  {#if adlar.length && !(tabakta && adlar.length <= TABAK)}
    <div class="adlar" role="group" aria-label={adlar[0].sembol ? t("Symbols") : t("Your reading")} bind:this={adSirasi}>
      {#each tabakta ? adlar.slice(TABAK) : adlar as a, i (a.i)}{@render adDugmesi(a, "cip", i)}{/each}
    </div>
  {/if}

  {#if adim || oz || sembol !== null}
    <section class="kagit" aria-label={t("Your reading")} tabindex="-1" bind:this={kagit}>
      {#if tamami}
        <YorumMetni {tur} {bolumler} {cizgiler} {foto} />
      {:else if adim}
        {const p = $derived(adim.parca)}
        {const ust = $derived(p?.anlam ?? p?.baslik ?? (adim.konu ? null : adim.ad))}
        {#key no}
          <div class="sayfa">
            {#if oz}<button class="ikon-dugme kapat" aria-label={t("Close")} onclick={kapat}><Simge ad="kapat" boyut={18} /></button>{/if}
            {#if adim.konu}<p class="konu">{t("You asked")} <q><bdi>{adim.konu}</bdi></q></p>{/if}
            <div class="bas">
              {#if fincan && foto && p?.kutu}<SekilKesiti {foto} kutu={p.kutu} boyut={72} />{/if}
              <div>
                {#if p?.anlam && p.baslik}<p class="kunye">{p.baslik}</p>{/if}
                {#if ust}<h2 class="h2" tabindex="-1" bind:this={baslik}>{ust}</h2>{/if}
              </div>
            </div>
            {#if p && !fincan && !el}<Dayanaklar etiketler={bolumEtiketleri(tur, p, cizgiler)} />{/if}
            <div class="metin">
              {#each adim.bas as x, i (i)}<p>{x}</p>{/each}
              {#if p}<p>{p.metin}</p>{/if}
              {#each adim.son as x, i (i)}<p class="kapanis">{x}</p>{/each}
            </div>
          </div>
        {/key}
      {:else}
        <div class="sayfa oz">
          {#if sembol !== null && semboller[sembol]}
            <h2 class="h2">{semboller[sembol].ad}</h2>
            {#if semboller[sembol].anlam}<p class="metin">{semboller[sembol].anlam}</p>{/if}
          {/if}
          {#if oz}
            <figure>
              <blockquote class={{ uzun: oz.length > 110 }}>{oz}</blockquote>
              {#if imza}<figcaption>{#if rehber}<RehberYuzu {rehber} boyut={34} />{/if}{imza}</figcaption>{/if}
            </figure>
          {/if}
          {#if ozetAcilir}<div class="ozet"><Acilir baslik={t("Summary")}><p class="metin">{ozet}</p></Acilir></div>{/if}
        </div>
      {/if}
      {#if adimlar.length}
        <div class="alt-satir">
          {#if bolumler.length > 1}
            <button class="bag" aria-expanded={tamami} onclick={tamaminiAc}>{tamami ? t("Show less") : t("Read it all")}</button>
          {/if}
          {#if !tamami && adimlar[no === null ? 0 : no + 1]}
            <button class="dugme ikincil" onclick={() => sec(no === null ? 0 : no + 1, true)}>{t("Next: {0}", adimlar[no === null ? 0 : no + 1].ad)}</button>
          {/if}
        </div>
      {/if}
    </section>
  {/if}

  <!-- Kartların, paraların fotoğrafı: üstte çizimleri zaten durduğu için kâğıdın altında, küçük. -->
  {#if foto && !fincan}<div class="ek-foto">{@render baski()}</div>{/if}
</div>

<style>
.sonuc-masasi {
  display: grid;
  gap: 1.25rem;
  margin-top: 1rem;
  scroll-margin-top: 0.5rem;
}

.sonuc-masasi > :global(*) {
  min-width: 0;
}

.sahne {
  display: grid;
  justify-items: center;
}

/* Beyaz kenarlı baskı: masada hafif eğik durur. Fotoğrafın tamamı görünür, işaretler onun yüzdesiyle yerleşir. */
.baski {
  width: fit-content;
  max-width: 100%;
  padding: 0.625rem 0.625rem 2rem;
  border-radius: 2px;
  background: var(--levha-isik);
  box-shadow: var(--yuksek-golge);
  rotate: -1.6deg;
}

.resim {
  position: relative;
}

.resim img {
  max-height: min(calc(var(--ekran) * 0.44), 25rem);
  background: var(--kamera);
}

/* Açık bölümün şekli halka içinde kalır; numarası halkanın kenarına çekilir, şeklin üstünü örtmez. */
.halka {
  position: absolute;
  box-sizing: content-box;
  margin: -0.625rem;
  padding: 0.625rem;
  border: 2.5px solid var(--gok-altin);
  border-radius: 50%;
  box-shadow: var(--halka-golge);
  animation: halka 420ms var(--egri) backwards;
  pointer-events: none;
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
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  background: var(--levha-isik);
  box-shadow: var(--kart-golge);
  color: var(--levha-yazi);
  font-size: 0.9375rem;
  font-style: normal;
  font-weight: 720;
  line-height: 1;
}

.igne.ilk i {
  animation: belirir 360ms var(--egri) calc(420ms + var(--sira) * 170ms) backwards;
}

.igne.sec {
  z-index: 1;
  margin: -34px 0 0 -34px;
}

.igne.sec i {
  background: var(--marka-isik);
  color: var(--ters);
}

.ek-foto {
  display: grid;
  justify-items: center;
}

.ek-foto .resim img {
  max-height: 14rem;
}

/* Bölümlerin adları tek sırada, yana kaydırılır; kenarda kesilen ad sıranın sürdüğünü gösterir. */
.adlar {
  position: relative;
  display: flex;
  gap: 0.5rem;
  margin: -0.25rem calc(var(--kenar) * -1) -0.5rem;
  padding: 0.25rem var(--kenar) 0.875rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.adlar::before,
.adlar::after {
  flex: 1 0 0;
  margin-inline: -0.25rem;
  content: "";
}

.adlar .cip {
  flex: none;
  max-width: 74vw;
}

.adlar .isaret {
  font-weight: 760;
}

/* Açılım: kartlar masaya yan yana dizilir, okunan kart öne kalkar. */
.kartlar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-start;
  gap: 0.75rem 0.625rem;
  width: 100%;
  padding-top: 0.75rem;
}

.kart-yeri {
  flex: 0 1 auto;
  width: min(9rem, calc((100% - 1.25rem) / 3));
  min-width: 0;
  transition: transform 300ms var(--egri);
}

.kart-yeri:nth-child(3n + 1):not(:only-child) {
  rotate: -1.8deg;
}

.kart-yeri:nth-child(3n + 2) {
  margin-top: -0.625rem;
}

.kart-yeri:nth-child(3n) {
  rotate: 1.8deg;
}

.tek .kart-yeri {
  width: min(13rem, 62%);
}

.kart-yeri:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.tutulan {
  display: block;
}

.tutulan > :global(.kart.orta) {
  width: 100%;
}

.kart-yeri.parlak {
  z-index: 1;
  transform: translateY(-0.5rem) scale(1.06);
}

.kart-yeri :global(.govde) {
  transition: opacity 300ms ease;
}

.kart-yeri :global(.yuz),
.kart-yeri :global(.sirt) {
  box-shadow: var(--kart-kalin);
}

.kart-yeri.sonuk :global(.govde) {
  opacity: 0.62;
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
  padding: 1.75rem 2rem;
  border-radius: 2px;
  background: var(--levha-isik);
  box-shadow: var(--yuksek-golge);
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
  padding: 1.25rem 2.25rem;
  rotate: -1.5deg;
}

.altigram {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1.25rem;
  width: 100%;
}

.altigram .yaprak {
  margin-inline-end: 3rem;
  rotate: -1.4deg;
}

/* Atılan paralar çizim kâğıdının köşesindedir. */
.paralar {
  position: absolute;
  top: 6.75rem;
  inset-inline-end: max(0rem, calc(50% - 11.5rem));
  width: 7rem;
  pointer-events: none;
}

.altigram-ad {
  display: grid;
  gap: 0.25rem;
  width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
  text-align: center;
}

.hanzi {
  font-weight: 450;
}

.altigram-ad b {
  font-size: 1.5rem;
  font-weight: 680;
  font-stretch: 91%;
  line-height: 1.15;
  letter-spacing: -0.015em;
}

.altigram-ad small {
  color: var(--ikincil);
  line-height: 1.35;
}

/* Fotoğrafı olmayan fincan: şekillerin adları tabağa bırakılmış kâğıt etiketlerdir. */
.tabak {
  position: relative;
  width: min(100%, 22rem);
}

.etiketli {
  position: absolute;
  max-width: 46%;
  padding: 0.5rem 0.875rem;
  border-radius: 3px;
  background: var(--levha-isik);
  box-shadow: var(--kart-golge);
  color: var(--levha-yazi);
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  translate: -50% -50%;
}

.ilk .etiketli {
  animation: belirir 380ms var(--egri) calc(300ms + var(--sira) * 160ms) backwards;
}

.etiketli.sec {
  background: var(--marka-isik);
  color: var(--ters);
}

.y0 {
  top: 28%;
  left: 40%;
  rotate: -4deg;
}

.y1 {
  top: 50%;
  left: 64%;
  rotate: 3deg;
}

.y2 {
  top: 66%;
  left: 33%;
  rotate: -2deg;
}

.y3 {
  top: 20%;
  left: 72%;
  rotate: 5deg;
}

.y4 {
  top: 47%;
  left: 20%;
  rotate: 2deg;
}

.y5 {
  top: 78%;
  left: 66%;
  rotate: -3deg;
}

.cark {
  width: min(100%, 21rem);
}

.cark :global(svg) {
  width: 100%;
  height: auto;
}

/* Sayı taşları: ilki büyük, ötekiler önünde. */
.taslar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: center;
  gap: 0 0.25rem;
}

.tas {
  flex: none;
  width: 5.25rem;
  transition:
    transform 300ms var(--egri),
    opacity 300ms ease;
}

.tas:first-child {
  width: 10.5rem;
}

.n4 .tas,
.n5 .tas {
  width: 4.25rem;
}

.n4 .tas:first-child,
.n5 .tas:first-child {
  flex: 0 0 44%;
  margin-inline: 28%;
}

.ilk .tas {
  animation: belirir 380ms var(--egri) calc(180ms + var(--sira) * 150ms) backwards;
}

.tas.parlak {
  transform: translateY(-0.5rem) scale(1.06);
}

.tas.sonuk {
  opacity: 0.55;
}

.tek-nesne {
  width: min(78%, 19rem);
}

.tek-nesne.el,
.tek-nesne.cay {
  width: min(56%, 14rem);
}

/* Yorum kâğıdı */
.kagit {
  position: relative;
  padding: 1.5rem 1.25rem 1rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.kagit:focus {
  outline: none;
}

.sayfa {
  display: grid;
  gap: 0.75rem;
  animation: acilir 340ms var(--egri) backwards;
}

.bas {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding-inline-end: 2.25rem;
}

.bas > div {
  min-width: 0;
}

.h2 {
  font-size: clamp(1.5rem, 6.4vw, 2rem);
}

.h2:focus-visible {
  outline-offset: 6px;
}

.h2:focus:not(:focus-visible) {
  outline: none;
}

.kapat {
  position: absolute;
  top: 0.5rem;
  inset-inline-end: 0.375rem;
  color: var(--ikincil);
}

.kunye {
  margin-bottom: 0.1875rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 620;
  line-height: 1.3;
}

.konu {
  padding-inline-end: 2.25rem;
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
  white-space: pre-line;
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

/* Öz cümle: ekranın en büyük yazısı. */
blockquote {
  font-size: clamp(1.5rem, 7vw, 2.125rem);
  font-weight: 620;
  font-stretch: 90%;
  line-height: 1.16;
  letter-spacing: -0.02em;
  text-wrap: balance;
  -webkit-user-select: text;
  user-select: text;
}

blockquote.uzun {
  font-size: clamp(1.25rem, 5.6vw, 1.625rem);
  line-height: 1.24;
}

figcaption {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-top: 1rem;
  color: var(--ikincil);
  font-weight: 640;
}

.ozet {
  margin-top: 0.25rem;
  border-top: 1px solid var(--cizgi);
}

.oz > .h2 + .metin + figure,
.oz > .h2 + figure {
  padding-top: 1rem;
  border-top: 1px solid var(--cizgi);
}

.alt-satir {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--cizgi);
}

.sayfa:has(> .ozet) + .alt-satir {
  margin-top: 0;
}

.alt-satir .dugme {
  flex: 1 1 10rem;
  min-height: 3rem;
  padding: 0.625rem 1rem;
}

.alt-satir .bag {
  color: var(--murekkep);
}

@keyframes belirir {
  from {
    opacity: 0;
    transform: translateY(-14px) scale(1.25);
  }
}

@keyframes halka {
  from {
    opacity: 0;
    transform: scale(1.7);
  }
}

@keyframes acilir {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

@media (max-width: 350px) {
  .altigram .yaprak {
    margin-inline-end: 2rem;
    padding: 1.25rem 1.5rem;
  }

  .paralar {
    width: 6rem;
  }
}
</style>
