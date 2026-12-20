<script lang="ts">
  import { t, tn } from "../cekirdek/dil";
  // Arkadaş daveti: kendi kodunu paylaş ya da (yeni başladıysan) arkadaşının kodunu gir.
  // Davetli belirli bir süre ders yapınca ikisine de süre eklenir; kurallar sunucudadır.
  import { onMount } from "svelte";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { bildir, davet, davetDk, davetHakkiVar, davetKullan, davetPaylas, davetYenile, geri } from "../cekirdek/uygulama.svelte";
  import { panoyaKopyala } from "../cekirdek/platform";
  import { davetKoduTemizle } from "../cekirdek/yardimci";

  let yukleniyor = $state(!davet.kod);
  let girilen = $state("");
  let mesgul = $state(false);
  let sonuc = $state<{ ok: boolean; mesaj: string } | null>(null);

  const dk = $derived(davetDk());
  const esikDk = $derived(Math.max(1, Math.round((davet.esik_sn ?? 120) / 60)));
  const max = $derived(davet.max ?? 5);
  const kazanilan = $derived(Math.min(davet.kazanilan ?? 0, max));
  const harfler = $derived((davet.kod ?? "").padEnd(6, " ").split(""));
  const temiz = $derived(davetKoduTemizle(girilen));

  onMount(async () => {
    await davetYenile();
    yukleniyor = false;
  });

  function yaz(e: Event) {
    const el = e.currentTarget as HTMLInputElement;
    girilen = davetKoduTemizle(el.value);
    el.value = girilen;
    if (sonuc && !sonuc.ok) sonuc = null; // yazmaya başlayınca eski hata kalkar
  }

  async function kullan() {
    if (temiz.length !== 6 || mesgul) return;
    mesgul = true;
    sonuc = await davetKullan(temiz);
    mesgul = false;
    if (sonuc.ok) girilen = "";
  }

  async function kopyala() {
    if (davet.kod && (await panoyaKopyala(davet.kod))) bildir(t("Kodun kopyalandı."));
  }
</script>

