<script lang="ts">
  // Çalış: seçili enstrümanın kaldığı ders, ders yolu, seri ve araçlar.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { dersBasligi, enstrumanAdi } from "../icerik/katalog";
  import { dk } from "../cekirdek/yardimci";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  const e = $derived(ui.seciliEnstruman);
  const benim = $derived(ui.kayit.enstrumanlar.map((id) => ui.enstruman(id)).filter((x) => !!x));
  const dersler = $derived(e ? ui.dersleri(e.id) : []);
  const siradaki = $derived(e ? ui.siradakiDers(e.id) : undefined);
  const il = $derived(siradaki ? ui.kayit.ilerleme[siradaki.id] : undefined);
  const yapilan = $derived(il?.tamam.length ?? 0);
  const kalanHoca = $derived(ui.durum.kalan_sn);
</script>

<main class="ekran sekmeli">
  <div class="sayfa">
    <header class="baslik">
      <div class="dolgu">
        <p class="etiket">{t("Çalış")}</p>
        <h1 class="h1">{e ? enstrumanAdi(e) : t("Enstrümanını seç")}</h1>
      </div>
      <div class="sayilar" aria-label={t("{0} gün seri, bugün {1}", ui.seri, dk(ui.bugun))}>
        <span class="sayi-kutu"><Simge ad="alev" boyut={18} /> <b class="sayi">{ui.seri}</b></span>
        <span class="sayi-kutu"><Simge ad="saat" boyut={18} /> <b class="sayi">{Math.floor(ui.bugun / 60)}</b><small>{t("dk")}</small></span>
      </div>
    </header>

    {#if benim.length}
      <div class="cipler benim">
        {#each benim as b (b.id)}
          <button type="button" class={["cip", { sec: b.id === e?.id }]} onclick={() => ui.enstrumanSec(b.id)}>{enstrumanAdi(b)}</button>
        {/each}
        <button type="button" class="cip" onclick={() => ui.sekme("kesfet")}><Simge ad="arti" boyut={16} /> {t("Ekle")}</button>
      </div>
    {/if}

    {#if e && siradaki}
      <section class="kart devam">
        <div class="devam-ust">
          <EnstrumanRozeti {e} boyut={44} />
          <div class="dolgu">
            <p class="etiket">{t("Ders {0} · {1} · {2} dk", siradaki.sira, t(siradaki.seviye), siradaki.dk)}</p>
            <h2 class="h3">{dersBasligi(siradaki)}</h2>
          </div>
        </div>
        <div class="cubuk" role="progressbar" aria-valuemin={0} aria-valuemax={siradaki.adimlar.length} aria-valuenow={yapilan} aria-label={t("{0}/{1} alıştırma", yapilan, siradaki.adimlar.length)}>
          <i style:width="{(100 * yapilan) / siradaki.adimlar.length}%"></i>
        </div>
        <p class="kucuk soluk-yazi">{yapilan ? t("{0}/{1} alıştırma bitti", yapilan, siradaki.adimlar.length) : t("{0} alıştırma", siradaki.adimlar.length)}</p>
        <div class="devam-dugmeler">
          <button type="button" class="dugme" onclick={() => ui.git({ ad: "ders", id: siradaki.id })}><Simge ad="cal" boyut={20} /> {yapilan ? t("Devam et") : t("Derse başla")}</button>
          <button type="button" class="dugme ikincil" onclick={() => ui.git({ ad: "ders", id: siradaki.id, canli: true })}><Simge ad="hoca" boyut={20} /> {t("Canlı hocayla çal")}</button>
        </div>
        {#if kalanHoca != null}<p class="kucuk soluk-yazi hak">{t("Canlı hoca hakkın: {0}", dk(kalanHoca))}</p>{/if}
      </section>

      <section class="bolum">
        <div class="bolum-baslik"><h2 class="h3">{t("Dersler")}</h2><span class="kucuk soluk-yazi">{t("{0} ders", dersler.length)}</span></div>
        <ol class="grup">
          {#each dersler as d (d.id)}
            {const n = $derived(ui.kayit.ilerleme[d.id]?.tamam.length ?? 0)}
            {const bitti = $derived(n >= d.adimlar.length)}
            <li>
              <button type="button" class="satir ders-satiri" onclick={() => ui.git({ ad: "ders", id: d.id })}>
                <span class={["numara", { bitti, siradaki: d.id === siradaki.id }]} aria-hidden="true">{#if bitti}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{:else}{d.sira}{/if}</span>
                <span class="dolgu">{dersBasligi(d)}<small>{bitti ? t("Bitti") : n ? t("{0}/{1} alıştırma", n, d.adimlar.length) : t("{0} dk", d.dk)}</small></span>
                <Simge ad="sag" boyut={18} />
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {:else if e}
      <section class="kart yakinda">
        <EnstrumanRozeti {e} boyut={56} />
        <h2 class="h3">{e.katman === "baslangic" ? t("Dersleri yakında") : t("Bu enstrümanla tanış")}</h2>
        <p class="soluk-yazi">{t("Canlı hoca bu enstrümanın tarihini, sesini ve nasıl çalındığını anlatır; sorularını yanıtlar.")}</p>
        <button type="button" class="dugme" onclick={() => ui.git({ ad: "enstruman", id: e.id })}>{t("Enstrümana bak")}</button>
      </section>
    {:else}
      <section class="kart yakinda">
        <p class="soluk-yazi">{t("Önce bir enstrüman seç.")}</p>
        <button type="button" class="dugme" onclick={() => ui.sekme("kesfet")}>{t("Enstrümanları keşfet")}</button>
      </section>
    {/if}

    <section class="bolum">
      <div class="bolum-baslik"><h2 class="h3">{t("Araçlar")}</h2></div>
      <div class="araclar">
        <button type="button" class="kart arac" onclick={() => ui.git({ ad: "araclar", sekme: "akort", enst: e?.id })}><Simge ad="akort" boyut={26} /><b>{t("Akort et")}</b><small>{t("Telefon dinler, ibre gösterir")}</small></button>
        <button type="button" class="kart arac" onclick={() => ui.git({ ad: "araclar", sekme: "metronom" })}><Simge ad="metronom" boyut={26} /><b>{t("Metronom")}</b><small>{t("Tempo tut, dokunarak ayarla")}</small></button>
      </div>
    </section>
  </div>
</main>

<style>
  .baslik {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    padding-top: 22px;
  }

  .sayilar {
    display: flex;
    flex: none;
    gap: 6px;
    padding-bottom: 6px;
  }

  .sayi-kutu {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 36px;
    padding: 4px 10px;
    border-radius: 99px;
    background: var(--pirinc-zemin);
    color: var(--pirinc);
    font-size: 15px;
  }

  .sayi-kutu b {
    color: var(--murekkep);
  }

  .sayi-kutu small {
    color: var(--ikincil);
    font-size: 12px;
  }

  .benim {
    margin-top: 14px;
  }

  .devam {
    display: grid;
    gap: 12px;
    margin-top: 16px;
    padding: 16px;
  }

  .devam-ust {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .cubuk {
    height: 6px;
    overflow: hidden;
    border-radius: 99px;
    background: var(--keten);
  }

  .cubuk i {
    display: block;
    height: 100%;
    border-radius: 99px;
    background: var(--vurgu);
  }

  .devam-dugmeler {
    display: grid;
    gap: 8px;
  }

  .hak {
    text-align: center;
  }

  .ders-satiri {
    gap: 12px;
  }

  .numara {
    display: grid;
    flex: none;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 680;
  }

  .numara.siradaki {
    border-color: var(--vurgu);
    color: var(--vurgu-yazi);
  }

  .numara.bitti {
    border-color: var(--basari);
    background: var(--basari);
    color: var(--ters);
  }

  .yakinda {
    display: grid;
    justify-items: start;
    gap: 12px;
    margin-top: 16px;
    padding: 18px;
  }

  .araclar {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .arac {
    display: grid;
    justify-items: start;
    gap: 4px;
    padding: 14px;
    color: var(--murekkep);
    text-align: start;
  }

  .arac :global(svg) {
    color: var(--vurgu-yazi);
    margin-bottom: 4px;
  }

  .arac small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
  }
</style>
