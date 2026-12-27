<script lang="ts">
  // Haftalık menü ve alışveriş listesi. Hepsi telefonda durur; "haftayı doldur" katalogdan, dolaba ve profile göre seçer.
  import { t, yerel } from "../dil/dil";
  import { gunAraligi, tarihBicimi } from "../dil/bicim";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifSatiri from "../tasarim/bilesenler/TarifSatiri.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import AltMenu from "../tasarim/bilesenler/AltMenu.svelte";
  import { sefBul } from "../icerik/sefler";
  import { git, kayit, kaydirmaYeri } from "../cekirdek/uygulama.svelte";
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

  const sef = $derived(sefBul(kayit.ayar.sef));
  const kisaGun = tarihBicimi({ weekday: "short" });
  const tarihBicim = tarihBicimi({ day: "numeric", month: "long", weekday: "long" });

  const haftaGunleri = $derived(gunler(planUi.hafta));
  const bugunAnahtari = $derived(bugun());
  // Şeritte cihazın hafta sırası, listede varsa önce bugün.
  const siraliGunler = $derived([
    ...haftaGunleri.filter((g) => gunAnahtari(g) === bugunAnahtari),
    ...haftaGunleri.filter((g) => gunAnahtari(g) !== bugunAnahtari),
  ]);
  const aralik = $derived(gunAraligi(haftaGunleri[0], haftaGunleri[6], "long"));
  const doluGunVar = $derived(haftaGunleri.some((g) => gunAnahtari(g) >= bugunAnahtari && gunTarifleri(gunAnahtari(g)).length > 0));
  const satirlar = $derived(liste());
  const kalanSayisi = $derived(satirlar.filter((k) => !k.alindi).length);
  const alinanSayisi = $derived(satirlar.filter((k) => k.alindi).length);
  const listeTarifSayisi = $derived(listeTarifleri().length);
  const market = $derived(seciliMarket());

  let temizleOnay = $state(false);
  let elleYazi = $state("");

  function haftaSec(hafta: number) {
    temizleOnay = false;
    planUi.hafta = hafta;
  }

  function gunuGoster(anahtar: string) {
    const satir = document.getElementById("gun-" + anahtar);
    satir?.focus({ preventScroll: true });
    satir?.scrollIntoView({ block: "start" });
  }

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
  <header class="baslik-alani">
    <h1 class="h1">{t("Haftalık menü")}</h1>
    <p class="aciklama">{t("Akşam yemeklerini planla, dolabında olmayanlar alışveriş listene düşsün.")}</p>
  </header>
  <AltMenu aktif="plan" />

  <div class="icerik">
    <div class="ust-denetim">
      <div class="hafta-secici">
        <button class="ikon-dugme" disabled={planUi.hafta === 0} onclick={() => haftaSec(0)} aria-label={t("Bu hafta")}>
          <Simge ad="geri" />
        </button>
        <span class="hafta-adi" aria-live="polite">
          <b>{planUi.hafta === 0 ? t("Bu hafta") : t("Gelecek hafta")}</b>
          <small>{aralik}</small>
        </span>
        <button class="ikon-dugme" disabled={planUi.hafta === 1} onclick={() => haftaSec(1)} aria-label={t("Gelecek hafta")}>
          <Simge ad="ileri" />
        </button>
      </div>

      <span class="segment bolumler" role="tablist" aria-label={t("Bölüm")}>
        <button role="tab" aria-selected={planUi.bolum === "menu"} class={{ sec: planUi.bolum === "menu" }} onclick={() => (planUi.bolum = "menu")}>{t("Menü")}</button>
        <button role="tab" aria-selected={planUi.bolum === "liste"} class={{ sec: planUi.bolum === "liste" }} onclick={() => (planUi.bolum = "liste")}>
          {t("Alışveriş")}{#if kalanSayisi > 0}{" ("}{kalanSayisi}){/if}
        </button>
      </span>
    </div>

    {#if planUi.bolum === "menu"}
      <div class="eylemler">
        <button class="dugme orta doldur" onclick={haftayiDoldurEylem}>
          <SefYuzu {sef} kemer boyut={38} />{t("Haftayı doldur")}
        </button>
        {#if doluGunVar}
          <button class={["bag", "temizle", { onay: temizleOnay }]} onclick={temizle}>
            <Simge ad="sil" boyut={21} />{temizleOnay ? t("Emin misin?") : t("Temizle")}
          </button>
        {/if}
      </div>

      <div class="gun-seridi" role="group" aria-label={aralik}>
        {#each haftaGunleri as g (gunAnahtari(g))}
          {const a = $derived(gunAnahtari(g))}
          <button aria-current={a === bugunAnahtari ? "date" : undefined} aria-label={tarihBicim(g)}
            aria-controls="gun-{a}" onclick={() => gunuGoster(a)}>
            <span>{ilkHarfBuyuk(kisaGun(g))}</span>
            <b>{g.getDate().toLocaleString(yerel())}</b>
          </button>
        {/each}
      </div>

      <ol class="gunler">
        {#each siraliGunler as g (gunAnahtari(g))}
          {const a = $derived(gunAnahtari(g))}
          {const yemekler = $derived(gunTarifleri(a))}
          {const gecmis = $derived(a < bugunAnahtari)}
          <li id="gun-{a}" tabindex="-1" class={["gun", { bugun: a === bugunAnahtari, gecmis }]}>
            <div class="gun-basi">
              <h2>{#if a === bugunAnahtari}{t("Bugün")}{", "}{/if}{ilkHarfBuyuk(tarihBicim(g))}</h2>
              {#if gecmis && !yemekler.length}<span class="bos-gun">{t("Plan yoktu")}</span>{/if}
            </div>
            {#each yemekler as p (p.id)}
              <TarifSatiri tarif={p} ac={() => git("tarif", p)} boyut={gecmis ? 51 : a === bugunAnahtari ? 82 : 68}>
                {#snippet bilgi()}
                  {#if p.sure_dk || p.seviye}
                    <span class="tarif-bilgisi">
                      {#if p.sure_dk}<span><Simge ad="saat" boyut={15} />{t("{0} dk", p.sure_dk)}</span>{/if}
                      {#if p.seviye}<span>{t(p.seviye)}</span>{/if}
                    </span>
                  {/if}
                  <span class="ok"><Simge ad="sag" boyut={17} /></span>
                {/snippet}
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
              <button class="ekle" onclick={() => tarifSec(a)}>
                <Simge ad="arti" boyut={20} />{yemekler.length ? t("Bir yemek daha") : t("Yemek ekle")}
              </button>
            {/if}
          </li>
        {/each}
      </ol>

      <section class="sofra-kur">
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
        <section class="hatirlatma">
          <button class="satir" role="switch" aria-checked={bildirimAcik()} onclick={bildirimDegistir}>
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
        {#if satirlar.length}
          <div class="liste-ozet">
            <Simge ad="sepet" boyut={30} kalinlik={2.25} />
            <div class="dolgu">
              <div class="ozet-metin" aria-live="polite">
                <h2>{listeTarifSayisi ? t("{0} yemek için", listeTarifSayisi) : t("Alışveriş")}</h2>
                <span>{t("{0} kalem kaldı", kalanSayisi)}</span>
              </div>
              <progress max={satirlar.length} value={alinanSayisi} aria-label={t("Alışveriş listesi")}
                aria-valuetext={alinanSayisi + " / " + t("{0} kalem", satirlar.length)}></progress>
            </div>
          </div>
        {/if}

        <form class="elle" onsubmit={elleGonder}>
          <input bind:value={elleYazi} type="text" maxlength="40" placeholder={t("Listeye ekle")}
            title={t("Listeye ekle: limon, peçete…")} aria-label={t("Listeye ekle")} enterkeyhint="done" autocomplete="off" />
          <button class="ikon-dugme" type="submit" disabled={!elleYazi.trim()} aria-label={t("Ekle")}><Simge ad="arti" /></button>
        </form>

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
          {#each REYON_SIRASI as r (r)}
            {const grup = $derived(satirlar.filter((k) => k.reyon === r))}
            {#if grup.length}
              <h2 class="reyon">{reyonAdi(r)}</h2>
              <ul class="kalemler">
                {#each grup as k (k.anahtar)}
                  <li class={["kalem", { alindi: k.alindi }]}>
                    <button class="isaret" role="checkbox" aria-checked={k.alindi} onclick={() => isaretle(k.anahtar)}>
                      <span class="kutu" aria-hidden="true">{#if k.alindi}<Simge ad="tamam" boyut={16} kalinlik={2.6} />{/if}</span>
                      <span class="kalem-metin">
                        <span class="kalem-adi"><span class="urun">{k.ad}</span>{#if k.miktar}<span class="miktar"><span class="okuyucu">{" · "}</span>{k.miktar}</span>{/if}</span>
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

          <div class="liste-eylemleri">
            {#if market && kalanSayisi > 0}
              <button class="dugme" onclick={() => marketAc("plan")}><Simge ad="sepet" boyut={20} />{t("{0} ile al", market.ad)}</button>
            {/if}
            <button class={["dugme", { ince: !!market && kalanSayisi > 0 }]} onclick={listeyiPaylas} disabled={kalanSayisi === 0}><Simge ad="paylas" boyut={20} />{t("Listeyi paylaş")}</button>
            {#if alinanSayisi > 0}
              <button class="satir" onclick={alinanlariDolabaKoy}>
                <Simge ad="dolap" boyut={22} />
                <span class="dolgu">{t("Alınanları dolaba koy ({0})", alinanSayisi)}</span>
                <Simge ad="sag" boyut={18} />
              </button>
            {/if}
          </div>
        {/if}
      </section>
    {/if}
  </div>
</div>

<style>
  .plan {
    padding-bottom: calc(var(--alt) + 32px);
    overflow-wrap: anywhere;
  }

  .baslik-alani {
    padding: 23px var(--kenar) 17px;
    background: var(--menu-zemin);
    color: var(--ters);
  }

  .baslik-alani .h1 {
    color: inherit;
    font-size: 36px;
  }

  .aciklama {
    margin-top: 8px;
    font-size: 15px;
    font-weight: 540;
    line-height: 1.42;
  }

  .icerik {
    max-width: 640px;
    margin-inline: auto;
    padding: 15px var(--kenar) 0;
  }

  .hafta-secici,
  .eylemler,
  .gun-basi,
  .ozet-metin {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .hafta-secici button:enabled,
  .cikar {
    background: var(--keten);
    color: var(--vurgu-yazi);
  }

  .hafta-secici button:disabled {
    color: var(--ikincil);
    opacity: 1;
  }

  .hafta-adi {
    min-width: 0;
    text-align: center;
  }

  .hafta-adi b {
    display: block;
    font: 650 24px/1.1 var(--baslik);
    letter-spacing: -.5px;
  }

  .hafta-adi small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.42;
  }

  .bolumler {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-block: 13px;
  }

  .eylemler {
    flex-wrap: wrap;
    padding-block: 8px;
  }

  .doldur {
    min-height: 54px;
    padding: 10px 14px;
    gap: 7px;
    border: 0;
    color: var(--vurgu-yazi);
    background: var(--sef-satiri);
    font-size: 16px;
  }

  .doldur :global(.yuz) {
    border-radius: 50% 50% 10px 10px;
  }

  .temizle {
    text-decoration: none;
    font-weight: 720;
  }

  .temizle.onay {
    color: var(--tehlike);
  }

  .gun-seridi {
    display: grid;
    grid-template-columns: repeat(7, minmax(44px, 1fr));
    gap: 2px;
    margin: 13px -6px 7px;
    padding-inline: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .gun-seridi button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 55px;
    padding-block: 7px;
    border-radius: 13px;
    background: var(--keten);
    font-size: 14px;
    font-weight: 620;
    line-height: 1.22;
  }

  .gun-seridi button:focus-visible {
    outline-offset: -3px;
  }

  .gun-seridi b {
    font: 680 20px/1.02 var(--baslik);
  }

  .gun-seridi [aria-current] {
    background: var(--marka);
    color: var(--ters);
  }

  .gun {
    padding-block: 14px;
  }

  .gun + .gun,
  .kalem + .kalem {
    border-top: 2px solid var(--cizgi);
  }

  .gun-basi {
    flex-wrap: wrap;
  }

  .gun-basi h2 {
    margin-block: 3px;
    font: 700 17px/1.35 var(--govde);
  }

  .gecmis h2 {
    font-size: 16px;
  }

  .bugun h2 {
    color: var(--vurgu-yazi);
    font: 680 22px/1.15 var(--baslik);
    letter-spacing: -.8px;
  }

  .gun :global(.tarif-satiri) {
    gap: 5px;
  }

  .gun :global(.tarif-satiri .ac) {
    position: relative;
    gap: 10px;
    padding-block: 8px;
    padding-inline-end: 22px;
  }

  .gun.bugun :global(.tarif-satiri .resim) {
    height: 72px;
  }

  .gun :global(.tarif-satiri .ad) {
    font-size: 18px;
  }

  .tarif-bilgisi,
  .tarif-bilgisi span {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .tarif-bilgisi {
    flex-wrap: wrap;
    gap: 4px 11px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 660;
    line-height: 1.22;
  }

  .ok,
  .tarif-bilgisi :global(svg) {
    color: var(--vurgu-yazi);
  }

  .ok {
    position: absolute;
    inset-inline-end: 0;
    top: 50%;
    transform: translateY(-50%);
  }

  .ekle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 720;
  }

  .bos-gun {
    color: var(--ikincil);
    font-size: 15px;
  }

  .hatirlatma,
  .sofra-kur {
    margin-top: 26px;
  }

  .satir {
    display: flex;
    width: 100%;
    gap: 13px;
    align-items: center;
    min-height: 60px;
    padding: 11px 0;
    border-bottom: 0;
    font-size: 17px;
    font-weight: 750;
    line-height: 1.22;
    text-align: start;
  }

  .satir :global(svg),
  .bos-liste > :global(svg) {
    color: var(--vurgu-yazi);
  }

  .satir small {
    font-size: 15px;
    font-weight: 510;
    line-height: 1.42;
  }

  .saat-secimi .segment {
    display: grid;
    margin-top: 12px;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .saat-secimi .segment button {
    min-width: 0;
    padding-inline: 3px;
  }

  .bos-liste {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 34px 18px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
    text-align: center;
  }

  .liste-ozet {
    display: flex;
    align-items: center;
    gap: 13px;
    padding: 16px;
    margin-bottom: 13px;
    border-radius: 16px;
    background: var(--sef-satiri);
  }

  .liste-ozet > :global(svg) {
    color: var(--vurgu-yazi);
  }

  .ozet-metin {
    flex-wrap: wrap;
    margin-bottom: 10px;
    font-size: 14px;
    font-weight: 720;
  }

  .liste h2 {
    font: 690 21px/1.06 var(--baslik);
    letter-spacing: -.9px;
  }

  progress {
    display: block;
    width: 100%;
    height: 8px;
    border: 0;
    border-radius: 6px;
    overflow: hidden;
    background: var(--kagit);
    accent-color: var(--basari);
  }

  progress::-webkit-progress-bar {
    background: var(--kagit);
  }

  progress::-webkit-progress-value {
    border-radius: 6px;
    background: var(--basari);
  }

  .reyon {
    margin-top: 19px;
    padding: 9px 13px;
    border-radius: 12px;
    background: var(--keten);
  }

  .kalem {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .isaret {
    display: flex;
    min-width: 0;
    min-height: 52px;
    flex: 1;
    align-items: center;
    gap: 13px;
    padding: 10px 0;
    text-align: start;
  }

  .kutu {
    display: grid;
    width: 26px;
    height: 26px;
    flex: none;
    place-items: center;
    border: 2px solid var(--kontrol-cizgi);
    border-radius: 8px;
    color: var(--kagit);
  }

  .alindi .kutu {
    border-color: var(--basari);
    background: var(--basari);
  }

  .kalem-metin {
    display: grid;
    grid-template-columns: minmax(0, 1fr) fit-content(47%);
    column-gap: 10px;
    min-width: 0;
    flex: 1;
    font-weight: 660;
    line-height: 1.22;
  }

  .kalem-adi {
    display: contents;
  }

  .miktar {
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
    text-align: end;
    font-size: 14px;
    font-weight: 770;
  }

  .kalem-metin small {
    display: block;
    grid-column: 1;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 510;
    line-height: 1.42;
  }

  .alindi .urun, .alindi .kalem-metin small {
    color: var(--ikincil);
    text-decoration: line-through;
    text-decoration-thickness: 1.5px;
  }

  .alindi .miktar {
    color: var(--basari);
  }

  .elle {
    display: flex;
    align-items: center;
    min-height: 54px;
    padding-inline: 14px 6px;
    border-radius: 14px;
    background: var(--keten);
  }

  .elle:focus-within {
    outline: 2px solid var(--odak);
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
    font-size: 16px;
  }

  .elle input::placeholder,
  .elle button:disabled {
    color: var(--ikincil);
    opacity: 1;
  }

  .elle button:enabled {
    border-radius: 12px;
    color: var(--vurgu-yazi);
    background: var(--sef-satiri);
  }

  .liste-eylemleri {
    display: grid;
    gap: 6px;
    margin-top: 30px;
  }

  @media (max-width: 375px) {
    .ok {
      display: none;
    }

    .gun :global(.tarif-satiri .ac) {
      padding-inline-end: 0;
    }

    .gun :global(.tarif-satiri .ad) {
      font-size: 17px;
    }
  }

  @media (max-width: 359px) {
    .gun-seridi {
      margin-inline: calc(-1 * var(--kenar));
      padding-inline: 0;
      gap: 0;
    }

    .gun-seridi button {
      border-radius: 0;
    }

    .doldur {
      font-size: 14px;
      padding-inline: 9px;
    }

    .liste-ozet {
      padding: 12px;
      gap: 8px;
    }

    .ozet-metin h2 {
      font-size: 19px;
    }
  }
</style>
