<script lang="ts">
  // Paylaşım düğmeleri (Mirac 21 Ara): çıktı veren her ekranın altında WhatsApp, Instagram, TikTok, Facebook, X ve
  // telefonun paylaşım menüsü. hazirla() kartı ilk dokunuşta bir kez çizer; sonraki dokunuşlar aynı görseli kullanır.
  import { t } from "../../dil/dil";
  import { bildir } from "../../cekirdek/uygulama.svelte";
  import { PLATFORM } from "../../cekirdek/ortam";
  import { HEDEFLER, hedefePaylas, type Hedef, type Paylasim } from "../../paylasim/paylas";
  import { sigdir } from "../sigdir";
  import MarkaSimge from "./MarkaSimge.svelte";
  import Simge from "./Simge.svelte";

  let { hazirla, baslik }: { hazirla: () => Promise<Paylasim | null>; baslik?: string } = $props();

  let hazir: Paylasim | null = null;
  let mesgul = $state<Hedef | null>(null);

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

<section class="paylasim" aria-label={baslik ?? t("Share")}>
  <h2 class="h3">{baslik ?? t("Share")}</h2>
  <div class="hedefler" {@attach sigdir("small")}>
    {#each HEDEFLER as h (h.id)}
      <button class="hedef" onclick={() => paylas(h.id)} disabled={!!mesgul} aria-busy={mesgul === h.id}>
        {#if h.id === "diger"}<Simge ad="paylas" boyut={20} />{:else}<MarkaSimge ad={h.id} boyut={19} />{/if}
        <small>{h.id === "diger" ? t("More") : h.ad}</small>
      </button>
    {/each}
  </div>
</section>

<style>
.paylasim {
  margin-top: 2rem;
}

/* Sakin satır: markalar biçimleri ve adlarıyla tanınır, renkleri mürekkeptir. */
.hedefler {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 0.75rem;
  margin-top: 0.375rem;
}

.hedef {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  min-height: 48px;
  color: var(--murekkep);
}

.hedef:nth-child(n + 4) {
  border-top: 1px solid var(--cizgi);
}

.hedef:disabled {
  color: var(--ikincil);
}

.hedef[aria-busy="true"] {
  animation: nefes 0.9s var(--egri) infinite alternate;
}

.hedef > :global(svg) {
  flex: none;
}

small {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 0.9375rem;
  font-weight: 620;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 384px) {
  .hedefler {
    column-gap: 0.5rem;
  }

  .hedef {
    gap: 0.375rem;
  }
}

@keyframes nefes {
  to {
    opacity: 0.55;
  }
}
</style>
