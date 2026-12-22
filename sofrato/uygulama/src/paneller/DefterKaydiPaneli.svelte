<script lang="ts">
  // Defter kaydı: fotoğraf, puan, not; yeniden pişir ya da sil. Yeni rozet varsa önce kutlanır.
  import { onDestroy } from "svelte";
  import { t } from "../dil/dil";
  import { tarihBicimi } from "../dil/bicim";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import DefterFoto from "../tasarim/bilesenler/DefterFoto.svelte";
  import { git, ui } from "../cekirdek/uygulama.svelte";
  import { defterUi, fotoKaldir, fotoKoy, kayitBul, kayitSil, kayitTarifi, kutlamaGoruldu, notYaz, puanVer, rozetBul } from "../cekirdek/defter.svelte";
  import { NOT_SINIRI } from "../icerik/defter";

  const id = defterUi.acik;
  const k = $derived(kayitBul(id));
  const kutla = defterUi.kutla.map(rozetBul).filter((r) => !!r);
  const tarihBicim = tarihBicimi({ weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  let not = $state(kayitBul(id)?.not ?? "");
  let surum = $state(0);
  let silOnay = $state(false);
  let dosya: HTMLInputElement | undefined = $state();
  let yukleniyor = $state(false);

  function kapat() {
    if (id && (kayitBul(id)?.not ?? "") !== not.trim()) notYaz(id, not);
    if (kutla.length) kutlamaGoruldu();
    defterUi.acik = null;
    ui.panel = null;
  }
  // Geri tuşuyla kapanınca da not kaydedilir, kutlama bir daha gösterilmez.
  onDestroy(() => {
    if (id && kayitBul(id) && (kayitBul(id)?.not ?? "") !== not.trim()) notYaz(id, not);
    if (defterUi.kutla.length) kutlamaGoruldu();
  });

  async function fotoSecildi(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    (e.currentTarget as HTMLInputElement).value = "";
    if (!f || !id) return;
    yukleniyor = true;
    if (await fotoKoy(id, f)) surum++;
    yukleniyor = false;
  }

  async function kaldir() {
    if (!id) return;
    await fotoKaldir(id);
    surum++;
  }

  function sil() {
    if (!id) return;
    if (!silOnay) {
      silOnay = true;
      window.setTimeout(() => (silOnay = false), 3500);
      return;
    }
    kayitSil(id);
    kapat();
  }

  function yenidenPisir() {
    const p = k ? kayitTarifi(k) : null;
    kapat();
    if (p) git("tarif", p);
  }
</script>

<Yaprak baslik={t("Defter")} {kapat}>
  {#if k}
    {#if kutla.length}
      <div class="kutlama" role="status">
        <span class="kutlama-simge" aria-hidden="true"><Simge ad="rozet" boyut={28} kalinlik={1.8} /></span>
        <div>
          <b>{kutla.length > 1 ? t("Yeni rozetler!") : t("Yeni rozet!")}</b>
          <span>{kutla.map((r) => r.ad).join(", ")}</span>
        </div>
      </div>
    {/if}

    <div class="foto">
      <DefterFoto kayit={k} {surum} />
    </div>
    <div class="foto-eylem">
      <input bind:this={dosya} class="gizli" type="file" accept="image/*" capture="environment" onchange={fotoSecildi} />
      <button class="dugme ikincil orta" onclick={() => dosya?.click()} disabled={yukleniyor}>
        <Simge ad="kamera" boyut={19} />{k.foto ? t("Fotoğrafı değiştir") : t("Tabağının fotoğrafını ekle")}
      </button>
      {#if k.foto}
        <button class="bag" onclick={kaldir}>{t("Kaldır")}</button>
      {/if}
    </div>

    <h3 class="h3 ad">{k.baslik}</h3>
    <p class="tarih etiket">{tarihBicim(k.zaman)}{#if k.dk} · {t("şefle {0} dk", k.dk)}{/if}</p>

    <div class="puan" role="radiogroup" aria-label={t("Nasıl oldu?")}>
      <span class="etiket">{t("Nasıl oldu?")}</span>
      <span class="yildizlar">
        {#each [1, 2, 3, 4, 5] as n (n)}
          <button role="radio" aria-checked={k.puan === n} aria-label={t("{0} yıldız", n)} class={{ dolu: (k.puan ?? 0) >= n }} onclick={() => puanVer(k.id, n)}>
            <Simge ad="yildiz" boyut={26} kalinlik={1.8} />
          </button>
        {/each}
      </span>
    </div>

    <label class="not">
      <span class="etiket">{t("Kendine not")}</span>
      <textarea bind:value={not} maxlength={NOT_SINIRI} rows="3" placeholder={t("Tuzu az geldi, bir dahakine fırını 5 dakika erken aç…")} onblur={() => notYaz(k.id, not)}></textarea>
    </label>

    <div class="eylemler">
      {#if kayitTarifi(k)}
        <button class="dugme" onclick={yenidenPisir}><Simge ad="sef" boyut={22} />{t("Yeniden pişir")}</button>
      {/if}
      <button class={["dugme", "ince", "sil", { onay: silOnay }]} onclick={sil}>{silOnay ? t("Silinecek. Emin misin? Tekrar dokun") : t("Defterden sil")}</button>
    </div>
  {:else}
    <p>{t("Bu kayıt artık yok.")}</p>
  {/if}
</Yaprak>

<style>
  .kutlama {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 16px;
    padding: 14px 16px;
    border-radius: 16px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .kutlama div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .kutlama b {
    font-size: 16px;
  }

  .kutlama span {
    color: var(--murekkep);
    font-size: 14px;
  }

  .kutlama-simge {
    display: grid;
    width: 48px;
    height: 48px;
    flex: none;
    place-items: center;
    border-radius: 50%;
    background: var(--vurgu);
    color: var(--ters);
  }

  .foto {
    position: relative;
    overflow: hidden;
    height: clamp(170px, calc(var(--ekran) * 0.32), 280px);
    border-radius: 18px;
    background: var(--keten);
  }

  .foto :global(.gorsel) {
    width: 100%;
    height: 100%;
  }

  .foto-eylem {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 12px;
  }

  .foto-eylem .dugme {
    min-height: 46px;
    padding: 10px 16px;
    font-size: 15px;
  }

  .gizli {
    display: none;
  }

  .ad {
    margin: 18px 0 0;
  }

  .tarih {
    margin: 4px 0 0;
  }

  .puan {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 18px;
  }

  .yildizlar {
    display: flex;
    gap: 4px;
  }

  .yildizlar button {
    display: grid;
    width: 46px;
    height: 46px;
    place-items: center;
    border-radius: 50%;
    color: var(--soluk);
  }

  .yildizlar button.dolu {
    color: var(--uyari);
  }

  .yildizlar button.dolu :global(path) {
    fill: currentColor;
  }

  .not {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 16px;
  }

  textarea {
    box-sizing: border-box;
    width: 100%;
    min-height: 88px;
    padding: 12px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 16px;
    line-height: 1.45;
    resize: vertical;
  }

  textarea:focus {
    border-color: var(--odak);
    outline: 1px solid var(--odak);
  }

  .eylemler {
    display: grid;
    gap: 6px;
    margin-top: 20px;
  }

  .sil {
    color: var(--tehlike);
  }
</style>
