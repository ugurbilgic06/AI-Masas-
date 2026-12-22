<script lang="ts">
  // Sofra kur: 2-4 yemek, servis günü ve saati, kişi sayısı; tek zaman çizelgesi, birleşik alışveriş listesi ve
  // "Şefle sofrayı yönet". Tasarım: GPT-6.3 Astra (tur 6), Claude denetimi.
  import { onMount } from "svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifSatiri from "../tasarim/bilesenler/TarifSatiri.svelte";
  import { t } from "../dil/dil";
  import { tarihBicimi } from "../dil/bicim";
  import { geri, git, kaydirmaYeri } from "../cekirdek/uygulama.svelte";
  import { okurkenAcik } from "../cekirdek/platform";
  import { saatDakika } from "../cekirdek/yardimci";
  import { REYON_SIRASI, reyonAdi } from "../icerik/alisveris";
  import { marketAc, seciliMarket } from "../cekirdek/market.svelte";
  import {
    SOFRA_EN_AZ,
    SOFRA_EN_COK,
    sofraTarifleri,
    yemekEkle,
    sofradanCikar,
    sofraOnerileri,
    oneriEkle,
    servisGunu,
    servisGunuSec,
    servisZamani,
    servisKaydir,
    kisi,
    kisiDegistir,
    sofraPlani,
    hazirlikBaslar,
    planSuresiDk,
    sureYazi,
    yetisir,
    sofraListesi,
    sofraIsaretle,
    sofraListesiniPaylas,
    sofraBaslat,
    sofraTemizle,
  } from "../cekirdek/sofra.svelte";

  const KISI_EN_AZ = 1;
  const KISI_EN_COK = 12;

  let temizlemeOnayi = $state(false);
  let paylasiliyor = $state(false);

  const yemekler = $derived(sofraTarifleri());
  const sayi = $derived(yemekler.length);
  const yeterli = $derived(sayi >= SOFRA_EN_AZ);
  const dolu = $derived(sayi >= SOFRA_EN_COK);
  const oneriler = $derived(yeterli ? [] : sofraOnerileri());

  const seciliGun = $derived(servisGunu());
  const servis = $derived(servisZamani());
  const kisiSayisi = $derived(kisi());

  /** Bugünden başlayan 7 gün: Bugün, Yarın, sonra kısa gün adı. */
  const gunler = $derived.by(() => {
    const bicim = tarihBicimi({ weekday: "short" });
    const bugun = new Date();
    bugun.setHours(12, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const tarih = new Date(bugun);
      tarih.setDate(bugun.getDate() + i);
      return { deger: i, ad: i === 0 ? t("Bugün") : i === 1 ? t("Yarın") : bicim(tarih) };
    });
  });

  const plan = $derived(sofraPlani());
  const baslangic = $derived(hazirlikBaslar());
  const toplamSure = $derived(planSuresiDk());
  const zamanUygun = $derived(yetisir());

  const liste = $derived(sofraListesi());
  const market = $derived(seciliMarket());
  const alinacak = $derived(liste.filter((k) => !k.alindi).length);
  const reyonlar = $derived(
    REYON_SIRASI.map((reyon) => ({ reyon, kalemler: liste.filter((kalem) => kalem.reyon === reyon) })).filter((grup) => grup.kalemler.length > 0),
  );

  // Zaman çizelgesi yemekler ocaktayken de okunur.
  onMount(okurkenAcik);

  // "Emin misin?" 4 saniye sonra kendiliğinden "Temizle"ye döner.
  $effect(() => {
    if (!temizlemeOnayi) return;
    const zamanlayici = setTimeout(() => (temizlemeOnayi = false), 4000);
    return () => clearTimeout(zamanlayici);
  });

  function temizle() {
    if (!temizlemeOnayi) {
      temizlemeOnayi = true;
      return;
    }
    temizlemeOnayi = false;
    sofraTemizle();
  }

  async function paylas() {
    if (paylasiliyor) return;
    paylasiliyor = true;
    try {
      await sofraListesiniPaylas();
    } finally {
      paylasiliyor = false;
    }
  }
</script>

