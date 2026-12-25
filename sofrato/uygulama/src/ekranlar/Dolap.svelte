<script lang="ts">
  import { t, tb } from "../dil/dil";
  import {
    desenOnayli,
    desenOnayVer,
    git,
    kaydirmaYeri
  } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { eylemTusuMu } from "../cekirdek/yardimci";
  import {
    dolap,
    dolapBosalt,
    dolapFotoOku,
    oneriEkle,
    dolapTarifleri,
    dolapTarifiSil,
    EN_COK_MALZEME,
    eslesenler,
    malzemeCikar,
    malzemeEkle,
    malzemeler,
    oneriler,
    onerilerGuncel,
    oneriyiPisir,
    sefOnerisiAcik,
    sefOnersin,
    temelDegistir,
    temelVar,
    tercih,
    tercihSec,
    TERCIHLER
  } from "../cekirdek/dolap.svelte";
  import {
    GRUPLAR,
    malzemeOner,
    malzemeGoster
  } from "../icerik/malzemeler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";

  type Tarif = ReturnType<typeof dolapTarifleri>[number];

  // Dolabı fotoğrafla: ilk kullanımda açık rıza (tarif okumayla ortak), sonra doğrudan kamera.
  let fotoGirdi = $state<HTMLInputElement>();
  let fotoRiza = $state(false);
  let rizaSor = $state(false);
  const fotoOkunuyor = $derived(dolap.bekliyor === "foto");

  function fotografla() {
    if (dolap.bekliyor !== null) return;
    if (!desenOnayli()) {
      rizaSor = true;
      return;
    }
    fotoGirdi?.click();
  }

  function rizaylaFotografla() {
    if (!fotoRiza) return;
    desenOnayVer();
    rizaSor = false;
    fotoGirdi?.click();
  }

  function fotoSecildi(e: Event) {
    const g = e.currentTarget as HTMLInputElement;
    const dosyalar = Array.from(g.files ?? []);
    g.value = "";
    if (dosyalar.length) void dolapFotoOku(dosyalar);
  }

  let yazi = $state("");
  let giris = $state<HTMLInputElement>();
  let ipucu = $state("");
  let grup = $state(GRUPLAR[0]?.grup ?? "");
  let bosaltOnayi = $state(false);
  let silOnayi = $state<string | null>(null);

  const elde = $derived(malzemeler());
  const dolu = $derived(elde.length > 0);
  const sinirda = $derived(elde.length >= EN_COK_MALZEME);
  const temel = $derived(temelVar());
  const seciliGrup = $derived(
    GRUPLAR.find((g) => g.grup === grup) ?? GRUPLAR[0]
  );

  const tamamlama = $derived(
    yazi.trim() && !sinirda
      ? malzemeOner(yazi, elde, 6).slice(0, 6)
      : []
  );

  const mevcutAdlar = $derived.by(() => {
    return new Set(elde.map((ad) => normalAd(ad)));
  });

  const eslesmeler = $derived(dolu ? eslesenler() : []);
  const sefAcik = $derived(sefOnerisiAcik());
  const seciliTercih = $derived(tercih());
  const sefOnerileri = $derived(oneriler());
  const guncel = $derived(onerilerGuncel());
  const kayitlar = $derived(dolapTarifleri());
  const mesgul = $derived(dolap.bekliyor !== null);
  const dusunuyor = $derived(dolap.bekliyor === "oneri");

  function normalAd(ad: string) {
    return ad.trim().toLocaleLowerCase("tr-TR");
  }

  function dolapta(ad: string) {
    return mevcutAdlar.has(normalAd(ad));
  }

  function ekle(ad: string, odakla = false) {
    const temiz = ad.trim();

    if (!temiz) {
      giris?.focus({ preventScroll: true });
      return;
    }

    if (malzemeEkle(temiz)) {
      yazi = "";
      ipucu = "";
      bosaltOnayi = false;

      if (odakla) {
        giris?.focus({ preventScroll: true });
      }

      return;
    }

    ipucu = dolapta(temiz)
      ? t("Zaten dolabında")
      : sinirda
        ? t("Dolabına en fazla {0} malzeme ekleyebilirsin.", EN_COK_MALZEME)
        : t("Zaten dolabında");

    if (odakla) {
      giris?.focus({ preventScroll: true });
    }
  }

  function cikar(ad: string) {
    const kayitliAd = elde.find((m) => normalAd(m) === normalAd(ad));

    if (kayitliAd) {
      malzemeCikar(kayitliAd);
    }

    ipucu = "";
    bosaltOnayi = false;
  }

  function hizliDegistir(ad: string) {
    if (dolapta(ad)) {
      cikar(ad);
    } else {
      ekle(ad);
    }
  }

  function bosalt() {
    if (!bosaltOnayi) {
      bosaltOnayi = true;
      return;
    }

    dolapBosalt();
    bosaltOnayi = false;
    ipucu = "";
    yazi = "";
  }

  function tarifSil(p: Tarif) {
    if (silOnayi !== p.id) {
      silOnayi = p.id;
      return;
    }

    dolapTarifiSil(p);
    silOnayi = null;
  }

  function oneriIste() {
    if (!dolu || mesgul) return;
    void sefOnersin();
  }

  function oneriyiAc(i: number) {
    if (mesgul) return;
    void oneriyiPisir(i);
  }

  // Onaylar, ekran kapanırsa veya seçim değişirse de iptal edilir.
  $effect(() => {
    if (!bosaltOnayi) return;

    const zaman = setTimeout(() => {
      bosaltOnayi = false;
    }, 4000);

    return () => clearTimeout(zaman);
  });

  $effect(() => {
    if (silOnayi === null) return;

    const zaman = setTimeout(() => {
      silOnayi = null;
    }, 4000);

    return () => clearTimeout(zaman);
  });

  $effect(() => {
    if (!ipucu) return;

    const zaman = setTimeout(() => {
      ipucu = "";
    }, 3000);

    return () => clearTimeout(zaman);
  });
