<script lang="ts">
  // Enstrüman sayfası: tanıtım, akortlar, nerede çalındığı; Tam okulda dersler, diğerlerinde canlı hocayla tanışma.
  import { t, yerel } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { altMetin, dersBasligi, enstrumanAdi, secenekAdi, tanitMetin } from "../icerik/katalog";
  import { adCevir } from "../muzik/nota";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let { id }: { id: string } = $props();

  const e = $derived(ui.enstruman(id));
  const k = $derived(ui.katalog);
  const dersler = $derived(e ? ui.dersleri(e.id) : []);
  const benim = $derived(!!e && ui.kayit.enstrumanlar.includes(e.id));
  const ETIKET: Record<string, string> = { dunya: t("Dünyada yaygın"), yukselen: t("İlgisi artıyor"), ucuz: t("Uygun fiyatlı") };

  function ulkeler(kodlar: string[]): string {
    try {
      const ad = new Intl.DisplayNames([yerel()], { type: "region" });
      return kodlar.map((c) => ad.of(c) ?? c).join(", ");
    } catch {
      return kodlar.join(", ");
    }
  }

  function calis() {
    if (!e) return;
    ui.enstrumanSec(e.id);
    ui.sekme("calis");
  }
</script>

<main class="ekran">
  <div class="ust-cubuk">
    <button type="button" class="ikon-dugme" aria-label={t("Geri")} onclick={() => ui.geri()}><Simge ad="geri" /></button>
  </div>
  {#if e}
    <div class="sayfa">
      <EnstrumanRozeti {e} boyut={84} />
      <h1 class="h1 ad">{enstrumanAdi(e)}</h1>
      <p class="alt">{altMetin(e)}</p>

      <div class="cipler bilgi">
        <span class="cip">{secenekAdi(k.aileler.find((a) => a.id === e.aile))}</span>
        <span class="cip">{secenekAdi(k.bolgeler.find((b) => b.id === e.bolge))}</span>
        {#if e.sistem}<span class="cip">{secenekAdi(k.sistemler.find((s) => s.id === e.sistem))}</span>{/if}
        {#each e.etiket as et (et)}{#if ETIKET[et]}<span class="cip">{ETIKET[et]}</span>{/if}{/each}
      </div>

      <p class="tanit">{tanitMetin(e)}</p>
      {#if e.ulke.length}<p class="kucuk soluk-yazi ulke">{t("Çalındığı yerler: {0}", ulkeler(e.ulke))}</p>{/if}

      <div class="eylem">
        {#if e.katman === "tam"}
          <button type="button" class="dugme" onclick={calis}>{benim ? t("Bu enstrümanla çalış") : t("Öğrenmeye başla")}</button>
        {/if}
        <button type="button" class={["dugme", { ikincil: e.katman === "tam" }]} onclick={() => ui.git({ ad: "ders", id: `tanis-${e.id}`, canli: true })}><Simge ad="hoca" boyut={20} /> {t("Canlı hocayla tanış")}</button>
        {#if e.akortlar?.length}
          <button type="button" class="dugme ikincil" onclick={() => ui.git({ ad: "araclar", sekme: "akort", enst: e.id })}><Simge ad="akort" boyut={20} /> {t("Akort et")}</button>
        {/if}
      </div>

      {#if e.akortlar?.length}
        <section class="bolum">
          <h2 class="h3">{t("Akort")}</h2>
          <ul class="grup akortlar">
            {#each e.akortlar as a (a.id)}
              <li class="satir"><span class="dolgu">{secenekAdi(a)}<small>{a.teller.map((n, i) => (a.adlar?.[i] ? `${t(a.adlar[i])}: ` : "") + adCevir(n, ui.adlandirma, !a.oktavsiz)).join(" · ")}</small></span></li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if dersler.length}
        <section class="bolum">
          <div class="bolum-baslik"><h2 class="h3">{t("Dersler")}</h2><span class="kucuk soluk-yazi">{t("{0} ders", dersler.length)}</span></div>
          <ol class="grup">
            {#each dersler as d (d.id)}
              <li>
                <button type="button" class="satir" onclick={() => { ui.enstrumanSec(e.id); ui.git({ ad: "ders", id: d.id }); }}>
                  <span class="dolgu">{d.sira}. {dersBasligi(d)}<small>{t("{0} dk · {1} alıştırma", d.dk, d.adimlar.length)}</small></span>
                  <Simge ad="sag" boyut={18} />
                </button>
              </li>
            {/each}
          </ol>
        </section>
      {:else if e.katman === "baslangic"}
        <p class="kart yakinda">{t("Bu enstrümanın başlangıç dersleri hazırlanıyor. Şimdilik canlı hocayla tanışabilir, sorularını sorabilirsin.")}</p>
      {/if}
    </div>
  {/if}
</main>

<style>
  .sayfa {
    padding-bottom: calc(32px + var(--alt));
  }

  .ad {
    margin-top: 16px;
  }

  .alt {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 17px;
  }

  .bilgi {
    margin-top: 16px;
  }

  .bilgi .cip {
    min-height: 34px;
    padding: 5px 12px;
    font-size: 13.5px;
  }

  .tanit {
    margin-top: 16px;
    font-size: 16.5px;
    line-height: 1.55;
  }

  .ulke {
    margin-top: 10px;
  }

  .eylem {
    display: grid;
    gap: 8px;
    margin-top: 22px;
  }

  .akortlar {
    margin-top: 10px;
  }

  .yakinda {
    margin-top: 24px;
    padding: 16px;
    color: var(--ikincil);
  }
</style>
