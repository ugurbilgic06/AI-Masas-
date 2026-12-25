<script lang="ts">
  import { t } from "../dil/dil";
  // Pişirme özeti, şefin son notu ve sıradaki adım.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { aboneMi, davetDk, davetHakkiVar, ders, dersBaslat, durum, ekSatisMumkun, git, hatirlatmaAc, hatirlatmaIstemedi, hatirlatmaSor, ilerlemeOku, kalanDk, odenmisSureVar, panelAc, paylasimAc, sureAlinabilir, tarifBul } from "../cekirdek/uygulama.svelte";
  import { hatirlatmaZamani, saatDakika, tarihYaz } from "../cekirdek/yardimci";
  import { ACIL, adimsizMi, SERBEST } from "../icerik/tipler";
  import type { Sonuc } from "../ders/motor.svelte";
  import { kayitAc, kayitBul, puanVer, rozetBul, unvanDurumu } from "../cekirdek/defter.svelte";
  import { kaydet, kayit } from "../cekirdek/uygulama.svelte";
  import { okulOzeti, sonrakiDers } from "../cekirdek/okul.svelte";
  import { okulDersiMi } from "../icerik/okul";
  import OkulKarnesi from "../tasarim/bilesenler/OkulKarnesi.svelte";

  const s = ders.sonuc as Sonuc;
  const p = ders.tarif;
  const saatYazi = saatDakika(new Date());
  const serbest = adimsizMi(p);
  const acil = p?.id === ACIL;
  const il = $derived(p ? ilerlemeOku(p.id) : null);
  const n = p?.adimlar.length ?? 0;

  // Sürenin bitmesi ya da şefin kapalı olması pişirmeye dönmeyi engeller.
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok", "yas_kucuk"];
  // Süre bitince (ya da ücretsiz denemenin günlük sınırında) bu ekranda plan ya da ek dakika alınırsa engel kalkar,
  // kaldığı yerden sürdürülür.
  const sureGeldi = $derived(s.kod === "kota" ? (durum.kalan_sn ?? 0) >= 15 : !!s.odemeli && odenmisSureVar());
  const engel = $derived(ENGEL.includes(s.kod) && !sureGeldi);
  const kota = $derived(s.kod === "kota" && !sureGeldi);
  const teklif = $derived((kota || (!!s.odemeli && !sureGeldi)) && sureAlinabilir());
  // Abone yalnız ek dakika alır; diğerleri önce planları görür, isterse ek dakikaya geçer.
  let ekSecildi = $state(false);
  const ekTeklif = $derived(aboneMi() || (ekSecildi && ekSatisMumkun()));
  const davetEt = $derived(kota && !aboneMi() && davetHakkiVar());

  const duraklatildi = s.kod === "arka_plan" || s.kod === "mola";

  // Şef okulu dersi bitince: başlık, küçük karne (ilk kez bitirilen dersin damgası basılır) ve sıradaki ders.
  const okulDersi = !!p && s.tarifBitti && okulDersiMi(p.id);

  const baslik = $derived.by(() => {
    if (sureGeldi) return t("Dakikaların hazır.");
    if (kota) return aboneMi() ? t("Bu ayki süren doldu.") : t("Deneme süren bitti.");
    if (s.kod === "izin") return t("Kamera izni gerekli.");
    if (s.kod === "yas_kucuk") return t("Şef 18 yaş ve üstü için.");
    if (s.kod === "yas_dogrulama") return t("Yaş aralığın gerekli.");
    if (s.kod === "baglanti") return t("Bağlantı koptu.");
    if (duraklatildi) return t("Pişirme duraklatıldı.");
    if (engel || s.kod === "yogun") return t("Pişirme durdu.");
    if (s.tarifBitti) return okulDersi ? t("Dersi bitirdin!") : t("Afiyet olsun!");
    if (acil) return t("Umarım yemeğin kurtuldu.");
    if (s.ilerlenen > 0) return t("{0} adım ilerledin.", s.ilerlenen);
    if (s.sureDk > 0) return t("Şefle {0} dakika pişirdin.", s.sureDk);
    return t("Pişirme bitti.");
  });

  const aciklama = $derived.by(() => {
    if (sureGeldi) return t("Pişirmeye kaldığın yerden devam edebilirsin.");
    if (kota) {
      if (aboneMi()) return t("Bu ayki canlı şef süren bitti.") + (durum.yenilenme ? " " + t("{0} günü yenilenir.", tarihYaz(durum.yenilenme)) : "");
      if (durum.donem === "ay") return t("Bu ayki ücretsiz canlı şef süren bitti. Yeni ayda yenilenir.");
      if (durum.donem === "gun") return t("Bugünkü ücretsiz canlı şef süren bitti. Yarın yenilenir.");
      if (teklif) return "";
      return davetEt
        ? t("Bu cihazdaki ücretsiz canlı şef süresi tek seferlikti. Bir arkadaşını davet edersen ikinize de {0}'ar dakika eklenir.", davetDk())
        : t("Bu cihazdaki ücretsiz canlı şef süresi tek seferlikti.");
    }
    if (s.kod === "acil_sure") return t("Acil şefin 3 dakikası doldu. Yemek hâlâ zorluyorsa şefle pişirmeye devam edebilirsin.");
    if (teklif) return t("Bugünkü ücretsiz süre doldu.");
    if (s.neden && s.kod !== "kullanici") return t(s.neden);
    return "";
  });

  const istatistik = $derived.by(() => {
    const parca: { simge: "saat" | "tamam"; yazi: string }[] = [];
    if (s.sureDk) parca.push({ simge: "saat", yazi: t("{0} dk", s.sureDk) });
    if (!serbest && il) parca.push({ simge: "tamam", yazi: t("{0}/{1} adım", il.tamam.length, n) });
    return parca;
  });
  const sirada = $derived(!serbest && p && il && !s.tarifBitti ? p.adimlar[il.adim]?.baslik : null);

  const paylasilir = $derived(!!(p && s.kare && !engel && !s.tarifBitti && !acil));

  // Pişirme defterine düşen kayıt ve bu pişirmeyle kazanılan rozetler (bir kez kutlanır).
  const defterKaydi = ders.defter;
  const yeniRozetler = (defterKaydi?.yeni ?? []).map((id) => rozetBul(id)).filter((r) => !!r);
  const kayitPuani = $derived(defterKaydi ? (kayitBul(defterKaydi.id)?.puan ?? 0) : 0);
  if (yeniRozetler.length) {
    kayit.rozet_gorulen = [...new Set([...(kayit.rozet_gorulen ?? []), ...yeniRozetler.map((r) => r.id)])];
    kaydet();
  }

  const okul = okulDersi ? okulOzeti() : null;
  const sonraki = okulDersi ? sonrakiDers(p?.id) : null;
  const ilkKez = !!okul && !!defterKaydi && okul.dersler.find((d) => d.tarif.id === p?.id)?.bitti === kayitBul(defterKaydi.id)?.zaman;

  // Acil şef bitince (kopma, izin ve duraklatma dışında) aynı 3 dakikayı yinelemek yerine şefle serbest pişirmeye geçilir.
  const acilDevam = acil && !duraklatildi && !["izin", "baglanti", "yogun", "yas_dogrulama"].includes(s.kod);
  const donusYazi = $derived(
    ["izin", "yas_dogrulama", "yogun"].includes(s.kod) ? t("Tekrar dene") : s.kod === "baglanti" ? t("Tekrar bağlan") : duraklatildi ? t("Kaldığın yerden devam et") : acilDevam ? t("Şefle pişirmeye devam et") : t("Pişirmeye dön"),
  );
  // Duraklatılan ya da kopan pişirmeye dönüşte şef masa kontrolü beklemeden kaldığı yerden sürdürür.
  function donus() {
    if (acilDevam) {
      const serbestTarif = tarifBul(SERBEST);
      if (serbestTarif) dersBaslat(serbestTarif, { hemen: true });
      return;
    }
    // Şef hiç çağrılmadan uzayan hazırlıktan dönülüyorsa yine masa kontrolü açılır.
    if (p) dersBaslat(p, { devam: true, hemen: s.kod === "arka_plan" || s.kod === "baglanti" || (s.kod === "mola" && s.sureDk > 0) });
  }
  const kutlama = $derived(s.tarifBitti && baslik === t("Afiyet olsun!"));

  // Yarım kalan tarif için hatırlatma yalnızca bir kez sorulur.
  const hatirlatSor = !ENGEL.includes(s.kod) && !s.tarifBitti && s.sureDk > 0 && hatirlatmaSor(p);
  const simdi = new Date();
  const onizleme = hatirlatmaZamani(simdi);
  // Hatırlatma ya bugünün sabahında ya yarındır. Gün sözü cümlenin içinde yazılıdır; parçadan kurulunca
  // İngilizcede "at Tomorrow around 1:55 PM", Almancada "um Morgen gegen 13:55" çıkıyordu.
  const yarinMi = (z: Date) => z.getDate() !== simdi.getDate();
  let hatirlatCevap = $state<string | null>(null);
  let hatirlatBekle = $state(false);

  async function hatirlat() {
    if (hatirlatBekle) return;
    hatirlatBekle = true;
    const r = await hatirlatmaAc(p);
    hatirlatBekle = false;
    hatirlatCevap = !r.izin
      ? t("Bildirim izni kapalı. İstersen telefonun ayarlarından Sofrato'nun bildirimlerini açabilirsin.")
      : r.zaman
        ? yarinMi(r.zaman)
          ? t("Tamam. Yarın {0} civarında hatırlatacağım.", saatDakika(r.zaman))
          : t("Tamam. Bugün {0} civarında hatırlatacağım.", saatDakika(r.zaman))
        : t("Tamam, hatırlatma açık.");
  }

  function gerekYok() {
    hatirlatmaIstemedi();
    hatirlatCevap = "";
  }
