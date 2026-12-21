<script lang="ts">
  // Çalış (ana sayfa): selam, enstrümanlarım, kaldığın yerden devam, canlı hoca dakikaları, günlük hedef ve seri,
  // ders yolu, akort ve metronom.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { planAdi } from "../cekirdek/magaza";
  import { dersBasligi, enstrumanAdi } from "../icerik/katalog";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  const e = $derived(ui.seciliEnstruman);
  const benim = $derived(ui.kayit.enstrumanlar.map((id) => ui.enstruman(id)).filter((x) => !!x));
  const dersler = $derived(e ? ui.dersleri(e.id) : []);
  const siradaki = $derived(e ? ui.siradakiDers(e.id) : undefined);
  const il = $derived(siradaki ? ui.kayit.ilerleme[siradaki.id] : undefined);
  const yapilan = $derived(il?.tamam.length ?? 0);
  const kalanSn = $derived(ui.durum.kalan_sn);
  const kalanDk = $derived(kalanSn != null ? Math.max(0, Math.floor(kalanSn / 60)) : null);
  const hedefDk = $derived(ui.kayit.ayar.gunluk ?? 10);
  const bugunDk = $derived(Math.floor(ui.bugun / 60));
  const hedefOran = $derived(Math.min(1, bugunDk / hedefDk));
  const bitenDers = $derived(dersler.filter((d) => ui.dersTamamMi(d)).length);

  function selam(): string {
    const s = new Date().getHours();
    return s < 5 ? t("İyi geceler") : s < 12 ? t("Günaydın") : s < 18 ? t("İyi günler") : t("İyi akşamlar");
  }
</script>

