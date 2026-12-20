<script lang="ts">
  // Ders sonu: ne kadar ilerledin, şefin son notu, sıradaki adım. Süre bittiyse tarife özel teklif.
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

  // Sürenin bitmesi ya da şefin kapalı olması derse dönmeyi engeller.
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok"];
  const engel = ENGEL.includes(s.kod);
  const kota = s.kod === "kota";
  const teklif = $derived(kota && !aboneMi() && satisMumkun());
  // Ücretsiz süre bitince arkadaş daveti de bir yol (davet edenin ödül hakkı sürüyorsa).
  const davetEt = $derived(kota && !aboneMi() && davetHakkiVar());

  const baslik = $derived.by(() => {
    if (kota) return aboneMi() ? "Bu ayki süren doldu." : "Deneme süren bitti.";
    if (s.kod === "izin") return "Kamera izni gerekli.";
    if (s.kod === "baglanti") return "Bağlantı koptu.";
    if (s.kod === "arka_plan") return "Ders duraklatıldı.";
    if (engel) return "Ders durdu.";
    if (s.tarifBitti) return "Tarif bitti!";
    if (s.ilerlenen > 0) return `${s.ilerlenen} adım ilerledin.`;
    if (s.sureDk > 0) return `${s.sureDk} dakika çalıştın.`;
    return "Ders bitti.";
  });

  const aciklama = $derived.by(() => {
    if (kota) {
      if (aboneMi()) return `Bu ayki canlı ders süren bitti.${durum.yenilenme ? ` ${tarihYaz(durum.yenilenme)} günü yenilenir.` : ""}`;
      if (durum.donem === "ay") return "Bu ayki ücretsiz süren bitti. Yeni ayda yenilenir.";
      if (durum.donem === "gun") return "Bugünkü ücretsiz süren bitti. Yarın yenilenir.";
      if (teklif) return "";
      return davetEt
        ? `Bu cihazdaki ücretsiz canlı ders süresi tek seferlikti. Bir arkadaşını davet edersen ikinize de ${davetDk()}'ar dakika eklenir.`
        : "Bu cihazdaki ücretsiz canlı ders süresi tek seferlikti.";
    }
    if (s.neden && s.kod !== "kullanici") return s.neden;
    return "";
  });

  const istatistik = $derived.by(() => {
    const parca: string[] = [];
    if (s.sureDk) parca.push(`${s.sureDk} DK`);
    if (!serbest && il) parca.push(`${il.tamam.length}/${n} ADIM TAMAM`);
    return parca.join(" · ");
  });
  const sirada = $derived(!serbest && p && il && !s.tarifBitti ? p.adimlar[il.adim]?.baslik : null);

  // Dersin son karesi varsa ilerleme kartı paylaşılabilir; tarif bittiyse ana düğme paylaşım olur.
  const paylasilir = !!(p && s.kare && !engel && !s.tarifBitti);

  const donusYazi = $derived(s.kod === "izin" ? "Tekrar dene" : s.kod === "baglanti" ? "Tekrar bağlan" : "Derse dön");

  // Yarım kalan tarif: hatırlatma bir kez sorulur (yalnız mağaza uygulamasında, bildirim telefonda kurulur).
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

