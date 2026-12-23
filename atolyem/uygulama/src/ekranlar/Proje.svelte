<script lang="ts">
  import { INGILIZCE, seviyeAdi, t, tn } from "../cekirdek/dil";
  import { onMount } from "svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import IsikliUrun from "../tasarim/bilesenler/IsikliUrun.svelte";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import ProjeIpi from "../tasarim/bilesenler/ProjeIpi.svelte";
  import Yumak from "../tasarim/bilesenler/Yumak.svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import PikselIzgara from "../tasarim/bilesenler/PikselIzgara.svelte";
  import { atolyeAdi, bildir, dersBaslat, desenKaldir, geri, ilerlemeOku, ilerlemeSifirla, kaydedildiMi, kaydetDegistir, paylasimAc, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { okurkenAcik } from "../cekirdek/platform";
  import { hafizaOku, sozAl } from "../cekirdek/hafiza";
  import { sonDers } from "../cekirdek/yardimci";
  import { hedefSayisi } from "../icerik/sema";
  import { pikselGorunum } from "../icerik/piksel";
  import { turAdi, type Proje } from "../icerik/tipler";

  const p = $derived(ui.proje as Proje);
  const il = $derived(ilerlemeOku(p.id));
  const n = $derived(p.adimlar.length);
  // Açık temada ipin son bölümü karşı kıyıya döner.
  const donus = $derived(n - Math.min(4, Math.floor(n / 2)));
  const bitti = $derived(il.tamam.length >= n);
  const basladi = $derived(il.tamam.length > 0 || il.adim > 0);
  const tur = $derived(
    p.desen
      ? [p.kaynak === "piksel" ? t("Ütü boncuğu deseni") : p.kaynak === "foto" ? t("Fotoğraftan") : t("Kendi desenin"), p.kaynak ? atolyeAdi(p) : turAdi(p)].filter(Boolean).join(" · ")
      : turAdi(p) || atolyeAdi(p),
  );
  const desen = $derived(pikselGorunum(p.piksel, INGILIZCE));
  const kayitli = $derived(kaydedildiMi(p.id));
  const kapak = $derived(p.desen ? kareAl(p.id) : null);
  const bilgiler = $derived([tur, seviyeAdi(p.seviye), p.sure_dk && t("{n} dk", { n: p.sure_dk }), tn(n, "{n} adım")].filter(Boolean));
  let malzemeAcik = $state(false);

  // 2.0: hoca hafızası. Son dersten kalan yer, sayaç (örgüde) ve hocanın son notu ya da sözü.
  const hafiza = $derived(hafizaOku(p.id));
  const kaldigin = $derived.by(() => {
    if (!hafiza || bitti) return null;
    const yer = [t("{n}. adım", { n: il.adim + 1 })];
    const sy = hafiza.sayac;
    if (sy && sy.adim === il.adim && (!p.atolye || p.atolye === "orgu")) {
      if (typeof sy.sira === "number") yer.push(t("{n}. sıra", { n: sy.sira }));
      if (typeof sy.ilmek === "number") yer.push(tn(sy.ilmek, "{n} ilmek"));
    }
    const son = hafiza.satirlar.at(-1);
    return { zaman: sonDers(hafiza.t), yer: yer.join(" · "), soz: hafiza.not ?? (son ? sozAl(son) : null) };
  });

  onMount(okurkenAcik);

  let acik = $state<number | null>(null);
  // Son ilmeklerden biri açıldığında anlatımın yanına ürün sıkışmasın.
  const urunAltta = $derived(n < 4 || (acik !== null && acik >= n - 3));
  let sifirOnay = $state(false);
  let sifirZ = 0;

  function sifirla() {
    if (!sifirOnay) {
      sifirOnay = true;
      clearTimeout(sifirZ);
      sifirZ = window.setTimeout(() => (sifirOnay = false), 4000);
      return;
    }
    sifirOnay = false;
    ilerlemeSifirla(p);
    bildir(t("İlerleme sıfırlandı. Baştan başlıyorsun."));
  }

  let silOnay = $state(false);
  let silZ = 0;
  function desenSil() {
    if (!silOnay) {
      silOnay = true;
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 4000);
      return;
    }
    silOnay = false;
    desenKaldir(p);
  }

  function basla() {
    if (bitti) ilerlemeSifirla(p);
    dersBaslat(p);
  }
</script>

