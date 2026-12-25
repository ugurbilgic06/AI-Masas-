<script lang="ts">
  // Uyum için kişi ekleme ve düzenleme: ad, ilişki, doğum tarihi, saati ve yeri. Bilgiler yalnız telefonda durur.
  import { t } from "../dil/dil";
  import type { Kisi, Yer } from "../cekirdek/depo";
  import { geri, git, kisiKaydet, kisiler, kisiSil, ui } from "../cekirdek/uygulama.svelte";
  import { cisimKonumu } from "../gok/harita";
  import { ISARET_SEMBOL } from "../gok/temel";
  import { tarihCoz, tzGecerli, yereldenUtc } from "../gok/zaman";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import DogumFormu from "../tasarim/bilesenler/DogumFormu.svelte";
  import SofraTabagi from "../tasarim/bilesenler/SofraTabagi.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const eski = kisiler().find((k) => k.id === ui.kisiId) ?? null;

  let ad = $state(eski?.ad ?? "");
  let iliski = $state<NonNullable<Kisi["iliski"]>>(eski?.iliski ?? "partner");
  let tarih = $state(eski?.dogum.tarih ?? "");
  let saat = $state(eski?.dogum.saat ?? "");
  let saatYok = $state(!!eski && !eski.dogum.saat);
  let yer = $state<Yer | null>(eski?.dogum.yer ?? null);
  let silOnay = $state(false);
  let silZ = 0;
  let silAn = 0;

  const ILISKILER: { id: NonNullable<Kisi["iliski"]>; ad: string }[] = [
    { id: "partner", ad: t("Partner") },
    { id: "crush", ad: t("Crush") },
    { id: "friend", ad: t("Friend") },
    { id: "family", ad: t("Family") },
    { id: "other", ad: t("Other") },
  ];

  const bugun = new Date();
  const tarihHatasi = $derived.by(() => {
    if (!tarih) return null;
    const d = tarihCoz(tarih);
    if (!d || d.yil < 1900 || d.yil > bugun.getFullYear()) return t("Enter a date between 1900 and today.");
    if (new Date(d.yil, d.ay - 1, d.gun) > bugun) return t("That date is in the future.");
    return null;
  });
  /** Tarih girilince tabağa o günün Güneş burcu işlenir. */
  const glif = $derived(tarih && !tarihHatasi ? ISARET_SEMBOL[cisimKonumu("sun", yereldenUtc(tarih, (!saatYok && saat) || "12:00", yer && tzGecerli(yer.tz) ? yer.tz : "UTC")).isaret] : "");
  const hazir = $derived(!!ad.trim() && !!tarih && !tarihHatasi && (saatYok || /^\d{2}:\d{2}$/.test(saat)) && !!yer && tzGecerli(yer.tz));
  const eksik = $derived(
    !ad.trim() ? t("Add their name.") : !tarih ? t("Add their date of birth.") : !(saatYok || saat) ? t("Add their birth time, or tick “I don't know”.") : !yer ? t("Choose the city they were born in.") : null,
  );

  function kaydet() {
    if (!hazir || !yer) return;
    const k = kisiKaydet({ ...(eski ? { id: eski.id } : {}), ad, iliski, dogum: { tarih, saat: saatYok ? null : saat, yer: $state.snapshot(yer) as Yer } });
    ui.kisiId = k.id;
    if (eski) geri();
    else git("uyum");
  }

  function sil() {
    if (!eski) return;
    if (!silOnay) {
      silOnay = true;
      silAn = Date.now();
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 4000);
      return;
    }
    // Hızlı çift dokunuş onay sayılmaz.
    if (Date.now() - silAn < 600) return;
    kisiSil(eski.id);
    ui.kisiId = null;
    git("uyum");
  }
</script>

<div class="ekran">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Back")} onclick={geri}><Simge ad="geri" /></button>
    <h1 class="ust-baslik" {@attach sigdir()}>{eski ? t("Edit {0}", eski.ad) : t("Add someone")}</h1>
    <span class="ikon-dugme" aria-hidden="true"></span>
  </header>

  <div class="akis icerik">
    <div class="tabak-yeri"><SofraTabagi {glif} /></div>
    <label class="alan-etiket" for="ks-ad">{t("Name")}</label>
    <input id="ks-ad" class="alan" maxlength="40" autocomplete="off" bind:value={ad} placeholder={t("Their name or a nickname")} />

    <span class="alan-etiket">{t("Who are they to you?")}</span>
    <div class="iliskiler" role="radiogroup" aria-label={t("Relationship")} {@attach sigdir("button")}>
      {#each ILISKILER as i (i.id)}
        <button role="radio" aria-checked={iliski === i.id} class={["cip", { sec: iliski === i.id }]} onclick={() => (iliski = i.id)}>{i.ad}</button>
      {/each}
    </div>

    <DogumFormu bind:tarih bind:saat bind:saatYok bind:yer kimin="onun" />
    {#if tarihHatasi}<p class="hata">{tarihHatasi}</p>{/if}

    <p class="alan-notu gizlilik">{t("Only stored on this phone. Ask before adding someone's details.")}</p>

    {#if eski}
      <div class="eylemler">
        <button class={["bag", "sil", { onay: silOnay }]} onclick={sil}>{silOnay ? t("Tap again to delete") : t("Delete {0}", eski.ad)}</button>
      </div>
    {/if}
  </div>

  <div class="alt-alan">
    <button class="dugme" disabled={!hazir} onclick={kaydet}>{eski ? t("Save") : t("Compare our charts")}</button>
    {#if !hazir && eksik}<small>{eksik}</small>{/if}
  </div>
</div>

<style>
/* Kayıt düğmesi kurulumdaki gibi altta sabit; form üstünde kayar. */
.ekran {
  display: flex;
  flex-direction: column;
  height: var(--ekran);
  overflow: hidden;
}

.akis {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 2rem;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.tabak-yeri {
  width: min(46%, 11rem);
  margin: -0.75rem auto 0;
}

.tabak-yeri + .alan-etiket {
  margin-top: 0.25rem;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.iliskiler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.cip {
  padding-inline: 0.875rem;
}

.hata {
  margin-top: 0.625rem;
  color: var(--tehlike);
  font-size: 1rem;
  font-weight: 600;
}

.gizlilik {
  margin-top: 1.75rem;
}

.eylemler {
  display: grid;
  justify-items: start;
  margin-top: 0.75rem;
}

.sil {
  color: var(--ikincil);
}

.sil.onay {
  padding-inline: 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}
</style>
