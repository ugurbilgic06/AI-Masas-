<script lang="ts">
  import { t } from "../dil/dil";
  import { onDestroy, onMount } from "svelte";
  import {
    favoriDegistir,
    favoriMi,
    bildir,
    dersBaslat,
    desenKaldir,
    geri,
    git,
    hazirlikGerekli,
    ilerlemeOku,
    ilerlemeSifirla,
    kisiOku,
    kisiYaz,
    paylasimAc,
    servisMesaji,
    ui,
    profil,
    panelAc
  } from "../cekirdek/uygulama.svelte";
  import { pisirdim } from "../cekirdek/defter.svelte";
  import { planGunleri, bugun } from "../cekirdek/plan.svelte";
  import { gunAdi } from "../cekirdek/yardimci";
  import { kareAl } from "../cekirdek/depo";
  import { dolapTarifiSil } from "../cekirdek/dolap.svelte";
  import { okurkenAcik } from "../cekirdek/platform";
  import { desenMi, etiketAdi } from "../icerik/tipler";
  import { dersSirasi } from "../icerik/okul";
  import { eksikSayisi, marketAc } from "../cekirdek/market.svelte";
  import { uyumsuzluk, uyumsuzlukMetni } from "../icerik/profil";
  import type { Tarif } from "../icerik/tipler";
  import {
    KISI_EN_AZ,
    KISI_EN_COK,
    malzemeNotu,
    miktarYaz,
    oran
  } from "../icerik/olcu";
  import AdimFotosu from "../tasarim/bilesenler/AdimFotosu.svelte";
  import KaynakKarti from "../tasarim/bilesenler/KaynakKarti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";

  let p = $derived(ui.tarif as Tarif);
  let kare = $derived(p.desen ? kareAl(p.id) : null);
  // Mutfak profiline uymuyorsa (kaçınılan malzeme ya da diyet) başlığın altında kısa uyarı.
  let profilUyarisi = $derived(p.id === "serbest" ? "" : uyumsuzlukMetni(uyumsuzluk(p, profil())));
  // Haftalık menüde bu tarifin en yakın günü (bugün ya da sonrası).
  let menuGunu = $derived.by(() => {
    const plan = planGunleri();
    const b = bugun();
    const gun = Object.keys(plan)
      .filter((g) => g >= b && plan[g].includes(p.id))
      .sort()[0];
    if (!gun) return "";
    const [y, a, d] = gun.split("-").map(Number);
    return gunAdi(new Date(y, a - 1, d, 12), new Date());
  });
  let kisi = $derived(kisiOku(p));
  // Favori yalnız katalog tariflerinde (kendi tariflerin "Tariflerim"de durur).
  let favoriOlabilir = $derived(p.id !== "serbest" && !desenMi(p));
  // Dolapta olmayan ana malzemeler: "Eksikleri al" marketi ya da alışveriş listesini açar.
  let eksik = $derived(p.id === "serbest" || !p.malzemeler?.length ? 0 : eksikSayisi(p));
  let favori = $derived(favoriMi(p.id));
  let olcek = $derived(oran(p, kisi));
  let ilerleme = $derived(ilerlemeOku(p.id));
  let sira = $derived(
    Math.max(0, Math.min(ilerleme.adim, p.adimlar.length - 1))
  );
  let bitti = $derived(
    p.adimlar.length > 0 &&
      p.adimlar.every((_, i) => ilerleme.tamam.includes(i))
  );
  let basladi = $derived(
    !bitti && (ilerleme.adim > 0 || ilerleme.tamam.length > 0)
  );

  // Şef okulu dersi: başlığın üstünde ders numarası, düğmede "Derse başla".
  let dersNo = $derived(dersSirasi(p.id));
  let eylem = $derived(
    bitti
      ? dersNo
        ? t("Dersi yeniden al")
        : t("Yeniden pişir")
      : basladi
        ? t("{0}. adımdan devam et", sira + 1)
        : dersNo
          ? t("Derse başla")
          : t("Şefle pişir")
  );

  let bilgiler = $derived.by(() => {
    const liste: { ad: string; deger: string }[] = [];
    if (p.sure_dk != null) {
      liste.push({ ad: t("Toplam süre"), deger: t("{0} dk", p.sure_dk) });
    }
    if (p.aktif_dk != null) {
      liste.push({ ad: t("Aktif süre"), deger: t("{0} dk", p.aktif_dk) });
    }
    if (p.seviye) {
      liste.push({ ad: t("Seviye"), deger: t(p.seviye) });
    }
    return liste;
  });

  let acikAdim = $state<number | null>(null);
  let onayTarifi = $state<string | null>(null);
  let silOnayi = $state<string | null>(null);
  let onaySaati: ReturnType<typeof setTimeout> | undefined;

  function onayiKapat() {
    if (onaySaati !== undefined) clearTimeout(onaySaati);
    onaySaati = undefined;
    onayTarifi = null;
    silOnayi = null;
  }

  /** Okutulan ya da şefin yazdığı tarif telefondan ve sunucudan silinir (iki dokunuş). */
  function sil() {
    if (silOnayi === p.id) {
      onayiKapat();
      return p.dolap ? dolapTarifiSil(p) : desenKaldir(p);
    }
    onayiKapat();
    silOnayi = p.id;
    onaySaati = setTimeout(onayiKapat, 4000);
  }

  function bastanBasla() {
    if (onayTarifi === p.id) {
      onayiKapat();
      ilerlemeSifirla(p);
      acikAdim = null;
      bildir(t("İlerleme sıfırlandı."));
      return;
    }

    onayiKapat();
    onayTarifi = p.id;
    onaySaati = setTimeout(onayiKapat, 4000);
  }

  function pisir() {
    onayiKapat();
    // Yeni pişirmede önce hazırlık ekranı: malzemeler tezgâha, şef seçimi. Yarım kalan pişirme doğrudan devam eder.
    if (hazirlikGerekli(p)) return git("hazirlik", p);
    if (bitti) ilerlemeSifirla(p);
    dersBaslat(p);
  }

  onDestroy(() => {
    if (onaySaati !== undefined) clearTimeout(onaySaati);
  });
  onMount(okurkenAcik);
