<script lang="ts">
  import { t, tb } from "../dil/dil";
  // Kendi desenin: desenin fotoğrafından şefin ders verebileceği adımlar. Fotoğraflar telefonda
  // küçültülüp okumaya gider ve saklanmaz; okunan tarif "Tariflerim"e kaydedilir.
  import { onDestroy } from "svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import { dersBaslat, desenOku, desenOnayli, desenOnayVer, durum, geri, git, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { malzemeOku, type Tarif } from "../icerik/tipler";
  import { miktarYaz } from "../icerik/olcu";

  const EN_COK = 3;
  type Secili = { dosya: File; adres: string };

  let secili = $state<Secili[]>([]);
  let hal = $state<"sec" | "okunuyor" | "bitti">("sec");
  let hata = $state("");
  let sonuc = $state<{ tarif: Tarif; belirsiz: string[] } | null>(null);
  let kameraGirdi = $state<HTMLInputElement>();
  let galeriGirdi = $state<HTMLInputElement>();
  let riza = $state(false);
  const onayli = $derived(desenOnayli());

  const hak = $derived(durum.desen);
  const hakBitti = $derived(!!hak && (hak.kalan ?? 0) <= 0);
  const planYazi = $derived(hak?.plan === "abone" ? t("Şef ve Baş Şef planlarında") : t("Baş Şef planında"));
  const iki = (x: number) => String(x).padStart(2, "0");

  function ekle(e: Event) {
    const g = e.currentTarget as HTMLInputElement;
    const dosyalar = Array.from(g.files ?? []);
    g.value = "";
    hata = "";
    for (const f of dosyalar) {
      if (secili.length >= EN_COK) {
        hata = t("En çok {0} fotoğraf ekleyebilirsin.", EN_COK);
        break;
      }
      secili.push({ dosya: f, adres: URL.createObjectURL(f) });
    }
  }

  function cikar(i: number) {
    URL.revokeObjectURL(secili[i].adres);
    secili.splice(i, 1);
    hata = "";
  }

  function temizle() {
    for (const s of secili) URL.revokeObjectURL(s.adres);
    secili = [];
  }

  async function oku() {
    if (!secili.length || hal === "okunuyor") return;
    if (!onayli) {
      if (!riza) return;
      desenOnayVer();
    }
    hal = "okunuyor";
    hata = "";
    const r = await desenOku(secili.map((s) => s.dosya));
    if (r.ok) {
      sonuc = { tarif: r.tarif, belirsiz: r.belirsiz };
      hal = "bitti";
      temizle();
      window.scrollTo(0, 0);
    } else {
      hata = r.neden;
      hal = "sec";
    }
  }

  onDestroy(temizle);
</script>

