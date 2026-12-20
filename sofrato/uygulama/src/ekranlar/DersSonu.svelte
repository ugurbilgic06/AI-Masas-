<script lang="ts">
  // Pişirme özeti, şefin son notu ve sıradaki adım.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { aboneMi, davetDk, davetHakkiVar, ders, dersBaslat, durum, git, hatirlatmaAc, hatirlatmaIstemedi, hatirlatmaSor, ilerlemeOku, kalanDk, panelAc, paylasimAc, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { gunAdi, hatirlatmaZamani, saatDakika, tarihYaz } from "../cekirdek/yardimci";
  import { SERBEST } from "../icerik/tipler";
  import type { Sonuc } from "../ders/motor.svelte";

  const s = ders.sonuc as Sonuc;
  const p = ders.tarif;
  const saatYazi = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
  const serbest = p?.id === SERBEST;
  const il = $derived(p ? ilerlemeOku(p.id) : null);
  const n = p?.adimlar.length ?? 0;

  // Sürenin bitmesi ya da şefin kapalı olması pişirmeye dönmeyi engeller.
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok"];
  const engel = ENGEL.includes(s.kod);
  const kota = s.kod === "kota";
  const teklif = $derived(kota && !aboneMi() && satisMumkun());
  const davetEt = $derived(kota && !aboneMi() && davetHakkiVar());

  const baslik = $derived.by(() => {
    if (kota) return aboneMi() ? "Bu ayki süren doldu." : "Deneme süren bitti.";
    if (s.kod === "izin") return "Kamera izni gerekli.";
    if (s.kod === "baglanti") return "Bağlantı koptu.";
    if (s.kod === "arka_plan") return "Pişirme duraklatıldı.";
    if (engel) return "Pişirme durdu.";
    if (s.tarifBitti) return "Afiyet olsun!";
    if (s.ilerlenen > 0) return `${s.ilerlenen} adım ilerledin.`;
    if (s.sureDk > 0) return `Şefle ${s.sureDk} dakika pişirdin.`;
    return "Pişirme bitti.";
  });

  const aciklama = $derived.by(() => {
    if (kota) {
      if (aboneMi()) return `Bu ayki canlı şef süren bitti.${durum.yenilenme ? ` ${tarihYaz(durum.yenilenme)} günü yenilenir.` : ""}`;
      if (durum.donem === "ay") return "Bu ayki ücretsiz canlı şef süren bitti. Yeni ayda yenilenir.";
      if (durum.donem === "gun") return "Bugünkü ücretsiz canlı şef süren bitti. Yarın yenilenir.";
      if (teklif) return "";
      return davetEt
        ? `Bu cihazdaki ücretsiz canlı şef süresi tek seferlikti. Bir arkadaşını davet edersen ikinize de ${davetDk()}'ar dakika eklenir.`
        : "Bu cihazdaki ücretsiz canlı şef süresi tek seferlikti.";
    }
    if (s.neden && s.kod !== "kullanici") return s.neden;
    return "";
  });

  const istatistik = $derived.by(() => {
    const parca: string[] = [];
    if (s.sureDk) parca.push(`${s.sureDk} dk`);
    if (!serbest && il) parca.push(`${il.tamam.length}/${n} adım`);
    return parca.join(" · ");
  });
  const sirada = $derived(!serbest && p && il && !s.tarifBitti ? p.adimlar[il.adim]?.baslik : null);

  const paylasilir = !!(p && s.kare && !engel && !s.tarifBitti);

  const donusYazi = $derived(s.kod === "izin" ? "Tekrar dene" : s.kod === "baglanti" ? "Tekrar bağlan" : "Pişirmeye dön");
  const kutlama = $derived(s.tarifBitti && baslik === "Afiyet olsun!");

  // Yarım kalan tarif için hatırlatma yalnızca bir kez sorulur.
  const hatirlatSor = !engel && !s.tarifBitti && s.sureDk > 0 && hatirlatmaSor(p);
  const simdi = new Date();
  const onizleme = hatirlatmaZamani(simdi);
  const zamanYazi = (z: Date) => `${gunAdi(z, simdi)} ${saatDakika(z)} civarında`;
  let hatirlatCevap = $state<string | null>(null);
  let hatirlatBekle = $state(false);

  async function hatirlat() {
    if (hatirlatBekle) return;
    hatirlatBekle = true;
    const r = await hatirlatmaAc(p);
    hatirlatBekle = false;
    hatirlatCevap = !r.izin
      ? "Bildirim izni kapalı. İstersen telefonun ayarlarından Sofrato'nun bildirimlerini açabilirsin."
      : r.zaman
        ? `Tamam. ${zamanYazi(r.zaman)} hatırlatacağım.`
        : "Tamam, hatırlatma açık.";
  }

  function gerekYok() {
    hatirlatmaIstemedi();
    hatirlatCevap = "";
  }
</script>

