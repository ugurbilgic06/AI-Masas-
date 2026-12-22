<script lang="ts">
  import { t } from "../../dil/dil";
  // Alttan açılan sayfa. Arka plana dokununca veya geri tuşuyla kapanır.
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import Simge from "./Simge.svelte";

  // sabit: boy içerikle değişmez. Arama kutusu olan sayfa sonuçlar azaldıkça kısalıp klavyenin arkasına kaymasın.
  let { baslik, kapat, children, sabit = false }: { baslik: string; kapat: () => void; children: Snippet; sabit?: boolean } = $props();

  const hareketAz = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Yerel dialog: odak içeride kalır, arka plan ekran okuyucuya kapanır.
  function ac(node: HTMLDialogElement) {
    node.showModal();
    return () => node.close();
  }

  // iPhone'da klavye sayfayı kısaltmaz, altını örter. Örtülen pay gövdenin altına boşluk olur: son satır ve düğmeler
  // klavyenin üstüne kadar kayar. Android'de pencere zaten kısalır, pay sıfır çıkar. Pencere sayfanın en üstünden başlar,
  // alt kenarı kendi boyudur; getBoundingClientRect olmaz: iPhone sayfayı klavye için kaydırınca kaymayı ondan da düşer.
  function klavyePayi(node: HTMLDialogElement) {
    const gorunen = window.visualViewport;
    if (!gorunen) return;
    const olc = () => {
      const yazilan = document.activeElement;
      const yaziyor = !!yazilan && node.contains(yazilan) && yazilan.matches("input, textarea") && gorunen.scale < 1.05;
      const ortulen = yaziyor ? node.offsetHeight - gorunen.offsetTop - gorunen.height : 0;
      node.style.setProperty("--klavye", `${Math.max(0, Math.round(ortulen))}px`);
    };
    gorunen.addEventListener("resize", olc);
    gorunen.addEventListener("scroll", olc);
    return () => {
      gorunen.removeEventListener("resize", olc);
      gorunen.removeEventListener("scroll", olc);
    };
  }
</script>

<dialog
  {@attach ac}
  {@attach klavyePayi}
  aria-label={baslik}
  aria-modal="true"
  oncancel={(e) => {
    e.preventDefault();
    kapat();
  }}
>
  <div
    class="perde"
    transition:fade={{ duration: hareketAz ? 0 : 160 }}
    onclick={kapat}
    role="presentation"
  ></div>
  <div
    class={["yaprak", { sabit }]}
    transition:fly={{ y: hareketAz ? 0 : 420, duration: hareketAz ? 0 : 260, easing: cubicOut, opacity: 1 }}
  >
    <header>
      <span class="tutacak" aria-hidden="true"></span>
      <h2 class="h2">{baslik}</h2>
      <button class="ikon-dugme" onclick={kapat} aria-label={t("Kapat")}>
        <Simge ad="kapat" boyut={22} />
      </button>
    </header>
    <div class="govde">
      {@render children()}
    </div>
  </div>
</dialog>

<style>
  dialog {
    position: fixed;
    inset: 0;
    width: 100%;
    max-width: none;
    height: var(--ekran);
    max-height: none;
    margin: 0;
    padding: 0 var(--sag) 0 var(--sol);
    border: 0;
    background: var(--saydam);
    color: var(--murekkep);
    overflow: hidden;
    overscroll-behavior: contain;
  }

  dialog[open] {
    display: grid;
    align-items: end;
    justify-items: center;
  }

  dialog::backdrop {
    background: var(--saydam);
  }

  .perde {
    position: absolute;
    inset: 0;
    background: var(--perde);
    touch-action: none;
  }

  .yaprak {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(100%, 560px);
    max-height: min(calc(var(--ekran) * 0.88), calc(var(--ekran) - var(--ust) - 12px));
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-bottom: 0;
    border-radius: 26px 26px 0 0;
    background: var(--kagit);
    box-sizing: border-box;
  }

  .sabit {
    height: min(calc(var(--ekran) * 0.88), calc(var(--ekran) - var(--ust) - 12px));
  }

  header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 21px var(--kenar) 12px;
    background: var(--kagit);
    border-bottom: 1px solid var(--cizgi);
  }

  .tutacak {
    position: absolute;
    top: 9px;
    left: 50%;
    width: 38px;
    height: 4px;
    border-radius: 4px;
    background: var(--soluk);
    transform: translateX(-50%);
  }

  h2 {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }

  .ikon-dugme {
    flex: none;
    background: var(--keten);
    color: var(--murekkep);
  }

  .ikon-dugme:active {
    background: var(--cizgi);
  }

  .govde {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    --govde-alt: calc(24px + max(var(--alt), var(--klavye, 0px)));
    padding: 20px var(--kenar) var(--govde-alt);
    scroll-padding-block: 16px var(--govde-alt);
    overflow-wrap: anywhere;
  }
</style>
