<script lang="ts">
  // "Okumana geri bak": okumayı 1 hafta ya da 1 ay sonra anımsatır. Bildirim izni yalnız süre seçilince istenir; izin
  // yoksa kayıt o gün yine Defter'in üstünde bekler ve bu burada yazar.
  import { onMount } from "svelte";
  import { t } from "../../dil/dil";
  import { tarihYaz } from "../../cekirdek/yardimci";
  import { bildirimDurumu } from "../../cekirdek/platform";
  import { gunuGeldi, type GeriBakSuresi } from "../../cekirdek/geriBak";
  import { defter, geriBakKaldir, geriBakKur } from "../../cekirdek/uygulama.svelte";
  import Simge from "./Simge.svelte";

  let { id }: { id: string } = $props();

  const kurulu = $derived(defter().find((k) => k.id === id)?.geriBak ?? null);
  const bekliyor = $derived(!!kurulu && kurulu.t > Date.now());
  let degisiyor = $state(false);
  let izin = $state<"acik" | "kapali" | "yok" | null>(null);

  const izneBak = async () => (izin = await bildirimDurumu());
  onMount(() => {
    void izneBak();
    // Telefonun ayarlarından dönünce yazı güncellensin.
    const don = () => void (document.hidden || izneBak());
    document.addEventListener("visibilitychange", don);
    return () => document.removeEventListener("visibilitychange", don);
  });

  async function sec(sure: GeriBakSuresi) {
    izin = null;
    degisiyor = false;
    await geriBakKur(id, sure);
    await izneBak();
  }

  function kaldir() {
    degisiyor = false;
    geriBakKaldir(id);
  }
</script>

<div class="geri-bak">
  {#if bekliyor && kurulu && !degisiyor}
    <div class="durum" role="status">
      <Simge ad="zil" boyut={19} />
      <p>
        <b>{izin === "kapali" || izin === "yok" ? t("On {0} this reading will be at the top of your journal.", tarihYaz(kurulu.t)) : t("We'll remind you on {0}.", tarihYaz(kurulu.t))}</b>
        {#if izin === "kapali"}<small>{t("Notifications are off for Mantia. You can turn them on in your phone's settings.")}</small>{/if}
      </p>
    </div>
    <div class="secim">
      <button class="bag" onclick={() => (degisiyor = true)}>{t("Change")}</button>
      <button class="bag" onclick={kaldir}>{t("Remove reminder")}</button>
    </div>
  {:else}
    <p class="soru" id="gb-{id}">{t("Look back at this reading later?")}</p>
    <div class="secim" role="group" aria-labelledby="gb-{id}">
      <button class="cip" onclick={() => sec("hafta")}>{t("In 1 week")}</button>
      <button class="cip" onclick={() => sec("ay")}>{t("In 1 month")}</button>
      {#if degisiyor}<button class="bag" onclick={() => (degisiyor = false)}>{t("Cancel")}</button>{/if}
    </div>
  {/if}
</div>

<style>
.geri-bak {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--cizgi);
}

.durum {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  color: var(--vurgu-yazi);
}

.durum p {
  min-width: 0;
  color: var(--murekkep);
}

.durum b {
  font-weight: 620;
}

.durum small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
  line-height: 1.45;
}

.soru {
  color: var(--ikincil);
  line-height: 1.45;
}

.secim {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
}

.soru + .secim {
  gap: 0.5rem 0.625rem;
  margin-top: 0.625rem;
}
</style>
