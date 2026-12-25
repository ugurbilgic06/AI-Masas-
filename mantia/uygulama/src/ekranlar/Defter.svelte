<script module lang="ts">
  /** Kayda bakıp dönünce arama ve süzgeç kaldığı gibi durur; deftere başka yerden gelince boştur. */
  let kayitAcildi = false;
  let sakli: { suzgec: "hepsi" | "okuma" | "not"; arama: string; secili: string } = { suzgec: "hepsi", arama: "", secili: "" };
  /** Listeye bir seferde eklenen kayıt; 300 kayıtlık defter açılırken ve aranırken takılmasın. */
  const PARCA = 40;
  /** Çizilen kayıt sayısı: deftere dönünce liste kaydırıldığı yere kadar yine çizilir. */
  let cizilen = PARCA;
  /** Yazılmakta olan not: başka sekmeye geçip dönünce kaldığı gibi durur. */
  let taslak: string | null = null;
</script>

<script lang="ts">
  // Defter: masada açık duran bir defterin sayfaları. Her ay kendi sayfasıdır, ayracında ayın adı yazar. Kenarda gün, yanında
  // okumanın kendi nesnesi (çıkan kartlar, altıgram, fincanın baskısı) ve tek satır: kişinin sorusu ya da özetin ilk cümlesi.
  // En yeni okuma sayfanın başında büyük durur. Kişinin notu nesnesizdir. Hepsi yalnız telefonda durur.
  // Kayda dokununca ayrıntı (Kayit) açılır; üstten hızlı not eklenir. Defter büyüyünce arama ve örüntüler görünür.
  import { t } from "../dil/dil";
  import { tarih } from "../dil/tarih";
  import { benimHaritam, defter, geriBakilacaklar, geriBakKaldir, git, hazirlikAc, kaydirmaYeri, notEkle, ui } from "../cekirdek/uygulama.svelte";
  import type { DefterKaydi } from "../cekirdek/depo";
  import { onMount } from "svelte";
  import { ilkCumle, sonZaman, tarihYaz } from "../cekirdek/yardimci";
  import { ARAMA_ESIK, aramaMetni, aramaUyar, oruntuler, type Oruntu } from "../cekirdek/defterArama";
  import { OZELLIKLER } from "../cekirdek/ozellikler";
  import { turBul } from "../okuma/turler";
  import { kartAdi, takimAdi } from "../okuma/tarot";
  import { altigram, type Cizgi } from "../okuma/iching";
  import { kartResmi } from "../okuma/deste";
  import { belir } from "../tasarim/hareket";
  import KayitNesnesi from "../tasarim/bilesenler/KayitNesnesi.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Yedek from "../tasarim/bilesenler/Yedek.svelte";
  import { sigdir } from "../tasarim/sigdir";

  type Suzgec = "hepsi" | "okuma" | "not";
  const onceki = kayitAcildi ? sakli : { suzgec: "hepsi" as Suzgec, arama: "", secili: "" };
  kayitAcildi = false;
  let suzgec = $state<Suzgec>(onceki.suzgec);
  let yaziyor = $state(taslak !== null);
  let not = $state(taslak ?? "");
  $effect(() => void (taslak = yaziyor && not.trim() ? not : null));

  const tum = $derived(defter());
  // Geri bakma zamanı gelen okumalar; defter açıkken günü gelen, uygulamaya dönünce görünür.
  let simdi = $state(Date.now());
  /** En çok üçü görünür; biri kalkınca sıradaki gelir. */
  const bakilacak = $derived(geriBakilacaklar(simdi));
  onMount(() => {
    const don = () => void (simdi = Date.now());
    document.addEventListener("visibilitychange", don);
    return () => document.removeEventListener("visibilitychange", don);
  });

  const okumaSayisi = $derived(tum.filter((k) => k.tur !== "not").length);

  let arama = $state(onceki.arama);
  /** Seçili örüntünün anahtarı: liste onun kayıtlarına süzülür. */
  let secili = $state(onceki.secili);
  /** Arama, süzgeç ve örüntüler büyüteçle açılır: ilk bakışta defterin kendisi görünür. Süzme sürerken kapanmaz. */
  let aracAcik = $state(!!onceki.arama || !!onceki.secili || onceki.suzgec !== "hepsi");
  function araclar() {
    aracAcik = !aracAcik;
    if (!aracAcik) [arama, secili, suzgec] = ["", "", "hepsi"];
  }
  const aranir = $derived(OZELLIKLER.defterArama && (tum.length >= ARAMA_ESIK || !!arama));
  // Metinler ilk aramada bir kez hazırlanır, defter değişmedikçe yeniden kurulmaz.
  const metinler = $derived(new Map(tum.map((k) => [k.id, aramaMetni(k, [baslik(k), ayrinti(k)])])));
  const oruntu = $derived(OZELLIKLER.defterArama ? oruntuler(tum) : null);
  const desen = $derived(oruntu && secili ? ([...oruntu.kartlar, oruntu.takim, oruntu.ters, ...oruntu.semboller].find((o) => o?.anahtar === secili) ?? null) : null);
  const suzulu = $derived((aranir && !!arama.trim()) || !!desen);

  const liste = $derived(
    tum.filter(
      (k) =>
        (suzgec === "hepsi" || (suzgec === "not" ? k.tur === "not" : k.tur !== "not")) &&
        (!desen || desen.ids.has(k.id)) &&
        (!aranir || !arama.trim() || aramaUyar(metinler.get(k.id)!, arama)),
    ),
  );

  // Arama ya da süzgeç değişince liste yeniden baştan çizilir, sonuna yaklaştıkça uzar.
  let adet = $derived((void [arama, secili, suzgec], PARCA));
  adet = cizilen;
  $effect(() => void (cizilen = adet));
  const uzat = (simdiki: number) => (el: HTMLElement) => {
    const g = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && (adet = simdiki + PARCA), { root: el.closest(".ekran"), rootMargin: "1200px" });
    g.observe(el);
    return () => g.disconnect();
  };

  function desenSec(o: Oruntu) {
    secili = secili === o.anahtar ? "" : o.anahtar;
    // Örüntüler okumalardan gelir: Notlar seçiliyken liste boş kalmasın.
    if (secili && suzgec === "not") suzgec = "hepsi";
  }
  /** Sayfanın başında büyük duran kayıt: en yenisi bir okumaysa. Arama ve süzmede liste düz kalır. */
  const bas = $derived(!suzulu && liste[0] && liste[0].tur !== "not" ? liste[0] : null);
  const gruplar = $derived.by(() => {
    const g: { ay: string; kayitlar: DefterKaydi[] }[] = [];
    for (const k of liste.slice(0, adet)) {
      const ay = tarih(new Date(k.zaman), { month: "long", year: "numeric" });
      if (g.at(-1)?.ay !== ay) g.push({ ay, kayitlar: [] });
      g.at(-1)!.kayitlar.push(k);
    }
    return g;
  });

  const baslik = (k: DefterKaydi) => (k.tur === "not" ? t("Note") : k.tur === "gunluk" ? t("Daily reading") : turBul(k.tur).ad());
  // Numeroloji kâğıdında ana ekrandaki gibi kişinin yaşam yolu sayısı yazar.
  const sayi = benimHaritam()?.sayilar.yasamYolu;
  function ayrinti(k: DefterKaydi): string {
    if (k.kartlar?.length) return k.kartlar.map((c) => kartAdi(c.kart) + (c.ters ? ` (${t("reversed")})` : "")).join(" · ");
    if (k.cizgiler?.length === 6) return t(altigram(k.cizgiler as Cizgi[]).ad);
    if (k.semboller?.length) return k.semboller.map((s) => s.ad).join(" · ");
    return "";
  }

  /** Kaydın tek satırı: soru, yoksa özetin ilk cümlesi, yoksa bulunanlar. */
  const satir = (k: DefterKaydi) => k.niyet || (k.ozet && (k.tur === "not" ? k.ozet : ilkCumle(k.ozet))) || ayrinti(k) || baslik(k);
  const gunu = (k: DefterKaydi) => new Date(k.zaman).toDateString();

  function ac(k: DefterKaydi) {
    kayitAcildi = true;
    sakli = { suzgec, arama, secili };
    ui.kayitId = k.id;
    git("kayit");
  }

  function kaydetNot() {
    if (!not.trim()) return;
    notEkle(not);
    not = "";
    yaziyor = false;
  }
