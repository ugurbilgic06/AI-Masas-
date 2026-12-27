<script lang="ts">
  import { t } from "../dil/dil";
  import { onDestroy, onMount } from "svelte";
  import {
    defter,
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
    kayit,
    kisiOku,
    kisiYaz,
    paylasimAc,
    planlaAcik,
    servisMesaji,
    ui,
    profil,
    panelAc
  } from "../cekirdek/uygulama.svelte";
  import { kayitAc, pisirdim } from "../cekirdek/defter.svelte";
  import { planGunleri, bugun } from "../cekirdek/plan.svelte";
  import { tarihBicimi } from "../dil/bicim";
  import { gunAdi } from "../cekirdek/yardimci";
  import { kareAl } from "../cekirdek/depo";
  import { dolapTarifiSil } from "../cekirdek/dolap.svelte";
  import { okurkenAcik } from "../cekirdek/platform";
  import { desenMi, etiketAdi } from "../icerik/tipler";
  import { dersSirasi } from "../icerik/okul";
  import { eksikSayisi, marketAc } from "../cekirdek/market.svelte";
  import { uyumsuzluk, uyumsuzlukMetni } from "../icerik/profil";
  import type { Tarif } from "../icerik/tipler";
  import { KISI_EN_AZ, KISI_EN_COK } from "../icerik/olcu";
  import { sefBul } from "../icerik/sefler";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import MalzemeListesi from "../tasarim/bilesenler/MalzemeListesi.svelte";
  import AdimFotosu from "../tasarim/bilesenler/AdimFotosu.svelte";
  import KaynakKarti from "../tasarim/bilesenler/KaynakKarti.svelte";
  import { vitrinKapagi } from "../tasarim/vitrin";
  import SefSecici from "../tasarim/bilesenler/SefSecici.svelte";
  import type { SimgeAdi } from "../tasarim/simgeler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";

  let kapakUstte = $state(true);
  let p = $derived(ui.tarif as Tarif);
  const kayitlar = $derived(defter().filter((k) => k.tarif === p.id));
  const kayitTarihi = tarihBicimi({ day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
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
    const liste: { ad: string; simge: SimgeAdi; deger: string }[] = [];
    if (p.sure_dk != null) {
      liste.push({ ad: t("Toplam süre"), simge: "saat", deger: t("{0} dk", p.sure_dk) });
    }
    if (p.aktif_dk != null) {
      liste.push({ ad: t("Aktif süre"), simge: "alev", deger: t("{0} aktif", t("{0} dk", p.aktif_dk)) });
    }
    if (p.seviye) {
      liste.push({ ad: t("Seviye"), simge: "sef", deger: t(p.seviye) });
    }
    return liste;
  });

  const malzemeVar = $derived(!!(p.malzemeler.length || p.kisi));
  let adimTarifi = $state<string | null>(null);
  const adimlarAcik = $derived(!!p.adimlar.length && (!malzemeVar || adimTarifi === p.id));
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
  class={["ekran tarif", { "kapak-ustte": kapakUstte }]}
  style:--tarif={p.renk || "var(--vurgu)"}
