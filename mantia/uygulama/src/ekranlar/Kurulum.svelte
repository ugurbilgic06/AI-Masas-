<script lang="ts">
  // Doğum bilgileri (ilk açılışta ve "Sen" sekmesinden düzenlerken). Kaydedince büyük üçlü ve birkaç işaret gösterilir.
  import { cinYilAdi, kutupluElement } from "../dil/cin-adi";
  import { t } from "../dil/dil";
  import type { Yer } from "../cekirdek/depo";
  import { benimHaritam, dogumSonra, donusYap, geri, isaretAdi, kayit, profilKaydet, profilVar, ui } from "../cekirdek/uygulama.svelte";
  import { buyukUclu } from "../gok/kisi";
  import { CISIM_SEMBOL, ISARET_SEMBOL, isaretBul } from "../gok/temel";
  import { saatCoz, tarihCoz, tzGecerli } from "../gok/zaman";
  import { cisimBoylami } from "../gok/harita";
  import { MakeTime } from "astronomy-engine";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Acilir from "../tasarim/bilesenler/Acilir.svelte";
  import DogumFormu from "../tasarim/bilesenler/DogumFormu.svelte";
  import Tabak from "../tasarim/bilesenler/Tabak.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const duzenleme = profilVar();
  const eski = kayit.profil?.dogum;

  let ad = $state(kayit.profil?.ad ?? "");
  let dogumAdi = $state(kayit.profil?.dogumAdi ?? "");
  let tarih = $state(eski?.tarih ?? "");
  let saat = $state(eski?.saat ?? "");
  let saatYok = $state(!!eski && !eski.saat);
  let yer = $state<Yer | null>(eski?.yer ?? null);
  let goster = $state(false);
  let ayrinti = $state(!!kayit.profil?.dogumAdi);

  const bugun = new Date();
  const tarihHatasi = $derived.by(() => {
    if (!tarih) return null;
    const d = tarihCoz(tarih);
    if (!d || d.yil < 1900 || d.yil > bugun.getFullYear()) return t("Enter a date between 1900 and today.");
    if (new Date(d.yil, d.ay - 1, d.gun) > bugun) return t("That date is in the future.");
    return null;
  });
  const hazir = $derived(!!tarih && !tarihHatasi && (saatYok || /^\d{2}:\d{2}$/.test(saat)) && !!yer && tzGecerli(yer.tz));
  const eksik = $derived(hazir ? null : !tarih ? t("Add your date of birth.") : tarihHatasi ? tarihHatasi : !(saatYok || saat) ? t("Add your birth time, or tick “I don't know”.") : t("Choose the city you were born in."));
  // İlerleme: üç cevap için üç tabak. Cevap gelince tabağı masaya konur; içinde cevabın kendisi durur (o günün Güneş burcu,
  // o saatin yelkovanı, o yerin dünyadaki noktası).
  const dk = $derived(saatYok ? null : saatCoz(saat));
  const tarihTamam = $derived(!!tarih && !tarihHatasi);
  const gunes = $derived.by(() => {
    if (!tarihTamam) return "";
    const an = Date.parse(`${tarih}T00:00Z`);
    // Güneş o gün burç değiştirdiyse saat ve yer bilinmeden burcu söylenmez.
    const [a, b] = [an - 14 * 3600e3, an + 36 * 3600e3].map((x) => isaretBul(cisimBoylami("sun", MakeTime(new Date(x)))));
    return a === b ? ISARET_SEMBOL[a] : CISIM_SEMBOL.sun;
  });
  type Soru = "tarih" | "saat" | "yer";
  const adimlar = $derived<{ id: Soru; ad: string; tamam: boolean }[]>([
    { id: "tarih", ad: t("Date of birth"), tamam: tarihTamam },
    { id: "saat", ad: t("Time of birth"), tamam: saatYok || dk !== null },
    { id: "yer", ad: t("Place of birth"), tamam: !!yer },
  ]);
  const siradaki = $derived(adimlar.find((a) => !a.tamam)?.id);

  /** Sorunun alanına iner; yazılan alansa klavyeyi de açar. */
  function soruyaGit(soru: Soru) {
    const alan = document.querySelector<HTMLInputElement>({ tarih: ".form input[type=date]", saat: ".form input[type=time]", yer: ".form input[type=search], .form .secili button" }[soru]);
    alan?.scrollIntoView({ block: "center", behavior: "smooth" });
    alan?.focus({ preventScroll: true });
  }

  const eksigeGit = () => soruyaGit(siradaki ?? "yer");

  function kaydetVeGoster() {
    if (!hazir || !yer) return;
    profilKaydet({ tarih, saat: saatYok ? null : saat, yer: $state.snapshot(yer) as Yer }, ad, dogumAdi);
    goster = true;
    document.querySelector<HTMLElement>(".ekran")?.scrollTo({ top: 0 });
  }

  const k = $derived(goster ? benimHaritam() : null);
  const uclu = $derived(k ? buyukUclu(k) : null);