</script>

{#snippet cip(o: Oruntu, ad: string)}
  <button class={["cip", { sec: secili === o.anahtar }]} aria-pressed={secili === o.anahtar} onclick={() => desenSec(o)}><span>{ad}</span><b>{o.ids.size}</b></button>
{/snippet}

<div class="ekran sekmeli" {@attach kaydirmaYeri("defter")}>
  <div class="icerik">
    <header class="bas">
      <div>
        <p class="ust-yazi">{!okumaSayisi ? t("Private to this phone") : okumaSayisi === 1 ? t("1 reading") : t("{0} readings", okumaSayisi)}</p>
        <h1 class="h1" {@attach sigdir()}>{t("Journal")}</h1>
      </div>
      {#if tum.length}
        <div class="bas-dugmeler">
          <button class={["ikon-dugme", { acik: aracAcik }]} aria-expanded={aracAcik} aria-label={aranir ? t("Search your journal") : t("Show")} onclick={araclar}><Simge ad={aracAcik ? "kapat" : "ara"} boyut={20} /></button>
          {#if !yaziyor}<button class="dugme ince" onclick={() => (yaziyor = true)}>{t("Write a note")}</button>{/if}
        </div>
      {/if}
    </header>

    {#if yaziyor}
      <section class="yazi">
        <label class="h3" for="df-not">{t("What's on your mind?")}</label>
        <!-- svelte-ignore a11y_autofocus -->
        <textarea id="df-not" class="satirli" rows="4" maxlength="2000" bind:value={not} autofocus placeholder={t("A dream, a feeling, a sign you noticed…")}></textarea>
        <div class="yazi-alt">
          <button class="bag" onclick={() => ((yaziyor = false), (not = ""))}>{t("Cancel")}</button>
          <button class="dugme orta" disabled={!not.trim()} onclick={kaydetNot}>{t("Save")}</button>
        </div>
      </section>
    {/if}

    {#if bakilacak.length}
      <section class="bakma">
        <h2 class="h3">{t("Time to look back")}</h2>
        <ul>
          {#each bakilacak.slice(0, 3) as k (k.id)}
            <li>
              <button class="dolgu" onclick={() => ac(k)}>
                <b>{satir(k)}</b>
                <small>{baslik(k)}, {tarihYaz(k.zaman)}</small>
              </button>
              <button class="ikon-dugme" onclick={() => geriBakKaldir(k.id)} aria-label={t("Dismiss")}><Simge ad="kapat" boyut={18} /></button>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if tum.length}
      {#if aracAcik}
        <div class="araclar">
          {#if aranir}
            <div class="arama">
              <Simge ad="ara" boyut={19} />
              <input class="alan" type="search" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder={t("Search your journal")} aria-label={t("Search your journal")} bind:value={arama} onkeydown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
              {#if arama}<button class="ikon-dugme" aria-label={t("Clear search")} onclick={() => (arama = "")}><Simge ad="kapat" boyut={16} /></button>{/if}
            </div>
          {/if}

          <div class="segment suzgec" role="radiogroup" aria-label={t("Show")} {@attach sigdir("button")}>
            <button role="radio" aria-checked={suzgec === "hepsi"} class={{ sec: suzgec === "hepsi" }} onclick={() => (suzgec = "hepsi")}>{t("All")}</button>
            <button role="radio" aria-checked={suzgec === "okuma"} class={{ sec: suzgec === "okuma" }} onclick={() => (suzgec = "okuma")}>{t("Readings")}</button>
            <button role="radio" aria-checked={suzgec === "not"} class={{ sec: suzgec === "not" }} onclick={() => (suzgec = "not")}>{t("Notes")}</button>
          </div>
        </div>

        {#if oruntu && (desen || !arama.trim())}
          <section class="oruntu">
            <h2 class="h3">{t("Patterns")}</h2>
            <!-- Yinelenen kartlar kendileri, takım, ters duruş ve semboller adlarıyla; dokununca defter onlara süzülür. -->
            <div class="sira">
              {#if oruntu.kartlar.length || oruntu.takim || oruntu.ters}
                <div role="group" aria-label={t("Cards")}>
                  {#each oruntu.kartlar as o (o.anahtar)}
                    <button class={["mini", { sec: secili === o.anahtar }]} aria-pressed={secili === o.anahtar} aria-label={`${kartAdi(o.kart)}, ${o.ids.size}`} onclick={() => desenSec(o)}>
                      <img src={kartResmi(o.kart)} alt="" decoding="async" /><b>{o.ids.size}</b>
                    </button>
                  {/each}
                  {#if oruntu.takim}{@render cip(oruntu.takim, takimAdi(oruntu.takim.takim))}{/if}
                  {#if oruntu.ters}{@render cip(oruntu.ters, t("Reversed"))}{/if}
                </div>
              {/if}
              {#if oruntu.semboller.length}
                <div role="group" aria-label={t("Symbols")}>
                  {#each oruntu.semboller as o (o.anahtar)}{@render cip(o, o.ad)}{/each}
                </div>
              {/if}
            </div>
          </section>
        {/if}
      {/if}
      {#if suzulu && liste.length}<p class="kucuk-not" role="status">{liste.length === 1 ? t("1 entry") : t("{0} entries", liste.length)}</p>{/if}

      {#if liste.length}
        <div class="kitap">
          <div class="sayfalar">
            {#each gruplar as g, gi (g.ay)}
              <section class="ay-grubu">
                <h2 class={["ay-adi", `y${gi % 3}`]}>{g.ay}</h2>
                <div class="sayfa">
                  {#if gi === 0 && bas}
                    <button class="bas-kayit" onclick={() => ac(bas)}>
                      <span class={["bas-nesne", bas.tur, { kartli: !!bas.kartlar?.length }]}><KayitNesnesi k={bas} {sayi} buyuk /></span>
                      <small>{baslik(bas)}, {sonZaman(bas.zaman)}</small>
                      <b><bdi>{satir(bas)}</bdi></b>
                    </button>
                  {/if}
                  <ul class="kayitlar">
                    {#each g.kayitlar as k, i (k.id)}
                      {#if k !== bas}
                        <li {@attach belir}>
                          <button class={["kayit", { not: k.tur === "not" }]} onclick={() => ac(k)}>
                            <span class="gun" aria-hidden="true">
                              {#if !i || gunu(g.kayitlar[i - 1]) !== gunu(k)}<b>{new Date(k.zaman).getDate()}</b><small>{tarih(new Date(k.zaman), { weekday: "short" })}</small>{/if}
                            </span>
                            {#if k.tur !== "not"}<span class="cizim"><KayitNesnesi {k} {sayi} /></span>{/if}
                            <span class="yazisi"><span class="yalniz-okuyucu">{baslik(k)}, {sonZaman(k.zaman)}. </span><bdi>{satir(k)}</bdi></span>
                          </button>
                        </li>
                      {/if}
                    {/each}
                  </ul>
                </div>
              </section>
            {/each}
          </div>
        </div>
        {#if liste.length > adet}<div {@attach uzat(adet)}></div>{/if}
      {:else}
        <p class="kucuk-not" role="status">{suzulu ? t("Nothing found in your journal.") : suzgec === "not" ? t("No notes yet.") : t("No readings yet.")}</p>
      {/if}
    {:else if !yaziyor}
      <section class="bos">
        <span class="bos-cizim"><Nesne tur="defter" /></span>
        <h2 class="h2">{t("Your journal is empty")}</h2>
        <p>{t("Every reading lands here with its photo, cards and summary, so you can look back and see what came true for you.")}</p>
        <button class="dugme" onclick={() => hazirlikAc("kahve")}>{t("Start a reading")}</button>
        <button class="bag" onclick={() => (yaziyor = true)}>{t("Or write a note")}</button>
      </section>
    {/if}
    {#if OZELLIKLER.yedek}<Yedek />{/if}
  </div>
</div>

<style>
.bas {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem 0.875rem;
}

.bas > div {
  min-width: 0;
}

.bas-dugmeler {
  display: flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 0.625rem;
}

.bas-dugmeler .ikon-dugme {
  border-radius: 50%;
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
}

.bas-dugmeler .ikon-dugme:active {
  transform: translateY(2px);
  box-shadow: var(--basili-golge);
  opacity: 1;
}

.bas-dugmeler .ikon-dugme.acik {
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
}

/* Yazılan not: defterden bir sayfa. */
.yazi {
  margin-top: 1.25rem;
  padding: 1.125rem 1.25rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--yuksek-golge);
}

.yazi .h3 {
  display: block;
  margin-bottom: 0.5rem;
}

.yazi-alt {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1.5rem;
  margin-top: 1rem;
}

.yazi-alt .bag {
  color: var(--murekkep);
}

.yazi-alt .dugme {
  min-width: 7.5rem;
  min-height: 3rem;
  padding-block: 0.625rem;
}

/* Geri bakma zamanı: ekrandaki tek dikkat isteyen kâğıt, üstünden defterin kurdelesi sarkar. */
.bakma {
  position: relative;
  margin-top: 1.5rem;
  padding: 0.875rem 0.25rem 0.25rem;
  padding-inline-start: 2.75rem;
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.bakma::before {
  position: absolute;
  top: -0.375rem;
  inset-inline-start: 1.125rem;
  width: 0.75rem;
  height: 3.75rem;
  background: var(--marka-isik);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%);
  content: "";
}

.bakma .h3 {
  font-size: 1.1875rem;
}

.bakma li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.bakma li + li {
  border-top: 1px solid var(--cizgi);
}

.bakma .dolgu {
  padding-block: 0.5rem 0.625rem;
}

.bakma .dolgu b {
  display: -webkit-box;
  overflow: hidden;
  font-weight: 560;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.bakma .dolgu small {
  margin-top: 0.125rem;
  font-size: 0.9375rem;
}

.araclar {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.25rem;
  animation: iner 280ms var(--egri);
}

@keyframes iner {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
}

.arama {
  position: relative;
}

.arama > :global(svg) {
  position: absolute;
  top: 50%;
  inset-inline-start: 0.9375rem;
  color: var(--ikincil);
  transform: translateY(-50%);
  pointer-events: none;
}

.arama .alan {
  min-height: 3rem;
  padding-block: 0.625rem;
  padding-inline: 2.75rem 3rem;
  border: 0;
  border-radius: var(--dugme-yaricap);
  appearance: none;
}

.arama .alan::-webkit-search-cancel-button {
  display: none;
}

.arama .ikon-dugme {
  position: absolute;
  top: 50%;
  inset-inline-end: 0.3125rem;
  margin-top: -22px;
  color: var(--ikincil);
}

.suzgec {
  display: grid;
  width: 100%;
}

.oruntu {
  margin-top: 1.5rem;
}

/* Örüntüler tek sırada, yana kaydırılır. */
.sira,
.sira > div {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.sira {
  margin: 0 calc(var(--kenar) * -1);
  padding: 0.625rem var(--kenar) 1rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.sira > div {
  flex: none;
}

.mini {
  position: relative;
  flex: none;
  width: 3.25rem;
  border-radius: 0.25rem;
  box-shadow: var(--kart-kalin);
}

.mini img {
  width: 100%;
  aspect-ratio: 0.61;
  border-radius: inherit;
  object-fit: cover;
}

.mini b,
.cip b {
  font-variant-numeric: tabular-nums;
}

.mini b {
  position: absolute;
  right: -0.375rem;
  bottom: -0.375rem;
  display: grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding-inline: 0.25rem;
  border-radius: 99px;
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
  color: var(--murekkep);
  font-size: 0.875rem;
  line-height: 1;
}

.mini.sec {
  outline: 3px solid var(--eylem);
  outline-offset: 2px;
}

.mini.sec b {
  background: var(--eylem);
  color: var(--eylem-yazi);
}

/* Açık defter: cildi ekranın başında kalır, sağında deri kapak ve sayfa kenarları görünür. */
.kitap {
  position: relative;
  margin-block: 1.25rem 0;
  margin-inline: calc(var(--kenar) * -1) calc(0.5rem - var(--kenar));
  padding-block: 0.625rem;
  padding-inline-end: 0.625rem;
  border-start-end-radius: 0.875rem;
  border-end-end-radius: 0.875rem;
  background: var(--deri);
  box-shadow: var(--deri-golge);
}

.sayfalar {
  position: relative;
  padding-inline-end: 6px;
  border-start-end-radius: 0.375rem;
  border-end-end-radius: 0.375rem;
  background: var(--sayfa-yani);
}

/* Cilt payının gölgesi bütün sayfaların üstüne düşer. */
.sayfalar::after {
  position: absolute;
  top: 0;
  bottom: 0;
  inset-inline-start: 0;
  width: 2.25rem;
  background: var(--cilt);
  content: "";
  pointer-events: none;
}

:global([dir="rtl"]) .sayfalar::after {
  transform: scaleX(-1);
}

.ay-grubu {
  background: var(--keten);
}

.ay-grubu:first-child {
  border-start-end-radius: 0.375rem;
}

/* Ay ayracı: sayfanın üstünden çıkan kulak; her ay biraz yana kayar. */
.ay-adi {
  position: relative;
  z-index: 1;
  width: fit-content;
  max-width: 78%;
  padding: 0.75rem 1.125rem 0.375rem;
  border-radius: 0.625rem 0.625rem 0 0;
  background: var(--ayrac);
  box-shadow: var(--ayrac-golge);
  font-size: 1.125rem;
  font-weight: 680;
  font-stretch: 92%;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.ay-adi.y0 {
  margin-inline-start: var(--kenar);
}

.ay-adi.y1 {
  margin-inline-start: 22%;
}

.ay-adi.y2 {
  margin-inline-start: 40%;
  max-width: 58%;
}

.sayfa {
  position: relative;
  padding-block: 0.25rem 1.5rem;
  background: var(--kart-isik);
  box-shadow: var(--sayfa-golge);
}

.sayfa:has(> .bas-kayit) {
  padding-top: 0;
}

/* Kenar çizgisi: solunda günler, sağında kayıtlar. */
.sayfa::before {
  position: absolute;
  top: 0;
  bottom: 0;
  inset-inline-start: calc(var(--kenar) + 2.75rem);
  width: 1px;
  background: var(--vurgu);
  opacity: 0.32;
  content: "";
}

.bas-kayit {
  position: relative;
  display: grid;
  justify-items: center;
  width: 100%;
  padding: 1rem var(--kenar) 1.5rem;
  background: var(--kart-isik);
  text-align: center;
}

.bas-nesne {
  display: block;
  width: min(62%, 15rem);
  margin-bottom: 0.75rem;
  transition: transform 260ms var(--egri);
}

.bas-nesne.kartli {
  width: min(74%, 18rem);
}

.bas-nesne.sayi,
.bas-nesne.el,
.bas-nesne.cay {
  width: min(46%, 11rem);
}

.bas-kayit:not(:disabled):active,
.kayit:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.bas-kayit:active .bas-nesne,
.kayit:active .cizim {
  transform: translateY(-5px) scale(1.05) rotate(-1.5deg);
}

.bas-kayit small {
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 560;
}

.bas-kayit b {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 0.25rem;
  font-size: clamp(1.5rem, 7vw, 2rem);
  font-weight: 660;
  font-stretch: 90%;
  line-height: 1.12;
  letter-spacing: -0.02em;
  text-wrap: balance;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

/* Görünmeyen satırlar çizilmez: uzun defter kaydırılırken takılmasın. */
.kayitlar li {
  content-visibility: auto;
  contain-intrinsic-size: auto 5.25rem;
}

.kayitlar li + li,
.bas-kayit + .kayitlar li:first-child {
  border-top: 1px solid var(--cizgi);
}

.kayit {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 5.25rem;
  padding: 0.5rem 1rem 0.5rem var(--kenar);
  text-align: start;
}

:global([dir="rtl"]) .kayit {
  padding: 0.5rem var(--kenar) 0.5rem 1rem;
}

.gun {
  flex: none;
  display: grid;
  width: 2.75rem;
  padding-inline-end: 0.5rem;
  line-height: 1.1;
  text-align: center;
}

.gun b {
  font-size: 1.375rem;
  font-weight: 700;
  font-stretch: 88%;
  font-variant-numeric: tabular-nums;
}

.gun small {
  overflow: hidden;
  color: var(--ikincil);
  font-size: 0.8125rem;
  white-space: nowrap;
}

.kayit .cizim {
  flex: none;
  width: 4.25rem;
  margin-inline: 0.75rem 0.875rem;
  transition: transform 260ms var(--egri);
}

.yazisi {
  display: -webkit-box;
  overflow: hidden;
  min-width: 0;
  font-size: 1.0625rem;
  font-weight: 640;
  line-height: 1.3;
  letter-spacing: -0.008em;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.kayit.not .yazisi {
  margin-inline-start: 1rem;
  font-size: 1.0625rem;
  font-weight: 460;
  line-height: 1.4;
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
  text-align: center;
}

.bos-cizim {
  width: min(78%, 19rem);
  margin-bottom: 0.25rem;
}

.bos p {
  max-width: 34ch;
  color: var(--ikincil);
  line-height: 1.45;
  text-wrap: balance;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.75rem;
}

.bos .bag {
  color: var(--murekkep);
}
</style>
