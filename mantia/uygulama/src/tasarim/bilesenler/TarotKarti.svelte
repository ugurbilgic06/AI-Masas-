<script lang="ts">
  // Tarot kartı karosu: resim yok (kullanıcının destesi kendi resmidir); numara, ad, konum ve ters işareti.
  import { t } from "../../dil/dil";
  import { BUYUK, kartAdi } from "../../okuma/tarot";
  import type { Kart } from "../../okuma/motor.svelte";

  let { kart, kucuk = false }: { kart: Kart; kucuk?: boolean } = $props();

  const ROMA = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
  const buyukNo = $derived((BUYUK as readonly string[]).indexOf(kart.kart));
  const takim = $derived(/-of-([a-z]+)$/.exec(kart.kart)?.[1] ?? null);
  const TAKIM_ISARET: Record<string, string> = { wands: "\u2660", cups: "\u2665", swords: "\u2663", pentacles: "\u2666" };
  const konum = $derived(
    kart.pozisyon === "past" ? t("Past") : kart.pozisyon === "present" ? t("Present") : kart.pozisyon === "future" ? t("Future") : kart.pozisyon === "guidance" ? t("Guidance") : kart.pozisyon ?? "",
  );
</script>

<figure class={["kart", { kucuk, ters: kart.ters }]}>
  <div class="yuz" aria-hidden="true">
    <span class="no">{buyukNo >= 0 ? ROMA[buyukNo] : takim ? TAKIM_ISARET[takim] : ""}</span>
    <span class="cerceve"></span>
  </div>
  <figcaption>
    {#if konum}<span class="konum">{konum}</span>{/if}
    <b>{kartAdi(kart.kart)}</b>
    {#if kart.ters}<span class="ters-yazi">{t("Reversed")}</span>{/if}
  </figcaption>
</figure>

<style>
  .kart {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: 104px;
    margin: 0;
    text-align: center;
  }
  .kart.kucuk {
    width: 78px;
  }
  .yuz {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 0.58;
    border-radius: 10px;
    background: linear-gradient(160deg, #2c2442, #16121f);
    box-shadow:
      inset 0 0 0 1px rgb(227 194 127 / 45%),
      0 6px 18px rgb(0 0 0 / 28%);
    color: #e9cc8e;
  }
  .cerceve {
    position: absolute;
    inset: 6px;
    border: 1px solid rgb(227 194 127 / 35%);
    border-radius: 6px;
  }
  .no {
    font-family: var(--baslik);
    font-size: 26px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }
  .kucuk .no {
    font-size: 19px;
  }
  .ters .yuz {
    transform: rotate(180deg);
  }
  figcaption {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 13px;
    line-height: 1.3;
  }
  figcaption b {
    font-size: 14px;
    font-weight: 700;
    text-wrap: balance;
  }
  .konum,
  .ters-yazi {
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
</style>
