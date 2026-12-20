<script lang="ts">
  // Hesap: kalan süre, abonelik, ders ayarları, yardım ve yasal, verileri silme.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { abonelikYonet, aboneMi, davet, davetDk, durum, geri, git, hatirlatmaAc, hatirlatmaKapat, hatirlatmaMumkun, kaydet, kayit, panelAc, planAdi, satisMumkun, verileriSil } from "../cekirdek/uygulama.svelte";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";

  const dk = $derived(durum.kalan_sn == null ? null : Math.max(0, Math.floor(durum.kalan_sn / 60)));
  const altMetin = $derived(
    aboneMi()
      ? `Bu ay kalan canlı ders süren.${durum.yenilenme ? ` ${tarihYaz(durum.yenilenme)} günü yenilenir.` : ""}`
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
    <span class="etiket">{aboneMi() ? `${planAdi(durum.plan)} aboneliği` : "Ücretsiz deneme"}</span>
    <b class="h2">{dk == null ? "—" : `${dk} dk`}</b>
    <small>{altMetin}</small>
  </div>
  {#if aboneMi()}
    <button class="satir" onclick={abonelikYonet}><span class="dolgu">Aboneliği yönet ya da iptal et</span><Simge ad="disari" boyut={18} /></button>
  {:else if satisMumkun()}
    <button class="satir" onclick={() => git("abonelik")}><span class="dolgu">Abonelik seçenekleri</span><Simge ad="sag" boyut={18} /></button>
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
    gap: 4px;
    padding: 6px 0 16px;
  }
  .sure small {
    font-size: 14px;
    color: var(--ikincil);
  }
  .dolgu {
    flex: 1;
  }
  .satir :global(svg) {
    color: var(--ikincil);
    flex: none;
  }
  .baslik {
    margin: 22px 0 4px;
    font-size: 13px;
    font-weight: 650;
    color: var(--ikincil);
  }
  .segment {
    display: flex;
    padding: 3px;
    border-radius: 10px;
    background: var(--kagit);
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }
  .segment button {
    min-width: 64px;
    height: 36px;
    border-radius: 8px;
    font-size: 15px;
    color: var(--ikincil);
    transition: background var(--hizli) var(--egri);
  }
  .segment button.sec {
    background: var(--murekkep);
    color: var(--beyaz);
    font-weight: 600;
  }
  .anahtar {
    flex: none;
    width: 50px;
    height: 30px;
    padding: 3px;
    border-radius: 15px;
    background: var(--cizgi);
    transition: background var(--hizli) var(--egri);
  }
  .anahtar i {
    display: block;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--beyaz);
    transition: transform 160ms var(--egri);
  }
  .anahtar.acik {
    background: var(--murekkep);
  }
  .anahtar.acik i {
    transform: translateX(20px);
  }
  .tehlike {
    color: var(--tehlike);
    font-weight: 600;
  }
  .surum {
    margin-top: 18px;
    text-align: center;
    font-size: 11px;
    color: var(--ikincil);
  }
</style>
