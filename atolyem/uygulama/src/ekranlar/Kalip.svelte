<script lang="ts">
  // 2.1 Ölçüden kalıp: ölçülerini gir, kalıp telefonda çizilir; A4 ya da Letter sayfalara bölünmüş PDF'i bas, sonra
  // hocayla dik. Ölçüler ve çizim telefonda kalır; "Hocayla dik" sunucuya yalnız ölçüleri ve dikiş adımlarına giren
  // sayıları gönderir (yapay zekâ yok), sunucu adımları yazar ve ders o tarifle açılır.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { MARKA, YEREL, t, tn } from "../cekirdek/dil";
  import { bildir, geri, git, kalipHatirla, kalipProjesi, kayit, ui } from "../cekirdek/uygulama.svelte";
  import { gorselPaylas, titres } from "../cekirdek/platform";
  import { KALIP_TURLERI, INC, kalipOzeti, kalipTanimi, kalipYap, olcuYaz, varsayilanOlculer, yol, type Birim, type KalipTuru, type OlcuTanimi } from "../icerik/kalip";
  import { kalipKapak, kalipPdf, onizlemeDuzeni, sayfaPlani, type KagitBoyu } from "../icerik/kalipSayfa";

  const ABD = YEREL === "en-US";
  const ilk = ui.kalip;
  let tur = $state<KalipTuru | null>(ilk?.tur ?? null);
  let birim = $state<Birim>(ilk?.birim ?? kayit.kalip?.birim ?? (ABD ? "in" : "cm"));
  let kagit = $state<KagitBoyu>(ilk?.kagit ?? kayit.kalip?.kagit ?? (ABD ? "Letter" : "A4"));
  /** Kutulardaki yazılar, seçili birimde. Boş kutu örnek ölçüyle çizilir ama PDF ve ders için bütün ölçüler gerekir. */
  let girdi = $state<Record<string, string>>({});
  let mesgul = $state<"" | "pdf" | "kayit">("");
  let hata = $state("");
  let cizimEn = $state(0);

  const sayiYaz = (v: number) => v.toLocaleString(YEREL, { maximumFractionDigits: 2, useGrouping: false });
  /** Santimden kutu yazısı: santim 0,5'e, inç 1/4'e yuvarlanır. */
  const kutuya = (cm: number, b: Birim) => sayiYaz(b === "in" ? Math.round((cm / INC) * 4) / 4 : Math.round(cm * 2) / 2);
  const oku = (s: string | undefined): number | null => {
    const v = parseFloat(String(s ?? "").trim().replace(",", "."));
    return Number.isFinite(v) && v > 0 ? v : null;
  };

  function turSec(yeni: KalipTuru, olculer?: Record<string, number>) {
    tur = yeni;
    hata = "";
    const kayitli = olculer ?? kayit.kalip?.olculer?.[yeni];
    girdi = Object.fromEntries(kalipTanimi(yeni).olculer.map((o) => [o.id, kayitli?.[o.id] ? kutuya(kayitli[o.id], birim) : ""]));
    window.scrollTo(0, 0);
  }
  if (ilk?.tur) turSec(ilk.tur, ilk.olculer);

  function birimSec(b: Birim) {
    if (b === birim) return;
    // Girilen ölçüler yeni birime çevrilir.
    for (const id of Object.keys(girdi)) {
      const v = oku(girdi[id]);
      if (v != null) girdi[id] = kutuya(birim === "in" ? v * INC : v, b);
    }
    birim = b;
  }

  const tanim = $derived(tur ? kalipTanimi(tur) : null);
  /** Her ölçünün santim değeri ve hatası: boş, sınır dışı ya da geçerli. */
  const alanlar = $derived(
    (tanim?.olculer ?? []).map((o) => {
      const v = oku(girdi[o.id]);
      const cm = v == null ? null : birim === "in" ? v * INC : v;
      const disinda = cm != null && (cm < o.min - 0.25 || cm > o.max + 0.25);
      return { o, cm, disinda };
    }),
  );
  const eksik = $derived(alanlar.filter((a) => a.cm == null).length);
  const hatali = $derived(alanlar.some((a) => a.disinda));
  const hazir = $derived(!!tur && !eksik && !hatali);
  /** Çizim: girilmemiş ya da sınır dışı ölçüde örnek ölçü kullanılır (yalnız önizleme için). */
  const kalip = $derived.by(() => {
    if (!tur) return null;
    const v = varsayilanOlculer(tur);
    for (const a of alanlar) if (a.cm != null && !a.disinda) v[a.o.id] = a.cm;
    return kalipYap(tur, v);
  });
  const duzen = $derived(kalip ? onizlemeDuzeni(kalip) : null);
  const plan = $derived(kalip ? sayfaPlani(kalip, kagit, { birim, yerel: YEREL }) : null);
  const ENCOK_BOY = 280;
  /** Ekrandaki ölçek (piksel / cm): çizim kutuya ve en çok 280 piksel yüksekliğe sığar. */
  const pxCm = $derived(duzen && cizimEn ? Math.min(cizimEn / duzen.en, ENCOK_BOY / duzen.boy) : 0);
  const cetvel = $derived(birim === "in" ? { cm: 4 * INC, yazi: "4 in" } : { cm: 10, yazi: "10 cm" });
  const aralik = (o: OlcuTanimi) => `${olcuYaz(o.min, birim, YEREL).replace(/ (cm|in)$/, "")}–${olcuYaz(o.max, birim, YEREL)}`;
  const DOSYA: Record<KalipTuru, string> = { kese: "kese", etek: "etek", tisort: "tisort" };
  const DOSYA_EN: Record<KalipTuru, string> = { kese: "drawstring-bag", etek: "skirt", tisort: "t-shirt" };

  function ozetAl() {
    const olculer = Object.fromEntries(alanlar.map((a) => [a.o.id, Math.round((a.cm ?? 0) * 10) / 10]));
    kalipHatirla(tur!, olculer, birim, kagit);
    return kalipYap(tur!, olculer);
  }

  async function pdfAl() {
    if (!hazir || mesgul) return;
    mesgul = "pdf";
    hata = "";
    try {
      const k = ozetAl();
      const blob = await kalipPdf(k, kagit, birim, YEREL, MARKA);
      const ad = YEREL === "tr-TR" ? `atolyem-${DOSYA[k.tur]}-kalibi.pdf` : `my-workshop-${DOSYA_EN[k.tur]}-pattern.pdf`;
      const s = await gorselPaylas(blob, ad, `${MARKA} · ${k.ad}`);
      if (s === "olmadi") hata = t("PDF paylaşılamadı. Bir daha dener misin?");
      else if (s !== "vazgecildi") bildir(t("Basarken ölçeği %100 ya da Gerçek boyut seç."), 5000);
    } catch {
      hata = t("PDF hazırlanamadı. Bir daha dener misin?");
    }
    mesgul = "";
  }

  async function hocaylaDik() {
    if (!hazir || mesgul) return;
    mesgul = "kayit";
    hata = "";
    const k = ozetAl();
    const r = await kalipProjesi(kalipOzeti(k, birim, kagit), kalipKapak(k));
    mesgul = "";
    if (!r.ok) return void (hata = r.neden);
    titres("basari");
    git("proje", r.proje);
  }
