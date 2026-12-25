<script lang="ts">
  // Yeni ay niyeti: yeni aydan sonraki üç günde bir satır yazılır, telefonda durur. Dolunayda geri gelir, "nasıl gidiyor"
  // notu niyetle birlikte deftere yazılır; bakılmadan geçen niyet sonraki ay yenisi yazılırken deftere geçer. Arada yalnız küçük bir satırdır; niyet yoksa hiç görünmez.
  import { t } from "../../dil/dil";
  import { bildir, kaydet, kayit, notEkle } from "../../cekirdek/uygulama.svelte";
  import { bakilmadanGecen, buAyinMi, niyetZamani } from "../../gok/niyet";
  import AyEvresi from "./AyEvresi.svelte";

  let { an }: { an: Date } = $props();

  const zaman = $derived(niyetZamani(an));
  const niyet = $derived(buAyinMi(kayit.niyet?.ay, zaman) ? kayit.niyet! : null);
  let duzenle = $state(false);
  let metin = $state("");
  let not = $state("");
  const yaziyor = $derived(zaman.an === "yaz" && (!niyet || duzenle));
  const bakiyor = $derived(zaman.an === "bak" && !!niyet && !niyet.bakildi);

  function kaydetNiyet(e: SubmitEvent) {
    e.preventDefault();
    const m = metin.trim().slice(0, 120);
    if (!m) return;
    const eski = bakilmadanGecen(kayit.niyet, zaman);
    if (eski) notEkle(`${t("New moon intention")}\n\n${eski.metin}`, eski.ay);
    kayit.niyet = { ay: zaman.yeniAy.getTime(), metin: m };
    kaydet();
    duzenle = false;
    (document.activeElement as HTMLElement | null)?.blur();
    bildir(t("Saved"));
  }

  function kaydetNot(e: SubmitEvent) {
    e.preventDefault();
    if (!not.trim() || !niyet) return;
    notEkle(`${niyet.metin}\n\n${not.trim()}`);
    kayit.niyet = { ...niyet, bakildi: true };
    kaydet();
    not = "";
    bildir(t("Saved to your journal"));
  }
</script>

{#if yaziyor}
  <form class="niyet yuzey" onsubmit={kaydetNiyet}>
    <span class="ay"><AyEvresi aci={14} aydinlik={0.02} boyut={64} /></span>
    <label class="h3" for="ya-niyet">{t("New moon intention")}</label>
    <input id="ya-niyet" class="alan" type="text" maxlength="120" enterkeyhint="done" autocomplete="off" placeholder={t("One thing to grow this month")} bind:value={metin} />
    <button class="dugme ince" disabled={!metin.trim()}>{t("Save")}</button>
  </form>
{:else if bakiyor && niyet}
  <form class="niyet bak yuzey" onsubmit={kaydetNot}>
    <span class="ay"><AyEvresi aci={180} aydinlik={1} boyut={64} /></span>
    <p class="ust-yazi">{t("New moon intention")}</p>
    <blockquote class="h2"><bdi>{niyet.metin}</bdi></blockquote>
    <label for="ya-not">{t("How is it going?")}</label>
    <textarea id="ya-not" class="alan" rows="2" maxlength="1800" bind:value={not}></textarea>
    <button class="dugme ince" disabled={!not.trim()}>{t("Save note")}</button>
  </form>
{:else if niyet && !niyet.bakildi}
  <div class="satir-niyet">
    <p><small>{t("New moon intention")}</small> <bdi>{niyet.metin}</bdi></p>
    {#if zaman.an === "yaz"}<button class="bag" onclick={() => ((metin = niyet.metin), (duzenle = true))}>{t("Edit")}</button>{/if}
  </div>
{/if}

<style>
.niyet {
  position: relative;
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  margin-top: 2.75rem;
  padding: 1.25rem 1.125rem 1.125rem;
}

/* Yeni ay ya da dolunay kâğıdın köşesine konmuştur. */
.ay {
  position: absolute;
  inset-block-start: -1.375rem;
  inset-inline-end: 1rem;
}

.niyet .h3,
.niyet .ust-yazi,
.niyet .h2 {
  padding-inline-end: 4.75rem;
}

.niyet .ust-yazi {
  margin-bottom: -0.5rem;
}

blockquote {
  margin: 0;
  overflow-wrap: anywhere;
}

label[for="ya-not"] {
  margin-bottom: -0.25rem;
  font-weight: 650;
}

.satir-niyet {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 1.5rem;
}

.satir-niyet p {
  min-width: 0;
  font-size: 1.0625rem;
  font-weight: 620;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.satir-niyet small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 500;
}

.satir-niyet .bag {
  flex: none;
}
</style>
