<script lang="ts">
  // Canlı ders: kol boyu uzaktan okunur. Üstte kamera, altta beyaz yaprak: adım, hocanın notu,
  // şemada sıradaki ilmek ve üç büyük düğme. Hoca bağlanmadan önce masa kontrolü yapılır.
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SemaSerit from "../tasarim/bilesenler/SemaSerit.svelte";
  import Dalga from "../tasarim/bilesenler/Dalga.svelte";
  import { panelAc } from "../cekirdek/uygulama.svelte";
  import { saat } from "../cekirdek/yardimci";
  import { hedefSayisi, semaCikar } from "../icerik/sema";
  import type { Ders } from "../ders/motor.svelte";

  let { d }: { d: Ders } = $props();

  let video: HTMLVideoElement | undefined = $state();
  onMount(() => {
    if (video) void d.hazirla(video);
  });

  const p = $derived(d.proje);
  const n = $derived(p.adimlar.length);
  const iki = (x: number) => String(x).padStart(2, "0");
  const adim = $derived(p.adimlar[d.ilerleme.adim] ?? p.adimlar[0]);
  const sema = $derived(d.serbest || !adim ? null : semaCikar(adim, p.id));
  const hedef = $derived(hedefSayisi(adim?.hedef));
  const isikIyi = $derived(d.isik != null && d.isik >= 50);
  const kalanDk = $derived(Math.max(0, Math.floor(d.kalan / 60)));
  const durumMetni = $derived(
    d.hal === "baglaniyor"
      ? "Bağlantı tazeleniyor"
      : d.alt === "konusuyor"
        ? "Hoca konuşuyor"
        : d.alt === "bakiyor"
          ? "Hoca bakıyor"
          : d.mikrofonAcik
            ? "Hoca dinliyor"
            : "Mikrofonun kapalı",
  );
</script>