<div class="ekran desen">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Kendi tarifin")}</span>
  </header>

  {#if hal === "bitti" && sonuc}
    {const p = $derived(sonuc.tarif)}
    <section class="bas">
      <span class="etiket">{t("Okundu · {0} adım", p.adimlar.length)}{#if p.seviye}{" · "}{t(p.seviye)}{/if}</span>
      <h1 class="h1">{p.baslik}</h1>
      {#if p.alt}<p>{p.alt}</p>{/if}
    </section>

    {#if sonuc.belirsiz.length}
      <section class="not">
        <b>{t("Emin olmadığım yerler")}</b>
        <ul>
          {#each sonuc.belirsiz as b}<li>{b}</li>{/each}
        </ul>
        <small>{t("Pişirirken şefe söyleyebilirsin; elindeki tarife güvenir.")}</small>
      </section>
    {/if}

    {#if p.malzemeler.length}
      <section class="bolum">
        <h2 class="h3">{t("Malzemeler")}</h2>
        <ul class="malzeme">
          {#each p.malzemeler.map(malzemeOku) as m}<li>{[miktarYaz(m), m.ad, m.not].filter(Boolean).join(" ")}</li>{/each}
        </ul>
      </section>
    {/if}

    <section class="bolum">
      <h2 class="h3">{t("Adımlar")}</h2>
      <ol class="adimlar">
        {#each p.adimlar as a, i}
          <li>
            <span class="no mono">{iki(i + 1)}</span>
            <span class="yazi"><b>{a.baslik}</b>{a.anlatim}</span>
            <span class="hedef mono">{a.hedef ?? ""}</span>
          </li>
        {/each}
      </ol>
    </section>

    <div class="alt-alan">
      <button class="dugme" onclick={() => dersBaslat(p)}>{t("Şefle pişir")}<Simge ad="ileri" boyut={24} /></button>
      <button class="dugme ince" onclick={() => git("tarif", p)}>{t("Tarife bak")}</button>
      <small>{t("Tarifin \"Tariflerim\" bölümüne kaydedildi.")}</small>
    </div>
  {:else if hal === "okunuyor"}
    <section class="okunuyor" role="status">
      {#if secili[0]}<img src={secili[0].adres} alt="" />{/if}
      <div class="cubuk" aria-hidden="true"><span></span></div>
      <h1 class="h2">{t("Tarifin okunuyor")}</h1>
      <p>{t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.")}</p>
    </section>
  {:else}
    <section class="bas">
      <h1 class="h1">{t("Tarifini getir")}</h1>
      <p>{t("Yemek kitabındaki, defterindeki ya da internetteki tarifin fotoğrafını çek. Şef tarifi adımlara ayırır, sonra o tarifi seninle pişirir.")}</p>
    </section>

    {#if hakBitti && hak}
      <section class="not">
        {#if hak.sinirsiz}
          <b>{t("Bugünlük tarif okuma hakkın doldu.")}</b>
          <small>{t("Yarın yeniden okutabilirsin. Kaydettiğin tariflerle pişirmeye devam edebilirsin.")}</small>
        {:else}
          <b>{t("Deneme tarif okuma hakkını kullandın.")}</b>
          <small>{t("Tarif okuma {0} her gün açık. Kaydettiğin tariflerle pişirmeye devam edebilirsin.", planYazi)}</small>
        {/if}
      </section>
    {:else}
      <section class="bolum">
        <div class="fotolar">
          {#each secili as s, i (s.adres)}
            <div class="foto">
              <img src={s.adres} alt={t("{0}. sayfa", i + 1)} />
              <button class="cikar" onclick={() => cikar(i)} aria-label={t("{0}. fotoğrafı çıkar", i + 1)}><Simge ad="kapat" boyut={16} kalinlik={2.2} /></button>
            </div>
          {/each}
          {#if secili.length && secili.length < EN_COK}
            <button class="foto ekle" onclick={() => galeriGirdi?.click()} aria-label={t("Sayfa ekle")}>
              <Simge ad="foto" boyut={24} />
              <span>{t("Sayfa ekle")}</span>
            </button>
          {/if}
        </div>
        <ul class="ipucu mono">
          <li>{t("Sayfanın tamamı görünsün")}</li>
          <li>{t("Yazılar net ve düz olsun, ışık önden gelsin")}</li>
          <li>{t("Tarif birkaç sayfaysa hepsini ekle (en çok {0})", EN_COK)}</li>
        </ul>
        {#if hak}
          <p class="hak">
            {hak.sinirsiz ? t("Bugün {0} tarif daha okutabilirsin.", hak.kalan ?? 0) : t("Deneme hakkın: {0} tarif.", hak.kalan ?? 0)}
          </p>
        {/if}
      </section>
    {/if}

    <div class="alt-alan">
      {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
      {#if hakBitti}
        {#if hak && !hak.sinirsiz && satisMumkun()}
          <button class="dugme" onclick={() => git("abonelik")}>{t("Planlara bak")}<Simge ad="ileri" boyut={24} /></button>
        {/if}
        <button class="dugme ince" onclick={() => git("mutfak")}>{t("Mutfağa dön")}</button>
      {:else if secili.length}
        {#if !onayli}
          <OnayKutusu bind:checked={riza}> {@html tb("Tarif fotoğraflarımın adımları çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum. Fotoğraflar saklanmaz.")} <button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>{t("Aydınlatma metni")}</button>
          </OnayKutusu>
        {/if}
        <button class="dugme" disabled={!onayli && !riza} onclick={oku}>{t("Desenimi oku")}<Simge ad="ileri" boyut={24} /></button>
        <button class="dugme ince" onclick={temizle}>{t("Fotoğrafları temizle")}</button>
      {:else}
        <button class="dugme" onclick={() => kameraGirdi?.click()}>{t("Fotoğraf çek")}<Simge ad="foto" boyut={24} /></button>
        <button class="dugme ince" onclick={() => galeriGirdi?.click()}>{t("Galeriden seç")}</button>
      {/if}
    </div>
  {/if}

  <input bind:this={kameraGirdi} type="file" accept="image/*" capture="environment" hidden onchange={ekle} />
  <input bind:this={galeriGirdi} type="file" accept="image/*" multiple hidden onchange={ekle} />
</div>

<style>
  .geri {
    margin-inline-start: -12px;
  }
  .bas {
    padding: 12px var(--kenar) 0;
  }
  .bas .etiket {
    display: block;
    margin-bottom: 10px;
  }
  .bas p {
    margin-top: 12px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .bolum {
    padding: 24px var(--kenar) 0;
  }
  .bolum .h3 {
    padding-bottom: 6px;
  }
  .not {
    margin: 20px var(--kenar) 0;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
  }
  .not b {
    display: block;
    font-weight: 650;
  }
  .not ul {
    margin: 8px 0 0 18px;
    list-style: disc;
  }
  .not li + li {
    margin-top: 4px;
  }
  .not small {
    display: block;
    margin-top: 8px;
    font-size: 14px;
  }
  .fotolar {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }
  .foto {
    position: relative;
    aspect-ratio: 3 / 4;
    border-radius: 6px;
    overflow: hidden;
    background: var(--beyaz);
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }
  .foto img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cikar {
    position: absolute;
    top: 6px;
    inset-inline-end: 6px;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 16px;
    background: var(--murekkep);
    color: var(--beyaz);
  }
  .ekle {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--ikincil);
    font-size: 13px;
  }
  .ipucu {
    margin-top: 16px;
    font-size: 11.5px;
    color: var(--ikincil);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  .ipucu li {
    padding: 9px 0;
    border-top: 1px solid var(--cizgi);
  }
  .hak {
    margin-top: 14px;
    font-size: 15px;
    color: var(--ikincil);
  }
  .bag {
    display: inline;
    font-weight: 600;
  }
  .alt-alan :global(.kutu) {
    border-top: 0;
    padding-top: 0;
  }
  .hata {
    margin-bottom: 10px;
    color: var(--tehlike);
    font-size: 15px;
  }
  .alt-alan small {
    display: block;
    margin-top: 4px;
    text-align: center;
    font-size: 13px;
    color: var(--ikincil);
  }
  .okunuyor {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 var(--kenar) calc(40px + var(--alt));
  }
  .okunuyor img {
    width: 46%;
    aspect-ratio: 3 / 4;
    object-fit: cover;
    border-radius: 6px;
    opacity: 0.85;
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }
  .okunuyor .h2 {
    margin-top: 18px;
  }
  .okunuyor p {
    margin-top: 10px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .cubuk {
    position: relative;
    height: 3px;
    margin-top: 22px;
    overflow: hidden;
    background: var(--cizgi);
  }
  .cubuk span {
    position: absolute;
    inset: 0 auto 0 0;
    width: 34%;
    background: var(--murekkep);
    animation: kay 1.4s var(--egri) infinite;
  }
  @keyframes kay {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(300%);
    }
  }
  .malzeme li {
    padding: 10px 0;
    border-top: 1px solid var(--cizgi);
    font-size: 16px;
  }
  .adimlar li {
    display: grid;
    grid-template-columns: 34px 1fr auto;
    gap: 10px;
    padding: 12px 0;
    border-top: 1px solid var(--cizgi);
  }
  .adimlar .no {
    font-size: 13px;
    font-weight: 600;
    color: var(--vurgu-yazi);
    padding-top: 2px;
  }
  .adimlar .yazi {
    font-size: 15px;
    color: var(--ikincil);
  }
  .adimlar .yazi b {
    display: block;
    margin-bottom: 3px;
    font-size: 16px;
    font-weight: 620;
    color: var(--murekkep);
  }
  .adimlar .hedef {
    font-size: 12px;
    color: var(--ikincil);
    padding-top: 3px;
  }
</style>
