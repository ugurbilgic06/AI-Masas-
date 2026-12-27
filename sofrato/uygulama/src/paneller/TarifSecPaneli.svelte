<script lang="ts">
  // Haftalık menüde bir güne yemek seçer: önce favoriler, sonra dolabına uyanlar, sonra profiline uyan ana yemekler;
  // aramada bütün tarifler. Bir tarif yalnız bir bölümde görünür. Sofra kur'dan açılınca sofraya ekler (en çok 4):
  // favoriler, Özel gün sofrası, ana yemekler ve tatlılar.
  import { t, yerel } from "../dil/dil";
  import { tarihBicimi } from "../dil/bicim";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifSatiri from "../tasarim/bilesenler/TarifSatiri.svelte";
  import { favoriTarifler, geri, icerik, profileUyar, ui } from "../cekirdek/uygulama.svelte";
  import { eslesenler, malzemeler } from "../cekirdek/dolap.svelte";
  import { gunTarifleri, planUi, planaEkle } from "../cekirdek/plan.svelte";
  import { eylemTusuMu } from "../cekirdek/yardimci";
  import { SOFRA_EN_COK, sofraTarifleri, sofraUi, sofrayaEkle } from "../cekirdek/sofra.svelte";
  import { anaYemekMi } from "../icerik/plan";
  import { sadelestir } from "../icerik/kesfet";
  import { desenMi, raftaMi, SERBEST, type Tarif } from "../icerik/tipler";

  const sofraModu = sofraUi.secim;
  const gun = sofraModu ? "" : (planUi.secilenGun ?? "");
  const tarih = gun ? new Date(`${gun}T12:00:00`) : new Date();
  const gunAdi = tarihBicimi({ weekday: "long", day: "numeric", month: "long" })(tarih);
  const secili = $derived(new Set((sofraModu ? sofraTarifleri() : gunTarifleri(gun)).map((p) => p.id)));
  const sofraSayisi = $derived(sofraModu ? sofraTarifleri().length : 0);

  let arama = $state("");
  const sorgu = $derived(sadelestir(arama));

  const favori = $derived(favoriTarifler().filter((p) => p.id !== SERBEST));
  const favoriId = $derived(new Set(favori.map((p) => p.id)));
  const uyanlar = $derived(!sofraModu && malzemeler().length ? eslesenler().filter((e) => anaYemekMi(e.tarif) && !favoriId.has(e.tarif.id)).slice(0, 4) : []);
  // Sofra: Özel gün sofrası ve tatlılar ayrı bölüm (adımsız ya da kendi tarifleri sofraya girmez).
  const sofraUygun = (p: Tarif) => p.id !== SERBEST && !desenMi(p) && p.adimlar.length > 0;
  const ozel = $derived(sofraModu ? icerik.tarifler.filter((p) => sofraUygun(p) && raftaMi(p, "ozel") && !favoriId.has(p.id)) : []);
  const tatlilar = $derived(sofraModu ? icerik.tarifler.filter((p) => sofraUygun(p) && raftaMi(p, "tatli") && !favoriId.has(p.id) && !raftaMi(p, "ozel")) : []);
  const uyanId = $derived(new Set([...favoriId, ...uyanlar.map((e) => e.tarif.id)]));
  const anaYemekler = $derived(
    icerik.tarifler.filter((p) => anaYemekMi(p) && profileUyar(p) && !uyanId.has(p.id) && !(sofraModu && raftaMi(p, "ozel"))),
  );
  const bulunan = $derived(
    sorgu
      ? icerik.tarifler.filter((p) => p.id !== SERBEST && (sadelestir(p.baslik).includes(sorgu) || sadelestir(p.alt ?? "").includes(sorgu))).slice(0, 30)
      : [],
  );

  function sec(p: Tarif) {
    if (sofraModu) {
      // Sofrada çoklu seçim: panel açık kalır, 4. yemekte kapanır.
      if (secili.has(p.id) || !sofrayaEkle(p)) return;
      if (sofraTarifleri().length >= SOFRA_EN_COK) ui.panel = null;
      return;
    }
    if (!gun) return;
    planaEkle(gun, p);
    ui.panel = null;
  }
</script>

