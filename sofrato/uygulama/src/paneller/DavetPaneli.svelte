<script lang="ts">
  import { t } from "../dil/dil";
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
        <p class="aciklama">{t("Arkadaşının kodunu yaz. {0} dakika şefle pişirince ikinize de {1}'ar dakika eklenir.", esikDk, dk)}</p>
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
    <p class="bekliyor">{t("Girdiğin davet kodu kayıtlı. {0} dakika şefle pişirince ikinize de {1}'ar dakika eklenecek.", esikDk, dk)}</p>
  {/if}

  <section class="ben">
    <span class="etiket">{t("Senin kodun")}</span>
    <div class="kod mono" aria-label={davet.kod ? t("Davet kodun: {0}", davet.kod.split("").join(" ")) : t("Davet kodun hazırlanıyor")}>
      {#each harfler as h, i (i)}<span>{h.trim() || (yukleniyor ? "·" : "")}</span>{/each}
    </div>
    <p class="aciklama">{t("Kodunu paylaş. Arkadaşın uygulamada kodunu girip {0} dakika şefle pişirince ikinize de {1}'ar dakika eklenir.", esikDk, dk)}</p>

    <div class="sayac" aria-label={t("{0} / {1} davet ödüllendi", kazanilan, max)}>
      {#each Array(max) as _, i (i)}<i class={{ dolu: i < kazanilan }}></i>{/each}
      <span class="mono">{t("{0}/{1} DAVET", kazanilan, max)}</span>
    </div>
    {#if davet.bekleyen}
      <p class="not">{t("{0} arkadaşın kodunu girdi; şefle pişirmeye başlayınca süren eklenecek.", davet.bekleyen)}</p>
    {/if}
    {#if !davetHakkiVar() && davet.kod}
      <p class="not">{t("{0} davetin de ödüllendi. Paylaşmaya devam edebilirsin; arkadaşın yine {1} dakika kazanır.", max, dk)}</p>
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
    padding-bottom: 18px;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--cizgi);
  }
  h3 {
    font-size: 17px;
    font-weight: 680;
  }
  .aciklama {
    margin: 6px 0 12px;
    font-size: 14.5px;
    line-height: 1.45;
    color: var(--ikincil);
  }
  .kutu {
    display: grid;
    grid-template-columns: 1fr 112px;
    gap: 10px;
  }
  .girdi {
    min-width: 0;
    height: 58px;
    padding: 0 14px;
    border: 1.5px solid var(--cizgi);
    border-radius: 14px;
    background: var(--kagit);
    font-size: 22px;
    font-weight: 600;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .girdi:focus {
    outline: none;
    border-color: var(--murekkep);
  }
  .mesaj {
    margin-top: 10px;
    font-size: 15px;
    line-height: 1.45;
  }
  .mesaj.hata {
    color: var(--tehlike);
  }
  .bekliyor {
    margin-bottom: 16px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--kagit);
    font-size: 14.5px;
    line-height: 1.45;
  }
  .kod {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    margin: 8px 0 4px;
    border: 1.5px solid var(--murekkep);
    border-radius: 12px;
    overflow: hidden;
  }
  .kod span {
    display: grid;
    place-items: center;
    height: 64px;
    font-size: 30px;
    font-weight: 650;
    border-inline-start: 1px solid var(--cizgi);
  }
  .kod span:first-child {
    border-inline-start: 0;
  }
  .sayac {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 2px 0 12px;
  }
  .sayac i {
    width: 14px;
    height: 14px;
    border-radius: 3px;
    box-shadow: inset 0 0 0 1.5px var(--soluk);
  }
  .sayac i.dolu {
    background: var(--murekkep);
    box-shadow: none;
  }
  .sayac span {
    margin-inline-start: 6px;
    font-size: 11.5px;
    color: var(--ikincil);
  }
  .not {
    margin: -4px 0 12px;
    font-size: 14px;
    line-height: 1.45;
    color: var(--ikincil);
  }
  .ben .dugme.ince {
    margin-top: 4px;
  }
</style>
