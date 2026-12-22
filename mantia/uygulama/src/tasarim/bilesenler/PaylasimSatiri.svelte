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
  <h2 class="etiket-baslik">{baslik ?? t("Share")}</h2>
  <div class="hedefler" {@attach sigdir("small")}>
    {#each HEDEFLER as h (h.id)}
      <button class="hedef" onclick={() => paylas(h.id)} disabled={!!mesgul} aria-busy={mesgul === h.id}>
        <span class={["daire", h.id, { mesgul: mesgul === h.id }]}>
          {#if h.id === "diger"}<Simge ad="paylas" boyut={21} />{:else}<MarkaSimge ad={h.id} boyut={23} />{/if}
        </span>
        <small>{h.id === "diger" ? t("More") : h.ad}</small>
      </button>
    {/each}
  </div>
</section>

<style>
.paylasim {
  margin-top: 1.75rem;
}

.etiket-baslik {
  display: block;
  margin-bottom: 0.875rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 720;
  letter-spacing: 0.105em;
  text-transform: uppercase;
}

.hedefler {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.25rem;
}

.hedef {
  display: grid;
  justify-items: center;
  gap: 0.4375rem;
  min-width: 0;
  padding: 0.25rem 0;
  color: var(--ikincil);
}

.hedef:disabled {
  opacity: 0.7;
}

.daire {
  display: grid;
  place-items: center;
  width: min(3.125rem, 100%);
  aspect-ratio: 1;
  border-radius: 50%;
  color: var(--marka-glif);
  transition: transform var(--hizli) var(--egri);
}

.hedef:not(:disabled):active .daire {
  transform: scale(0.93);
}

.daire.mesgul {
  animation: nefes 0.9s var(--egri) infinite alternate;
}

.whatsapp {
  background: var(--whatsapp);
}

.instagram {
  background: var(--instagram);
}

.tiktok,
.x {
  border: 1px solid var(--marka-siyah-sinir);
  background: var(--marka-siyah);
}

.facebook {
  background: var(--facebook);
}

.diger {
  border: 1px solid var(--cizgi);
  background: var(--keten);
  color: var(--murekkep);
}

small {
  width: 100%;
  overflow: hidden;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

/* Dar telefonda "WhatsApp" kesilmesin. */
@media (max-width: 384px) {
  .hedefler {
    gap: 0.125rem;
  }

  small {
    padding-inline: 0.0625rem;
    letter-spacing: -0.005em;
  }
}

@keyframes nefes {
  to {
    opacity: 0.55;
  }
}
</style>