</script>

<div class={["ekran son", { kutlama }]}>
  <header class="ust-cubuk">
    <button class="ikon-dugme kapat" onclick={() => git("mutfak")} aria-label={t("Mutfağa dön")}>
      <Simge ad="kapat" />
    </button>
    <span class="sag">
      <span class="etiket">{duraklatildi ? t("Duraklatıldı · {0}", saatYazi) : t("Pişirme bitti · {0}", saatYazi)}</span>
      {#if paylasilir && p}
        <button class="ikon-dugme paylas" onclick={() => paylasimAc(p, s.kare)} aria-label={t("İlerlemeni paylaş")}>
          <Simge ad="paylas" />
        </button>
      {/if}
    </span>
  </header>

  <div class="icerik">
    <section class="bas">
      {#if p}
        <div class="foto">
          <TarifGorsel tarif={p} kare={s.kare} />
          {#if kutlama}
            <span class="tamamlandi" aria-hidden="true">
              <Simge ad="tamam" boyut={24} kalinlik={2.5} />
            </span>
          {/if}
        </div>
      {/if}

      <div class="ozet">
        {#if kutlama}
          <svg class="sus" viewBox="0 0 84 16" aria-hidden="true">
            <path d="M1 9H28M56 9H83" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
            <path d="M41 14C34 14 31 9 32 4C38 4 42 8 41 14ZM43 14C43 7 48 2 54 2C53 9 49 14 43 14Z" fill="currentColor" />
          </svg>
        {/if}
        <h1 class="h1">{baslik}</h1>
        {#if istatistik.length}
          <div class="istatistik">
            {#each istatistik as parca}
              <span class="stat">
                {#if parca.simge === "saat"}
                  <Simge ad="saat" boyut={16} />
                {:else}
                  <Simge ad="tamam" boyut={16} kalinlik={2.3} />
                {/if}
                {parca.yazi}
              </span>
            {/each}
          </div>
        {/if}
      </div>
    </section>

    {#if aciklama}
      <p class="aciklama">{aciklama}</p>
    {/if}

    {#if sirada}
      <div class="sirada">
        <span class="sirada-ikon" aria-hidden="true">
          <Simge ad="ileri" boyut={20} />
        </span>
        <span><b>{t("Sırada:")}</b> {sirada}</span>
      </div>
    {/if}

    {#if s.sonNot && !engel}
      <section class="not">
        <h3><Simge ad="sef" boyut={19} />{t("Şefin son notu")}</h3>
        <p>{s.sonNot}</p>
      </section>
    {/if}

    {#if okul}
      <div class="okul-karnesi">
        <OkulKarnesi ozet={okul} kucuk yeni={ilkKez ? (p?.id ?? null) : null} />
      </div>
    {/if}

    {#if defterKaydi}
      <section class="defter" aria-labelledby="defter-baslik">
        <h3 class="h3" id="defter-baslik"><Simge ad="defter" boyut={19} />{t("Defterine eklendi")}</h3>
        {#if yeniRozetler.length}
          <ul class="rozetler">
            {#each yeniRozetler as r (r.id)}
              <li>
                <span class="rozet-ikon" aria-hidden="true"><Simge ad={r.simge} boyut={20} /></span>
                <span><b>{t("Yeni rozet: {0}", t(r.ad))}</b><small>{t(r.aciklama)}</small></span>
              </li>
            {/each}
          </ul>
        {:else}
          <p>{t("Unvanın: {0}.", t(unvanDurumu().ad))} {unvanDurumu().kalan}</p>
        {/if}
        <div class="puan" role="radiogroup" aria-label={t("Nasıl oldu?")}>
          <span>{t("Nasıl oldu?")}</span>
          {#each [1, 2, 3, 4, 5] as y (y)}
            <button
              role="radio"
              aria-checked={kayitPuani === y}
              aria-label={t("{0} yıldız", y)}
              class={{ dolu: kayitPuani >= y }}
              onclick={() => defterKaydi && puanVer(defterKaydi.id, y)}
            ><Simge ad="yildiz" boyut={24} /></button>
          {/each}
        </div>
        <button class="dugme ince" onclick={() => defterKaydi && kayitAc(defterKaydi.id)}>
          <Simge ad="kalem" boyut={17} />{t("Not ve fotoğraf ekle")}
        </button>
      </section>
    {/if}

    {#if hatirlatSor && hatirlatCevap !== ""}
      <section class="hatirlat" aria-live="polite">
        {#if hatirlatCevap}
          <div class="cevap">
            <Simge ad="saat" boyut={20} />
            <p>{hatirlatCevap}</p>
          </div>
        {:else}
          <h3 class="h3">{t("Kaldığın yeri hatırlatayım mı?")}</h3>
          <p>
            {yarinMi(onizleme)
              ? t("Yarın {0} civarında telefonuna kısa bir bildirim gelir. Hesap'tan istediğin an kapatırsın.", saatDakika(onizleme))
              : t("Bugün {0} civarında telefonuna kısa bir bildirim gelir. Hesap'tan istediğin an kapatırsın.", saatDakika(onizleme))}
          </p>
          <div class="secim">
            <button class="dugme ikincil" onclick={hatirlat} disabled={hatirlatBekle}>
              <Simge ad="saat" boyut={18} />{t("Hatırlat")} </button>
            <button class="dugme ince" onclick={gerekYok}>{t("Gerek yok")}</button>
          </div>
        {/if}
      </section>
    {/if}

    {#if teklif && p}
      <div class="teklif-yer">
        {#key ekTeklif}
          <Teklif
            tur={ekTeklif ? "ek" : "abonelik"}
            baslik={serbest
              ? t("Şefinle pişirmeye devam et.")
              : p.sure_dk
                ? t("Bu tarifi bitirmene yaklaşık {0} dakika kaldı.", kalanDk(p))
                : t("Bu tarifte {0} adım kaldı.", Math.max(1, p.adimlar.length - ilerlemeOku(p.id).tamam.length))}
            aciklama={ekTeklif ? t("Ek dakikayla hemen devam edebilirsin.") : t("Abonelikle her ay canlı şef süren olur.")}
            vazgec={() => git("mutfak")}
            digeri={!aboneMi() && ekSatisMumkun() ? { yazi: ekTeklif ? t("Abonelik planlarına bak") : t("Yalnız ek dakika al"), sec: () => (ekSecildi = !ekSecildi) } : undefined}
          />
        {/key}
        {#if davetEt}
          <button class="dugme ince davet" onclick={() => panelAc("davet")}> {t("Ya da arkadaşını davet et: ikinize {0}'ar dk", davetDk())} </button>
        {/if}
      </div>
    {/if}
  </div>

  {#if !(teklif && p)}
    <div class="alt-alan">
      {#if okulDersi}
        {#if sonraki}
          <button class="dugme" onclick={() => sonraki && git("tarif", sonraki.tarif, "okul")}>
            {t("Sıradaki ders")}<Simge ad="ileri" boyut={24} />
          </button>
        {/if}
        <button class={["dugme", { ince: !!sonraki }]} onclick={() => git("okul", null)}>{t("Şef okuluna dön")}</button>
      {:else if s.tarifBitti && p}
        <button class="dugme" onclick={() => paylasimAc(p, s.kare)}> {t("Tabağını paylaş")}<Simge ad="paylas" boyut={24} />
        </button>
        <button class="dugme ince" onclick={() => git("mutfak")}>{t("Yeni tarif seç")}</button>
      {:else if !engel && p}
        <button class="dugme" onclick={donus}>
          {donusYazi}<Simge ad="ileri" boyut={24} />
        </button>
        <button class="dugme ince" onclick={() => git("mutfak")}>{t("Mutfağa dön")}</button>
      {:else if davetEt}
        <button class="dugme" onclick={() => panelAc("davet")}> {t("Arkadaşını davet et")}<Simge ad="paylas" boyut={24} />
        </button>
        <button class="dugme ince" onclick={() => git("mutfak")}>{t("Mutfağa dön")}</button>
      {:else}
        <button class="dugme" onclick={() => git("mutfak")}>{t("Mutfağa dön")}</button>
      {/if}
      {#if s.sureDk > 0}
        <button class="dugme ince bildir" onclick={() => panelAc("bildir")}>
          <Simge ad="bayrak" boyut={15} />{t("Şefin bir yanıtını bildir")} </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .son {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 600px;
    height: var(--ekran);
    min-height: 0;
    margin-inline: auto;
    box-sizing: border-box;
    overflow: hidden;
    background: var(--kagit);
  }

  .ust-cubuk {
    flex: none;
    gap: 8px;
  }

  .kapat {
    margin-inline-start: -8px;
  }

  .sag {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .sag .etiket {
    font-variant-numeric: tabular-nums;
  }

  .paylas {
    margin-inline-end: -6px;
    color: var(--vurgu-yazi);
  }

  .icerik {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 18px;
    min-height: 0;
    padding: 10px var(--kenar) 26px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding-block: 16px;
    overflow-wrap: anywhere;
  }

  .icerik > * {
    flex: none;
    min-width: 0;
  }

  .bas {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
  }

  .foto {
    position: relative;
    width: 100%;
    height: clamp(150px, calc(var(--ekran) * 0.25), 250px);
    overflow: hidden;
    isolation: isolate;
    border-radius: 22px;
    background: var(--keten);
  }

  .foto :global(img) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .ozet {
    display: grid;
    justify-items: start;
    gap: 13px;
    width: 100%;
  }

  .h1 {
    margin: 0;
  }

  .istatistik {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .stat {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: 99px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 660;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  .kutlama .bas {
    align-items: center;
    gap: 23px;
  }

  .kutlama .foto {
    height: clamp(190px, calc(var(--ekran) * 0.29), 330px);
    border-radius: 25px;
  }

  .tamamlandi {
    position: absolute;
    inset-inline-end: 15px;
    bottom: 15px;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 2px solid var(--beyaz);
    border-radius: 50%;
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .kutlama .ozet {
    justify-items: center;
    gap: 12px;
    text-align: center;
  }

  .sus {
    width: 84px;
    height: 16px;
    color: var(--vurgu-yazi);
  }

  .kutlama .h1 {
    color: var(--vurgu-yazi);
    font-size: clamp(39px, calc(var(--en) * .105), 55px);
    font-style: italic;
    line-height: 1.08;
  }

  .kutlama .istatistik {
    justify-content: center;
  }

  .kutlama .stat {
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .aciklama {
    margin: 0;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.55;
  }

  .sirada,
  .not,
  .defter,
  .hatirlat {
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .sirada {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
    font-size: 15px;
    line-height: 1.45;
  }

  .sirada-ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .sirada b {
    font-weight: 720;
  }

  .not {
    position: relative;
    padding: 18px 18px 19px 24px;
    overflow: hidden;
    background: var(--porselen);
  }

  .not::before {
    content: "";
    position: absolute;
    top: 18px;
    bottom: 18px;
    inset-inline-start: 11px;
    width: 2px;
    border-radius: 2px;
    background: var(--vurgu);
  }

  .not h3 {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0 0 9px;
    color: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 14px;
    font-weight: 710;
    line-height: 1.35;
  }

  .not p {
    margin: 0;
    font-family: var(--baslik);
    font-size: clamp(19px, calc(var(--en) * .05), 22px);
    font-style: italic;
    font-weight: 460;
    letter-spacing: -0.015em;
    line-height: 1.45;
    white-space: pre-line;
  }

  .defter {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 18px;
  }

  .defter h3 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: var(--vurgu-yazi);
  }

  .defter > p {
    margin: 0;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .okul-karnesi {
    margin-top: 20px;
  }

  .rozetler {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rozetler li {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .rozetler b {
    display: block;
    font-size: 15px;
    font-weight: 700;
  }

  .rozetler small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .rozet-ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: var(--vurgu);
    color: var(--ters);
  }

  .puan {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .puan > span {
    margin-inline-end: auto;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 600;
  }

  .puan button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    color: var(--soluk);
  }

  .puan button.dolu {
    color: var(--uyari);
  }

  .puan button.dolu :global(path) {
    fill: currentColor;
  }

  .defter .dugme {
    align-self: flex-start;
  }

  .hatirlat {
    padding: 18px;
  }

  .hatirlat h3 {
    margin: 0 0 7px;
  }

  .hatirlat p {
    margin: 0;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .cevap {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--vurgu-yazi);
  }

  .cevap :global(svg) {
    flex: none;
    margin-top: 2px;
  }

  .secim {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: center;
    gap: 8px;
    margin-top: 16px;
  }

  .secim .dugme {
    min-width: 0;
    min-height: 46px;
    height: auto;
    padding: 10px 6px;
    gap: 6px;
    font-size: 15px;
  }

  .teklif-yer {
    padding: 22px 0 var(--alt);
    border-top: 1px solid var(--cizgi);
  }

  .davet {
    height: auto;
    min-height: 44px;
    margin-top: 12px;
    padding: 10px 4px;
    line-height: 1.4;
    white-space: normal;
    text-wrap: balance;
  }

  .alt-alan {
    position: relative;
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 3px;
    width: 100%;
    padding: 14px var(--kenar) calc(8px + var(--alt));
    box-sizing: border-box;
    background: var(--kagit);
  }

  .bildir {
    gap: 7px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 580;
  }

  @media (max-height: 700px) {
    .icerik {
      gap: 15px;
      padding-top: 4px;
    }

    .bas {
      gap: 16px;
    }

    .alt-alan {
      gap: 0;
      padding-top: 10px;
    }
  }

  @media (max-width: 350px) {
    .hatirlat {
      padding: 15px;
    }

    .secim .dugme {
      font-size: 14px;
    }
  }
</style>
