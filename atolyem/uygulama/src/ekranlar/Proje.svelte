<script lang="ts">
  import { INGILIZCE, seviyeAdi, t, tn } from "../cekirdek/dil";
  // Proje: tarif bir şema gibi okunur. Adım, hedef ilmek sayısı, nerede kaldığın.
  import { onMount } from "svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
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
  const bitti = $derived(il.tamam.length >= n);
  const basladi = $derived(il.tamam.length > 0 || il.adim > 0);
  const tur = $derived(
    p.desen
      ? [p.kaynak === "piksel" ? t("Ütü boncuğu deseni") : p.kaynak === "foto" ? t("Fotoğraftan") : t("Kendi desenin"), p.kaynak ? atolyeAdi(p) : turAdi(p)].filter(Boolean).join(" · ")
      : [atolyeAdi(p), turAdi(p)].filter(Boolean).join(" · "),
  );
  const desen = $derived(pikselGorunum(p.piksel, INGILIZCE));
  const kayitli = $derived(kaydedildiMi(p.id));
  const kapak = $derived(p.desen ? kareAl(p.id) : null);
  const iki = (x: number) => String(x).padStart(2, "0");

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
    <span class="etiket">{tur}</span>
    {#if !p.desen}
      <button class="ikon-dugme kaydet" onclick={() => kaydetDegistir(p)} aria-pressed={kayitli} aria-label={kayitli ? t("Kaydedildi") : t("Kaydet")}>
        <Simge ad={kayitli ? "kaydedildi" : "kaydet"} />
      </button>
    {/if}
  </header>

  <div class="foto"><ProjeGorsel proje={p} kare={kapak} konum="48% 42%" /></div>

  <section class="bas">
    <h1 class="h1">{p.baslik}</h1>
    {#if p.alt}<p>{p.alt}</p>{/if}
    <div class="meta">
      {#if p.seviye}<div><span class="etiket">{t("Seviye")}</span><b>{seviyeAdi(p.seviye)}</b></div>{/if}
      <div><span class="etiket">{tn(n, "Adım")}</span><b>{n}</b></div>
      {#if p.sure_dk}<div><span class="etiket">{t("Süre")}</span><b>~{t("{n} dk", { n: p.sure_dk })}</b></div>{/if}
    </div>
  </section>

  {#if kaldigin}
    <section class="bolum kaldigin">
      <h2 class="h3 bas-satir">{t("Kaldığın yer")} <span>{kaldigin.zaman}</span></h2>
      <p class="yer">{kaldigin.yer}</p>
      {#if kaldigin.soz}<p class="soz">“{kaldigin.soz}”</p>{/if}
      <small>{t("Hoca kaldığın yeri hatırlıyor; derse oradan başlar.")}</small>
    </section>
  {/if}

  {#if desen}
    <section class="bolum">
      <h2 class="h3">{t("Desen")}</h2>
      <div class="piksel"><PikselIzgara px={desen} /></div>
    </section>
  {/if}

  {#if p.malzemeler?.length}
    <section class="bolum">
      <h2 class="h3">{t("Malzemeler")}</h2>
      <ul class="malzeme">
        {#each p.malzemeler as m}<li>{m}</li>{/each}
      </ul>
    </section>
  {/if}

  <section class="bolum">
    <h2 class="h3 bas-satir">{t("Adımlar")} <span>{t("{tamam} / {n} bitti", { tamam: il.tamam.length, n })}</span></h2>
    {#each p.adimlar as a, i}
      {const tamam = $derived(il.tamam.includes(i))}
      <button
        class={["adim", { tamam, simdi: i === il.adim && !bitti && basladi }]}
        aria-expanded={acik === i}
        onclick={() => (acik = acik === i ? null : i)}
      >
        <span class="no mono">{#if tamam}<Simge ad="tamam" boyut={15} kalinlik={2.4} />{:else}{iki(i + 1)}{/if}</span>
        <span class="ad">{a.baslik}</span>
        <span class="hedef mono">{hedefSayisi(a.hedef) ?? ""}</span>
      </button>
      {#if acik === i}
        <div class="anlatim">
          {#if a.hedef}<span class="etiket">{t("Hedef: {hedef}", { hedef: a.hedef })}</span>{/if}
          <p>{a.anlatim}</p>
        </div>
      {/if}
    {/each}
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
  </section>

  <div class="alt-alan">
    <button class="dugme" onclick={basla}>
      {bitti ? t("Yeniden yap") : basladi ? t("{n}. adımdan devam et", { n: il.adim + 1 }) : t("Derse başla")}<Simge ad="ileri" boyut={24} />
    </button>
    {#if bitti}
      <button class="dugme ince" onclick={() => paylasimAc(p)}>{t("İşini paylaş")}</button>
    {/if}
    <small>{t("Telefonu bir bardağa yasla. Ellerin ve işin görünsün, ışık önden gelsin.")}</small>
  </div>
</div>

<style>
  .geri {
    margin-left: -11px;
  }

  .ust-cubuk > .etiket {
    flex: 1;
  }

  .kaydet {
    margin-right: -10px;
  }

  .piksel {
    max-width: 420px;
    margin-top: 12px;
  }

  .foto {
    height: clamp(160px, 24dvh, 222px);
    flex: none;
    margin: 3px var(--kenar) 0;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .bas {
    padding: 17px var(--kenar) 0;
  }

  .bas .h1 {
    font-stretch: 72%;
  }

  .bas p {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.4;
  }

  .meta {
    display: flex;
    align-items: stretch;
    margin-top: 17px;
    border-top: 1px solid var(--murekkep);
    border-bottom: 1px solid var(--cizgi);
  }

  .meta div {
    flex: 1;
    /* Eşit sütunlar; "Intermediate" gibi uzun bir değer sığmazsa o sütun genişler, sözcük bölünmez. */
    min-width: min-content;
    padding: 10px 8px 12px 0;
  }

  .meta div + div {
    padding-left: 13px;
    border-left: 1px solid var(--cizgi);
  }

  .meta div:last-child {
    padding-right: 0;
  }

  .meta .etiket {
    display: block;
    font-size: 11.5px;
  }

  .meta b {
    display: block;
    margin-top: 4px;
    font-size: 20px;
    font-weight: 710;
    font-stretch: 87%;
    line-height: 1.2;
    letter-spacing: -0.012em;
    font-variant-numeric: tabular-nums;
    overflow-wrap: break-word;
  }

  .bolum {
    padding: 23px var(--kenar) 0;
  }

  .bolum:last-of-type {
    padding-bottom: 22px;
  }

  .bolum h2 {
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
  }

  .bas-satir {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .bas-satir span {
    flex: none;
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0;
  }

  .kaldigin .yer {
    margin-top: 11px;
    font-size: 17px;
    font-weight: 650;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
  }

  .kaldigin .soz {
    display: -webkit-box;
    margin-top: 9px;
    padding-left: 12px;
    border-left: 2px solid var(--vurgu-yazi);
    overflow: hidden;
    font-size: 16px;
    line-height: 1.42;
    overflow-wrap: anywhere;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }

  .kaldigin small {
    display: block;
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.4;
  }

  .malzeme {
    list-style: none;
  }

  .malzeme li {
    position: relative;
    padding: 10px 0 10px 20px;
    font-size: 16px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .malzeme li + li {
    border-top: 1px solid var(--cizgi);
  }

  .malzeme li::before {
    content: "";
    position: absolute;
    left: 2px;
    top: 17px;
    width: 7px;
    height: 10px;
    border: 1.5px solid var(--vurgu-yazi);
    border-radius: 50%;
    transform: rotate(35deg);
  }

  .adim {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 10px;
    width: 100%;
    min-height: 50px;
    padding: 13px 0;
    border-top: 1px solid var(--cizgi);
    color: var(--murekkep);
    font-size: 16.5px;
    font-weight: 490;
    line-height: 1.38;
    text-align: left;
    transition: transform var(--hizli) var(--egri);
  }

  .bas-satir + .adim {
    border-top: 0;
  }

  .adim:active {
    background: var(--dokunus);
    transform: scale(0.993);
  }

  .ad {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .no {
    position: relative;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
  }

  .no :global(svg) {
    display: inline-block;
    vertical-align: -2px;
    color: var(--murekkep);
  }

  .adim.tamam {
    color: var(--ikincil);
  }

  .adim.simdi {
    color: var(--murekkep);
    font-weight: 700;
  }

  .adim.simdi .no {
    color: var(--murekkep);
    font-weight: 750;
  }

  .adim.simdi .no::after {
    content: "";
    position: absolute;
    bottom: -4px;
    left: 0;
    width: 17px;
    border-bottom: 3px solid var(--vurgu);
  }

  .adim[aria-expanded="true"] .ad {
    font-weight: 680;
  }

  .hedef {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
    text-align: right;
  }

  .adim.simdi .hedef {
    color: var(--murekkep);
    font-weight: 650;
  }

  .anlatim {
    position: relative;
    padding: 0 0 17px 40px;
  }

  .anlatim::before {
    content: "";
    position: absolute;
    top: 1px;
    bottom: 18px;
    left: 8px;
    width: 2px;
    background: var(--vurgu);
  }

  .anlatim .etiket {
    display: block;
    margin-bottom: 6px;
    font-size: 12.5px;
    text-transform: none;
    letter-spacing: 0;
  }

  .anlatim p {
    font-size: 16px;
    line-height: 1.5;
  }

  .sifirla {
    margin-top: 6px;
    min-height: 48px;
    border-top: 1px solid var(--cizgi);
    border-radius: 0;
  }

  .sifirla.uyari {
    color: var(--tehlike);
    font-weight: 650;
  }

  .alt-alan small {
    display: block;
    margin-top: 9px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
  }

  @media (max-width: 359px) {
    .meta div + div {
      padding-left: 8px;
    }

    .meta b {
      font-size: 18px;
    }

    .adim {
      grid-template-columns: 26px minmax(0, 1fr) auto;
      gap: 8px;
      font-size: 16px;
    }

    .anlatim {
      padding-left: 34px;
    }

    .foto {
      height: clamp(144px, 23dvh, 180px);
    }
  }
</style>
