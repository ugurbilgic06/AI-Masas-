<script lang="ts">
  import { t, tn } from "../../cekirdek/dil";
  import { geri } from "../../cekirdek/uygulama.svelte";
  import Simge from "./Simge.svelte";

  let { baslik, sayi, alt }: { baslik: string; sayi: number; alt?: string | null } = $props();
</script>

<header>
  <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" boyut={25} kalinlik={2} /></button>
  <h1>{baslik}</h1>
  <p>{tn(sayi, "{n} proje")}</p>
  {#if alt}<small>{alt}</small>{/if}
</header>

<style>
  header {
    position: relative;
    padding: 4px var(--kenar) 17px;
    text-align: center;
  }

  .geri { position: absolute; left: calc(var(--kenar) - 3px); top: 6px; }
  h1 {
    padding-inline: 47px;
    font-size: clamp(28px, 9.23vw, 36px);
    line-height: 45px;
    letter-spacing: -.8px;
  }

  p { font-size: 16px; line-height: 23px; color: var(--ikincil); }
  small { display: block; margin-top: 4px; font-size: 14px; color: var(--ikincil); }
</style>
