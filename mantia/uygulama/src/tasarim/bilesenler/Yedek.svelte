<script lang="ts">
  // Defterin yedeği: kayıtlar ve uyum kişileri tek dosya olarak telefonun paylaşım menüsüne verilir (Dosyalar, Drive, e-posta),
  // dosyadan geri alınınca telefondakilere eklenir. Sunucuya hiçbir şey gitmez. Ne yazıldığı ve ne okunduğu: cekirdek/yedek.ts
  import { t } from "../../dil/dil";
  import { PLATFORM } from "../../cekirdek/ortam";
  import { gorselPaylas } from "../../cekirdek/platform";
  import { defter, EN_COK_KAYIT, kisiler, yedektenEkle } from "../../cekirdek/uygulama.svelte";
  import { EN_BUYUK_YEDEK, YEDEK_DOSYASI, yedekCoz, yedekYaz } from "../../cekirdek/yedek";
  import Acilir from "./Acilir.svelte";

  let mesgul = $state(false);
  let ileti = $state<{ metin: string; hata?: boolean } | null>(null);
  let secici = $state<HTMLInputElement>();

  async function yaz() {
    mesgul = true;
    ileti = null;
    const dosya = new Blob([yedekYaz({ defter: defter(), kisiler: kisiler() })], { type: "application/json" });
    const r = await gorselPaylas(dosya, YEDEK_DOSYASI, "");
    mesgul = false;
    if (r === "olmadi") ileti = { metin: t("Couldn't share. Please try again."), hata: true };
    else if (r !== "vazgecildi") ileti = { metin: t("Saved") };
  }

  async function oku(e: Event) {
    const alan = e.currentTarget as HTMLInputElement;
    const dosya = alan.files?.[0];
    alan.value = ""; // aynı dosya yeniden seçilebilsin
    if (!dosya) return;
    mesgul = true;
    ileti = null;
    ileti = await al(dosya);
    mesgul = false;
  }

  async function al(dosya: File): Promise<{ metin: string; hata?: boolean }> {
    if (dosya.size > EN_BUYUK_YEDEK) return { metin: t("This file is too large to be a Mantia backup."), hata: true };
    const yedek = yedekCoz(await dosya.text().catch(() => ""));
    if (!yedek) return { metin: t("This isn't a Mantia backup, or the file is damaged. Nothing was changed."), hata: true };
    const r = yedektenEkle(yedek);
    if (!r) return { metin: t("There isn't enough space on this phone. Nothing was changed."), hata: true };
    const sonuc = r.yeniKayit || r.yeniKisi ? t("Restored. New entries: {0}. New people: {1}.", r.yeniKayit, r.yeniKisi) : r.sigmayan ? "" : t("Everything in this backup is already here.");
    return { metin: [sonuc, r.sigmayan ? t("Your journal is full ({0} entries), so some didn't fit.", EN_COK_KAYIT) : ""].filter(Boolean).join(" ") };
  }
</script>

<section class="yedek yuzey">
  <Acilir baslik={t("Journal backup")}>
    <p>{t("One file with your journal and your people. It includes their birth details, so keep it private. Photos stay on this phone.")}</p>
    <div class="dugmeler">
      <button class="dugme ince" disabled={mesgul || !(defter().length || kisiler().length)} onclick={yaz}>{t("Back up")}</button>
      <button class="dugme ince" disabled={mesgul} onclick={() => secici?.click()}>{t("Restore")}</button>
    </div>
    <!-- Android'in dosya seçicisi .json uzantısını tanımayıp dosyayı soluk gösterebilir: orada süzülmez, içi zaten denetlenir. -->
    <input bind:this={secici} type="file" accept={PLATFORM === "android" ? undefined : ".json,application/json"} hidden onchange={oku} />
    <p class={["ileti", { hata: ileti?.hata }]} role="status">{ileti?.metin ?? ""}</p>
  </Acilir>
</section>

<style>
.yedek {
  margin-top: 2rem;
  padding: 0.125rem 1.125rem;
}

p {
  color: var(--ikincil);
  line-height: 1.45;
  text-wrap: pretty;
}

.dugmeler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.875rem;
}

.dugmeler .dugme {
  flex: 1 1 8rem;
}

.ileti:not(:empty) {
  margin-top: 0.875rem;
  color: var(--murekkep);
  font-weight: 600;
}

.ileti.hata {
  color: var(--tehlike);
}
</style>
