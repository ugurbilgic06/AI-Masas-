<script lang="ts">
  // Hesap: kalan süre, abonelik, ders ayarları, yardım ve yasal, verileri silme.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { abonelikYonet, aboneMi, davet, davetDk, durum, ekDkKalan, ekSatisMumkun, geri, git, hatirlatmaAc, hatirlatmaKapat, hatirlatmaMumkun, kaydet, kayit, panelAc, planAdi, satisMumkun, verileriSil } from "../cekirdek/uygulama.svelte";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";

  const dk = $derived(durum.kalan_sn == null ? null : Math.max(0, Math.floor(durum.kalan_sn / 60)));
  // Abone değilse ve ücretsiz süre bittiyse kalan sürenin hepsi satın alınan ek dakikadır.
  const yalnizEk = $derived(!aboneMi() && ekDkKalan() > 0 && (durum.taban_kalan_sn ?? 0) < 60);
  const altMetin = $derived(
    aboneMi()
      ? `Bu ay kalan canlı ders süren.${durum.yenilenme ? ` ${tarihYaz(durum.yenilenme)} günü yenilenir.` : ""}`
      : yalnizEk
        ? "Tek seferlik aldığın dakikalar, süresi dolmaz."
        : durum.donem === "ay"
          ? "Ücretsiz süren her ay yenilenir."
          : durum.donem === "gun"
            ? "Ücretsiz süren her gün yenilenir."
            : "Bu cihaza bir kerelik ücretsiz canlı ders süresi.",
  );

  let silOnay = $state(false);
  let silZ = 0;
  async function sil() {
    if (!silOnay) {
      silOnay = true;
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 4000);
      return;
    }
    silOnay = false;
    await verileriSil();
  }

  function kamera(yon: "user" | "environment") {
    kayit.ayar.kamera = yon;
    kaydet();
  }
  function kulaklik() {
    kayit.ayar.kulaklik = !kayit.ayar.kulaklik;
    kaydet();
  }

  // Hatırlatma yalnız mağaza uygulamasında; izin reddedilirse telefon bir daha sormaz, ayarlar gerekir.
  let izinKapali = $state(false);
  let hatirlatmaBekle = $state(false);
  async function hatirlatma() {
    if (hatirlatmaBekle) return;
    hatirlatmaBekle = true;
    if (kayit.hatirlatma) await hatirlatmaKapat();
    else izinKapali = !(await hatirlatmaAc(null)).izin;
    hatirlatmaBekle = false;
  }
</script>

