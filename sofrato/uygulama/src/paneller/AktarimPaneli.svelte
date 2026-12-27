<script lang="ts">
  // Yapay zekâ onayı: ilk açılışta verilmediyse canlı şef açılırken, şefe yazı (dolap, sohbet, tarif) ilk gönderilirken
  // sorulur; ikisi birden eksikse tek panelde. Kabul edilince yarım kalan iş aynı dokunuşta sürer (iPhone'da ses ancak dokunuşla açılır).
  import { t, tb, kalin } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { aktarim, aktarimKabul, geri } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";

  const canli = $derived(aktarim.turler.includes("canli"));
  const yazi = $derived(aktarim.turler.includes("yazi"));
  const BAG = "\u0000";
  const riza = $derived(
    t("{0} okudum. Şefle pişirirken görüntümün ve sesimin bu amaçla yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum.", BAG).split(BAG),
  );
</script>

<Yaprak baslik={canli ? t("Görüntün ve sesin nereye gider?") : t("Yazdıkların nereye gider?")} kapat={geri}>
  {#if canli}
    <p>{@html tb("Şefle pişirirken kameradan <b>birkaç saniyede bir kare</b> ve <b>sesin</b>, yanıt için yapay zekâya gider: OpenRouter üzerinden Google Gemini, <b>yurt dışında</b>.")}</p>
    <p>{@html tb("Sofrato görüntünü ve sesini <b>kaydetmez</b>; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. Yalnız pişirme süren ve adımın, rastgele bir cihaz kimliğiyle tutulur.")}</p>
  {/if}
  {#if yazi}
    <p>{@html tb("Şefe yazdıkların, dolabın, mutfak profilin, pişirme defterin ve şefin notları yanıt için yapay zekâya gider: OpenRouter üzerinden Google Gemini, <b>yurt dışında</b>. Google kötüye kullanım denetimi için 55 güne kadar tutabilir.")}</p>
  {/if}
  {#if canli}
    <p class="riza">
      {@html kalin(riza[0] ?? "")}<button type="button" class="bag satir-ici" onclick={() => disAc(yasalAdres("gizlilik"))}>{t("Aydınlatma metnini")}</button>{@html kalin(riza.slice(1).join(""))}
    </p>
  {:else}
    <button type="button" class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}>{t("Gizlilik ve KVKK")}<Simge ad="disari" boyut={14} /></button>
  {/if}
  <div class="dugmeler">
    <button type="button" class="dugme" onclick={aktarimKabul}>{t("Kabul ediyorum")}</button>
    <button type="button" class="dugme ince" onclick={geri}>{t("Şimdilik atla")}</button>
  </div>
</Yaprak>

<style>
  p {
    margin: 0 0 14px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  .riza {
    padding: 14px 15px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
  }
  .dugmeler {
    display: grid;
    gap: 8px;
    margin-block-start: 16px;
  }
</style>
