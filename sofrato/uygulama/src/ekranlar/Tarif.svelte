<script lang="ts">
  // Tarif: tarif bir şema gibi okunur. Adım, hedef ilmek sayısı, nerede kaldığın.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import { bildir, dersBaslat, desenKaldir, geri, ilerlemeOku, ilerlemeSifirla, paylasimAc, ui } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { malzemeOku, type Tarif } from "../icerik/tipler";
  import { miktarYaz } from "../icerik/olcu";

  const p = $derived(ui.tarif as Tarif);
  const il = $derived(ilerlemeOku(p.id));
  const n = $derived(p.adimlar.length);
  const bitti = $derived(il.tamam.length >= n);
  const basladi = $derived(il.tamam.length > 0 || il.adim > 0);
  const tur = $derived(p.desen ? "Kendi tarifin" : (p.seviye ?? ""));
  const kapak = $derived(p.desen ? kareAl(p.id) : null);
  const iki = (x: number) => String(x).padStart(2, "0");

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
    bildir("İlerleme sıfırlandı. Baştan başlıyorsun.");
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

<div class="ekran tarif">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label="Geri"><Simge ad="geri" /></button>
    <span class="etiket">{tur}</span>
  </header>

  <div class="foto"><TarifGorsel tarif={p} kare={kapak} konum="48% 42%" /></div>

  <section class="bas">
    <h1 class="h1">{p.baslik}</h1>
    {#if p.alt}<p>{p.alt}</p>{/if}
    <div class="meta">
      {#if p.seviye}<div><span class="etiket">Seviye</span><b>{p.seviye}</b></div>{/if}
      <div><span class="etiket">Adım</span><b>{n}</b></div>
      {#if p.sure_dk}<div><span class="etiket">Süre</span><b>~{p.sure_dk} dk</b></div>{/if}
    </div>
  </section>

  {#if p.malzemeler?.length}
    <section class="bolum">
      <h2 class="h3">Malzemeler</h2>
      <ul class="malzeme">
        {#each p.malzemeler.map(malzemeOku) as m}<li>{[miktarYaz(m), m.ad, m.not].filter(Boolean).join(" ")}</li>{/each}
      </ul>
    </section>
  {/if}

  <section class="bolum">
    <h2 class="h3 bas-satir">Adımlar <span>{il.tamam.length} / {n} bitti</span></h2>
    {#each p.adimlar as a, i}
      {const tamam = $derived(il.tamam.includes(i))}
      <button
        class={["adim", { tamam, simdi: i === il.adim && !bitti && basladi }]}
        aria-expanded={acik === i}
        onclick={() => (acik = acik === i ? null : i)}
      >
        <span class="no mono">{#if tamam}<Simge ad="tamam" boyut={15} kalinlik={2.4} />{:else}{iki(i + 1)}{/if}</span>
        <span class="ad">{a.baslik}</span>
        <span class="hedef mono">{a.hedef ?? ""}</span>
      </button>
      {#if acik === i}
        <div class="anlatim">
          {#if a.hedef}<span class="etiket">Hedef: {a.hedef}</span>{/if}
          <p>{a.anlatim}</p>
        </div>
      {/if}
    {/each}
    {#if basladi}
      <button class={["dugme ince sifirla", { uyari: sifirOnay }]} onclick={sifirla}>
        {sifirOnay ? "İlerleme silinecek. Emin misin? Tekrar dokun" : "Baştan başla"}
      </button>
    {/if}
    {#if p.desen}
      <button class={["dugme ince sifirla", { uyari: silOnay }]} onclick={desenSil}>
        {silOnay ? "Desen ve ilerlemesi silinecek. Emin misin? Tekrar dokun" : "Deseni sil"}
      </button>
    {/if}
  </section>

  <div class="alt-alan">
    <button class="dugme" onclick={basla}>
      {bitti ? "Yeniden yap" : basladi ? `${il.adim + 1}. adımdan devam et` : "Derse başla"}<Simge ad="ileri" boyut={24} />
    </button>
    {#if bitti}
      <button class="dugme ince" onclick={() => paylasimAc(p)}>İşini paylaş</button>
    {/if}
    <small>Telefonu bir bardağa yasla. Ellerin ve işin görünsün, ışık önden gelsin.</small>
  </div>
</div>

<style>
  .geri {
    margin-left: -12px;
  }
  .foto {
    height: min(206px, 26dvh);
    flex: none;
  }
  .bas {
    padding: 20px var(--kenar) 0;
  }
  .bas p {
    margin-top: 8px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .meta {
    display: flex;
    margin-top: 14px;
    border-top: 1px solid var(--murekkep);
    border-bottom: 1px solid var(--cizgi);
  }
  .meta div {
    flex: 1;
    padding: 9px 0 10px;
  }
  .meta div + div {
    padding-left: 12px;
    border-left: 1px solid var(--cizgi);
  }
  .meta .etiket {
    font-size: 11px;
  }
  .meta b {
    display: block;
    margin-top: 3px;
    font-size: 17px;
    font-weight: 650;
  }
  .bolum {
    padding: 24px var(--kenar) 0;
  }
  .bolum:last-of-type {
    padding-bottom: 24px;
  }
  .bolum h2 {
    margin-bottom: 6px;
  }
  .bas-satir {
    display: flex;
    justify-content: space-between;
  }
  .bas-satir span {
    font-weight: 400;
    color: var(--ikincil);
  }
  .malzeme {
    list-style: none;
  }
  .malzeme li {
    position: relative;
    padding: 9px 0 9px 18px;
    border-top: 1px solid var(--cizgi);
    font-size: 16px;
  }
  .malzeme li::before {
    content: "";
    position: absolute;
    left: 2px;
    top: 17px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--vurgu);
  }
  .adim {
    display: grid;
    grid-template-columns: 30px 1fr auto;
    gap: 10px;
    align-items: baseline;
    width: 100%;
    padding: 11px 0;
    border-top: 1px solid var(--cizgi);
    font-size: 16px;
    text-align: left;
    transition: opacity var(--hizli) var(--egri);
  }
  .adim:active {
    opacity: 0.6;
  }
  .no {
    font-size: 12px;
    color: var(--soluk);
  }
  .no :global(svg) {
    display: inline;
    vertical-align: -2px;
    color: var(--murekkep);
  }
  .adim.tamam {
    color: var(--ikincil);
  }
  .adim.simdi {
    font-weight: 650;
  }
  .adim.simdi .no {
    color: var(--vurgu-yazi);
    font-weight: 700;
  }
  .hedef {
    font-size: 11.5px;
    color: var(--ikincil);
  }
  .anlatim {
    padding: 0 0 14px 40px;
  }
  .anlatim .etiket {
    display: block;
    margin-bottom: 6px;
    text-transform: none;
  }
  .anlatim p {
    font-size: 15.5px;
    line-height: 1.45;
  }
  .sifirla {
    margin-top: 6px;
    border-top: 1px solid var(--cizgi);
    border-radius: 0;
  }
  .sifirla.uyari {
    color: var(--tehlike);
  }
  .alt-alan small {
    display: block;
    margin-top: 9px;
    text-align: center;
    font-size: 12px;
    color: var(--ikincil);
  }
</style>
