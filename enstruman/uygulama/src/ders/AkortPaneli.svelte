<script lang="ts">
  // Akort (yön A, kare 11): telefon dinler, en yakın teli kendisi bulur ("Otomatik"), ya da dokunulan teli dinler;
  // ibre sent farkını gösterir. Derste "Ölçümü bitir" telefon raporunu üretir (hoca ve sonuç ekranı için).
  // Araçlar ekranı sol üste enstrüman seçicisini `basSecici` ile verir; akort düzeni seçici paneldedir.
  import { onMount, type Snippet } from "svelte";
  import { dil, t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import type { Enstruman } from "../icerik/tipler";
  import { secenekAdi, sesAraligi } from "../icerik/katalog";
  import { adCevir, notaAdi, notaMidi, sinifFarki } from "../muzik/nota";
  import { akortRaporu, type TelOlcumu } from "../muzik/degerlendir";
  import { notaSesi, tiniBul } from "../muzik/sentez";
  import Gosterge from "../tasarim/bilesenler/Gosterge.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { Dinleme } from "./dinleme.svelte";
  import { sesMotoru } from "./ses";

  let { enst, bitir, basSecici }: { enst: Enstruman; bitir?: (rapor: string, basarili: boolean) => void; basSecici?: Snippet } = $props();

  let secim = $state(0);
  let duzenPaneli = $state(false);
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
  const hz = $derived(dinleme.midi != null ? 440 * Math.pow(2, (dinleme.midi - 69) / 12) : null);
  const tamam = $derived(sent != null && Math.abs(sent) <= 5);

  // Aynı nota yarım saniye tutulunca o telin ölçümü yazılır.
  $effect(() => {
    if (hedef != null && sent != null && dinleme.sabit >= 0.45 && Math.abs(sent) < 150) olcum[hedef] = Math.round(sent);
  });

  const durumYazisi = $derived(
    sent == null ? (dinleme.izinYok ? t("Mikrofon izni gerekiyor") : t("Bir teli çal")) : Math.abs(sent) <= 5 ? t("Tamam, bu tel akortlu") : sent < -50 ? t("Çok pes: teli sık") : sent < 0 ? t("Teli biraz sık") : sent > 50 ? t("Çok tiz: teli gevşet") : t("Teli biraz gevşet"),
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

  function otomatik() {
    elle = elle == null ? (hedef ?? 0) : null;
  }

  function olcumuBitir() {
    const liste: TelOlcumu[] = teller.map((_, i) => ({ ad: telAdi(i), hedef: akort?.teller[i] ?? "", sent: olcum[i] ?? null }));
    const basarili = liste.every((x) => x.sent != null && Math.abs(x.sent) <= 10);
    bitir?.(akortRaporu(liste, ui.adlandirma, dil()), basarili);
  }
</script>

<div class="akort">
  <div class="ust-satir">
    {@render basSecici?.()}
    {#if (enst.akortlar?.length ?? 0) > 1}
      <button type="button" class="secici" aria-haspopup="dialog" onclick={() => (duzenPaneli = true)}>{akort ? secenekAdi(akort) : ""}<Simge ad="asagi" boyut={18} /></button>
    {/if}
    <span class="frekans kucuk soluk-yazi sayi" dir="ltr">440 Hz</span>
  </div>

  <section class="kart kutu" aria-live="polite">
    <Gosterge
      {sent}
      {tamam}
      {hz}
      dinliyor={!dinleme.izinYok}
      ad={hedef != null ? (oktavsiz ? notaAdi(teller[hedef], ui.adlandirma, false) : notaAdi(teller[hedef], ui.adlandirma)) : ""}
      alt={durumYazisi}
    />
  </section>

  <div class="teller-baslik">
    <h2 class="h2">{t("Teller")}</h2>
    <button type="button" class="otomatik" role="switch" aria-checked={elle == null} onclick={otomatik}>
      {t("Otomatik")}<span class={["anahtar", { acik: elle == null }]}><i></i></span>
    </button>
  </div>
  <div class="teller" style:--n={teller.length}>
    {#each teller as tel, i (i)}
      {const o = $derived(olcum[i])}
      <button type="button" class={["tel", { sec: hedef === i, iyi: o != null && Math.abs(o) <= 10 }]} aria-pressed={elle === i} onclick={() => (elle = elle === i ? null : i)}>
        <b class="sayi">{oktavsiz ? adCevir(akort?.teller[i] ?? "", ui.adlandirma, false) : notaAdi(tel, ui.adlandirma)}</b>
        <small>{telAdi(i)}</small>
        {#if o != null}<span class="tel-olcum sayi">{Math.abs(o) <= 10 ? "✓" : `${o > 0 ? "+" : "−"}${Math.abs(o)}`}</span>{/if}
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

{#if duzenPaneli}
  <Panel baslik={t("Akort düzeni")} kapat={() => (duzenPaneli = false)}>
    <div class="grup" role="radiogroup" aria-label={t("Akort düzeni")}>
      {#each enst.akortlar ?? [] as a, i (a.id)}
        <button type="button" class="satir" role="radio" aria-checked={i === secim} onclick={() => { secim = i; duzenPaneli = false; }}>
          <span class="dolgu">{secenekAdi(a)}<small class="sayi" dir="ltr">{a.teller.map((n) => adCevir(n, ui.adlandirma, !a.oktavsiz)).join(" · ")}</small></span>
          <span class={["radyo", { sec: i === secim }]} aria-hidden="true"></span>
        </button>
      {/each}
    </div>
  </Panel>
{/if}

<style>
  .akort {
    display: grid;
    gap: 14px;
  }

  .ust-satir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .frekans {
    margin-inline-start: auto;
  }

  :global(.akort .secici),
  .secici {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 14px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 700;
  }

  .kutu {
    padding: 18px 15px;
    border-radius: 27px;
  }

  .teller-baslik {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 4px;
  }

  .otomatik {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 700;
  }

  .teller {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 6px;
    direction: ltr;
  }

  .tel {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 70px;
    padding: 10px 2px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 15px;
    background: var(--beyaz);
    color: var(--murekkep);
  }

  .tel b {
    font-size: 15px;
    font-weight: 800;
  }

  .tel small {
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 560;
    line-height: 1.2;
    text-align: center;
  }

  .tel.sec {
    border: 2px solid var(--vurgu-ustu);
    background: var(--vurgu);
    color: var(--vurgu-ustu);
  }

  .tel.sec small {
    color: var(--vurgu-ustu);
  }

  .tel-olcum {
    position: absolute;
    top: -7px;
    inset-inline-end: -4px;
    min-width: 22px;
    padding: 2px 5px;
    border-radius: 99px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 11px;
    font-weight: 800;
  }

  .tel.iyi .tel-olcum {
    background: var(--basari);
    color: var(--ters);
  }

  .ipucu {
    text-align: center;
  }

  .dugmeler {
    display: grid;
    gap: 8px;
  }

  .radyo {
    flex: none;
    width: 22px;
    height: 22px;
    border: 2px solid var(--kontrol-cizgi);
    border-radius: 50%;
  }

  .radyo.sec {
    border: 7px solid var(--vurgu-ustu);
  }
</style>
