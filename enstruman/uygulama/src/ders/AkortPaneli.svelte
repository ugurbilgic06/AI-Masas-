<script lang="ts">
  // Akort: telefon dinler, en yakın teli bulur (ya da seçilen tel), ibre sent farkını gösterir. Derste "Ölçümü bitir"
  // telefon raporunu üretir (hoca ve sonuç ekranı için).
  import { onMount } from "svelte";
  import { dil, t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import type { Enstruman } from "../icerik/tipler";
  import { secenekAdi, sesAraligi } from "../icerik/katalog";
  import { adCevir, notaAdi, notaMidi, sinifFarki } from "../muzik/nota";
  import { akortRaporu, type TelOlcumu } from "../muzik/degerlendir";
  import { notaSesi, tiniBul } from "../muzik/sentez";
  import Gosterge from "../tasarim/bilesenler/Gosterge.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { Dinleme } from "./dinleme.svelte";
  import { sesMotoru } from "./ses";

  let { enst, bitir }: { enst: Enstruman; bitir?: (rapor: string, basarili: boolean) => void } = $props();

  let secim = $state(0);
  let elle = $state<number | null>(null);
  let olcum = $state<(number | null)[]>([]);
  const akort = $derived(enst.akortlar?.[secim] ?? enst.akortlar?.[0]);
  const teller = $derived((akort?.teller ?? []).map((n) => notaMidi(n) ?? 60));
  const oktavsiz = $derived(!!akort?.oktavsiz);
  // Panel enstrümanla anahtarlıdır (çağıran {#key} kullanır): aralık bir kez hesaplanır.
  // svelte-ignore state_referenced_locally
  const [alt, ust] = sesAraligi(enst);
  const dinleme = new Dinleme(alt, ust, 0.8);

  onMount(() => {
    void dinleme.ac();
    return () => dinleme.kapat();
  });

  $effect(() => {
    olcum = teller.map(() => null);
    elle = null;
  });

  /** Duyulan perdenin tele uzaklığı (yarım ses); oktavsızda yalnız nota sınıfı, değilse oktav hatası katlanır. */
  function fark(m: number, tel: number): number {
    if (oktavsiz) return sinifFarki(m, tel);
    const d = m - tel;
    return Math.abs(d) > 9 ? d - 12 * Math.round(d / 12) : d;
  }

  const hedef = $derived.by(() => {
    if (elle != null) return elle;
    const m = dinleme.midi;
    if (m == null || !teller.length) return null;
    let en = 0;
    let enD = Infinity;
    teller.forEach((tel, i) => {
      const d = Math.abs(m - tel) > 9 && !oktavsiz ? Math.abs(fark(m, tel)) + 0.8 : Math.abs(fark(m, tel));
      if (d < enD) {
        enD = d;
        en = i;
      }
    });
    return en;
  });

  const sent = $derived(dinleme.midi != null && hedef != null ? fark(dinleme.midi, teller[hedef]) * 100 : null);
  const tamam = $derived(sent != null && Math.abs(sent) <= 5);

  // Aynı nota yarım saniye tutulunca o telin ölçümü yazılır.
  $effect(() => {
    if (hedef != null && sent != null && dinleme.sabit >= 0.45 && Math.abs(sent) < 150) olcum[hedef] = Math.round(sent);
  });

  const durumYazisi = $derived(
    sent == null ? (dinleme.izinYok ? t("Mikrofon izni gerekiyor") : t("Bir teli çal")) : Math.abs(sent) <= 5 ? t("Tamam, bu tel akortlu") : sent < -50 ? t("Çok pes: teli sık") : sent < 0 ? t("Biraz pes: teli azıcık sık") : sent > 50 ? t("Çok tiz: teli gevşet") : t("Biraz tiz: teli azıcık gevşet"),
  );

  function telAdi(i: number): string {
    const ad = akort?.adlar?.[i];
    return ad ? t(ad) : t("{0}. tel", teller.length - i);
  }

  function dinlet(i: number) {
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    motor.zamanla(notaSesi(teller[i], 2.2, sr, tiniBul(enst.id, enst.aile), 0.7, teller[i]), sr, motor.simdi + 0.05);
  }

  function olcumuBitir() {
    const liste: TelOlcumu[] = teller.map((_, i) => ({ ad: telAdi(i), hedef: akort?.teller[i] ?? "", sent: olcum[i] ?? null }));
    const basarili = liste.every((x) => x.sent != null && Math.abs(x.sent) <= 10);
    bitir?.(akortRaporu(liste, ui.adlandirma, dil()), basarili);
  }
</script>

<div class="akort">
  {#if (enst.akortlar?.length ?? 0) > 1}
    <div class="cipler" role="radiogroup" aria-label={t("Akort düzeni")}>
      {#each enst.akortlar ?? [] as a, i (a.id)}
        <button type="button" class={["cip", { sec: i === secim }]} role="radio" aria-checked={i === secim} onclick={() => (secim = i)}>{secenekAdi(a)}</button>
      {/each}
    </div>
  {/if}

  <Gosterge {sent} {tamam} ad={hedef != null ? (oktavsiz ? notaAdi(teller[hedef], ui.adlandirma, false) : notaAdi(teller[hedef], ui.adlandirma)) : ""} alt={durumYazisi} />

  <div class="teller" style:--n={teller.length}>
    {#each teller as tel, i (i)}
      {const o = $derived(olcum[i])}
      <button type="button" class={["tel", { sec: hedef === i, elle: elle === i, iyi: o != null && Math.abs(o) <= 10 }]} aria-pressed={elle === i} onclick={() => (elle = elle === i ? null : i)}>
        <span class="tel-nota">{oktavsiz ? adCevir(akort?.teller[i] ?? "", ui.adlandirma, false) : notaAdi(tel, ui.adlandirma)}</span>
        <span class="tel-ad">{telAdi(i)}</span>
        {#if o != null}<span class="tel-olcum">{Math.abs(o) <= 10 ? "✓" : `${o > 0 ? "+" : ""}${o}`}</span>{/if}
      </button>
    {/each}
  </div>
  <p class="kucuk soluk-yazi ipucu">{elle != null ? t("{0} seçili. Otomatik bulma için tekrar dokun.", telAdi(elle)) : t("Telefon hangi teli çaldığını kendisi bulur. Bir tele dokunursan yalnız onu dinler.")}</p>

  <div class="dugmeler">
    <button type="button" class="dugme ikincil" onclick={() => dinlet(hedef ?? 0)}><Simge ad="hoparlor" /> {t("Telin sesini dinle")}</button>
    {#if bitir}
      <button type="button" class="dugme" onclick={olcumuBitir}>{t("Ölçümü bitir")}</button>
    {/if}
  </div>
</div>

<style>
  .akort {
    display: grid;
    gap: 14px;
  }

  .teller {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 6px;
  }

  .tel {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    min-height: 64px;
    padding: 8px 2px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--beyaz);
  }

  .tel.sec {
    border-color: var(--vurgu);
    box-shadow: inset 0 0 0 1px var(--vurgu);
  }

  .tel.elle {
    background: var(--vurgu-zemin);
  }

  .tel.iyi .tel-olcum {
    color: var(--basari);
  }

  .tel-nota {
    font-size: 16px;
    font-weight: 680;
  }

  .tel-ad {
    color: var(--ikincil);
    font-size: 11.5px;
    font-weight: 560;
    text-align: center;
    line-height: 1.2;
  }

  .tel-olcum {
    color: var(--uyari);
    font-size: 11.5px;
    font-weight: 700;
  }

  .ipucu {
    text-align: center;
  }

  .dugmeler {
    display: grid;
    gap: 8px;
  }
</style>
