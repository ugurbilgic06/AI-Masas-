<script lang="ts">
  // Okunan tarifin kaynağı: hangi platformdan ve hangi hesaptan geldiği. Tarif içerik sahibinin emeğidir;
  // kaynak her zaman görünür ve gönderiye dokunarak gidilir.
  import { t } from "../../dil/dil";
  import Simge from "./Simge.svelte";
  import { disAc } from "../../cekirdek/platform";
  import type { TarifKaynagi } from "../../icerik/tipler";

  let { kaynak }: { kaynak: TarifKaynagi } = $props();

  const PLATFORM: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube", instagram: "Instagram", web: "" };
  const site = $derived.by(() => {
    try {
      return kaynak.url ? new URL(kaynak.url).hostname.replace(/^www\./, "") : "";
    } catch {
      return "";
    }
  });
  const ad = $derived(PLATFORM[kaynak.tur] || site || t("Tarif sitesi"));
  const acilir = $derived(!!kaynak.url && /^https:\/\//.test(kaynak.url));
  const eylem = $derived(kaynak.tur === "youtube" ? t("Videoyu aç") : kaynak.tur === "web" ? t("Sayfayı aç") : t("Gönderiyi aç"));
</script>

{#if acilir}
  <button class="kaynak" onclick={() => kaynak.url && disAc(kaynak.url)}>
    <span class="isaret" aria-hidden="true"><Simge ad="baglanti" boyut={20} kalinlik={1.8} /></span>
    <span class="metin">
      <span class="ust mono">{t("Kaynak")} · {ad}</span>
      <span class="hesap">{kaynak.yazar || kaynak.ad || site}</span>
    </span>
    <span class="eylem">{eylem}<Simge ad="disari" boyut={16} kalinlik={2} /></span>
  </button>
{/if}

<style>
  .kaynak {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 64px;
    padding: 10px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }
  .isaret {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--keten);
    color: var(--vurgu-yazi);
  }
  .metin {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .ust {
    font-size: 12.5px;
    font-weight: 650;
    letter-spacing: 0.01em;
    color: var(--ikincil);
  }
  .hesap {
    overflow: hidden;
    font-size: 16px;
    font-weight: 640;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .eylem {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 650;
  }
</style>
