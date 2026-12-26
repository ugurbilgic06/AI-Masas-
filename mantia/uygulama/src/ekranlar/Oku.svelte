<script lang="ts">
  import { MediaQuery } from "svelte/reactivity";
  import { t } from "../dil/dil";
  import { yuzde } from "../dil/sayi";
  import { aboneMi, defter, devamiBirak, devamKaydi, durum, elKapali, geri, git, isaretAdi, kaydirmaYeri, kayit, oneriyiAc, panelAc, planAdi, profilVar, servisMesaji, sonOkuma, sonOkumayiGizle, ucretliKapali, ui, DEVAM_MS, SON_OKUMA_MS } from "../cekirdek/uygulama.svelte";
  import { sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { gorusmeBicimi, turBul } from "../okuma/turler";
  import { kartAdi } from "../okuma/tarot";
  import { ayDurumu, geriGidenler } from "../gok/gunluk";
  import { evreAdi } from "../icerik/anlamlar";
  import { acilimKartlari, turResmi } from "../tasarim/okuma/gorseller";
  import "../tasarim/okuma/okuma.css";
  import ayDokusu from "../tasarim/okuma/ay.webp";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import Marka from "../tasarim/bilesenler/Marka.svelte";
  import OkumaTurleri from "../tasarim/bilesenler/OkumaTurleri.svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";

  let an = $state(Date.now());
  const kisaEkran = new MediaQuery("(max-height: 640px)");
  const simdi = $derived(new Date(an));
  const ay = $derived(ayDurumu(simdi));
  const retrolar = $derived(geriGidenler(simdi).filter((c) => c !== "pluto"));
  const saat = $derived(simdi.getHours());
  const selam = $derived(saat < 5 ? t("Good night") : saat < 12 ? t("Good morning") : saat < 18 ? t("Good afternoon") : t("Good evening"));
  const ad = $derived(kayit.profil?.ad);
  const kalanDk = $derived(durum.kalan_sn == null ? null : Math.floor(durum.kalan_sn / 60));
  const mesaj = $derived(servisMesaji());

  const son = $derived.by(() => {
    const k = devamKaydi(an) ?? sonOkuma(an);
    if (!k || mesaj || (k.tur === "el" && elKapali())) return null;
    const tur = turBul(k.tur);
    const yarim = "kimlik" in k;
    const dk = yarim ? Math.max(0, Math.floor((an - k.t) / 60000)) : 0;
    const once = yarim ? (dk ? t("{0} min ago", dk) : t("just now")) : sonZaman(k.son ?? k.zaman, an);
    const bitis = yarim ? k.t + DEVAM_MS : (k.son ?? k.zaman) + SON_OKUMA_MS;
    const kamera = tur.kamera && !k.cekilen?.length && k.atilan?.length !== 6;
    const id = yarim ? k.defterId : k.id;
    const ayrintiAdi = id ? t("Open journal") : t("Get ready");
    const kapatAdi = yarim ? t("Abandon unfinished reading") : t("Hide last reading");
    return { k, tur, once, bitis, kamera, id, ayrintiAdi, kapatAdi, kartlar: acilimKartlari(k).slice(0, 3) };
  });

  // Açık bırakılan ekranda hem gün/saat hem de önerinin geçerliliği değişebilir.
  $effect(() => {
    const dakika = son && "kimlik" in son.k ? 60000 - (an - son.k.t) % 60000 : Infinity;
    const bekle = Math.min(60000 - an % 60000, dakika, son ? son.bitis - an + 1 : Infinity);
    const id = window.setTimeout(() => an = Date.now(), bekle);
    return () => clearTimeout(id);
  });

  function kapat() {
    if (!son) return;
    const k = son.k;
    if ("kimlik" in k) {
      if (k.defterId) sonOkumayiGizle(k.defterId);
      devamiBirak();
    } else sonOkumayiGizle(k.id);
  }

  function ayrinti() {
    if (!son) return;
    const { k, id } = son;
    if (!id || !defter().some((x) => x.id === id)) return oneriyiAc(k);
    ui.kayitId = id;
    git("kayit");
  }
</script>

<svelte:document onvisibilitychange={() => { if (!document.hidden) an = Date.now(); }} />

{#snippet uyari()}
  <footer class="keten kenarlar">
    <p class="yasal">{t("Mantia is for entertainment and self-reflection. Your guide is an AI.")}</p>
  </footer>
{/snippet}

<div class="okuma-sayfasi ana">
  <div class="ekran oku" {@attach kaydirmaYeri("oku")}>
    <div class={["gece kenarlar", { onerili: son }]}>
      <div class="icerik">
        <header>
          <Marka boyut={20} />
          <button class="dakika" onclick={() => git("abonelik")} disabled={ucretliKapali()}>
            <Simge ad="saat" boyut={17} />
            <span>
              {#if aboneMi()}
                {kalanDk == null ? planAdi(durum.plan) : t("{0} · {1} min", planAdi(durum.plan), kalanDk)}
              {:else if kalanDk != null && kalanDk > 0}
                {t("{0} free min", kalanDk)}
              {:else}
                {t("Get minutes")}
              {/if}
            </span>
            <Simge ad="sag" boyut={18} />
          </button>
        </header>
        <h1>
          <button class="selam" onclick={() => git("bugun")}>
            <span>{ad ? t("{0}, {1}", selam, ad) : selam}</span>
            <time>{tarihYaz(an)}</time>
          </button>
        </h1>
        <button class="gok" onclick={() => git("bugun")}>
          <span class="ay"><AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={62} doku={ayDokusu} /></span>
          <span class="evre">
            <b>{t("Moon in {0}", isaretAdi(ay.isaret))}</b>
            <small>{evreAdi(ay.evre)} {yuzde(ay.aydinlik)}</small>
          </span>
          {#if retrolar.length}
            <span class="retrolar">
              {#each retrolar as c (c)}
                <span>{t("{0} retrograde", t(c.charAt(0).toUpperCase() + c.slice(1)))}</span>
              {/each}
            </span>
          {/if}
          <Simge ad="sag" boyut={16} />
        </button>

        {#if son}
          <section class="devam">
            <div class="kayit-adi">
              <button onclick={ayrinti}><b>{son.tur.ad()}</b> <span>· {son.once}</span> <span class="okuma-okuyucu">{son.ayrintiAdi}</span></button>
              <button class="kapat" onclick={kapat} aria-label={son.kapatAdi}><Simge ad="kapat" boyut={19} /></button>
            </div>
            <button class="onizleme" onclick={ayrinti}>
              <span class="okuma-okuyucu">{son.ayrintiAdi}</span>
              <span class={["yelpaze", { iki: son.kartlar.length === 2 }]}>
                {#each son.kartlar as kart}
                  <img class={["okuma-karti", { ters: kart.ters }]} src={kart.resim} alt={kartAdi(kart.kart) + (kart.ters ? " (" + t("Reversed") + ")" : "")} />
                {:else}
                  {#if son.tur.id === "tarot"}
                    <span class="deste" role="img" aria-label={son.tur.ad()}><Simge ad="kart" boyut={96} kalinlik={0.8} /></span>
                  {:else}
                    <img class="nesne" src={turResmi(son.tur.id)} alt={son.tur.ad()} />
                  {/if}
                {/each}
              </span>
              {#if son.k.niyet?.trim()}<span class="soru" dir="auto">{son.k.niyet}</span>{/if}
            </button>
            <button class="dugme surdur" onclick={() => son && oneriyiAc(son.k)}>
              <Simge ad={son.kamera ? "kamera" : "mik"} boyut={22} kalinlik={2} />
              {t("Continue your reading")}
              <span class="okuma-okuyucu">{gorusmeBicimi(son.kamera)}</span>
            </button>
          </section>
        {/if}
      </div>
    </div>

    <section class="keten kenarlar">
      <div class="icerik">
        <div class="tur-bas">
          <h2>{t("New reading")}</h2>
          {#if son}
            <button class="sade tumu" aria-haspopup="dialog" onclick={() => panelAc("turler")}>{t("All")} <Simge ad="sag" boyut={17} /></button>
          {/if}
        </div>
        {#if mesaj}<p class="servis" role="status">{mesaj}</p>{/if}
        {#if !profilVar()}
          <button class="profil" onclick={() => git("kurulum")}>
            <Simge ad="harita" boyut={24} />
            <span><b>{t("Add your birth details")}</b><small>{t("Your guide reads with your chart, and Today becomes about you.")}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
        <OkumaTurleri kisa={!!son} />
      </div>
    </section>
    {#if kisaEkran.current}{@render uyari()}{/if}
  </div>
  {#if !kisaEkran.current}{@render uyari()}{/if}
</div>

{#if ui.panel === "turler"}
  <Yaprak baslik={t("New reading")} kapat={geri}><OkumaTurleri /></Yaprak>
{/if}

<style>
.ana {
  padding-bottom: var(--menu);
  --alan: calc(var(--ekran) - var(--menu) - var(--ust));
}
.oku {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0;
  background: var(--okuma-gece);
  scroll-padding-block: 0.625rem;
}
.gece {
  display: grid;
  flex: none;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  padding-block: clamp(0.5rem, calc(0.08 * var(--alan) - 44px), 2.5rem) 1rem;
}
.gece.onerili {
  flex: 1 0 auto;
  padding-block: clamp(0px, calc(var(--alan) - 720px), 47px) clamp(0.5rem, calc(0.04 * var(--ekran) - 20px), 1rem);
}
section.keten {
  flex: 1 0 auto;
}
.onerili + section {
  flex-grow: 0;
}
header, .dakika, .selam, .gok, .kayit-adi, .tur-bas, .profil {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.625rem;
}
.dakika {
  gap: 0.375rem;
  color: var(--gok-altin);
  font-size: 0.9375rem;
  font-weight: 640;
  line-height: 1.25;
  text-align: end;
}
.dakika:disabled { color: var(--gok-ikincil); }
.selam {
  width: 100%;
  font-family: var(--baslik);
  font-size: clamp(1.25rem, 5.65vw, 1.625rem);
  text-align: start;
}
time, .evre small, .kayit-adi span {
  color: var(--gok-ikincil);
  font-family: var(--govde);
  font-size: 0.875rem;
  font-weight: 520;
  letter-spacing: normal;
}
time {
  flex: none;
  max-width: 38%;
  text-align: end;
}
.gok {
  width: 100%;
  min-height: clamp(54px, calc(0.12 * var(--ekran) - 27px), 80px);
  gap: clamp(0.5rem, 2.6vw, 0.8125rem);
  padding-block: 0.25rem;
  line-height: 1.3;
  text-align: start;
}
.ay {
  flex: 0 0 clamp(44px, calc(0.069 * var(--ekran)), 62px);
}
.ay :global(svg) {
  width: 100%;
  height: auto;
}
.evre, .retrolar { display: grid; gap: 0.125rem; }
.evre { flex: 1; min-width: 0; }
.evre b { font-size: clamp(1rem, 4.35vw, 1.125rem); font-weight: 650; letter-spacing: -0.01em; }
.retrolar {
  flex: 0 1 auto;
  max-width: 33%;
  padding-inline-start: 0.625rem;
  border-inline-start: 1px solid var(--gok-ince);
  color: var(--gok-altin);
  font-size: 0.8125rem;
  line-height: 1.45;
}
.gok > :global(svg) { margin-inline-start: -0.375rem; color: var(--gok-altin); }
.kayit-adi { line-height: 1.25; }
.kayit-adi button:first-child { flex: 1; text-align: start; }
.kapat { display: grid; place-items: center; color: var(--gok-ikincil); }
.onizleme {
  display: block;
  width: 100%;
  margin-bottom: 0.5rem;
  text-align: center;
}
.yelpaze {
  --kapak: clamp(96px, min(48vw, calc(0.375 * var(--alan) - 122px)), 205px);
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  height: var(--kapak);
}
.yelpaze .okuma-karti {
  position: absolute;
  left: 50%;
  top: 14%;
  width: calc(var(--kapak) * 0.476);
  height: 78%;
  transform: translateX(-138%) rotate(-14deg) rotate(var(--yon, 0deg));
}
.yelpaze .okuma-karti:last-child { transform: translateX(38%) rotate(14deg) rotate(var(--yon, 0deg)); }
.yelpaze:not(.iki) .okuma-karti:is(:nth-child(2), :only-child) {
  z-index: 1;
  top: 3%;
  width: calc(var(--kapak) * 0.519);
  height: 85%;
  transform: translateX(-50%) rotate(var(--yon, 0deg));
}
.yelpaze.iki .okuma-karti:first-child { transform: translateX(-106%) rotate(-8deg) rotate(var(--yon, 0deg)); }
.yelpaze.iki .okuma-karti:last-child { transform: translateX(6%) rotate(8deg) rotate(var(--yon, 0deg)); }
.ters { --yon: 180deg; }
.deste { color: var(--gok-altin); }
.deste :global(svg) { width: min(96px, var(--kapak)); height: auto; }
.nesne { height: 96%; width: 100%; object-fit: contain; }
.soru {
  display: block;
  margin-top: 0.375rem;
  font-size: clamp(1rem, calc(0.01 * var(--ekran) + 9px), 1.125rem);
  font-weight: 610;
  line-height: 1.25;
  text-wrap: balance;
}
.tur-bas { min-height: clamp(44px, calc(0.06 * var(--ekran)), 53px); }
h2 { font-size: 1.25rem; }
.profil {
  width: 100%;
  padding-block: 0.875rem;
  border-top: 1px solid var(--cizgi);
  text-align: start;
}
.profil small { display: block; color: var(--ikincil); font-size: 0.9375rem; }
footer {
  flex: none;
  padding-block: clamp(0.375rem, calc(0.036 * var(--ekran) - 18px), 0.8125rem);
}
@media (max-width: 380px), (max-height: 705px) {
  .gok { gap: 0.5rem; }
  .onizleme { margin-bottom: 0.375rem; }
  .evre small, .retrolar { font-size: 0.8125rem; }
  .retrolar { padding-inline-start: 0.5rem; }
  .ay { flex-basis: 44px; }
  .dakika { font-size: 0.875rem; }
}
@media (max-width: 355px) {
  .gok { flex-wrap: wrap; }
  .retrolar {
    order: 1;
    flex: 1 0 100%;
    max-width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.875rem;
    padding-inline-start: 52px;
    border: 0;
  }
}
@media (max-height: 640px) {
  .yelpaze { --kapak: clamp(72px, calc(var(--alan) - 470px), 96px); }
  .gok { row-gap: 0.125rem; }
  .soru { margin-top: 0.25rem; }
}
</style>
