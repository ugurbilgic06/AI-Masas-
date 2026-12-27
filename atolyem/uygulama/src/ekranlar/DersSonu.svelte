<script lang="ts">
  import { t, tn } from "../cekirdek/dil";
  // Ders sonu: ne kadar ilerledin, hocanın son notu, sıradaki adım. Süre bittiyse projeye özel teklif.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import Kutlama from "../tasarim/bilesenler/Kutlama.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { aboneMi, anaSayfa, davetDk, davetHakkiVar, ders, dersBaslat, durum, ekSatisMumkun, hatirlatmaAc, hatirlatmaIstemedi, hatirlatmaSor, ilerlemeOku, kalanDk, panelAc, paylasimAc, projeBasladi, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { adimBildir } from "../cekirdek/api";
  import { gunAdi, hatirlatmaZamani, saatDakika, tarihYaz } from "../cekirdek/yardimci";
  import { SERBEST } from "../icerik/tipler";
  import type { Sonuc } from "../ders/motor.svelte";

  const s = ders.sonuc as Sonuc;
  const p = ders.proje;
  const saatYazi = saatDakika(new Date());
  const serbest = p?.id === SERBEST;
  const il = $derived(p ? ilerlemeOku(p.id) : null);
  const n = p?.adimlar.length ?? 0;

  // Sürenin bitmesi ya da hocanın kapalı olması derse dönmeyi engeller.
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok", "yas_kucuk", "yas_dogrulama"];
  const engel = ENGEL.includes(s.kod);
  const kota = s.kod === "kota";
  // Ücretsiz dersler bugünlük kapalı ama abone ve ek dakikası olan girebiliyor.
  const tavan = !!s.satinAlinca;
  // Telefonun interneti var ama hoca bağlanamadı (model yoğun ya da kapalı).
  const hocaYok = s.kod === "yogun" || s.kod === "hoca_yok";
  const duraklatildi = s.kod === "arka_plan" || s.kod === "mola";
  const hazirlikHatasi = s.kod === "izin" || s.kod === "medya";
  if (kota && !aboneMi()) adimBildir("sure_bitti");
  else if (!s.sureDk && (hocaYok || s.kod === "baglanti")) adimBildir("baglanamadi");
  let ekAlindi = $state(false);
  // Son yarım dakika sunucuya geç yazılabilir. Yeni bir ödeme doğrulanmadıkça bu kalıntıyla dönüş sunma.
  const ilkPlan = durum.plan;
  const ilkPaket = durum.paket_sn ?? 0;
  const paket = $derived(durum.paket_sn ?? 0);
  const yeniHak = $derived(ekAlindi || paket > ilkPaket || (aboneMi() && durum.plan !== ilkPlan));
  const hakVar = $derived(
    (kota || (tavan && (aboneMi() || paket > 0))) && (durum.kalan_sn ?? 0) >= (yeniHak || tavan ? 15 : 60),
  );
  const engelVar = $derived(engel && !hakVar);
  const teklif = $derived((kota || tavan) && !hakVar && !aboneMi() && satisMumkun());
  // Abonenin aylık süresi bitince ek dakika ana teklif olur; abone olmayana planların altında ikinci yol.
  const ekTeklif = $derived(kota && !hakVar && aboneMi() && ekSatisMumkun());
  const ekIkincil = $derived(teklif && ekSatisMumkun());
  let ekAcik = $state(false);
  // Ücretsiz süre bitince arkadaş daveti de bir yol (davet edenin ödül hakkı sürüyorsa).
  const davetEt = $derived(kota && !hakVar && !aboneMi() && davetHakkiVar());

  const baslik = $derived.by(() => {
    if (hakVar) return ekAlindi ? t("Dakikaların eklendi.") : t("Canlı ders süren hazır.");
    if (kota) return aboneMi() ? t("Bu ayki süren doldu.") : t("Deneme süren bitti.");
    if (s.kod === "izin") return t("Kamera ve mikrofon izni gerekli.");
    if (s.kod === "medya") return t("Kamera veya mikrofon açılamadı.");
    if (s.kod === "baglanti") return t("Bağlantı koptu.");
    if (hocaYok) return t("Hocaya ulaşılamadı.");
    if (duraklatildi) return t("Ders duraklatıldı.");
    if (s.kod === "yas_kucuk") return t("Canlı ders 18 yaş ve üzeri için.");
    if (s.kod === "yas_dogrulama") return t("Yaş aralığın gerekli.");
    if (teklif) return t("Ücretsiz dersler bugün doldu.");
    if (engel) return t("Ders durdu.");
    if (s.projeBitti) return t("Proje bitti!");
    if (s.ilerlenen > 0) return tn(s.ilerlenen, "{n} adım ilerledin.");
    if (s.sureDk > 0) return tn(s.sureDk, "{n} dakika çalıştın.");
    return t("Ders bitti.");
  });

  const kutlama = s.projeBitti && !serbest && !engel && !hocaYok && !duraklatildi && !hazirlikHatasi && s.kod !== "baglanti";

  const aciklama = $derived.by(() => {
    if (hakVar) {
      const dk = Math.floor((durum.kalan_sn ?? 0) / 60);
      const sure = dk ? t("{n} dk", { n: dk }) : t("<1 dk");
      return `${baslamadi ? "" : `${t("Kaldığın yerden devam edebilirsin.")} `}${t("Kalan ders süresi")}: ${sure}.`;
    }
    if (kota) {
      if (aboneMi()) return `${t("Bu ayki canlı ders süren bitti.")}${durum.yenilenme ? ` ${t("{tarih} günü yenilenir.", { tarih: tarihYaz(durum.yenilenme) })}` : ""}`;
      if (durum.donem === "ay") return t("Bu ayki ücretsiz süren bitti. Yeni ayda yenilenir.");
      if (durum.donem === "gun") return t("Bugünkü ücretsiz süren bitti. Yarın yenilenir.");
      if (teklif) return "";
      return davetEt
        ? t("Bu cihazdaki ücretsiz canlı ders süresi tek seferlikti. Bir arkadaşını davet edersen ikinize de {n}'ar dakika eklenir.", { n: davetDk() })
        : t("Bu cihazdaki ücretsiz canlı ders süresi tek seferlikti.");
    }
    if (teklif) return s.kod === "ip_tavan" ? t("Bu ağdan bugünkü ücretsiz süre doldu.") : "";
    if (s.neden && s.kod !== "kullanici") return s.neden;
    return "";
  });

  const istatistik = $derived.by(() => {
    const parca: string[] = [];
    if (s.sureDk) parca.push(t("{n} DK", { n: s.sureDk }));
    if (!serbest && il) parca.push(t("{tamam}/{n} ADIM TAMAM", { tamam: il.tamam.length, n }));
    return parca.join(" · ");
  });
  const sirada = $derived(!serbest && p && il && !s.projeBitti ? p.adimlar[il.adim]?.baslik : null);

  // Dersin son karesi varsa ilerleme kartı paylaşılabilir; proje bittiyse ana düğme paylaşım olur.
  const paylasilir = !!(p && s.kare && !engel && !s.projeBitti);

  // Tavan ilk dersten önce dolduysa dönülecek ders yoktur.
  const baslamadi = tavan && !!p && !projeBasladi(p);
  // 2.0: hoca hafızası; yarım kalan derse dönüşte hoca kaldığı yerden başlar.
  const donusYazi = $derived(hazirlikHatasi || hocaYok ? t("Tekrar dene") : s.kod === "baglanti" ? t("Tekrar bağlan") : duraklatildi ? t("Kaldığın yerden devam et") : baslamadi ? t("Canlı derse başla") : t("Derse dön"));

  // Yarım kalan proje: hatırlatma bir kez sorulur (yalnız mağaza uygulamasında, bildirim telefonda kurulur).
  const hatirlatSor = !engel && !s.projeBitti && s.sureDk > 0 && hatirlatmaSor(p);
  const simdi = new Date();
  const onizleme = hatirlatmaZamani(simdi);
  const zamanYazi = (z: Date) => t("{gun} {saat} civarında", { gun: gunAdi(z, simdi), saat: saatDakika(z) });
  let hatirlatCevap = $state<string | null>(null);
  let hatirlatBekle = $state(false);
  async function hatirlat() {
    if (hatirlatBekle) return;
    hatirlatBekle = true;
    const r = await hatirlatmaAc(p);
    hatirlatBekle = false;
    hatirlatCevap = !r.izin
      ? t("Bildirim izni kapalı. İstersen telefonun ayarlarından Atölyem'in bildirimlerini açabilirsin.")
      : r.zaman
        ? t("Tamam. {zaman} hatırlatacağım.", { zaman: zamanYazi(r.zaman) })
        : t("Tamam, hatırlatma açık.");
  }
  function gerekYok() {
    hatirlatmaIstemedi();
    hatirlatCevap = "";
  }
