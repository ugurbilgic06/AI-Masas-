<script lang="ts">
  // "Notayı bul": hedef notalar sırayla; telefon dinler, hedef yarım saniye tutulunca bulundu sayılır.
  import { onMount } from "svelte";
  import { dil, t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import type { Enstruman } from "../icerik/tipler";
  import { sesAraligi } from "../icerik/katalog";
  import { adCevir, notaAdi, notaMidi, sinifFarki } from "../muzik/nota";
  import { bulRaporu, type BulOlcumu } from "../muzik/degerlendir";
  import { konumlar } from "../muzik/sap";
  import { notaSesi, tiniBul } from "../muzik/sentez";
  import Gosterge from "../tasarim/bilesenler/Gosterge.svelte";
  import Klavye from "../tasarim/bilesenler/Klavye.svelte";
  import SapResmi from "../tasarim/bilesenler/SapResmi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { Dinleme } from "./dinleme.svelte";
  import { sesMotoru } from "./ses";

  type Props = {
    enst: Enstruman;
    hedefler: string[];
    /** Telli çalgıda dersin seçtiği yerler (hedef.konum). */
    konum?: string;
    solak?: boolean;
    /** Telefon ilk sesi duydu: öğrenci çalmaya başladı, resim ve gösterge ekrana gelsin. */
    duyuldu?: () => void;
    bitir: (rapor: string, basarili: boolean) => void;
  };

  let { enst, hedefler, konum, solak = false, duyuldu, bitir }: Props = $props();

  // Panel alıştırmayla anahtarlıdır ({#key}): enstrüman bilgisi bir kez okunur.
  // svelte-ignore state_referenced_locally
  const piyano = enst.aile === "klavyeli";
  // svelte-ignore state_referenced_locally
  const oktavsiz = !!enst.akortlar?.[0]?.oktavsiz;
  // svelte-ignore state_referenced_locally
  const [alt, ust] = sesAraligi(enst);
  const dinleme = new Dinleme(alt, ust, piyano ? 0.6 : 0.78);
  let i = $state(0);
  let sonuclar = $state<BulOlcumu[]>([]);
  let sayac = new Map<number, number>();
  let tamam = $state(false);
  let ilkSes = false;

  onMount(() => {
    void dinleme.ac();
    return () => dinleme.kapat();
  });

  const hedefMidi = $derived(notaMidi(hedefler[i] ?? "") ?? 60);

  /** Duyulan perdenin hedefe uzaklığı (yarım ses). */
  function fark(m: number): number {
    if (oktavsiz) return sinifFarki(m, hedefMidi);
    const d = m - hedefMidi;
    // Piyano dışında oktav hatası (YIN) bulunmuş sayılır; piyanoda doğru tuş aranır.
    return !piyano && Math.abs(Math.abs(d) - 12) < 0.5 ? d - 12 * Math.sign(d) : d;
  }

  const sent = $derived(dinleme.midi != null ? fark(dinleme.midi) * 100 : null);
  const yakin = $derived(sent != null && Math.abs(sent) <= 40);
  // Telli çalgıda hedefin saptaki yeri; sarı çubuk telefonun o an duyduğu yer.
  const yerler = $derived(konumlar(hedefler.map(notaMidi), enst, konum));
  const yer = $derived(yerler[i] ?? null);
  const duyulan = $derived(yer && sent != null ? { tel: yer.tel, perde: yer.perde + sent / 100, tamam: yakin } : null);

  $effect(() => {
    const m = dinleme.midi;
    if (m != null) sayac.set(Math.round(m), (sayac.get(Math.round(m)) ?? 0) + 1);
    if (m != null && !ilkSes) {
      ilkSes = true;
      duyuldu?.();
    }
    if (!tamam && yakin && dinleme.sabit >= 0.5) ilerle(true);
  });

  function ilerle(bulundu: boolean) {
    let enYakin: number | null = null;
    let enCok = 0;
    for (const [m, n] of sayac)
      if (n > enCok) {
        enCok = n;
        enYakin = m;
      }
    sonuclar = [...sonuclar, { hedef: hedefler[i], bulundu, sent: bulundu && sent != null ? sent : null, tutmaSn: bulundu ? dinleme.sabit : 0, enYakin: !bulundu && enYakin != null ? notaAdi(enYakin, ui.adlandirma) : null, enYakinSent: !bulundu && enYakin != null ? fark(enYakin) * 100 : null }];
    sayac = new Map();
    if (i + 1 < hedefler.length) i++;
    else {
      tamam = true;
      dinleme.kapat();
      const basarili = sonuclar.every((x) => x.bulundu);
      bitir(bulRaporu(sonuclar, ui.adlandirma, dil()), basarili);
    }
  }

  function dinlet() {
    const motor = sesMotoru();
    const sr = motor.ctx.sampleRate;
    motor.zamanla(notaSesi(hedefMidi, 1.8, sr, tiniBul(enst.id, enst.aile), 0.7, hedefMidi), sr, motor.simdi + 0.05);
  }
</script>

<div class="bul">
  {#if !tamam}
    <!-- Sap resmi notanın adını kendisi yazar: başlık yalnız sırayı söyler, gösterge ekranda kalır. -->
    {#if !yer || hedefler.length > 1}
      <div class="hedef-satir">
        <span class="rozet tam">{hedefler.length > 1 ? t("Bul: {0}/{1}", i + 1, hedefler.length) : t("Bul")}</span>
        {#if !yer}<p class="hedef sayi" dir="ltr">{adCevir(hedefler[i], ui.adlandirma, !oktavsiz)}</p>{/if}
      </div>
    {/if}
    {#if piyano}
      <Klavye notalar={[hedefMidi]} etkin={dinleme.midi != null ? Math.round(dinleme.midi) : null} ad={ui.adlandirma} />
    {:else if yer}
      <SapResmi {enst} ad={ui.adlandirma} yerler={[yer]} hedef={yer} {duyulan} {solak} />
    {/if}
    <section class="kart kutu" aria-live="polite">
    <Gosterge {sent} tamam={yakin} dinliyor={!dinleme.izinYok} hz={dinleme.midi != null ? 440 * Math.pow(2, (dinleme.midi - 69) / 12) : null} ad={dinleme.midi != null ? notaAdi(Math.round(dinleme.midi), ui.adlandirma) : ""} alt={dinleme.izinYok ? t("Mikrofon izni gerekiyor") : dinleme.midi == null ? t("Notayı çal ve tut") : yakin ? t("Buldun, biraz tut") : t("Duyulan: {0}", notaAdi(Math.round(dinleme.midi), ui.adlandirma))} />
    </section>
    <div class="dugmeler">
      <button type="button" class="dugme ikincil" onclick={dinlet}><Simge ad="hoparlor" /> {t("Nasıl duyulmalı?")}</button>
      <button type="button" class="dugme ince" onclick={() => ilerle(false)}>{t("Bu notayı geç")}</button>
    </div>
  {/if}
</div>

<style>
  .bul {
    display: grid;
    gap: 12px;
  }

  .hedef-satir {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .hedef {
    font-family: var(--baslik);
    font-size: 44px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.04em;
  }

  .kutu {
    padding: 18px 15px;
    border-radius: var(--r-kart);
    box-shadow: var(--golge-kart);
  }

  .dugmeler {
    display: grid;
    gap: 6px;
  }
</style>
