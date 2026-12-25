<script lang="ts">
  // Vurmalı desen: vuruşlar bölüm bölüm (düm iri koyu, tek bakır, ka halka, şak pirinç, zil küçük elmas, sus nokta),
  // vuruşlar arasında boşluk. Örnek, birlikte çalma ya da çalış sürerken imleç o anki bölümü büyütür.
  // Altında resimli vuruş rehberi: imleçteki vuruşun yeri yanar, el oraya gider (Uğur'un "görsel olsun" isteği).
  import { t } from "../../dil/dil";
  import { bolmeAdi, type VurmaliDesen } from "../../muzik/vurmali";
  import VurusRehberi from "./VurusRehberi.svelte";

  type Props = {
    desen: VurmaliDesen;
    konum?: number;
    enstId?: string;
    tempo?: number | null;
    solak?: boolean;
    /** Rehberde dokunulan vuruşu çalar. */
    cal?: (h: string) => void;
    /** Telefon dinlerken rehbere dokunma kapalı. */
    kilitli?: boolean;
    /** Hocanın o an gösterdiği vuruş (imleçten önce gelir). */
    zorla?: { h: string; no: number } | null;
  };

  let { desen, konum = -1, enstId, tempo = null, solak = false, cal, kilitli = false, zorla = null }: Props = $props();

  const boy = $derived(desen.bolmeler.length);
  const etkin = $derived(konum < 0 ? -1 : Math.floor(konum * desen.bolum + 1e-6) % boy);
  // Bölümler vuruş vuruş gruplanır; 9/8 (karşılama, roman) 2+2+2+3 diye sayılır.
  const gruplar = $derived.by(() => {
    const g: { bas: number; bolmeler: string[][] }[] = [];
    if (desen.olcu === "9/8" && desen.bolum === 1 && boy % 9 === 0) {
      for (let i = 0; i < boy; i += 9)
        for (const [a, n] of [[0, 2], [2, 2], [4, 2], [6, 3]]) g.push({ bas: i + a, bolmeler: desen.bolmeler.slice(i + a, i + a + n) });
    } else for (let i = 0; i < boy; i += desen.bolum) g.push({ bas: i, bolmeler: desen.bolmeler.slice(i, i + desen.bolum) });
    return g;
  });
  // Bir satırda en çok 4 grup (onaltılıkta 2); sütun genişliği grubun bölüm sayısıyla orantılı.
  const sutun = $derived(Math.max(1, Math.min(gruplar.length, desen.bolum >= 4 ? 2 : 4)));
  const sutunlar = $derived(gruplar.slice(0, sutun).map((g) => `minmax(0, ${g.bolmeler.length}fr)`).join(" "));
  const sik = $derived(gruplar.slice(0, sutun).reduce((t, g) => t + g.bolmeler.length, 0) > 10);
  const kullanilan = $derived(["D", "T", "K", "S", "H"].filter((h) => desen.bolmeler.some((b) => b.includes(h as never))));
  // İmleçteki bölümün vuruşları ve kaçıncı bölüm olduğu (her yeni vuruşta rehberde halka yayılır).
  const mutlak = $derived(konum < 0 ? -1 : Math.floor(konum * desen.bolum + 1e-6));
  const imlecVurus = $derived(etkin >= 0 ? (desen.bolmeler[etkin] as string[]) : null);
  const etiket = $derived(desen.bolmeler.map((b, i) => `${i + 1}: ${b.length ? bolmeAdi(b, enstId) : t("sus")}`).join(", "));
</script>

<div class="vurus-deseni" role="img" aria-label={`${desen.ad}. ${etiket}`}>
  <div class="ust">
    <b>{desen.ad}</b>
    {#if desen.olcu}<span class="rozet sayi">{desen.olcu}</span>{/if}
    {#if tempo}<span class="soluk-yazi kucuk sayi">{tempo} {t("vuruş/dk")}</span>{/if}
  </div>
  <div class={["gruplar", { sik }]} style:grid-template-columns={sutunlar}>
    {#each gruplar as g, gi (g.bas)}
      <div class="grup">
        <div class="bolmeler">
          {#each g.bolmeler as b, j (j)}
            <div class={["bolme", { etkin: g.bas + j === etkin, bos: !b.length }]}>
              {#if !b.length}
                <i class="sus" aria-hidden="true"></i>
              {:else}
                {#each b as h (h)}
                  <i class={["vurus", `v-${h}`]} aria-hidden="true">{#if !sik && h !== "H"}{h}{/if}</i>
                {/each}
              {/if}
            </div>
          {/each}
        </div>
        <span class="sayim sayi">{gi + 1}</span>
      </div>
    {/each}
  </div>
  <VurusRehberi {enstId} harfler={kullanilan} etkin={zorla ? [zorla.h] : imlecVurus?.length ? imlecVurus : null} vurusNo={zorla ? zorla.no : mutlak} {solak} {cal} {kilitli} kucuk />
</div>

<style>
  .vurus-deseni {
    display: grid;
    gap: 10px;
  }

  .ust {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .ust b {
    font-family: var(--baslik);
    font-size: 18px;
  }

  .gruplar {
    display: grid;
    gap: 10px 8px;
  }

  .gruplar.sik {
    gap: 8px 5px;
  }

  .grup {
    display: grid;
    justify-items: center;
    gap: 4px;
    min-width: 0;
    padding: 6px 4px;
    border-radius: 14px;
    background: var(--beyaz);
    border: 1px solid var(--cizgi);
  }

  .bolmeler {
    display: flex;
    justify-content: center;
    gap: 3px;
    width: 100%;
  }

  .bolme {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    flex: 1 1 0;
    min-width: 0;
    max-width: 40px;
    height: 44px;
    border-radius: 10px;
    transition:
      transform 70ms linear,
      background-color 70ms linear;
  }

  .sik .bolme {
    height: 34px;
  }

  .bolme.etkin {
    background: var(--pirinc-zemin);
    transform: scale(1.12);
    box-shadow: 0 0 0 2px var(--vurgu-ustu, var(--murekkep));
  }

  .vurus {
    display: grid;
    place-items: center;
    border-radius: 50%;
    font-style: normal;
    font-weight: 600;
    font-size: 12px;
    line-height: 1;
  }

  .v-D {
    width: 28px;
    height: 28px;
    background: var(--murekkep);
    color: var(--kagit);
  }

  .v-T {
    width: 22px;
    height: 22px;
    background: var(--hoca);
    color: var(--vurgu-ustu);
  }

  .v-K {
    width: 20px;
    height: 20px;
    border: 2.5px solid var(--murekkep);
    color: var(--murekkep);
  }

  .v-S {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    background: var(--vurgu);
    color: var(--vurgu-ustu);
    border: 2px solid var(--murekkep);
  }

  .v-H {
    width: 12px;
    height: 12px;
    border-radius: 2px;
    transform: rotate(45deg);
    background: var(--ikincil);
  }

  .sik .v-D {
    width: 18px;
    height: 18px;
  }

  .sik .v-T,
  .sik .v-S {
    width: 15px;
    height: 15px;
  }

  .sik .v-K {
    width: 14px;
    height: 14px;
    border-width: 2px;
  }

  .sus {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--soluk);
  }

  .sayim {
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 700;
  }
</style>
