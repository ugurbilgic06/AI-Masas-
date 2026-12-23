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
          <button class="dugme" disabled={temiz.length !== 6 || mesgul} onclick={kullan}>{mesgul ? "…" : t("Kullan")}</button>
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
  .gir, .bekliyor { margin-bottom: 24px; }
  h3 { font-size: 23px; }
  .aciklama, .not {
    margin: 8px 0 15px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }
  .kutu {
    display: grid;
    grid-template-columns: minmax(0, 1fr) min(36%, 118px);
    gap: 10px;
  }
  .kutu .dugme { padding-inline: 8px; font-size: 17px; }
  .girdi {
    min-width: 0;
    padding: 0 10px;
    appearance: none;
    border: 1px solid var(--cizgi-guclu);
    border-radius: var(--foto-kose);
    background: var(--alan);
    font-size: clamp(19px, 5.45vw, 24px);
    font-weight: 800;
    text-align: center;
    letter-spacing: .1em;
    text-transform: uppercase;
  }
  .girdi:focus { outline-color: var(--marka); }
  .mesaj, .bekliyor {
    margin-top: 11px;
    padding: 14px 16px;
    border-radius: var(--foto-kose);
    background: var(--marka-zemin);
    color: var(--marka);
    font-size: 15px;
  }
  .mesaj.hata { background: var(--alan); color: var(--tehlike); }
  .ben > .etiket { color: var(--murekkep); font: 600 23px var(--baslik); }
  .kod {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
    margin: 11px 0 14px;
  }
  .kod span {
    display: grid;
    place-items: center;
    height: clamp(54px, 16vw, 68px);
    border-radius: 15px;
    background: var(--plan-secili);
    color: var(--uyari);
    font: 600 clamp(26px, 8.3vw, 36px) var(--baslik);
  }
  .sayac {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin-bottom: 16px;
    color: var(--ikincil);
    font-size: 13px;
  }
  .sayac i {
    width: 14px;
    height: 9px;
    border-radius: 80% 10%;
    border: 1.5px solid var(--marka);
  }
  .sayac i.dolu { background: var(--marka); }
  .sayac span { margin-left: 6px; }
  .ben .dugme.ince { margin-top: 4px; color: var(--murekkep); }
</style>