<div class="canli">
  <div class="kadraj">
    <video bind:this={video} class={{ ayna: d.ayna }} playsinline muted autoplay></video>
    {#if d.flas}<div class="flas" out:fade={{ duration: 320 }}></div>{/if}

    <div class="ust">
      <span class="plaka mono">
        <span>{#if d.serbest}SERBEST DERS{:else}ADIM <b>{iki(d.ilerleme.adim + 1)}</b>/{iki(n)}{/if}</span>
      </span>
      <span class="bosluk"></span>
      {#if d.basladi}<span class={["plaka mono", { az: d.kalan < 60 }]}>{saat(d.kalan)}</span>{/if}
      <button class="plaka ikon" onclick={() => d.kameraCevir()} aria-label="Kamerayı çevir"><Simge ad="cevir" boyut={20} /></button>
      <button class="plaka ikon" onclick={() => d.bitir(null, "kullanici")} aria-label="Dersi bitir"><Simge ad="kapat" boyut={20} /></button>
    </div>

    {#if d.uyari}
      <p class="uyari" transition:fade={{ duration: 150 }}>{d.uyari}</p>
    {/if}

    {#if d.yakinSayim}
      <div class="sayim" transition:fade={{ duration: 120 }}>
        <span class="mono">{d.yakinSayim}</span>
        <small>İşini kameraya yaklaştır</small>
      </div>
    {/if}

    {#if d.altyazi && d.hal === "canli" && !d.yakinSayim}
      <p class="altyazi" transition:fade={{ duration: 120 }}><span class="mono">HOCA</span>{d.altyazi}</p>
    {/if}
  </div>

  <section class="yaprak">
    {#if !d.basladi}
      <div class="hoca">
        <span class="etiket">Hazırlık</span>
        <span class="etiket kirp">{p.baslik}</span>
      </div>
      <h2 class="h2">Masanı hazırla</h2>
      <ul class="kontrol-listesi">
        <li class={{ tamam: isikIyi }}>
          <span class="isaret"><Simge ad={isikIyi ? "tamam" : "isik"} boyut={20} /></span>
          <span class="yazi">
            <b>{d.isik == null ? "Işığa bakılıyor" : isikIyi ? "Işık iyi" : "Biraz karanlık"}</b>
            <small>{isikIyi ? "İşin net görünüyor." : "Lambayı önden, işine doğru çevir."}</small>
          </span>
        </li>
        <li class={{ tamam: d.sesDuyuldu }}>
          <span class="isaret"><Simge ad={d.sesDuyuldu ? "tamam" : "ses"} boyut={20} /></span>
          <span class="yazi">
            <b>{d.sesDuyuldu ? "Sesin geliyor" : "Bir şey söyle"}</b>
            <small>{d.sesDuyuldu ? "Hoca seni duyacak." : "Mikrofonu deneyelim."}</small>
          </span>
          <span class="duzey" aria-hidden="true"><i style:transform="scaleX({d.sesDuzeyi})"></i></span>
        </li>
        <li>
          <span class="isaret"><Simge ad="kamera" boyut={20} /></span>
          <span class="yazi">
            <b>Ellerin görünsün</b>
            <small>Telefonu bir bardağa yasla, işini ortala.</small>
          </span>
        </li>
      </ul>
      <button class="dugme" onclick={() => d.hocayiCagir()} disabled={d.hal !== "hazirlik"}>
        {d.hal === "baglaniyor" ? "Hoca bağlanıyor…" : "Hocayı çağır"}<Simge ad="ileri" boyut={24} />
      </button>
      <p class="kucuk">Süren hoca bağlanınca işlemeye başlar. Kalan: {kalanDk} dk</p>
    {:else if d.hal === "bekliyor"}
      <div class="hoca">
        <span class="durum"><Dalga hal="bekliyor" /><span>Hoca bekliyor</span></span>
        <span class="etiket">Süre işlemiyor</span>
      </div>
      <h2 class="h2">Mola</h2>
      <p class="anlatim">Bir süredir sessizdin, hocayı beklemeye aldım. Konuşunca ya da Devam et'e dokununca geri gelir.</p>
      <div class="iki-dugme">
        <button class="dugme" onclick={() => d.devamEt()}>Devam et<Simge ad="devam" boyut={22} /></button>
        <button class="dugme ikincil orta" onclick={() => d.bitir(null, "kullanici")}>Dersi bitir</button>
      </div>
    {:else}
      <div class="hoca">
        <span class="durum"><Dalga hal={d.hal === "baglaniyor" ? "baglaniyor" : d.alt} /><span>{durumMetni}</span></span>
        {#if adim?.hedef && !d.serbest}<span class="etiket kirp">Hedef {adim.hedef}</span>{/if}
      </div>
      <h2 class="h2">{d.serbest ? "Serbest ders" : adim.baslik}</h2>
      {#if d.not}
        <div class="not" transition:fade={{ duration: 140 }}>
          <span class="etiket">Hocanın notu</span>
          <p>{d.not}</p>
        </div>
      {:else}
        <p class="anlatim kisa">
          {d.serbest ? "Ne yaptığını hocaya anlat ve işini göster; hoca bakıp yol göstersin." : adim.anlatim}
        </p>
      {/if}
      {#if sema}
        <div class="sema-yer"><SemaSerit {sema} ilmek={d.sayac.ilmek} {hedef} sira={d.sayac.sira} /></div>
      {/if}
      <div class={["kontroller", { iki: d.serbest }]}>
        {#if d.alt === "konusuyor"}
          <button class="dolu" onclick={() => d.sesiKes()}><Simge ad="dur" />Sözünü kes</button>
        {:else}
          <button class={{ dolu: d.mikrofonAcik }} aria-pressed={d.mikrofonAcik} onclick={() => d.mikrofonDegistir()}>
            <Simge ad={d.mikrofonAcik ? "mik" : "mik-kapali"} />{d.mikrofonAcik ? "Dinliyor" : "Mikrofon kapalı"}
          </button>
        {/if}
        <button onclick={() => d.yakindanBak()} disabled={d.hal !== "canli" || d.yakinSayim > 0}><Simge ad="yakin" />Yakından bak</button>
        {#if !d.serbest}
          <button onclick={() => panelAc("adimlar")}><Simge ad="liste" />Adımlar</button>
        {/if}
      </div>
    {/if}
  </section>
</div>

<style>
  .canli {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    background: var(--kamera);
  }
  .kadraj {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  video.ayna {
    transform: scaleX(-1);
  }
  .flas {
    position: absolute;
    inset: 0;
    background: var(--beyaz);
  }
  .ust {
    position: absolute;
    top: calc(var(--ust) + 8px);
    left: 16px;
    right: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .bosluk {
    flex: 1;
  }
  .plaka {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 40px;
    padding: 0 12px;
    border-radius: 10px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 13px;
  }
  .plaka b {
    color: var(--vurgu-yazi);
  }
  .plaka.az {
    color: var(--tehlike);
  }
  .plaka.ikon {
    width: 40px;
    padding: 0;
    justify-content: center;
    transition: transform var(--hizli) var(--egri);
  }
  .plaka.ikon:active {
    transform: scale(0.94);
  }
  .uyari {
    position: absolute;
    top: calc(var(--ust) + 58px);
    left: 16px;
    right: 16px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--uyari-zemin);
    color: var(--murekkep);
    font-size: 15px;
    line-height: 1.35;
  }
  .sayim {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    pointer-events: none;
  }
  .sayim .mono {
    width: 112px;
    height: 112px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--beyaz);
    font-size: 56px;
    font-weight: 600;
  }
  .sayim small {
    padding: 6px 10px;
    border-radius: 8px;
    background: var(--beyaz);
    font-size: 14px;
  }
  .altyazi {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 38px;
    padding: 11px 14px;
    border-radius: 10px;
    background: var(--altyazi);
    color: var(--beyaz);
    font-size: 16px;
    line-height: 1.38;
  }
  .altyazi .mono {
    display: block;
    margin-bottom: 4px;
    font-size: 10.5px;
    letter-spacing: 0.04em;
    color: var(--altyazi-etiket);
  }
  .yaprak {
    position: relative;
    margin-top: -24px;
    padding: 18px var(--kenar) calc(16px + var(--alt));
    border-radius: 26px 26px 0 0;
    background: var(--beyaz);
    color: var(--murekkep);
  }
  .hoca {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 20px;
    font-size: 12.5px;
    color: var(--ikincil);
  }
  .durum {
    display: flex;
    align-items: center;
    gap: 10px;
    white-space: nowrap;
  }
  .kirp {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .h2 {
    margin-top: 12px;
  }
  .anlatim {
    margin-top: 9px;
    font-size: 18.5px;
    line-height: 1.38;
  }
  .anlatim.kisa {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .not {
    margin-top: 10px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--vurgu-zemin);
  }
  .not .etiket {
    color: var(--vurgu-yazi);
  }
  .not p {
    margin-top: 3px;
    font-size: 18.5px;
    line-height: 1.36;
    white-space: pre-line;
  }
  .sema-yer {
    margin-top: 14px;
  }
  .kontroller {
    margin-top: 14px;
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
  }
  .kontroller.iki {
    grid-template-columns: 1fr 1fr;
  }
  .kontroller button {
    height: 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border-radius: 14px;
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
    font-size: 13px;
    font-weight: 560;
    transition:
      transform var(--hizli) var(--egri),
      background var(--hizli) var(--egri);
  }
  .kontroller button.dolu {
    background: var(--murekkep);
    color: var(--beyaz);
  }
  .kontroller button:active:not(:disabled) {
    transform: scale(0.97);
  }
  .kontroller button:disabled {
    opacity: 0.35;
  }
  .kontrol-listesi {
    list-style: none;
    margin: 12px 0 16px;
  }
  .kontrol-listesi li {
    display: grid;
    grid-template-columns: 32px 1fr auto;
    gap: 10px;
    align-items: center;
    padding: 10px 0;
    border-top: 1px solid var(--cizgi);
  }
  .isaret {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    box-shadow: inset 0 0 0 1.5px var(--cizgi);
    color: var(--ikincil);
  }
  .tamam .isaret {
    background: var(--murekkep);
    box-shadow: none;
    color: var(--beyaz);
  }
  .yazi b {
    display: block;
    font-size: 16px;
    font-weight: 620;
  }
  .yazi small {
    display: block;
    font-size: 13.5px;
    color: var(--ikincil);
  }
  .duzey {
    width: 54px;
    height: 6px;
    border-radius: 3px;
    background: var(--cizgi);
    overflow: hidden;
  }
  .duzey i {
    display: block;
    height: 100%;
    background: var(--vurgu);
    transform-origin: left;
    transition: transform 90ms linear;
  }
  .kucuk {
    margin-top: 9px;
    text-align: center;
    font-size: 12.5px;
    color: var(--ikincil);
  }
  .iki-dugme {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
