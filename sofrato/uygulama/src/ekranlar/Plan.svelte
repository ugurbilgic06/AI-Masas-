<script lang="ts">
  // Haftalık menü ve alışveriş listesi. Hepsi telefonda durur; "haftayı doldur" katalogdan, dolaba ve profile göre seçer.
  import { t, yerel } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifSatiri from "../tasarim/bilesenler/TarifSatiri.svelte";
  import { git, kaydirmaYeri } from "../cekirdek/uygulama.svelte";
  import { sofraOzeti, sofrayaGit } from "../cekirdek/sofra.svelte";
  import {
    SAATLER,
    alinanlariDolabaKoy,
    bildirimAc,
    bildirimAcik,
    bildirimKapat,
    bildirimMumkun,
    bildirimSaati,
    bugun,
    elleEkle,
    elleSil,
    gunTarifleri,
    gunler,
    haftayiDoldurEylem,
    haftayiTemizle,
    isaretle,
    liste,
    listeTarifleri,
    listeyiPaylas,
    planUi,
    plandanCikar,
    saatDegistir,
    saatYaz,
    tarifSec,
  } from "../cekirdek/plan.svelte";
  import { gunAnahtari } from "../icerik/defter";
  import { EN_COK_GUNLUK } from "../icerik/plan";
  import { REYON_SIRASI, reyonAdi } from "../icerik/alisveris";
  import { marketAc, seciliMarket } from "../cekirdek/market.svelte";

  const gunBicim = $derived(new Intl.DateTimeFormat(yerel(), { weekday: "long" }));
  const tarihBicim = $derived(new Intl.DateTimeFormat(yerel(), { day: "numeric", month: "short" }));

  const haftaGunleri = $derived(gunler(planUi.hafta));
  const bugunAnahtari = $derived(bugun());
  const aralik = $derived(
    (() => {
      const [a, b] = [haftaGunleri[0], haftaGunleri[6]];
      try {
        return new Intl.DateTimeFormat(yerel(), { day: "numeric", month: "short" }).formatRange(a, b);
      } catch {
        return `${tarihBicim.format(a)} – ${tarihBicim.format(b)}`;
      }
    })(),
  );
  const doluGunVar = $derived(haftaGunleri.some((g) => gunAnahtari(g) >= bugunAnahtari && gunTarifleri(gunAnahtari(g)).length > 0));
  const satirlar = $derived(liste());
  const kalanSayisi = $derived(satirlar.filter((k) => !k.alindi).length);
  const alinanSayisi = $derived(satirlar.filter((k) => k.alindi).length);
  const listeTarifSayisi = $derived(listeTarifleri().length);
  const market = $derived(seciliMarket());

  let temizleOnay = $state(false);
  let elleYazi = $state("");

  function temizle() {
    if (!temizleOnay) {
      temizleOnay = true;
      window.setTimeout(() => (temizleOnay = false), 3500);
      return;
    }
    temizleOnay = false;
    haftayiTemizle();
  }

  function elleGonder(e: SubmitEvent) {
    e.preventDefault();
    if (elleEkle(elleYazi)) elleYazi = "";
  }

  async function bildirimDegistir() {
    if (bildirimAcik()) bildirimKapat();
    else await bildirimAc();
  }

  const ilkHarfBuyuk = (s: string) => s.charAt(0).toLocaleUpperCase(yerel()) + s.slice(1);
</script>

