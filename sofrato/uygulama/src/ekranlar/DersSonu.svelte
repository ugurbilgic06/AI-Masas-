<script lang="ts">
  import { t } from "../dil/dil";
  // Pişirme özeti, şefin son notu ve sıradaki adım.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import { sefBul } from "../icerik/sefler";
  import { vitrinKapagi } from "../tasarim/vitrin";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { aboneMi, davetDk, davetHakkiVar, ders, dersBaslat, durum, ekSatisMumkun, git, hatirlatmaAc, hatirlatmaIstemedi, hatirlatmaSor, ilerlemeOku, kalanDk, panelAc, paylasimAc, sureSonucu, tarifBul } from "../cekirdek/uygulama.svelte";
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
  const sef = $derived(sefBul(kayit.ayar.sef));
  const saatYazi = saatDakika(new Date());
  const serbest = adimsizMi(p);
  const acil = p?.id === ACIL;
  const il = $derived(p ? ilerlemeOku(p.id) : null);
  const n = p?.adimlar.length ?? 0;

  // Sürenin bitmesi ya da şefin kapalı olması pişirmeye dönmeyi engeller.
  const ENGEL = ["kota", "gunluk_tavan", "ip_tavan", "anahtar_yok", "yas_kucuk"];
  // Süre bitince (ya da ücretsiz denemenin günlük sınırında) bu ekranda plan ya da ek dakika alınırsa engel kalkar,
  // kaldığı yerden sürdürülür.
  const { sureGeldi, kota, teklif } = $derived(sureSonucu(s));
  const engel = $derived(ENGEL.includes(s.kod) && !sureGeldi);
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
  const kapak = $derived(!!p && (s.kare || s.tarifBitti || s.sureDk || s.ilerlenen || il?.tamam.length));
  const zamanEtiketi = duraklatildi ? t("Duraklatıldı · {0}", saatYazi) : t("Pişirme bitti · {0}", saatYazi);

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
    <button class="kapat" onclick={() => git("mutfak")} aria-label={t("Mutfağa dön")}>
      <Simge ad="geri" boyut={20} kalinlik={2.2} />{t("Mutfağa dön")}
    </button>
    <span class="sag">
      <span class="zaman">{zamanEtiketi.replace(" · ", "\n")}</span>
      {#if paylasilir && p}
        <button class="ikon-dugme paylas" onclick={() => paylasimAc(p, s.kare)} aria-label={t("İlerlemeni paylaş")}>
          <Simge ad="paylas" />
        </button>
      {/if}
    </span>
  </header>

  <div class="icerik">
    <section class={["bas", { kapak }]}>
      {#if p && kapak}
        <div class="foto">
          <TarifGorsel tarif={p} kare={s.kare} kapak={vitrinKapagi(p)} />
        </div>
      {/if}

      <div class="ozet">
        <SefYuzu {sef} boyut={82} />
        <h1 class="h1">{baslik}</h1>
        {#if p && !serbest}<p>{p.baslik}</p>{/if}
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
        <h3 class="h3" id="defter-baslik">{t("Defterine eklendi")}</h3>
        {#if yeniRozetler.length}
          <ul class="rozetler">
            {#each yeniRozetler as r (r.id)}
              <li>
                <span class="rozet-ikon" aria-hidden="true"><Simge ad={r.simge} boyut={20} /></span>
                <span>
                  <span class="okuyucu">{t("Yeni rozet: {0}", t(r.ad))}</span>
                  <span aria-hidden="true"><b>{t("Yeni rozet")}</b>{t(r.ad)}.</span>{" "}{t(r.aciklama)}
                </span>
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
        <button class="dugme ince satir" onclick={() => defterKaydi && kayitAc(defterKaydi.id)}>
          <Simge ad="foto" boyut={23} kalinlik={2.4} /><span>{t("Not ve fotoğraf ekle")}</span><Simge ad="sag" boyut={19} />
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
        <button class="dugme" onclick={() => paylasimAc(p, s.kare)}>
          <Simge ad="paylas" boyut={21} kalinlik={2.4} />{t("Tabağını paylaş")}
        </button>
        <button class="dugme ince satir" onclick={() => git("mutfak")}>
          <Simge ad="kesfet" boyut={23} kalinlik={2.4} /><span>{t("Yeni tarif seç")}</span><Simge ad="sag" boyut={19} />
        </button>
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
          <Simge ad="bayrak" boyut={19} />{t("Şefin bir yanıtını bildir")} </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .son {
    padding-bottom: calc(28px + var(--alt));
    overflow-wrap: anywhere;
  }
  .ust-cubuk, .icerik, .alt-alan {
    width: 100%;
    max-width: 680px;
    margin-inline: auto;
  }
  .ust-cubuk {
    min-height: 68px;
    padding: 12px 18px;
  }
  .kapat, .sag, .stat {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .kapat {
    min-height: 44px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 720;
  }
  .zaman {
    white-space: pre-line;
    text-align: end;
    font-size: 14px;
    font-weight: 510;
    line-height: 1.42;
    color: var(--ikincil);
  }
  .paylas { color: var(--vurgu-yazi); }
  .icerik { padding-inline: var(--kenar); }
  .bas {
    margin-inline: calc(-1 * var(--kenar));
    text-align: center;
    background: var(--sef-satiri);
  }
  .foto { height: clamp(165px, calc(var(--en) * .55), 290px); }
  .ozet {
    position: relative;
    padding: 18px var(--kenar) 17px;
    background: var(--sef-satiri);
    border-radius: 25px 25px 0 0;
  }
  .kapak .ozet { margin-top: -18px; padding-top: 0; }
  .ozet :global(.yuz) {
    vertical-align: top;
    margin-bottom: 5px;
    outline: none;
    border: 5px solid var(--sef-satiri);
  }
  .kapak .ozet :global(.yuz) { margin-top: -41px; }
  .h1 { font: 690 34px/1.06 var(--baslik); }
  .ozet p { margin-top: 4px; font-size: 18px; font-weight: 660; line-height: 1.42; }
  .istatistik {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 17px;
    margin-top: 11px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 700;
    line-height: 1.35;
  }
  .stat :global(svg), .satir :global(svg) { color: var(--vurgu-yazi); }
  .aciklama, .sirada, .not, .rozetler li, .hatirlat, .defter > p {
    margin-top: 12px;
    padding: 15px;
    border-radius: 14px;
    background: var(--keten);
    font-size: 15px;
    line-height: 1.42;
  }
  .sirada, .rozetler li, .cevap, .not h3 {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }
  .sirada-ikon { flex: none; color: var(--vurgu-yazi); }
  .not { background: var(--sef-satiri); }
  .not h3 { margin-bottom: 5px; font-size: 16px; }
  .not p { white-space: pre-line; }
  .okul-karnesi, .teklif-yer { margin-top: 20px; }
  .defter { padding: 21px 0 9px; }
  .h3, .puan > span { font: 690 25px/1.06 var(--baslik); letter-spacing: -.9px; }
  .rozetler li, .defter > p { background: var(--basari-zemin); color: var(--basari); }
  .rozetler b { display: block; margin-bottom: 3px; font-size: 16px; }
  .rozet-ikon { flex: none; }
  .puan {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 5px;
    margin: 23px 0 3px;
  }
  .puan > span { flex-basis: 100%; }
  .puan button {
    display: grid;
    place-items: center;
    width: max(44px, 17%);
    height: 49px;
    border-radius: 13px;
    background: var(--keten);
    color: var(--soluk);
  }
  .puan button :global(svg) { width: 29px; height: 29px; stroke-width: 2.8; }
  .puan button.dolu { background: var(--sef-satiri); color: var(--vurgu-yazi); }
  .puan button.dolu :global(path) { fill: currentColor; }
  .dugme.satir {
    min-height: 60px;
    padding: 11px 0;
    gap: 13px;
    color: var(--murekkep);
    font-size: 16.5px;
    font-weight: 720;
    text-align: start;
  }
  .satir span { flex: 1; }
  .hatirlat p { margin-top: 7px; color: var(--ikincil); }
  .cevap :global(svg) { color: var(--basari); }
  .secim { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
  .secim .dugme { flex: 1 1 125px; min-height: 48px; padding: 9px; }
  .davet { margin-top: 7px; }
  .alt-alan { padding: 5px var(--kenar) 0; border-top: 0; }
  .bildir { justify-content: flex-start; padding-inline: 0; }
  @media (max-width: 349px) {
    .h1 { font-size: 29px; }
    .h3, .puan > span { font-size: 22px; }
  }
</style>
