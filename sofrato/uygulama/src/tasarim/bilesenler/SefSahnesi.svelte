<script lang="ts">
  import { t } from "../../dil/dil";
  import Simge from "./Simge.svelte";

  import { kayit, panelAc } from "../../cekirdek/uygulama.svelte";
  import { sefBul } from "../../icerik/sefler";
  import SefYuzu from "./SefYuzu.svelte";

  let { dolapSayisi, sorBaslat }: { dolapSayisi: number; sorBaslat: () => void } = $props();
  const sef = $derived(sefBul(kayit.ayar.sef));

  let saat = $state(new Date().getHours());

  /** Günün saatine göre şefin sorusu (cihazın yerel saati). */
  const baslik = $derived(
    saat >= 5 && saat < 11
      ? t("Günaydın! Kahvaltıya ne yapalım?")
      : saat >= 11 && saat < 16
        ? t("Öğlene ne pişirelim?")
        : saat >= 16 && saat < 22
          ? t("Bu akşam ne pişirelim?")
          : t("Gece acıktın mı? Hafif bir şey bulalım."),
  );
  const aciklama = $derived(
    dolapSayisi > 0 ? t("Dolabında {0} malzeme var, ona göre önereyim.", dolapSayisi) : t("Canın ne çekiyor söyle, birlikte seçelim."),
  );

  // Uygulama saatlerce açık kalıp geri gelince soru güncel olsun.
  $effect(() => {
    const guncelle = () => (saat = new Date().getHours());
    document.addEventListener("visibilitychange", guncelle);
    return () => document.removeEventListener("visibilitychange", guncelle);
  });
</script>

<section class="sef-sahnesi" aria-label={t("Şefe sor")}>
  <section class="sef-araclari" aria-labelledby="sef-sahnesi-baslik">
    <h2>
      <button class="soru" onclick={sorBaslat}>
        <span id="sef-sahnesi-baslik">{baslik}</span><small>{aciklama}</small>
      </button>
    </h2>
    <button class="sor" onclick={sorBaslat}>
      <Simge ad="sesDalgasi" boyut={33} />{t("Şefe sor")}
    </button>
  </section>
  <button class="sef-secici" aria-haspopup="dialog"
    aria-label={[t("Şefini seç"), sef.ad, sef.unvan()].join(", ")} onclick={() => panelAc("sefSec")}>
    <span class="portre"><SefYuzu {sef} boyut={160} kemer hareketli /></span>
    <span class="kimlik">
      <b>{sef.ad} <Simge ad="asagi" boyut={16} /></b>
      <small>{sef.unvan()}</small>
    </span>
  </button>
</section>

<style>
  .sef-sahnesi {
    --odak: var(--ters);
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 13px;
    padding: 19px 17px 20px 20px;
    background: var(--sahne);
    color: var(--ters);
  }
  .sef-araclari {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
  }
  .soru { display: grid; gap: 10px; text-align: start; width: 100%; }
  .soru span {
    font-family: var(--baslik);
    font-size: 30px;
    font-weight: 690;
    line-height: 1.04;
    letter-spacing: -1.35px;
  }
  .soru small {
    color: var(--sahne-alt);
    font-size: 16px;
    font-weight: 520;
    line-height: 1.36;
  }
  .sor {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    width: 100%;
    min-height: 53px;
    padding: 10px 12px;
    border-radius: 26px;
    background: var(--ters);
    color: var(--marka);
    font-size: 18px;
    font-weight: 810;
    line-height: 1.2;
    letter-spacing: -.35px;
    text-align: center;
  }
  .sef-secici {
    display: grid;
    grid-template-rows: minmax(105px, 1fr) auto;
    min-height: 224px;
    border-radius: 110px 110px 19px 19px;
    background: var(--ters);
    color: var(--menu-zemin);
    text-align: center;
    border-bottom: 4px solid var(--kemer-alt);
    margin-bottom: -4px;
    overflow: hidden;
  }
  .portre { position: relative; }
  .portre :global(.yuz) {
    position: absolute;
    inset: 0 0 -7px;
    inline-size: 100%;
    block-size: auto;
    border-radius: 100px 100px 0 0;
    border: 4px solid var(--kemer);
    border-bottom: 0;
    background: var(--kemer);
  }
  .portre :global(img), .portre :global(video) { object-position: 50% 46%; }
  .kimlik { position: relative; padding: 7px 4px 9px; background: var(--ters); }
  b {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    font-family: var(--baslik);
    font-size: 22px;
    line-height: 1;
  }
  .kimlik small {
    display: block;
    margin-top: 2px;
    color: var(--kemer-unvan);
    font-size: 14px;
    font-weight: 510;
    line-height: 1.42;
  }
  @media (max-width: 375px) {
    .sef-sahnesi { padding: 15px 14px; gap: 10px; }
    .soru span { font-size: 28px; }
    .soru small { font-size: 15px; }
    .sor { padding-inline: 6px; font-size: 16px; }
    .kimlik small { font-size: 13px; }
  }
  @media (max-width: 359px) {
    .soru span { font-size: 26px; }
    .soru small { font-size: 14px; }
    .kimlik small { font-size: 12.5px; }
  }
  @media (max-height: 740px) {
    .sef-sahnesi { padding-block: 12px; }
    .sef-secici { min-height: 180px; }
  }
  @media (max-height: 690px) {
    .sef-sahnesi { padding-block: 8px; }
    .sef-araclari { gap: 9px; }
    .soru { gap: 6px; }
    .soru span { font-size: 26px; }
    .sor { min-height: 46px; padding-block: 6px; }
    .sef-secici { min-height: 163px; }
  }
  @media (max-width: 349px) and (max-height: 599px) {
    .soru span { font-size: 24px; }
    .soru small { line-height: 1.24; }
    .sef-secici { min-height: 154px; }
    .kimlik { padding-block: 5px; }
    .portre :global(img), .portre :global(video) { object-position: 50% 30%; }
  }
  @media (min-width: 650px) {
    .sef-sahnesi { grid-template-columns: minmax(0, 300px) 202px; justify-content: center; gap: 32px; }
    .soru span { font-size: 36px; }
  }
</style>
