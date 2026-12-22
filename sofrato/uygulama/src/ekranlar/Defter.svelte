<script lang="ts">
  // Pişirme defteri: unvan, rozetler ve pişirilenler (aya göre). Hepsi telefonda durur.
  import { t, yerel } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import DefterFoto from "../tasarim/bilesenler/DefterFoto.svelte";
  import { defter, geri, kaydet, kayit, kesfeteGit } from "../cekirdek/uygulama.svelte";
  import { kayitAc, ozet, rozetler, unvanDurumu } from "../cekirdek/defter.svelte";
  import { aylaraBol, kazanilanlar } from "../icerik/defter";

  const o = $derived(ozet());
  const u = $derived(unvanDurumu());
  const rozetListesi = $derived(rozetler());
  const kazanilan = $derived(rozetListesi.filter((r) => r.kazanildi).length);
  const gruplar = $derived(aylaraBol(defter()));
  const ayBicim = new Intl.DateTimeFormat(yerel(), { month: "long", year: "numeric" });
  const gunBicim = new Intl.DateTimeFormat(yerel(), { day: "numeric", month: "short" });

  // Defter açılınca kazanılmış rozetler görülmüş sayılır (Hesap'taki "yeni" işareti söner).
  $effect(() => {
    const k = kazanilanlar(o);
    const gorulen = new Set(kayit.rozet_gorulen ?? []);
    if (k.some((id) => !gorulen.has(id))) {
      kayit.rozet_gorulen = [...new Set([...gorulen, ...k])];
      kaydet();
    }
  });

  const ayAdi = (ay: string) => {
    const [y, a] = ay.split("-").map(Number);
    const s = ayBicim.format(new Date(y, a - 1, 15));
    return s.charAt(0).toLocaleUpperCase(yerel()) + s.slice(1);
  };
</script>

