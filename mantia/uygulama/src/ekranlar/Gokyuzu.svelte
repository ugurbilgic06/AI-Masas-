<script lang="ts">
  // Yıldız haritası: doğum gecesi doğum yerinden görünen gökyüzü (yukarı bakan birinin gördüğü gibi: kuzey üstte,
  // doğu solda). Kişi kendisi ya da eklediği biri için açabilir; paylaşım görseli tuvalde çizilir (1080x1350).
  // Saat bilinmiyorsa doğum gününün akşamı 22.00 alınır. Veri d3-celestial (BSD-3) ve Hipparcos'tan.
  import { onMount } from "svelte";
  import { t } from "../dil/dil";
  import { saatDakika, tarih } from "../dil/tarih";
  import { geri, git, kartPaylas, kayit, kisiler } from "../cekirdek/uygulama.svelte";
  import type { Dogum } from "../cekirdek/depo";
  import { gokyuzuHesapla, yildizRengi, yildizYaricapi, type Gokyuzu, type TakimyildizVerisi, type YildizVerisi } from "../gok/gokyuzu";
  import { yereldenUtc } from "../gok/zaman";
  import { etiketAdaylari, etiketleriYerlestir, type EtiketOlcusu } from "../gok/etiketler";
  import { cisimAdi } from "../icerik/anlamlar";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Acilir from "../tasarim/bilesenler/Acilir.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import PaylasimSatiri from "../tasarim/bilesenler/PaylasimSatiri.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";
  import { hareketAz } from "../tasarim/hareket";
  import { sigdir } from "../tasarim/sigdir";
  import type { Paylasim } from "../paylasim/paylas";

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
    return tarih(new Date(y, a - 1, g), { day: "numeric", month: "long", year: "numeric" });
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

  // Adlar çakışmadan yerleşir (gezegen > parlak yıldız > takımyıldız); ölçüler aşağıdaki .takim-ad, .yildiz-ad, .gezegen-ad
  // yazı boylarıyla aynı (birim çemberde), genişlik yazı tipinin harf başına ortalaması (takımyıldızda harf aralığı dahil).
  const AY_R = 0.055;
  const SVG_OLCU: EtiketOlcusu = { gezegen: { boy: 0.07, genislik: 0.6 }, yildiz: { boy: 0.06, genislik: 0.56 }, takim: { boy: 0.056, genislik: 0.74 } };
  const etiketler = $derived(gok ? etiketleriYerlestir(etiketAdaylari(gok, { cisimAdi, ayR: AY_R, gezegenR: 0.014, yildizlar: true }), SVG_OLCU) : []);
  const ETIKET_SINIFI = { takim: "takim-ad", yildiz: "yildiz-ad", gezegen: "gezegen-ad" } as const;
  /** Doğu ve batı çemberin yanındadır: bir harften uzunsa (İbranice, Tayca) çember boyunca yazılır. */
  const yan = (ad: string, yon: 1 | -1) => `translate(${1.07 * yon} 0)${ad.length > 1 ? ` rotate(${90 * yon})` : ""}`;
  const yol = (n: { x: number; y: number }[]) => n.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(4)} ${p.y.toFixed(4)}`).join("");

  // Derinlik: gök üç kattır (sönük yıldızlar geride, parlaklar önde). Parmak gezince katlar farklı kayar, çerçeve yerinde durur.
  const katlar = $derived(gok ? [gok.yildizlar.filter((s) => s.kadir >= 3.6), gok.yildizlar.filter((s) => s.kadir < 3.6 && s.kadir >= 2), gok.yildizlar.filter((s) => s.kadir < 2)] : []);
  const ay = $derived(gok?.cisimler.find((c) => c.cisim === "moon"));
  const yuzde = (v: number) => `${(((v + 1.14) / 2.28) * 100).toFixed(2)}%`;
  function kaydirt(el: HTMLElement) {
    if (hareketAz()) return;
    const yaz = (x: number, y: number) => {
      el.style.setProperty("--kx", x.toFixed(3));
      el.style.setProperty("--ky", y.toFixed(3));
    };
    const oynat = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const sinirla = (v: number) => Math.min(1, Math.max(-1, v));
      yaz(sinirla(((e.clientX - r.x) / r.width) * 2 - 1), sinirla(((e.clientY - r.y) / r.height) * 2 - 1));
    };
    const birak = () => yaz(0, 0);
    el.addEventListener("pointermove", oynat);
    for (const o of ["pointerup", "pointerleave", "pointercancel"] as const) el.addEventListener(o, birak);
    return () => {
      el.removeEventListener("pointermove", oynat);
      for (const o of ["pointerup", "pointerleave", "pointercancel"] as const) el.removeEventListener(o, birak);
    };
  }

  const ayBoyu = Math.round((Math.min(544, window.innerWidth) / 2.28) * 2 * AY_R);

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
    // Paylaşım görseli her görünümde gece göğüdür: renkler temel.css'teki --gok-* değişkenlerinden okunur.
    const renk = (ad: string, yedek: string) => stil.getPropertyValue(ad).trim() || yedek;
    const saydamlik = (hex: string, a: number) => {
      const h = hex.replace("#", "");
      return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
    };
    const gok = renk("--gok", "#0b1020"), gokDerin = renk("--gok-derin", "#090e1b");
    const altin = renk("--gok-altin", "#ebcc94"), yazi = renk("--gok-yazi", "#fbf4e5"), ikincil = renk("--gok-ikincil", "#cbd0e0");

    x.fillStyle = gok;
    x.fillRect(0, 0, G, Y);
    const mx = G / 2;
    const my = 560;
    const R = 440;
    const p = (n: { x: number; y: number }) => [mx + n.x * R, my + n.y * R] as const;

    x.save();
    x.beginPath();
    x.arc(mx, my, R, 0, Math.PI * 2);
    x.fillStyle = gokDerin;
    x.fill();
    x.clip();

    if (cizgiler) {
      x.strokeStyle = saydamlik(altin, 0.38);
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
      // Ay ekrandaki gerçek yüzü ve evresiyle çizilir.
      const yuz = cs.cisim === "moon" ? document.querySelector<HTMLCanvasElement>(".gok-ayi canvas") : null;
      if (yuz) {
        const [ax, ay] = p(cs);
        x.save();
        x.beginPath();
        x.arc(ax, ay, 24, 0, Math.PI * 2);
        x.clip();
        x.drawImage(yuz, ax - 24, ay - 24, 48, 48);
        x.restore();
        continue;
      }
      x.beginPath();
      x.arc(...p(cs), cs.cisim === "moon" ? 13 : 6, 0, Math.PI * 2);
      x.fillStyle = cs.cisim === "moon" ? yazi : altin;
      x.fill();
    }
    if (adlar) {
      // Paylaşım görselinde yıldız adları yok; gezegen ve takımyıldız adları ekrandaki gibi çakışmadan yerleşir.
      const olcu: EtiketOlcusu = { gezegen: { boy: 19 / R, genislik: 0.62 }, takim: { boy: 17 / R, genislik: 0.7 } };
      const adaylar = etiketAdaylari(g, { cisimAdi, ayR: 24 / R, gezegenR: 6 / R, yildizlar: false });
      for (const e of etiketleriYerlestir(adaylar, olcu)) {
        x.font = e.tur === "takim" ? `500 17px ${govdeFont}` : `600 19px ${govdeFont}`;
        x.fillStyle = e.tur === "takim" ? saydamlik(ikincil, 0.62) : altin;
        x.textAlign = e.hiza === "middle" ? "center" : e.hiza === "start" ? "left" : "right";
        x.fillText(e.metin, ...p({ x: e.tx, y: e.ty }));
      }
    }
    x.restore();

    x.beginPath();
    x.arc(mx, my, R, 0, Math.PI * 2);
    x.strokeStyle = saydamlik(altin, 0.7);
    x.lineWidth = 2;
    x.stroke();
    x.font = `700 20px ${govdeFont}`;
    x.fillStyle = saydamlik(ikincil, 0.7);
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(t("N"), mx, my - R - 26);
    x.fillText(t("S"), mx, my + R + 26);
    x.fillText(t("E"), mx - R - 26, my);
    x.fillText(t("W"), mx + R + 26, my);

    x.textBaseline = "alphabetic";
    x.fillStyle = yazi;
    x.font = `500 58px ${baslikFont}`;
    x.fillText(secili === "ben" ? t("The night I was born") : t("The night {0} was born", kim!.ad), mx, 1118);
    x.fillStyle = altin;
    x.font = `600 28px ${govdeFont}`;
    x.fillText(`${kim!.dogum.yer.ad} · ${tarihYazisi}`, mx, 1170);
    x.fillStyle = ikincil;
    x.font = `500 24px ${govdeFont}`;
    x.fillText(`${saatYazisi} · ${koordinat}`, mx, 1210);
    x.fillStyle = altin;
    x.font = `600 26px ${baslikFont}`;
    x.fillText("Mantia", mx, 1300);
    return new Promise((r) => c.toBlob((b) => r(b), "image/png"));
  }

  const posterMetni = () => (secili === "ben" ? t("The sky the night I was born, from Mantia.") : t("The sky the night {0} was born, from Mantia.", kim?.ad ?? ""));

  /** Paylaşım düğmeleri için poster (çizilemezse yalnız metin). */
  async function posterHazirla(): Promise<Paylasim | null> {
    if (!gok) return null;
    return { gorsel: await posterCiz(gok), ad: "mantia-star-map.png", metin: posterMetni() };
  }

  async function paylas() {
    if (!gok || paylasiliyor) return;
    paylasiliyor = true;
    try {
      const b = await posterCiz(gok);
      if (b) await kartPaylas(b, "mantia-star-map.png", posterMetni());
    } finally {
      paylasiliyor = false;
    }
  }
</script>

<div class="ekran gece">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geri}><Simge ad="geri" /></button>
    <span class="ust-baslik" {@attach sigdir()}>{t("Star map")}</span>
    <button class="ikon-dugme" aria-label={t("Share")} onclick={paylas} disabled={!gok || paylasiliyor}><Simge ad="paylas" kalinlik={2} /></button>
  </header>

  <div class="icerik">
    {#if !kim}
      <div class="harita">
        <div class="kure" aria-hidden="true"><div class="cerceve"></div><div class="bos-gok"><Yildizlar adet={120} /></div></div>
      </div>
      <h1 class="h3 bos">{t("Add your birth details to see the sky the night you were born.")}</h1>
      <button class="dugme" onclick={() => git("kurulum")}>{t("Add birth details")}</button>
    {:else}
      {#if secenekler.length > 1}
        <div class="kisiler" role="radiogroup" aria-label={t("Whose sky?")}>
          {#each secenekler as s (s.id)}
            <button role="radio" aria-checked={secili === s.id} class={["cip", { sec: secili === s.id }]} onclick={() => (secili = s.id)}>{s.ad}</button>
          {/each}
        </div>
      {/if}

      <figure class="harita">
        {#key secili}
          <div class="kure" aria-busy={!gok} {@attach kaydirt}>
            <div class="cerceve" aria-hidden="true"></div>
            <svg viewBox="-1.14 -1.14 2.28 2.28" role="img" aria-label={t("The sky over {0} on {1}", kim.dogum.yer.ad, tarihYazisi)}>
              <defs>
                <clipPath id="ufuk"><circle r="1" /></clipPath>
                <radialGradient id="gok-kubbe">
                  <stop offset="0.1" class="basucu" />
                  <stop offset="0.66" class="orta-gok" />
                  <stop offset="1" class="ufka-yakin" />
                </radialGradient>
                <radialGradient id="yildiz-hale">
                  <stop offset="0" class="hale-ic" />
                  <stop offset="1" class="hale-dis" />
                </radialGradient>
              </defs>
              <circle r="1" fill="url(#gok-kubbe)" />
              {#if gok}
                <g clip-path="url(#ufuk)">
                  <g class="gok-ici">
                    {#each katlar as kat, i (i)}
                      <g class={["kat", `k${i}`]}>
                        {#if i === 2 && cizgiler}
                          <g class="cizgiler">
                            {#each gok.takimyildizlar as tk (tk.id)}
                              {#each tk.cizgiler as parca, j (j)}<path d={yol(parca)} class="takim" />{/each}
                            {/each}
                          </g>
                        {/if}
                        {#each kat as s, j (j)}
                          {#if i === 2}<circle cx={s.x.toFixed(4)} cy={s.y.toFixed(4)} r={(yildizYaricapi(s.kadir) * 4.5).toFixed(4)} fill="url(#yildiz-hale)" />{/if}
                          <circle cx={s.x.toFixed(4)} cy={s.y.toFixed(4)} r={yildizYaricapi(s.kadir).toFixed(4)} fill={yildizRengi(s.bv)} />
                        {/each}
                        {#if i === 2}
                          {#each gok.cisimler as c (c.cisim)}
                            {#if c.cisim !== "sun" && c.cisim !== "moon"}
                              <circle cx={c.x.toFixed(4)} cy={c.y.toFixed(4)} r="0.05" fill="url(#yildiz-hale)" />
                              <circle cx={c.x.toFixed(4)} cy={c.y.toFixed(4)} r="0.014" class="gezegen" />
                            {/if}
                          {/each}
                          {#if adlar}
                            <g class="adlar">
                              {#each etiketler as e (e.tur + ":" + e.metin)}
                                <text x={e.tx.toFixed(4)} y={e.ty.toFixed(4)} class={ETIKET_SINIFI[e.tur]} text-anchor={e.hiza}>{e.metin}</text>
                              {/each}
                            </g>
                          {/if}
                        {/if}
                      </g>
                    {/each}
                  </g>
                </g>
              {/if}
              <circle r="1" class="ufuk" />
              <text x="0" y="-1.07" class="yon" text-anchor="middle" dominant-baseline="central">{t("N")}</text>
              <text x="0" y="1.07" class="yon" text-anchor="middle" dominant-baseline="central">{t("S")}</text>
              <text class="yon" transform={yan(t("E"), -1)} text-anchor="middle" dominant-baseline="central">{t("E")}</text>
              <text class="yon" transform={yan(t("W"), 1)} text-anchor="middle" dominant-baseline="central">{t("W")}</text>
            </svg>
            {#if gok?.ay && ay}
              <span class="gok-ayi" style:left={yuzde(ay.x)} style:top={yuzde(ay.y)} aria-hidden="true"><AyEvresi aci={gok.ay.aci} aydinlik={gok.ay.aydinlik} boyut={ayBoyu} /></span>
            {/if}
          </div>
        {/key}
        <figcaption>
          <h1 class="h2">{secili === "ben" ? t("The night you were born") : t("The night {0} was born", kim.ad)}</h1>
          <p class="yer-adi ayrik"><span>{kim.dogum.yer.ad}</span><span>{tarihYazisi}</span></p>
        </figcaption>
      </figure>

      {#if !kim.dogum.saat}
        <p class="not">{t("Birth time unknown, so this shows 10 PM on the birthday. Add the time for the exact sky.")}</p>
      {/if}

      <div class="denetim">
        <button class={["cip", { sec: cizgiler }]} aria-pressed={cizgiler} onclick={() => (cizgiler = !cizgiler)}>{t("Constellation lines")}</button>
        <button class={["cip", { sec: adlar }]} aria-pressed={adlar} onclick={() => (adlar = !adlar)}>{t("Names")}</button>
      </div>
      {#if gok}
        {#key `${secili}:${cizgiler}:${adlar}`}<PaylasimSatiri hazirla={posterHazirla} baslik={t("Share your star map")} />{/key}
      {/if}
      <div class="ayrinti">
        <Acilir baslik={t("More")}>
          <p class="ince ayrik"><span>{saatYazisi}</span><span dir="ltr">{koordinat}</span></p>
          {#if gunduz}<p class="not">{t("The Sun was up at this moment: these are the stars hidden behind the daylight.")}</p>{/if}
          <p class="not">{t("Looking straight up: north at the top, east on the left. Star data: Hipparcos via d3-celestial (BSD-3-Clause).")}</p>
        </Acilir>
      </div>
    {/if}
  </div>
</div>

<style>
.gece {
  background-color: var(--gok);
  background-image: var(--gok-zemin);
  background-size: 100% 100%;
  color: var(--gok-yazi);
  --murekkep: var(--gok-yazi);
  --ikincil: var(--gok-ikincil);
  --cizgi: var(--gok-cizgi);
  --keten: var(--gok-yuzey);
  --odak: var(--gok-altin);
  --pasif: var(--gok-yuzey);
  --pasif-yazi: var(--gok-soluk);
  --marka-siyah-sinir: var(--gok-cizgi);
  --kart-isik: var(--gok-kagit);
  --kagit-dugme: var(--gok-dugme);
  --eylem-isik: var(--gok-secili);
  --eylem-yazi: var(--gok);
}

.icerik {
  padding-bottom: calc(2rem + var(--alt));
}

.bos {
  position: relative;
  margin-block: 1.75rem 1.25rem;
  text-align: center;
}

.bos-gok {
  position: absolute;
  inset: 6.1%;
  overflow: hidden;
  border-radius: 50%;
  background: var(--gok-derin);
}

.kisiler {
  display: flex;
  gap: 0.5rem;
  margin: 0.25rem -0.375rem 0;
  overflow-x: auto;
  padding: 0.375rem;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
}

.cip {
  flex: 0 0 auto;
  max-width: 100%;
  padding-inline: 1.125rem;
  scroll-snap-align: start;
}

.denetim .cip {
  flex: 0 1 auto;
}

/* Gök kenardan kenara: adlar okunacak kadar büyük kalır. */
.harita {
  margin: 0.75rem calc(-1 * var(--kenar)) 0;
}

.kure {
  --kx: 0;
  --ky: 0;
  position: relative;
  width: 100%;
  max-width: 34rem;
  aspect-ratio: 1;
  margin-inline: auto;
  /* Sağdan sola dillerde de gök aynıdır: adların hizası noktasına göredir. */
  direction: ltr;
  /* Yana gezen parmak göğü kaydırır, aşağı kaydırma sayfanındır. */
  touch-action: pan-y;
}

/* Pirinç çember: göğün içine bakılan pencere. */
.cerceve {
  position: absolute;
  inset: 0.75%;
  border-radius: 50%;
  background: var(--gok-cerceve);
  box-shadow: var(--gok-kure-golge);
}

svg {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}

.basucu {
  stop-color: var(--gok-basucu);
}

.orta-gok {
  stop-color: var(--gok);
}

.ufka-yakin {
  stop-color: var(--gok-ufuk);
}

.hale-ic {
  stop-color: var(--yildiz);
  stop-opacity: 0.5;
}

.hale-dis {
  stop-color: var(--yildiz);
  stop-opacity: 0;
}

/* Gök yavaşça yerine döner; çizgiler ve adlar yıldızların arkasından belirir. */
.gok-ici {
  animation: don 1400ms var(--egri);
}

.cizgiler,
.adlar {
  animation: ac 700ms ease-out 500ms backwards;
}

.gok-ayi {
  animation: ac 700ms ease-out 700ms backwards;
}

@keyframes don {
  from {
    opacity: 0;
    transform: rotate(-16deg) scale(1.1);
  }
}

@keyframes ac {
  from {
    opacity: 0;
  }
}

.kat,
.gok-ayi {
  transition: transform 320ms var(--egri);
}

.k0 {
  transform: translate(calc(var(--kx) * 0.006px), calc(var(--ky) * 0.006px));
}

.k1 {
  transform: translate(calc(var(--kx) * -0.006px), calc(var(--ky) * -0.006px));
}

.k2 {
  transform: translate(calc(var(--kx) * -0.018px), calc(var(--ky) * -0.018px));
}

.gok-ayi {
  position: absolute;
  translate: -50% -50%;
  transform: translate(calc(var(--kx) * -5px), calc(var(--ky) * -5px));
  pointer-events: none;
}

.takim {
  fill: none;
  stroke: var(--gok-altin-cizgi);
  stroke-width: 0.0038;
  opacity: 0.68;
}

.gezegen {
  fill: var(--gok-altin);
}

.takim-ad,
.yildiz-ad,
.gezegen-ad {
  font-family: var(--govde);
  paint-order: stroke fill;
  stroke: var(--gok-derin);
  stroke-width: 0.012;
  stroke-linejoin: round;
}

.takim-ad {
  fill: var(--gok-soluk);
  font-size: 0.0035rem;
  font-weight: 550;
  letter-spacing: 0.055em;
}

.yildiz-ad {
  fill: var(--gok-ikincil);
  font-size: 0.00375rem;
  font-weight: 480;
}

.gezegen-ad {
  fill: var(--gok-altin);
  font-size: 0.004375rem;
  font-weight: 720;
}

.ufuk {
  fill: none;
  stroke: var(--gok-derin);
  stroke-width: 0.012;
}

.yon {
  fill: var(--gok-derin);
  font-family: var(--govde);
  font-size: 0.005rem;
  font-weight: 800;
}

figcaption {
  /* Kürenin gölgesi yazının altında kalır. */
  position: relative;
  margin-top: 1rem;
  padding-inline: var(--kenar);
}

figcaption .h2 {
  color: var(--gok-yazi);
}

.yer-adi {
  margin-top: 0.625rem;
  font-size: 1.0625rem;
  font-weight: 630;
}

.ince {
  color: var(--gok-ikincil);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.not {
  max-width: 44ch;
  margin-top: 0.875rem;
  color: var(--gok-ikincil);
  line-height: 1.5;
  text-wrap: pretty;
}

.denetim {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.375rem;
}

.ayrinti {
  margin-top: 1.25rem;
  border-top: 1px solid var(--gok-yuzey);
}
</style>
