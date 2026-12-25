<script lang="ts">
  // Telli çalgının sapı (akor şekliyle aynı duruş: eşik üstte, kalın tel solda): alıştırmadaki her notanın teli ve yeri,
  // yanında notanın adı, yeri ve sol elde hangi parmak. Çalarken (örnek, birlikte, sen çal) o anki notanın yeri ve teli
  // yanar, sıradaki yer sarı halkayla belli olur. Bir noktaya dokununca sesi çalar. Notayı bulurken sarı çubuk parmağın
  // şimdiki yerini gösterir.
  import { t } from "../../dil/dil";
  import { telAdi } from "../../icerik/katalog";
  import type { NotaIsareti } from "../../muzik/degerlendir";
  import Simge from "./Simge.svelte";
  import type { Enstruman } from "../../icerik/tipler";
  import { adCevir, notaAdi, type Adlandirma } from "../../muzik/nota";
  import ElResmi from "./ElResmi.svelte";
  import { ayniYer, perdeler, sapOrani, sapTuru, sonPerde, yerMidi, yerYazisi, type Konum } from "../../muzik/sap";

  type Props = {
    enst: Enstruman;
    ad: Adlandirma;
    /** Alıştırmadaki notaların yerleri (muzik/sap.ts); aynı yer bir kez çizilir. */
    yerler: (Konum | null)[];
    /** O an çalınan yerler (imleç); birden çoksa teller birlikte çalınır. */
    etkin?: Konum[] | null;
    isaretler?: NotaIsareti[];
    /** Her yeni notada artar: halka yeniden yayılır. */
    vurusNo?: number;
    /** Sıradaki yer: parmak önceden hazırlansın. */
    sonraki?: Konum | null;
    /** Aranan yer (notayı bul): adı ve parmağı baştan yazar. */
    hedef?: Konum | null;
    /** Telefonun şu an duyduğu yer (notayı bul); perde kesirli olabilir. */
    duyulan?: { tel: number; perde: number; tamam: boolean } | null;
    solak?: boolean;
    /** Dokunulan yerin sesini çalar (yoksa dokunma kapalı). */
    cal?: (midi: number) => void;
    /** Telefon dinlerken dokunma kapalı (ses ölçüme karışmasın). */
    kilitli?: boolean;
  };

  let { enst, ad, yerler, isaretler, etkin = null, vurusNo = 0, sonraki = null, hedef = null, duyulan = null, solak = false, cal, kilitli = false }: Props = $props();

  const akort = $derived(enst.akortlar?.[0]);
  const tur = $derived(sapTuru(enst) ?? "perdeli");
  const n = $derived(akort?.teller.length ?? 0);
  /** Telleri adıyla anılan çalgı (bağlama: alt, orta, üst tel). */
  const adli = $derived(!!akort?.adlar);
  /** Her sırada iki tel (bağlamanın tel grupları, mandolin). */
  const cift = $derived(enst.id === "baglama" || enst.id === "mandolin");
  // Keman ailesi solakta da aynı tutulur.
  const ayna = $derived(solak && tur !== "yayli");

  const benzersiz = $derived.by(() => {
    const l: Konum[] = [];
    for (const k of yerler) if (k && !l.some((x) => ayniYer(x, k))) l.push(k);
    return l;
  });

  // ---------- ölçüler (viewBox birimi; ekranda yaklaşık aynı piksel) ----------

  const G = 224;
  /** Perde numaralarının yanı; öbür yanda halka kenara değmeyecek kadar pay. */
  const KENAR = 30;
  const KARSI = 8;
  const PAY = 17;
  const YER = G - KENAR - KARSI - 2 * PAY;
  const aralik = $derived(n > 1 ? Math.min(58, YER / (n - 1)) : 0);
  const sapSol = $derived(KENAR + (YER - aralik * Math.max(0, n - 1)) / 2);
  const sapGen = $derived(aralik * Math.max(0, n - 1) + 2 * PAY);
  /** Yalnız boş teller çalınıyor: sapın başı yeter, resim yer kaplamasın. */
  const yalnizBos = $derived(!benzersiz.some((k) => k.perde));
  const bosGitar = $derived(yalnizBos && !hedef && enst.id === "gitar" && n === 6);
  // Aynı tele birden çok sonuç düşerse ayrıntı nota dizisinde kalır.
  const telSonuclari = $derived.by(() => {
    const sonuc = new Map<number, NotaIsareti>();
    if (bosGitar && isaretler && isaretler.length === yerler.length && benzersiz.length === yerler.length) {
      yerler.forEach((k, i) => { if (k) sonuc.set(k.tel, isaretler[i]); });
    }
    return sonuc;
  });
  const son = $derived(yalnizBos ? 2 : sonPerde(tur, yerler));
  const r = $derived(son > 8 ? 10 : 13.5);
  const bosY = $derived(adli ? 50 : 37);
  const esikY = $derived(bosY + 24);
  const boy = $derived(yalnizBos ? 78 : hedef ? 176 : tur === "perdeli" ? Math.min(230, 118 + 16 * son) : Math.min(230, 92 + 18 * son));
  const Y = $derived(esikY + boy + 12);
  const DIP = $derived(Y - 5);

  const aynala = (x: number) => (ayna ? G - x : x);
  /** Bağlamada adlar elin üstünden altına: üst teller solda, alt teller sağda. */
  const telX = (tel: number) => aynala(sapSol + PAY + (adli ? n - 1 - tel : tel) * aralik);
  const perdeY = (p: number) => esikY + (boy * sapOrani(p)) / sapOrani(son + 0.25);
  /** Parmağın bastığı yer: perdeli çalgıda perde telinin hemen gerisi, yaylıda tam yeri; 0 boş tel. */
  function yerY(p: number): number {
    if (p <= 0) return bosY;
    if (tur === "yayli") return perdeY(p);
    const alt = Math.floor(p);
    const bas = (x: number) => (x <= 0 ? esikY - 4 : perdeY(x) - r - 1.5);
    return bas(alt) + (bas(alt + 1) - bas(alt)) * (p - alt);
  }

  const telKalinlik = (tel: number) => (cift ? 1.4 : enst.id === "ukulele" ? 1.8 : n === 4 && enst.id === "bas-gitar" ? 4.2 - tel * 0.6 : 3 - (tel * 1.8) / Math.max(1, n - 1));
  const telCizgileri = (tel: number) =>
    enst.id === "baglama" && tel === 0 ? [-4, 0, 4] : cift ? [-2.6, 2.6] : [0];

  // ---------- etkin yer ve yazı ----------

  // Dokunulan yer kısa bir süre seçili kalır.
  let secili = $state<Konum | null>(null);
  let seciliNo = $state(0);
  let seciliZ = 0;
  const yananlar = $derived(etkin?.length ? etkin : hedef && duyulan?.tamam ? [hedef] : secili ? [secili] : []);
  const halkaNo = $derived(etkin?.length ? vurusNo : seciliNo + 100000);
  const yanik = (k: Konum) => yananlar.some((x) => ayniYer(x, k));
  const adYaz = (k: Konum) => notaAdi(yerMidi(k, enst), ad, false);
  const goster = $derived(yananlar.length === 1 ? yananlar[0] : hedef);
  const parmakli = $derived(benzersiz.some((k) => k.parmak));
  /** Notayı bulurken parmağın gideceği yön: 1 gövdeye, -1 sapın başına doğru. */
  const yon = $derived(hedef && duyulan && !duyulan.tamam ? Math.sign(hedef.perde - duyulan.perde) : 0);
  const siradaki = $derived(sonraki && !yananlar.some((x) => ayniYer(x, sonraki)) ? sonraki : null);
  const etiket = $derived(benzersiz.map((k) => `${adYaz(k)}: ${yerYazisi(k, enst, ad)}`).join("; "));

  function dokun(k: Konum) {
    if (!cal || kilitli) return;
    cal(yerMidi(k, enst));
    secili = k;
    seciliNo++;
    clearTimeout(seciliZ);
    seciliZ = window.setTimeout(() => (secili = null), 2600);
  }

  function tus(ev: KeyboardEvent, k: Konum) {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    ev.preventDefault();
    dokun(k);
  }
