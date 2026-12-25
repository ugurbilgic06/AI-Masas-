<script lang="ts">
  // Ayrıntı: ekranda yalnız başlığı durur, dokununca altındaki kâğıt açılır. Uzun açıklamalar buraya konur.
  import type { Snippet } from "svelte";
  import { slide } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { hareketAz } from "../hareket";
  import Simge from "./Simge.svelte";

  let { baslik, children, acik = $bindable(false) }: { baslik: string | Snippet; children: Snippet; acik?: boolean } = $props();
  const no = $props.id();
</script>

<div class={["acilir", { acik }]}>
  <button type="button" class="acilir-dugme" aria-expanded={acik} aria-controls={no} onclick={() => (acik = !acik)}>
    <span class="dolgu">{#if typeof baslik === "string"}{baslik}{:else}{@render baslik()}{/if}</span>
    <span class="ok"><Simge ad="asagi" boyut={18} /></span>
  </button>
  {#if acik}
    <div id={no} class="ic" transition:slide={{ duration: hareketAz() ? 0 : 260, easing: cubicOut }}>{@render children()}</div>
  {/if}
</div>

<style>
.acilir-dugme {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  min-height: 3.25rem;
  padding-block: 0.625rem;
  font-size: 1.0625rem;
  font-weight: 670;
  line-height: 1.3;
}

.acilir-dugme:not(:disabled):active {
  transform: none;
}

.ok {
  flex: none;
  color: var(--ikincil);
  transition: transform 260ms var(--egri);
}

.acik .ok {
  transform: rotate(180deg);
}

.ic {
  padding-bottom: 1rem;
}
</style>