{#snippet satir(p: Tarif, bilgi?: string)}
  <TarifSatiri tarif={p} ac={() => sec(p)} boyut={58}>
    {#snippet sag()}
      <span class={["isaret", { secili: secili.has(p.id) }]} aria-hidden="true">
        <Simge ad={secili.has(p.id) ? "tamam" : "arti"} boyut={18} kalinlik={2.2} />
      </span>
    {/snippet}
  </TarifSatiri>
  {#if bilgi}<p class="bilgi">{bilgi}</p>{/if}
{/snippet}

<Yaprak baslik={sofraModu ? t("Sofraya yemek ekle") : t("Yemek seç")} kapat={geri} sabit>
  {#if sofraModu}
    <p class="gun etiket">{t("{0}/{1} yemek seçildi", sofraSayisi, SOFRA_EN_COK)}</p>
  {:else}
    <p class="gun etiket">{gunAdi.charAt(0).toLocaleUpperCase(yerel()) + gunAdi.slice(1)}</p>
  {/if}
  <label class="arama">
    <Simge ad="ara" boyut={19} />
    <input
      bind:value={arama}
      type="search"
      placeholder={t("Tarif ara")}
      aria-label={t("Tarif ara")}
      autocomplete="off"
      enterkeyhint="search"
      onkeydown={(e) => {
        // "Ara" tuşu klavyeyi kapatır, sonuçlar bütün sayfaya yayılır.
        if (eylemTusuMu(e)) e.currentTarget.blur();
      }}
    />
  </label>

  {#if sorgu}
    {#if bulunan.length}
      <ul>{#each bulunan as p (p.id)}<li>{@render satir(p)}</li>{/each}</ul>
    {:else}
      <p class="yok">{t("Bu adla bir tarif bulamadım.")}</p>
    {/if}
  {:else}
    {#if favori.length}
      <h3 class="baslik etiket">{t("Favorilerin")}</h3>
      <ul>{#each favori as p (p.id)}<li>{@render satir(p)}</li>{/each}</ul>
    {/if}
    {#if uyanlar.length}
      <h3 class="baslik etiket">{t("Dolabına uyanlar")}</h3>
      <ul>
        {#each uyanlar as e (e.tarif.id)}
          <li>{@render satir(e.tarif, e.eksik.length ? t("Eksik: {0}", e.eksik.join(", ")) : t("Hepsi var"))}</li>
        {/each}
      </ul>
    {/if}
    {#if ozel.length}
      <h3 class="baslik etiket">{t("Özel gün sofrası")}</h3>
      <ul>{#each ozel as p (p.id)}<li>{@render satir(p)}</li>{/each}</ul>
    {/if}
    <h3 class="baslik etiket">{sofraModu ? t("Ana yemekler") : t("Akşam yemekleri")}</h3>
    <ul>{#each anaYemekler as p (p.id)}<li>{@render satir(p)}</li>{/each}</ul>
    {#if tatlilar.length}
      <h3 class="baslik etiket">{t("Tatlılar")}</h3>
      <ul>{#each tatlilar as p (p.id)}<li>{@render satir(p)}</li>{/each}</ul>
    {/if}
  {/if}
</Yaprak>

<style>
  .gun {
    margin: -4px 0 12px;
  }

  .arama {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--beyaz);
    color: var(--ikincil);
  }

  .arama:focus-within {
    border-color: var(--odak);
    outline: 1px solid var(--odak);
  }

  .arama input {
    width: 100%;
    min-width: 0;
    min-height: 44px;
    padding: 0;
    border: 0;
    outline: none;
    appearance: none;
    background: var(--saydam);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 16px;
  }

  .baslik {
    margin: 20px 0 2px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li + li {
    border-top: 1px solid var(--cizgi);
  }

  .isaret {
    display: grid;
    width: 36px;
    height: 36px;
    place-items: center;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    color: var(--vurgu-yazi);
  }

  .isaret.secili {
    border-color: var(--basari);
    background: var(--basari);
    color: var(--ters);
  }

  .bilgi {
    margin: -6px 0 10px;
    padding-inline-start: 72px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
  }

  .yok {
    margin: 18px 0;
    color: var(--ikincil);
  }
</style>
