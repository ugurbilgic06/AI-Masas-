<script lang="ts">
  // Defter kaydının fotoğrafı: telefonda saklanan kare, yoksa tarifin görseli, o da yoksa baş harf.
  import TarifGorsel from "./TarifGorsel.svelte";
  import { foto } from "../../cekirdek/defter.svelte";
  import { tarifBul } from "../../cekirdek/uygulama.svelte";
  import type { DefterKaydi } from "../../icerik/defter";
  import type { Tarif } from "../../icerik/tipler";

  let { kayit, surum = 0 }: { kayit: DefterKaydi; surum?: number } = $props();

  let kare = $state<string | null>(null);
  const tarif = $derived<Tarif>(tarifBul(kayit.tarif) ?? { id: kayit.tarif, baslik: kayit.baslik || "?", alt: "", malzemeler: [], adimlar: [] });

  $effect(() => {
    void surum;
    const id = kayit.id;
    const var_ = kayit.foto;
    kare = null;
    if (!var_) return;
    let iptal = false;
    void foto(id).then((v) => {
      if (!iptal) kare = v;
    });
    return () => {
      iptal = true;
    };
  });
</script>

<TarifGorsel {tarif} {kare} />