<div class="ekran defter">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Pişirme defteri")}</span>
    <span class="bosluk" aria-hidden="true"></span>
  </header>

  <div class="icerik">
    <section class="unvan" aria-labelledby="unvan-baslik">
      <span class="etiket">{t("Unvanın")}</span>
      <h1 class="h1" id="unvan-baslik">{t(u.ad)}</h1>
      {#if u.sonraki}
        <div class="cubuk" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u.oran * 100)} aria-label={u.kalan}>
          <i style:width="{Math.max(4, Math.round(u.oran * 100))}%"></i>
        </div>
        <p class="kalan">{u.kalan}</p>
      {:else}
        <p class="kalan">{t("Mutfağın ustası oldun. Afiyet olsun!")}</p>
      {/if}
      <dl class="sayilar">
        <div><dt>{t("Tabak")}</dt><dd class="mono">{o.tabak}</dd></div>
        <div><dt>{t("Farklı tarif")}</dt><dd class="mono">{o.farkli}</dd></div>
        <div><dt>{t("Şefle dakika")}</dt><dd class="mono">{o.dk}</dd></div>
        <div><dt>{t("Gün serisi")}</dt><dd class="mono">{o.seri}</dd></div>
      </dl>
    </section>

    <section class="bolum" aria-labelledby="rozet-baslik">
      <div class="bolum-basi">
        <h2 class="h2" id="rozet-baslik">{t("Rozetler")}</h2>
        <span class="etiket mono">{kazanilan}/{rozetListesi.length}</span>
      </div>
      <ul class="rozetler">
        {#each rozetListesi as r (r.rozet.id)}
          <li class={["rozet", { kazanildi: r.kazanildi }]}>
            <span class="rozet-simge" aria-hidden="true">
              <Simge ad={r.kazanildi ? r.rozet.simge : "kilit"} boyut={24} kalinlik={1.9} />
            </span>
            <b>{r.rozet.ad}</b>
            <small>{r.kazanildi ? r.rozet.aciklama : `${r.rozet.aciklama} ${r.deger}/${r.rozet.hedef}`}</small>
          </li>
        {/each}
      </ul>
    </section>

    <section class="bolum" aria-labelledby="kayit-baslik">
      <h2 class="h2" id="kayit-baslik">{t("Pişirdiklerin")}</h2>
      {#if !gruplar.length}
        <div class="bos">
          <Simge ad="defter" boyut={34} kalinlik={1.5} />
          <p>{t("Şefle bir yemeği bitirince burada durur: tarihi, fotoğrafı ve notunla.")}</p>
          <button class="dugme ikincil orta" onclick={() => kesfeteGit()}>{t("Tarif seç")}</button>
        </div>
      {:else}
        {#each gruplar as g (g.ay)}
          <h3 class="ay etiket">{ayAdi(g.ay)}</h3>
          <ul class="kayitlar">
            {#each g.kayitlar as k (k.id)}
              <li>
                <button class="kayit" onclick={() => kayitAc(k.id)}>
                  <span class="foto"><DefterFoto kayit={k} /></span>
                  <span class="metin">
                    <span class="ad uzun-ad">{k.baslik}</span>
                    <span class="meta">
                      {gunBicim.format(new Date(k.zaman))}{#if k.dk} · {t("şefle {0} dk", k.dk)}{/if}
                      {#if k.puan}
                        <span class="yildizlar" aria-label={t("{0} yıldız", k.puan)}>
                          {#each Array(k.puan) as _}<Simge ad="yildiz" boyut={12} kalinlik={2.4} />{/each}
                        </span>
                      {/if}
                    </span>
                    {#if k.not}<span class="not">{k.not}</span>{/if}
                  </span>
                  <Simge ad="sag" boyut={18} />
                </button>
              </li>
            {/each}
          </ul>
        {/each}
      {/if}
    </section>
  </div>
</div>

<style>
  .defter {
    padding-bottom: calc(28px + var(--alt));
  }

  .bosluk {
    width: 44px;
  }

  .geri {
    margin-inline-start: -8px;
  }

  .icerik {
    box-sizing: border-box;
    width: 100%;
    max-width: 640px;
    margin-inline: auto;
    padding: 4px var(--kenar) 0;
  }

  h1,
  h2,
  h3,
  p,
  dl,
  dd {
    margin: 0;
  }

  .unvan {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 20px 20px 18px;
    border-radius: 22px;
    background: var(--vurgu-zemin);
  }

  .unvan .h1 {
    color: var(--vurgu-yazi);
  }

  .cubuk {
    width: 100%;
    height: 8px;
    margin-top: 4px;
    overflow: hidden;
    border-radius: 99px;
    background: color-mix(in srgb, var(--vurgu) 16%, var(--beyaz));
  }

  .cubuk i {
    display: block;
    height: 100%;
    border-radius: 99px;
    background: var(--vurgu);
  }

  .kalan {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
  }

  /* Dört eşit kutu; uzun sözcük kendi kutusunu genişletir, dördü yan yana sığmazsa ikinci satıra iner. */
  .sayilar {
    display: flex;
    flex-wrap: wrap;
    width: 100%;
    gap: 8px;
    margin-top: 8px;
  }

  .sayilar div {
    display: flex;
    flex: 1 1 20%;
    flex-direction: column-reverse;
    justify-content: flex-end;
    gap: 2px;
    min-width: min-content;
    padding: 10px 6px;
    border-radius: 14px;
    background: var(--beyaz);
    text-align: center;
  }

  .sayilar dt {
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 620;
    line-height: 1.25;
    overflow-wrap: break-word;
  }

  .sayilar dd {
    font-size: 22px;
    font-weight: 720;
  }

  .bolum {
    margin-top: 30px;
  }

  .bolum-basi {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .rozetler {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 10px;
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
  }

  .rozet {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 14px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
  }

  .rozet b {
    font-size: 15px;
    line-height: 1.25;
  }

  .rozet small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
  }

  .rozet-simge {
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    border-radius: 50%;
    background: var(--keten);
    color: var(--soluk);
  }

  .rozet.kazanildi {
    border-color: var(--sofra-cizgi);
  }

  .rozet.kazanildi .rozet-simge {
    background: var(--vurgu);
    color: var(--ters);
  }

  .bos {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
    padding: 28px 18px;
    border: 1px dashed var(--soluk);
    border-radius: 18px;
    color: var(--ikincil);
    line-height: 1.45;
    text-align: center;
  }

  .bos > :global(svg) {
    color: var(--vurgu-yazi);
  }

  .ay {
    margin-top: 18px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .kayitlar {
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }

  .kayitlar li + li {
    border-top: 1px solid var(--cizgi);
  }

  .kayit {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 14px;
    padding: 12px 0;
    color: var(--murekkep);
    text-align: start;
  }

  .kayit > :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  .foto {
    position: relative;
    display: block;
    overflow: hidden;
    width: 64px;
    height: 64px;
    flex: 0 0 64px;
    border-radius: 13px;
    background: var(--keten);
  }

  .foto :global(.gorsel) {
    width: 100%;
    height: 100%;
  }

  .metin {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 4px;
  }

  .ad {
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 550;
    line-height: 1.2;
    letter-spacing: -0.025em;
    overflow-wrap: anywhere;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
  }

  .yildizlar {
    display: inline-flex;
    gap: 1px;
    margin-inline-start: 4px;
    vertical-align: -1px;
    color: var(--uyari);
  }

  .yildizlar :global(path) {
    fill: currentColor;
  }

  .not {
    display: -webkit-box;
    overflow: hidden;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
</style>
