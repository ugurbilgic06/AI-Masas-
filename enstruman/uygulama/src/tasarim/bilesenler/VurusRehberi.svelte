<script lang="ts">
  // Resimli vuruş rehberi: enstrümanın neresine, hangi elle, elin neresiyle vurulduğu.
  // Desen çalarken (örnek, birlikte, sen çal) o anki vuruşun yeri yanar, el oraya gider ve halka yayılır.
  // Bir vuruşa dokununca sesi çalar ve tarifi altta yazar. Çizim açık renkli bir resim gibi durur (koyu görünümde de).
  import { t } from "../../dil/dil";
  import { vurusAdi, vurusTakimi, vurusTarifi, zilliMi, type VurusHarfi } from "../../muzik/vurmali";

  type Props = {
    enstId?: string;
    /** Gösterilecek vuruşlar (desende geçenler); boşsa ailenin bütün vuruşları. */
    harfler?: string[];
    /** O an vurulan harfler (imleç ya da hocanın gösterdiği vuruş). */
    etkin?: string[] | null;
    /** Her yeni vuruşta artar: halka yeniden yayılır. */
    vurusNo?: number;
    solak?: boolean;
    /** Dokununca vuruşun sesini çalar (yoksa dokunma kapalı). */
    cal?: (h: string) => void;
    /** Telefon dinlerken dokunma kapalı (ses ölçüme karışmasın). */
    kilitli?: boolean;
    kucuk?: boolean;
  };

  let { enstId, harfler = [], etkin = null, vurusNo = 0, solak = false, cal, kilitli = false, kucuk = false }: Props = $props();

  const W = 360;
  const H = 232;
  const takim = $derived(vurusTakimi(enstId));
  const zil = $derived(zilliMi(enstId));
  const HARFLER: VurusHarfi[] = ["D", "T", "K", "S", "H"];
  const tumu = $derived<string[]>(HARFLER.filter((h) => vurusTarifi(h, enstId) && (h !== "H" || takim !== "cerceve" || zil)));
  const gosterilen = $derived<string[]>(harfler.length ? tumu.filter((h) => harfler.includes(h)) : tumu);

  // Dokunulan vuruş kısa bir süre seçili kalır (tarifi altta yazar).
  let secili = $state<string | null>(null);
  let seciliNo = $state(0);
  let seciliZ = 0;
  const aktif = $derived((etkin ?? []).find((h) => gosterilen.includes(h)) ?? secili);
  const halkaNo = $derived(etkin?.length ? vurusNo : seciliNo + 100000);
  const tarif = $derived(aktif ? vurusTarifi(aktif, enstId, solak) : null);

  function dokun(h: string) {
    if (!cal || kilitli) return;
    cal(h);
    secili = h;
    seciliNo++;
    clearTimeout(seciliZ);
    seciliZ = window.setTimeout(() => (secili = null), 2600);
  }

  // ---------- çizim yardımcıları ----------

  type Bolge = { h: string; d?: string; e?: { cx: number; cy: number; rx: number; ry: number }; r?: { x: number; y: number; w: number; h: number }; rozet: [number, number] };
  type ElYeri = { sol: boolean; tr: string; poz: "duz" | "yuzuk" | "uclar" | "avuc" };

  /** Elips üzerinde a0..a1 derece arası, ic..1 kalınlığında halka dilimi. */
  function yay(cx: number, cy: number, rx: number, ry: number, ic: number, a0: number, a1: number): string {
    const p = (k: number, a: number) => `${(cx + rx * k * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(cy + ry * k * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
    const buyuk = a1 - a0 > 180 ? 1 : 0;
    return `M${p(1, a0)} A${rx} ${ry} 0 ${buyuk} 1 ${p(1, a1)} L${p(ic, a1)} A${(rx * ic).toFixed(1)} ${(ry * ic).toFixed(1)} 0 ${buyuk} 0 ${p(ic, a0)}Z`;
  }
  const nokta = (cx: number, cy: number, rx: number, ry: number, k: number, a: number): [number, number] => [cx + rx * k * Math.cos((a * Math.PI) / 180), cy + ry * k * Math.sin((a * Math.PI) / 180)];

  // Sağ el (avuç aşağı, parmaklar sola): yerel (0,0) parmak uçlarının ortası; sol el bunun aynadaki görüntüsü.
  // CSS dönüşümü (SVG özniteliği değil): el bir yerden ötekine kayarak gider.
  const SAG_EL = (x: number, y: number, don = 0) => `translate(${x}px, ${y}px) rotate(${don}deg)`;
  const SOL_EL = (x: number, y: number, don = 0) => `translate(${x}px, ${y}px) rotate(${don}deg) scale(-1, 1)`;

  /** Ailenin çizimi: bölgeler, el yerleri (dinlenme ve vuruş başına). */
  const cizim = $derived.by(() => {
    const b: Bolge[] = [];
    let el: { sagDinlen?: string; solDinlen?: string; vurus: Record<string, ElYeri> } | null = null;
    if (takim === "kadeh" || takim === "cerceve") {
      const [cx, cy, rx, ry] = takim === "kadeh" ? [180, 112, 96, 82] : [180, 116, 94, 94];
      b.push({ h: "D", e: { cx: cx + 10, cy, rx: 36, ry: 28 }, rozet: [cx + 10, cy] });
      b.push({ h: "T", d: yay(cx, cy, rx, ry, 0.8, -38, 38), rozet: nokta(cx, cy, rx, ry, 0.9, 30) });
      b.push({ h: "K", d: yay(cx, cy, rx, ry, 0.8, 142, 218), rozet: nokta(cx, cy, rx, ry, 0.9, 150) });
      b.push({ h: "S", e: { cx: cx + 36, cy: cy + 40, rx: 22, ry: 16 }, rozet: [cx + 36, cy + 40] });
      el = {
        sagDinlen: SAG_EL(cx + rx + 18, cy),
        solDinlen: SOL_EL(cx - rx - 18, cy),
        vurus: {
          D: { sol: false, tr: SAG_EL(cx - 22, cy), poz: "duz" },
          T: { sol: false, tr: SAG_EL(cx + rx - 6, cy), poz: "yuzuk" },
          K: { sol: true, tr: SOL_EL(cx - rx + 6, cy), poz: "yuzuk" },
          S: { sol: false, tr: SAG_EL(cx + 20, cy + 42), poz: "avuc" },
          H: { sol: false, tr: SAG_EL(cx + rx + 4, cy - 40), poz: "duz" },
        },
      };
      if (takim === "cerceve" && zil) b.push({ h: "H", e: { cx: cx + 66, cy: cy - 66, rx: 16, ry: 16 }, rozet: [cx + 66, cy - 66] });
    } else if (takim === "el") {
      const [cx, cy, r] = [180, 104, 90];
      b.push({ h: "D", e: { cx, cy, rx: 38, ry: 38 }, rozet: [cx, cy] });
      b.push({ h: "T", d: yay(cx, cy, r, r, 0.72, 35, 80), rozet: nokta(cx, cy, r, r, 0.86, 45) });
      b.push({ h: "K", d: yay(cx, cy, r, r, 0.72, 100, 145), rozet: nokta(cx, cy, r, r, 0.86, 135) });
      b.push({ h: "S", d: yay(cx, cy, r, r, 0.86, 20, 40), rozet: nokta(cx, cy, r, r, 0.93, 22) });
      el = {
        sagDinlen: SAG_EL(232, 226, 90),
        solDinlen: SOL_EL(128, 226, -90),
        vurus: {
          D: { sol: false, tr: SAG_EL(186, 52, 90), poz: "duz" },
          T: { sol: false, tr: SAG_EL(214, 150, 90), poz: "duz" },
          K: { sol: true, tr: SOL_EL(146, 150, -90), poz: "duz" },
          S: { sol: false, tr: SAG_EL(238, 152, 70), poz: "uclar" },
          H: { sol: false, tr: SAG_EL(232, 226, 90), poz: "duz" },
        },
      };
    } else if (takim === "kutu") {
      b.push({ h: "D", e: { cx: 180, cy: 96, rx: 44, ry: 38 }, rozet: [180, 96] });
      b.push({ h: "T", r: { x: 186, y: 22, w: 60, h: 32 }, rozet: [230, 38] });
      b.push({ h: "K", r: { x: 114, y: 22, w: 60, h: 32 }, rozet: [130, 38] });
      b.push({ h: "S", r: { x: 222, y: 22, w: 24, h: 24 }, rozet: [234, 60] });
      el = {
        sagDinlen: SAG_EL(232, 2, -90),
        solDinlen: SOL_EL(128, 2, 90),
        vurus: {
          D: { sol: false, tr: SAG_EL(186, 132, -90), poz: "duz" },
          T: { sol: false, tr: SAG_EL(220, 50, -90), poz: "duz" },
          K: { sol: true, tr: SOL_EL(140, 50, 90), poz: "duz" },
          S: { sol: false, tr: SAG_EL(236, 44, -90), poz: "uclar" },
          H: { sol: false, tr: SAG_EL(232, 2, -90), poz: "duz" },
        },
      };
    } else if (takim === "davul") {
      b.push({ h: "D", e: { cx: 262, cy: 116, rx: 30, ry: 84 }, rozet: [262, 116] });
      b.push({ h: "T", e: { cx: 98, cy: 116, rx: 30, ry: 84 }, rozet: [98, 96] });
      b.push({ h: "K", e: { cx: 98, cy: 150, rx: 16, ry: 26 }, rozet: [98, 150] });
    } else if (takim === "bateri") {
      b.push({ h: "D", e: { cx: 186, cy: 160, rx: 52, ry: 52 }, rozet: [186, 160] });
      b.push({ h: "T", e: { cx: 98, cy: 118, rx: 38, ry: 38 }, rozet: [98, 118] });
      b.push({ h: "K", e: { cx: 98, cy: 118, rx: 18, ry: 18 }, rozet: [98, 146] });
      b.push({ h: "H", e: { cx: 52, cy: 52, rx: 30, ry: 30 }, rozet: [52, 52] });
      b.push({ h: "S", e: { cx: 304, cy: 54, rx: 38, ry: 38 }, rozet: [304, 54] });
    } else if (takim === "hint") {
      b.push({ h: "D", e: { cx: 118, cy: 118, rx: 76, ry: 76 }, rozet: [118, 118] });
      b.push({ h: "T", d: yay(264, 118, 58, 58, 0.72, -60, 240), rozet: nokta(264, 118, 58, 58, 0.86, -40) });
      b.push({ h: "K", e: { cx: 264, cy: 118, rx: 24, ry: 24 }, rozet: [264, 118] });
    } else {
      // kudüm: pes (büyük) ve tiz (küçük) iki çanak
      b.push({ h: "D", e: { cx: 246, cy: 124, rx: 72, ry: 64 }, rozet: [246, 124] });
      b.push({ h: "T", e: { cx: 104, cy: 130, rx: 58, ry: 52 }, rozet: [104, 120] });
      b.push({ h: "K", e: { cx: 104, cy: 130, rx: 26, ry: 22 }, rozet: [104, 146] });
    }
    return { bolgeler: b.filter((x) => tumu.includes(x.h)), el };
  });

  const elYeri = $derived(aktif && cizim.el ? cizim.el.vurus[aktif] : null);
  const sagTr = $derived(elYeri && !elYeri.sol ? elYeri.tr : (cizim.el?.sagDinlen ?? ""));
  const solTr = $derived(elYeri && elYeri.sol ? elYeri.tr : (cizim.el?.solDinlen ?? ""));
  const aktifBolge = $derived(cizim.bolgeler.find((x) => x.h === aktif) ?? null);
  const etiket = $derived(gosterilen.map((h) => `${vurusAdi(h, enstId)}: ${(() => { const r = vurusTarifi(h, enstId, solak); return r ? `${r.el}, ${r.nasil}, ${r.nerede}` : ""; })()}`).join(". "));
  // Solak çalanda çizim aynada (yazılar ayrı katmanda düz kalır).
  const ayna = $derived(solak ? `translate(${W} 0) scale(-1 1)` : "");
  const yx = (x: number) => (solak ? W - x : x);
</script>

{#snippet elCiz(sol: boolean, tr: string, poz: string | null)}
  <g class={["el", { sol, vurdu: !!poz }]} style:transform={tr}>
    <rect class="kol" x="80" y="-24" width="40" height="44" rx="8" />
    <rect class={["avuc", { yan: poz === "avuc" || poz === "duz" }]} x="30" y="-30" width="54" height="54" rx="17" />
    <rect class={["parmak", { yan: poz === "duz" || poz === "uclar" }]} x="8" y="-28" width="34" height="10" rx="5" />
    <rect class={["parmak", { yan: poz === "duz" || poz === "yuzuk" || poz === "uclar" }]} x="1" y="-17" width="42" height="11" rx="5.5" />
    <rect class={["parmak", { yan: poz === "duz" || poz === "uclar" }]} x="-2" y="-5" width="45" height="11" rx="5.5" />
    <rect class={["parmak", { yan: poz === "duz" || poz === "uclar" }]} x="2" y="7" width="41" height="11" rx="5.5" />
    <rect class="parmak bas" x="26" y="20" width="32" height="12" rx="6" transform="rotate(24 40 26)" />
    {#if poz === "yuzuk"}<circle class="uc" cx="3" cy="-11.5" r="4.5" />{/if}
    {#if poz === "uclar"}
      <circle class="uc" cx="9" cy="-23" r="3.5" /><circle class="uc" cx="3" cy="-11.5" r="3.5" /><circle class="uc" cx="0" cy="0.5" r="3.5" /><circle class="uc" cx="4" cy="12.5" r="3.5" />
    {/if}
  </g>
{/snippet}

<div class={["rehber", { kucuk }]}>
  <div class="cizim" role="img" aria-label={etiket}>
    <svg viewBox="0 0 {W} {H}" aria-hidden="true">
      <g transform={ayna}>
        {#if takim === "kadeh"}
          <path class="govde" d="M98 150 Q104 206 152 220 L208 220 Q256 206 262 150 Z" />
          <ellipse class="deri" cx="180" cy="112" rx="96" ry="82" />
          <ellipse class="cember" cx="180" cy="112" rx="96" ry="82" />
        {:else if takim === "cerceve"}
          <circle class="cerceve" cx="180" cy="116" r="104" />
          <circle class="deri" cx="180" cy="116" r="94" />
          {#if zil}
            {#each [-45, 45, 135, 225] as a (a)}
              {const zp = $derived(nokta(180, 116, 99, 99, 1, a))}
              <circle class="zil" cx={zp[0]} cy={zp[1]} r="8" />
            {/each}
          {/if}
        {:else if takim === "el"}
          <path class="govde" d="M110 150 Q120 210 150 228 L210 228 Q240 210 250 150 Z" />
          <circle class="deri" cx="180" cy="104" r="90" />
          <circle class="ip" cx="180" cy="104" r="93" />
        {:else if takim === "kutu"}
          <rect class="tahta" x="110" y="18" width="140" height="206" rx="10" />
          <line class="vida" x1="110" y1="56" x2="250" y2="56" />
        {:else if takim === "davul"}
          <rect class="tahta" x="98" y="32" width="164" height="168" />
          <path class="ip-cizgi" d="M98 40 L130 196 L162 40 L194 196 L226 40 L258 196" />
          <ellipse class="deri" cx="98" cy="116" rx="30" ry="84" />
          <ellipse class="deri" cx="262" cy="116" rx="30" ry="84" />
          <line class="tokmak-sap" x1="346" y1="20" x2="296" y2="96" />
          <circle class="tokmak" cx="292" cy="102" r="12" />
          <line class="cubuk" x1="14" y1="30" x2="84" y2="118" />
        {:else if takim === "bateri"}
          <circle class="metal" cx="52" cy="52" r="30" />
          <circle class="metal" cx="304" cy="54" r="38" />
          <circle class="deri" cx="186" cy="160" r="52" />
          <circle class="deri" cx="98" cy="118" r="38" />
          <circle class="deri soluk" cx="178" cy="64" r="28" />
          <circle class="deri soluk" cx="252" cy="124" r="30" />
        {:else if takim === "hint"}
          <circle class="metal" cx="118" cy="118" r="80" />
          <circle class="deri" cx="118" cy="118" r="74" />
          <circle class="syahi" cx="104" cy="126" r="22" />
          <circle class="tahta-d" cx="264" cy="118" r="62" />
          <circle class="deri" cx="264" cy="118" r="56" />
          <circle class="syahi" cx="264" cy="118" r="20" />
        {:else}
          <ellipse class="metal" cx="246" cy="130" rx="78" ry="70" />
          <ellipse class="deri" cx="246" cy="124" rx="72" ry="64" />
          <ellipse class="metal" cx="104" cy="136" rx="64" ry="58" />
          <ellipse class="deri" cx="104" cy="130" rx="58" ry="52" />
          <line class="cubuk" x1="330" y1="10" x2="268" y2="86" />
          <line class="cubuk" x1="20" y1="20" x2="88" y2="98" />
        {/if}

        {#each cizim.bolgeler as z (z.h)}
          <g class={["bolge", `b-${z.h}`, { yan: aktif === z.h, dokunur: !!cal && !kilitli }]}>
            {#if z.d}<path d={z.d} />{:else if z.e}<ellipse cx={z.e.cx} cy={z.e.cy} rx={z.e.rx} ry={z.e.ry} />{:else if z.r}<rect x={z.r.x} y={z.r.y} width={z.r.w} height={z.r.h} rx="6" />{/if}
          </g>
        {/each}

        {#if aktifBolge}
          {#key halkaNo}
            <circle class="halka" cx={aktifBolge.rozet[0]} cy={aktifBolge.rozet[1]} r="10" />
          {/key}
        {/if}

        {#if cizim.el}
          {@render elCiz(true, solTr, elYeri?.sol ? elYeri.poz : null)}
          {@render elCiz(false, sagTr, elYeri && !elYeri.sol ? elYeri.poz : null)}
        {/if}
      </g>

      {#each cizim.bolgeler as z (z.h)}
        <g class={["rozet", `v-${z.h}`, { yan: aktif === z.h }]} transform="translate({yx(z.rozet[0])} {z.rozet[1]})">
          {#if z.h === "D"}<circle r="12" />{:else if z.h === "T"}<circle r="10.5" />{:else if z.h === "K"}<circle r="9.5" />{:else if z.h === "S"}<rect x="-10" y="-10" width="20" height="20" rx="5" />{:else}<rect x="-7" y="-7" width="14" height="14" rx="2" transform="rotate(45)" />{/if}
          {#if z.h !== "H"}<text y="4.5">{z.h}</text>{/if}
        </g>
      {/each}

      {#if cizim.el}
        <!-- Solakta resim aynalanır: sağdaki yeşil kol sola geçer ve sol el olur (vurusTarifi ile aynı). -->
        <text class="el-adi sag" x={solak ? 10 : W - 10} y="20" text-anchor={solak ? "start" : "end"}>{solak ? t("Sol el") : t("Sağ el")}</text>
        <text class="el-adi sol" x={solak ? W - 10 : 10} y="20" text-anchor={solak ? "end" : "start"}>{solak ? t("Sağ el") : t("Sol el")}</text>
      {/if}

      {#if cal && !kilitli}
        {#each cizim.bolgeler as z (z.h)}
          <!-- Dokunma alanı: bölgenin üstünde saydam, sesi çalar (klavyeyle aynı iş aşağıdaki düğmelerde). -->
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <g class="dokunma" transform={ayna} onclick={() => dokun(z.h)}>
            {#if z.d}<path d={z.d} />{:else if z.e}<ellipse cx={z.e.cx} cy={z.e.cy} rx={Math.max(z.e.rx, 20)} ry={Math.max(z.e.ry, 20)} />{:else if z.r}<rect x={z.r.x} y={z.r.y} width={z.r.w} height={z.r.h} />{/if}
          </g>
        {/each}
      {/if}
    </svg>
  </div>

  <div class="tarif" aria-live="polite">
    {#if aktif && tarif}
      <p class="tarif-ust"><b>{vurusAdi(aktif, enstId)}</b> <span>{tarif.el}</span></p>
      <p class="tarif-alt">{tarif.nasil} · {tarif.nerede}</p>
      <p class="tarif-not">{tarif.not}</p>
    {:else}
      <p class="tarif-bos">{cal && !kilitli ? t("Bir vuruşa dokun: yerini, elini ve sesini gör.") : t("Çalarken vuruşun yeri burada yanar.")}</p>
    {/if}
  </div>

  <div class="cipler" role="group" aria-label={t("Vuruşlar")}>
    {#each gosterilen as h (h)}
      <button type="button" class={["vurus-cip", { yan: aktif === h }]} disabled={!cal || kilitli} onclick={() => dokun(h)}>
        <i class={["mini", `v-${h}`]} aria-hidden="true">{h !== "H" ? h : ""}</i>
        <span>{vurusAdi(h, enstId)}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .rehber {
    display: grid;
    gap: 8px;
  }

  .cizim {
    border-radius: 18px;
    background: #fbf4e6;
    border: 1px solid #eadfc8;
    overflow: hidden;
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    max-height: 260px;
  }

  .kucuk svg {
    max-height: 190px;
  }

  /* Gövde ve parçalar: her görünümde aynı (resim gibi). */
  .govde {
    fill: #d9a441;
    stroke: #301c13;
    stroke-width: 2.5;
  }

  .deri {
    fill: #f6ead1;
    stroke: #301c13;
    stroke-width: 2;
  }

  .deri.soluk {
    opacity: 0.55;
  }

  .cember {
    fill: none;
    stroke: #301c13;
    stroke-width: 6;
  }

  .cerceve {
    fill: #c68b4e;
    stroke: #301c13;
    stroke-width: 2.5;
  }

  .zil {
    fill: #f9d28b;
    stroke: #301c13;
    stroke-width: 2;
  }

  .ip {
    fill: none;
    stroke: #7a5200;
    stroke-width: 4;
    stroke-dasharray: 5 5;
  }

  .tahta {
    fill: #e4b776;
    stroke: #301c13;
    stroke-width: 2.5;
  }

  .tahta-d {
    fill: #b77a3c;
    stroke: #301c13;
    stroke-width: 2.5;
  }

  .vida {
    stroke: #301c13;
    stroke-width: 1.5;
    stroke-dasharray: 2 10;
  }

  .ip-cizgi {
    fill: none;
    stroke: #7a5200;
    stroke-width: 3;
  }

  .metal {
    fill: #e7c75c;
    stroke: #301c13;
    stroke-width: 2;
  }

  .syahi {
    fill: #301c13;
  }

  .tokmak-sap,
  .cubuk {
    stroke: #7a5200;
    stroke-width: 6;
    stroke-linecap: round;
  }

  .cubuk {
    stroke-width: 3;
  }

  .tokmak {
    fill: #f6ead1;
    stroke: #301c13;
    stroke-width: 2.5;
  }

  /* Bölgeler: sessizken açık bir leke, vurulunca pirinç ve kalın çizgi. */
  .bolge > * {
    fill: rgb(48 28 19 / 8%);
    stroke: rgb(48 28 19 / 45%);
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
    transition:
      fill 80ms linear,
      stroke 80ms linear;
  }

  .bolge.b-T > *,
  .bolge.b-K > * {
    fill: rgb(180 88 42 / 35%);
  }

  .bolge.yan > * {
    fill: rgb(244 194 111 / 75%);
    stroke: #301c13;
    stroke-width: 3;
    stroke-dasharray: none;
  }

  .halka {
    fill: none;
    stroke: #301c13;
    stroke-width: 3;
    transform-box: fill-box;
    transform-origin: center;
    animation: halka 520ms ease-out forwards;
  }

  @keyframes halka {
    from {
      opacity: 0.9;
      transform: scale(1);
    }

    to {
      opacity: 0;
      transform: scale(5.5);
    }
  }

  /* El: beyaz eldiven gibi; vuran parmaklar pirinç. Yer değiştirmesi kısa bir kayma. */
  .el {
    transition: transform 110ms cubic-bezier(0.3, 0.7, 0.3, 1);
  }

  .el rect {
    fill: #ffffff;
    stroke: #301c13;
    stroke-width: 2;
  }

  .el .kol {
    fill: #97b7ab;
  }

  .el.sol .kol {
    fill: #e2a078;
  }

  .el.vurdu .yan {
    fill: #f4c26f;
  }

  .el .uc {
    fill: #301c13;
  }

  /* Rozetler: desendeki renklerle aynı (düm koyu, tek bakır, ka halka, şak pirinç kare, zil elmas). */
  .rozet {
    transition: transform 80ms linear;
  }

  .rozet text {
    font: 700 15px/1 var(--govde, system-ui);
    text-anchor: middle;
  }

  .rozet.v-D circle {
    fill: #301c13;
  }

  .rozet.v-D text {
    fill: #fffdf7;
  }

  .rozet.v-T circle {
    fill: #e2a078;
    stroke: #301c13;
    stroke-width: 1.5;
  }

  .rozet.v-K circle {
    fill: #fffdf7;
    stroke: #301c13;
    stroke-width: 2.5;
  }

  .rozet.v-S rect {
    fill: #f4c26f;
    stroke: #301c13;
    stroke-width: 2;
  }

  .rozet.v-H rect {
    fill: #6d5847;
  }

  .rozet text {
    fill: #301c13;
  }

  .el-adi {
    font: 700 15px/1 var(--govde, system-ui);
    paint-order: stroke;
    stroke: #fbf4e6;
    stroke-width: 4px;
  }

  .el-adi.sag {
    fill: #185548;
  }

  .el-adi.sol {
    fill: #923519;
  }

  .dokunma > * {
    fill: transparent;
    cursor: pointer;
  }

  .tarif {
    min-height: 62px;
    display: grid;
    align-content: start;
    gap: 2px;
  }

  .tarif p {
    margin: 0;
  }

  .tarif-ust {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tarif-ust b {
    font-family: var(--baslik);
    font-size: 20px;
  }

  .tarif-ust span {
    font-weight: 700;
    color: var(--vurgu-yazi);
  }

  .tarif-alt {
    font-size: 15px;
    font-weight: 600;
  }

  .tarif-not,
  .tarif-bos {
    font-size: 13px;
    color: var(--ikincil);
  }

  .cipler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .vurus-cip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    padding: 4px 12px 4px 6px;
    border-radius: 999px;
    border: 1px solid var(--cizgi);
    background: var(--beyaz);
    color: var(--murekkep);
    font: inherit;
    font-size: 14px;
    font-weight: 700;
  }

  .vurus-cip.yan {
    border-color: var(--murekkep);
    box-shadow: 0 0 0 2px var(--vurgu);
  }

  .vurus-cip:disabled {
    opacity: 1;
  }

  .mini {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    font-style: normal;
    font-size: 12px;
    font-weight: 600;
  }

  .mini.v-D {
    background: #301c13;
    color: #fffdf7;
  }

  .mini.v-T {
    background: #e2a078;
    color: #301c13;
  }

  .mini.v-K {
    border: 2.5px solid #301c13;
    background: #fffdf7;
    color: #301c13;
  }

  .mini.v-S {
    border-radius: 6px;
    background: #f4c26f;
    color: #301c13;
    border: 2px solid #301c13;
  }

  .mini.v-H {
    width: 14px;
    height: 14px;
    border-radius: 2px;
    transform: rotate(45deg);
    background: #6d5847;
  }
</style>