</script>

<div class={["sap", { acik: yalnizBos }]}>
  {#if bosGitar}
    <div class={["teller", { ayna }]} role="group" aria-label={etiket}>
      {#each { length: n } as _, tel}
        {const k = $derived(benzersiz.find((yer) => yer.tel === tel))}
        {const yan = $derived(k && yanik(k))}
        {const sonuc = $derived(telSonuclari.get(tel))}
        {const nota = $derived(k ? adYaz(k) : adCevir(akort?.teller[tel] ?? "", ad, false))}
        <div class={["tel-yeri", sonuc, { hedef: yan, sonra: siradaki?.tel === tel }]}>
          <i style:width="{4.5 - tel * 0.5}px"></i>
          {#if k}
            <button type="button" class={["nokta", { yan }]} disabled={!cal || kilitli}
              aria-label="{nota}: {yerYazisi(k, enst, ad)}" onclick={() => dokun(k)}>
              <span class="im" aria-hidden="true">
                {#if sonuc === "dogru"}<Simge ad="tamam" boyut={18} />
                {:else if sonuc === "yanlis"}<Simge ad="kapat" boyut={18} />
                {:else if sonuc === "eksik"}−
                {:else if sonuc === "oktav"}↕{/if}
              </span>
              <span class="yuz">{n - tel} · {nota}</span>
            </button>
          {:else}
            <span class="diger">{n - tel} · {nota}</span>
          {/if}
        </div>
      {/each}
    </div>
  {:else}
    <div class="cizim">
      <svg viewBox="0 0 {G} {Y}" role="group" aria-label={etiket}>
        <!-- sap -->
        <rect class={["tahta", `t-${tur}`]} x={ayna ? G - sapSol - sapGen : sapSol} y={esikY} width={sapGen} height={DIP - esikY} />
        {#each perdeler(tur, 19).filter((p) => perdeY(p.yer) < DIP) as p (p.yer)}
          <line class={["perde", { koma: p.koma, bagli: tur === "baglama" }]} x1={aynala(sapSol + 1.5)} x2={aynala(sapSol + sapGen - 1.5)} y1={perdeY(p.yer)} y2={perdeY(p.yer)} />
        {/each}
        <rect class="esik" x={(ayna ? G - sapSol - sapGen : sapSol) - 2} y={esikY - 5} width={sapGen + 4} height="8" rx="3" />

        <!-- perde ya da parmak numaraları -->
        {#if tur === "perdeli"}
          {#each { length: Math.floor(son) } as _, i}
            <text class="no" x={aynala(sapSol - 13)} y={(perdeY(i) + perdeY(i + 1)) / 2 + 4.5}>{i + 1}</text>
          {/each}
        {:else if tur === "yayli"}
          {#each [...new Map(benzersiz.filter((k) => k.parmak).map((k) => [k.perde, k.parmak])).entries()] as [p, f] (p)}
            <line class="iz" x1={aynala(sapSol + 2)} x2={aynala(sapSol + sapGen - 2)} y1={perdeY(p)} y2={perdeY(p)} />
            <text class="no" x={aynala(sapSol - 13)} y={perdeY(p) + 4.5}>{f}</text>
          {/each}
        {/if}

        <!-- teller -->
        {#each { length: n } as _, tel}
          {const x = $derived(telX(tel))}
          {const yanan = $derived(yananlar.find((k) => k.tel === tel))}
          {#each telCizgileri(tel) as c (c)}
            <line x1={x + c + 1.6} x2={x + c + 1.6} y1={esikY + 2} y2={DIP} stroke="#130905" stroke-width="2" />
            <line class="tel" x1={x + c} x2={x + c} y1={esikY + 2} y2={DIP} stroke-width={telKalinlik(tel)} />
          {/each}
          {#if yanan}
            {#key halkaNo}
              <g class="titreyen">
                {#each telCizgileri(tel) as c (c)}
                  <rect x={x + c - (cift ? 1.5 : 2.7)} y={esikY} width={cift ? 3 : 5.4} height={DIP - esikY} fill="url(#pirinc-tel)" />
                {/each}
              </g>
            {/key}
          {/if}
          {#if adli}
            {const kelime = $derived((telAdi(akort, tel) ?? "").split(/\s+/))}
            <text class="tel-adi" {x} y={kelime.length > 1 ? 16 : 23}>
              {#if kelime.length > 1}<tspan {x}>{kelime[0]}</tspan><tspan {x} dy="11">{kelime.slice(1).join(" ")}</tspan>{:else}{kelime[0]}{/if}
            </text>
          {:else if tur === "perdeli"}
            <text class="tel-adi" {x} y="16">{n - tel}</text>
          {/if}
          {#if !benzersiz.some((k) => k.tel === tel && !k.perde)}
            <text class="bos-ad" {x} y={bosY + 4.5}>{adCevir(akort?.teller[tel] ?? "", ad, false)}</text>
          {/if}
        {/each}

        {#if siradaki}
          <circle class="siradaki" cx={telX(siradaki.tel)} cy={yerY(siradaki.perde)} r={r + 4} />
        {/if}

        {#if duyulan && duyulan.perde > -0.6 && duyulan.perde <= son + 0.4}
          <g class={["duyulan", { tamam: duyulan.tamam }]} style:transform="translate({telX(duyulan.tel)}px, {yerY(duyulan.perde)}px)">
            <rect x="-19" y="-4.5" width="38" height="9" rx="4.5" />
            {#if yon}<path d="M{telX(duyulan.tel) > G / 2 ? -34 : 34} {yon * 13}l-9 {yon * -12}h5v{yon * -11}h8v{yon * 11}h5z" />{/if}
          </g>
        {/if}

        <!-- alıştırmadaki yerler -->
        {#each benzersiz as k (`${k.tel}:${k.perde}`)}
          {const yan = $derived(yanik(k))}
          {#if yan}
            {#key halkaNo}<circle class="halka" cx={telX(k.tel)} cy={yerY(k.perde)} {r} />{/key}
          {/if}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <g
            class={["nokta", { yan, bos: !k.perde, dokunur: !!cal && !kilitli }]}
            style:transform="translate({telX(k.tel)}px, {yerY(k.perde)}px)"
            role={cal ? "button" : "img"}
            tabindex={cal && !kilitli ? 0 : -1}
            aria-label="{adYaz(k)}: {yerYazisi(k, enst, ad)}"
            onclick={() => dokun(k)}
            onkeydown={(ev) => tus(ev, k)}
          >
            <rect class="alan" x="-24" y="-24" width="48" height="48" />
            <circle class="yuz" {r} />
            <text y="4.2" class={{ uzun: adYaz(k).length > 3 }}>{adYaz(k)}</text>
          </g>
        {/each}
      </svg>
    </div>
  {/if}
  <div class="bilgi">
    <div class="yazi">
      {#if goster}
        <b>{adYaz(goster)}</b>
        <span>{yerYazisi(goster, enst, ad)}</span>
      {:else if yananlar.length > 1}
        <b class="cok">{yananlar.map(adYaz).join(" ")}</b>
      {:else if cal && !kilitli}
        <span class="ipucu">{t("Bir notaya dokun: yerini gör, sesini duy.")}</span>
      {/if}
      {#if hedef && yon}
        <span class="ipucu yon">{yon > 0 ? t("Parmağını gövdeye doğru kaydır.") : t("Parmağını sapın başına doğru kaydır.")}</span>
      {:else if hedef && !duyulan}
        <span class="ipucu">{t("Notayı çal ve tut")}</span>
        <span class="ipucu">{t("Sarı çubuk parmağının şimdiki yerini gösterir.")}</span>
      {:else if hedef}
        <span class="ipucu yon">{t("Buldun, biraz tut")}</span>
      {:else if tur !== "yayli" && !kilitli && !yananlar.length && !yalnizBos}
        <span class="ipucu">{t("Perde telinin hemen gerisine bas.")}</span>
        {#if tur === "baglama"}<span class="ipucu">{t("Kesik çizgiler ara (koma) perdeleridir.")}</span>{/if}
      {/if}
    </div>
    {#if parmakli}
      <div class={["el", { ufak: !!hedef }]}><ElResmi yanan={goster?.parmak ? [goster.parmak] : []} {ayna} /></div>
    {/if}
  </div>
</div>

<style>
  .sap {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    border: 1px solid var(--cizgi);
    box-shadow: var(--golge-kart);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    overflow: hidden;
    direction: ltr;
  }

  /* Boş tellerde bütün sütun dokunma hedefidir. İşaretler üst eşiğin dışında kalır. */
  .teller {
    position: relative;
    display: flex;
    height: clamp(152px, 22vh, 210px);
    margin: 10px clamp(2px, calc(10vw - 30px), 16px) 4px;
  }
  .teller.ayna { flex-direction: row-reverse; }
  .teller::before {
    content: "";
    position: absolute;
    inset: 32px 0 27px;
    border-radius: 6px;
    border-top: 7px solid #f2ddb2;
    border-inline: 3px solid #ba824a;
    box-shadow: inset 0 2px 5px #120500b3, 0 0 0 1px #633313;
    background: linear-gradient(0deg, #846442, #dfbf8a 1px, #ae8656 2.5px, transparent 3px) 0 0 / 100% 25%,
      repeating-linear-gradient(91deg, #efb56217 0, transparent 1px 4px),
      linear-gradient(100deg, #2a1109, #5b311e 28%, #311808 48%, #5d3422 80%, #2e160a);
  }
  .tel-yeri, .tel-yeri button {
    display: flex;
    position: relative;
    align-items: flex-end;
    justify-content: center;
    flex: 1;
    font-size: 13px;
    font-weight: 600;
    text-align: center;
  }
  .tel-yeri button { height: 100%; }
  .tel-yeri i {
    position: absolute;
    inset: 32px auto 27px;
    background: linear-gradient(90deg, #877160, #e9d7b9, #aa8664);
    box-shadow: 2px 0 1px #0008;
  }
  .tel-yeri.hedef i, .tel-yeri.dogru i, .tel-yeri.yanlis i, .tel-yeri.oktav i, .tel-yeri.eksik i {
    min-width: 5px;
    background: linear-gradient(90deg, #cf7824, #ffcf55 27%, #fff1a6 55%, #ffb738 85%, #a95814);
    box-shadow: 0 0 0 1px #844012, 0 0 7px #ffb42d99, 2px 0 1px #0008;
  }
  .tel-yeri.hedef i { min-width: 7px; }
  .hedef, .yanlis { color: var(--vurgu-yazi); }
  .im {
    position: absolute;
    top: 0;
    display: grid;
    place-items: center;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    color: white;
  }
  .hedef .im { border: 3px solid var(--vurgu-yazi); box-shadow: inset 0 0 0 3px #ffd676; }
  .sonra .im { border: 2px dashed var(--kenarlik); }
  .dogru .im { background: #105349; }
  .yanlis .im { background: #972d14; }
  .oktav .im, .eksik .im { background: #684833; }
  .diger { color: var(--ikincil); }
  .cizim svg {
    display: block;
    width: 100%;
    height: auto;
    max-height: 360px;
    overflow: visible;
  }

  .acik .cizim svg { max-height: 216px; }
  .tahta {
    fill: url(#sap-damar);
    stroke: #301c13;
    stroke-width: 2.5;
  }

  /* Keman ailesinin klavyesi abanoz: koyu. */
  .tahta.t-yayli {
    fill: url(#lacquer);
  }

  .perde {
    stroke: #e9d3a0;
    stroke-width: 3;
  }

  .perde.bagli {
    stroke-width: 2.2;
  }

  .perde.koma {
    stroke-width: 1.4;
    stroke-dasharray: 4 3.5;
    opacity: 0.75;
  }

  .iz {
    stroke: #fff6df;
    stroke-width: 1.2;
    stroke-dasharray: 3 4;
    opacity: 0.5;
  }

  .esik {
    fill: url(#line);
    stroke: #633313;
    stroke-width: 2;
  }

  .tel {
    stroke: #f8ebcb;
  }

  .titreyen {
    animation: titre 70ms linear 5 alternate;
  }

  .titreyen rect { stroke: #844012; stroke-width: 0.65; }

  @keyframes titre {
    from {
      transform: translateX(-1.1px);
    }

    to {
      transform: translateX(1.1px);
    }
  }

  text {
    font: 700 12px/1 var(--govde, system-ui);
    text-anchor: middle;
    fill: var(--murekkep);
    pointer-events: none;
  }

  .no {
    font-size: 13px;
    fill: var(--ikincil);
  }

  .tel-adi {
    font-size: 12px;
    fill: var(--ikincil);
  }

  .bos-ad {
    fill: var(--ikincil);
    font-size: 12.5px;
  }

  .cizim .nokta .yuz {
    fill: #fffdf7;
    stroke: #301c13;
    stroke-width: 2.2;
    transition: fill 80ms linear;
  }

  .nokta text {
    fill: #381c08;
    font-size: 12px;
    font-weight: 600;
  }

  .nokta text.uzun {
    font-size: 12px;
    letter-spacing: -0.03em;
  }

  .cizim .nokta.yan .yuz {
    fill: url(#pearl);
    stroke-width: 3.2;
  }

  .nokta .alan {
    fill: transparent;
  }

  .nokta.dokunur {
    cursor: pointer;
  }

  .cizim .nokta:focus-visible {
    outline: none;
  }

  .cizim .nokta:focus-visible .yuz {
    stroke: #a74921;
    stroke-width: 4;
  }

  .siradaki {
    fill: none;
    stroke: #bb691f;
    stroke-width: 3.5;
  }

  .duyulan {
    fill: #f9d28b;
    stroke: #301c13;
    stroke-width: 2;
    stroke-linejoin: round;
    transition: transform 90ms linear;
  }

  .duyulan.tamam {
    fill: url(#pearl);
  }

  .halka {
    fill: none;
    stroke: #b96318;
    stroke-width: 4;
    transform-box: fill-box;
    transform-origin: center;
    animation: halka 480ms ease-out forwards;
  }

  @keyframes halka {
    from {
      opacity: 0.95;
      transform: scale(1);
    }

    to {
      opacity: 0;
      transform: scale(2.6);
    }
  }

  .bilgi {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-inline: 12px;
    overflow-wrap: anywhere;
  }

  .yazi {
    display: grid;
    gap: 4px;
    margin-block: 8px;
  }

  .yazi b {
    font-family: var(--baslik);
    font-size: 24px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.03em;
  }

  .yazi b.cok {
    font-size: 20px;
    line-height: 1.15;
  }

  .yazi span {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.3;
  }

  .yazi .ipucu {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 560;
  }

  .yazi .yon {
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 700;
  }

  .el {
    justify-self: center;
    flex: none;
    width: 104px;
  }

  .el.ufak {
    width: 82px;
  }

  @media (prefers-reduced-motion: reduce) {
    .titreyen,
    .halka {
      animation: none;
    }

    .halka {
      opacity: 0;
    }
  }
</style>
