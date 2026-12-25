<script lang="ts">
  // Paylaşım (Mirac 21 Ara): çıktı veren her ekranın altında tek kâğıt düğme; dokununca WhatsApp, Instagram, TikTok,
  // Facebook, X ve telefonun paylaşım menüsü aynı kâğıtta açılır. hazirla() kartı ilk dokunuşta bir kez çizer; sonraki dokunuşlar aynı görseli kullanır.
  import { t } from "../../dil/dil";
  import { bildir } from "../../cekirdek/uygulama.svelte";
  import { PLATFORM } from "../../cekirdek/ortam";
  import { HEDEFLER, hedefePaylas, type Hedef, type Paylasim } from "../../paylasim/paylas";
  import { hareketAz } from "../hareket";
  import Acilir from "./Acilir.svelte";
  import MarkaSimge from "./MarkaSimge.svelte";
  import Simge from "./Simge.svelte";

  let { hazirla, baslik }: { hazirla: () => Promise<Paylasim | null>; baslik?: string } = $props();

  let hazir: Paylasim | null = null;
  let mesgul = $state<Hedef | null>(null);

  /** Ekranın dibinde açılan sıra alt menünün altında kalmasın. */
  function gorunsun(el: HTMLElement) {
    const z = setTimeout(() => el.scrollIntoView({ block: "nearest", behavior: hareketAz() ? "auto" : "smooth" }), hareketAz() ? 0 : 280);
    return () => clearTimeout(z);
  }

  async function paylas(h: Hedef) {
    if (mesgul) return;
    mesgul = h;
    try {
      hazir ??= await hazirla();
      if (!hazir) return bildir(t("Couldn't prepare the image. Please try again."));
      const ad = HEDEFLER.find((x) => x.id === h)?.ad ?? "";
      const r = await hedefePaylas(h, hazir, () => {
        if (PLATFORM !== "web") bildir(t("Choose {0} in the share menu.", ad), 4000);
      });
      if (r === "yok") bildir(t("{0} isn't installed on this phone. Tap More to share another way.", ad), 4500);
      else if (r === "kopyalandi") bildir(t("Copied. Paste it anywhere you like."));
      else if (r === "indirildi") bildir(t("Image saved. Share it from your photos."));
      else if (r === "olmadi") bildir(t("Couldn't share. Please try again."));
    } finally {
      mesgul = null;
    }
  }
</script>

<section class="paylasim yuzey" aria-label={baslik ?? t("Share")}>
  <Acilir baslik={baslik ?? t("Share")}>
    <div class="hedefler" {@attach gorunsun}>
      {#each HEDEFLER as h (h.id)}
        <button class="hedef" aria-label={h.id === "diger" ? t("More") : h.ad} onclick={() => paylas(h.id)} disabled={!!mesgul} aria-busy={mesgul === h.id}>
          {#if h.id === "diger"}<Simge ad="disari" boyut={22} />{:else}<MarkaSimge ad={h.id} boyut={21} />{/if}
        </button>
      {/each}
    </div>
  </Acilir>
</section>

<style>
.paylasim {
  margin-top: 1.75rem;
  padding-inline: 1.125rem;
  transition:
    transform var(--hizli) var(--egri),
    box-shadow var(--hizli) var(--egri);
}

.paylasim:has(:global(.acilir-dugme:active)) {
  transform: translateY(2px);
  box-shadow: var(--basili-golge);
}

/* Tek sırada altı kâğıt pul: marka biçimiyle tanınır, adı okuyucuya söylenir. */
.hedefler {
  display: flex;
  justify-content: space-between;
  gap: 0.25rem;
  max-width: 24rem;
  padding-block: 0.25rem;
}

.hedef {
  display: grid;
  flex: 0 1 3.125rem;
  place-items: center;
  min-width: 44px;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--kart-isik);
  box-shadow: var(--kagit-dugme);
  color: var(--murekkep);
}

.hedef:not(:disabled):active {
  transform: translateY(2px);
  box-shadow: var(--basili-golge);
  opacity: 1;
}

.hedef:disabled {
  color: var(--ikincil);
}

.hedef[aria-busy="true"] {
  color: var(--murekkep);
  animation: nefes 0.9s var(--egri) infinite alternate;
}

@keyframes nefes {
  to {
    opacity: 0.55;
  }
}
</style>