</script>

{#if goster && k && uclu}
  <div class="ekran acilis">
    <div class="icerik ozet">
      <h1 class="h1">{kayit.profil?.ad ? t("{0}, this is your sky", kayit.profil.ad) : t("This is your sky")}</h1>
      <ul class="uclu" {@attach sigdir("b", "small")}>
        <li class="gunes">
          <Tabak boyut="100%"><span class="isaret">{ISARET_SEMBOL[uclu.gunes]}</span></Tabak>
          <span class="ad"><b>{isaretAdi(uclu.gunes)}</b><small>{t("Sun")}</small></span>
        </li>
        <li>
          <Tabak boyut="100%"><span class="isaret">{ISARET_SEMBOL[uclu.ay]}</span></Tabak>
          <span class="ad"><b>{isaretAdi(uclu.ay)}{k.ayBelirsiz ? "?" : ""}</b><small>{t("Moon")}</small></span>
        </li>
        <li>
          <Tabak boyut="100%"><span class="isaret">{uclu.yukselen ? ISARET_SEMBOL[uclu.yukselen] : "?"}</span></Tabak>
          <span class="ad"><b>{uclu.yukselen ? isaretAdi(uclu.yukselen) : t("Unknown")}</b><small>{t("Rising")}</small></span>
        </li>
      </ul>
      <p class="cumle">
        {t("Your Sun shows how you shine, your Moon how you feel, and your rising sign how you meet the world.")}
      </p>
      <div class="fazlasi yuzey">
        <Acilir baslik={t("Signs")}>
          <dl class="diger">
            <div>
              <dt>{t("Chinese zodiac")}</dt>
              <dd>{cinYilAdi(k.cin.sutun.element, k.cin.sutun.hayvan)}</dd>
            </div>
            <div>
              <dt>{t("Vedic Moon")}</dt>
              <dd>{t("{0} · {1}", isaretAdi(k.vedik.ay.isaret), k.vedik.ay.naksatra.ad)}</dd>
            </div>
            <div>
              <dt>{t("Life Path")}</dt>
              <dd>{k.sayilar.yasamYolu}</dd>
            </div>
            <div>
              <dt>{t("Day Master")}</dt>
              <dd>{kutupluElement(k.bazi.gunUstasi.yang, k.bazi.gunUstasi.element)}</dd>
            </div>
          </dl>
        </Acilir>
      </div>
      {#if k.saatBilinmiyor}
        <p class="alan-notu">{t("Without a birth time there's no rising sign. You can add it later under You.")}</p>
      {/if}
    </div>

    <div class="alt-alan">
      <button class="dugme" onclick={donusYap}>{duzenleme ? t("Done") : ui.donus === "oku" || !ui.donus ? t("Enter Mantia") : t("Continue")}</button>
    </div>
  </div>
{:else}
  <div class="ekran form-ekrani">
    <header class="ust-cubuk">
      {#if duzenleme || kayit.dogumSonra}
        <button class="ikon-dugme geri" onclick={geri} aria-label={t("Back")}><Simge ad="geri" /></button>
      {:else}
        <span></span>
      {/if}
      <span class="etiket">{duzenleme ? t("Birth details") : t("Your chart")}</span>
      {#if duzenleme || kayit.dogumSonra}
        <span class="bos"></span>
      {:else}
        <button class="bag" onclick={dogumSonra}>{t("Not now")}</button>
      {/if}
    </header>

    <div class="ilerleme icerik">
      {#each adimlar as a (a.id)}
        <button class={["yer", { siradaki: siradaki === a.id }]} aria-label={a.ad} aria-current={siradaki === a.id ? "step" : undefined} onclick={() => soruyaGit(a.id)}>
          {#if a.tamam}
            <span class="konan">
              <Tabak boyut="3.75rem" kirmizi={a.id === "saat"}>
                {#if a.id === "tarih"}<span class="isaret">{gunes}</span>
                {:else if a.id === "saat"}
                  {#if dk === null}<span class="isaret">?</span>
                  {:else}
                    <svg class="cizim" viewBox="-20 -20 40 40"><path d="M0 0v-8.5" transform={`rotate(${(dk / 720) * 360})`} stroke-width="2.6" /><path d="M0 0v-13" transform={`rotate(${(dk % 60) * 6})`} stroke-width="1.6" /><path d="M0-16v-1.5M0 16v1.5M16 0h1.5M-16 0h-1.5" /><circle r="1.4" /></svg>
                  {/if}
                {:else if yer}
                  <svg class="cizim" viewBox="-20 -20 40 40"><circle r="13" /><ellipse rx="5.5" ry="13" /><path d="M-13 0h26M-11.2-6.6h22.4M-11.2 6.6h22.4" /><circle class="nokta" cx={(yer.boylam / 180) * 12 * Math.cos((yer.enlem * Math.PI) / 180)} cy={(-yer.enlem / 90) * 12} r="2.8" /></svg>
                {/if}
              </Tabak>
            </span>
          {:else}
            <svg class="kabartma" viewBox="-20 -20 40 40" aria-hidden="true">
              {#if a.id === "tarih"}<circle r="5.5" /><path d="M0-9.5V-13M0 9.5V13M9.5 0H13M-9.5 0H-13M6.7-6.7 9.2-9.2M-6.7-6.7-9.2-9.2M6.7 6.7 9.2 9.2M-6.7 6.7-9.2 9.2" />
              {:else if a.id === "saat"}<circle r="12.5" /><path d="M0-8V0L5.5 3.5" />
              {:else}<circle r="12.5" /><ellipse rx="5.3" ry="12.5" /><path d="M-12.5 0H12.5M-10.8-6.4H10.8M-10.8 6.4H10.8" />{/if}
            </svg>
          {/if}
        </button>
      {/each}
    </div>

    <div class="akis icerik">
      <h1 class="h1">{duzenleme ? t("Edit your birth details") : t("When and where were you born?")}</h1>

      <div class="soru">
        <label class="alan-etiket" for="kurulum-ad">{t("What should your guide call you?")}</label>
        <input id="kurulum-ad" class="alan" type="text" maxlength="40" autocomplete="given-name" placeholder={t("First name or nickname (optional)")} bind:value={ad} />
      </div>

      <DogumFormu bind:tarih bind:saat bind:saatYok bind:yer hata={tarihHatasi ?? ""} />

      {#if ayrinti}
        <div class="soru">
          <label class="alan-etiket" for="kurulum-dogum-adi">{t("Full name at birth")}</label>
          <input id="kurulum-dogum-adi" class="alan" type="text" maxlength="80" autocomplete="name" bind:value={dogumAdi} />
          <p class="alan-notu">{t("Used only for numerology (Expression and Soul Urge numbers).")}</p>
        </div>
      {:else}
        <button type="button" class="cip numeroloji" onclick={() => (ayrinti = true)}>{t("Add your birth name for numerology")}</button>
      {/if}

      <p class="giris-notu">{t("Mantia calculates your charts on this phone. Your birth details aren't sent anywhere unless you ask for a reading.")}</p>
    </div>

    <div class="alt-alan">
      <button class="dugme" disabled={!hazir} onclick={kaydetVeGoster}>{duzenleme ? t("Save") : t("See my chart")}</button>
      {#if eksik}<button class="bag" onclick={eksigeGit}>{eksik}</button>{/if}
    </div>
  </div>
{/if}

<style>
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

.ust-cubuk .bos,
.ust-cubuk > span:first-child {
  flex: 0 0 44px;
}

.h1 {
  max-width: 17ch;
  margin-top: 0.25rem;
}

/* Sorular arasında bol yer: her biri kendi başına okunur. */
.form-ekrani .soru,
.form-ekrani :global(.form .soru) {
  margin-top: 2rem;
}

.form-ekrani :global(.alan-etiket) {
  margin: 0 0 0.625rem;
  font-size: 1.25rem;
  font-weight: 670;
  font-stretch: 94%;
  line-height: 1.25;
  letter-spacing: -0.012em;
}

.form-ekrani :global(input.alan) {
  min-height: 3.75rem;
  font-size: 1.1875rem;
}

.numeroloji {
  margin-top: 1.5rem;
}

.giris-notu {
  max-width: 52ch;
  margin-top: 1.75rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.45;
  text-wrap: pretty;
}

/* Üç tabak yeri: cevap gelene dek örtüde soluk kabartma, gelince tabak. Sırası gelen izin kenarı kırmızıdır. */
.ilerleme {
  display: flex;
  flex: none;
  justify-content: center;
  gap: 1.25rem;
  padding-block: 0 0.875rem;
}

.yer {
  position: relative;
  flex: none;
  width: 3.75rem;
  height: 3.75rem;
  border-radius: 50%;
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
}

.yer.siradaki {
  outline: 2px dashed var(--vurgu);
  outline-offset: -5px;
}

.yer:not(:disabled):active {
  transform: translateY(2px);
  opacity: 1;
}

/* Boş yerde beklenen cevabın resmi: örtüye basılmış soluk kabartma. */
.kabartma {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--soluk);
  stroke-width: 1.7;
  stroke-linecap: round;
  opacity: 0.5;
  filter: var(--kabartma);
}

.siradaki .kabartma {
  opacity: 0.85;
}

/* Yan yollar ana düğmeden sessizdir. */
.form-ekrani .bag {
  color: var(--ikincil);
  font-weight: 560;
  text-decoration-color: var(--sinir);
}

.konan {
  position: absolute;
  inset: 0;
  animation: tabak-konur 420ms var(--egri);
}

@keyframes tabak-konur {
  from {
    opacity: 0;
    transform: translateY(-18px) scale(1.18);
  }
}

.konan .isaret {
  font-size: 1.5rem;
  line-height: 1;
}

.cizim {
  width: 58%;
  fill: none;
  stroke: var(--levha-yazi);
  stroke-width: 1;
  stroke-linecap: round;
}

.cizim .nokta {
  fill: var(--levha-iz);
  stroke: var(--porselen-ust);
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.acilis {
  overflow-y: auto;
}

/* Üç tabak: Güneş büyük, Ay ve yükselen yanında üst üste. */
.uclu {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 1.25rem 1.125rem;
  max-width: 28rem;
  margin-top: 1.75rem;
}

.uclu li {
  display: grid;
  grid-template-columns: minmax(0, 5rem) minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
}

.uclu .gunes {
  grid-row: span 2;
  grid-template-columns: minmax(0, 1fr);
}

.uclu li {
  animation: tabak-konur 520ms var(--egri) backwards;
}

.uclu li:nth-child(2) {
  animation-delay: 160ms;
}

.uclu li:nth-child(3) {
  animation-delay: 300ms;
}

.uclu .isaret {
  font-size: 1.75rem;
  line-height: 1;
}

.uclu .gunes .isaret {
  font-size: 4.25rem;
}

.uclu .ad {
  min-width: 0;
}

.gunes .ad {
  text-align: center;
}

.uclu b {
  display: block;
  font-size: 1.1875rem;
  font-weight: 700;
  font-stretch: 92%;
  line-height: 1.15;
  letter-spacing: -0.012em;
}

.uclu .gunes b {
  font-size: 1.75rem;
}

.uclu small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
}

.ozet {
  flex: 1 0 auto;
  padding-top: 1.5rem;
  padding-bottom: 1.75rem;
}

.cumle {
  margin-top: 1.5rem;
  font-size: 1.125rem;
  font-weight: 520;
  line-height: 1.4;
  text-wrap: pretty;
}

.fazlasi {
  margin-top: 1.25rem;
  padding: 0.25rem 1rem;
}

.diger div {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  padding-block: 0.75rem;
}

.diger div + div {
  border-top: 1px solid var(--cizgi);
}

.diger dt {
  color: var(--ikincil);
}

.diger dd {
  font-weight: 690;
  text-align: end;
}

.acilis .alt-alan {
  z-index: 1;
  position: sticky;
  bottom: 0;
}

@media (max-width: 359px) {
  .uclu {
    column-gap: 0.75rem;
  }

  .uclu li:not(.gunes) {
    grid-template-columns: 3.5rem minmax(0, 1fr);
    gap: 0.5rem;
  }
}

@media (max-height: 540px) {
  .form-ekrani {
    overflow-y: auto;
  }

  .akis {
    flex-shrink: 0;
    overflow: visible;
  }

  .acilis .alt-alan {
    position: static;
  }
}

/* Klavye açıkken şehir aranırken "Doğum yerini seç" satırı çekilir: iki sonuç görünecek yer kalır. */
@media (max-height: 640px) {
  .form-ekrani:has(:global(input[type="search"]:focus)) .alt-alan .bag {
    display: none;
  }
}
</style>
