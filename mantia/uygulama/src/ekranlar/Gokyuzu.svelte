<script lang="ts">
  // Yıldız haritası: doğum gecesi doğum yerinden görünen gökyüzü (yukarı bakan birinin gördüğü gibi: kuzey üstte,
  // doğu solda). Kişi kendisi ya da eklediği biri için açabilir; paylaşım görseli tuvalde çizilir (1080x1350).
  // Saat bilinmiyorsa doğum gününün akşamı 22.00 alınır. Veri d3-celestial (BSD-3) ve Hipparcos'tan.
  import { onMount } from "svelte";
  import { t, yerel } from "../dil/dil";
  import { geri, kartPaylas, kayit, kisiler } from "../cekirdek/uygulama.svelte";
  import { saatDakika } from "../cekirdek/yardimci";
  import type { Dogum } from "../cekirdek/depo";
  import { gokyuzuHesapla, yildizRengi, yildizYaricapi, type Gokyuzu, type TakimyildizVerisi, type YildizVerisi } from "../gok/gokyuzu";
  import { yereldenUtc } from "../gok/zaman";
  import { cisimAdi } from "../icerik/anlamlar";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  type Secenek = { id: string; ad: string; dogum: Dogum };
  const secenekler = $derived<Secenek[]>([
    ...(kayit.profil?.dogum ? [{ id: "ben", ad: t("Me"), dogum: kayit.profil.dogum }] : []),
    ...kisiler().map((k) => ({ id: k.id, ad: k.ad, dogum: k.dogum })),
  ]);
  let secili = $state("ben");
  const kim = $derived(secenekler.find((s) => s.id === secili) ?? secenekler[0]);

  let veri = $state<{ yildiz: YildizVerisi; takimyildiz: TakimyildizVerisi } | null>(null);
  let cizgiler = $state(true);
  let adlar = $state(true);
  let paylasiliyor = $state(false);

  onMount(async () => {
    const [y, tk] = await Promise.all([import("../gok/veri/yildizlar.json"), import("../gok/veri/takimyildizlar.json")]);
    veri = { yildiz: y.default as unknown as YildizVerisi, takimyildiz: tk.default as unknown as TakimyildizVerisi };
  });

  const an = $derived(kim ? yereldenUtc(kim.dogum.tarih, kim.dogum.saat ?? "22:00", kim.dogum.yer.tz) : null);
  const gok = $derived<Gokyuzu | null>(veri && kim && an ? gokyuzuHesapla(an, kim.dogum.yer.enlem, kim.dogum.yer.boylam, veri) : null);
  const gunduz = $derived(!!gok?.cisimler.some((c) => c.cisim === "sun"));

  const tarihYazisi = $derived.by(() => {
    if (!kim) return "";
    const [y, a, g] = kim.dogum.tarih.split("-").map(Number);
    return new Date(y, a - 1, g).toLocaleDateString(yerel(), { day: "numeric", month: "long", year: "numeric" });
  });
  const saatYazisi = $derived.by(() => {
    if (!kim) return "";
    const [s, d] = (kim.dogum.saat ?? "22:00").split(":").map(Number);
    return saatDakika(new Date(2000, 0, 1, s, d));
  });
  const koordinat = $derived.by(() => {
    if (!kim) return "";
    const { enlem, boylam } = kim.dogum.yer;
    return `${Math.abs(enlem).toFixed(2)}° ${enlem >= 0 ? "N" : "S"}, ${Math.abs(boylam).toFixed(2)}° ${boylam >= 0 ? "E" : "W"}`;
  });

  const parlakAdlar = $derived(gok ? gok.yildizlar.filter((y) => y.ad && y.kadir < 1.6) : []);
  const yol = (n: { x: number; y: number }[]) => n.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(4)} ${p.y.toFixed(4)}`).join("");

  // ---------- paylaşım görseli ----------
  async function posterCiz(g: Gokyuzu): Promise<Blob | null> {
    await document.fonts?.ready;
    const G = 1080;
    const Y = 1350;
    const c = document.createElement("canvas");
    c.width = G;
    c.height = Y;
    const x = c.getContext("2d");
    if (!x) return null;
    const stil = getComputedStyle(document.documentElement);
    const baslikFont = stil.getPropertyValue("--baslik").trim() || "Georgia, serif";
    const govdeFont = stil.getPropertyValue("--govde").trim() || "sans-serif";

    x.fillStyle = "#0e0b15";
    x.fillRect(0, 0, G, Y);
    const mx = G / 2;
    const my = 560;
    const R = 440;
    const p = (n: { x: number; y: number }) => [mx + n.x * R, my + n.y * R] as const;

    const zemin = x.createRadialGradient(mx, my, 0, mx, my, R);
    zemin.addColorStop(0, "#1d1932");
    zemin.addColorStop(1, "#0c0a13");
    x.save();
    x.beginPath();
    x.arc(mx, my, R, 0, Math.PI * 2);
    x.fillStyle = zemin;
    x.fill();
    x.clip();

    if (cizgiler) {
      x.strokeStyle = "rgba(201,164,92,0.38)";
      x.lineWidth = 1.6;
      for (const tk of g.takimyildizlar)
        for (const parca of tk.cizgiler) {
          x.beginPath();
          parca.forEach((n, i) => (i ? x.lineTo(...p(n)) : x.moveTo(...p(n))));
          x.stroke();
        }
    }
    for (const s of g.yildizlar) {
      x.beginPath();
      x.arc(...p(s), Math.max(0.9, yildizYaricapi(s.kadir) * R), 0, Math.PI * 2);
      x.fillStyle = yildizRengi(s.bv);
      x.fill();
    }
    for (const cs of g.cisimler) {
      if (cs.cisim === "sun") continue;
      x.beginPath();
      x.arc(...p(cs), cs.cisim === "moon" ? 13 : 6, 0, Math.PI * 2);
      x.fillStyle = cs.cisim === "moon" ? "#efdcae" : "#f3d78f";
      x.fill();
    }
    if (adlar) {
      x.font = `500 17px ${govdeFont}`;
      x.fillStyle = "rgba(233,226,242,0.62)";
      x.textAlign = "center";
      for (const tk of g.takimyildizlar) if (tk.etiket) x.fillText(tk.ad.toUpperCase(), ...p(tk.etiket));
      x.fillStyle = "#f0d79c";
      x.font = `600 19px ${govdeFont}`;
      for (const cs of g.cisimler) if (cs.cisim !== "sun") x.fillText(cisimAdi(cs.cisim), p(cs)[0], p(cs)[1] - 18);
    }
    x.restore();

    x.beginPath();
    x.arc(mx, my, R, 0, Math.PI * 2);
    x.strokeStyle = "rgba(201,164,92,0.7)";
    x.lineWidth = 2;
    x.stroke();
    x.font = `700 20px ${govdeFont}`;
    x.fillStyle = "rgba(233,226,242,0.7)";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(t("N"), mx, my - R - 26);
    x.fillText(t("S"), mx, my + R + 26);
    x.fillText(t("E"), mx - R - 26, my);
    x.fillText(t("W"), mx + R + 26, my);

    x.textBaseline = "alphabetic";
    x.fillStyle = "#f2ece0";
    x.font = `500 58px ${baslikFont}`;
    x.fillText(secili === "ben" ? t("The night I was born") : t("The night {0} was born", kim!.ad), mx, 1118);
    x.fillStyle = "#dfbe7b";
    x.font = `600 28px ${govdeFont}`;
    x.fillText(`${kim!.dogum.yer.ad} · ${tarihYazisi}`, mx, 1170);
    x.fillStyle = "#aaa1b4";
    x.font = `500 24px ${govdeFont}`;
    x.fillText(`${saatYazisi} · ${koordinat}`, mx, 1210);
    x.fillStyle = "#c9a45c";
    x.font = `600 26px ${baslikFont}`;
    x.fillText("Mantia", mx, 1300);
    return new Promise((r) => c.toBlob((b) => r(b), "image/png"));
  }

  async function paylas() {
    if (!gok || paylasiliyor) return;
    paylasiliyor = true;
    try {
      const b = await posterCiz(gok);
      if (b) await kartPaylas(b, "mantia-star-map.png", t("The sky the night I was born, from Mantia."));
    } finally {
      paylasiliyor = false;
    }
  }
</script>

<div class="ekran gece">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geri}><Simge ad="geri" /></button>
    <span class="ust-baslik">{t("Star map")}</span>
    <button class="ikon-dugme" aria-label={t("Share")} onclick={paylas} disabled={!gok || paylasiliyor}><Simge ad="paylas" /></button>
  </header>

  <div class="icerik">
    {#if !kim}
      <p class="bos">{t("Add your birth details to see the sky the night you were born.")}</p>
    {:else}
      {#if secenekler.length > 1}
        <div class="kisiler" role="radiogroup" aria-label={t("Whose sky?")}>
          {#each secenekler as s (s.id)}
            <button role="radio" aria-checked={secili === s.id} class={["cip", { sec: secili === s.id }]} onclick={() => (secili = s.id)}>{s.ad}</button>
          {/each}
        </div>
      {/if}

      <figure class="harita">
        {#if gok}
          <svg viewBox="-1.16 -1.16 2.32 2.32" role="img" aria-label={t("The sky over {0} on {1}", kim.dogum.yer.ad, tarihYazisi)}>
            <defs>
              <radialGradient id="gok-zemin">
                <stop offset="0%" stop-color="#1d1932" />
                <stop offset="100%" stop-color="#0c0a13" />
              </radialGradient>
              <clipPath id="ufuk"><circle r="1" /></clipPath>
            </defs>
            <circle r="1" fill="url(#gok-zemin)" />
            <g clip-path="url(#ufuk)">
              {#if cizgiler}
                {#each gok.takimyildizlar as tk (tk.id)}
                  {#each tk.cizgiler as parca, i (i)}
                    <path d={yol(parca)} class="takim" />
                  {/each}
                {/each}
              {/if}
              {#each gok.yildizlar as s, i (i)}
                <circle cx={s.x.toFixed(4)} cy={s.y.toFixed(4)} r={yildizYaricapi(s.kadir).toFixed(4)} fill={yildizRengi(s.bv)} />
              {/each}
              {#each gok.cisimler as c (c.cisim)}
                {#if c.cisim !== "sun"}
                  <circle cx={c.x.toFixed(4)} cy={c.y.toFixed(4)} r={c.cisim === "moon" ? 0.03 : 0.014} class={c.cisim === "moon" ? "ay" : "gezegen"} />
                {/if}
              {/each}
              {#if adlar}
                {#each gok.takimyildizlar as tk (tk.id)}
                  {#if tk.etiket}<text x={tk.etiket.x.toFixed(4)} y={tk.etiket.y.toFixed(4)} class="takim-ad" text-anchor="middle">{tk.ad.toUpperCase()}</text>{/if}
                {/each}
                {#each parlakAdlar as s (s.ad)}
                  <text x={(s.x + 0.022).toFixed(4)} y={(s.y + 0.012).toFixed(4)} class="yildiz-ad">{s.ad}</text>
                {/each}
                {#each gok.cisimler as c (c.cisim)}
                  {#if c.cisim !== "sun"}<text x={c.x.toFixed(4)} y={(c.y - 0.045).toFixed(4)} class="gezegen-ad" text-anchor="middle">{cisimAdi(c.cisim)}</text>{/if}
                {/each}
              {/if}
            </g>
            <circle r="1" class="ufuk" />
            <text x="0" y="-1.075" class="yon" text-anchor="middle" dominant-baseline="central">{t("N")}</text>
            <text x="0" y="1.075" class="yon" text-anchor="middle" dominant-baseline="central">{t("S")}</text>
            <text x="-1.075" y="0" class="yon" text-anchor="middle" dominant-baseline="central">{t("E")}</text>
            <text x="1.075" y="0" class="yon" text-anchor="middle" dominant-baseline="central">{t("W")}</text>
          </svg>
        {:else}
          <div class="yukleniyor" aria-busy="true"><Simge ad="gokyuzu" boyut={32} kalinlik={1.4} /></div>
        {/if}
        <figcaption>
          <h1 class="h2">{secili === "ben" ? t("The night you were born") : t("The night {0} was born", kim.ad)}</h1>
          <p class="yer-adi">{kim.dogum.yer.ad} · {tarihYazisi}</p>
          <p class="ince">{saatYazisi} · {koordinat}</p>
        </figcaption>
      </figure>

      {#if !kim.dogum.saat}
        <p class="not">{t("Birth time unknown, so this shows 10 PM on the birthday. Add the time for the exact sky.")}</p>
      {/if}
      {#if gunduz}
        <p class="not">{t("The Sun was up at this moment: these are the stars hidden behind the daylight.")}</p>
      {/if}

      <div class="denetim">
        <button class={["cip", { sec: cizgiler }]} aria-pressed={cizgiler} onclick={() => (cizgiler = !cizgiler)}>{t("Constellation lines")}</button>
        <button class={["cip", { sec: adlar }]} aria-pressed={adlar} onclick={() => (adlar = !adlar)}>{t("Names")}</button>
      </div>
      <button class="dugme paylas" onclick={paylas} disabled={!gok || paylasiliyor}>
        <Simge ad="paylas" boyut={19} />{paylasiliyor ? t("Preparing…") : t("Share as image")}
      </button>
      <p class="kaynak">{t("Looking straight up: north at the top, east on the left. Star data: Hipparcos via d3-celestial (BSD-3-Clause).")}</p>
    {/if}
  </div>
</div>

<style>
  .gece {
    background: var(--gok);
    color: var(--gok-yazi);
    --murekkep: var(--gok-yazi);
    --ikincil: #b3aac2;
    --cizgi: var(--gok-cizgi);
  }
  .ust-baslik {
    flex: 1;
    font-weight: 700;
    text-align: center;
  }
  .icerik {
    padding-bottom: calc(32px + var(--alt));
  }
  .bos {
    margin-top: 40px;
    color: var(--ikincil);
    text-align: center;
  }
  .kisiler {
    display: flex;
    gap: 6px;
    margin-top: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .cip {
    border: 1px solid var(--gok-cizgi);
    background: transparent;
    color: var(--gok-yazi);
  }
  .cip.sec {
    border-color: #c9a45c;
    background: rgb(201 164 92 / 16%);
    color: #ecd29a;
  }
  .harita {
    margin: 18px 0 0;
  }
  svg,
  .yukleniyor {
    display: block;
    width: 100%;
    max-width: 520px;
    aspect-ratio: 1;
    margin-inline: auto;
  }
  .yukleniyor {
    display: grid;
    place-items: center;
    color: #6f6781;
    animation: nabiz 1.3s ease-in-out infinite;
  }
  @keyframes nabiz {
    50% {
      opacity: 0.4;
    }
  }
  .takim {
    fill: none;
    stroke: rgb(201 164 92 / 38%);
    stroke-width: 0.0035;
  }
  .ay {
    fill: #efdcae;
  }
  .gezegen {
    fill: #f3d78f;
  }
  .takim-ad {
    fill: rgb(233 226 242 / 48%);
    font-family: var(--govde);
    font-size: 0.03px;
    font-weight: 600;
    letter-spacing: 0.004px;
  }
  .yildiz-ad {
    fill: rgb(233 226 242 / 70%);
    font-family: var(--govde);
    font-size: 0.032px;
  }
  .gezegen-ad {
    fill: #f0d79c;
    font-family: var(--govde);
    font-size: 0.036px;
    font-weight: 700;
  }
  .ufuk {
    fill: none;
    stroke: rgb(201 164 92 / 70%);
    stroke-width: 0.006;
  }
  .yon {
    fill: rgb(233 226 242 / 70%);
    font-family: var(--govde);
    font-size: 0.05px;
    font-weight: 800;
  }
  figcaption {
    margin-top: 18px;
    text-align: center;
  }
  figcaption .h2 {
    color: #f2ece0;
  }
  .yer-adi {
    margin-top: 6px;
    color: #dfbe7b;
    font-weight: 650;
  }
  .ince {
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
  }
  .not {
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.5;
    text-align: center;
  }
  .denetim {
    display: flex;
    justify-content: center;
    gap: 8px;
    margin-top: 18px;
  }
  .paylas {
    display: flex;
    gap: 9px;
    width: 100%;
    margin-top: 16px;
  }
  .kaynak {
    margin-top: 16px;
    color: #7d7590;
    font-size: 12.5px;
    line-height: 1.5;
    text-align: center;
  }
</style>