<div class={["ekran son", { kutlama }]}>
  <header class="ust-cubuk">
    <button class="ikon-dugme kapat" onclick={() => git("mutfak")} aria-label="Mutfağa dön">
      <Simge ad="kapat" />
    </button>
    <span class="sag">
      <span class="etiket">Pişirme bitti · {saatYazi}</span>
      {#if paylasilir && p}
        <button class="ikon-dugme paylas" onclick={() => paylasimAc(p, s.kare)} aria-label="İlerlemeni paylaş">
          <Simge ad="paylas" />
        </button>
      {/if}
    </span>
  </header>

  <div class="icerik">
    <section class="bas">
      {#if p}
        <div class="foto">
          <TarifGorsel tarif={p} kare={s.kare} />
          {#if kutlama}
            <span class="tamamlandi" aria-hidden="true">
              <Simge ad="tamam" boyut={24} kalinlik={2.5} />
            </span>
          {/if}
        </div>
      {/if}

      <div class="ozet">
        {#if kutlama}
          <svg class="sus" viewBox="0 0 84 16" aria-hidden="true">
            <path d="M1 9H28M56 9H83" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
            <path d="M41 14C34 14 31 9 32 4C38 4 42 8 41 14ZM43 14C43 7 48 2 54 2C53 9 49 14 43 14Z" fill="currentColor" />
          </svg>
        {/if}
        <h1 class="h1">{baslik}</h1>
        {#if istatistik}
          <div class="istatistik">
            {#each istatistik.split(" · ") as parca}
              <span class="stat">
                {#if parca.endsWith("dk")}
                  <Simge ad="saat" boyut={16} />
                {:else}
                  <Simge ad="tamam" boyut={16} kalinlik={2.3} />
                {/if}
                {parca}
              </span>
            {/each}
          </div>
        {/if}
      </div>
    </section>

    {#if aciklama}
      <p class="aciklama">{aciklama}</p>
    {/if}

    {#if sirada}
      <div class="sirada">
        <span class="sirada-ikon" aria-hidden="true">
          <Simge ad="ileri" boyut={20} />
        </span>
        <span><b>Sırada:</b> {sirada}</span>
      </div>
    {/if}

    {#if s.sonNot && !engel}
      <section class="not">
        <h3><Simge ad="sef" boyut={19} />Şefin son notu</h3>
        <p>{s.sonNot}</p>
      </section>
    {/if}

    {#if hatirlatSor && hatirlatCevap !== ""}
      <section class="hatirlat" aria-live="polite">
        {#if hatirlatCevap}
          <div class="cevap">
            <Simge ad="saat" boyut={20} />
            <p>{hatirlatCevap}</p>
          </div>
        {:else}
          <h3 class="h3">Kaldığın yeri hatırlatayım mı?</h3>
          <p>{zamanYazi(onizleme)} telefonuna kısa bir bildirim gelir. Hesap'tan istediğin an kapatırsın.</p>
          <div class="secim">
            <button class="dugme ikincil" onclick={hatirlat} disabled={hatirlatBekle}>
              <Simge ad="saat" boyut={18} />Hatırlat
            </button>
            <button class="dugme ince" onclick={gerekYok}>Gerek yok</button>
          </div>
        {/if}
      </section>
    {/if}

    {#if teklif && p}
      <div class="teklif-yer">
        <Teklif
          baslik={serbest
            ? "Şefinle pişirmeye devam et."
            : p.sure_dk
              ? `Bu tarifi bitirmene yaklaşık ${kalanDk(p)} dakika kaldı.`
              : `Bu tarifte ${Math.max(1, p.adimlar.length - ilerlemeOku(p.id).tamam.length)} adım kaldı.`}
          aciklama="Abonelikle her ay canlı şef süren olur."
          vazgec={() => git("mutfak")}
        />
        {#if davetEt}
          <button class="dugme ince davet" onclick={() => panelAc("davet")}>
            Ya da arkadaşını davet et: ikinize {davetDk()}'ar dk
          </button>
        {/if}
      </div>
    {/if}
  </div>

  {#if !(teklif && p)}
    <div class="alt-alan">
      {#if s.tarifBitti && p}
        <button class="dugme" onclick={() => paylasimAc(p, s.kare)}>
          Tabağını paylaş<Simge ad="paylas" boyut={24} />
        </button>
        <button class="dugme ince" onclick={() => git("mutfak")}>Yeni tarif seç</button>
      {:else if !engel && p}
        <button class="dugme" onclick={() => dersBaslat(p)}>
          {donusYazi}<Simge ad="ileri" boyut={24} />
        </button>
        <button class="dugme ince" onclick={() => git("mutfak")}>Mutfağa dön</button>
      {:else if davetEt}
        <button class="dugme" onclick={() => panelAc("davet")}>
          Arkadaşını davet et<Simge ad="paylas" boyut={24} />
        </button>
        <button class="dugme ince" onclick={() => git("mutfak")}>Mutfağa dön</button>
      {:else}
        <button class="dugme" onclick={() => git("mutfak")}>Mutfağa dön</button>
      {/if}
      {#if s.sureDk > 0}
        <button class="dugme ince bildir" onclick={() => panelAc("bildir")}>
          <Simge ad="bayrak" boyut={15} />Şefin bir yanıtını bildir
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .son {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 600px;
    height: 100dvh;
    min-height: 0;
    margin-inline: auto;
    box-sizing: border-box;
    overflow: hidden;
    background: var(--kagit);
  }

  .ust-cubuk {
    flex: none;
    gap: 8px;
  }

  .kapat {
    margin-left: -8px;
  }

  .sag {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .sag .etiket {
    font-variant-numeric: tabular-nums;
  }

  .paylas {
    margin-right: -6px;
    color: var(--vurgu-yazi);
  }

  .icerik {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 18px;
    min-height: 0;
    padding: 10px var(--kenar) 26px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding-block: 16px;
    overflow-wrap: anywhere;
  }

  .icerik > * {
    flex: none;
    min-width: 0;
  }

  .bas {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
  }

  .foto {
    position: relative;
    width: 100%;
    height: clamp(150px, 25dvh, 250px);
    overflow: hidden;
    isolation: isolate;
    border-radius: 22px;
    background: var(--keten);
  }

  .foto :global(img) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .ozet {
    display: grid;
    justify-items: start;
    gap: 13px;
    width: 100%;
  }

  .h1 {
    margin: 0;
  }

  .istatistik {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .stat {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: 99px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 660;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  .kutlama .bas {
    align-items: center;
    gap: 23px;
  }

  .kutlama .foto {
    height: clamp(190px, 29dvh, 330px);
    border-radius: 25px;
  }

  .tamamlandi {
    position: absolute;
    right: 15px;
    bottom: 15px;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 2px solid var(--beyaz);
    border-radius: 50%;
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .kutlama .ozet {
    justify-items: center;
    gap: 12px;
    text-align: center;
  }

  .sus {
    width: 84px;
    height: 16px;
    color: var(--vurgu-yazi);
  }

  .kutlama .h1 {
    color: var(--vurgu-yazi);
    font-size: clamp(39px, 10.5vw, 55px);
    font-style: italic;
    line-height: 1.08;
  }

  .kutlama .istatistik {
    justify-content: center;
  }

  .kutlama .stat {
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .aciklama {
    margin: 0;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.55;
  }

  .sirada,
  .not,
  .hatirlat {
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .sirada {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
    font-size: 15px;
    line-height: 1.45;
  }

  .sirada-ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .sirada b {
    font-weight: 720;
  }

  .not {
    position: relative;
    padding: 18px 18px 19px 24px;
    overflow: hidden;
    background: var(--porselen);
  }

  .not::before {
    content: "";
    position: absolute;
    top: 18px;
    bottom: 18px;
    left: 11px;
    width: 2px;
    border-radius: 2px;
    background: var(--vurgu);
  }

  .not h3 {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0 0 9px;
    color: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 14px;
    font-weight: 710;
    line-height: 1.35;
  }

  .not p {
    margin: 0;
    font-family: var(--baslik);
    font-size: clamp(19px, 5vw, 22px);
    font-style: italic;
    font-weight: 460;
    letter-spacing: -0.015em;
    line-height: 1.45;
    white-space: pre-line;
  }

  .hatirlat {
    padding: 18px;
  }

  .hatirlat h3 {
    margin: 0 0 7px;
  }

  .hatirlat p {
    margin: 0;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .cevap {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--vurgu-yazi);
  }

  .cevap :global(svg) {
    flex: none;
    margin-top: 2px;
  }

  .secim {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: center;
    gap: 8px;
    margin-top: 16px;
  }

  .secim .dugme {
    min-width: 0;
    min-height: 46px;
    height: auto;
    padding: 10px 6px;
    gap: 6px;
    font-size: 15px;
  }

  .teklif-yer {
    padding: 22px 0 var(--alt);
    border-top: 1px solid var(--cizgi);
  }

  .davet {
    height: auto;
    min-height: 44px;
    margin-top: 12px;
    padding: 10px 4px;
    line-height: 1.4;
    white-space: normal;
    text-wrap: balance;
  }

  .alt-alan {
    position: relative;
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 3px;
    width: 100%;
    padding: 14px var(--kenar) calc(8px + var(--alt));
    box-sizing: border-box;
    background: var(--kagit);
  }

  .bildir {
    gap: 7px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 580;
  }

  @media (max-height: 700px) {
    .icerik {
      gap: 15px;
      padding-top: 4px;
    }

    .bas {
      gap: 16px;
    }

    .alt-alan {
      gap: 0;
      padding-top: 10px;
    }
  }

  @media (max-width: 350px) {
    .hatirlat {
      padding: 15px;
    }

    .secim .dugme {
      font-size: 14px;
    }
  }
</style>