<div class="ekran son">
  <header class="ust-cubuk">
    <button class="ikon-dugme kapat" onclick={() => git("mutfak")} aria-label="Mutfağa dön"><Simge ad="kapat" /></button>
    <span class="sag">
      <span class="etiket">Ders bitti · {saatYazi}</span>
      {#if paylasilir && p}
        <button class="ikon-dugme paylas" onclick={() => paylasimAc(p, s.kare)} aria-label="İlerlemeni paylaş"><Simge ad="paylas" /></button>
      {/if}
    </span>
  </header>

  <section class="bas">
    {#if p}
      <div class="foto"><TarifGorsel tarif={p} kare={s.kare} /></div>
    {/if}
    <div>
      <h1 class="h1">{baslik}</h1>
      {#if istatistik}<span class="mono stat">{istatistik}</span>{/if}
      {#if sirada}<span class="mono stat">SIRADA: {sirada}</span>{/if}
    </div>
  </section>

  {#if aciklama}
    <p class="aciklama">{aciklama}</p>
  {/if}

  {#if s.sonNot && !engel}
    <section class="not">
      <h3>Şefin son notu</h3>
      <p>{s.sonNot}</p>
    </section>
  {/if}

  {#if hatirlatSor && hatirlatCevap !== ""}
    <section class="hatirlat" aria-live="polite">
      {#if hatirlatCevap}
        <p>{hatirlatCevap}</p>
      {:else}
        <h3>Kaldığın yeri hatırlatayım mı?</h3>
        <p>{zamanYazi(onizleme)} telefonuna kısa bir bildirim gelir. Hesap'tan istediğin an kapatırsın.</p>
        <div class="secim">
          <button class="dugme ikincil" onclick={hatirlat} disabled={hatirlatBekle}>Hatırlat</button>
          <button class="dugme ince" onclick={gerekYok}>Gerek yok</button>
        </div>
      {/if}
    </section>
  {/if}

  {#if teklif && p}
    <div class="teklif-yer">
      <Teklif
        baslik={serbest
          ? "Şefinle çalışmaya devam et."
          : p.sure_dk
            ? `Bu tarifi bitirmene yaklaşık ${kalanDk(p)} dakika kaldı.`
            : `Bu tarifte ${Math.max(1, p.adimlar.length - ilerlemeOku(p.id).tamam.length)} adım kaldı.`}
        aciklama="Abonelikle her ay canlı ders süren olur."
        vazgec={() => git("mutfak")}
      />
      {#if davetEt}
        <button class="dugme ince davet" onclick={() => panelAc("davet")}>Ya da arkadaşını davet et: ikinize {davetDk()}'ar dk</button>
      {/if}
    </div>
  {:else}
    <div class="alt-alan">
      {#if s.tarifBitti && p}
        <button class="dugme" onclick={() => paylasimAc(p, s.kare)}>İşini paylaş<Simge ad="paylas" boyut={24} /></button>
        <button class="dugme ince" onclick={() => git("mutfak")}>Yeni tarif seç</button>
      {:else if !engel && p}
        <button class="dugme" onclick={() => dersBaslat(p)}>{donusYazi}<Simge ad="ileri" boyut={24} /></button>
        <button class="dugme ince" onclick={() => git("mutfak")}>Mutfağa dön</button>
      {:else if davetEt}
        <button class="dugme" onclick={() => panelAc("davet")}>Arkadaşını davet et<Simge ad="paylas" boyut={24} /></button>
        <button class="dugme ince" onclick={() => git("mutfak")}>Mutfağa dön</button>
      {:else}
        <button class="dugme orta" onclick={() => git("mutfak")}>Mutfağa dön</button>
      {/if}
      {#if s.sureDk > 0}
        <button class="dugme ince bildir" onclick={() => panelAc("bildir")}>Şefin bir yanıtını bildir</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .kapat {
    margin-left: -12px;
  }
  .sag {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .paylas {
    margin-right: -12px;
  }
  .bas {
    display: grid;
    grid-template-columns: 112px 1fr;
    gap: 16px;
    align-items: end;
    padding: 6px var(--kenar) 0;
  }
  .foto {
    width: 112px;
    height: 140px;
    border-radius: 4px;
    overflow: hidden;
  }
  .bas .h1 {
    font-size: 38px;
  }
  .stat {
    display: block;
    margin-top: 10px;
    font-size: 11.5px;
    line-height: 1.6;
    color: var(--ikincil);
    text-transform: uppercase;
  }
  .stat + .stat {
    margin-top: 0;
  }
  .aciklama {
    margin: 18px var(--kenar) 0;
    font-size: 16.5px;
    line-height: 1.45;
  }
  .not {
    margin: 20px var(--kenar) 0;
    padding: 16px 0 18px;
    border-top: 1px solid var(--murekkep);
  }
  .not h3 {
    margin-bottom: 7px;
    font-size: 13px;
    font-weight: 650;
  }
  .not p {
    font-size: 16.5px;
    line-height: 1.45;
    white-space: pre-line;
  }
  .hatirlat {
    margin: 20px var(--kenar) 0;
    padding: 16px 0 4px;
    border-top: 1px solid var(--cizgi);
  }
  .hatirlat h3 {
    margin-bottom: 7px;
    font-size: 13px;
    font-weight: 650;
  }
  .hatirlat p {
    font-size: 16.5px;
    line-height: 1.45;
  }
  .secim {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 14px;
  }
  .secim .dugme {
    min-height: 48px;
    padding: 0 12px;
    justify-content: center;
    font-size: 16px;
  }
  .teklif-yer {
    margin-top: 20px;
    padding: 20px var(--kenar) calc(20px + var(--alt));
    background: var(--beyaz);
    border-top: 1px solid var(--cizgi);
    flex: 1;
  }
  .bildir {
    font-size: 13.5px;
  }
  .davet {
    margin-top: 8px;
  }
</style>
