<script lang="ts">
  // Ana sayfa (Oku): üstten bakılan bir masa. Her okuma türü masadaki bir nesnedir; dokununca hazırlığı açılır.
  import { t } from "../dil/dil";
  import { yuzde } from "../dil/sayi";
  import { aboneMi, benimHaritam, defterdenDevam, devamiKapat, devamKaydi, durum, elKapali, git, hazirlikAc, isaretAdi, kaydirmaYeri, kayit, okumayaDevam, planAdi, profilVar, servisMesaji, sonOkuma, sonOkumayiGizle, ucretliKapali, ui } from "../cekirdek/uygulama.svelte";
  import { sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { turBul } from "../okuma/turler";
  import { ayDurumu, geriGidenler } from "../gok/gunluk";
  import { evreAdi } from "../icerik/anlamlar";
  import { CISIM_SEMBOL } from "../gok/temel";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import { sigdir } from "../tasarim/sigdir";

  // Ekran açık kalsa da selam, tarih ve Ay o anı gösterir.
  const simdi = $derived(new Date(ui.an));
  const ay = $derived(ayDurumu(simdi));
  const geri = $derived(geriGidenler(simdi).filter((c) => c !== "pluto"));
  const saat = $derived(simdi.getHours());
  const selam = $derived(saat < 5 ? t("Good night") : saat < 12 ? t("Good morning") : saat < 18 ? t("Good afternoon") : t("Good evening"));
  const ad = kayit.profil?.ad;
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const kalanDk = $derived(durum.kalan_sn == null ? null : Math.floor(durum.kalan_sn / 60));
  const mesaj = $derived(servisMesaji());
  // Yarıda kalan okuma (30 dk içinde): kaldığı yerden sürdürülebilir.
  const devam = $derived.by(() => {
    const an = ui.an; // dakikada bir yeniden bakılır: süresi dolan kart kalkar
    const d = devamKaydi();
    if (!d || (mesaj && (ucretliKapali() || !durum.servis))) return null;
    const dk = Math.max(0, Math.floor((an - d.t) / 60000));
    return { tur: turBul(d.tur), niyet: d.niyet.trim(), once: dk < 1 ? t("just now") : t("{0} min ago", dk) };
  });
  // Yarım okuma yoksa son 7 günün en yeni okuması: rehber kaldığı yerden sürdürür (defterden devam).
  const son = $derived.by(() => {
    if (devam || (mesaj && (ucretliKapali() || !durum.servis))) return null;
    const k = sonOkuma();
    return k ? { id: k.id, tur: turBul(k.tur), niyet: k.niyet, once: sonZaman(k.son ?? k.zaman, ui.an) } : null;
  });
  // El falı kapalı bölgede (Illinois, Texas, Washington) masada yoktur.
  const masa = $derived((["kahve", "tarot", "el", "iching", "cay", "harita", "sayi"] as const).filter((x) => !(x === "el" && elKapali())).map(turBul));
  // Harita tabağında kişinin kendi gezegenleri, numeroloji kâğıdında kendi yaşam yolu sayısı durur.
  const k = benimHaritam();
  const noktalar = k ? (["sun", "moon", "venus", "mars"] as const).map((c) => 180 - k.harita.cisimler[c].boylam) : undefined;
</script>

<div class="ekran sekmeli" {@attach kaydirmaYeri("oku")}>
  <div class="icerik">
    <header class="bas">
      <p class="ust-yazi">{tarihYaz(simdi.getTime())}</p>
      <!-- Kalan süre bilinmiyorsa (açılış, bağlantı yok) düğme dakika sattırmaz. -->
      {#if aboneMi() || kalanDk != null}
        <button class="dakika" onclick={() => git("abonelik")} disabled={ucretliKapali()}>
          {#if aboneMi()}
            {t("{0} · {1} min", planAdi(durum.plan), kalanDk ?? 0)}
          {:else if kalanDk != null && kalanDk > 0}
            {t("{0} free min", kalanDk)}
          {:else}
            {t("Get minutes")}
          {/if}
        </button>
      {/if}
      <h1 class="h1">{ad ? t("{0}, {1}", selam, ad) : selam}</h1>
    </header>

    <button class="gok" onclick={() => git("bugun")}>
      <AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={30} />
      <span class="dolgu">
        <b>{t("Moon in {0}", isaretAdi(ay.isaret))}</b>
        <span>{evreAdi(ay.evre)}, {yuzde(ay.aydinlik)}</span>
        {#each geri as c (c)}<span class="retro"><span class="isaret">{CISIM_SEMBOL[c]}</span> {t("{0} retrograde", t(bas(c)))}</span>{/each}
      </span>
    </button>

    {#if mesaj}
      <p class="servis" role="status">{mesaj}</p>
    {/if}

    <!-- Fişler masanın üstündedir: altta kalınca alt menünün arkasında kaçıyordu. -->
    {#if devam}
      <div class="fis">
        <button class="fis-dugme" onclick={okumayaDevam}>
          <b>{t("Continue your reading")}</b>
          {#if devam.niyet}<q><bdi>{devam.niyet}</bdi></q>{/if}
          <small>{t("{0} · {1}", devam.tur.ad(), devam.once)}</small>
        </button>
        <button class="ikon-dugme" onclick={devamiKapat} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
      </div>
    {/if}

    {#if son}
      <div class="fis">
        <button class="fis-dugme" onclick={() => defterdenDevam(son.id)}>
          <span class="fis-ust"><b>{t("Pick up your last reading")}</b><small>{t("{0} · {1}", son.tur.ad(), son.once)}</small></span>
          {#if son.niyet}<q class="tek"><bdi>{son.niyet}</bdi></q>{/if}
        </button>
        <button class="ikon-dugme" onclick={() => sonOkumayiGizle(son.id)} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
      </div>
    {/if}

    {#if !profilVar()}
      <div class="fis">
        <button class="fis-dugme" onclick={() => git("kurulum")}>
          <b>{t("Add your birth details")}</b>
          <small>{t("Your guide reads with your chart, and Today becomes about you.")}</small>
        </button>
      </div>
    {/if}

    <h2 class="gizli-baslik">{t("Live readings")}</h2>
    <ul class="masa" {@attach sigdir("b", "small")}>
      {#each masa as tur (tur.id)}
        <li class={tur.id}>
          <button onclick={() => hazirlikAc(tur.id)}>
            <span class="cizim"><Nesne tur={tur.id} {noktalar} sayi={k?.sayilar.yasamYolu ?? "?"} /></span>
            <span class="ad"><b>{tur.ad()}</b><small>{t("about {0} min", tur.dk)}</small></span>
          </button>
        </li>
      {/each}
    </ul>

    <p class="eglence-notu">{t("Mantia is for entertainment and self-reflection. Your guide is an AI.")}</p>
  </div>
</div>

<style>
.sekmeli .bas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 0.75rem;
  min-height: 3.75rem;
  padding-top: 0.75rem;
}

.bas .ust-yazi {
  min-height: 44px;
  align-content: center;
}

.sekmeli .bas .h1 {
  flex: 1 0 100%;
  margin-top: 0;
  font-size: clamp(1.875rem, 8.6vw, 2.75rem);
}

/* iPhone Japonca söz öbeklerini bilmez: selam ile ad virgülden ayrılır. */
@supports not (word-break: auto-phrase) {
  :global(:root:lang(ja)) .bas .h1 {
    word-break: keep-all;
  }
}

.dakika {
  flex: 0 1 auto;
  max-width: 62%;
  padding: 0.5rem 0.875rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--vurgu);
  color: var(--ters);
  font-size: 0.9375rem;
  font-weight: 720;
  line-height: 1.2;
  text-align: center;
  transform: rotate(1.5deg);
}

.dakika:disabled {
  background: var(--pasif);
}

.gok {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  margin-top: 0.375rem;
  font-size: 0.9375rem;
  line-height: 1.35;
}

.gok .dolgu {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.75rem;
  color: var(--ikincil);
}

.gok b {
  color: var(--murekkep);
}

.servis {
  margin-top: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: var(--yaricap);
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-weight: 600;
  line-height: 1.4;
}

.gizli-baslik {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

/* Masa: altı sütunlu ızgara. Ad nesnenin altında kendi satırlarını açar, uzun dillerde öteki nesnelerin üstüne binmez. */
.masa {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 0.375rem 0.5rem;
  margin-top: 0.5rem;
}

/* Örtünün dokuma şeridi: sayfa kenarındaki boşlukta durur, yazıların altına girmez. */
.masa::before {
  position: absolute;
  z-index: -1;
  inset-block: 0;
  inset-inline-end: calc(var(--kenar) * -1);
  width: calc(var(--kenar) - 2px);
  border: 0 solid var(--serit);
  border-width: 0 3px;
  background: var(--serit-doku);
  content: "";
  opacity: 0.45;
}

li {
  grid-column: span 4;
  min-width: 0;
}

.kahve {
  grid-column: span 7;
}

.tarot {
  grid-column: span 5;
}

.harita {
  grid-column: 2 / span 5;
}

.sayi {
  grid-column: span 5;
}

li button {
  display: block;
  width: 100%;
}

.cizim {
  display: block;
  transition: transform 220ms var(--egri);
}

.kahve .cizim {
  width: 88%;
  margin-inline-start: -5%;
}

.tarot .cizim {
  width: 112%;
  margin-inline-start: -4%;
  padding-top: 6%;
}

.el .cizim {
  width: 80%;
}

.iching .cizim,
.cay .cizim {
  width: 86%;
  padding-top: 6%;
}

.cay .cizim {
  width: 74%;
  padding-top: 14%;
}

.harita .cizim {
  width: 60%;
}

.sayi .cizim {
  width: 48%;
  padding-top: 6%;
}

li button:not(:disabled):active {
  transform: none;
  opacity: 1;
}

li button:active .cizim {
  transform: translateY(-4px) scale(1.03);
}

.ad {
  display: block;
  padding-top: 0.375rem;
  line-height: 1.15;
}

.ad b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 720;
  letter-spacing: -0.01em;
}

.ad small {
  display: block;
  margin-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.875rem;
}

/* Masadaki kâğıt fiş: köşesi kıvrık, hafif eğik. */
.fis {
  display: flex;
  align-items: center;
  margin-top: 0.625rem;
  padding: 0.375rem 0.25rem 0.5rem 1rem;
  background: var(--beyaz);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 15px), calc(100% - 15px) 100%, 0 100%);
  transform: rotate(-0.6deg);
}

:global([dir="rtl"]) .fis {
  padding: 0.375rem 1rem 0.5rem 0.25rem;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 15px 100%, 0 calc(100% - 15px));
}

.fis-dugme {
  flex: 1 1 auto;
  min-width: 0;
}

.fis b {
  display: block;
  color: var(--vurgu-yazi);
  font-size: 0.9375rem;
}

.fis q {
  display: -webkit-box;
  overflow: hidden;
  font-size: 1.125rem;
  font-weight: 620;
  line-height: 1.25;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.fis q.tek {
  -webkit-line-clamp: 1;
  line-clamp: 1;
}

.fis-ust {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
}

.fis small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
}

@media (min-width: 560px) {
  .masa {
    max-width: 34rem;
    margin-inline: auto;
  }
}
</style>
