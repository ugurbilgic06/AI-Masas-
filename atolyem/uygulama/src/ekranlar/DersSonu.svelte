<script lang="ts">
  import { t, tn } from "../cekirdek/dil";
  // Ders sonu: ne kadar ilerledin, hocanın son notu, sıradaki adım. Süre bittiyse projeye özel teklif.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { aboneMi, anaSayfa, davetDk, davetHakkiVar, ders, dersBaslat, durum, ekSatisMumkun, git, hatirlatmaAc, hatirlatmaIstemedi, hatirlatmaSor, ilerlemeOku, kalanDk, panelAc, paylasimAc, satisMumkun } from "../cekirdek/uygulama.svelte";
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
  // Telefonun interneti var ama hoca bağlanamadı (model yoğun ya da kapalı).
  const hocaYok = s.kod === "yogun" || s.kod === "hoca_yok";
  const duraklatildi = s.kod === "arka_plan" || s.kod === "mola";
  // Süre bitince ek dakika alınırsa derse dönülebilir.
  let ekAlindi = $state(false);
  const engelVar = $derived(engel && !(kota && ekAlindi));
  const teklif = $derived(kota && !ekAlindi && !aboneMi() && satisMumkun());
  // Abonenin aylık süresi bitince ek dakika ana teklif olur; abone olmayana planların altında ikinci yol.
  const ekTeklif = $derived(kota && !ekAlindi && aboneMi() && ekSatisMumkun());
  const ekIkincil = $derived(teklif && ekSatisMumkun());
  let ekAcik = $state(false);
  // Ücretsiz süre bitince arkadaş daveti de bir yol (davet edenin ödül hakkı sürüyorsa).
  const davetEt = $derived(kota && !ekAlindi && !aboneMi() && davetHakkiVar());

  const baslik = $derived.by(() => {
    if (kota && ekAlindi) return t("Dakikaların eklendi.");
    if (kota) return aboneMi() ? t("Bu ayki süren doldu.") : t("Deneme süren bitti.");
    if (s.kod === "izin") return t("Kamera izni gerekli.");
    if (s.kod === "baglanti") return t("Bağlantı koptu.");
    if (hocaYok) return t("Hocaya ulaşılamadı.");
    if (duraklatildi) return t("Ders duraklatıldı.");
    if (s.kod === "yas_kucuk") return t("Canlı ders 18 yaş ve üzeri için.");
    if (s.kod === "yas_dogrulama") return t("Yaş aralığın gerekli.");
    if (engel) return t("Ders durdu.");
    if (s.projeBitti) return t("Proje bitti!");
    if (s.ilerlenen > 0) return tn(s.ilerlenen, "{n} adım ilerledin.");
    if (s.sureDk > 0) return tn(s.sureDk, "{n} dakika çalıştın.");
    return t("Ders bitti.");
  });

  const aciklama = $derived.by(() => {
    if (kota && ekAlindi) return t("Kaldığın yerden devam edebilirsin.");
    if (kota) {
      if (aboneMi()) return `${t("Bu ayki canlı ders süren bitti.")}${durum.yenilenme ? ` ${t("{tarih} günü yenilenir.", { tarih: tarihYaz(durum.yenilenme) })}` : ""}`;
      if (durum.donem === "ay") return t("Bu ayki ücretsiz süren bitti. Yeni ayda yenilenir.");
      if (durum.donem === "gun") return t("Bugünkü ücretsiz süren bitti. Yarın yenilenir.");
      if (teklif) return "";
      return davetEt
        ? t("Bu cihazdaki ücretsiz canlı ders süresi tek seferlikti. Bir arkadaşını davet edersen ikinize de {n}'ar dakika eklenir.", { n: davetDk() })
        : t("Bu cihazdaki ücretsiz canlı ders süresi tek seferlikti.");
    }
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

  // 2.0: hoca hafızası; yarım kalan derse dönüşte hoca kaldığı yerden başlar.
  const donusYazi = $derived(s.kod === "izin" || hocaYok ? t("Tekrar dene") : s.kod === "baglanti" ? t("Tekrar bağlan") : duraklatildi ? t("Kaldığın yerden devam et") : t("Derse dön"));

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
  <header class="ust-cubuk">
    <button class="ikon-dugme kapat" onclick={() => anaSayfa()} aria-label={t("Ana sayfaya dön")}><Simge ad="kapat" /></button>
    <span class="sag">
      <span class="etiket">{t("Ders bitti · {saat}", { saat: saatYazi })}</span>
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
        baslik={serbest
          ? t("Hocanla çalışmaya devam et.")
          : p.sure_dk
            ? tn(kalanDk(p), "Bu projeyi bitirmene yaklaşık {n} dakika kaldı.")
            : tn(Math.max(1, p.adimlar.length - ilerlemeOku(p.id).tamam.length), "Bu projede {n} adım kaldı.")}
        aciklama={t("Abonelikle her ay canlı ders süren olur.")}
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
    </div>
  {:else if ekTeklif && p}
    <div class="teklif-yer">
      <Teklif tur="ek" baslik={t("Ek dakikayla devam et.")} vazgec={() => anaSayfa()} tamam={() => (ekAlindi = true)} />
    </div>
  {:else}
    <div class="alt-alan">
      {#if s.projeBitti && p}
        <button class="dugme" onclick={() => paylasimAc(p, s.kare)}>{t("İşini paylaş")}<Simge ad="paylas" boyut={24} /></button>
        <button class="dugme ince" onclick={() => anaSayfa()}>{t("Yeni proje seç")}</button>
      {:else if !engelVar && p}
        <button class="dugme" onclick={() => dersBaslat(p)}>{donusYazi}<Simge ad="ileri" boyut={24} /></button>
        <button class="dugme ince" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {:else if davetEt}
        <button class="dugme" onclick={() => panelAc("davet")}>{t("Arkadaşını davet et")}<Simge ad="paylas" boyut={24} /></button>
        <button class="dugme ince" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {:else}
        <button class="dugme orta" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {/if}
      {#if s.sureDk > 0}
        <button class="dugme ince bildir" onclick={() => panelAc("bildir")}>{t("Hocanın bir yanıtını bildir")}</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .son {
    min-height: 100dvh;
  }

  .kapat {
    margin-left: -11px;
  }

  .sag {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    min-width: 0;
  }

  .sag .etiket {
    min-width: 0;
    text-align: right;
    overflow-wrap: anywhere;
  }

  .paylas {
    margin-right: -11px;
  }

  /* Öğrencinin işi dersin ana kaydıdır.
     Fotoğraf, not ve eylemlerden kalan yüksekliği kullanır. */

  .bas {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    padding: 5px var(--kenar) 20px;
  }

  .foto {
    position: relative;
    flex: 1 0 clamp(150px, 22dvh, 220px);
    min-height: 150px;
    max-height: 49dvh;
    margin-bottom: 21px;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .foto :global(img),
  .foto :global(.desen) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .bas > div:last-child {
    min-width: 0;
  }

  .bas .h1 {
    font-size: clamp(38px, 11.7vw, 51px);
    font-weight: 790;
    font-stretch: 73%;
    line-height: 1.015;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }

  .stat {
    display: block;
    margin-top: 16px;
    padding-top: 11px;
    border-top: 1px solid var(--murekkep);
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.55;
    letter-spacing: 0.005em;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .stat + .stat {
    margin-top: 4px;
    padding-top: 0;
    border-top: 0;
    color: var(--ikincil);
    font-size: 12.5px;
    font-weight: 500;
  }

  .aciklama {
    margin: 0 var(--kenar) 20px;
    color: var(--murekkep);
    font-size: 17px;
    line-height: 1.48;
  }

  .not {
    position: relative;
    flex: none;
    margin: 0 var(--kenar) 22px;
    padding: 13px 0 2px 17px;
    border-top: 1px solid var(--cizgi);
  }

  .not::before {
    content: "";
    position: absolute;
    top: 15px;
    bottom: 3px;
    left: 0;
    width: 3px;
    background: var(--vurgu);
  }

  .not h3 {
    margin-bottom: 6px;
    color: var(--ikincil);
    font-family: var(--mono);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: 0.025em;
    text-transform: uppercase;
  }

  .not p {
    font-size: 18px;
    font-weight: 490;
    line-height: 1.42;
    white-space: pre-line;
  }

  .hatirlat {
    flex: none;
    margin: 0 var(--kenar) 18px;
    padding: 16px 0 0;
    border-top: 1px solid var(--murekkep);
  }

  .hatirlat h3 {
    margin-bottom: 6px;
    font-size: 19px;
    font-weight: 700;
    font-stretch: 90%;
    line-height: 1.25;
  }

  .hatirlat p {
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .secim {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 13px;
  }

  .secim .dugme {
    min-height: 50px;
    padding: 10px 8px;
    justify-content: center;
    font-size: 16px;
    text-align: center;
  }

  .teklif-yer {
    flex: 1 0 auto;
    padding: 20px var(--kenar) calc(20px + var(--alt));
    border-top: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .ek-yer {
    margin-top: 18px;
    padding-top: 20px;
    border-top: 1px solid var(--murekkep);
  }

  /* Teklif ve hatırlatıcı, aynı sayfada daha küçük bir kayıt kullanır. */

  .son:has(.teklif-yer) .bas,
  .son:has(.hatirlat) .bas {
    display: grid;
    flex: none;
    grid-template-columns: clamp(82px, 26vw, 108px) minmax(0, 1fr);
    align-items: center;
    gap: 15px;
    padding-top: 6px;
    padding-bottom: 19px;
  }

  .son:has(.teklif-yer) .bas:not(:has(.foto)),
  .son:has(.hatirlat) .bas:not(:has(.foto)) {
    grid-template-columns: minmax(0, 1fr);
  }

  .son:has(.teklif-yer) .foto,
  .son:has(.hatirlat) .foto {
    width: 100%;
    min-height: 0;
    height: auto;
    max-height: none;
    aspect-ratio: 4 / 5;
    margin-bottom: 0;
  }

  .son:has(.teklif-yer) .h1,
  .son:has(.hatirlat) .h1 {
    font-size: clamp(30px, 9.1vw, 39px);
    line-height: 1.025;
    text-wrap: initial;
  }

  .son:has(.teklif-yer) .stat,
  .son:has(.hatirlat) .stat {
    margin-top: 9px;
    padding-top: 0;
    border-top: 0;
    font-size: 12px;
    line-height: 1.45;
  }

  .son:has(.teklif-yer) .stat + .stat,
  .son:has(.hatirlat) .stat + .stat {
    margin-top: 3px;
  }

  .son:has(.not):not(:has(.teklif-yer)):not(:has(.hatirlat)) .foto {
    max-height: 34dvh;
  }

  .alt-alan {
    padding-top: 13px;
  }

  .alt-alan .ince:not(.bildir) {
    color: var(--murekkep);
    font-weight: 560;
  }

  .bildir {
    min-height: 44px;
    font-size: 14px;
    font-weight: 460;
  }

  .davet {
    margin-top: 12px;
    padding-top: 14px;
    border-top: 1px solid var(--cizgi);
    border-radius: 0;
  }

  @media (max-width: 359px) {
    .sag {
      gap: 2px;
    }

    .sag .etiket {
      font-size: 11.5px;
    }

    .son:has(.teklif-yer) .bas,
    .son:has(.hatirlat) .bas {
      grid-template-columns: 78px minmax(0, 1fr);
      gap: 12px;
    }

    .son:has(.teklif-yer) .h1,
    .son:has(.hatirlat) .h1 {
      font-size: 29px;
    }

    .son:has(.teklif-yer) .stat,
    .son:has(.hatirlat) .stat {
      font-size: 11.5px;
    }
  }

  @media (max-height: 680px) {
    .foto {
      flex-basis: 130px;
      min-height: 130px;
      margin-bottom: 16px;
    }

    .bas {
      padding-bottom: 16px;
    }

    .bas .h1 {
      font-size: clamp(34px, 10.5vw, 43px);
    }

    .stat {
      margin-top: 12px;
      padding-top: 9px;
    }

    .stat + .stat {
      margin-top: 3px;
      padding-top: 0;
    }

    .not {
      margin-bottom: 16px;
    }
  }
</style>