</script>

<div
  class="ekran tarif"
  style:--tarif={p.renk || "var(--vurgu)"}
>
  <div class="tarif-icerik">
    <div class="kapak">
      <TarifGorsel tarif={p} {kare} hareketli />
      <button class="ikon-dugme geri" aria-label={t("Geri")} onclick={geri}>
        <Simge ad="geri" boyut={25} />
      </button>
    </div>

    <article class="sayfa">
      <header class="tarif-baslik">
        {#if dersNo}
          <p class="ders-etiketi mono">{t("Şef okulu · Ders {0}", String(dersNo).padStart(2, "0"))}</p>
        {/if}
        <h1 class="h1 uzun-ad">{p.baslik}</h1>
        {#if p.alt}
          <p>{p.alt}</p>
        {/if}
      </header>

      {#if p.kaynak?.url}
        <!-- Gördüğünü pişir: tarifin geldiği gönderi ve hesabı -->
        <div class="kaynak-alani"><KaynakKarti kaynak={p.kaynak} /></div>
      {/if}

      {#if profilUyarisi}
        <p class="profil-uyari" role="note">
          <Simge ad="uyari" boyut={18} />
          <span>{profilUyarisi}</span>
        </p>
      {/if}

      {#if bilgiler.length}
        <dl class="bilgiler">
          {#each bilgiler as bilgi (bilgi.ad)}
            <div>
              <dt>{bilgi.ad}</dt>
              <dd class="mono">{bilgi.deger}</dd>
            </div>
          {/each}
        </dl>
      {/if}

      {#if p.id !== "serbest"}
        <div class="hizli">
          {#if favoriOlabilir}
            <button class={["hap", "favori", { secili: favori }]} aria-pressed={favori} onclick={() => favoriDegistir(p)}>
              <Simge ad="kalp" boyut={17} kalinlik={2} />
              {favori ? t("Favorilerde") : t("Favorilere ekle")}
            </button>
          {/if}
          <button class={["hap", { secili: !!menuGunu }]} onclick={() => panelAc("gunSec")}>
            <Simge ad={menuGunu ? "tamam" : "plan"} boyut={17} kalinlik={2} />
            {menuGunu ? t("Menüde: {0}", menuGunu) : t("Menüye ekle")}
          </button>
          <button class="hap" onclick={() => pisirdim(p)}>
            <Simge ad="defter" boyut={17} kalinlik={2} />
            {t("Pişirdim")}
          </button>
          {#if desenMi(p)}
            <button
              class={["hap", "sil", { onay: silOnayi === p.id }]}
              aria-label={silOnayi === p.id ? t("{0} silmeyi onayla", p.baslik) : t("{0} sil", p.baslik)}
              onclick={sil}
            >
              <!-- İki yüz üst üste durur: genişlik baştan onay yazısına göre ayrılır, ikinci dokunuşta düğme yerinden oynamaz. -->
              <span class={["yuz", { gizli: silOnayi === p.id }]}><Simge ad="sil" boyut={17} kalinlik={2} />{t("Sil")}</span>
              <span class={["yuz", { gizli: silOnayi !== p.id }]}><Simge ad="sil" boyut={17} kalinlik={2} />{t("Sil?")}</span>
            </button>
          {/if}
        </div>
      {/if}

      {#if p.malzemeler.length || p.kisi}
        <section class="bolum malzemeler" aria-labelledby="malzeme-baslik">
          <div class="bolum-baslik">
            <h2 class="h2" id="malzeme-baslik">{t("Malzemeler")}</h2>

            {#if p.kisi}
              <div class="kisi" role="group" aria-label={t("Porsiyon sayısı")}>
                <button
                  aria-label={t("Porsiyonu azalt")}
                  disabled={kisi <= KISI_EN_AZ}
                  onclick={() => kisiYaz(p, kisi - 1)}
                >
                  <Simge ad="eksi" boyut={20} kalinlik={2.1} />
                </button>
                <span class="mono" aria-live="polite">{t("{0} kişilik", kisi)}</span>
                <button
                  aria-label={t("Porsiyonu artır")}
                  disabled={kisi >= KISI_EN_COK}
                  onclick={() => kisiYaz(p, kisi + 1)}
                >
                  <Simge ad="arti" boyut={20} kalinlik={2.1} />
                </button>
              </div>
            {/if}
          </div>

          <ul class="malzeme-listesi">
            {#each p.malzemeler as m}
              {const miktar = $derived(miktarYaz(m, olcek))}
              {const not = $derived(malzemeNotu(m, olcek))}
              <li>
                <div class="malzeme-satir">
                  <span class="malzeme-ad">{m.ad}</span>
                  {#if miktar}
                    <span class="nokta" aria-hidden="true"></span>
                    <span class="miktar mono">{miktar}</span>
                  {/if}
                </div>
                {#if not}
                  <span class="malzeme-not">{not}</span>
                {/if}
              </li>
            {/each}
          </ul>

          {#if eksik > 0}
            <button class="eksik-al" onclick={() => marketAc("tarif", p)}>
              <Simge ad="sepet" boyut={19} />
              <span>{t("Eksikleri al ({0})", eksik)}</span>
            </button>
          {/if}
        </section>
      {/if}

      {#if p.ekipman?.length}
        <section class="bolum ekipman" aria-labelledby="ekipman-baslik">
          <h2 class="h3" id="ekipman-baslik">{t("Ekipman")}</h2>
          <ul>
            {#each p.ekipman as parca}
              <li>{parca}</li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if p.alerjen?.length || p.diyet?.length}
        <div class="ozellikler">
          {#if p.alerjen?.length}
            <section class="ozellik">
              <h2 class="etiket">{t("Alerjenler")}</h2>
              <ul class="rozetler">
                {#each p.alerjen as ad}
                  <li>{etiketAdi(ad)}</li>
                {/each}
              </ul>
            </section>
          {/if}
          {#if p.diyet?.length}
            <section class="ozellik">
              <h2 class="etiket">{t("Beslenme")}</h2>
              <ul class="rozetler diyet">
                {#each p.diyet as ad}
                  <li>{etiketAdi(ad)}</li>
                {/each}
              </ul>
            </section>
          {/if}
        </div>
      {/if}

      {#if p.guvenlik?.length}
        <aside class="guvenlik">
          <div class="guvenlik-baslik">
            <Simge ad="uyari" boyut={21} />
            <h2>{t("Dikkat et")}</h2>
          </div>
          {#each p.guvenlik as not}
            <p>{not}</p>
          {/each}
        </aside>
      {/if}

      {#if p.adimlar.length}
        <section class="bolum adimlar" aria-labelledby="adim-baslik">
          <div class="bolum-baslik">
            <h2 class="h2" id="adim-baslik">{t("Adımlar")}</h2>
            <span class="adim-sayisi mono">
              {#if bitti}
                <Simge ad="tamam" boyut={17} kalinlik={2.3} /> {t("Tamamlandı")} {:else if basladi} {t("{0}/{1} tamamlandı", p.adimlar.filter((_, i) => ilerleme.tamam.includes(i)).length, p.adimlar.length)} {:else} {t("{0} adım", p.adimlar.length)} {/if}
            </span>
          </div>

          <ol class="adim-listesi">
            {#each p.adimlar as adim, i}
              {const tamam = $derived(ilerleme.tamam.includes(i))}
              {const guncel = $derived(!bitti && !tamam && sira === i)}
              {const acik = $derived(acikAdim === i)}

              <li class={{ tamam, guncel, acik }}>
                <div class="adim-baslik-satiri">
                  <button
                    class="adim-dugme"
                    aria-expanded={acik}
                    aria-controls={"adim-icerik-" + i}
                    aria-current={guncel ? "step" : undefined}
                    onclick={() => (acikAdim = acik ? null : i)}
                  >
                    <span
                      class="sira mono"
                      aria-label={tamam
                        ? t("{0}. adım tamamlandı", i + 1)
                        : t("{0}. adım", i + 1)}
                    >
                      {#if tamam}
                        <Simge ad="tamam" boyut={20} kalinlik={2.3} />
                      {:else}
                        {i + 1}
                      {/if}
                    </span>

                    <span class="adim-ozet">
                      <span class="adim-isim">{adim.baslik}</span>

                      {#if adim.hedef}
                        <span class="hedef">{adim.hedef}</span>
                      {/if}

                      {#if adim.bekle_dk}
                        <span class="bekle mono">
                          <Simge ad="saat" boyut={15} />
                          {t("{0} dk bekleme", adim.bekle_dk)}
                        </span>
                      {/if}
                    </span>

                    <span class="ok">
                      <Simge ad="asagi" boyut={21} />
                    </span>
                  </button>

                  <AdimFotosu
                    tarif={p}
                    sira={i}
                    tur="kucuk"
                    baslik={adim.baslik}
                  />
                </div>

                <div
                  class="adim-icerik"
                  id={"adim-icerik-" + i}
                  hidden={!acik}
                >
                  {#if acik}
                    <AdimFotosu
                      tarif={p}
                      sira={i}
                      tur="genis"
                      baslik={adim.baslik}
                    />
                  {/if}

                  <p>{adim.anlatim}</p>

                  {#if adim.kontrol}
                    <div class="ipucu">
                      <h3>
                        <Simge ad="yakin" boyut={18} />
                        {t("Şef neye bakacak")}
                      </h3>
                      <p>{adim.kontrol}</p>
                    </div>
                  {/if}

                  {#if adim.kurtarma?.length}
                    <div class="ipucu kurtarma">
                      <h3>{t("Ters giderse")}</h3>
                      <ul>
                        {#each adim.kurtarma as ipucu}
                          <li>{ipucu}</li>
                        {/each}
                      </ul>
                    </div>
                  {/if}
                </div>
              </li>
            {/each}
          </ol>
        </section>
      {/if}
    </article>
  </div>

  <footer class="alt-alan eylemler">
    <div class="eylem-icerik">
      {#if servisMesaji()}
        <p class="servis" role="status">
          <Simge ad="uyari" boyut={18} />
          {servisMesaji()}
        </p>
      {/if}
      <button class="dugme pisir" onclick={pisir}>
        <Simge ad="sef" boyut={25} kalinlik={1.7} />
        {eylem}
      </button>

      {#if bitti}
        <button
          class="dugme ince"
          onclick={() => paylasimAc(p)}
        >
          <Simge ad="paylas" boyut={20} /> {t("Tabağını paylaş")} </button>
      {:else if basladi}
        <button
          class={["dugme", "ince", { onay: onayTarifi === p.id }]}
          onclick={bastanBasla}
          aria-live="polite"
        >
          {onayTarifi === p.id
            ? t("İlerleme silinecek. Emin misin? Tekrar dokun")
            : t("Baştan başla")}
        </button>
      {/if}

      <p class="telefon-notu"> {t("Telefonu tezgâha, tencereyi görecek şekilde yasla. Buhardan ve sıçramadan uzak tut.")} </p>
    </div>
  </footer>
</div>

<style>
  /* .tarif-baslik p kuralını ezer: küçük, vurgu renginde üst etiket. */
  .tarif-baslik .ders-etiketi {
    margin: 0 auto 7px;
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 720;
    line-height: 1.3;
    letter-spacing: 0.02em;
  }

  .tarif {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    --tarif-yazi: color-mix(in srgb, var(--tarif) 39%, var(--murekkep));
    --tarif-zemin: color-mix(in srgb, var(--tarif) 9%, var(--beyaz));
    --tarif-cizgi: color-mix(in srgb, var(--tarif) 29%, var(--cizgi));
  }

  .tarif-icerik {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .tarif-icerik::-webkit-scrollbar {
    display: none;
  }

  .kapak {
    position: relative;
    width: 100%;
    height: clamp(185px, calc(var(--en) * .54), 310px);
    overflow: hidden;
    background: var(--tarif);
  }

  .geri {
    position: absolute;
    top: 14px;
    inset-inline-start: var(--kenar);
    width: 48px;
    min-height: 48px;
    background: var(--beyaz);
  }

  .sayfa,
  .eylem-icerik {
    width: 100%;
    max-width: 680px;
    margin-inline: auto;
  }

  .sayfa {
    padding: 0 var(--kenar) 36px;
  }

  .tarif-baslik {
    padding: 25px 0 23px;
    text-align: center;
  }

  .tarif-baslik h1 {
    overflow-wrap: anywhere;
  }

  .tarif-baslik p {
    max-width: 34em;
    margin: 9px auto 0;
    color: var(--ikincil);
    font-size: 17px;
    line-height: 1.4;
    text-wrap: balance;
  }

  .bilgiler {
    display: flex;
    justify-content: center;
    padding: 16px 0;
    border-block: 1px solid var(--cizgi);
  }

  .bilgiler > div {
    flex: 1;
    padding: 0 6px;
    text-align: center;
  }

  .bilgiler > div + div {
    border-inline-start: 1px solid var(--cizgi);
  }

  .bilgiler dt {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 530;
    line-height: 1.3;
  }

  .bilgiler dd {
    margin-top: 5px;
    color: var(--tarif-yazi);
    font-size: 19px;
    font-weight: 720;
    line-height: 1.2;
    letter-spacing: -0.025em;
  }

  .bolum {
    margin-top: 28px;
  }

  .bolum-baslik {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .kisi {
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    border: 1px solid var(--cizgi);
    border-radius: 24px;
    background: var(--beyaz);
  }

  .kisi button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    color: var(--vurgu-yazi);
  }

  .kisi button:disabled {
    opacity: 0.35;
  }

  .kisi span {
    min-width: 58px;
    font-size: 15px;
    font-weight: 680;
    text-align: center;
    white-space: nowrap;
  }

  .eksik-al {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-block-start: 14px;
    padding: 0 16px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 700;
  }

  .malzeme-listesi {
    margin-top: 12px;
  }

  .malzeme-listesi li {
    padding: 9px 0;
  }

  .malzeme-satir {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 17px;
    line-height: 1.35;
  }

  .malzeme-ad {
    min-width: 0;
    font-weight: 520;
    overflow-wrap: anywhere;
  }

  .nokta {
    flex: 1;
    min-width: 12px;
    border-bottom: 1px dotted var(--soluk);
  }

  .miktar {
    flex-shrink: 0;
    max-width: 52%;
    color: var(--tarif-yazi);
    font-weight: 680;
    text-align: end;
    overflow-wrap: anywhere;
  }

  .malzeme-not {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .ekipman {
    padding-top: 23px;
    border-top: 1px solid var(--cizgi);
  }

  .ekipman ul {
    display: flex;
    flex-wrap: wrap;
    gap: 7px 0;
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .ekipman li:not(:last-child)::after {
    margin: 0 9px;
    color: var(--tarif-yazi);
    content: "·";
  }

  .ozellikler {
    display: flex;
    flex-wrap: wrap;
    gap: 17px 28px;
    margin-top: 23px;
  }

  .ozellik {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .rozetler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .rozetler li,
  .bekle {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 11px;
    border-radius: 20px;
    background: var(--keten);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 590;
    line-height: 1.25;
  }

  .diyet li {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .hizli {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }

  .hap {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 15px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 650;
    transition: background-color var(--hizli) var(--egri);
  }

  .hap:active {
    background: var(--keten);
  }

  .hap.secili {
    border-color: transparent;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .hap.favori.secili :global(svg) {
    fill: currentColor;
  }

  .hap.sil {
    display: inline-grid;
    justify-items: center;
  }

  .hap.sil.onay {
    color: var(--tehlike);
  }

  .hap.sil .yuz {
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .hap.sil .gizli {
    visibility: hidden;
  }

  .profil-uyari {
    display: flex;
    gap: 9px;
    align-items: flex-start;
    margin-top: 16px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
    line-height: 1.4;
  }

  .profil-uyari > :global(svg) {
    flex: none;
    margin-top: 1px;
  }

  .guvenlik {
    margin-top: 25px;
    padding: 16px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .guvenlik-baslik {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .guvenlik h2 {
    font-size: 16px;
    font-weight: 720;
  }

  .guvenlik p {
    margin-top: 7px;
    font-size: 15px;
    line-height: 1.5;
  }

  .adimlar {
    margin-top: 34px;
  }

  .adim-sayisi {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 570;
  }

  .adim-listesi {
    margin-top: 16px;
    border-top: 1px solid var(--cizgi);
  }

  .adim-listesi > li {
    border-bottom: 1px solid var(--cizgi);
  }

  .adim-listesi .guncel {
    margin-inline: -10px;
    padding-inline: 10px;
    border-bottom-color: var(--tarif-cizgi);
    border-radius: 10px;
    background: var(--tarif-zemin);
  }

  .adim-dugme {
    display: flex;
    align-items: flex-start;
    gap: 13px;
    width: 100%;
    min-height: 72px;
    padding: 17px 0;
    border-radius: 8px;
  }

  .sira {
    display: inline-grid;
    flex: 0 0 36px;
    place-items: center;
    height: 36px;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    background: var(--beyaz);
    color: var(--ikincil);
    font-size: 17px;
    font-weight: 670;
  }

  .guncel .sira {
    border-color: var(--tarif-yazi);
    background: var(--tarif-yazi);
    color: var(--beyaz);
  }

  .tamam .sira {
    border-color: var(--basari-zemin);
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .adim-ozet {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-width: 0;
    padding-top: 5px;
  }

  .adim-isim {
    font-size: 18px;
    font-weight: 690;
    line-height: 1.35;
    letter-spacing: -0.018em;
  }

  .guncel .adim-isim {
    color: var(--tarif-yazi);
  }

  .hedef {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.4;
  }

  .bekle {
    margin-top: 4px;
    padding: 5px 9px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 13px;
    font-weight: 650;
  }

  .ok {
    display: grid;
    place-items: center;
    min-height: 36px;
    color: var(--ikincil);
    transition: transform var(--hizli) var(--egri);
  }

  .acik .ok {
    transform: rotate(180deg);
  }

  .adim-icerik {
    padding: 0 10px 20px 49px;
    font-size: 16px;
    line-height: 1.55;
  }

  .adim-icerik[hidden] {
    display: none;
  }

  .ipucu {
    margin-top: 16px;
  }

  .ipucu h3 {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
    color: var(--tarif-yazi);
    font-size: 15px;
    font-weight: 730;
  }

  .ipucu p,
  .ipucu li {
    color: var(--ikincil);
    font-size: 15px;
  }

  .kurtarma li + li {
    margin-top: 7px;
  }

  .eylemler {
    position: relative;
    z-index: 1;
    max-height: 50%;
    overflow-y: auto;
    padding-top: 12px;
    padding-bottom: calc(12px + var(--alt));
    background: var(--beyaz);
  }

  .pisir {
    min-height: 62px;
    font-size: 19px;
  }

  .eylemler .ince {
    color: var(--ikincil);
  }

  .eylemler .onay {
    color: var(--tehlike);
  }

  .telefon-notu {
    max-width: 420px;
    margin: 9px auto 0;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
    text-wrap: balance;
  }

  .eylemler .ince + .telefon-notu {
    margin-top: 0;
  }

  @media (max-width: 355px) {
    .malzemeler .h2 {
      font-size: 23px;
    }

    .kisi span {
      min-width: 53px;
      font-size: 14px;
    }

    .adim-icerik {
      padding-inline-start: 0;
    }

    .bilgiler dt {
      font-size: 12px;
    }

    .bilgiler dd {
      font-size: 17px;
    }
  }

  @media (min-width: 720px) {
    .kapak {
      height: 320px;
    }

    .geri {
      left: max(var(--kenar), calc(50% - 320px));
    }

    .sayfa {
      padding-bottom: 48px;
    }
  }

  .servis {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 10px 13px;
    border-radius: 11px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
    font-weight: 540;
    line-height: 1.35;
  }

  .servis :global(svg) {
    flex-shrink: 0;
  }

  /* Adım fotoğrafları (tasarım turu 4) */
  .adim-listesi {
    --adim-foto-boyut: 56px;
    --adim-foto-yuvarlak: 13px;
    --adim-foto-genis-yuvarlak: 16px;
    --adim-foto-sonra: 16px;
  }

  .adim-baslik-satiri {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    min-inline-size: 0;
    min-block-size: 72px;
    padding-block: 10px;
    padding-inline-end: 32px;
    border-radius: 13px;
    transition: background-color var(--hizli) var(--egri);
  }

  .adim-baslik-satiri:has(.adim-dugme:active) {
    background: var(--keten);
  }

  .guncel .adim-baslik-satiri:has(.adim-dugme:active) {
    background: var(--vurgu-zemin);
  }

  .adim-baslik-satiri .adim-dugme {
    position: static;
    display: flex;
    flex: 1 1 auto;
    align-self: stretch;
    align-items: center;
    gap: 13px;
    box-sizing: border-box;
    inline-size: auto;
    min-inline-size: 0;
    min-block-size: 52px;
    padding-block: 4px;
    padding-inline: 0;
    border: 0;
    border-radius: 12px;
    background: none;
    text-align: start;
    touch-action: manipulation;
  }

  .adim-baslik-satiri .adim-dugme:active {
    background: none;
    transform: none;
  }

  .adim-baslik-satiri .adim-dugme:focus-visible {
    outline: 3px solid var(--vurgu-yazi);
    outline-offset: 2px;
  }

  .adim-baslik-satiri .sira {
    display: inline-grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: 36px;
    block-size: 36px;
    margin-block: 0;
    border-radius: 50%;
    font-variant-numeric: tabular-nums;
    transition: transform var(--hizli) var(--egri);
  }

  .adim-baslik-satiri .adim-dugme:active .sira {
    transform: scale(0.92);
  }

  .adim-baslik-satiri .adim-ozet {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-inline-size: 0;
  }

  .adim-baslik-satiri .adim-isim {
    font-size: 1.0625rem;
    font-weight: 650;
    line-height: 1.32;
    overflow-wrap: anywhere;
  }

  .adim-baslik-satiri .hedef {
    margin: 0;
    color: var(--ikincil);
    font-size: 0.9375rem;
    line-height: 1.4;
  }

  .adim-baslik-satiri .bekle {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin: 0;
    color: var(--ikincil);
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
  }

  .adim-baslik-satiri .bekle :global(svg) {
    flex: none;
  }

  /*
   * The chevron remains part of the expansion button.
   * The photo is a separate sibling immediately before it visually.
   */
  .adim-baslik-satiri .ok {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    display: inline-grid;
    place-items: center;
    inline-size: 32px;
    block-size: 44px;
    margin-block: auto;
    margin-inline: 0;
    color: var(--ikincil);
    transform: rotate(0deg);
    transition: transform 220ms var(--egri);
  }

  .adim-listesi .acik .adim-baslik-satiri .ok {
    transform: rotate(180deg);
  }

  .adim-listesi .adim-icerik[hidden] {
    display: none;
  }

  .adim-listesi .adim-icerik:not([hidden]) {
    padding-block-start: 4px;
  }

  .adim-listesi .adim-icerik > p:first-of-type {
    margin-block-start: 0;
  }

  @media (max-width: 360px) {
    .adim-listesi {
      --adim-foto-boyut: 48px;
      --adim-foto-yuvarlak: 11px;
    }

    .adim-baslik-satiri {
      gap: 9px;
      padding-inline-end: 28px;
    }

    .adim-baslik-satiri .adim-dugme {
      gap: 10px;
    }

    .adim-baslik-satiri .sira {
      inline-size: 32px;
      block-size: 32px;
    }

    .adim-baslik-satiri .adim-isim {
      font-size: 1rem;
    }

    .adim-baslik-satiri .ok {
      inline-size: 28px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .adim-baslik-satiri,
    .adim-baslik-satiri .sira,
    .adim-baslik-satiri .ok {
      transition: none;
    }

    .adim-baslik-satiri .adim-dugme:active .sira {
      transform: none;
    }
  }
  .kaynak-alani {
    margin-top: 18px;
  }
</style>
