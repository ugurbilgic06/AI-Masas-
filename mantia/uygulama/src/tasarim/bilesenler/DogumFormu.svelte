<script lang="ts">
  // Doğum tarihi, saati (bilinmiyorsa işaretlenir) ve yeri. Yer, şehir listesinden seçilir; saat dilimi şehirden gelir.
  import { tick } from "svelte";
  import { t, dil } from "../../dil/dil";
  import type { Yer } from "../../cekirdek/depo";
  import { sehirAramasi, ulkeAdi, type Sehir } from "../../gok/sehir";
  import Simge from "./Simge.svelte";

  let {
    tarih = $bindable(""),
    saat = $bindable(""),
    saatYok = $bindable(false),
    yer = $bindable(null),
    kimin = "senin",
    hata = null,
  }: { tarih?: string; saat?: string; saatYok?: boolean; yer?: Yer | null; kimin?: "senin" | "onun"; hata?: string | null } = $props();

  const kimlik = $props.id();
  let sorgu = $state("");
  let sonuclar = $state<Sehir[]>([]);
  let araniyor = $state(false);
  let arama = $state<HTMLElement>();

  const bugun = new Date().toISOString().slice(0, 10);
  const yerEtiketi = (y: Yer) => [y.ad, y.eyalet, ulkeAdi(y.ulke, dil())].filter(Boolean).join(", ");

  const ara = sehirAramasi(async (r) => {
    sonuclar = r;
    araniyor = false;
    // Klavye açıkken ekranın yarısı kalır: kutu yukarı kayar, sonuçlar altında görünür.
    await tick();
    arama?.scrollIntoView({ block: "nearest" });
  });

  function sorguDegisti(s: string) {
    sonuclar = [];
    araniyor = ara(s, dil());
  }

  function sec(s: Sehir) {
    yer = { ad: s.ad, ulke: s.ulke, ...(s.eyalet ? { eyalet: s.eyalet } : {}), enlem: s.enlem, boylam: s.boylam, tz: s.tz };
    sorgu = "";
    sonuclar = [];
  }
</script>

<div class="form">
  <label class="alan-etiket" for={`${kimlik}-tarih`}>{kimin === "senin" ? t("Date of birth") : t("Their date of birth")}</label>
  <input id={`${kimlik}-tarih`} class="alan" type="date" min="1900-01-01" max={bugun} bind:value={tarih} required aria-invalid={!!hata} aria-describedby={hata ? `${kimlik}-hata` : undefined} />
  {#if hata}<p class="hata" id={`${kimlik}-hata`} role="alert">{hata}</p>{/if}

  <label class="alan-etiket" for={`${kimlik}-saat`}>{t("Time of birth")}</label>
  <div class="saat-satiri">
    <input id={`${kimlik}-saat`} class="alan" type="time" bind:value={saat} disabled={saatYok} />
    <button type="button" class={["cip", { altin: saatYok }]} aria-pressed={saatYok} onclick={() => (saatYok = !saatYok)}>
      {#if saatYok}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{/if}
      {t("I don't know")}
    </button>
  </div>
  <p class="alan-notu">
    {saatYok
      ? t("No problem. Without the time there's no rising sign or houses, and the Moon may be uncertain on days it changes sign.")
      : t("The rising sign and houses need the exact time. A birth certificate is the best source.")}
  </p>

  <label class="alan-etiket" for={`${kimlik}-yer`}>{t("Place of birth")}</label>
  {#if yer}
    <div class="secili yuzey">
      <Simge ad="konum" boyut={20} />
      <span class="dolgu">
        {yerEtiketi(yer)}
        <small>{yer.tz.replace(/_/g, " ")}</small>
      </span>
      <button type="button" class="bag" onclick={() => (yer = null)}>{t("Change")}</button>
    </div>
  {:else}
    <div class="arama" bind:this={arama}>
      <input
        id={`${kimlik}-yer`}
        class="alan"
        type="search"
        autocomplete="off"
        placeholder={t("Start typing a city")}
        bind:value={sorgu}
        oninput={(e) => sorguDegisti(e.currentTarget.value)}
        aria-controls={`${kimlik}-sonuclar`}
      />
      {#if sonuclar.length}
        <ul class="sonuclar yuzey" id={`${kimlik}-sonuclar`} aria-label={t("Cities")}>
          {#each sonuclar as s (s.ad + s.ulke + s.eyalet + s.enlem)}
            <li>
              <button type="button" onclick={() => sec(s)}>
                <b>{s.ad}</b>
                <small>{[s.eyalet, ulkeAdi(s.ulke, dil())].filter(Boolean).join(", ")}</small>
              </button>
            </li>
          {/each}
        </ul>
      {:else if sorgu.trim().length >= 2 && !araniyor}
        <p class="alan-notu">{t("No city found. Try the nearest larger city; the time zone matters more than the exact town.")}</p>
      {/if}
    </div>
  {/if}
</div>

<style>
.hata {
  margin-top: 0.625rem;
  color: var(--tehlike);
  font-size: 1rem;
  font-weight: 600;
}

.saat-satiri {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.625rem;
}

.saat-satiri .alan {
  flex: 1 1 9rem;
  min-width: 0;
}

.saat-satiri .cip {
  flex: 0 1 auto;
  min-height: 3.375rem;
  padding-inline: 0.875rem;
  border-radius: var(--kucuk-yaricap);
  font-size: 1rem;
  line-height: 1.25;
}

.saat-satiri .cip.altin {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
}

.secili {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 3.875rem;
  padding: 0.75rem 0.9375rem;
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 630;
}

.secili :global(svg) {
  color: var(--vurgu-yazi);
}

.secili .bag {
  flex: none;
  max-width: 45%;
}

.sonuclar {
  margin-top: 0.625rem;
  overflow: hidden;
  box-shadow: var(--yuksek-golge);
}

.sonuclar li + li {
  border-top: 1px solid var(--cizgi);
}

.sonuclar button {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
  min-height: 3.625rem;
  padding: 0.875rem 1rem;
  text-align: start;
}

.sonuclar button:focus-visible {
  outline-offset: -3px;
}

.sonuclar button:not(:disabled):active {
  background: var(--keten);
}

.sonuclar b {
  font-size: 1rem;
  font-weight: 680;
}

.sonuclar small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.35;
}
</style>
