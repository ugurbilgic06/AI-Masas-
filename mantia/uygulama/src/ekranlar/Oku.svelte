<script lang="ts">
  // Ana sayfa (Oku): üstten bakılan bir masa. Her okuma türü masadaki bir nesnedir; dokununca hazırlığı açılır.
  import { t } from "../dil/dil";
  import { aboneMi, benimHaritam, defterdenDevam, devamiKapat, devamKaydi, durum, elKapali, git, hazirlikAc, isaretAdi, kaydirmaYeri, kayit, okumayaDevam, planAdi, profilVar, servisMesaji, sonOkuma, sonOkumayiGizle, ucretliKapali, ui } from "../cekirdek/uygulama.svelte";
  import { sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { turBul } from "../okuma/turler";
  import { ayDurumu, geriGidenler } from "../gok/gunluk";
  import { evreAdi } from "../icerik/anlamlar";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import AyEvresi from "../tasarim/bilesenler/AyEvresi.svelte";
  import { kaldir } from "../tasarim/hareket";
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
  // Numeroloji taşında kişinin kendi yaşam yolu sayısı yazar.
  const k = benimHaritam();

  /** Dokunulan nesne masadan kalkar, hazırlık ekranında yerine konur. */
  function ac(e: MouseEvent, tur: (typeof masa)[number]) {
    kaldir((e.currentTarget as Element).querySelector(".cizim"));
    hazirlikAc(tur.id);
  }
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
      <AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={46} />
      <span class="dolgu">
        <b>{t("Moon in {0}", isaretAdi(ay.isaret))}</b>
        <small>{geri[0] ? t("{0} · {1}", evreAdi(ay.evre), t("{0} retrograde", t(bas(geri[0])))) : evreAdi(ay.evre)}</small>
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
          <small>{t("{0} · {1}", devam.tur.ad(), devam.once)}</small>
        </button>
        <button class="ikon-dugme" onclick={devamiKapat} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
      </div>
    {/if}

    {#if son}
      <div class="fis">
        <button class="fis-dugme" onclick={() => defterdenDevam(son.id)}>
          <b>{t("Pick up your last reading")}</b>
          <small>{t("{0} · {1}", son.tur.ad(), son.once)}</small>
        </button>
        <button class="ikon-dugme" onclick={() => sonOkumayiGizle(son.id)} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
      </div>
    {/if}

    {#if !profilVar()}
      <div class="fis">
        <button class="fis-dugme" onclick={() => git("kurulum")}>
          <b>{t("Add your birth details")}</b>
          <small>{t("Make Today about you")}</small>
        </button>
      </div>
    {/if}

    <h2 class="gizli-baslik">{t("Live readings")}</h2>
    <ul class="masa" {@attach sigdir("b")}>
      {#each masa as tur (tur.id)}
        <li class={tur.id}>
          <button onclick={(e) => ac(e, tur)}>
            <span class="cizim"><Nesne tur={tur.id} sayi={k?.sayilar.yasamYolu ?? "?"} canli /></span>
            <b class="ad">{tur.ad()}</b>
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

/* Dakika: masanın kenarına bırakılmış kırmızı marka. */
.dakika {
  flex: 0 1 auto;
  max-width: 62%;
  padding: 0.5rem 1rem;
  border-radius: 99px;
  background: var(--marka-isik);
  box-shadow: var(--dugme-golge);
  color: var(--ters);
  font-size: 0.9375rem;
  font-weight: 720;
  line-height: 1.2;
  text-align: center;
}

.dakika:not(:disabled):active {
  transform: translateY(2px);
  box-shadow: var(--basili-golge);
  opacity: 1;
}

.dakika:disabled {
  background: var(--pasif);
  box-shadow: var(--oyuk);
}

.gok {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  margin-top: 0.75rem;
  line-height: 1.3;
}

.gok b {
  font-size: 1.0625rem;
  font-weight: 700;
}

.gok small {
  margin-top: 0;
  font-size: 0.9375rem;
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

/* Masa: on iki sütunlu ızgara. Fincan en büyük ve en öndedir; ad nesnenin altında kendi satırını açar. */
.masa {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: end;
  gap: 0.875rem 0.5rem;
  margin-top: 0.25rem;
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

.harita,
.sayi {
  grid-column: span 6;
}

li button {
  display: block;
  width: 100%;
  text-align: center;
}

.cizim {
  display: block;
  width: 100%;
  margin-inline: auto;
  transition: transform 260ms var(--egri);
}

.kahve .cizim {
  width: 104%;
  margin-inline: -5% 0;
}

.tarot .cizim {
  width: 112%;
  margin-inline: -6%;
}

.el .cizim {
  width: 96%;
}

.cay .cizim {
  width: 92%;
}

.harita .cizim {
  width: 68%;
}

.sayi .cizim {
  width: 60%;
}

li button:not(:disabled):active {
  transform: none;
  opacity: 1;
}

/* Parmak altındaki nesne masadan hafifçe kalkar. */
li button:active .cizim {
  transform: translateY(-6px) scale(1.05) rotate(-1.5deg);
}

.ad {
  display: block;
  padding-top: 0.25rem;
  font-size: 1.0625rem;
  font-weight: 720;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

/* "（コイン占い）" sütuna tek satırda sığsın. */
:global(:root:lang(ja)) .ad {
  font-size: 0.9375rem;
}

/* Sıradaki nesneler aynı çizgide durur: adı iki satıra inen nesneyi yukarı itmez. */
@supports (grid-template-rows: subgrid) {
  li,
  li button {
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
    row-gap: 0;
  }

  li button {
    grid-template-columns: minmax(0, 1fr);
  }

  .cizim {
    align-self: end;
  }

  .ad {
    align-self: start;
  }
}

/* Masadaki kâğıt fiş: köşesi kıvrık, hafif eğik; gölgesi kırpılmasın diye dış kutudadır. */
.fis {
  position: relative;
  display: flex;
  align-items: center;
  margin-top: 0.875rem;
  padding: 0.5rem 0.25rem 0.5rem 1rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
  rotate: -0.6deg;
}

:global([dir="rtl"]) .fis {
  padding: 0.5rem 1rem 0.5rem 0.25rem;
}

.fis-dugme {
  flex: 1 1 auto;
  min-width: 0;
}

.fis b {
  display: block;
  font-size: 1rem;
  font-weight: 700;
}

.fis small {
  display: block;
  color: var(--ikincil);
  font-size: 0.875rem;
}

@media (min-width: 560px) {
  .masa {
    max-width: 34rem;
    margin-inline: auto;
  }
}
</style>