</script>

{#snippet bekleme()}
  <span class="bekleme" aria-hidden="true">
    <span></span>
    <span></span>
    <span></span>
  </span>
{/snippet}

{#snippet tarifBilgisi(sure?: number, seviye?: string)}
  {#if sure || seviye}
    <span class="tarif-bilgi">
      {#if sure}
        <span class="sure mono">
          <Simge ad="saat" boyut={15} kalinlik={1.9} /> {t("{0} dk", sure)} </span>
      {/if}

      {#if sure && seviye}
        <span aria-hidden="true">·</span>
      {/if}

      {#if seviye}
        <span>{t(seviye)}</span>
      {/if}
    </span>
  {/if}
{/snippet}

<div class="ekran dolap" {@attach kaydirmaYeri("dolap")}>
  <div class="icerik">
    <header class="baslik-alani">
      <div class="baslik-satiri">
        <h1 class="h1">{t("Dolap")}</h1>

        {#if dolu}
          <button
            type="button"
            class={["bag", "bosalt", { onay: bosaltOnayi }]}
            onclick={bosalt}
          >
            {bosaltOnayi ? t("Emin misin?") : t("Boşalt")}
          </button>
        {/if}
      </div>

      <p class="aciklama"> {t("Elindekileri ekle, neler pişirebileceğini birlikte bulalım. İstersen şef de önersin.")} </p>
    </header>

    <main>
      <section class="malzeme-alani" aria-label={t("Dolabındaki malzemeler")}>
        <div class="ekleme-satiri">
          <input
            bind:this={giris}
            bind:value={yazi}
            type="text"
            aria-label={t("Malzeme ekle")}
            aria-describedby="malzeme-ipucu"
            placeholder={t("Malzeme ekle: domates, yumurta…")}
            enterkeyhint="done"
            autocomplete="off"
            autocapitalize="off"
            oninput={() => {
              ipucu = "";
            }}
            onkeydown={(event) => {
              if (eylemTusuMu(event)) {
                event.preventDefault();
                ekle(yazi, true);
              }
            }}
          />

          <button
            type="button"
            class="ekle"
            aria-label={t("Ekle")}
            onclick={() => ekle(yazi, true)}
          >
            <Simge ad="arti" boyut={24} kalinlik={2.2} />
          </button>
        </div>

        {#if sefAcik}
          <div class="foto-satiri">
            <button type="button" class="foto-dugme" disabled={mesgul} aria-busy={fotoOkunuyor} onclick={fotografla}>
              <Simge ad="foto" boyut={20} kalinlik={1.9} />
              {fotoOkunuyor ? t("Şef fotoğrafa bakıyor…") : t("Dolabı fotoğrafla")}
            </button>
            {#if !fotoOkunuyor && !rizaSor}
              <span class="foto-alt">{t("Buzdolabını ya da kileri çek, şef malzemeleri yazsın.")}</span>
            {/if}
          </div>
          {#if rizaSor}
            <div class="foto-riza">
              <OnayKutusu bind:checked={fotoRiza}> {@html tb("Paylaştığım bağlantının, yazının ve fotoğrafların tarifi ya da malzemeleri çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum. Sofrato fotoğrafları saklamaz; Google kötüye kullanım denetimi için 55 güne kadar tutabilir.")} <button type="button" class="bag satir-ici" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>{t("Aydınlatma metni")}</button>
              </OnayKutusu>
              <button type="button" class="dugme orta" disabled={!fotoRiza} onclick={rizaylaFotografla}><Simge ad="foto" boyut={20} />{t("Fotoğraf çek")}</button>
            </div>
          {/if}
          {#if dolap.fotoNot}
            <p class="ipucu foto-not" aria-live="polite">{dolap.fotoNot}</p>
          {/if}
          {#if dolap.oneriler.length}
            <div class="cipler tamamlama" role="group" aria-label={t("Şefin emin olamadığı malzemeler")}>
              {#each dolap.oneriler as ad (ad)}
                <button type="button" class="cip tamamlama-cip" aria-label={t("{0} ekle", malzemeGoster(ad))} onclick={() => oneriEkle(ad)}>
                  <span class="cip-ic">
                    <Simge ad="arti" boyut={15} kalinlik={2} />
                    <span>{malzemeGoster(ad)}?</span>
                  </span>
                </button>
              {/each}
            </div>
          {/if}
          <input bind:this={fotoGirdi} type="file" accept="image/*" capture="environment" hidden onchange={fotoSecildi} />
        {/if}

        <div id="malzeme-ipucu" aria-live="polite" aria-atomic="true">
          {#if ipucu}
            <p class="ipucu">{ipucu}</p>
          {:else if sinirda}
            <p class="ipucu"> {t("Dolabın dolu. Yeni bir malzeme eklemek için birini çıkar.")} </p>
          {/if}
        </div>

        {#if tamamlama.length > 0}
          <div
            class="cipler tamamlama"
            role="group"
            aria-label={t("Malzeme önerileri")}
          >
            {#each tamamlama as ad (ad)}
              <button
                type="button"
                class="cip tamamlama-cip"
                aria-label={t("{0} ekle", malzemeGoster(ad))}
                onclick={() => ekle(ad, true)}
              >
                <span class="cip-ic">
                  <Simge ad="arti" boyut={15} kalinlik={2} />
                  <span>{malzemeGoster(ad)}</span>
                </span>
              </button>
            {/each}
          </div>
        {/if}

        {#if dolu}
          <div class="mevcut">
            <p class="malzeme-sayisi mono" aria-live="polite"> {t("{0} malzeme", elde.length)} </p>

            <div class="cipler" role="group" aria-label={t("Eklenen malzemeler")}>
              {#each elde as ad (ad)}
                <button
                  type="button"
                  class="cip mevcut-cip"
                  aria-label={t("{0} çıkar", malzemeGoster(ad))}
                  onclick={() => cikar(ad)}
                >
                  <span class="cip-ic">
                    <span>{malzemeGoster(ad)}</span>
                    <Simge ad="kapat" boyut={15} kalinlik={2.1} />
                  </span>
                </button>
              {/each}
            </div>
          </div>
        {:else}
          <div class="bos-dolap">
            <svg
              class="dolap-cizim"
              viewBox="0 0 78 92"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect
                x="16"
                y="8"
                width="45"
                height="73"
                rx="7"
                fill="var(--beyaz)"
              />
              <path d="M16 35h45M23 19v9M23 43v13M23 81v4M54 81v4" />
              <path d="M10 85h57" stroke="var(--ikincil)" />
              <path
                d="M40 16h12v11H40z"
                fill="var(--vurgu-zemin)"
                transform="rotate(-8 46 21.5)"
              />
              <path d="M46 14.5v3" />
              <path d="M7 25h6M10 22v6M64 10h8M68 6v8" />
              <path d="M67 39h5M69.5 36.5v5" />
              <path d="M38 65c0-5 4-9 9-9 0 5-4 9-9 9Z" />
              <path d="M38 65c0-4-3-7-7-7 0 4 3 7 7 7ZM38 65v5" />
            </svg>

            <div>
              <h2 class="h3">{t("Dolabın boş.")}</h2>
              <p>{t("Birkaç malzeme ekle; mesela yumurta, domates, biber.")}</p>
            </div>
          </div>
        {/if}

        <button
          type="button"
          class="temel-satiri"
          role="switch"
          aria-checked={temel}
          aria-labelledby="temel-baslik"
          aria-describedby="temel-alt"
          onclick={() => temelDegistir()}
        >
          <span class="temel-metin">
            <span id="temel-baslik">{t("Temel malzemeler evimde var")}</span>
            <span id="temel-alt">{t("Tuz, baharatlar, yağ, un, şeker, salça")}</span>
          </span>

          <span class={["anahtar", { acik: temel }]} aria-hidden="true">
            <span class="anahtar-nokta"></span>
          </span>
        </button>
      </section>

      <section class="bolum hizli" aria-labelledby="hizli-baslik">
        <h2 class="h2" id="hizli-baslik">{t("Hızlı ekle")}</h2>

        <div class="grup-seridi" role="group" aria-label={t("Malzeme grupları")}>
          <div class="gruplar">
            {#each GRUPLAR as g (g.grup)}
              <button
                type="button"
                class={["grup", { secili: grup === g.grup }]}
                aria-pressed={grup === g.grup}
                onclick={() => {
                  grup = g.grup;
                }}
              >
                <span>{g.ad}</span>
              </button>
            {/each}
          </div>
        </div>

        {#if seciliGrup}
          <div
            class="cipler hizli-cipler"
            role="group"
            aria-label={seciliGrup.ad}
          >
            {#each seciliGrup.kalemler as ad (ad)}
              <button
                type="button"
                class={["cip", { secili: dolapta(ad) }]}
                aria-pressed={dolapta(ad)}
                disabled={sinirda && !dolapta(ad)}
                onclick={() => hizliDegistir(ad)}
              >
                <span class="cip-ic">
                  {#if dolapta(ad)}
                    <Simge ad="tamam" boyut={15} kalinlik={2.2} />
                  {/if}

                  <span>{malzemeGoster(ad)}</span>
                </span>
              </button>
            {/each}
          </div>
        {/if}
      </section>

      {#if dolu}
        <section
          class="bolum eslesmeler"
          aria-labelledby="eslesme-baslik"
        >
          <h2 class="h2" id="eslesme-baslik"> {t("Dolabına uyan tarifler")} </h2>

          {#if eslesmeler.length > 0}
            <div class="eslesme-listesi">
              {#each eslesmeler as e (e.tarif.id)}
                <button
                  type="button"
                  class="eslesme"
                  onclick={() => git("tarif", e.tarif)}
                >
                  <span
                    class="tarif-resim"
                    style:--tarif={e.tarif.renk || "var(--vurgu)"}
                  >
                    <TarifGorsel tarif={e.tarif} />
                  </span>

                  <span class="tarif-metin">
                    <span class="tarif-adi uzun-ad">{e.tarif.baslik}</span>

                    {@render tarifBilgisi(e.tarif.sure_dk, e.tarif.seviye)}

                    {#if e.eksik.length === 0}
                      <span class="durum tamam">
                        <Simge ad="tamam" boyut={14} kalinlik={2.2} /> {t("Hepsi var")} </span>
                    {:else}
                      <span class="durum eksik"> {t("Eksik: {0}", e.eksik.join(", "))} </span>
                    {/if}

                    {#if e.yanEksik.length > 0}
                      <span class="yan-eksik"> {t("Süs için: {0}", e.yanEksik.join(", "))} </span>
                    {/if}
                  </span>
                </button>
              {/each}
            </div>
          {:else}
            <p class="eslesme-yok"> {t("Kataloğumuzda bu malzemelerle eşleşen tarif yok.")} {#if sefAcik} {t("Şefe sor, o bir şey bulur.")} {:else} {t("Birkaç malzeme daha eklemeyi dene.")} {/if}
            </p>
          {/if}
        </section>
      {/if}

      {#if sefAcik}
        <section class="bolum sef-alani" aria-labelledby="sef-baslik">
          <div class="sef-davet">
            <div class="sef-baslik">
              <span class="sef-simge" aria-hidden="true">
                <Simge ad="sef" boyut={26} kalinlik={1.8} />
              </span>

              <h2 class="h2" id="sef-baslik">{t("Şef ne önerir?")}</h2>
            </div>

            <p class="aciklama"> {t("Şef dolabına bakıp 4 yemek önerir; seçtiğini adım adım birlikte pişirirsiniz.")} </p>

            <div
              class="cipler tercihler"
              role="group"
              aria-label={t("Yemek tercihin")}
            >
              {#each TERCIHLER as tercih (tercih)}
                <button
                  type="button"
                  class={["cip", { secili: seciliTercih === tercih }]}
                  aria-pressed={seciliTercih === tercih}
                  disabled={mesgul}
                  onclick={() => tercihSec(tercih)}
                >
                  <span class="cip-ic">{t(tercih)}</span>
                </button>
              {/each}
            </div>

            <button
              type="button"
              class="dugme oneri-dugme"
              disabled={!dolu || mesgul}
              aria-busy={dusunuyor}
              onclick={oneriIste}
            >
              <span class="dugme-icerik" aria-live="polite">
                {#if dusunuyor}
                  {@render bekleme()} {t("Şef düşünüyor…")} {:else}
                  <Simge ad="sef" boyut={22} kalinlik={2} /> {t("Şef önersin")} {/if}
              </span>
            </button>

            {#if !dolu}
              <p class="sef-ipucu">{t("Önce dolabına bir malzeme ekle.")}</p>
            {/if}
          </div>

          <div aria-live="polite" aria-atomic="true">
            {#if dolap.hata}
              <div class="uyari">
                <span class="uyari-simge" aria-hidden="true">
                  <Simge ad="uyari" boyut={20} kalinlik={1.9} />
                </span>
                <span>{dolap.hata}</span>
              </div>
            {/if}
          </div>

          {#if sefOnerileri.length > 0}
            {#if !guncel}
              <div class="guncelle">
                <span>{t("Dolabın değişti.")}</span>

                <button
                  type="button"
                  class="bag"
                  disabled={!dolu || mesgul}
                  onclick={oneriIste}
                > {t("Yeniden öner")} </button>
              </div>
            {/if}

            <div class="oneri-listesi">
              {#each sefOnerileri as oneri, i}
                <article class="oneri-karti">
                  <h3 class="h3">{oneri.baslik}</h3>

                  {#if oneri.alt}
                    <p class="oneri-alt">{oneri.alt}</p>
                  {/if}

                  {@render tarifBilgisi(oneri.sure_dk, oneri.seviye)}

                  <div class="oneri-malzemeleri">
                    {#if oneri.kullanilan.length > 0}
                      <p>
                        <strong>{t("Kullanılan:")}</strong>
                        {oneri.kullanilan.map(malzemeGoster).join(", ")}
                      </p>
                    {/if}

                    {#if oneri.eksik.length > 0}
                      <p class="alinacak">
                        <strong>{t("Alınacak:")}</strong>
                        {oneri.eksik.join(", ")}
                      </p>
                    {/if}
                  </div>

                  <button
                    type="button"
                    class="dugme ikincil pisir"
                    disabled={mesgul}
                    aria-busy={dolap.bekliyor === i}
                    onclick={() => oneriyiAc(i)}
                  >
                    <span class="dugme-icerik" aria-live="polite">
                      {#if dolap.bekliyor === i}
                        {@render bekleme()} {t("Tarif hazırlanıyor…")} {:else}
                        <Simge ad="sef" boyut={21} kalinlik={1.9} />
                        {oneri.tarif_id ? t("Tarifi aç") : t("Şefle pişir")}
                      {/if}
                    </span>
                  </button>
                </article>
              {/each}
            </div>
          {/if}
        </section>
      {/if}

      {#if kayitlar.length > 0}
        <section class="bolum kayitlar" aria-labelledby="kayit-baslik">
          <h2 class="h2" id="kayit-baslik">{t("Şefin hazırladıkları")}</h2>

          <div class="kayit-listesi">
            {#each kayitlar as p (p.id)}
              <div class="kayit-satiri">
                <button
                  type="button"
                  class="kayit-ac"
                  onclick={() => git("tarif", p)}
                >
                  <span
                    class="tarif-resim kayit-resim"
                    style:--tarif={p.renk || "var(--vurgu)"}
                  >
                    <TarifGorsel tarif={p} />
                  </span>

                  <span class="tarif-metin">
                    <span class="tarif-adi uzun-ad">{p.baslik}</span>
                    {@render tarifBilgisi(p.sure_dk, p.seviye)}
                  </span>
                </button>

                <button
                  type="button"
                  class={["sil", { onay: silOnayi === p.id }]}
                  aria-label={silOnayi === p.id
                    ? t("{0} silmeyi onayla", p.baslik)
                    : t("{0} sil", p.baslik)}
                  onclick={() => tarifSil(p)}
                >
                  {#if silOnayi === p.id} {t("Sil?")} {:else}
                    <Simge ad="sil" boyut={20} kalinlik={1.8} />
                  {/if}
                </button>
              </div>
            {/each}
          </div>
        </section>
      {/if}
    </main>

    <footer class="dipnot"> {t("Öneriler yapay zekâ ile hazırlanır. Alerjenleri ve pişmeyi sen de kontrol et.")} </footer>
  </div>
</div>

<style>
  .ekran.dolap {
    box-sizing: border-box;
    padding-bottom: calc(var(--menu) + 24px);
    color: var(--murekkep);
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
  h3,
  p {
    margin: 0;
  }

  .baslik-satiri,
  .sef-baslik,
  .guncelle {
    display: flex;
    align-items: center;
  }

  .baslik-satiri {
    justify-content: space-between;
    gap: 12px;
  }

  .bosalt {
    min-width: 44px;
    min-height: 44px;
    flex: 0 0 auto;
  }

  .bosalt.onay,
  .sil.onay {
    color: var(--tehlike);
  }

  .aciklama {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .malzeme-alani {
    margin-top: 20px;
  }

  .ekleme-satiri {
    display: flex;
    box-sizing: border-box;
    min-height: 58px;
    align-items: center;
    gap: 6px;
    padding: 5px 6px 5px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
    transition: border-color var(--hizli) var(--egri);
  }

  .ekleme-satiri:focus-within {
    border-color: var(--odak);
    outline: 1px solid var(--odak);
    outline-offset: 1px;
  }

  .ekleme-satiri input {
    width: 100%;
    min-width: 0;
    min-height: 44px;
    flex: 1;
    padding: 0;
    border: 0;
    border-radius: 0;
    outline: none;
    appearance: none;
    background: var(--saydam);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 16px;
    font-weight: 500;
    text-overflow: ellipsis;
  }

  .ekleme-satiri input::placeholder {
    color: var(--ikincil);
    opacity: 1;
  }

  .ekle {
    display: grid;
    width: 44px;
    height: 44px;
    flex: 0 0 44px;
    padding: 0;
    place-items: center;
    border-radius: 50%;
    background: var(--vurgu);
    color: var(--ters);
  }

  .foto-satiri {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    margin-top: 12px;
  }

  .foto-dugme {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 16px;
    border: 1px solid var(--cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 680;
  }

  .foto-dugme:disabled {
    opacity: 0.7;
  }

  .foto-alt {
    flex: 1 1 180px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.35;
  }

  .foto-riza {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
    padding: 14px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--beyaz);
  }

  .foto-riza :global(.kutu) {
    border-top: 0;
    padding-top: 0;
  }

  .foto-not {
    margin-top: 10px;
  }

  .ipucu {
    margin: 8px 2px 0;
    color: var(--uyari);
    font-size: 14px;
    font-weight: 560;
  }

  .cipler {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
  }

  .cip {
    display: inline-flex;
    min-width: 44px;
    min-height: 44px;
    max-width: 100%;
    align-items: center;
    justify-content: center;
    padding: 0;
    border-radius: 24px;
    color: var(--murekkep);
    text-align: start;
  }

  .cip-ic {
    display: inline-flex;
    box-sizing: border-box;
    min-width: 44px;
    min-height: 37px;
    max-width: 100%;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 13px;
    border: 1px solid var(--cizgi);
    border-radius: 22px;
    background: var(--beyaz);
    font-size: 14px;
    font-weight: 590;
    line-height: 1.3;
    overflow-wrap: anywhere;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .cip-ic > span {
    min-width: 0;
  }

  .cip-ic :global(svg) {
    flex: 0 0 auto;
  }

  .cip.secili .cip-ic {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-weight: 650;
  }

  .cip:disabled {
    opacity: 0.48;
  }

  .tamamlama {
    margin-top: 9px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--cizgi);
  }

  .tamamlama-cip .cip-ic {
    padding-inline: 11px 13px;
    color: var(--vurgu-yazi);
  }

  .mevcut {
    margin-top: 19px;
  }

  .malzeme-sayisi {
    margin-bottom: 7px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 660;
  }

  .mevcut-cip .cip-ic {
    gap: 8px;
    padding-inline: 13px 10px;
    border-color: var(--vurgu-zemin);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-weight: 650;
  }

  .bos-dolap {
    display: flex;
    min-height: 112px;
    align-items: center;
    gap: 15px;
    margin-top: 16px;
    padding: 14px 15px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--keten);
  }

  .dolap-cizim {
    width: 66px;
    height: auto;
    flex: 0 0 66px;
    color: var(--vurgu-yazi);
  }

  .bos-dolap p {
    margin-top: 6px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .temel-satiri {
    display: flex;
    width: 100%;
    min-height: 74px;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-top: 18px;
    padding: 16px 0;
    border-top: 1px solid var(--cizgi);
    border-bottom: 1px solid var(--cizgi);
    color: var(--murekkep);
    text-align: start;
  }

  .temel-metin {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 4px;
    font-size: 15px;
    font-weight: 660;
    line-height: 1.35;
  }

  .temel-metin span + span {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 480;
    line-height: 1.4;
  }

  .anahtar {
    position: relative;
    display: block;
    box-sizing: border-box;
    width: 46px;
    height: 28px;
    flex: 0 0 46px;
    border-radius: 20px;
    background: var(--soluk);
    transition: background-color var(--hizli) var(--egri);
  }

  .anahtar-nokta {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--beyaz);
    transition: transform 180ms var(--egri);
  }

  .anahtar.acik {
    background: var(--vurgu);
  }

  .anahtar.acik .anahtar-nokta {
    transform: translateX(18px);
  }

  .bolum {
    margin-top: 31px;
  }

  .bolum > h2 {
    overflow-wrap: anywhere;
  }

  .grup-seridi {
    display: flex;
    overflow-x: auto;
    margin: 12px calc(0px - var(--kenar)) 0;
    padding: 3px var(--kenar);
    overscroll-behavior-inline: contain;
    scroll-padding-inline: var(--kenar);
    scrollbar-width: none;
  }

  .grup-seridi::-webkit-scrollbar {
    display: none;
  }

  .gruplar {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--cizgi);
    border-radius: 14px;
    background: var(--keten);
  }

  .grup {
    display: inline-flex;
    min-width: 44px;
    min-height: 44px;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    padding: 0 13px;
    border: 1px solid var(--saydam);
    border-radius: 11px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 620;
    line-height: 1.2;
    white-space: nowrap;
    transition:
      background-color var(--hizli) var(--egri),
      color var(--hizli) var(--egri);
  }

  .grup.secili {
    border-color: var(--cizgi);
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-weight: 720;
  }

  .hizli-cipler {
    margin-top: 11px;
  }

  .eslesme-listesi,
  .kayit-listesi {
    margin-top: 5px;
  }

  .eslesme,
  .kayit-ac {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 14px;
    padding: 15px 0;
    color: var(--murekkep);
    text-align: start;
  }

  .eslesme {
    width: 100%;
    min-height: 114px;
  }

  .eslesme + .eslesme,
  .kayit-satiri + .kayit-satiri {
    border-top: 1px solid var(--cizgi);
  }

  .tarif-resim {
    position: relative;
    display: block;
    overflow: hidden;
    width: 84px;
    height: 84px;
    flex: 0 0 84px;
    border-radius: 13px;
    background: var(--tarif);
  }

  .tarif-metin {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }

  .tarif-adi {
    font-family: var(--baslik);
    font-size: 19px;
    font-weight: 550;
    line-height: 1.18;
    letter-spacing: -0.027em;
    overflow-wrap: anywhere;
  }

  .tarif-bilgi,
  .sure {
    display: inline-flex;
    align-items: center;
  }

  .tarif-bilgi {
    flex-wrap: wrap;
    gap: 6px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 530;
    line-height: 1.3;
  }

  .sure {
    gap: 4px;
    white-space: nowrap;
  }

  .durum {
    display: inline-flex;
    box-sizing: border-box;
    max-width: 100%;
    align-items: center;
    gap: 4px;
    padding: 5px 9px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 650;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .durum.tamam {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .durum.eksik {
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .yan-eksik {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .eslesme-yok {
    margin-top: 13px;
    padding: 15px 16px;
    border-radius: 13px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .sef-davet {
    padding: 18px 16px 16px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--porselen);
  }

  .sef-baslik {
    gap: 11px;
  }

  .sef-baslik h2 {
    min-width: 0;
  }

  .sef-simge {
    display: grid;
    width: 41px;
    height: 41px;
    flex: 0 0 41px;
    place-items: center;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .sef-davet .aciklama {
    margin-top: 12px;
  }

  .tercihler {
    gap: 3px 7px;
    margin-top: 13px;
  }

  .tercihler .cip-ic {
    min-height: 36px;
    padding-inline: 12px;
  }

  .oneri-dugme {
    margin-top: 15px;
  }

  .dugme-icerik {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    line-height: 1.3;
  }

  .dugme-icerik :global(svg) {
    flex: 0 0 auto;
  }

  .oneri-dugme[aria-busy="true"],
  .pisir[aria-busy="true"] {
    opacity: 1;
  }

  .sef-ipucu {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
  }

  .bekleme {
    display: inline-flex;
    min-width: 25px;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }

  .bekleme span {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
    animation: dusunce 1.25s ease-in-out infinite;
  }

  .bekleme span:nth-child(2) {
    animation-delay: 150ms;
  }

  .bekleme span:nth-child(3) {
    animation-delay: 300ms;
  }

  @keyframes dusunce {
    0%,
    60%,
    100% {
      opacity: 0.45;
      transform: translateY(0);
    }

    30% {
      opacity: 1;
      transform: translateY(-3px);
    }
  }

  .uyari {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 14px;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .uyari-simge {
    display: grid;
    flex: 0 0 20px;
    margin-top: 1px;
    place-items: center;
  }

  .guncelle {
    justify-content: space-between;
    gap: 12px;
    margin-top: 13px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .guncelle .bag {
    min-width: 44px;
    min-height: 44px;
    flex: 0 0 auto;
  }

  .guncelle .bag:disabled {
    opacity: 0.48;
  }

  .oneri-listesi {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 13px;
    margin-top: 16px;
  }

  .guncelle + .oneri-listesi {
    margin-top: 6px;
  }

  .oneri-karti {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: stretch;
    padding: 16px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
    overflow-wrap: anywhere;
  }

  .oneri-alt {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .oneri-karti > .tarif-bilgi {
    margin-top: 11px;
  }

  .oneri-malzemeleri {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 14px;
    padding-top: 13px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .oneri-malzemeleri:empty {
    display: none;
  }

  .oneri-malzemeleri strong {
    color: var(--murekkep);
    font-weight: 660;
  }

  .oneri-malzemeleri .alinacak,
  .oneri-malzemeleri .alinacak strong {
    color: var(--uyari);
  }

  .pisir {
    min-height: 50px;
    margin-top: 17px;
    color: var(--vurgu-yazi);
    font-size: 16px;
  }

  .kayit-satiri {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .kayit-ac {
    min-height: 96px;
    flex: 1;
  }

  .kayit-resim {
    width: 66px;
    height: 66px;
    flex-basis: 66px;
    border-radius: 12px;
  }

  .sil {
    display: grid;
    min-width: 44px;
    max-width: 136px;
    min-height: 44px;
    flex: none;
    padding: 0;
    place-items: center;
    border-radius: 22px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 720;
  }

  .sil.onay {
    padding: 4px 12px;
    background: var(--vurgu-zemin);
  }

  .dipnot {
    margin-top: 30px;
    padding-top: 17px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.5;
  }

  @media (max-width: 350px) {
    .ekleme-satiri {
      padding-inline-start: 11px;
    }

    .bos-dolap {
      gap: 11px;
      padding-inline: 12px;
    }

    .dolap-cizim {
      width: 54px;
      flex-basis: 54px;
    }

    .temel-satiri {
      gap: 10px;
    }

    .eslesme,
    .kayit-ac {
      gap: 11px;
    }

    .eslesme .tarif-resim {
      width: 74px;
      height: 74px;
      flex-basis: 74px;
    }

    .sef-davet {
      padding-inline: 13px;
    }

    .sef-baslik {
      gap: 8px;
    }

    .sef-simge {
      width: 36px;
      height: 36px;
      flex-basis: 36px;
    }

    .dugme-icerik {
      gap: 7px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bekleme span {
      animation: none;
      opacity: 1;
    }

    .anahtar-nokta,
    .anahtar,
    .cip-ic,
    .grup {
      transition: none;
    }
  }
</style>