<main class="ekran sekmeli calis">
  <div class="sayfa">
    <header class="baslik">
      <div class="dolgu">
        <p class="selam">{selam()}</p>
        <h1 class="h1">{e ? enstrumanAdi(e) : t("Enstrümanını seç")}</h1>
      </div>
      <span class="seri" aria-label={t("{0} gün seri", ui.seri)}><Simge ad="alev" boyut={18} /> <b class="sayi">{ui.seri}</b></span>
    </header>

    {#if benim.length}
      <div class="cipler benim">
        {#each benim as b (b.id)}
          <button type="button" class={["cip", { sec: b.id === e?.id }]} aria-pressed={b.id === e?.id} onclick={() => ui.enstrumanSec(b.id)}>{enstrumanAdi(b)}</button>
        {/each}
        <button type="button" class="cip" onclick={() => ui.sekme("kesfet")}><Simge ad="arti" boyut={16} /> {t("Ekle")}</button>
      </div>
    {/if}

    {#if e && siradaki}
      <section class="devam" style:--renk={`var(--aile-${e.aile}, var(--vurgu))`}>
        <p class="devam-etiket">{yapilan ? t("Kaldığın yerden devam") : t("Sıradaki ders")}</p>
        <div class="devam-ust">
          <EnstrumanRozeti {e} boyut={48} />
          <div class="dolgu">
            <p class="kucuk-ust">{t("Ders {0} · {1} · {2} dk", siradaki.sira, t(siradaki.seviye), siradaki.dk)}</p>
            <h2 class="h3">{dersBasligi(siradaki)}</h2>
          </div>
        </div>
        <div class="cubuk" role="progressbar" aria-valuemin={0} aria-valuemax={siradaki.adimlar.length} aria-valuenow={yapilan} aria-label={t("{0}/{1} alıştırma", yapilan, siradaki.adimlar.length)}>
          <i style:width="{(100 * yapilan) / siradaki.adimlar.length}%"></i>
        </div>
        <p class="kucuk-ust">{yapilan ? t("Adım {0}/{1}", Math.min(yapilan + 1, siradaki.adimlar.length), siradaki.adimlar.length) : t("{0} alıştırma", siradaki.adimlar.length)}</p>
        <div class="devam-dugmeler">
          <button type="button" class="dugme ters" onclick={() => ui.git({ ad: "ders", id: siradaki.id })}><Simge ad="cal" boyut={20} /> {yapilan ? t("Devam et") : t("Derse başla")}</button>
          <button type="button" class="dugme seffaf" onclick={() => ui.git({ ad: "ders", id: siradaki.id, canli: true })}><Simge ad="hoca" boyut={20} /> {t("Hocayla çal")}</button>
        </div>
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

    <div class="ikili">
      <button type="button" class="kart kutu hoca-kutu" onclick={() => ui.git({ ad: "abonelik", ek: ui.aboneMi && kalanDk === 0 })}>
        <span class="kutu-ust"><Simge ad="hoca" boyut={20} /> {t("Canlı hoca")}</span>
        <b class="kutu-sayi sayi">{kalanDk != null ? t("{0} dk", kalanDk) : "–"}</b>
        <small>{kalanDk === 0 ? t("Dakika al") : ui.aboneMi ? t("{0} · bu ay kaldı", planAdi(ui.durum.plan)) : t("kaldı · ücretsiz")}</small>
      </button>
      <div class="kart kutu hedef-kutu">
        <span class="kutu-ust"><Simge ad="saat" boyut={20} /> {t("Bugünkü hedef")}</span>
        <b class="kutu-sayi sayi">{bugunDk}<small>/{hedefDk} {t("dk")}</small></b>
        <span class="cubuk ince" role="progressbar" aria-valuemin={0} aria-valuemax={hedefDk} aria-valuenow={bugunDk} aria-label={t("Bugün {0}/{1} dk", bugunDk, hedefDk)}><i style:width="{hedefOran * 100}%"></i></span>
      </div>
    </div>

    {#if e && dersler.length}
      <section class="bolum">
        <div class="bolum-baslik"><h2 class="h3">{t("Ders yolu")}</h2><span class="kucuk soluk-yazi">{t("{0}/{1} ders bitti", bitenDers, dersler.length)}</span></div>
        <ol class="yol">
          {#each dersler as d (d.id)}
            {const n = $derived(ui.kayit.ilerleme[d.id]?.tamam.length ?? 0)}
            {const bitti = $derived(n >= d.adimlar.length)}
            <li>
              <button type="button" class={["yol-satir", { bitti, siradaki: d.id === siradaki?.id }]} onclick={() => ui.git({ ad: "ders", id: d.id })}>
                <span class="numara" aria-hidden="true">{#if bitti}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{:else}{d.sira}{/if}</span>
                <span class="dolgu"><b>{dersBasligi(d)}</b><small>{bitti ? t("Bitti") : n ? t("{0}/{1} alıştırma", n, d.adimlar.length) : t("{0} dk", d.dk)}</small></span>
                <Simge ad="sag" boyut={18} />
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/if}

    <section class="bolum son">
      <div class="bolum-baslik"><h2 class="h3">{t("Araçlar")}</h2></div>
      <div class="ikili">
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

  .selam {
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 560;
  }

  .seri {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
    min-height: 38px;
    margin-bottom: 4px;
    padding: 4px 12px;
    border-radius: 99px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 16px;
  }

  .seri b {
    color: var(--murekkep);
  }

  .benim {
    margin-top: 14px;
  }

  .devam {
    display: grid;
    gap: 12px;
    margin-top: 16px;
    padding: 18px;
    border-radius: 24px;
    background: var(--vurgu);
    color: var(--ters);
  }

  .devam-etiket {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    opacity: 0.85;
  }

  .devam-ust {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .devam :global(.rozet) {
    background: color-mix(in srgb, var(--ters) 92%, transparent);
  }

  .devam .h3 {
    color: var(--ters);
  }

  .kucuk-ust {
    font-size: 14px;
    opacity: 0.88;
  }

  .cubuk {
    height: 8px;
    overflow: hidden;
    border-radius: 4px;
    background: color-mix(in srgb, var(--ters) 25%, transparent);
  }

  .cubuk i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--ters);
  }

  .devam-dugmeler {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .dugme.ters {
    background: var(--ters);
    color: var(--vurgu-yazi);
  }

  .dugme.seffaf {
    border: 1.5px solid color-mix(in srgb, var(--ters) 55%, transparent);
    background: transparent;
    color: var(--ters);
  }

  .ikili {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 12px;
  }

  .kutu {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 120px;
    padding: 14px 16px;
    color: var(--murekkep);
    text-align: start;
  }

  .kutu-ust {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
  }

  .kutu-sayi {
    font-size: 30px;
    font-weight: 750;
    line-height: 1.05;
  }

  .kutu-sayi small {
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 600;
  }

  .kutu small {
    color: var(--ikincil);
    font-size: 13.5px;
  }

  .hedef-kutu .cubuk {
    display: block;
    margin-top: auto;
    background: var(--keten);
  }

  .hedef-kutu .cubuk i {
    background: var(--basari);
  }

  .yol {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .yol-satir {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 64px;
    padding: 10px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }

  .yol-satir b {
    display: block;
    font-size: 16px;
    font-weight: 650;
  }

  .yol-satir small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 13.5px;
  }

  .numara {
    display: grid;
    flex: none;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 700;
  }

  .siradaki {
    border-color: var(--vurgu);
  }

  .siradaki .numara {
    background: var(--vurgu);
    color: var(--ters);
  }

  .bitti .numara {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .yakinda {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    margin-top: 16px;
    padding: 18px;
  }

  .arac {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 14px 16px;
    color: var(--murekkep);
    text-align: start;
  }

  .arac b {
    font-size: 16px;
    font-weight: 700;
  }

  .arac small {
    color: var(--ikincil);
    font-size: 13.5px;
  }

  .son {
    padding-bottom: 24px;
  }
</style>
