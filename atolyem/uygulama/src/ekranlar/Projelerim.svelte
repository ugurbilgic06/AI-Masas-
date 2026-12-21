<script lang="ts">
  // Projelerim: bütün atölyelerden devam eden ve biten projeler, kaydedilenler ve kendi desenlerin
  // (yazılı desen, fotoğraftan çıkan tarif, ütü boncuğu). Satır atölyenin adını ve rengini taşır.
  import { t } from "../cekirdek/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import ProjeSatir from "../tasarim/bilesenler/ProjeSatir.svelte";
  import UstMarka from "../tasarim/bilesenler/UstMarka.svelte";
  import { dersBaslat, desenler, fotografAc, ilerlemeOku, kaydedilenler, projeBasladi, projeBitti, projeBul, sekmeAc, tumProjeler } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { SERBEST, type Proje } from "../icerik/tipler";

  type Bolum = "devam" | "biten" | "kayitli" | "kendi";
  const sonu = (p: Proje) => ilerlemeOku(p.id).son ?? 0;
  const hepsi = $derived([...desenler(), ...tumProjeler()]);
  const devamEden = $derived(hepsi.filter((p) => !projeBitti(p) && projeBasladi(p)).sort((a, b) => sonu(b) - sonu(a)));
  const biten = $derived(hepsi.filter((p) => projeBitti(p)).sort((a, b) => sonu(b) - sonu(a)));
  const kayitli = $derived(kaydedilenler());
  const kendi = $derived(desenler());
  const serbest = $derived(projeBul(SERBEST));

  let bolum = $state<Bolum>("devam");
  const liste = $derived(bolum === "devam" ? devamEden : bolum === "biten" ? biten : bolum === "kayitli" ? kayitli : kendi);
  const BOLUMLER: { id: Bolum; ad: string }[] = [
    { id: "devam", ad: t("Devam eden") },
    { id: "biten", ad: t("Biten") },
    { id: "kayitli", ad: t("Kayıtlı") },
    { id: "kendi", ad: t("Desenlerim") },
  ];
  const bosYazi = $derived(
    bolum === "devam"
      ? t("Henüz başladığın bir proje yok. Keşfet'ten ya da atölyelerden bir proje seç.")
      : bolum === "biten"
        ? t("Bitirdiğin projeler burada birikir.")
        : bolum === "kayitli"
          ? t("Keşfet'te ya da bir projede Kaydet'e dokun, burada bulursun.")
          : t("Beğendiğin bir işin fotoğrafından ya da kendi deseninden çıkan projeler burada durur."),
  );
</script>

<div class="ekran projelerim sekmeli">
  <UstMarka baslik={t("Projelerim")} />

  <div class="segment bolumler" role="tablist">
    {#each BOLUMLER as b (b.id)}
      <button class={{ secili: bolum === b.id }} role="tab" aria-selected={bolum === b.id} onclick={() => (bolum = b.id)}>{b.ad}</button>
    {/each}
  </div>

  <section class="liste">
    {#each liste as p (p.id)}
      <ProjeSatir proje={p} buyuk />
    {:else}
      <p class="bos">{bosYazi}</p>
      {#if bolum !== "kendi"}
        <button class="dugme ikincil" onclick={() => sekmeAc("kesfet")}>{t("Keşfet'e bak")}<Simge ad="ileri" boyut={22} /></button>
      {/if}
    {/each}
  </section>

  <section class="ekler">
    <button class="dugme ikincil" onclick={() => fotografAc()}>
      <span class="ek-yazi"><Simge ad="foto" boyut={22} />{t("Fotoğraftan yeni proje")}</span>
      <Simge ad="ileri" boyut={22} />
    </button>
    {#if serbest}
      <button class="satir serbest" onclick={() => dersBaslat(serbest)}>
        <span class="foto"><ProjeGorsel proje={serbest} kare={kareAl(serbest.id)} konum="50% 40%" /></span>
        <span class="yazi">
          <b>{t("Serbest ders")}</b>
          <span>{t("Elindeki işi göster, hocan neresindeysen oradan yardım etsin.")}</span>
        </span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
  </section>
</div>

<style>
  .bolumler {
    margin: 4px var(--kenar) 0;
  }

  .liste {
    margin: 10px var(--kenar) 0;
  }

  .liste > :global(.satir:first-child) {
    border-top: 0;
  }

  .bos {
    padding: 22px 0 14px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .ekler {
    margin: 26px var(--kenar) 0;
    padding-top: 18px;
    border-top: 1px solid var(--murekkep);
  }

  .ek-yazi {
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }

  .serbest {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr) 18px;
    gap: 12px;
    align-items: center;
    margin-top: 12px;
    min-height: 76px;
    color: var(--murekkep);
  }

  .serbest > :global(svg) {
    justify-self: end;
    color: var(--ikincil);
  }

  .serbest .foto {
    display: block;
    width: 56px;
    height: 56px;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .serbest .yazi {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .serbest b {
    font-size: 18px;
    font-weight: 680;
    font-stretch: 91%;
  }

  .serbest .yazi span {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.38;
  }
</style>