<Yaprak baslik="Hesap" kapat={geri}>
  <div class="sure">
    <span class="etiket">{aboneMi() ? `${planAdi(durum.plan)} aboneliği` : yalnizEk ? "Ek dakika" : "Ücretsiz deneme"}</span>
    <b class="h2">{dk == null ? "—" : `${dk} dk`}</b>
    <small>{altMetin}</small>
    {#if ekDkKalan() > 0 && !yalnizEk}<small>İçinde <b class="mono">{ekDkKalan()} dk</b> ek dakika var, süresi dolmaz.</small>{/if}
  </div>
  {#if aboneMi()}
    <button class="satir" onclick={abonelikYonet}><span class="dolgu">Aboneliği yönet ya da iptal et</span><Simge ad="disari" boyut={18} /></button>
  {:else if satisMumkun()}
    <button class="satir" onclick={() => git("abonelik")}><span class="dolgu">Abonelik seçenekleri</span><Simge ad="sag" boyut={18} /></button>
  {/if}
  {#if ekSatisMumkun()}
    <button class="satir" onclick={() => git("abonelik")}><span class="dolgu">Ek dakika al<small>Tek seferlik 10 ya da 30 dakika, süresi dolmaz.</small></span><Simge ad="sag" boyut={18} /></button>
  {/if}
  {#if davet.acik}
    {#if davet.girebilir}
      <button class="satir" onclick={() => panelAc("davet")}><span class="dolgu">Davet kodum var<small>Arkadaşının kodunu gir, ikinize de {davetDk()}'ar dk.</small></span><Simge ad="sag" boyut={18} /></button>
    {/if}
    <button class="satir" onclick={() => panelAc("davet")}><span class="dolgu">Arkadaşını davet et<small>İkinize de {davetDk()}'ar dakika canlı ders.</small></span><Simge ad="sag" boyut={18} /></button>
  {/if}

  <h3 class="baslik">Ders</h3>
  <div class="satir">
    <span class="dolgu">Başlangıç kamerası</span>
    <span class="segment" role="radiogroup" aria-label="Başlangıç kamerası">
      <button role="radio" aria-checked={kayit.ayar.kamera === "user"} class={{ sec: kayit.ayar.kamera === "user" }} onclick={() => kamera("user")}>Ön</button>
      <button role="radio" aria-checked={kayit.ayar.kamera === "environment"} class={{ sec: kayit.ayar.kamera === "environment" }} onclick={() => kamera("environment")}>Arka</button>
    </span>
  </div>
  <button class="satir" role="switch" aria-checked={kayit.ayar.kulaklik} onclick={kulaklik}>
    <span class="dolgu">Kulaklıkla kullanıyorum<small>Hoca konuşurken sözünü kesebilirsin.</small></span>
    <span class={["anahtar", { acik: kayit.ayar.kulaklik }]}><i></i></span>
  </button>
  {#if hatirlatmaMumkun()}
    <button class="satir" role="switch" aria-checked={!!kayit.hatirlatma} onclick={hatirlatma}>
      <span class="dolgu"
        >Yarım kalan projeyi hatırlat<small
          >{izinKapali ? "Bildirim izni kapalı: telefonun ayarlarından açabilirsin." : "Dersten bir gün sonra kısa bir bildirim gelir."}</small
        ></span
      >
      <span class={["anahtar", { acik: !!kayit.hatirlatma }]}><i></i></span>
    </button>
  {/if}

  <h3 class="baslik">Yardım ve yasal</h3>
  <button class="satir" onclick={() => disAc(yasalAdres("gizlilik"))}><span class="dolgu">Gizlilik ve KVKK</span><Simge ad="disari" boyut={18} /></button>
  <button class="satir" onclick={() => disAc(yasalAdres("kosullar"))}><span class="dolgu">Kullanım koşulları</span><Simge ad="disari" boyut={18} /></button>
  <button class="satir" onclick={() => disAc(yasalAdres("destek"))}><span class="dolgu">Destek ve iletişim</span><Simge ad="disari" boyut={18} /></button>
  <button class="satir" onclick={() => panelAc("bildir")}><span class="dolgu">Uygunsuz yanıt ya da sorun bildir</span><Simge ad="sag" boyut={18} /></button>
  <button class="satir tehlike" onclick={sil}>
    <span class="dolgu">{silOnay ? "Emin misin? Tekrar dokun, her şey silinir" : "Verilerimi sil"}</span>
  </button>
  <p class="surum mono">ATÖLYEM {SURUM} · VARDAN</p>
</Yaprak>

<style>
  .sure {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    padding: 2px 0 20px;
  }

  .sure .etiket {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .sure .etiket::before {
    content: "";
    width: 23px;
    flex: none;
    border-top: 3px dashed var(--vurgu);
  }

  .sure .h2 {
    font-size: clamp(39px, 11.2vw, 49px);
    font-stretch: 75%;
    font-weight: 780;
    font-variant-numeric: tabular-nums;
    line-height: 1.05;
    letter-spacing: -0.025em;
  }

  .sure small {
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.4;
  }

  .sure small b {
    color: var(--murekkep);
    font-size: 13.5px;
    font-weight: 650;
    word-spacing: -0.22em;
  }

  .dolgu {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .satir {
    gap: 12px;
    min-height: 56px;
    padding: 13px 0;
    font-size: 16.5px;
  }

  .satir :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  .baslik {
    margin: 22px 0 0;
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
    color: var(--murekkep);
    font-size: 18px;
    font-weight: 710;
    font-stretch: 88%;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .baslik + .satir {
    border-top: 0;
  }

  .segment {
    display: flex;
    flex: none;
    padding: 2px;
    border-radius: 9px;
    background: var(--kagit);
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }

  .segment button {
    min-width: 55px;
    min-height: 44px;
    padding: 8px 10px;
    border-radius: 7px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 530;
    line-height: 1.2;
    transition: transform var(--hizli) var(--egri);
  }

  .segment button:active {
    transform: scale(0.96);
  }

  .segment button.sec {
    background: var(--murekkep);
    color: var(--beyaz);
    font-weight: 650;
  }

  .anahtar {
    display: block;
    flex: none;
    width: 48px;
    height: 29px;
    padding: 3px;
    border-radius: 15px;
    background: var(--cizgi-guclu);
  }

  .anahtar i {
    display: block;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    background: var(--beyaz);
    transition: transform 160ms var(--egri);
  }

  .anahtar.acik {
    background: var(--murekkep);
  }

  .anahtar.acik i {
    transform: translateX(19px);
  }

  .tehlike {
    color: var(--tehlike);
    font-weight: 630;
  }

  .surum {
    margin-top: 20px;
    padding-top: 14px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 11.5px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-align: center;
  }

  @media (max-width: 359px) {
    .satir {
      gap: 9px;
      font-size: 16px;
    }

    .segment button {
      min-width: 48px;
      padding: 8px;
    }
  }
</style>