<Yaprak baslik={t("Arkadaşını davet et")} kapat={geri}>
  {#if davet.girebilir || sonuc?.ok}
    <section class="gir">
      <h3>{t("Davet kodun var mı?")}</h3>
      {#if sonuc?.ok}
        <p class="mesaj" role="status">{sonuc.mesaj}</p>
      {:else}
        <p class="aciklama">{t("Arkadaşının kodunu yaz. {esik} dakika ders yapınca ikinize de {dk}'ar dakika eklenir.", { esik: esikDk, dk })}</p>
        <div class="kutu">
          <input
            class="girdi mono"
            value={girilen}
            oninput={yaz}
            maxlength="16"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            placeholder={t("KOD")}
            aria-label={t("Davet kodu")}
            onkeydown={(e) => e.key === "Enter" && kullan()}
          />
          <button class="dugme orta" disabled={temiz.length !== 6 || mesgul} onclick={kullan}>{mesgul ? "…" : t("Kullan")}</button>
        </div>
        {#if sonuc}<p class="mesaj hata" role="alert">{sonuc.mesaj}</p>{/if}
      {/if}
    </section>
  {:else if davet.girdigi === "bekliyor"}
    <p class="bekliyor">{t("Girdiğin davet kodu kayıtlı. {esik} dakika ders yapınca ikinize de {dk}'ar dakika eklenecek.", { esik: esikDk, dk })}</p>
  {/if}

  <section class="ben">
    <span class="etiket">{t("Senin kodun")}</span>
    <div class="kod mono" aria-label={davet.kod ? t("Davet kodun: {kod}", { kod: davet.kod.split("").join(" ") }) : t("Davet kodun hazırlanıyor")}>
      {#each harfler as h, i (i)}<span>{h.trim() || (yukleniyor ? "·" : "")}</span>{/each}
    </div>
    <p class="aciklama">{t("Kodunu paylaş. Arkadaşın uygulamada kodunu girip {esik} dakika ders yapınca ikinize de {dk}'ar dakika eklenir.", { esik: esikDk, dk })}</p>

    <div class="sayac" aria-label={t("{kazanilan} / {max} davet ödüllendi", { kazanilan, max })}>
      {#each Array(max) as _, i (i)}<i class={{ dolu: i < kazanilan }}></i>{/each}
      <span class="mono">{t("{kazanilan}/{max} DAVET", { kazanilan, max })}</span>
    </div>
    {#if davet.bekleyen}
      <p class="not">{tn(davet.bekleyen, "{n} arkadaşın kodunu girdi; derse başlayınca süren eklenecek.")}</p>
    {/if}
    {#if !davetHakkiVar() && davet.kod}
      <p class="not">{t("{max} davetin de ödüllendi. Paylaşmaya devam edebilirsin; arkadaşın yine {dk} dakika kazanır.", { max, dk })}</p>
    {/if}

    {#if davet.kod}
      <button class="dugme" onclick={davetPaylas}>{t("Kodunu paylaş")}<Simge ad="paylas" boyut={24} /></button>
      <button class="dugme ince" onclick={kopyala}>{t("Kodu kopyala")}</button>
    {:else if !yukleniyor}
      <p class="not">{t("Kodun şu an alınamadı. İnternetini kontrol edip paneli yeniden aç.")}</p>
    {/if}
  </section>
</Yaprak>

<style>
  .gir {
    margin-bottom: 20px;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--murekkep);
  }

  h3 {
    font-size: 20px;
    font-weight: 720;
    font-stretch: 85%;
    line-height: 1.25;
    letter-spacing: -0.012em;
  }

  .aciklama {
    margin: 7px 0 14px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.46;
  }

  .kutu {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 104px;
    gap: 10px;
  }

  .kutu .dugme {
    padding: 10px;
  }

  .girdi {
    width: 100%;
    min-width: 0;
    height: 58px;
    padding: 0 14px;
    appearance: none;
    -webkit-appearance: none;
    border: 1px solid var(--cizgi-guclu);
    border-radius: 8px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 22px;
    font-weight: 620;
    line-height: 1;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }

  .girdi:focus {
    border-color: var(--murekkep);
    outline: 1px solid var(--murekkep);
    outline-offset: 0;
  }

  .mesaj {
    margin-top: 11px;
    padding-left: 12px;
    border-left: 3px solid var(--vurgu);
    color: var(--murekkep);
    font-size: 15.5px;
    line-height: 1.45;
  }

  .mesaj.hata {
    border-left-color: var(--tehlike);
    color: var(--tehlike);
  }

  .bekliyor {
    margin-bottom: 20px;
    padding: 13px 14px;
    border-left: 3px solid var(--vurgu);
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 15px;
    line-height: 1.45;
  }

  .ben > .etiket {
    display: block;
    color: var(--ikincil);
    font-weight: 600;
  }

  .kod {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    margin: 9px 0 11px;
    overflow: hidden;
    border-top: 1px solid var(--murekkep);
    border-bottom: 1px solid var(--murekkep);
  }

  .kod span {
    display: grid;
    place-items: center;
    min-width: 0;
    height: 65px;
    border-left: 1px solid var(--cizgi);
    color: var(--murekkep);
    font-size: clamp(27px, 8.3vw, 36px);
    font-weight: 650;
    line-height: 1;
    letter-spacing: -0.035em;
  }

  .kod span:first-child {
    border-left: 0;
  }

  .sayac {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    margin: 3px 0 16px;
  }

  .sayac i {
    width: 15px;
    height: 12px;
    border: 1px solid var(--cizgi-guclu);
    border-radius: 1px;
  }

  .sayac i.dolu {
    border-color: var(--murekkep);
    background: var(--murekkep);
  }

  .sayac span {
    margin-left: 7px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 550;
  }

  .not {
    margin: -2px 0 15px;
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.45;
  }

  .ben .dugme.ince {
    margin-top: 3px;
    color: var(--murekkep);
  }

  @media (max-width: 359px) {
    .kutu {
      grid-template-columns: minmax(0, 1fr) 88px;
      gap: 8px;
    }

    .girdi {
      padding: 0 10px;
      font-size: 20px;
      letter-spacing: 0.1em;
    }

    .kod span {
      height: 57px;
    }
  }
</style>