>
  <div class="tarif-icerik" onscroll={(e) => (kapakUstte = e.currentTarget.scrollTop <= 0)}>
    <div class="kapak">
      <TarifGorsel tarif={p} {kare} kapak={vitrinKapagi(p)} hareketli konum="50% 50%" />
      <button class="ikon-dugme geri" aria-label={t("Geri")} onclick={geri}>
        <Simge ad="geri" boyut={25} />
      </button>
    </div>

    <article class="sayfa">
      <div class="tanitim">
        <header class="tarif-baslik">
          {#if dersNo}
            <p class="ders-etiketi mono">{t("Şef okulu · Ders {0}", String(dersNo).padStart(2, "0"))}</p>
          {/if}
          <h1 class={["h1 uzun-ad", { uzun: p.baslik.length > 12 }]}>{p.baslik}</h1>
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
                <dt class="okuyucu">{bilgi.ad}</dt>
                <dd>
                  <Simge ad={bilgi.simge} boyut={18} kalinlik={2.2} />
                  <span>{bilgi.deger}</span>
                </dd>
              </div>
            {/each}
          </dl>
        {/if}
      </div>

      <section class="eylemler eylem-icerik">
        {#if servisMesaji()}
          <div class="servis" role="status">
            <Simge ad="uyari" boyut={18} />
            <p>{servisMesaji()}</p>
            {#if planlaAcik()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
          </div>
        {/if}
        <SefSecici tarif />
        <button class="dugme pisir" onclick={pisir}>
          {#if !basladi}<Simge ad="kamera" boyut={21} kalinlik={2.3} />{/if}
          <span>{eylem}</span>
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
      </section>

      {#if p.id !== "serbest"}
        <div class="hizli">
          {#if favoriOlabilir}
            <button class={["hap", "favori", { secili: favori }]} aria-pressed={favori} onclick={() => favoriDegistir(p)}>
              <Simge ad="kalp" boyut={24} />
              <span>{favori ? t("Favorilerde") : t("Favorilere ekle")}</span>
            </button>
          {/if}
          <button class={["hap", { secili: !!menuGunu }]} onclick={() => panelAc("gunSec")}>
            <Simge ad={menuGunu ? "tamam" : "plan"} boyut={24} />
            {menuGunu ? t("Menüde: {0}", menuGunu) : t("Menüye ekle")}
          </button>
          <button class="hap" onclick={() => pisirdim(p)}>
            <Simge ad="tamam" boyut={24} />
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

      {#if kayitlar.length && p.id !== "serbest"}
        <details class="gecmis">
          <summary>
            <Simge ad="defter" boyut={21} />
            <span>{t("Pişirme defteri")} ({kayitlar.length})</span>
            <Simge ad="asagi" boyut={18} />
          </summary>
          {#each kayitlar as k (k.id)}
            <button onclick={() => kayitAc(k.id)} aria-haspopup="dialog">
              <span>
                <b>{kayitTarihi(k.zaman)}</b>
                {#if k.puan}<small><Simge ad="yildiz" boyut={16} />{t("{0} yıldız", k.puan)}</small>{/if}
                {#if k.not}<span dir="auto">{k.not}</span>{/if}
              </span>
              <Simge ad="kalem" boyut={19} />
            </button>
          {/each}
        </details>
      {/if}

      {#if malzemeVar || p.adimlar.length}
        <div class="bolum-baslik">
          {#if malzemeVar}
            <button id="malzeme-baslik" aria-pressed={!adimlarAcik} onclick={() => (adimTarifi = null)}>
              {t("Malzemeler")}
            </button>
          {/if}
          {#if p.adimlar.length}
            <button id="adim-baslik" aria-pressed={adimlarAcik} onclick={() => (adimTarifi = p.id)}>
              {t("Adımlar")}
            </button>
          {/if}
        </div>
        {#if !adimlarAcik && p.kisi}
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
        {:else if adimlarAcik}
          <h2 class="adim-sayisi">
            {#if bitti}
              <Simge ad="tamam" boyut={17} kalinlik={2.3} /> {t("Tamamlandı")}
            {:else if basladi}
              {t("{0}/{1} tamamlandı", p.adimlar.filter((_, i) => ilerleme.tamam.includes(i)).length, p.adimlar.length)}
            {:else}
              {t("{0} adım", p.adimlar.length)}
            {/if}
          </h2>
          <Ilerleme toplam={p.adimlar.length} tamam={ilerleme.tamam} simdi={sira} />
        {/if}
      {/if}

      {#if adimlarAcik}
        <section class="adimlar" aria-labelledby="adim-baslik">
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

                <p class="adim-anlatim">{adim.anlatim}</p>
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

                  {#if adim.kontrol}
                    <div class="ipucu kontrol">
                      <SefYuzu sef={sefBul(kayit.ayar.sef)} boyut={48} kemer />
                      <div>
                        <h3>{t("Şef neye bakacak")}</h3>
                        <p>{adim.kontrol}</p>
                      </div>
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

      {#if !adimlarAcik || !malzemeVar}
        {#if malzemeVar}
          <section class="malzemeler" aria-labelledby="malzeme-baslik">
            <MalzemeListesi tarif={p} {kisi} satirIci />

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
                <h2>{t("Alerjenler")}</h2>
                <ul class="rozetler">
                  {#each p.alerjen as ad}
                    <li>{etiketAdi(ad)}</li>
                  {/each}
                </ul>
              </section>
            {/if}
            {#if p.diyet?.length}
              <section class="ozellik">
                <h2>{t("Beslenme")}</h2>
                <ul class="rozetler diyet">
                  {#each p.diyet as ad}
                    <li>{etiketAdi(ad)}</li>
                  {/each}
                </ul>
              </section>
            {/if}
          </div>
        {/if}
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
    </article>
  </div>
</div>


<style>
  .tarif {
    overflow: hidden;
    padding-top: 0;
    overflow-wrap: anywhere;
  }

  .tarif-icerik {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: none;
  }

  .kapak {
    position: relative;
    height: clamp(210px, calc(var(--en) * .654), 410px);
    min-height: calc(var(--ust) + 90px);
    background: var(--tarif);
  }

  .geri {
    position: absolute;
    top: calc(var(--ust) + 17px);
    inset-inline-start: 17px;
    background: var(--canli-plaka);
    color: var(--ters);
  }

  .sayfa {
    position: relative;
    max-width: 680px;
    margin: -23px auto 0;
    padding: 0 var(--kenar) calc(40px + var(--alt));
    border-radius: 24px 24px 0 0;
    background: var(--kagit);
  }

  .tanitim { padding-block: 22px 20px; }
  .tarif-baslik h1 {
    font: 690 35px/1.06 var(--baslik);
    letter-spacing: -.046em;
    text-wrap: pretty;
  }
  .tarif-baslik h1.uzun { font-size: clamp(29px, calc(var(--en) * .09), 35px); }
  .tarif-baslik p {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.42;
  }
  .tarif-baslik .ders-etiketi {
    margin: 0 0 7px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 720;
  }

  .kaynak-alani { margin-top: 16px; }
  .kaynak-alani :global(.hesap) { white-space: normal; }
  .kaynak-alani :global(.eylem) { max-width: 45%; }
  .bilgiler {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 15px;
    margin: 13px 0 0;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -.1px;
    line-height: 1.35;
  }
  .bilgiler dd, .bekle, .adim-sayisi {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .bilgiler :global(svg), .gecmis :global(svg) { color: var(--vurgu-yazi); }

  .eylemler {
    width: auto;
    margin-inline: calc(-1 * var(--kenar));
    padding: 12px var(--kenar) 15px;
    border: 0;
    background: var(--sef-satiri);
  }
  .pisir, .telefon-notu { margin-top: 10px; }
  .eylemler .onay { color: var(--tehlike); }
  .telefon-notu { font-size: 14px; line-height: 1.42; }
  .servis, .profil-uyari, .guvenlik {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 12px;
    padding: 15px;
    border-radius: 14px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
    line-height: 1.42;
  }
  .servis { margin: 0 0 12px; }
  .guvenlik { display: block; }
  .guvenlik-baslik { display: flex; align-items: center; gap: 10px; }
  .guvenlik h2 { font: 720 16px/1.42 var(--govde); }
  .guvenlik p { margin-block: 4px; margin-inline-start: 31px; }

  .hizli {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    padding: 12px 0 4px;
    margin-inline: -10px;
  }
  .hap, .hap.sil .yuz {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .hap {
    min-height: 60px;
    padding: 6px 2px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 710;
    line-height: 1.2;
    text-align: center;
  }
  .hap :global(svg) { stroke-width: 2.35; }
  .hap.favori.secili :global(svg) { fill: currentColor; }
  .hap.sil { display: grid; grid-template-columns: minmax(0, 1fr); }
  .hap.sil.onay { color: var(--tehlike); }
  .hap.sil .yuz { grid-area: 1 / 1; }
  .hap.sil .gizli { visibility: hidden; }

  .gecmis { margin-top: 8px; }
  .gecmis summary, .gecmis button {
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 50px;
    gap: 10px;
    padding: 9px 0;
    font-size: 15px;
    list-style: none;
    cursor: pointer;
  }
  .gecmis summary { font-weight: 720; }
  .gecmis summary::-webkit-details-marker { display: none; }
  .gecmis[open] summary :global(svg:last-child) { transform: rotate(180deg); }
  .gecmis button { border-top: 2px solid var(--cizgi); }
  .gecmis span { display: block; flex: 1; min-width: 0; }
  .gecmis small { display: inline-flex; gap: 4px; margin-inline-start: 6px; }

  .bolum-baslik {
    display: flex;
    gap: 4px;
    margin: 12px 0;
    padding: 4px;
    border-radius: 14px;
    background: var(--keten);
  }
  .bolum-baslik button {
    flex: 1;
    min-height: 44px;
    padding: 6px 3px;
    border-radius: 11px;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.2;
    text-align: center;
  }
  .bolum-baslik [aria-pressed=true] {
    background: var(--kagit);
    color: var(--vurgu-yazi);
  }
  .kisi {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-bottom: 8px;
    font-weight: 710;
  }
  .kisi button {
    display: grid;
    place-items: center;
    flex: 0 0 44px;
    min-height: 44px;
    color: var(--vurgu-yazi);
    background: var(--keten);
    border-radius: 50%;
  }
  .kisi button:disabled { opacity: .48; }
  .kisi span { min-width: 100px; text-align: center; }

  .eksik-al {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 700;
  }
  .bolum, .ozellik { margin-top: 23px; }
  .bolum h2, .ozellik h2 {
    font: 690 25px/1.06 var(--baslik);
    letter-spacing: -.9px;
  }
  .ekipman ul { margin-top: 10px; }
  .ekipman li { padding: 13px 0; line-height: 1.35; font-weight: 620; }
  .ekipman li + li, .adim-listesi > li + li { border-top: 2px solid var(--cizgi); }
  .rozetler {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 15px;
  }
  .rozetler li { display: inline; }
  .rozetler li + li::before { content: ", "; }

  .adim-sayisi { margin: 22px 0 10px; font: 690 25px/1.06 var(--baslik); letter-spacing: -.9px; }
  .kontrol {
    display: flex;
    gap: 12px;
    padding: 15px;
    border-radius: 18px;
    background: var(--sef-satiri);
  }
  .kontrol :global(.yuz) { block-size: 55px; }
  .adim-listesi { --adim-foto-sonra: 14px; --adim-foto-oran: 5 / 3; }
  .adim-baslik-satiri {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    padding-block: 12px;
    padding-inline-end: 30px;
  }
  .adim-dugme {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    min-height: 52px;
  }
  .sira {
    flex: none;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--sef-satiri);
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 730;
  }
  .guncel .sira { background: var(--marka); color: var(--ters); }
  .tamam .sira { background: var(--basari-zemin); color: var(--basari); }
  .adim-ozet { display: grid; gap: 4px; min-width: 0; }
  .adim-isim { font-size: 17px; font-weight: 720; }
  .hedef, .bekle, .ipucu p, .ipucu li { font-size: 15px; color: var(--ikincil); }
  .ok {
    position: absolute;
    inset-inline-end: 0;
    color: var(--vurgu-yazi);
    transition: transform var(--hizli) var(--egri);
  }
  .acik .ok { transform: rotate(180deg); }
  .adim-anlatim, .adim-icerik { padding-bottom: 14px; line-height: 1.45; }
  .ipucu h3 {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 5px;
    color: var(--vurgu-yazi);
    font: 720 16px/1.35 var(--govde);
  }
  .kurtarma, .kurtarma li + li { margin-top: 8px; }
  @media (max-width: 375px) {
    .bilgiler { font-size: 14px; column-gap: 9px; }
    .hap, .bolum-baslik button { font-size: 14px; }
    .adim-listesi { --adim-foto-boyut: 48px; }
  }
</style>