<div class="ekran plan" {@attach kaydirmaYeri("plan")}>
  <div class="icerik">
    <header class="baslik-alani">
      <h1 class="h1">{t("Haftalık menü")}</h1>
      <p class="aciklama">{t("Akşam yemeklerini planla, dolabında olmayanlar alışveriş listene düşsün.")}</p>
    </header>

    <div class="ust-denetim">
      <div class="hafta-secici">
        <button class="ikon-dugme" disabled={planUi.hafta === 0} onclick={() => (planUi.hafta = 0)} aria-label={t("Bu hafta")}>
          <Simge ad="geri" />
        </button>
        <span class="hafta-adi">
          <b>{planUi.hafta === 0 ? t("Bu hafta") : t("Gelecek hafta")}</b>
          <span class="etiket">{aralik}</span>
        </span>
        <button class="ikon-dugme" disabled={planUi.hafta === 1} onclick={() => (planUi.hafta = 1)} aria-label={t("Gelecek hafta")}>
          <Simge ad="ileri" />
        </button>
      </div>

      <span class="segment bolumler" role="tablist" aria-label={t("Bölüm")}>
        <button role="tab" aria-selected={planUi.bolum === "menu"} class={{ sec: planUi.bolum === "menu" }} onclick={() => (planUi.bolum = "menu")}>{t("Menü")}</button>
        <button role="tab" aria-selected={planUi.bolum === "liste"} class={{ sec: planUi.bolum === "liste" }} onclick={() => (planUi.bolum = "liste")}>
          {t("Alışveriş")}{#if kalanSayisi > 0}<span class="sayac mono">{kalanSayisi}</span>{/if}
        </button>
      </span>
    </div>

    {#if planUi.bolum === "menu"}
      <div class="eylemler">
        <button class="dugme ikincil orta doldur" onclick={haftayiDoldurEylem}>
          <Simge ad="karistir" boyut={20} />{t("Haftayı doldur")}
        </button>
        {#if doluGunVar}
          <button class={["bag", "temizle", { onay: temizleOnay }]} onclick={temizle}>{temizleOnay ? t("Emin misin?") : t("Temizle")}</button>
        {/if}
      </div>

      <ol class="gunler">
        {#each haftaGunleri as g (gunAnahtari(g))}
          {const a = $derived(gunAnahtari(g))}
          {const yemekler = $derived(gunTarifleri(a))}
          {const gecmis = $derived(a < bugunAnahtari)}
          <li class={["gun", { bugun: a === bugunAnahtari, gecmis }]}>
            <div class="gun-basi">
              <span class="gun-adi">{ilkHarfBuyuk(gunBicim.format(g))}</span>
              <span class="etiket">{tarihBicim.format(g)}</span>
              {#if a === bugunAnahtari}<span class="bugun-etiketi">{t("Bugün")}</span>{/if}
            </div>
            {#each yemekler as p (p.id)}
              <TarifSatiri tarif={p} ac={() => git("tarif", p)} boyut={64}>
                {#snippet sag()}
                  {#if !gecmis}
                    <button class="ikon-dugme cikar" onclick={() => plandanCikar(a, p.id)} aria-label={t("Menüden çıkar: {0}", p.baslik)}>
                      <Simge ad="kapat" boyut={18} />
                    </button>
                  {/if}
                {/snippet}
              </TarifSatiri>
            {/each}
            {#if !gecmis && yemekler.length < EN_COK_GUNLUK}
              <button class={["ekle", { bos: !yemekler.length }]} onclick={() => tarifSec(a)}>
                <Simge ad="arti" boyut={18} />{yemekler.length ? t("Bir yemek daha") : t("Yemek ekle")}
              </button>
            {:else if gecmis && !yemekler.length}
              <span class="bos-gun etiket">{t("Plan yoktu")}</span>
            {/if}
          </li>
        {/each}
      </ol>

      <section class="sofra-kur grup">
        <button class="satir" onclick={sofrayaGit}>
          <Simge ad="tabak" boyut={22} />
          <span class="dolgu">
            {t("Sofra kur")}
            <small>{sofraOzeti()}</small>
          </span>
          <Simge ad="sag" boyut={18} />
        </button>
      </section>

      {#if bildirimMumkun()}
        <section class="hatirlatma grup">
          <button class="satir" role="switch" aria-checked={bildirimAcik()} onclick={bildirimDegistir}>
            <Simge ad="zil" boyut={22} />
            <span class="dolgu">
              {t("Akşam yemeği hatırlatması")}
              <small>{bildirimAcik() ? t("Her gün {0} civarında menündeki yemeği hatırlatırım; boş günde şef öneri hazırlar.", saatYaz(bildirimSaati())) : t("Her akşamüstü menündeki yemeği ya da dolabına göre bir öneriyi hatırlatırım.")}</small>
            </span>
            <span class={["anahtar", { acik: bildirimAcik() }]} aria-hidden="true"><i></i></span>
          </button>
          {#if bildirimAcik()}
            <div class="saat-secimi">
              <span class="segment" role="radiogroup" aria-label={t("Hatırlatma saati")}>
                {#each SAATLER as dk (dk)}
                  <button role="radio" aria-checked={bildirimSaati() === dk} class={{ sec: bildirimSaati() === dk }} onclick={() => saatDegistir(dk)}>{saatYaz(dk)}</button>
                {/each}
              </span>
            </div>
          {/if}
        </section>
      {/if}
    {:else}
      <section class="liste" aria-label={t("Alışveriş listesi")}>
        {#if satirlar.length === 0}
          <div class="bos-liste">
            <Simge ad="sepet" boyut={34} kalinlik={1.5} />
            <p>
              {listeTarifSayisi === 0
                ? t("Menüne yemek ekle; dolabında olmayan malzemeler burada toplanır.")
                : t("Menüdeki yemekler için her şey dolabında. Afiyet olsun!")}
            </p>
          </div>
        {:else}
          <p class="liste-ozet etiket">
            {listeTarifSayisi > 0 ? t("{0} yemek için", listeTarifSayisi) : ""}{listeTarifSayisi > 0 ? " · " : ""}{t("{0} kalem", kalanSayisi)}
          </p>
          {#each REYON_SIRASI as r (r)}
            {const grup = $derived(satirlar.filter((k) => k.reyon === r))}
            {#if grup.length}
              <h2 class="reyon etiket">{reyonAdi(r)}</h2>
              <ul class="kalemler">
                {#each grup as k (k.anahtar)}
                  <li class={["kalem", { alindi: k.alindi }]}>
                    <button class="isaret" role="checkbox" aria-checked={k.alindi} onclick={() => isaretle(k.anahtar)}>
                      <span class="kutu" aria-hidden="true">{#if k.alindi}<Simge ad="tamam" boyut={16} kalinlik={2.6} />{/if}</span>
                      <span class="kalem-metin">
                        <span class="kalem-adi">{k.ad}{#if k.miktar}<span class="miktar">{" · " + k.miktar}</span>{/if}</span>
                        {#if k.tarifler.length}<small>{k.tarifler.join(", ")}</small>{/if}
                      </span>
                    </button>
                    {#if k.elle}
                      <button class="ikon-dugme" onclick={() => elleSil(k.anahtar)} aria-label={t("Listeden sil: {0}", k.ad)}><Simge ad="kapat" boyut={17} /></button>
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
          {/each}
        {/if}

        <form class="elle" onsubmit={elleGonder}>
          <input bind:value={elleYazi} type="text" maxlength="40" placeholder={t("Listeye ekle: limon, peçete…")} aria-label={t("Listeye ekle")} enterkeyhint="done" autocomplete="off" />
          <button class="ikon-dugme" type="submit" disabled={!elleYazi.trim()} aria-label={t("Ekle")}><Simge ad="arti" /></button>
        </form>

        {#if satirlar.length}
          <div class="liste-eylemleri">
            {#if market && kalanSayisi > 0}
              <button class="dugme" onclick={() => marketAc("plan")}><Simge ad="sepet" boyut={20} />{t("{0} ile al", market.ad)}</button>
            {/if}
            <button class={["dugme", { ikincil: !!market && kalanSayisi > 0 }]} onclick={listeyiPaylas} disabled={kalanSayisi === 0}><Simge ad="paylas" boyut={20} />{t("Listeyi paylaş")}</button>
            {#if alinanSayisi > 0}
              <button class="dugme ikincil" onclick={alinanlariDolabaKoy}><Simge ad="dolap" boyut={20} />{t("Alınanları dolaba koy ({0})", alinanSayisi)}</button>
            {/if}
          </div>
        {/if}
      </section>
    {/if}
  </div>
</div>

<style>
  .plan {
    padding-bottom: calc(var(--menu) + 24px);
  }

  .icerik {
    box-sizing: border-box;
    width: 100%;
    max-width: 640px;
    margin-inline: auto;
    padding: 20px var(--kenar) 0;
  }

  h1,
  h2,
  p {
    margin: 0;
  }

  .aciklama {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .ust-denetim {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 18px;
  }

  .hafta-secici {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 4px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
  }

  .hafta-adi {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    text-align: center;
  }

  .hafta-adi b {
    font-size: 16px;
    font-weight: 720;
  }

  .bolumler {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .bolumler button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
  }

  .sayac {
    display: inline-grid;
    min-width: 20px;
    height: 20px;
    padding-inline: 5px;
    box-sizing: border-box;
    place-items: center;
    border-radius: 10px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 11px;
    font-weight: 780;
  }

  .eylemler {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 18px;
  }

  .doldur {
    min-height: 48px;
    padding: 10px 16px;
    border-radius: 99px;
    font-size: 15px;
  }

  .temizle.onay {
    color: var(--tehlike);
  }

  .gunler {
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
  }

  .gun {
    padding: 14px 0 10px;
    border-top: 1px solid var(--cizgi);
  }

  .gun.bugun {
    margin-inline: calc(-1 * 14px);
    padding-inline: 14px;
    border: 1px solid var(--vurgu);
    border-radius: 18px;
    background: var(--beyaz);
  }

  .gun.bugun + .gun {
    border-top: 0;
  }

  .gun.gecmis {
    opacity: 0.62;
  }

  .gun-basi {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .gun-adi {
    font-size: 16px;
    font-weight: 720;
  }

  .bugun-etiketi {
    margin-inline-start: auto;
    padding: 3px 9px;
    border-radius: 99px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 12px;
    font-weight: 720;
  }

  .ekle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    margin-top: 4px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 650;
  }

  .ekle.bos {
    width: 100%;
    margin-top: 10px;
    padding: 12px 14px;
    box-sizing: border-box;
    border: 1px dashed var(--soluk);
    border-radius: 14px;
  }

  .bos-gun {
    display: block;
    margin-top: 6px;
  }

  .cikar {
    color: var(--ikincil);
  }

  .hatirlatma,
  .sofra-kur {
    margin-block-start: 26px;
  }

  .sofra-kur .satir {
    min-block-size: 64px;
    padding: 14px 16px;
    border-block-end: 0;
  }

  .sofra-kur .satir > :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  .sofra-kur .satir > :global(svg:first-child) {
    color: var(--vurgu-yazi);
  }

  .hatirlatma .satir {
    min-height: 64px;
    padding: 14px 16px;
    border-bottom: 0;
  }

  .hatirlatma .satir > :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }

  .saat-secimi {
    padding: 0 12px 14px;
  }

  .saat-secimi .segment {
    display: grid;
    width: 100%;
    box-sizing: border-box;
    grid-template-columns: repeat(4, 1fr);
  }

  .saat-secimi .segment button {
    min-width: 0;
    padding-inline: 4px;
  }

  .liste {
    margin-top: 18px;
  }

  .bos-liste {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 34px 18px;
    border: 1px dashed var(--soluk);
    border-radius: 18px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
    text-align: center;
  }

  .bos-liste > :global(svg) {
    color: var(--vurgu-yazi);
  }

  .liste-ozet {
    margin-bottom: 4px;
  }

  .reyon {
    margin-top: 18px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .kalemler {
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }

  .kalem {
    display: flex;
    align-items: center;
    gap: 4px;
    border-bottom: 1px solid var(--cizgi);
  }

  .isaret {
    display: flex;
    min-width: 0;
    min-height: 54px;
    flex: 1;
    align-items: center;
    gap: 13px;
    padding: 9px 0;
    color: var(--murekkep);
    text-align: start;
  }

  .kutu {
    display: grid;
    width: 24px;
    height: 24px;
    flex: none;
    box-sizing: border-box;
    place-items: center;
    border: 1.6px solid var(--kontrol-cizgi);
    border-radius: 7px;
    background: var(--beyaz);
    color: var(--ters);
  }

  .alindi .kutu {
    border-color: var(--basari);
    background: var(--basari);
  }

  .kalem-metin {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 2px;
  }

  .kalem-adi {
    font-size: 16px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .miktar {
    color: var(--ikincil);
    font-weight: 500;
  }

  .kalem-metin small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .alindi .kalem-adi {
    color: var(--ikincil);
    text-decoration: line-through;
    text-decoration-thickness: 1px;
  }

  .elle {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 16px;
    padding: 4px 6px 4px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
  }

  .elle:focus-within {
    border-color: var(--odak);
    outline: 1px solid var(--odak);
    outline-offset: 1px;
  }

  .elle input {
    width: 100%;
    min-width: 0;
    min-height: 44px;
    flex: 1;
    padding: 0;
    border: 0;
    outline: none;
    background: var(--saydam);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 16px;
  }

  .elle input::placeholder {
    color: var(--ikincil);
    opacity: 1;
  }

  .liste-eylemleri {
    display: grid;
    gap: 10px;
    margin-top: 20px;
  }
</style>