</script>

<div class="ekran son">
  {#if kutlama && p && il}
    <Kutlama proje={p} kare={s.kare} tamam={il.tamam.length} />
  {:else}
    <header class="ust-cubuk">
      <button class="ikon-dugme kapat" onclick={() => anaSayfa()} aria-label={t("Ana sayfaya dön")}><Simge ad="kapat" /></button>
      <span class="sag">
        <span class="etiket">{hazirlikHatasi ? t("Ders başlayamadı.") : t("Ders bitti · {saat}", { saat: saatYazi })}</span>
        {#if paylasilir && p}
          <button class="ikon-dugme paylas" onclick={() => paylasimAc(p, s.kare)} aria-label={t("İlerlemeni paylaş")}><Simge ad="paylas" /></button>
        {/if}
      </span>
    </header>

    <section class="bas">
      {#if p}
        <div class="foto"><ProjeGorsel proje={p} kare={s.kare} /></div>
      {/if}
      <div>
        <h1 class="h1">{baslik}</h1>
        {#if istatistik}<span class="mono stat">{istatistik}</span>{/if}
        {#if sirada}<span class="mono stat">{t("SIRADA: {adim}", { adim: sirada })}</span>{/if}
      </div>
    </section>
  {/if}

  {#if aciklama}
    <p class="aciklama">{aciklama}</p>
  {/if}

  {#if s.sonNot && !engel}
    <section class="not">
      <h3>{t("Hocanın son notu")}</h3>
      <p>{s.sonNot}</p>
    </section>
  {/if}

  {#if hatirlatSor && hatirlatCevap !== ""}
    <section class="hatirlat" aria-live="polite">
      {#if hatirlatCevap}
        <p>{hatirlatCevap}</p>
      {:else}
        <h3>{t("Kaldığın yeri hatırlatayım mı?")}</h3>
        <p>{t("{zaman} telefonuna kısa bir bildirim gelir. Hesap'tan istediğin an kapatırsın.", { zaman: zamanYazi(onizleme) })}</p>
        <div class="secim">
          <button class="dugme ikincil" onclick={hatirlat} disabled={hatirlatBekle}>{t("Hatırlat")}</button>
          <button class="dugme ince" onclick={gerekYok}>{t("Gerek yok")}</button>
        </div>
      {/if}
    </section>
  {/if}

  {#if teklif && p}
    <div class="teklif-yer">
      <Teklif
        baslik={tavan
          ? t("Abonelikle şimdi başlayabilirsin.")
          : serbest
          ? t("Hocanla çalışmaya devam et.")
          : p.sure_dk
            ? tn(kalanDk(p), "Bu projeyi bitirmene yaklaşık {n} dakika kaldı.")
            : tn(Math.max(1, p.adimlar.length - ilerlemeOku(p.id).tamam.length), "Bu projede {n} adım kaldı.")}
        aciklama={tavan ? "" : t("Abonelikle her ay canlı ders süren olur.")}
        vazgec={() => anaSayfa()}
      />
      {#if davetEt}
        <button class="dugme ince davet" onclick={() => panelAc("davet")}>{t("Ya da arkadaşını davet et: ikinize {n}'ar dk", { n: davetDk() })}</button>
      {/if}
      {#if ekIkincil}
        {#if ekAcik}
          <div class="ek-yer">
            <Teklif tur="ek" baslik={t("Tek seferlik ek dakika")} aciklama={t("Abonelik istemiyorsan dakika al; süresi dolmaz.")} tamam={() => (ekAlindi = true)} />
          </div>
        {:else}
          <button class="dugme ince davet" onclick={() => (ekAcik = true)}>{t("Ya da tek seferlik ek dakika al")}</button>
        {/if}
      {/if}
      <p class="dipnot">{t("Abonelik zorunlu değil: projeler ve adımlar aboneliksiz açık.")}</p>
    </div>
  {:else if ekTeklif && p}
    <div class="teklif-yer">
      <Teklif tur="ek" baslik={t("Ek dakikayla devam et.")} vazgec={() => anaSayfa()} tamam={() => (ekAlindi = true)} />
    </div>
  {:else}
    <div class="alt-alan">
      {#if s.projeBitti && p && !hazirlikHatasi}
        <button class="dugme paylasim" onclick={() => paylasimAc(p, s.kare)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="5.5" cy="12" r="3" /><circle cx="18.4" cy="5.1" r="3" /><circle cx="18.4" cy="18.9" r="3" />
            <path d="M8.2 10.6L15.7 6.5M8.2 13.4L15.7 17.5" />
          </svg>
          {t("İşini paylaş")}
        </button>
        <button class="dugme ikincil" onclick={() => anaSayfa()}>{t("Yeni proje seç")}</button>
      {:else if !engelVar && p}
        <button class="dugme" onclick={() => dersBaslat(p)}>{donusYazi}<Simge ad="ileri" boyut={24} /></button>
        <button class="dugme ince" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {:else if davetEt}
        <button class="dugme" onclick={() => panelAc("davet")}>{t("Arkadaşını davet et")}<Simge ad="paylas" boyut={24} /></button>
        <button class="dugme ince" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {:else}
        <button class="dugme" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {/if}
      {#if kutlama}
        <p class="etiket zaman">{t("Ders bitti · {saat}", { saat: saatYazi })}{#if s.sureDk}{" · " + t("{n} dk", { n: s.sureDk })}{/if}</p>
      {/if}
      {#if s.sureDk > 0}
        <button class="dugme ince bildir" onclick={() => panelAc("bildir")}>{t("Hocanın bir yanıtını bildir")}</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .son {
    --kenar: max(20px, (100vw - var(--sol) - var(--sag) - 550px) / 2);
    overflow-wrap: anywhere;
  }

  .sag { display: flex; align-items: center; gap: 8px; text-align: right; }
  .bas {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    justify-content: center;
    gap: 20px;
    padding: 12px var(--kenar) 20px;
  }
  .foto {
    position: relative;
    min-height: 140px;
    flex: 1 0 23dvh;
    max-height: 39dvh;
    border-radius: 28px;
    background: var(--alan);
    box-shadow: var(--golge);
  }
  .foto > :global(.gorsel) { position: absolute; inset: 0; }
  .h1 { font-size: clamp(34px, 10vw, 46px); }
  .stat {
    display: block;
    color: var(--marka);
    margin-top: 10px;
    font-size: 14px;
    font-weight: 800;
  }
  .stat + .stat { margin-top: 5px; color: var(--ikincil); }
  .aciklama, .hatirlat { margin: 0 var(--kenar) 20px; }
  .aciklama { line-height: 1.5; }
  .not {
    flex: none;
    padding: 17px calc(var(--kenar) + 3px) 24px;
    border-top: 1px solid var(--cizgi);
    background: var(--son-not);
  }
  .not h3 {
    color: var(--son-vurgu);
    font-size: 21px;
    line-height: 29px;
    letter-spacing: -.3px;
  }
  .not p {
    margin-top: 7px;
    font-size: 18px;
    line-height: 27px;
    letter-spacing: -.39px;
    white-space: pre-line;
  }
  .hatirlat {
    padding: 16px;
    background: var(--alan);
    border-radius: 24px;
  }
  .hatirlat p { margin-top: 6px; color: var(--ikincil); font-size: 16px; }
  .secim {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 13px;
  }
  .secim .dugme { min-height: 50px; padding: 10px 6px; font-size: 16px; }
  .teklif-yer {
    flex: 1 0 auto;
    padding: 20px var(--kenar) calc(20px + var(--alt));
  }
  .ek-yer { margin-top: 28px; }
  .davet { margin-top: 12px; }
  .son:has(.teklif-yer, .hatirlat) .bas:has(.foto) {
    display: grid;
    flex: none;
    grid-template-columns: clamp(78px, 26vw, 108px) minmax(0, 1fr);
    align-items: center;
    gap: 14px;
  }
  .son:has(.teklif-yer, .hatirlat) .foto { min-height: 0; aspect-ratio: 4 / 5; }
  .son:has(.teklif-yer, .hatirlat) .h1 { font-size: clamp(28px, 8vw, 38px); }
  .son:has(.teklif-yer, .hatirlat) .stat { font-size: 12px; }
  .alt-alan {
    position: static;
    box-shadow: none;
    padding-top: 12px;
  }
  .alt-alan .dugme + .ikincil { margin-top: 11px; }
  .paylasim { background: var(--son-paylas); color: var(--son-paylas-yazi); }
  .zaman { text-align: center; margin-top: max(16px, var(--alt)); }
  .bildir { font-size: 14px; min-height: 44px; }
</style>