</script>

<div class="ekran kalip">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={() => (tur && !ilk?.tur ? ((tur = null), (hata = "")) : geri())} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Ölçüden kalıp")}</span>
  </header>

  {#if !tur}
    <section class="bas">
      <h1 class="h1">{t("Ölçünle kalıp çıkar")}</h1>
      <p>{t("Ölçülerini gir, kalıbın sana göre çizilsin. Evdeki yazıcıdan sayfa sayfa bas, birleştir, kes ve hocayla dik.")}</p>
    </section>
    <section class="bolum">
      {#each KALIP_TURLERI as k}
        {const d = $derived(kalipTanimi(k))}
        <button class="satir tur" onclick={() => turSec(k)}>
          <span class="tur-simge" aria-hidden="true"><Simge ad="kalip" boyut={22} /></span>
          <span class="tur-yazi"><b>{d.ad}</b><small>{d.alt}</small></span>
          <span class="mono seviye">{d.seviye}</span>
          <Simge ad="sag" boyut={18} />
        </button>
      {/each}
      <p class="dipnot">{t("Ölçüler ve kalıp telefonunda kalır.")}</p>
    </section>
  {:else if tanim && kalip}
    <section class="bas">
      <span class="etiket">{tanim.seviye} · {tanim.kumas}</span>
      <h1 class="h1">{tanim.ad}</h1>
      <p>{tanim.alt}</p>
    </section>

    <section class="bolum">
      <div class="bolum-bas">
        <h2 class="h3">{t("Ölçülerin")}</h2>
        <div class="segment kucuk" role="group" aria-label={t("Birim")}>
          <button class={{ secili: birim === "cm" }} aria-pressed={birim === "cm"} onclick={() => birimSec("cm")}>cm</button>
          <button class={{ secili: birim === "in" }} aria-pressed={birim === "in"} onclick={() => birimSec("in")}>in</button>
        </div>
      </div>
      {#each alanlar as a (a.o.id)}
        <label class={["olcu", { hatali: a.disinda }]}>
          <span class="olcu-yazi">
            <b>{a.o.ad}</b>
            <small>{a.o.ipucu}</small>
            <small class="mono aralik">{a.disinda ? t("{aralik} arası olmalı", { aralik: aralik(a.o) }) : aralik(a.o)}</small>
          </span>
          <span class="kutu">
            <input
              type="text"
              inputmode="decimal"
              autocomplete="off"
              enterkeyhint="next"
              placeholder={kutuya(a.o.varsayilan, birim)}
              bind:value={girdi[a.o.id]}
              aria-invalid={a.disinda}
            />
            <span class="mono birim">{birim}</span>
          </span>
        </label>
      {/each}
      <p class="dipnot"><Simge ad="mezura" boyut={16} /> {t("Mezurayı sıkmadan, ince bir giysinin üstünden ölç.")}</p>
    </section>

    <section class="bolum">
      <div class="bolum-bas">
        <h2 class="h3">{t("Kalıbın")}</h2>
        <span>{eksik ? t("Örnek ölçüyle") : t("Senin ölçünle")}</span>
      </div>
      <div class="cizim" bind:clientWidth={cizimEn}>
        {#if duzen && pxCm}
          <svg width={duzen.en * pxCm} height={duzen.boy * pxCm} viewBox="0 0 {duzen.en} {duzen.boy}" role="img" aria-label={t("Kalıp parçaları")}>
            {#each duzen.parcalar as q (q.parca.id)}
              <g transform="translate({q.x} {q.y})">
                <path class="kesim" d={yol(q.parca.kesimNoktalar)} />
                <path class="dikis" d={yol(q.parca.dikisNoktalar)} />
                {#if q.parca.kat}<line class="kat" x1="0" y1={q.parca.kutu.y0} x2="0" y2={q.parca.kutu.y1} />{/if}
              </g>
            {/each}
          </svg>
          <div class="cetvel"><span style:width="{cetvel.cm * pxCm}px"></span><small class="mono">{cetvel.yazi}</small></div>
        {/if}
      </div>
      <ul class="parcalar">
        {#each kalip.parcalar as p (p.id)}
          <li>
            <b>{p.ad}</b>
            <span>{p.kat ? tn(p.adet, "{n} adet kes, kumaş katına") : tn(p.adet, "{n} adet kes")}</span>
            {#if p.dikdortgen}<small>{t("Kâğıt gerekmez, kumaşa çiz:")} {olcuYaz(p.dikdortgen.en, birim, YEREL)} × {olcuYaz(p.dikdortgen.boy, birim, YEREL)}</small>{/if}
          </li>
        {/each}
      </ul>
    </section>

    <section class="bolum">
      <h2 class="h3 alt-cizgi">{t("Malzeme")}</h2>
      <ul class="malzeme">
        <li><span>{t("Kumaş")}</span><b class="mono">{olcuYaz(kalip.kumas.boy, birim, YEREL)}</b><small>{t("{en} enli", { en: olcuYaz(kalip.kumas.en, birim, YEREL) })} · {tanim.kumas}</small></li>
        {#each kalip.ozet as o}
          <li><span>{o.ad}</span><b class="mono">{olcuYaz(o.cm, birim, YEREL)}{o.adet ? ` × ${o.adet}` : ""}</b></li>
        {/each}
      </ul>
      {#if kalip.uyarilar.length}
        <div class="not" role="note">
          {#each kalip.uyarilar as u}<p>{u}</p>{/each}
        </div>
      {/if}
    </section>

    <section class="bolum son">
      <div class="bolum-bas">
        <h2 class="h3">{t("Kâğıt")}</h2>
        <span>{plan?.karolar.length ? tn(plan.karolar.length + 1, "{n} sayfa") : t("Tek sayfa")}</span>
      </div>
      <div class="segment" role="group" aria-label={t("Kâğıt")}>
        <button class={{ secili: kagit === "A4" }} aria-pressed={kagit === "A4"} onclick={() => (kagit = "A4")}>A4</button>
        <button class={{ secili: kagit === "Letter" }} aria-pressed={kagit === "Letter"} onclick={() => (kagit = "Letter")}>Letter</button>
      </div>
      <p class="dipnot">{t("İlk sayfadaki deneme karesini ölç: doğruysa kalıp gerçek boyutta basılmıştır.")}</p>
    </section>

    <div class="alt-alan">
      {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
      {#if !hazir}
        <p class="durum">{hatali ? t("Kırmızı ölçüleri düzelt.") : tn(eksik, "{n} ölçü daha gir.")}</p>
      {/if}
      <button class="dugme" disabled={!hazir || !!mesgul} onclick={pdfAl}>
        {mesgul === "pdf" ? t("PDF hazırlanıyor…") : t("Kalıbı PDF olarak al")}<Simge ad="paylas" boyut={22} />
      </button>
      <button class="dugme ikincil" disabled={!hazir || !!mesgul} onclick={hocaylaDik}>
        {mesgul === "kayit" ? t("Hazırlanıyor…") : t("Hocayla dik")}<Simge ad="ileri" boyut={22} />
      </button>
    </div>
  {/if}
</div>

<style>
  .geri {
    margin-left: -11px;
  }

  .bas {
    padding: 15px var(--kenar) 0;
  }

  .bas .etiket {
    display: block;
    margin-bottom: 10px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .bas p {
    margin-top: 11px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.47;
  }

  .bolum {
    padding: 26px var(--kenar) 0;
  }

  .bolum.son {
    padding-bottom: 24px;
  }

  .bolum-bas {
    margin-bottom: 4px;
  }

  .alt-cizgi {
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
  }

  .tur-simge {
    width: 40px;
    height: 40px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 8px;
    background: var(--alan);
  }

  .tur-yazi {
    flex: 1;
  }

  .tur-yazi b {
    display: block;
    font-weight: 650;
  }

  .seviye {
    flex: none;
    color: var(--ikincil);
    font-size: 12px;
  }

  .satir.tur:last-of-type {
    border-bottom: 1px solid var(--cizgi);
  }

  .dipnot {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .segment.kucuk {
    flex: none;
    padding: 2px;
  }

  .segment.kucuk button {
    min-height: 34px;
    min-width: 46px;
    padding: 0 10px;
    font-family: var(--mono);
    font-size: 13px;
  }

  .olcu {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 13px 0;
    border-bottom: 1px solid var(--cizgi);
  }

  .olcu-yazi {
    flex: 1;
    min-width: 0;
  }

  .olcu-yazi b {
    display: block;
    font-size: 16.5px;
    font-weight: 650;
  }

  .olcu-yazi small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .olcu-yazi .aralik {
    font-size: 12px;
  }

  .olcu.hatali .aralik {
    color: var(--tehlike);
  }

  .kutu {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .kutu input {
    width: 84px;
    min-height: 48px;
    padding: 8px 10px;
    border: 1.25px solid var(--cizgi-guclu);
    border-radius: 8px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--mono);
    font-size: 18px;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .kutu input::placeholder {
    color: var(--soluk);
  }

  .olcu.hatali input {
    border-color: var(--tehlike);
    box-shadow: inset 0 0 0 1px var(--tehlike);
  }

  .birim {
    width: 22px;
    color: var(--ikincil);
    font-size: 13px;
  }

  .cizim {
    margin-top: 14px;
    padding: 18px 0 10px;
    background: var(--kareli-kagit), var(--beyaz);
    border: 1px solid var(--cizgi);
    border-radius: var(--foto-kose);
    display: flex;
    flex-direction: column;
    align-items: center;
    min-height: 120px;
  }

  .cizim svg {
    display: block;
    overflow: visible;
  }

  .cizim .kesim {
    fill: var(--beyaz);
    stroke: var(--murekkep);
    stroke-width: 1.6px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .cizim .dikis {
    fill: none;
    stroke: var(--marka);
    stroke-width: 1px;
    stroke-dasharray: 4 3;
    vector-effect: non-scaling-stroke;
  }

  .cizim .kat {
    stroke: var(--marka);
    stroke-width: 2.4px;
    vector-effect: non-scaling-stroke;
  }

  .cetvel {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 14px 0 0 14px;
  }

  .cetvel span {
    height: 4px;
    background: var(--murekkep);
  }

  .cetvel small {
    color: var(--ikincil);
    font-size: 11.5px;
  }

  .parcalar,
  .malzeme {
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .parcalar li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 10px;
    padding: 9px 0;
    border-bottom: 1px solid var(--cizgi);
    font-size: 15.5px;
  }

  .parcalar li span {
    color: var(--ikincil);
  }

  .parcalar small,
  .malzeme small {
    flex-basis: 100%;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .malzeme li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    column-gap: 12px;
    padding: 11px 0;
    border-bottom: 1px solid var(--cizgi);
    font-size: 15.5px;
  }

  .malzeme b {
    font-size: 15px;
  }

  .not {
    margin-top: 16px;
    padding: 12px 14px;
    border-left: 3px solid var(--uyari);
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
    line-height: 1.45;
  }

  .not p + p {
    margin-top: 6px;
  }

  .alt-alan .hata {
    margin-bottom: 10px;
    color: var(--tehlike);
    font-size: 15px;
    line-height: 1.4;
  }

  .alt-alan .durum {
    margin-bottom: 10px;
    color: var(--ikincil);
    font-size: 14.5px;
    text-align: center;
  }

  .alt-alan .dugme + .dugme {
    margin-top: 8px;
  }
</style>