<div class="ekran sofra-ekrani" {@attach kaydirmaYeri("sofra")}>
  <header class="ust-cubuk">
    <button type="button" class="ikon-dugme" aria-label={t("Geri")} onclick={() => geri()}>
      <Simge ad="geri" boyut={24} kalinlik={1.8} />
    </button>

    {#if sayi > 0}
      <button type="button" class={["bag", "temizle", { onay: temizlemeOnayi }]} onclick={temizle} aria-live="polite">
        {temizlemeOnayi ? t("Emin misin?") : t("Temizle")}
      </button>
    {/if}
  </header>

  <main class="icerik">
    <div class="giris">
      <h1 class="h1">{t("Sofra kur")}</h1>
      <p class="aciklama">
        {t("Misafir, yılbaşı ya da bayram: 2-4 yemek seç, servis saatini söyle. Şef hepsini aynı saate yetiştirir.")}
      </p>
    </div>

    <section aria-labelledby="sofra-yemekler">
      <div class="bolum-basligi">
        <h2 class="h2" id="sofra-yemekler">{t("Yemekler")}</h2>
        <span class={["sayac", "mono", { tamam: yeterli }]} aria-live="polite"><bdi>{sayi}/{SOFRA_EN_COK}</bdi></span>
      </div>

      {#if sayi > 0}
        <div class="grup yemekler">
          {#each yemekler as p (p.id)}
            <div class="yemek">
              <TarifSatiri tarif={p} boyut={64} ac={() => git("tarif", p)}>
                {#snippet sag()}
                  <button
                    type="button"
                    class="ikon-dugme cikar"
                    aria-label={t("Sofradan çıkar: {0}", p.baslik)}
                    onclick={() => {
                      temizlemeOnayi = false;
                      sofradanCikar(p.id);
                    }}
                  >
                    <Simge ad="kapat" boyut={19} kalinlik={1.8} />
                  </button>
                {/snippet}
              </TarifSatiri>
            </div>
          {/each}
        </div>
      {/if}

      {#if !dolu}
        <button
          type="button"
          class="ekle"
          onclick={() => {
            temizlemeOnayi = false;
            yemekEkle();
          }}
        >
          <Simge ad="arti" boyut={21} kalinlik={2} />
          <span>{sayi === 0 ? t("Yemek ekle") : t("Bir yemek daha")}</span>
        </button>
      {:else}
        <p class="etiket ipucu">{t("En çok 4 yemek.")}</p>
      {/if}

      {#if !yeterli}
        <p class="etiket ipucu">{t("En az 2 yemek seç.")}</p>

        {#if oneriler.length > 0}
          <div class="oneriler">
            <h3 class="etiket oneriler-basligi">{t("Öneriler")}</h3>
            <div class="oneri-kumesi">
              {#each oneriler as p (p.id)}
                <button
                  type="button"
                  class="oneri"
                  style:--tarif={p.renk || "var(--vurgu)"}
                  aria-label={t("Sofraya ekle: {0}", p.baslik)}
                  onclick={() => {
                    temizlemeOnayi = false;
                    oneriEkle(p);
                  }}
                >
                  <span class="renk-noktasi" aria-hidden="true"></span>
                  <span class="oneri-adi">{p.baslik}</span>
                  <span class="oneri-arti" aria-hidden="true"><Simge ad="arti" boyut={16} kalinlik={2} /></span>
                </button>
              {/each}
            </div>
          </div>
        {/if}
      {/if}
    </section>

    <section aria-labelledby="sofra-servis">
      <div class="bolum-basligi">
        <h2 class="h2" id="sofra-servis">{t("Servis")}</h2>
      </div>

      <div class="gunler" role="radiogroup" aria-label={t("Servis günü")}>
        {#each gunler as gun (gun.deger)}
          <label class={["gun", { secili: seciliGun === gun.deger }]}>
            <input type="radio" name="sofra-servis-gunu" value={gun.deger} checked={seciliGun === gun.deger} onchange={() => servisGunuSec(gun.deger)} />
            <span>{gun.ad}</span>
          </label>
        {/each}
      </div>

      <div class="grup servis-karti">
        <div class="ayar">
          <div class="ayar-basligi">
            <span class="ayar-simgesi" aria-hidden="true"><Simge ad="saat" boyut={20} kalinlik={1.8} /></span>
            <span id="sofra-servis-saati">{t("Servis saati")}</span>
          </div>
          <div class="adimlayici" role="group" aria-labelledby="sofra-servis-saati">
            <button type="button" class="ikon-dugme ayar-dugmesi" aria-label={t("15 dakika erken")} onclick={() => servisKaydir(-15)}>
              <Simge ad="eksi" boyut={20} kalinlik={2} />
            </button>
            <output class="mono ayar-degeri servis-saati" aria-live="polite"><bdi>{saatDakika(servis)}</bdi></output>
            <button type="button" class="ikon-dugme ayar-dugmesi" aria-label={t("15 dakika geç")} onclick={() => servisKaydir(15)}>
              <Simge ad="arti" boyut={20} kalinlik={2} />
            </button>
          </div>
        </div>

        <div class="ayar">
          <div class="ayar-basligi">
            <span class="ayar-simgesi" aria-hidden="true"><Simge ad="tabak" boyut={20} kalinlik={1.8} /></span>
            <span id="sofra-kisi">{t("Kaç kişi?")}</span>
          </div>
          <div class="adimlayici" role="group" aria-labelledby="sofra-kisi">
            <button
              type="button"
              class="ikon-dugme ayar-dugmesi"
              aria-label={t("Kişi sayısını azalt")}
              disabled={kisiSayisi <= KISI_EN_AZ}
              onclick={() => kisiDegistir(-1)}
            >
              <Simge ad="eksi" boyut={20} kalinlik={2} />
            </button>
            <output class="mono ayar-degeri kisi-degeri" aria-live="polite">{t("{0} kişi", kisiSayisi)}</output>
            <button
              type="button"
              class="ikon-dugme ayar-dugmesi"
              aria-label={t("Kişi sayısını artır")}
              disabled={kisiSayisi >= KISI_EN_COK}
              onclick={() => kisiDegistir(1)}
            >
              <Simge ad="arti" boyut={20} kalinlik={2} />
            </button>
          </div>
        </div>
      </div>
    </section>

    {#if plan.length > 0}
      <section aria-labelledby="sofra-zaman">
        <div class="bolum-basligi">
          <h2 class="h2" id="sofra-zaman">{t("Zaman çizelgesi")}</h2>
        </div>

        {#if baslangic}
          <div class="ozet" aria-live="polite">
            <div class="ozet-baslangic">
              <span class="ozet-etiket">{t("Hazırlığa başla")}</span>
              <time class="mono baslangic-saati" datetime={baslangic.toISOString()}><bdi>{saatDakika(baslangic)}</bdi></time>
            </div>
            <div class="toplam-sure">
              <Simge ad="zamanlayici" boyut={19} kalinlik={1.8} />
              <span class="mono">{t("Toplam {0}", sureYazi(toplamSure))}</span>
            </div>
          </div>
        {/if}

        {#if !zamanUygun}
          <div class="uyari" role="status">
            <span class="uyari-simgesi" aria-hidden="true"><Simge ad="uyari" boyut={21} kalinlik={1.8} /></span>
            <p>{t("Bu saate yetişmez. Servis saatini ileri al ya da bir yemek çıkar.")}</p>
          </div>
        {/if}

        <ol class="cizelge">
          {#each plan as { anahtar, saat, tarif: p, baslik, aktifDk, bekleDk } (anahtar)}
            <li class="adim" style:--tarif={p.renk || "var(--vurgu)"}>
              <time class="mono adim-saati" datetime={saat.toISOString()}><bdi>{saatDakika(saat)}</bdi></time>
              <span class="ray" aria-hidden="true"><span class="adim-noktasi"></span></span>
              <div class="adim-icerigi">
                <p class="adim-tarifi">{p.baslik}</p>
                <h3 class="adim-basligi">{baslik}</h3>
                <div class="sureler">
                  <span class="sure mono">
                    <Simge ad="kasik" boyut={15} kalinlik={1.8} />
                    {t("{0} dk", aktifDk)}
                  </span>
                  {#if bekleDk > 0}
                    <span class="sure bekleme mono">
                      <Simge ad="saat" boyut={15} kalinlik={1.8} />
                      {t("{0} dk bekler", bekleDk)}
                    </span>
                  {/if}
                </div>
              </div>
            </li>
          {/each}

          <li class="adim servis-isareti">
            <time class="mono adim-saati" datetime={servis.toISOString()}><bdi>{saatDakika(servis)}</bdi></time>
            <span class="ray" aria-hidden="true">
              <span class="servis-noktasi"><Simge ad="tabak" boyut={17} kalinlik={1.8} /></span>
            </span>
            <div class="adim-icerigi">
              <h3 class="h3">{t("Servis")}</h3>
            </div>
          </li>
        </ol>
      </section>

      <section aria-labelledby="sofra-alisveris">
        <div class="bolum-basligi">
          <h2 class="h2" id="sofra-alisveris">{t("Alışveriş listesi")}</h2>
          <span class="etiket mono kalem-sayisi">{t("{0} kalem", liste.length)}</span>
        </div>

        {#if liste.length > 0}
          <div class="grup alisveris">
            {#each reyonlar as grup (grup.reyon)}
              <div class="reyon-grubu">
                <h3 class="reyon etiket">{reyonAdi(grup.reyon)}</h3>
                <ul class="kalemler">
                  {#each grup.kalemler as kalem (kalem.anahtar)}
                    <li class={["kalem", { alindi: kalem.alindi }]}>
                      <button type="button" class="isaret" role="checkbox" aria-checked={kalem.alindi} onclick={() => sofraIsaretle(kalem.anahtar)}>
                        <span class="kutu" aria-hidden="true">
                          {#if kalem.alindi}<Simge ad="tamam" boyut={15} kalinlik={2.4} />{/if}
                        </span>
                        <span class="kalem-bilgisi">
                          <span class="kalem-adi">{kalem.ad}{#if kalem.miktar}<span class="miktar mono">{" · " + kalem.miktar}</span>{/if}</span>
                          {#if kalem.tarifler.length > 0}<small>{kalem.tarifler.join(", ")}</small>{/if}
                        </span>
                      </button>
                    </li>
                  {/each}
                </ul>
              </div>
            {/each}
          </div>
        {:else}
          <div class="grup liste-bos">
            <span class="bos-simgesi" aria-hidden="true"><Simge ad="tamam" boyut={21} kalinlik={2} /></span>
            <p>{t("Bu yemekler için her şey dolabında.")}</p>
          </div>
        {/if}

        {#if market && alinacak > 0}
          <button type="button" class="dugme market-al" onclick={() => marketAc("sofra")}>
            <Simge ad="sepet" boyut={21} kalinlik={1.8} />
            <span>{t("{0} ile al", market.ad)}</span>
          </button>
        {/if}
        <button type="button" class="dugme ikincil paylas" disabled={paylasiliyor || liste.length === 0} aria-busy={paylasiliyor} onclick={paylas}>
          <Simge ad="paylas" boyut={21} kalinlik={1.8} />
          <span>{t("Listeyi paylaş")}</span>
        </button>
      </section>
    {/if}
  </main>

  <footer class="alt-alan sofra-alt">
    <button type="button" class="dugme baslat" disabled={!yeterli} onclick={() => yeterli && sofraBaslat()}>
      <Simge ad="sef" boyut={24} kalinlik={1.8} />
      <span>{t("Şefle sofrayı yönet")}</span>
    </button>
    <p class="etiket alt-aciklama">{t("Şef adımları bu sıraya göre söyler, zamanlayıcıları kurar.")}</p>
  </footer>
</div>

<style>
  .sofra-ekrani {
    display: flex;
    flex-direction: column;
    color: var(--murekkep);
    font-family: var(--govde);
    scroll-padding-block-end: calc(148px + var(--alt));
  }

  .sofra-ekrani > .ust-cubuk,
  .icerik,
  .sofra-alt {
    flex-shrink: 0;
  }

  .sofra-ekrani :where(h1, h2, h3, p, ol, ul) {
    margin: 0;
  }

  .sofra-ekrani :is(h1, h2, h3, p, button, small, output) {
    overflow-wrap: anywhere;
  }

  .sofra-ekrani button {
    cursor: pointer;
  }

  .sofra-ekrani button:disabled {
    cursor: default;
  }

  .sofra-ekrani button:focus-visible,
  .gun:has(input:focus-visible) {
    outline: 2px solid var(--odak);
    outline-offset: 3px;
  }

  .sofra-ekrani .ikon-dugme {
    flex: 0 0 44px;
    min-inline-size: 44px;
    min-block-size: 44px;
  }

  .temizle {
    color: var(--ikincil);
    font-size: 14px;
    min-block-size: 44px;
  }

  .temizle.onay {
    color: var(--tehlike);
    font-weight: 700;
  }

  .icerik {
    flex-grow: 1;
    min-inline-size: 0;
    padding-inline: var(--kenar);
    padding-block: 4px 32px;
  }

  .giris {
    padding-block-end: 28px;
  }

  .giris .h1 {
    font-family: var(--baslik);
    line-height: 1.12;
    text-wrap: balance;
  }

  .giris .aciklama {
    margin-block-start: 10px;
    max-inline-size: 44ch;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.5;
    text-wrap: pretty;
  }

  .icerik section + section {
    margin-block-start: 32px;
  }

  .bolum-basligi {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    margin-block-end: 14px;
  }

  .bolum-basligi .h2 {
    min-inline-size: 0;
    font-family: var(--baslik);
    line-height: 1.2;
  }

  .sayac {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 5px 11px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
  }

  .sayac.tamam {
    border-color: var(--saydam);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .sofra-ekrani .grup {
    border: 1px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
  }

  .yemekler {
    padding-inline: 14px 8px;
  }

  .yemek {
    min-inline-size: 0;
    padding-block: 4px;
  }

  .yemek + .yemek {
    border-block-start: 1px solid var(--cizgi);
  }

  .cikar {
    color: var(--ikincil);
  }

  .ekle {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    inline-size: 100%;
    min-block-size: 58px;
    padding: 13px 16px;
    border: 1px dashed var(--kontrol-cizgi);
    border-radius: 18px;
    background: var(--saydam);
    color: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 16px;
    font-weight: 650;
    line-height: 1.3;
    text-align: center;
  }

  .yemekler + .ekle {
    margin-block-start: 12px;
  }

  .ekle:active,
  .oneri:active,
  .ayar-dugmesi:not(:disabled):active {
    background: var(--vurgu-zemin);
  }

  .ipucu {
    margin-block-start: 9px;
    line-height: 1.4;
  }

  .oneriler {
    margin-block-start: 20px;
  }

  .oneriler-basligi {
    margin-block-end: 9px;
    font-family: var(--govde);
    font-weight: 600;
  }

  .oneri-kumesi {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .oneri {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-inline-size: 100%;
    min-block-size: 44px;
    padding-block: 9px;
    padding-inline: 13px 11px;
    border: 1px solid var(--cizgi);
    border-radius: 22px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 14px;
    font-weight: 550;
    line-height: 1.3;
    text-align: start;
  }

  .oneri-adi {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .renk-noktasi,
  .adim-noktasi {
    display: block;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--tarif);
  }

  .renk-noktasi {
    inline-size: 9px;
    block-size: 9px;
  }

  .oneri-arti,
  .ayar-simgesi,
  .uyari-simgesi {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  .oneri-arti {
    color: var(--vurgu-yazi);
  }

  .gunler {
    display: flex;
    align-items: stretch;
    gap: 8px;
    margin-inline: calc(-1 * var(--kenar));
    margin-block: -5px 9px;
    padding-inline: var(--kenar);
    padding-block: 5px;
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    scroll-padding-inline: var(--kenar);
    scrollbar-width: none;
  }

  .gunler::-webkit-scrollbar {
    display: none;
  }

  .gun {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    min-inline-size: 44px;
    max-inline-size: 80%;
    min-block-size: 44px;
    padding: 10px 17px;
    border: 1px solid var(--cizgi);
    border-radius: 24px;
    background: var(--beyaz);
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 550;
    line-height: 1.3;
    text-align: center;
    overflow-wrap: anywhere;
    cursor: pointer;
  }

  .gun input {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .gun.secili {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-weight: 700;
  }

  .servis-karti {
    padding-inline: 16px;
  }

  .ayar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    min-block-size: 78px;
    padding-block: 13px;
  }

  .ayar + .ayar {
    border-block-start: 1px solid var(--cizgi);
  }

  /* Taban genişlik en uzun sözcük kadardır: sayaçla yan yana sığmazsa sayaç alt satıra iner, sözcük bölünmez. */
  .ayar-basligi {
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 9px;
    inline-size: min-content;
    min-inline-size: 0;
    font-size: 15px;
    font-weight: 550;
    line-height: 1.35;
    overflow-wrap: break-word;
  }

  .ayar-simgesi {
    flex: none;
    color: var(--ikincil);
  }

  .adimlayici {
    display: grid;
    flex: 1 1 11rem;
    grid-template-columns: 44px minmax(max-content, 1fr) 44px;
    align-items: center;
    gap: 6px;
    min-inline-size: min-content;
    max-inline-size: 16rem;
    margin-inline-start: auto;
  }

  .ayar-dugmesi {
    border: 1px solid var(--cizgi);
    background: var(--keten);
    color: var(--murekkep);
  }

  .ayar-dugmesi:disabled {
    color: var(--soluk);
    background: var(--saydam);
  }

  .ayar-degeri {
    min-inline-size: 0;
    color: var(--murekkep);
    font-weight: 650;
    line-height: 1.2;
    text-align: center;
    white-space: nowrap;
  }

  .servis-saati {
    font-size: 24px;
  }

  .kisi-degeri {
    font-size: 17px;
  }

  .ozet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 20px;
    border: 1px solid var(--sofra-cizgi);
    border-radius: 22px;
    background: var(--sofra);
    color: var(--porselen);
  }

  .ozet-baslangic {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-inline-size: 0;
  }

  .ozet-etiket {
    font-size: 14px;
    font-weight: 550;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .baslangic-saati {
    display: block;
    font-size: clamp(34px, calc(var(--en) * .1), 44px);
    font-weight: 600;
    line-height: 1.05;
    overflow-wrap: anywhere;
  }

  .toplam-sure {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    max-inline-size: 100%;
    padding: 9px 12px;
    border: 1px solid var(--sofra-cizgi);
    border-radius: 16px;
    background: color-mix(in srgb, var(--porselen) 10%, var(--saydam));
    font-size: 14px;
    font-weight: 550;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .uyari {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-block-start: 12px;
    padding: 14px 16px;
    border: 1px solid color-mix(in srgb, var(--uyari) 24%, var(--saydam));
    border-radius: 16px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
    font-weight: 550;
    line-height: 1.45;
  }

  .uyari-simgesi {
    margin-block-start: 1px;
  }

  .cizelge {
    display: grid;
    grid-template-columns: minmax(min-content, max-content) 28px minmax(0, 1fr);
    column-gap: 12px;
    margin-block-start: 24px;
    padding: 0;
    list-style: none;
  }

  .adim {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: stretch;
  }

  .adim-saati {
    padding-block-start: 1px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    text-align: end;
  }

  .ray {
    position: relative;
    display: flex;
    justify-content: center;
    align-self: stretch;
  }

  .ray::before {
    position: absolute;
    inset-block: 0;
    inset-inline-start: calc(50% - 1px);
    inline-size: 2px;
    background: var(--cizgi);
    content: "";
  }

  .adim:first-child .ray::before {
    inset-block-start: 10px;
  }

  .adim-noktasi {
    position: relative;
    z-index: 1;
    inline-size: 12px;
    block-size: 12px;
    margin-block-start: 5px;
    outline: 4px solid var(--kagit);
  }

  .adim-icerigi {
    min-inline-size: 0;
    padding-block-end: 26px;
  }

  .adim-tarifi {
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 650;
    line-height: 21px;
  }

  .adim-basligi {
    margin-block-start: 3px;
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 17px;
    font-weight: 550;
    line-height: 1.35;
  }

  .sureler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-block-start: 9px;
  }

  .sure {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-inline-size: 100%;
    padding: 5px 9px;
    border-radius: 9px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .sure.bekleme {
    border: 1px solid var(--cizgi);
    padding: 4px 8px;
    background: var(--saydam);
  }

  .servis-isareti {
    align-items: center;
  }

  .servis-isareti .adim-saati {
    padding-block-start: 0;
    color: var(--vurgu-yazi);
    font-weight: 700;
  }

  .servis-isareti .ray {
    align-items: center;
  }

  .servis-isareti .ray::before {
    inset-block-end: 50%;
  }

  .servis-noktasi {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 28px;
    block-size: 28px;
    border-radius: 50%;
    background: var(--vurgu);
    color: var(--ters);
    outline: 4px solid var(--kagit);
  }

  .servis-isareti .adim-icerigi {
    padding-block-end: 0;
  }

  .servis-isareti .h3 {
    font-family: var(--baslik);
    line-height: 1.3;
  }

  .kalem-sayisi {
    overflow-wrap: anywhere;
  }

  .alisveris {
    padding-inline: 16px;
    padding-block: 4px;
  }

  .reyon-grubu + .reyon-grubu {
    border-block-start: 1px solid var(--cizgi);
  }

  .reyon {
    padding-block: 16px 5px;
    color: var(--ikincil);
    font-family: var(--govde);
    font-weight: 650;
    line-height: 1.35;
  }

  .kalemler {
    padding: 0;
    list-style: none;
  }

  .kalem + .kalem {
    border-block-start: 1px solid var(--cizgi);
  }

  .isaret {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    inline-size: 100%;
    min-block-size: 60px;
    padding: 13px 0;
    border: 0;
    border-radius: 8px;
    background: var(--saydam);
    color: var(--murekkep);
    font-family: var(--govde);
    text-align: start;
  }

  .kutu {
    display: inline-flex;
    flex: 0 0 22px;
    align-items: center;
    justify-content: center;
    inline-size: 22px;
    block-size: 22px;
    margin-block-start: 1px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 7px;
    background: var(--beyaz);
  }

  .kalem-bilgisi {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 3px;
    min-inline-size: 0;
  }

  .kalem-adi {
    font-size: 16px;
    font-weight: 550;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .miktar {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 500;
  }

  .kalem-bilgisi small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
  }

  .alindi .kutu {
    border-color: var(--basari);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .alindi .kalem-adi {
    color: var(--ikincil);
    text-decoration: line-through;
    text-decoration-thickness: 1px;
  }

  .liste-bos {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 20px 16px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .bos-simgesi {
    display: inline-flex;
    flex: 0 0 36px;
    align-items: center;
    justify-content: center;
    block-size: 36px;
    border-radius: 50%;
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .paylas,
  .market-al {
    margin-block-start: 14px;
  }

  .market-al + .paylas {
    margin-block-start: 10px;
  }

  .sofra-alt {
    position: sticky;
    z-index: 3;
    inset-block-end: 0;
    margin-block-start: auto;
    background: var(--kagit);
  }

  .sofra-ekrani .dugme {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-block-size: 58px;
    block-size: auto;
    padding-block: 14px;
    line-height: 1.3;
    white-space: normal;
  }

  .sofra-ekrani .dugme > span {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .baslat:disabled,
  .paylas:disabled {
    border-color: var(--cizgi);
    background: var(--keten);
    color: var(--soluk);
    opacity: 1;
  }

  .alt-aciklama {
    margin-block-start: 9px;
    color: var(--ikincil);
    line-height: 1.4;
    text-align: center;
    text-wrap: pretty;
  }

  @media (max-width: 360px) {
    .servis-karti {
      padding-inline: 13px;
    }

    .ayar {
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
    }

    .ayar-basligi {
      inline-size: auto;
    }

    .adimlayici {
      flex-basis: auto;
      max-inline-size: none;
      margin-inline-start: 0;
    }

    .cizelge {
      column-gap: 8px;
    }

    .ozet {
      padding: 17px;
    }
  }

  @supports not (grid-template-columns: subgrid) {
    .cizelge {
      display: flex;
      flex-direction: column;
    }

    .adim {
      grid-template-columns: 5.5ch 28px minmax(0, 1fr);
      column-gap: 12px;
    }
  }
</style>
