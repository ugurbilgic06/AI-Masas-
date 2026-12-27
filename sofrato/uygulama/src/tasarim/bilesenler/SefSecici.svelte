<script lang="ts">
  import {
    CANLI_ESIK_SN, aboneMi, durum, git, kayit, panelAc, planAdi, servisMesaji, sureAlinabilir
  } from "../../cekirdek/uygulama.svelte";
  import { saat, tarihYaz } from "../../cekirdek/yardimci";
  import { sefBul } from "../../icerik/sefler";
  import { t } from "../../dil/dil";
  import { sefSuresi } from "../sefSuresi";
  import SefYuzu from "./SefYuzu.svelte";
  import Simge from "./Simge.svelte";

  let { tarif = false }: { tarif?: boolean } = $props();
  const sef = $derived(sefBul(kayit.ayar.sef));
  const kalan = $derived(servisMesaji() ? null : durum.kalan_sn);
  const ek = $derived(durum.paket_sn ?? 0);
  const taban = $derived(durum.taban_kalan_sn);
  // Ders sonunda önce toplam bakiye tazelenir. Eski alt kalemleri bu toplama eklemeyelim.
  const dokum = $derived(ek > 0 && taban != null && taban + ek === kalan);
  const yenilenme = $derived(aboneMi() ? durum.yenilenme : null);
  const tamDeneme = $derived(!aboneMi() && !ek && kalan != null && kalan > 0 && kalan === durum.hak_sn);
  // SFR-04: süre kartı varsa şefin yanında unvanı yer alır. Küsuratlı dakikayı yuvarlamayız.
  const bakiyeVar = $derived(kalan != null &&
    (ek > 0 || !!yenilenme || (!tamDeneme && sureAlinabilir()) || kalan < 60 || kalan % 60 !== 0));
  const bilgi = $derived(tarif && kalan != null && !bakiyeVar ? sefSuresi() : sef.unvan());
</script>

<button class={["sef-secici", { "tarif-secimi": tarif }]} aria-haspopup="dialog"
  aria-label={tarif ? [t("Şefini seç"), sef.ad, bilgi].filter(Boolean).join(", ") : t("Değiştir")}
  aria-describedby={tarif ? undefined : "hazirlik-sefi"}
  onclick={() => panelAc("sefSec")}>
  <SefYuzu {sef} boyut={tarif ? 54 : 52} kemer />
  <span class="kimlik" id={tarif ? undefined : "hazirlik-sefi"}>
    <b>{sef.ad}</b>
    {#if bilgi}<small>{bilgi}</small>{/if}
  </span>
  <strong>{t("Değiştir")}</strong>
  <Simge ad="sag" boyut={17} kalinlik={2.2} />
</button>

{#if bakiyeVar && kalan != null}
  <div class="bakiye">
    <div class="kalan">
      <b>{kalan === 0 ? t("Canlı şef süren bitti") : t("Canlı şef")}</b>
      <strong dir="ltr" aria-label={t("Kalan süre {0}", saat(kalan))}>{saat(kalan)}</strong>
    </div>
    {#if dokum && taban != null}
      <p class="kalem">{aboneMi() ? planAdi(durum.plan) : t("Ücretsiz deneme")}<b dir="ltr">{saat(taban)}</b></p>
      <p class="kalem">{t("Ek dakika")}<b dir="ltr">{saat(ek)}</b></p>
    {/if}
    {#if kalan < 60}
      <p class={{ yetersiz: kalan < CANLI_ESIK_SN }}>{t("Başlamak için en az {0} saniye gerekir.", CANLI_ESIK_SN)}</p>
    {/if}
    <p>{t("Süren şef bağlanınca işlemeye başlar.")}</p>
    {#if yenilenme}<p>{t("{0} günü yenilenir.", tarihYaz(yenilenme))}</p>{/if}
    {#if sureAlinabilir()}
      <button class="bag" onclick={() => git("abonelik")}>
        {aboneMi() ? t("Ek dakika al") : t("Planlara bak")}<Simge ad="sag" boyut={16} />
      </button>
    {/if}
  </div>
{/if}

<style>
  .sef-secici {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 54px;
    line-height: 1.24;
    overflow-wrap: anywhere;
  }
  .sef-secici :global(.yuz) { block-size: 54px; border-radius: 55% 55% 15px 15px; }
  .tarif-secimi :global(.yuz) { block-size: 61px; }
  .kimlik { flex: 1; min-width: 0; }
  .kimlik b {
    display: block;
    font: 680 21px/1.1 var(--baslik);
    letter-spacing: -.8px;
  }
  .tarif-secimi .kimlik b { font-size: 23px; }
  strong, .sef-secici :global(svg) { color: var(--vurgu-yazi); }
  strong { max-width: 40%; font-size: 15px; }
  small, .bakiye p {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 510;
    line-height: 1.42;
  }
  .bakiye {
    margin: 12px 0 0;
    padding: 14px;
    background: var(--kagit);
    border-radius: 14px;
    font-variant-numeric: tabular-nums;
  }
  .kalan, .kalem { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .kalan strong { font: 690 25px/1.1 var(--baslik); }
  .bakiye p { margin-top: 6px; font-size: 15px; }
  .bakiye .yetersiz { color: var(--marka-yazi); font-weight: 750; }
  .kalem b { color: var(--murekkep); }
  .bakiye .bag { margin: 4px 0 -7px; text-decoration: none; }
</style>