<div class="ekran proje">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <h1 class="h1">{p.baslik}</h1>
    {#if !p.desen}
      <button class="ikon-dugme kaydet" onclick={() => kaydetDegistir(p)} aria-pressed={kayitli} aria-label={kayitli ? t("Kaydedildi") : t("Kaydet")}>
        <Simge ad={kayitli ? "kaydedildi" : "kaydet"} />
      </button>
    {/if}
  </header>
  <div class="meta">
    {#each bilgiler as bilgi}<span>{bilgi}</span>{/each}
  </div>

  {#if kaldigin}
    <section class="kaldigin">
      <h2 class="h3">{t("Kaldığın yer")} <span>{kaldigin.zaman}</span></h2>
      <p>{kaldigin.yer}</p>
      {#if kaldigin.soz}<p class="soz">“{kaldigin.soz}”</p>{/if}
      <small>{t("Hoca kaldığın yeri hatırlıyor; derse oradan başlar.")}</small>
    </section>
  {/if}

  {#if desen}
    <section class="piksel">
      <h2 class="h3">{t("Desen")}</h2>
      <PikselIzgara px={desen} />
    </section>
  {/if}

  <section class={["yol", { urunAltta }]} aria-label={t("Adımlar")}>
    <div class="ilerleme">
      <span class="top"><Yumak /></span>
      <div class="sayac">
        {t("{tamam} / {n} bitti", { tamam: il.tamam.length, n })}
        <Ilerleme toplam={n} tamam={il.tamam} />
      </div>
      {#if p.malzemeler?.length}
        <button class="dugme ikincil malzemeler" aria-haspopup="dialog" onclick={() => malzemeAcik = true}>{t("Malzemeler")}</button>
      {/if}
    </div>
    {#each p.adimlar as a, i}
      {const tamam = $derived(il.tamam.includes(i))}
      {const hedef = $derived(hedefSayisi(a.hedef))}
      <div class={["durak", { cift: i % 2, donus: i === donus, ters: i >= donus, son: !urunAltta && i >= n - 3 }]}>
        <button
          class={["adim", { tamam, simdi: i === il.adim && !bitti && basladi }]}
          aria-expanded={acik === i}
          onclick={() => (acik = acik === i ? null : i)}
        >
          <span class="no">{i + 1}</span>
          <span class="ad">{a.baslik}</span>
          {#if tamam}<Simge ad="tamam" boyut={19} kalinlik={2.5} />{/if}
          {#if hedef !== null}<span class="hedef">{hedef}</span>{/if}
        </button>
        {#if acik === i}
          <div class="anlatim">
            {#if a.hedef}<b>{t("Hedef: {hedef}", { hedef: a.hedef })}</b>{/if}
            <p>{a.anlatim}</p>
          </div>
        {/if}
      </div>
    {/each}
    <div class="urun"><IsikliUrun proje={p} kare={kapak} /></div>
    <ProjeIpi />
  </section>

  <div class="alt-alan">
    <button class="dugme" onclick={basla}>
      {bitti ? t("Yeniden yap") : basladi ? t("{n}. adımdan devam et", { n: il.adim + 1 }) : t("Canlı derse başla")}
    </button>
    {#if bitti}
      <button class="dugme ince" onclick={() => paylasimAc(p)}>{t("İşini paylaş")}</button>
    {/if}
    <small>{t("Telefonu bir bardağa yasla. Ellerin ve işin görünsün, ışık önden gelsin.")}</small>
  </div>

  <div class="ekler">
    {#if p.alt}<p>{p.alt}</p>{/if}
    {#if basladi}
      <button class={["dugme ince sifirla", { uyari: sifirOnay }]} onclick={sifirla}>
        {sifirOnay ? t("İlerleme silinecek. Emin misin? Tekrar dokun") : t("Baştan başla")}
      </button>
    {/if}
    {#if p.desen}
      <button class={["dugme ince sifirla", { uyari: silOnay }]} onclick={desenSil}>
        {silOnay ? t("Desen ve ilerlemesi silinecek. Emin misin? Tekrar dokun") : t("Deseni sil")}
      </button>
    {/if}
  </div>
</div>

{#if malzemeAcik}
  <Yaprak baslik={t("Malzemeler")} kapat={() => malzemeAcik = false}>
    <ul class="malzeme">
      {#each p.malzemeler as m}<li>{m}</li>{/each}
    </ul>
  </Yaprak>
{/if}

<style>
  .ust-cubuk {
    display: grid;
    grid-template-columns: 43px minmax(0, 1fr) 43px;
    gap: 4px;
  }

  h1 { text-align: center; }
  .kaydet[aria-pressed="true"] { color: var(--vurgu-yazi); background: var(--vurgu-zemin); }
  .meta {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    padding: 0 var(--kenar);
    gap: 0 10px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 25px;
    overflow-wrap: anywhere;
  }
  .meta span + span::before {
    content: "";
    display: inline-block;
    width: 4px;
    height: 4px;
    margin: 0 10px 3px 0;
    border-radius: 50%;
    background: var(--soluk);
  }

  .kaldigin, .piksel {
    margin: 14px var(--kenar);
    padding: 16px;
    border-radius: var(--foto-kose);
    background: var(--alan);
    font-size: 16px;
  }
  .kaldigin h2 { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px; }
  .kaldigin p, .kaldigin small { display: block; margin-top: 7px; }
  .kaldigin span, .kaldigin small, .ekler, .alt-alan small {
    font: 600 14px/1.4 var(--govde);
    color: var(--ikincil);
  }
  .soz { padding-left: 10px; border-left: 2px solid var(--vurgu-yazi); }
  .piksel { width: min(420px, 90%); align-self: center; }
  .piksel h2 { margin-bottom: 10px; }

  .yol {
    --cap: 32px;
    --urun: clamp(90px, 29vw, 142px);
    position: relative;
    isolation: isolate;
    margin: 3px var(--kenar) 0;
    padding-bottom: 20px;
  }
  .ilerleme {
    display: grid;
    grid-template-columns: clamp(60px, 20.25vw, 79px) minmax(0, 1fr) auto;
    align-items: center;
    gap: clamp(6px, 3.2vw, 16px);
    margin-bottom: 3px;
  }
  .sayac {
    font-size: 18px;
    line-height: 28px;
    font-weight: 800;
    letter-spacing: -.5px;
    overflow-wrap: anywhere;
  }
  .sayac :global(svg) { margin-top: 5px; }
  .dugme.malzemeler {
    width: clamp(104px, 33.6vw, 131px);
    min-height: 47px;
    padding: 8px;
    font-size: 15px;
  }
  .malzeme { list-style: none; }
  .malzeme li {
    padding: 15px 0;
    border-bottom: 1px solid var(--cizgi);
    overflow-wrap: anywhere;
  }

  .durak { padding-left: 10px; }
  .durak.cift { padding-left: 32px; }
  .durak.son { padding-right: var(--urun); }
  .durak.son .adim { gap: 8px; }
  .yol.urunAltta { padding-bottom: calc(var(--urun) + 12px); }
  .adim {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 44px;
    padding-block: 5px;
    text-align: left;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -.35px;
    line-height: 1.45;
  }
  .no {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--cap);
    height: var(--cap);
    border-radius: 50%;
    border: 2px solid var(--dugum-kenar);
    background: var(--dugum);
    color: var(--dugum-yazi);
    font: 600 16px/1 var(--baslik);
    box-shadow: 0 3px 8px var(--ip-golge);
  }
  .tamam .no {
    background: var(--dugum-dolu);
    border-color: var(--dugum-dolu-kenar);
    color: var(--dugum-dolu-yazi);
  }
  .adim :global(svg), .simdi, .adim[aria-expanded="true"] { color: var(--dugum-secili); }
  .simdi .no { box-shadow: 0 0 0 3px var(--kagit), 0 0 0 5px var(--dugum-secili); }
  .hedef {
    flex: none;
    margin-inline-start: auto;
    color: var(--ikincil);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .anlatim {
    margin: 4px 0 12px calc(var(--cap) + 12px);
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  .anlatim b { display: block; margin-bottom: 4px; color: var(--murekkep); }
  .urun {
    position: absolute;
    bottom: 6px;
    right: -8px;
    width: var(--urun);
    aspect-ratio: 1;
    border-radius: var(--foto-kose);
    pointer-events: none;
  }
  .alt-alan {
    margin-top: 0;
    padding-top: 6px;
    padding-bottom: max(12px, var(--alt));
    box-shadow: none;
  }
  .alt-alan small { display: block; margin-top: 9px; text-align: center; }
  .ekler { padding: 0 var(--kenar) calc(14px + var(--alt)); text-align: center; }
  .ekler p { padding: 14px 0 4px; border-top: 1px solid var(--cizgi); }
  .dugme.uyari { color: var(--tehlike); }

  @media (prefers-color-scheme: light) {
    .yol { --cap: 40px; --urun: clamp(94px, 32vw, 164px); }
    .adim { min-height: 58px; font-size: 16px; }
    .no { font-size: 20px; }
    .durak.donus { margin-top: 32px; }
    .durak.ters { padding: 0 10px 0 0; }
    .durak.ters.cift { padding-right: clamp(24px, 8vw, 32px); padding-left: 0; }
    .durak.ters.son { padding-left: var(--urun); }
    .durak.son:not(.ters) { padding-right: 0; }
    .ters .adim { flex-direction: row-reverse; text-align: right; }
    .ters .hedef { margin: 0 auto 0 0; }
    .ters .anlatim { margin-inline: 0 calc(var(--cap) + 12px); }
    .urun { right: auto; left: -8px; }
  }
  @media (max-width: 359px) {
    .ilerleme { gap: 6px; }
    .sayac { font-size: 15px; }
    .dugme.malzemeler { font-size: 14px; }
    .durak.cift { padding-left: 24px; }
    .adim { gap: 8px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .adim[aria-expanded="true"] .no, .kaydet[aria-pressed="true"] :global(svg) {
      animation: minik-sicrayis .42s ease-in-out;
    }
  }
</style>
