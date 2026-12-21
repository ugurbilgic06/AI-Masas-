### FILE: src/tasarim/temel.css
```css
:root {
  color-scheme: light;

  /* Gündüz — sıcak parşömen, ceviz mürekkebi, eskitilmiş pirinç */
  --kagit: #f6f0e5;
  --beyaz: #fffcf6;
  --murekkep: #252331;
  --ikincil: #595565;
  --cizgi: #dcd3c3;
  --sinir: #887c6c;
  --soluk: #696373;
  --keten: #ede5d8;
  --porselen: #f9f4eb;

  --vurgu: #d9b477;
  --vurgu-yazi: #735019;
  --vurgu-zemin: #f3e5cd;
  --vurgu-sinir: #906625;
  --marka: #805923;
  --ters: #211b19;
  --odak: #81520d;

  --basari: #296348;
  --basari-zemin: #e1eee4;
  --uyari: #79500c;
  --uyari-zemin: #f8ebcd;
  --tehlike: #a02e31;
  --tehlike-zemin: #f8e4df;

  --uyumlu: #365e96;
  --uyumlu-zemin: #e4ecf6;
  --gergin: #9c403b;
  --gergin-zemin: #f6e4df;
  --ates: #b84c3b;
  --toprak: #936627;
  --hava: #5277aa;
  --su: #326398;

  --perde: rgb(18 21 34 / 55%);
  --saydam: transparent;
  --pasif: #e9e2d6;
  --pasif-yazi: #625c65;
  --menu-zemin: #fffbf3;
  --anahtar-dugme: #fffdf8;
  --anahtar-acik: #876124;

  --sayfa-isik: radial-gradient(
    ellipse 110% 340px at 95% 0%,
    #efe3d0 0%,
    transparent 85%
  );
  --kart-isik: linear-gradient(
    145deg,
    #fffdf8 0%,
    #fffaf2 100%
  );
  --sicak-kart: linear-gradient(
    130deg,
    #fbf0db 0%,
    #f4e7d1 100%
  );
  --eylem-isik: linear-gradient(
    110deg,
    #e2c18c 0%,
    #d8af70 100%
  );
  --bos-isik: radial-gradient(
    ellipse 70% 65% at 50% 0%,
    #f4e5cb 0%,
    transparent 100%
  );
  --panel-isik: linear-gradient(
    180deg,
    #fffcf6 0%,
    #f8f2e8 100%
  );
  --kart-golge: 0 3px 12px rgb(65 46 22 / 5%),
    inset 0 1px 0 rgb(255 255 255 / 70%);
  --yuksek-golge: 0 8px 26px rgb(65 46 22 / 10%);
  --menu-golge: 0 -5px 20px rgb(65 46 22 / 6%);
  --dugme-golge: 0 3px 9px rgb(114 79 25 / 12%),
    inset 0 1px 0 rgb(255 255 255 / 40%);
  --alt-golge: 0 -4px 18px rgb(65 46 22 / 5%);
  --secim-golge: 0 2px 5px rgb(68 48 25 / 9%);

  /* Gökyüzü ve kamera: iki temada da karanlık, aynı renk uzayı. */
  --gok: #0b1020;
  --gok-derin: #090e1b;
  --gok-orta: #212b46;
  --gok-cizgi: #7b859e;
  --gok-yazi: #fbf4e5;
  --gok-ikincil: #cbd0e0;
  --gok-soluk: #b1b9d0;
  --gok-altin: #ebcc94;
  --gok-altin-zemin: #352f2e;
  --gok-altin-cizgi: #b3996d;
  --gok-yuzey: #232d43;
  --gok-mavi: #99bce7;
  --gok-kirmizi: #e99685;
  --ay: #f5e5bf;
  --ay-karanlik: #141b2e;
  --yildiz: #f6ebd1;
  --yildiz-tozu: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='229' height='151' viewBox='0 0 229 151'%3E%3Cg fill='%23f5e4bf'%3E%3Ccircle cx='19' cy='22' r='.8' opacity='.48'/%3E%3Ccircle cx='88' cy='12' r='.55' opacity='.31'/%3E%3Ccircle cx='172' cy='42' r='.8' opacity='.4'/%3E%3Ccircle cx='206' cy='17' r='1' opacity='.56'/%3E%3Ccircle cx='48' cy='107' r='.7' opacity='.4'/%3E%3Ccircle cx='131' cy='91' r='.55' opacity='.35'/%3E%3Ccircle cx='214' cy='130' r='.8' opacity='.5'/%3E%3Ccircle cx='106' cy='139' r='1' opacity='.35'/%3E%3Ccircle cx='17' cy='79' r='.55' opacity='.3'/%3E%3C/g%3E%3C/svg%3E");

  --gok-sahne:
    radial-gradient(ellipse 80% 70% at 50% 115%, #51415a 0%, transparent 80%),
    linear-gradient(170deg, #0c1223 0%, #1b2339 73%, #27263b 100%);
  --ay-sahne:
    var(--yildiz-tozu),
    radial-gradient(ellipse 48% 110% at 10% 0%, #3c3851 0%, transparent 95%),
    linear-gradient(135deg, #202a41 0%, #101728 100%);
  --harita-sahne:
    radial-gradient(ellipse 90% 50% at 50% 22%, #1d2842 0%, transparent 95%);
  --ses-sahne:
    radial-gradient(ellipse 70% 60% at 50% 45%, #3b3651 0%, transparent 85%),
    linear-gradient(180deg, #0b1120 0%, #192136 100%);
  --ay-hale: 0 0 24px rgb(239 210 157 / 19%);
  --gok-golge: 0 5px 18px rgb(4 9 21 / 17%),
    inset 0 1px 0 rgb(255 255 255 / 7%);
  --gok-ince: rgb(235 204 148 / 24%);
  --gok-parlak: rgb(235 204 148 / 62%);

  --kamera: #080d17;
  --kamera-plaka: #151d2d;
  --kamera-yazi: #fffaf0;
  --kamera-ikincil: #d9deec;
  --kamera-cizgi: #8590a7;
  --kamera-vurgu: #efd19a;
  --kamera-tehlike: #8d3134;
  --kamera-zaman: #ffda95;
  --kamera-kart: rgb(10 16 28 / 94%);
  --kamera-halka: rgb(238 209 154 / 78%);
  --flas: #ffffff;
  --altyazi: rgb(7 12 22 / 97%);
  --altyazi-etiket: #f3d39b;
  --altyazi-golge: 0 2px 7px rgb(0 0 0 / 18%);

  --selene: radial-gradient(
    circle at 32% 25%, #544866 0%, #2d2c46 55%, #171c2e 100%
  );
  --orion: radial-gradient(
    circle at 32% 25%, #41577a 0%, #243652 55%, #131e32 100%
  );
  --nova: radial-gradient(
    circle at 32% 25%, #654b52 0%, #3e2e40 55%, #231c30 100%
  );
  --rehber-golge: inset 0 0 0 1px rgb(239 209 154 / 58%),
    inset 0 2px 5px rgb(255 255 255 / 8%);
  --tarot-zemin:
    radial-gradient(ellipse at 50% 40%, #37364f 0%, transparent 85%),
    linear-gradient(155deg, #242e46, #131a2d);
  --tarot-golge: 0 4px 10px rgb(4 9 21 / 16%),
    inset 0 0 0 1px rgb(235 204 148 / 65%);

  --baslik: 'Fraunces Variable', Georgia, serif;
  --govde: 'Figtree Variable', -apple-system, BlinkMacSystemFont, sans-serif;
  --mono: var(--govde);

  --ust: env(safe-area-inset-top, 0px);
  --alt: env(safe-area-inset-bottom, 0px);
  --kenar: clamp(1rem, 5.13vw, 2.25rem);
  --menu: calc(max(4.625rem, 74px) + var(--alt));
  --egri: cubic-bezier(0.22, 0.72, 0.28, 1);
  --hizli: 140ms;
  --yaricap: 1.25rem;
  --kucuk-yaricap: 0.875rem;
  --okuma-genislik: 44rem;
}

:root[data-gorunum="koyu"] {
  color-scheme: dark;

  --kagit: #101421;
  --beyaz: #1a2030;
  --murekkep: #f6f0e5;
  --ikincil: #bdc2d1;
  --cizgi: #343d52;
  --sinir: #818ca4;
  --soluk: #a5aec3;
  --keten: #242c40;
  --porselen: #20283a;

  --vurgu: #e1bd80;
  --vurgu-yazi: #ebca91;
  --vurgu-zemin: #302b2b;
  --vurgu-sinir: #c3a16c;
  --marka: #e7c387;
  --ters: #211b19;
  --odak: #f5d29a;

  --basari: #99d9bb;
  --basari-zemin: #19352f;
  --uyari: #f2ca85;
  --uyari-zemin: #382d20;
  --tehlike: #ffa39a;
  --tehlike-zemin: #40282e;

  --uyumlu: #abc9f0;
  --uyumlu-zemin: #22344e;
  --gergin: #f0aa9c;
  --gergin-zemin: #3c2c35;
  --ates: #e58b75;
  --toprak: #d1ab72;
  --hava: #a9c2e9;
  --su: #78a6dd;

  --perde: rgb(3 6 15 / 68%);
  --pasif: #292f40;
  --pasif-yazi: #b2b9ca;
  --menu-zemin: #151b2a;
  --anahtar-dugme: #101421;
  --anahtar-acik: #e1bd80;

  --sayfa-isik: radial-gradient(
    ellipse 110% 340px at 95% 0%,
    #1b2134 0%,
    transparent 85%
  );
  --kart-isik: linear-gradient(
    145deg,
    #1d2435 0%,
    #191f2f 100%
  );
  --sicak-kart: linear-gradient(
    130deg,
    #342e2d 0%,
    #28262c 100%
  );
  --eylem-isik: linear-gradient(
    110deg,
    #ebcc95 0%,
    #ddb679 100%
  );
  --bos-isik: radial-gradient(
    ellipse 70% 65% at 50% 0%,
    #302d3c 0%,
    transparent 100%
  );
  --panel-isik: linear-gradient(
    180deg,
    #1a2031 0%,
    #131927 100%
  );
  --kart-golge: 0 3px 12px rgb(3 6 16 / 11%),
    inset 0 1px 0 rgb(255 255 255 / 3%);
  --yuksek-golge: 0 8px 26px rgb(3 6 16 / 25%);
  --menu-golge: 0 -5px 20px rgb(3 6 16 / 17%);
  --dugme-golge: 0 3px 10px rgb(6 9 18 / 19%),
    inset 0 1px 0 rgb(255 255 255 / 30%);
  --alt-golge: 0 -4px 18px rgb(3 6 16 / 12%);
  --secim-golge: 0 2px 5px rgb(3 6 16 / 18%);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#uygulama {
  width: 100%;
  height: 100%;
  min-height: 0;
}

html {
  background: var(--kagit);
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

body {
  margin: 0;
  overflow: hidden;
  background: var(--kagit);
  color: var(--murekkep);
  font-family: var(--govde);
  font-size: 1rem;
  font-weight: 450;
  line-height: 1.5;
  font-optical-sizing: auto;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: var(--saydam);
  -webkit-user-select: none;
  user-select: none;
  overscroll-behavior: none;
}

h1,
h2,
h3,
h4,
p,
figure,
blockquote,
ul,
ol,
dl,
dd {
  margin: 0;
}

h1,
h2,
h3,
h4,
p,
blockquote,
dd {
  overflow-wrap: anywhere;
}

ul,
ol {
  padding: 0;
  list-style: none;
}

button,
input,
select,
textarea {
  margin: 0;
  color: inherit;
  font-family: var(--govde);
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
}

input,
select,
textarea {
  min-width: 0;
  font-size: 1rem;
  -webkit-user-select: text;
  user-select: text;
}

button {
  min-width: 44px;
  min-height: 44px;
  appearance: none;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: var(--saydam);
  text-align: inherit;
  overflow-wrap: anywhere;
  cursor: pointer;
  touch-action: manipulation;
  transition:
    transform var(--hizli) var(--egri),
    opacity var(--hizli) var(--egri);
}

button:disabled {
  cursor: default;
  color: var(--pasif-yazi);
}

button:not(:disabled):active {
  transform: scale(0.982);
  opacity: 0.88;
}

a {
  color: var(--vurgu-yazi);
  text-underline-offset: 0.2em;
}

button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible,
[tabindex]:focus-visible {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

img,
video,
svg {
  display: block;
  max-width: 100%;
}

svg {
  flex-shrink: 0;
}

strong,
b {
  font-weight: 700;
}

small {
  font-size: 1rem;
}

hr {
  margin: 0;
  border: 0;
  border-top: 1px solid var(--cizgi);
}

.ekran {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding-top: var(--ust);
  background-color: var(--kagit);
  background-image: var(--sayfa-isik);
  background-repeat: no-repeat;
  color: var(--murekkep);
  overscroll-behavior-y: contain;
  scroll-padding-block: 1rem calc(1.5rem + var(--alt));
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.ekran::-webkit-scrollbar {
  display: none;
}

.ekran.sekmeli {
  padding-bottom: calc(var(--menu) + 2.25rem);
  scroll-padding-bottom: calc(var(--menu) + 1rem);
}

.icerik {
  width: 100%;
  max-width: var(--okuma-genislik);
  margin-inline: auto;
  padding-inline: var(--kenar);
}

.sekmeli .bas {
  padding-top: 1.625rem;
}

.sekmeli .bas .h1 {
  margin-top: 0.375rem;
}

.ust-cubuk {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  max-width: var(--okuma-genislik);
  min-height: 4.25rem;
  margin-inline: auto;
  padding: 0.625rem var(--kenar);
}

.ust-baslik {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 1.0625rem;
  font-weight: 680;
  letter-spacing: -0.012em;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ikon-dugme {
  display: inline-flex;
  flex: 0 0 44px;
  align-items: center;
  justify-content: center;
  width: 44px;
  min-height: 44px;
  border-radius: 50%;
  color: var(--murekkep);
}

button.ikon-dugme {
  background: var(--keten);
}

.ikon-dugme:not(:disabled):active {
  background: var(--cizgi);
}

.ikon-dugme:disabled {
  background: var(--pasif);
  color: var(--pasif-yazi);
}

.dugme {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  width: 100%;
  min-height: 3.625rem;
  padding: 0.9375rem 1.25rem;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 1.125rem;
  background: var(--eylem-isik);
  box-shadow: var(--dugme-golge);
  color: var(--ters);
  font-size: 1.0625rem;
  font-weight: 730;
  line-height: 1.3;
  letter-spacing: -0.012em;
  text-align: center;
  text-wrap: balance;
}

.dugme:not(:disabled):active {
  transform: scale(0.98) translateY(1px);
  opacity: 0.94;
}

.dugme.ikincil {
  border-color: var(--sinir);
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
}

.dugme.ince {
  width: auto;
  min-height: 44px;
  padding: 0.625rem 0.875rem;
  border-color: var(--saydam);
  border-radius: var(--kucuk-yaricap);
  background: var(--saydam);
  box-shadow: none;
  color: var(--vurgu-yazi);
  font-size: 1rem;
  font-weight: 680;
}

.dugme.orta {
  width: auto;
}

.dugme:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  box-shadow: none;
  color: var(--pasif-yazi);
}

.etiket {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 640;
  line-height: 1.35;
  letter-spacing: 0.01em;
}

.mono {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
}

.h1,
.h2,
.h3,
.bolum-baslik h2 {
  font-family: var(--baslik);
  font-optical-sizing: auto;
  text-wrap: balance;
}

.h1 {
  font-size: clamp(2.125rem, 9.3vw, 2.875rem);
  font-weight: 495;
  line-height: 1.09;
  letter-spacing: -0.042em;
}

.h2 {
  font-size: clamp(1.6875rem, 7.1vw, 2.25rem);
  font-weight: 510;
  line-height: 1.15;
  letter-spacing: -0.034em;
}

.h3 {
  font-size: 1.375rem;
  font-weight: 525;
  line-height: 1.22;
  letter-spacing: -0.022em;
}

.ust-yazi {
  color: var(--vurgu-yazi);
  font-size: 0.75rem;
  font-weight: 730;
  letter-spacing: 0.135em;
  line-height: 1.4;
  text-transform: uppercase;
}

.soluk-yazi {
  color: var(--ikincil);
}

.isaret {
  font-family: var(--govde);
  font-variant-emoji: text;
  font-weight: 400;
  line-height: 1.15;
}

.bolum {
  margin-top: 2rem;
}

.bolum-baslik {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  margin-bottom: 0.875rem;
}

.bolum-baslik h2 {
  font-size: 1.5rem;
  font-weight: 520;
  line-height: 1.2;
  letter-spacing: -0.028em;
}

.yuzey,
.grup {
  min-width: 0;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

button.yuzey:not(:disabled):active {
  border-color: var(--vurgu-sinir);
  background: var(--keten);
}

.dolgu {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.dolgu small,
.satir small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 450;
  line-height: 1.45;
}

.satir {
  display: flex;
  align-items: center;
  gap: 0.8125rem;
  width: 100%;
  min-height: 3.875rem;
  padding: 0.9375rem 0;
  border-bottom: 1px solid var(--cizgi);
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 610;
  text-align: start;
}

.satir[aria-checked="true"] {
  color: var(--vurgu-yazi);
  font-weight: 700;
}

.satir:focus-visible {
  outline-offset: -3px;
  border-radius: var(--kucuk-yaricap);
}

.satir:not(:disabled):active {
  transform: scale(0.99);
}

.alt-alan {
  flex-shrink: 0;
  width: 100%;
  padding: 0.875rem max(
    var(--kenar),
    calc((100% - var(--okuma-genislik)) / 2 + var(--kenar))
  ) calc(0.875rem + var(--alt));
  border-top: 1px solid var(--cizgi);
  background: var(--kagit);
  box-shadow: var(--alt-golge);
}

.alt-alan small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
  text-wrap: pretty;
}

.bag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-width: 44px;
  min-height: 44px;
  padding: 0.5rem 0;
  color: var(--vurgu-yazi);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.35;
  text-align: center;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.segment {
  display: inline-grid;
  flex: none;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.125rem;
  max-width: 100%;
  padding: 0.25rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.125rem;
  background: var(--keten);
}

.segment button {
  display: grid;
  place-items: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--saydam);
  border-radius: 0.875rem;
  background: var(--saydam);
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 610;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;
}

.segment button.sec {
  border-color: var(--vurgu-sinir);
  background: var(--beyaz);
  box-shadow: var(--secim-golge);
  color: var(--vurgu-yazi);
  font-weight: 730;
}

.segment button:focus-visible {
  outline-offset: -3px;
}

.anahtar {
  position: relative;
  display: block;
  flex: 0 0 52px;
  width: 52px;
  height: 44px;
  border-radius: 99px;
}

.anahtar::before {
  position: absolute;
  inset: 6px 0;
  border-radius: 99px;
  background: var(--ikincil);
  content: "";
}

.anahtar i {
  position: absolute;
  top: 10px;
  left: 4px;
  display: block;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--anahtar-dugme);
  transition: transform var(--hizli) var(--egri);
}

.anahtar.acik::before {
  background: var(--anahtar-acik);
}

.anahtar.acik i {
  transform: translateX(20px);
}

.cip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 1.875rem;
  padding: 0.375rem 0.75rem;
  border-radius: 99px;
  background: var(--keten);
  color: var(--murekkep);
  font-size: 0.875rem;
  font-weight: 630;
  line-height: 1.3;
  text-align: center;
  overflow-wrap: anywhere;
}

button.cip {
  min-width: 44px;
  min-height: 44px;
  border: 1px solid var(--sinir);
  background: var(--beyaz);
  font-size: 0.9375rem;
}

.cip.altin,
button.cip.sec {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

button.cip:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  color: var(--pasif-yazi);
}

.eglence-notu {
  max-width: 52ch;
  margin: 1.875rem auto 0;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-align: center;
  text-wrap: balance;
}

input.alan,
textarea.alan,
select.alan {
  display: block;
  width: 100%;
  min-height: 3.375rem;
  padding: 0.875rem 0.9375rem;
  border: 1px solid var(--sinir);
  border-radius: var(--kucuk-yaricap);
  background: var(--beyaz);
  color: var(--murekkep);
  font-size: 1.0625rem;
  font-weight: 450;
  line-height: 1.4;
  caret-color: var(--vurgu-yazi);
}

textarea.alan {
  resize: none;
}

input.alan::placeholder,
textarea.alan::placeholder {
  color: var(--soluk);
  opacity: 1;
}

.alan:focus {
  border-color: var(--vurgu-sinir);
}

input.alan:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  color: var(--pasif-yazi);
  -webkit-text-fill-color: var(--pasif-yazi);
}

.alan-etiket {
  display: block;
  margin: 1.25rem 0 0.5rem;
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 660;
  line-height: 1.4;
}

.alan-notu,
.kucuk-not {
  margin-top: 0.5rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.kucuk-not {
  margin-top: 0.75rem;
}

.cagri {
  display: flex;
  align-items: center;
  gap: 0.8125rem;
  width: 100%;
  margin-top: 0.75rem;
  padding: 1rem;
  color: var(--murekkep);
  text-align: start;
}

.cagri > svg:first-child {
  color: var(--vurgu-yazi);
}

.cagri > svg:last-child,
.satir > svg:last-child {
  color: var(--ikincil);
}

.cagri b {
  font-size: 1.0625rem;
  line-height: 1.35;
}

.satirlar {
  overflow: hidden;
}

.satirlar li {
  display: flex;
  align-items: flex-start;
  gap: 0.8125rem;
  padding: 1rem;
}

.satirlar li + li {
  border-top: 1px solid var(--cizgi);
}

.satirlar b {
  display: block;
  font-size: 1rem;
  font-weight: 680;
  line-height: 1.4;
}

.glif {
  display: grid;
  flex: 0 0 2.25rem;
  place-items: center;
  height: 2.25rem;
  border-radius: 50%;
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  font-size: 1.1875rem;
  line-height: 1;
}

.glif.uyumlu {
  background: var(--uyumlu-zemin);
  color: var(--uyumlu);
}

.glif.gergin {
  background: var(--gergin-zemin);
  color: var(--gergin);
}

.iskelet {
  display: grid;
  gap: 0.6875rem;
}

.iskelet i {
  height: 0.875rem;
  border-radius: 99px;
  background: var(--keten);
  animation: nabiz 1.7s ease-in-out infinite;
}

.iskelet i:nth-child(2) {
  width: 86%;
}

.iskelet i:nth-child(3) {
  width: 64%;
}

@keyframes nabiz {
  50% {
    opacity: 0.45;
  }
}

@media (min-width: 700px) {
  .sekmeli .bas {
    padding-top: 2.5rem;
  }

  .bolum {
    margin-top: 2.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }

  button:not(:disabled):active {
    transform: none !important;
  }
}
```

### FILE: src/ekranlar/Oku.svelte
```css
.bas {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.25rem 0.75rem;
}

.bas > div {
  display: contents;
}

.bas .ust-yazi {
  grid-column: 1;
  grid-row: 1;
}

.bas .h1 {
  grid-column: 1 / -1;
  grid-row: 2;
  margin-top: 0;
  font-size: clamp(2.0625rem, 8.85vw, 2.75rem);
  text-wrap: pretty;
}

.dakika {
  grid-column: 2;
  grid-row: 1;
  max-width: 12rem;
  padding-inline: 0.8125rem;
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  font-size: 0.875rem;
  font-weight: 680;
}

.gok-seridi {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 1.125rem;
  width: 100%;
  min-height: 7.5rem;
  margin-top: 1.375rem;
  overflow: hidden;
  padding: 1.125rem 1rem 1.125rem 1.25rem;
  border: 1px solid var(--gok-ince);
  border-radius: 1.5rem;
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
  text-align: start;
}

.gok-seridi::before,
.gok-seridi::after {
  position: absolute;
  z-index: -1;
  top: 50%;
  left: calc(1.25rem + 26px);
  width: 4.5rem;
  height: 4.5rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.gok-seridi::after {
  width: 6.875rem;
  height: 6.875rem;
  opacity: 0.45;
}

.gok-seridi b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.375rem;
  font-weight: 510;
  line-height: 1.2;
  letter-spacing: -0.023em;
}

.gok-seridi small {
  display: block;
  margin-top: 0.25rem;
  color: var(--gok-ikincil);
  font-size: 1rem;
}

.retrolar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.625rem;
}

.retrolar .cip {
  min-height: 1.625rem;
  padding: 0.25rem 0.5625rem;
  border: 1px solid var(--gok-ince);
  background: var(--gok-altin-zemin);
  color: var(--gok-altin);
  font-size: 0.8125rem;
  font-weight: 590;
}

.profil-cagri {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  width: 100%;
  margin-top: 0.875rem;
  padding: 1rem;
  text-align: start;
}

.profil-cagri > :global(svg:first-child) {
  color: var(--vurgu-yazi);
}

.profil-cagri b {
  font-size: 1.0625rem;
}

.servis {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  margin-bottom: 0.875rem;
  padding: 0.875rem 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-size: 1rem;
  font-weight: 560;
}

.turler {
  display: grid;
  gap: 0.75rem;
}

.tur {
  display: flex;
  align-items: center;
  gap: 0.9375rem;
  width: 100%;
  min-height: 7.5rem;
  padding: 1.0625rem 0.875rem 1.0625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.tur-simge {
  position: relative;
  display: grid;
  flex: 0 0 3.375rem;
  place-items: center;
  height: 3.875rem;
  border: 1px solid color-mix(in srgb, var(--tur-yazi) 46%, var(--tur-zemin));
  border-radius: 1.75rem 1.75rem 1rem 1rem;
  background: var(--tur-zemin);
  color: color-mix(in srgb, var(--tur-yazi) 68%, var(--murekkep));
}

.tur-simge::after {
  position: absolute;
  inset: auto 0 0.4375rem;
  width: 0.9375rem;
  height: 1px;
  margin-inline: auto;
  background: color-mix(in srgb, var(--tur-yazi) 62%, transparent);
  content: "";
}

.tur b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 520;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.tur small {
  margin-top: 0.3125rem;
  line-height: 1.4;
}

.tur .meta {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.5rem;
  color: color-mix(in srgb, var(--tur-yazi) 45%, var(--murekkep));
  font-size: 0.875rem;
  font-weight: 680;
  line-height: 1.25;
}

.tur > :global(svg:last-child),
.profil-cagri > :global(svg:last-child) {
  color: var(--ikincil);
}

.gok-seridi > :global(svg:last-child) {
  color: var(--gok-altin);
}

@media (max-width: 370px) {
  .tur {
    gap: 0.75rem;
    padding-inline: 0.75rem;
  }

  .tur-simge {
    flex-basis: 3rem;
    height: 3.5rem;
  }

  .gok-seridi {
    gap: 0.875rem;
  }
}

@media (min-width: 700px) {
  .turler {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .tur {
    height: 100%;
  }
}
```

### FILE: src/ekranlar/Bugun.svelte
```css
.ay-karti {
  position: relative;
  isolation: isolate;
  margin-top: 1.375rem;
  overflow: hidden;
  padding: 1.3125rem 1.1875rem;
  border: 1px solid var(--gok-ince);
  border-radius: 1.5rem;
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
}

.ay-ust {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.ay-ust::before {
  position: absolute;
  z-index: -1;
  top: 50%;
  left: 42px;
  width: 6.375rem;
  height: 6.375rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  box-shadow: var(--ay-hale);
  content: "";
  transform: translate(-50%, -50%);
}

.ay-ust > div {
  min-width: 0;
}

.ay-ust .ust-yazi {
  color: var(--gok-altin);
  font-size: 0.75rem;
  letter-spacing: 0.095em;
}

.ay-ust h2 {
  margin-top: 0.375rem;
  font-family: var(--baslik);
  font-size: clamp(1.375rem, 6.25vw, 1.875rem);
  font-weight: 505;
  line-height: 1.16;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.ay-ust .isaret {
  color: var(--gok-altin);
  font-size: 0.9em;
}

.ay-metin {
  margin-top: 1.125rem;
  color: var(--gok-yazi);
  font-size: 1.0625rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.ay-alt {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.875rem;
  border-top: 1px solid var(--gok-ince);
}

.ay-alt .cip {
  min-height: 1.75rem;
  padding: 0.3125rem 0.625rem;
  background: var(--gok-yuzey);
  color: var(--gok-ikincil);
  font-size: 0.875rem;
}

.ay-alt .uyari-cip {
  background: var(--gok-altin-zemin);
  color: var(--gok-altin);
}

.isaretler {
  display: grid;
  grid-template-columns: repeat(6, minmax(44px, 1fr));
  gap: 0.375rem;
  margin-bottom: 0.875rem;
}

.isaret-dugme {
  display: grid;
  place-items: center;
  min-height: 3rem;
  border: 1px solid var(--sinir);
  border-radius: 0.9375rem;
  background: var(--beyaz);
  color: var(--ikincil);
  font-size: 1.375rem;
}

.isaret-dugme.sec {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  box-shadow: var(--secim-golge);
}

.yorum {
  padding: 1.3125rem 1.1875rem;
}

.yorum .h3 {
  margin-bottom: 0.75rem;
  color: var(--vurgu-yazi);
  font-size: 1.5rem;
}

.yorum p {
  font-size: 1.0625rem;
  line-height: 1.65;
  white-space: pre-line;
  text-wrap: pretty;
}

.yorum .kucuk-not {
  font-size: 1rem;
}

.ozel {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  margin-top: 0.75rem;
  padding: 1rem;
}

.ozel b,
.ozel small {
  display: block;
  font-size: 1rem;
}

.ozel small {
  margin-top: 0.375rem;
  color: var(--ikincil);
  line-height: 1.5;
}

.ozel .tarihler {
  margin-top: 0.625rem;
  color: var(--vurgu-yazi);
  font-weight: 650;
}

.sayilar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5625rem;
}

.sayilar div {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.625rem;
  min-height: 6.25rem;
  padding: 0.9375rem 0.75rem;
}

.sayilar span {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 650;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.sayilar b {
  font-family: var(--baslik);
  font-size: 2.125rem;
  font-weight: 490;
  line-height: 1;
}

.altin-kutu {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
  color: var(--vurgu-yazi);
}

.melek {
  margin-top: 0.75rem;
  padding: 1.125rem;
}

.melek-sayi {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 2rem;
  font-weight: 490;
  line-height: 1.2;
  letter-spacing: 0.045em;
}

.melek p,
.melek small {
  display: block;
  margin-top: 0.5rem;
  font-size: 1rem;
  line-height: 1.5;
}

.melek small {
  color: var(--ikincil);
}

@media (max-width: 370px) {
  .ay-karti {
    padding-inline: 1rem;
  }

  .ay-ust {
    gap: 0.75rem;
  }
}
```

### FILE: src/ekranlar/Canli.svelte
```css
.canli {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--kamera);
  color: var(--kamera-yazi);
  --canli-kenar: clamp(0.9375rem, 5.13vw, 2rem);
}

.vizor {
  position: relative;
  isolation: isolate;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  --odak: var(--kamera-vurgu);
}

video {
  position: absolute;
  z-index: -2;
  inset: 0 auto auto 0;
  width: 100%;
  max-width: none;
  height: calc(100% + 1.75rem);
  background: var(--kamera);
  object-fit: cover;
  object-position: center;
}

video.ayna {
  transform: scaleX(-1);
}

video.gizli {
  opacity: 0;
}

.ses-sahnesi {
  position: absolute;
  z-index: -1;
  inset: 0 0 -1.75rem;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding-bottom: 10%;
  background: var(--ses-sahne);
}

.ses-sahnesi::before,
.ses-sahnesi::after {
  position: absolute;
  top: 45%;
  left: 50%;
  width: 11.75rem;
  height: 11.75rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.ses-sahnesi::after {
  width: 16.5rem;
  height: 16.5rem;
  opacity: 0.45;
}

.flas {
  position: absolute;
  z-index: -1;
  inset: 0 0 -1.75rem;
  background: var(--flas);
  pointer-events: none;
}

.kamera-ust {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: calc(var(--ust) + 0.75rem) 0.875rem 0.5rem;
}

.plakalar,
.kamera-dugmeleri {
  display: flex;
  align-items: center;
  gap: 0.4375rem;
}

.plakalar {
  flex: 1 1 auto;
  flex-wrap: wrap;
  min-width: 0;
  row-gap: 0.375rem;
}

.plaka {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 2.375rem;
  padding: 0.5rem 0.6875rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 99px;
  background: var(--kamera-plaka);
  color: var(--kamera-yazi);
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.2;
  text-wrap: balance;
}

.plaka span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.sure {
  color: var(--kamera-vurgu);
  font-size: 1rem;
  font-weight: 720;
  white-space: nowrap;
}

.sure.son {
  border-color: var(--kamera-zaman);
  background: var(--kamera-tehlike);
  color: var(--kamera-yazi);
}

.kamera-dugmeleri {
  flex: none;
}

.kamera-dugme {
  display: inline-grid;
  flex: 0 0 50px;
  place-items: center;
  width: 50px;
  height: 50px;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 50%;
  background: var(--kamera-plaka);
  color: var(--kamera-yazi);
}

.kamera-dugme:not(:disabled):active {
  background: var(--gok-yuzey);
  transform: scale(0.94);
  opacity: 1;
}

.kamera-orta {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0.25rem 0.875rem 0.875rem;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.uyari {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.625rem;
  width: fit-content;
  max-width: min(100%, 32.5rem);
  max-height: 40%;
  overflow: auto;
  padding: 0.75rem 0.9375rem;
  border: 1px solid var(--kamera-vurgu);
  border-radius: 0.9375rem;
  background: var(--kamera-plaka);
  color: var(--kamera-zaman);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.4;
}

.uyari span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.kartlar,
.altigram {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: center;
  gap: 0.75rem;
  max-width: 100%;
  max-height: 46%;
  overflow: auto;
  padding: 0.625rem 0.8125rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 1.125rem;
  background: var(--kamera-kart);
  color: var(--kamera-yazi);
  --ikincil: var(--kamera-ikincil);
  --vurgu: var(--kamera-vurgu);
  --vurgu-yazi: var(--kamera-vurgu);
  --kagit: var(--kamera-plaka);
  --cizgi: var(--kamera-cizgi);
  --sinir: var(--kamera-cizgi);
}

.kartlar > div {
  min-width: 0;
}

.altigram {
  align-items: center;
  gap: 0.875rem;
}

.altigram-ad {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
  max-width: 11rem;
  overflow-wrap: anywhere;
}

.altigram-ad .hanzi {
  color: var(--kamera-vurgu);
  font-size: 1.875rem;
  line-height: 1;
}

.altigram-ad b {
  font-size: 1rem;
  font-weight: 680;
  line-height: 1.3;
}

.semboller {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4375rem;
  max-width: min(100%, 35rem);
  max-height: 32%;
  overflow: auto;
}

.semboller li {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 2.125rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--kamera-halka);
  border-radius: 99px;
  background: var(--kamera-kart);
  color: var(--kamera-vurgu);
  font-size: 0.9375rem;
  font-weight: 640;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.yakin-sayim {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 0.8125rem;
  width: fit-content;
  max-width: min(100%, 32rem);
  margin-top: auto;
  padding: 0.625rem 1.125rem 0.625rem 0.625rem;
  border: 1px solid var(--kamera-halka);
  border-radius: 1.625rem;
  background: var(--altyazi);
  box-shadow: var(--altyazi-golge);
}

.sayim {
  display: grid;
  flex: 0 0 3.75rem;
  place-items: center;
  width: 3.75rem;
  height: 3.75rem;
  border: 2px solid var(--kamera-vurgu);
  border-radius: 50%;
  background: var(--kamera-plaka);
  color: var(--kamera-vurgu);
  font-size: 2.25rem;
  font-weight: 660;
  line-height: 1;
}

.sayim-metin {
  min-width: 0;
  color: var(--kamera-yazi);
  font-size: clamp(1.0625rem, 4.6vw, 1.375rem);
  font-weight: 650;
  line-height: 1.3;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.altyazi {
  flex: 0 1 auto;
  width: fit-content;
  max-width: min(100%, 40rem);
  min-height: 3.25rem;
  max-height: 55%;
  margin-top: auto;
  overflow-y: auto;
  padding: 0.8125rem 1rem 0.875rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 1rem;
  background: var(--altyazi);
  box-shadow: var(--altyazi-golge);
  color: var(--kamera-yazi);
  font-size: clamp(1.1875rem, 5.05vw, 1.5rem);
  font-weight: 550;
  line-height: 1.42;
  letter-spacing: -0.008em;
  text-wrap: pretty;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
  -webkit-user-select: text;
  user-select: text;
}

.altyazi-etiket {
  margin-inline-end: 0.4375rem;
  color: var(--altyazi-etiket);
  font-weight: 750;
}

.sayfa {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-height: min(52%, calc(100% - var(--ust) - 15rem));
  min-height: 0;
  overflow: hidden;
  padding-bottom: calc(0.875rem + var(--alt));
  border-top: 1px solid var(--cizgi);
  border-radius: 1.75rem 1.75rem 0 0;
  background: var(--panel-isik);
  color: var(--murekkep);
}

.sayfa.hazirlik,
.sayfa.bekliyor {
  max-height: min(59%, calc(100% - var(--ust) - 13rem));
}

.sayfa-icerik,
.alt-eylem,
.kumanda {
  width: min(100%, 43rem);
}

.sayfa-icerik {
  flex: 0 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 1.25rem var(--canli-kenar) 0.25rem;
  overscroll-behavior-y: contain;
  scroll-padding-block: 0.5rem;
  scrollbar-width: thin;
}

.alt-eylem {
  flex: 0 0 auto;
  padding: 0.875rem var(--canli-kenar) 0;
}

.ana-dugme {
  min-height: 3.875rem;
  border-radius: 1.25rem;
  font-size: 1.1875rem;
  font-weight: 730;
}

.kontroller {
  margin-top: 0.625rem;
}

.kontroller li {
  display: flex;
  align-items: center;
  gap: 0.8125rem;
  min-height: 3.5rem;
  padding: 0.5625rem 0;
}

.kontroller li + li {
  border-top: 1px solid var(--cizgi);
}

.kontrol-simge {
  display: grid;
  flex: 0 0 2.5rem;
  place-items: center;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--keten);
  color: var(--ikincil);
}

.kontrol-simge.iyi {
  background: var(--basari-zemin);
  color: var(--basari);
}

.kontrol-simge.eksik {
  background: var(--uyari-zemin);
  color: var(--uyari);
}

.kontrol-metin {
  flex: 1;
  min-width: 0;
}

.kontrol-metin strong {
  display: block;
  font-size: 1.0625rem;
  font-weight: 670;
  line-height: 1.3;
}

.kontrol-metin p {
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.45;
  text-wrap: pretty;
}

.kontroller .kadraj {
  align-items: flex-start;
  padding: 0.8125rem 0 0;
}

.kadraj .kontrol-metin {
  padding-top: 0.125rem;
}

.dogru {
  color: var(--basari);
}

.ses-cubugu {
  width: min(100%, 12rem);
  height: 0.375rem;
  overflow: hidden;
  margin-top: 0.5rem;
  border-radius: 99px;
  background: var(--cizgi);
}

.ses-cubugu span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--basari);
}

.sure-notu {
  margin-top: 0.625rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
  text-align: center;
  text-wrap: balance;
}

.sure-notu strong {
  color: var(--murekkep);
  font-weight: 680;
}

.mola {
  padding-top: 1.5rem;
  text-align: center;
}

.bekleme-baslik {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5625rem;
  color: var(--vurgu-yazi);
  font-size: 1.125rem;
  font-weight: 680;
  line-height: 1.3;
}

.bekleme-suresi {
  margin: 0.5rem 0 0.75rem;
  color: var(--murekkep);
  font-size: clamp(3.375rem, 15.2vw, 5.25rem);
  font-weight: 570;
  line-height: 1.05;
  letter-spacing: -0.045em;
  overflow-wrap: anywhere;
}

.mola p {
  max-width: 30rem;
  margin: 0.75rem auto 0;
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.mola-simge {
  display: grid;
  place-items: center;
  width: 3.625rem;
  height: 3.625rem;
  margin: 0 auto 0.875rem;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 50%;
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.mola-eylem {
  display: grid;
  gap: 0.25rem;
  padding-top: 1rem;
}

.mola-eylem .bitir {
  width: 100%;
  min-height: 3rem;
  color: var(--ikincil);
}

.durum-satir {
  display: flex;
  align-items: center;
  min-height: 2.625rem;
  padding-inline: 0.25rem;
}

.durum {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  color: var(--vurgu-yazi);
  font-size: 1.0625rem;
  font-weight: 690;
  line-height: 1.3;
}

.durum > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.sayfa:has(.dinliyor) .durum {
  color: var(--basari);
}

.durum.kapali {
  color: var(--ikincil);
}

.anlatim,
.rehber-notu p {
  font-size: clamp(1.125rem, 4.85vw, 1.375rem);
  font-weight: 480;
  line-height: 1.45;
  letter-spacing: -0.008em;
  overflow-wrap: anywhere;
  text-wrap: pretty;
}

.anlatim {
  margin-top: 0.625rem;
}

.rehber-notu {
  margin-top: 0.8125rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--cizgi);
  border-inline-start: 3px solid var(--vurgu-sinir);
  border-radius: 0.375rem 1rem 1rem 0.375rem;
  background: var(--sicak-kart);
}

.not-baslik {
  display: flex;
  align-items: center;
  gap: 0.4375rem;
  margin-bottom: 0.3125rem;
  color: var(--vurgu-yazi);
  font-size: 1rem;
  font-weight: 680;
}

.rehber-notu p {
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 480;
  white-space: pre-line;
}

.oneri {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
  margin-top: 0.9375rem;
}

.oneri button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4375rem;
  min-height: 3.625rem;
  padding: 0.625rem;
  border: 1px solid var(--sinir);
  border-radius: 1rem;
  background: var(--beyaz);
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 640;
  line-height: 1.3;
  text-align: center;
  text-wrap: balance;
}

.oneri .zaman-kur {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.kumanda {
  display: flex;
  flex: 0 0 auto;
  gap: 0.625rem;
  padding: 0.875rem var(--canli-kenar) 0;
}

.kumanda-dugme {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.4375rem;
  min-width: 44px;
  min-height: 5.125rem;
  padding: 0.75rem 0.375rem;
  border: 1px solid var(--sinir);
  border-radius: 1.25rem;
  background: var(--beyaz);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 680;
  line-height: 1.2;
  text-align: center;
  text-wrap: balance;
}

.kumanda-dugme.dinliyor {
  border-color: var(--basari);
  background: var(--basari-zemin);
  color: var(--basari);
}

.kumanda-dugme.sessiz {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.kumanda-dugme.konusuyor {
  border-color: var(--vurgu-sinir);
  background: var(--eylem-isik);
  box-shadow: var(--dugme-golge);
  color: var(--ters);
}

.oneri button:disabled,
.kumanda-dugme:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  box-shadow: none;
  color: var(--pasif-yazi);
}

@media (max-width: 370px) {
  .kamera-ust {
    gap: 0.375rem;
    padding-inline: 0.625rem;
  }

  .kamera-dugmeleri,
  .plakalar {
    gap: 0.3125rem;
  }

  .plaka {
    gap: 0.25rem;
    padding-inline: 0.5625rem;
    font-size: 0.875rem;
  }

  .sure {
    font-size: 1rem;
  }

  .kamera-dugme {
    flex-basis: 46px;
    width: 46px;
    height: 46px;
  }

  .kumanda {
    gap: 0.4375rem;
  }

  .durum {
    gap: 0.5625rem;
  }
}

@media (max-height: 720px) and (orientation: portrait) {
  .sayfa,
  .sayfa.hazirlik,
  .sayfa.bekliyor {
    max-height: min(59%, calc(100% - var(--ust) - 11.5rem));
    padding-bottom: calc(0.625rem + var(--alt));
  }

  .sayfa-icerik {
    padding-top: 0.9375rem;
  }

  .kontroller {
    margin-top: 0.375rem;
  }

  .kontroller li {
    min-height: 3.125rem;
    padding-block: 0.375rem;
  }

  .alt-eylem,
  .kumanda {
    padding-top: 0.625rem;
  }

  .kumanda-dugme {
    min-height: 4.5rem;
    padding-block: 0.5625rem;
  }

  .sure-notu {
    margin-top: 0.4375rem;
  }

  .anlatim {
    margin-top: 0.375rem;
  }

  .bekleme-suresi {
    font-size: 3.125rem;
  }
}

@media (orientation: landscape) and (max-height: 620px) {
  .canli {
    flex-direction: row;
    --canli-kenar: 1rem;
  }

  video {
    width: calc(100% + 1.5rem);
    height: 100%;
  }

  .flas,
  .ses-sahnesi {
    inset: 0 -1.5rem 0 0;
  }

  .vizor {
    padding-left: env(safe-area-inset-left, 0px);
    padding-bottom: var(--alt);
  }

  .kamera-ust {
    flex-wrap: wrap;
    padding: calc(0.4375rem + var(--ust)) 0.625rem 0.25rem;
  }

  .plakalar {
    flex: 1 1 7.5rem;
  }

  .plaka {
    min-height: 2.125rem;
    padding: 0.375rem 0.5rem;
    font-size: 0.875rem;
  }

  .kamera-dugme {
    flex-basis: 44px;
    width: 44px;
    height: 44px;
  }

  .sayfa,
  .sayfa.hazirlik,
  .sayfa.bekliyor {
    width: 48%;
    height: 100%;
    max-height: 100%;
    padding-top: var(--ust);
    padding-right: env(safe-area-inset-right, 0px);
    padding-bottom: calc(0.5625rem + var(--alt));
    border-radius: 1.5rem 0 0 1.5rem;
  }

  .sayfa-icerik {
    flex: 1 1 auto;
    padding-top: 0.9375rem;
  }

  .alt-eylem,
  .kumanda {
    padding-top: 0.5rem;
  }

  .kumanda-dugme {
    min-height: 4.25rem;
    padding-block: 0.5rem;
  }

  .ana-dugme {
    min-height: 3.25rem;
    padding-block: 0.625rem;
  }

  .bekleme-suresi {
    font-size: 3rem;
  }

  .altyazi {
    max-height: 65%;
    font-size: 1.125rem;
  }
}

@media (min-width: 700px) and (min-height: 700px) {
  .kumanda-dugme {
    min-height: 5.75rem;
  }

  .kamera-ust {
    padding-inline: 1.5rem;
  }
}

@media (max-height: 540px) and (orientation: portrait) {
  .sayfa,
  .sayfa.hazirlik,
  .sayfa.bekliyor {
    max-height: 60%;
    overflow-y: auto;
  }

  .sayfa-icerik {
    flex-shrink: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flas {
    opacity: 0.3;
  }
}
```

### FILE: src/ekranlar/Hazirlik.svelte
```css
.hazirlik {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  overflow: hidden;
}

.kaydir {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 1.875rem;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.bosluk {
  flex: 0 0 44px;
}

.giris {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  align-items: center;
  gap: 0.625rem 1rem;
  padding-top: 0.625rem;
}

.tur-simge {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4.5rem;
  border: 1px solid color-mix(in srgb, var(--tur-yazi) 48%, var(--tur-zemin));
  border-radius: 2rem 2rem 1.125rem 1.125rem;
  background: var(--tur-zemin);
  color: color-mix(in srgb, var(--tur-yazi) 62%, var(--murekkep));
}

.gelenek {
  grid-column: 1 / -1;
  color: var(--ikincil);
  font-family: var(--baslik);
  font-size: 1.0625rem;
  font-style: italic;
  font-weight: 410;
  line-height: 1.5;
  text-wrap: pretty;
}

.adimlar {
  display: grid;
  margin-top: 1.5rem;
}

.adimlar li {
  position: relative;
  display: grid;
  grid-template-columns: 2.125rem minmax(0, 1fr);
  gap: 0.9375rem;
  padding-bottom: 1.125rem;
  font-size: 1rem;
  line-height: 1.55;
}

.adimlar li:not(:last-child)::before {
  position: absolute;
  top: 2.375rem;
  bottom: 0.25rem;
  inset-inline-start: 1.0625rem;
  width: 1px;
  background: var(--cizgi);
  content: "";
}

.adimlar li:last-child {
  padding-bottom: 0;
}

.no {
  display: grid;
  place-items: center;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
  background: var(--tur-zemin);
  color: color-mix(in srgb, var(--tur-yazi) 42%, var(--murekkep));
  font-family: var(--baslik);
  font-size: 1.0625rem;
  font-weight: 560;
  line-height: 1;
}

.secim {
  display: grid;
  gap: 0.75rem;
}

.segment.genis {
  display: grid;
  width: 100%;
}

.niyet-baslik {
  display: block;
  margin-bottom: 0.75rem;
}

.oneriler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.oneriler .cip {
  text-align: start;
}

.rehber {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-top: 1.75rem;
  padding: 1rem;
}

.rehber b {
  display: block;
  margin-top: 0.125rem;
  font-family: var(--baslik);
  font-size: 1.375rem;
  font-weight: 520;
  line-height: 1.2;
}

.rehber small {
  font-size: 1rem;
}

.rehber .cip {
  flex: none;
  max-width: 40%;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.alt-alan .bag {
  margin-inline-start: 0.375rem;
}

.servis {
  max-height: 20dvh;
  overflow: auto;
  padding: 0.75rem 0.875rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-size: 1rem;
  font-weight: 580;
}

@media (max-height: 560px) {
  .hazirlik {
    overflow-y: auto;
  }

  .kaydir {
    flex-shrink: 0;
    overflow: visible;
  }
}
```

### FILE: src/ekranlar/OkumaSonu.svelte
```css
.son {
  padding-bottom: calc(2rem + var(--alt));
}

.sag {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.sag .etiket {
  text-align: end;
  overflow-wrap: anywhere;
}

.govde {
  padding-top: 0.5rem;
  padding-bottom: 0.75rem;
}

.aciklama {
  margin-top: 0.75rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

.kare {
  width: 100%;
  max-height: min(46dvh, 24rem);
  margin-top: 1.375rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.5rem;
  background: var(--kamera);
  object-fit: contain;
}

.kartlar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.altigram {
  display: flex;
  align-items: center;
  gap: 1.125rem;
  margin-top: 1.5rem;
  padding: 1.125rem;
}

.altigram div {
  display: grid;
  gap: 0.375rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.hanzi {
  color: var(--vurgu-yazi);
  font-size: 2.125rem;
  line-height: 1;
}

.altigram b {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 520;
  line-height: 1.25;
}

.altigram small {
  color: var(--ikincil);
  font-size: 1rem;
}

.ozet {
  margin-top: 1.5rem;
  padding: 1.25rem;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--sicak-kart);
  box-shadow: var(--kart-golge);
}

.ozet::before {
  display: block;
  width: 2.375rem;
  height: 2px;
  margin-bottom: 0.875rem;
  border-radius: 99px;
  background: var(--vurgu-sinir);
  content: "";
}

.ozet blockquote {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 440;
  line-height: 1.52;
  letter-spacing: -0.012em;
  white-space: pre-line;
  text-wrap: pretty;
}

.ozet figcaption {
  margin-top: 0.875rem;
  color: var(--vurgu-yazi);
  font-size: 0.9375rem;
  font-weight: 680;
}

.semboller {
  margin-top: 0.625rem;
}

.semboller li {
  display: grid;
  grid-template-columns: 1.25rem minmax(0, 1fr);
  align-items: start;
  gap: 0.75rem;
  padding: 0.875rem 0;
  color: var(--vurgu-yazi);
}

.semboller li + li {
  border-top: 1px solid var(--cizgi);
}

.semboller b {
  display: block;
  color: var(--murekkep);
  font-size: 1.0625rem;
  line-height: 1.3;
}

.semboller small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.not {
  padding: 1.125rem;
}

.not-baslik {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-bottom: 0.875rem;
  color: var(--vurgu-yazi);
}

.not-baslik b {
  color: var(--murekkep);
  font-size: 1rem;
}

.not-eylem {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.not-eylem .dugme {
  background: var(--vurgu-zemin);
}

.not-eylem .dugme:disabled {
  background: var(--pasif);
}

.eylemler {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.875rem;
}

.bildir {
  justify-self: center;
  color: var(--ikincil);
  font-size: 1rem;
}
```

### FILE: src/ekranlar/Onay.svelte
```css
.ekran {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  overflow: hidden;
}

.giris {
  padding-top: 0;
}

.akis {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.sahne {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  min-height: clamp(14.5rem, 34dvh, 25rem);
  overflow: hidden;
  padding: calc(var(--ust) + 2.5rem) var(--kenar) 3rem;
  border-radius: 0 0 2.25rem 2.25rem;
  background: var(--gok-sahne);
  color: var(--gok-yazi);
}

.sahne::before,
.sahne::after {
  position: absolute;
  z-index: -1;
  top: 50%;
  left: 50%;
  width: min(78vw, 25rem);
  aspect-ratio: 1;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.sahne::after {
  width: min(94vw, 31rem);
  opacity: 0.45;
}

.sahne-icerik {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1rem;
  text-align: center;
  --vurgu-yazi: var(--gok-altin);
}

.slogan {
  color: var(--gok-yazi);
  font-family: var(--baslik);
  font-size: clamp(1.125rem, 4.9vw, 1.5rem);
  font-style: italic;
  font-weight: 390;
  line-height: 1.4;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

.bas {
  width: 100%;
  max-width: var(--okuma-genislik);
  margin-inline: auto;
  padding: 1.75rem var(--kenar) 2rem;
}

.h1 {
  max-width: 18ch;
}

.nasil,
.maddeler {
  display: grid;
  gap: 1.375rem;
  margin-top: 1.5rem;
}

.nasil li,
.maddeler li {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  align-items: start;
  gap: 0.875rem;
}

.simge {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.nasil b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.nasil small {
  display: block;
  margin-top: 0.3125rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.adimlar {
  display: flex;
  flex: 0 0 44px;
  align-items: center;
  justify-content: flex-end;
  gap: 0.3125rem;
}

.adimlar i {
  width: 0.4375rem;
  height: 0.4375rem;
  border-radius: 99px;
  background: var(--soluk);
}

.adimlar i:last-child {
  width: 1.25rem;
  background: var(--vurgu-sinir);
}

.izin .bas {
  padding-top: 0.625rem;
}

.maddeler {
  gap: 1.125rem;
  margin-bottom: 1.625rem;
  font-size: 1rem;
  line-height: 1.52;
}

.maddeler b {
  font-weight: 710;
}

.maddeler .simge {
  background: var(--keten);
  color: var(--ikincil);
}

.riza {
  padding: 0.25rem 1rem;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.ayrac {
  height: 1px;
  margin-inline-start: 2.25rem;
  background: var(--cizgi);
}

.metin-bagi {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  padding: 0.25rem;
  font-size: inherit;
  line-height: 1.25;
  vertical-align: middle;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

@media (max-height: 580px) {
  .sahne {
    min-height: 12rem;
  }

  .alt-alan {
    max-height: 45dvh;
    overflow-y: auto;
  }
}
```

### FILE: src/ekranlar/Kurulum.svelte
```css
.ekran {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  overflow: hidden;
}

.akis {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 2rem;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.ust-cubuk .bos,
.ust-cubuk > span:first-child {
  flex: 0 0 44px;
}

.h1 {
  max-width: 17ch;
  margin-top: 0.5rem;
}

.giris-notu {
  max-width: 52ch;
  margin-top: 0.875rem;
  margin-bottom: 1.5rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.hata {
  margin-top: 0.625rem;
  color: var(--tehlike);
  font-size: 1rem;
  font-weight: 600;
}

.numeroloji {
  margin-top: 0.875rem;
  text-align: start;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.acilis {
  display: block;
  overflow-y: auto;
  padding-top: 0;
}

.sahne {
  position: relative;
  display: grid;
  place-items: center;
  min-height: clamp(17rem, 39dvh, 27rem);
  overflow: hidden;
  padding: calc(var(--ust) + 2rem) 0.875rem 2rem;
  border-radius: 0 0 2.25rem 2.25rem;
  background: var(--gok-sahne);
  color: var(--gok-yazi);
}

.sahne-icerik {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1.625rem;
  width: 100%;
  max-width: 34rem;
  --vurgu-yazi: var(--gok-altin);
}

.sahne-icerik .ust-yazi {
  text-align: center;
}

.uclu {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.375rem;
  width: 100%;
  text-align: center;
}

.uclu li {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.5rem;
  min-width: 0;
  animation: belir 600ms var(--egri) both;
}

.uclu li:nth-child(2) {
  animation-delay: 120ms;
}

.uclu li:nth-child(3) {
  animation-delay: 240ms;
}

.buyuk {
  display: grid;
  place-items: center;
  width: 4.125rem;
  height: 4.125rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 50%;
  background: var(--gok-yuzey);
  color: var(--gok-altin);
  font-size: 2.375rem;
}

.soluk {
  color: var(--gok-soluk);
}

.uclu b {
  max-width: 100%;
  font-family: var(--baslik);
  font-size: clamp(1.0625rem, 4.75vw, 1.5rem);
  font-weight: 510;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.uclu small {
  color: var(--gok-ikincil);
  font-size: 0.8125rem;
  font-weight: 670;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

@keyframes belir {
  from {
    opacity: 0;
    transform: translateY(0.625rem);
  }
}

.ozet {
  padding-top: 1.75rem;
  padding-bottom: 1.75rem;
}

.cumle {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 430;
  line-height: 1.45;
  letter-spacing: -0.015em;
  text-wrap: pretty;
}

.diger {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.diger div {
  padding: 1rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.125rem;
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.diger dt {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 640;
  line-height: 1.3;
}

.diger dd {
  margin-top: 0.4375rem;
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.acilis .alt-alan {
  position: sticky;
  bottom: 0;
}

@media (max-height: 540px) {
  .form-ekrani {
    overflow-y: auto;
  }

  .akis {
    flex-shrink: 0;
    overflow: visible;
  }

  .acilis .alt-alan {
    position: static;
  }
}
```

### FILE: src/ekranlar/Harita.svelte
```css
.dogum {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  margin-top: 0.375rem;
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 490;
  text-align: start;
}

.dogum span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin-top: 1.75rem;
  padding: 2.25rem 1.375rem;
  background: var(--bos-isik), var(--beyaz);
  text-align: center;
}

.bos :global(svg) {
  color: var(--vurgu-yazi);
}

.bos p {
  max-width: 36ch;
  color: var(--ikincil);
  line-height: 1.55;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.5rem;
}

.bolumler {
  display: grid;
  width: 100%;
  margin-top: 0.875rem;
}

.bolumler button {
  padding-inline: 0.25rem;
  font-size: 0.875rem;
}

.cark-alani {
  margin-top: 1.5rem;
}

.orta {
  text-align: center;
}

.uclu,
.kutular {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5625rem;
}

.uclu-kart,
.kutu {
  display: grid;
  align-content: start;
  gap: 0.5rem;
  min-width: 0;
  padding: 1rem 0.75rem;
  border-radius: 1.0625rem;
  overflow-wrap: anywhere;
}

.uclu-kart .ust-yazi,
.kutu .ust-yazi {
  font-size: 0.75rem;
  letter-spacing: 0.075em;
}

.uclu-kart b,
.kutu b {
  font-family: var(--baslik);
  font-size: 1.125rem;
  font-weight: 520;
  line-height: 1.25;
  letter-spacing: -0.015em;
}

.uclu-kart b .isaret,
.kutu b .isaret {
  display: block;
  margin-bottom: 0.375rem;
  color: var(--vurgu-yazi);
  font-size: 1.625rem;
}

.uclu-kart small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.4;
}

.uclu-kart .anahtar-sozler {
  padding-top: 0.625rem;
  border-top: 1px solid var(--cizgi);
  color: var(--murekkep);
}

.yer {
  color: var(--ikincil);
  font-weight: 510;
}

.cip.geri {
  min-height: 1.75rem;
  padding: 0.25rem 0.5625rem;
  background: var(--uyari-zemin);
  color: var(--uyari);
  font-size: 0.8125rem;
}

.glif.eksen {
  font-size: 0.8125rem;
  font-weight: 770;
}

.denge {
  display: grid;
  gap: 0.875rem;
  padding: 1.125rem;
}

.cubuk-satir {
  display: grid;
  grid-template-columns: minmax(4.25rem, 24%) minmax(0, 1fr) 1.75rem;
  align-items: center;
  gap: 0.75rem;
  font-size: 1rem;
  font-weight: 600;
}

.cubuk-satir span {
  overflow-wrap: anywhere;
}

.cubuk-satir b {
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.cubuk {
  height: 0.5625rem;
  overflow: hidden;
  border-radius: 99px;
  background: var(--keten);
}

.cubuk i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--vurgu-sinir);
}

.cubuk i.el-fire {
  background: var(--ates);
}

.cubuk i.el-earth {
  background: var(--toprak);
}

.cubuk i.el-air {
  background: var(--hava);
}

.cubuk i.el-water {
  background: var(--su);
}

.denge-not {
  margin-top: 0.25rem;
  padding-top: 0.875rem;
  border-top: 1px solid var(--cizgi);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

.tanitim {
  margin-top: 1.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.kutular {
  margin-top: 1rem;
}

.vurgulu,
.sutun.usta {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

.ozel-kart {
  display: grid;
  gap: 0.625rem;
  margin-top: 0.875rem;
  padding: 1.1875rem;
}

.bolum-baslik + .ozel-kart {
  margin-top: 0;
}

.ozel-kart p,
.cin-kahraman p {
  font-size: 1.0625rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.ozel-kart small,
.cin-kahraman small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.dasalar,
.ozel-kart + .satirlar {
  margin-top: 0.875rem;
}

.dasalar li.gecti {
  color: var(--ikincil);
}

.dasalar li.su {
  background: var(--vurgu-zemin);
}

.dasalar li.su .yillar {
  color: var(--vurgu-yazi);
}

.yillar {
  flex: 0 0 5.625rem;
  padding-top: 0.125rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  line-height: 1.4;
}

.cin-kahraman {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin-top: 1.375rem;
  padding: 1.25rem 1.125rem;
  background: var(--bos-isik), var(--beyaz);
}

.cin-kahraman .ust-yazi {
  grid-column: 1;
  grid-row: 1;
}

.cin-kahraman .h2 {
  grid-column: 1;
  grid-row: 2;
}

.cin-kahraman p,
.cin-kahraman small {
  grid-column: 1 / -1;
}

.cin-kahraman p {
  margin-top: 0.375rem;
}

.hanzi-buyuk {
  grid-column: 2;
  grid-row: 1 / 3;
  color: var(--vurgu-yazi);
  font-size: clamp(2.25rem, 11vw, 3.75rem);
  line-height: 1;
}

.sutunlar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.4375rem;
}

.sutun {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.375rem;
  padding: 0.875rem 0.25rem;
  border-radius: 1rem;
  text-align: center;
  overflow-wrap: anywhere;
}

.sutun-ad {
  margin-bottom: 0.25rem;
  color: var(--ikincil);
  font-size: 0.75rem;
  font-weight: 720;
  letter-spacing: 0.065em;
  text-transform: uppercase;
}

.hanzi {
  font-size: 1.875rem;
  line-height: 1.15;
}

.sutun small {
  color: var(--ikincil);
  font-size: 0.875rem;
  line-height: 1.3;
}

.ilk {
  margin-top: 1.5rem;
}

.buyuk-sayi {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 3.5rem;
  font-weight: 460;
  line-height: 1;
}

.glif.renk {
  border: 1px solid var(--sinir);
}

.glif.kucuk-yazi {
  font-size: 1rem;
  font-weight: 710;
}

.metin {
  text-align: start;
  color: var(--murekkep);
}

.vurgu-cagri {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

@media (max-width: 420px) {
  .uclu {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }

  .uclu-kart {
    grid-template-columns: minmax(5.75rem, 35%) minmax(0, 1fr);
    gap: 0.375rem 0.875rem;
    padding: 1rem;
  }

  .uclu-kart .ust-yazi {
    grid-column: 1;
    grid-row: 1;
  }

  .uclu-kart b {
    grid-column: 1;
    grid-row: 2 / 4;
  }

  .uclu-kart small {
    grid-column: 2;
  }

  .uclu-kart .anahtar-sozler {
    padding-top: 0.375rem;
  }
}

@media (max-width: 370px) {
  .kutu {
    padding-inline: 0.5rem;
  }

  .bolumler button {
    font-size: 0.8125rem;
  }

  .sutunlar {
    gap: 0.3125rem;
  }
}
```

### FILE: src/ekranlar/Gokyuzu.svelte
```css
.gece {
  background-color: var(--gok);
  background-image: var(--harita-sahne);
  color: var(--gok-yazi);
  --murekkep: var(--gok-yazi);
  --ikincil: var(--gok-ikincil);
  --cizgi: var(--gok-cizgi);
  --keten: var(--gok-yuzey);
  --odak: var(--gok-altin);
  --pasif: var(--gok-yuzey);
  --pasif-yazi: var(--gok-soluk);
}

.icerik {
  padding-bottom: calc(2rem + var(--alt));
}

.bos {
  max-width: 32ch;
  margin: 4rem auto;
  color: var(--gok-ikincil);
  font-family: var(--baslik);
  font-size: 1.375rem;
  line-height: 1.45;
  text-align: center;
}

.kisiler {
  display: flex;
  gap: 0.5rem;
  margin: 0.25rem -0.375rem 0;
  overflow-x: auto;
  padding: 0.375rem;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
}

.cip {
  flex: 0 0 auto;
  max-width: 100%;
  padding-inline: 1rem;
  border: 1px solid var(--gok-cizgi);
  background: var(--gok-yuzey);
  color: var(--gok-yazi);
  scroll-snap-align: start;
}

.cip.sec {
  border-color: var(--gok-altin-cizgi);
  background: var(--gok-altin-zemin);
  color: var(--gok-altin);
}

.harita {
  margin-top: 1rem;
}

svg,
.yukleniyor {
  display: block;
  width: 100%;
  max-width: 34rem;
  aspect-ratio: 1;
  margin-inline: auto;
}

.yukleniyor {
  display: grid;
  place-items: center;
  color: var(--gok-altin);
  animation: nabiz 1.8s ease-in-out infinite;
}

@keyframes nabiz {
  50% {
    opacity: 0.45;
  }
}

.takim {
  fill: none;
  stroke: var(--gok-altin-cizgi);
  stroke-width: 0.0038;
  opacity: 0.68;
}

.ay {
  fill: var(--ay);
}

.gezegen {
  fill: var(--gok-altin);
}

.takim-ad,
.yildiz-ad,
.gezegen-ad,
.yon {
  font-family: var(--govde);
  paint-order: stroke fill;
  stroke: var(--gok-derin);
  stroke-width: 0.005;
  stroke-linejoin: round;
}

.takim-ad {
  fill: var(--gok-soluk);
  font-size: 0.002125rem;
  font-weight: 550;
  letter-spacing: 0.055em;
}

.yildiz-ad {
  fill: var(--gok-ikincil);
  font-size: 0.00225rem;
  font-weight: 480;
}

.gezegen-ad {
  fill: var(--gok-altin);
  font-size: 0.002625rem;
  font-weight: 720;
}

.ufuk {
  fill: none;
  stroke: var(--gok-altin-cizgi);
  stroke-width: 0.006;
}

.yon {
  fill: var(--gok-altin);
  font-size: 0.00375rem;
  font-weight: 750;
}

figcaption {
  margin-top: 1.125rem;
  text-align: center;
}

figcaption .h2 {
  color: var(--gok-yazi);
}

.yer-adi {
  margin-top: 0.625rem;
  color: var(--gok-altin);
  font-size: 1.0625rem;
  font-weight: 630;
}

.ince {
  margin-top: 0.3125rem;
  color: var(--gok-ikincil);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.not {
  max-width: 44ch;
  margin: 1rem auto 0;
  color: var(--gok-ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-align: center;
  text-wrap: pretty;
}

.denetim {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1.375rem;
}

.paylas {
  margin-top: 1.125rem;
}

.kaynak {
  margin-top: 1rem;
  color: var(--gok-soluk);
  font-size: 1rem;
  line-height: 1.5;
  text-align: center;
  text-wrap: pretty;
}
```

### FILE: src/ekranlar/Defter.svelte
```css
.bas {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.875rem;
}

.bas > div {
  min-width: 0;
}

.bas .dugme {
  flex: none;
  gap: 0.375rem;
  border-color: var(--vurgu-sinir);
  border-radius: 99px;
  background: var(--vurgu-zemin);
}

.yazi {
  margin-top: 1.25rem;
  padding: 0.25rem 1rem 0.875rem;
}

.yazi-alt {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 0.75rem;
}

.yazi-alt .dugme:not(:disabled) {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
}

.suzgec {
  display: grid;
  width: 100%;
  margin-top: 1.375rem;
}

.ay-grubu {
  margin-top: 1.875rem;
}

.ay-adi {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-bottom: 0.875rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 710;
  letter-spacing: 0.105em;
  line-height: 1.4;
  text-transform: uppercase;
}

.ay-adi::after {
  flex: 1;
  height: 1px;
  background: var(--cizgi);
  content: "";
}

.kayitlar {
  display: grid;
  gap: 0.75rem;
}

.kayit {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  width: 100%;
  padding: 1.0625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.kucuk-foto,
.glif.buyuk {
  flex: 0 0 3.125rem;
  width: 3.125rem;
  height: 3.5rem;
  border-radius: 1.625rem 1.625rem 0.875rem 0.875rem;
}

.kucuk-foto {
  border: 1px solid var(--cizgi);
  object-fit: cover;
}

.ust {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.625rem;
}

.ust b {
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 530;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.ust .zaman {
  margin: 0;
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 490;
  font-variant-numeric: tabular-nums;
}

.niyet,
.ozet,
.ek {
  display: -webkit-box;
  margin-top: 0.4375rem;
  overflow: hidden;
  -webkit-box-orient: vertical;
  font-size: 1rem;
  line-height: 1.45;
}

.niyet {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-style: italic;
  font-weight: 430;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.ozet {
  color: var(--murekkep);
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.ek {
  color: var(--ikincil);
  font-size: 0.9375rem;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin-top: 2rem;
  padding: 2.625rem 1.25rem 1.375rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.625rem;
  background: var(--bos-isik), var(--beyaz);
  box-shadow: var(--kart-golge);
  text-align: center;
}

.bos :global(svg) {
  margin-bottom: 0.375rem;
  color: var(--vurgu-yazi);
}

.bos p {
  max-width: 34ch;
  color: var(--ikincil);
  line-height: 1.55;
  text-wrap: pretty;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.625rem;
}
```

### FILE: src/ekranlar/Kayit.svelte
```css
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.zaman {
  margin-top: 0.75rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  letter-spacing: 0.075em;
}

.foto {
  width: 100%;
  max-height: 55dvh;
  margin-top: 1rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.375rem;
  background: var(--kamera);
  object-fit: contain;
}

.kucuk-bolum {
  margin-top: 1.75rem;
}

.etiket-baslik {
  display: block;
  margin-bottom: 0.75rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 720;
  letter-spacing: 0.105em;
  text-transform: uppercase;
}

.niyet {
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-size: 1.4375rem;
  font-style: italic;
  font-weight: 430;
  line-height: 1.4;
  letter-spacing: -0.015em;
  text-wrap: pretty;
}

.kartlar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.625rem;
  margin-top: 1.5rem;
}

.altigram {
  display: flex;
  align-items: center;
  gap: 1.125rem;
  margin-top: 1.5rem;
  padding: 1.125rem;
}

.altigram div {
  display: grid;
  gap: 0.375rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.hanzi {
  color: var(--vurgu-yazi);
  font-size: 2rem;
  line-height: 1;
}

.altigram small {
  color: var(--ikincil);
  font-size: 1rem;
}

.ozet {
  padding-inline-start: 1rem;
  border-inline-start: 2px solid var(--vurgu-sinir);
  font-family: var(--baslik);
  font-size: 1.25rem;
  font-weight: 430;
  line-height: 1.58;
  letter-spacing: -0.01em;
  white-space: pre-line;
  text-wrap: pretty;
  -webkit-user-select: text;
  user-select: text;
}

.eylemler {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin-top: 2rem;
}

.sil {
  color: var(--ikincil);
}

.sil.onay {
  padding-inline: 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}
```

### FILE: src/ekranlar/Uyum.svelte
```css
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.bos {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin-top: 2rem;
  padding: 2.625rem 1.25rem 1.75rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.625rem;
  background: var(--bos-isik), var(--beyaz);
  box-shadow: var(--kart-golge);
  text-align: center;
}

.bos :global(svg) {
  margin-bottom: 0.375rem;
  color: var(--vurgu-yazi);
}

.bos p,
.tanitim {
  max-width: 44ch;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.bos .dugme {
  max-width: 22rem;
  margin-top: 0.625rem;
}

.baslik {
  margin-top: 0.875rem;
}

.tanitim {
  margin-top: 0.75rem;
}

.cift {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  padding: 1.625rem 0.75rem;
  border: 1px solid var(--gok-ince);
  border-radius: 1.5rem;
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
  text-align: center;
}

.cift > :global(svg) {
  color: var(--gok-altin);
}

.kisi-sutun {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.kisi-sutun .ust-yazi {
  max-width: 100%;
  color: var(--gok-altin);
  overflow-wrap: anywhere;
}

.isaret.buyuk {
  display: grid;
  place-items: center;
  width: 4.375rem;
  height: 4.375rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 50%;
  background: var(--gok-yuzey);
  color: var(--gok-altin);
  font-size: 2.5rem;
  line-height: 1;
}

.kisi-sutun small {
  color: var(--gok-ikincil);
  font-size: 0.9375rem;
  line-height: 1.4;
  text-wrap: balance;
}

.iliski {
  margin-top: 0.875rem;
  text-align: center;
}

.ton {
  margin-top: 1.25rem;
  padding: 1.1875rem;
}

.ton p {
  margin-top: 0.625rem;
  color: var(--ikincil);
  font-size: 1.0625rem;
  line-height: 1.55;
}

.glif.kucuk-yazi {
  flex-basis: 2.75rem;
  border-radius: 0.875rem;
  font-size: 0.875rem;
  font-weight: 710;
}

.derin {
  display: grid;
  justify-items: start;
  gap: 0.875rem;
  padding: 1.25rem;
}

.derin p {
  font-size: 1.0625rem;
  line-height: 1.65;
  white-space: pre-line;
  text-wrap: pretty;
}

.kisiler {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.kisi {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  width: 100%;
  padding: 1.0625rem 1rem;
  color: var(--murekkep);
  text-align: start;
}

.kisi b {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 520;
  letter-spacing: -0.015em;
}

.buyuk-glif {
  flex-basis: 3rem;
  height: 3rem;
  font-size: 1.5rem;
}

.ekle {
  margin-top: 1.25rem;
}

.orta {
  text-align: center;
}
```

### FILE: src/ekranlar/Kisi.svelte
```css
.icerik {
  padding-bottom: calc(2.25rem + var(--alt));
}

.iliskiler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.cip {
  padding-inline: 0.9375rem;
}

.cip.sec {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
  box-shadow: var(--secim-golge);
  color: var(--vurgu-yazi);
  font-weight: 710;
}

.hata {
  margin-top: 0.625rem;
  color: var(--tehlike);
  font-size: 1rem;
  font-weight: 600;
}

.gizlilik {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  margin-top: 1.375rem;
  padding: 0.875rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--keten);
}

.eylemler {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.orta {
  margin-top: 0;
  text-align: center;
}

.sil {
  color: var(--ikincil);
}

.sil.onay {
  padding-inline: 1rem;
  border-radius: var(--kucuk-yaricap);
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}
```

### FILE: src/ekranlar/Abonelik.svelte
```css
.sahne {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 2.125rem 0 2.25rem;
  background: var(--gok-sahne);
  color: var(--gok-yazi);
}

.sahne::after {
  position: absolute;
  z-index: -1;
  inset-block-start: 30%;
  inset-inline-end: -4rem;
  width: 13rem;
  height: 13rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
}

.sahne-icerik {
  position: relative;
}

.sahne .ust-yazi {
  color: var(--gok-altin);
}

.sahne .h1 {
  max-width: 17ch;
  margin-top: 0.625rem;
  color: var(--gok-yazi);
}

.govde {
  padding-bottom: calc(2.5rem + var(--alt));
}

.faydalar {
  display: grid;
  gap: 1.25rem;
  margin-top: 1.625rem;
}

.faydalar li {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
}

.faydalar b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.plan {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  margin-top: 1.5rem;
  padding: 1.25rem;
}

.kalan {
  font-family: var(--baslik);
  font-size: 3.25rem;
  font-weight: 460;
  line-height: 1.05;
  letter-spacing: -0.035em;
}

.kalan span {
  color: var(--ikincil);
  font-family: var(--govde);
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: 0;
}

.plan small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.plan-eylem {
  display: grid;
  gap: 0.75rem;
  width: 100%;
  margin-top: 0.875rem;
}

.karsilastir {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.karsilastir th,
.karsilastir td {
  padding: 0.875rem 0.3125rem;
  border-bottom: 1px solid var(--cizgi);
  line-height: 1.4;
  text-align: center;
  vertical-align: middle;
  overflow-wrap: anywhere;
  hyphens: auto;
}

.karsilastir thead th {
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 750;
  letter-spacing: 0.065em;
  text-transform: uppercase;
}

.karsilastir thead th:first-child {
  width: 34%;
}

.karsilastir tbody th {
  padding-inline-start: 0;
  font-weight: 640;
  text-align: start;
}

.karsilastir td:nth-child(3),
.karsilastir thead th:nth-child(3) {
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  font-weight: 680;
}

.karsilastir thead th:nth-child(3) {
  border-radius: 0.875rem 0.875rem 0 0;
}

.gizli {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.teklif-yer {
  margin-top: 2rem;
  padding-top: 1.625rem;
  border-top: 1px solid var(--cizgi);
}

.bilgi {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-top: 1.625rem;
  padding: 1rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

.bilgi :global(svg) {
  color: var(--vurgu-yazi);
}

@media (max-width: 370px) {
  .karsilastir th,
  .karsilastir td {
    padding-inline: 0.1875rem;
  }

  .karsilastir thead th:first-child {
    width: 32%;
  }
}
```

### FILE: src/ekranlar/Sen.svelte
```css
.profil {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
  margin-top: 1.375rem;
  padding: 1.25rem 1rem;
  text-align: start;
}

.profil:has(.uclu) {
  border-color: var(--gok-ince);
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
}

.profil:has(.uclu):not(:disabled):active {
  background: var(--ay-sahne);
}

.uclu {
  display: grid;
  flex: 1 1 13rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.uclu > span {
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  min-width: 0;
  text-align: center;
}

.uclu .isaret {
  display: grid;
  place-items: center;
  width: 2.875rem;
  height: 2.875rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  color: var(--gok-altin);
  font-size: 1.75rem;
}

.uclu small {
  max-width: 100%;
  color: var(--gok-ikincil);
  font-size: 0.875rem;
  font-weight: 590;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.duzenle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding-top: 0.875rem;
  border-top: 1px solid var(--gok-ince);
  color: var(--gok-altin);
  font-size: 1rem;
  font-weight: 650;
}

.grup-baslik {
  margin-bottom: 0.75rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 710;
  letter-spacing: 0.105em;
  line-height: 1.35;
  text-transform: uppercase;
}

.satir.ic {
  padding-inline: 1rem;
}

.grup > .satir.ic:last-child {
  border-bottom: 0;
}

.rehber-yuz {
  display: grid;
  flex: 0 0 2.25rem;
  place-items: center;
}

.vurgu .dolgu {
  color: var(--vurgu-yazi);
  font-weight: 690;
}

.saat {
  min-width: 0;
  max-width: 50%;
  min-height: 44px;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--sinir);
  border-radius: 0.75rem;
  background: var(--kagit);
  color: var(--murekkep);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.secimli {
  flex-wrap: wrap;
  row-gap: 0.875rem;
}

.secimli .dolgu {
  flex: 1 1 9.5rem;
}

.secimli .segment {
  display: grid;
  width: 100%;
  margin-inline-start: auto;
}

.segment button {
  padding-inline: 0.5rem;
}

.sil .dolgu {
  color: var(--tehlike);
}

.sil .glif {
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}

.sil.onay {
  border-radius: var(--yaricap);
  background: var(--tehlike-zemin);
}

@media (min-width: 600px) {
  .uclu {
    max-width: 24rem;
  }

  .duzenle {
    width: auto;
    padding-top: 0;
    border-top: 0;
  }

  .secimli .segment {
    width: auto;
    min-width: 14rem;
  }
}
```

### FILE: src/paneller/BildirPaneli.svelte
```css
.aciklama {
  margin-bottom: 0.875rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.yuv {
  display: grid;
  flex: 0 0 1.375rem;
  place-items: center;
  width: 1.375rem;
  height: 1.375rem;
  border: 2px solid var(--sinir);
  border-radius: 50%;
  background: var(--beyaz);
}

.yuv::after {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  background: var(--vurgu-sinir);
  content: "";
  transform: scale(0);
  transition: transform var(--hizli) var(--egri);
}

.yuv.sec {
  border-color: var(--vurgu-sinir);
}

.yuv.sec::after {
  transform: scale(1);
}

textarea {
  margin: 1.125rem 0;
}

.dugme.orta {
  width: 100%;
}

.kriz {
  margin-top: 1.375rem;
  padding-top: 1.125rem;
  border-top: 1px solid var(--cizgi);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}
```

### FILE: src/paneller/DilPaneli.svelte
```css
.liste {
  overflow: hidden;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--beyaz);
}

.satir {
  padding-inline: 1rem;
}

.liste li:last-child .satir {
  border-bottom: 0;
}

.satir[aria-checked="true"] {
  background: var(--vurgu-zemin);
}

.not {
  margin-top: 1rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}
```

### FILE: src/paneller/RehberSecPaneli.svelte
```css
.liste {
  display: grid;
  gap: 0.875rem;
}

.rehber {
  display: flex;
  align-items: flex-start;
  gap: 0.9375rem;
  width: 100%;
  padding: 1.125rem 1rem;
  border: 1px solid var(--sinir);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  text-align: start;
}

.rehber.sec {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
  outline: 1px solid var(--vurgu-sinir);
  outline-offset: -2px;
}

.rehber.sec:focus-visible {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

.rehber > :global(svg:last-child) {
  color: var(--vurgu-yazi);
}

b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.4375rem;
  font-weight: 520;
  line-height: 1.2;
  letter-spacing: -0.023em;
}

.unvan {
  display: block;
  margin-top: 0.25rem;
  color: var(--vurgu-yazi);
  font-size: 0.9375rem;
  font-weight: 680;
  line-height: 1.35;
}

.rehber small {
  margin-top: 0.5rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.45;
}

.not {
  margin-top: 1.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}
```

### FILE: src/tasarim/bilesenler/AltMenu.svelte
```css
.alt-menu {
  position: fixed;
  z-index: 40;
  inset: auto 0 0;
  height: var(--menu);
  padding: 0 0 var(--alt);
  border-top: 1px solid var(--cizgi);
  background: var(--menu-zemin);
  box-shadow: var(--menu-golge);
}

.menu-icerik {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  width: 100%;
  max-width: 37.5rem;
  height: 100%;
  margin-inline: auto;
  padding-inline: max(0.25rem, env(safe-area-inset-left, 0px))
    max(0.25rem, env(safe-area-inset-right, 0px));
}

.sekme {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-width: 44px;
  min-height: 44px;
  padding: 0.375rem 0.125rem;
  border-radius: 1rem;
  color: var(--ikincil);
}

.sekme:focus-visible {
  outline-offset: -4px;
}

.sekme.etkin {
  color: var(--vurgu-yazi);
}

.simge-yeri {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 3.125rem;
  max-width: 100%;
  height: 2.125rem;
}

.simge-yeri::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 1.25rem;
  background: var(--vurgu-zemin);
  content: "";
  opacity: 0;
  transform: scale(0.78);
  transition:
    opacity 180ms var(--egri),
    transform 180ms var(--egri);
}

.etkin .simge-yeri::before {
  opacity: 1;
  transform: scale(1);
}

.sekme-adi {
  max-width: 100%;
  overflow: hidden;
  font-size: 0.8125rem;
  font-weight: 580;
  line-height: 1.125rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.etkin .sekme-adi {
  font-weight: 730;
}

.sekme:not(:disabled):active {
  transform: scale(0.95);
  opacity: 1;
}
```

### FILE: src/tasarim/bilesenler/AltigramCizimi.svelte
```css
.bos {
  fill: none;
  stroke: var(--sinir);
  stroke-width: 1.4;
  stroke-dasharray: 3 3;
}

.cizgi {
  fill: var(--vurgu-yazi);
}

.degisen {
  fill: var(--kagit);
  stroke: var(--vurgu-yazi);
  stroke-width: 2;
}

.degisen-x {
  fill: none;
  stroke: var(--vurgu-yazi);
  stroke-width: 2.6;
  stroke-linecap: round;
}
```

### FILE: src/tasarim/bilesenler/AyEvresi.svelte
```css
svg {
  flex: none;
  overflow: visible;
}

.karanlik {
  fill: var(--ay-karanlik);
}

.aydinlik {
  fill: var(--ay);
}

.kenar {
  fill: none;
  stroke: var(--gok-altin-cizgi);
  stroke-width: 0.46;
}
```

### FILE: src/tasarim/bilesenler/Dalga.svelte
```css
svg {
  flex: 0 1 3.625rem;
  min-width: 2rem;
  overflow: hidden;
  color: inherit;
}

.akan {
  animation: ak 1.15s linear infinite;
}

.nokta {
  animation: ak 1.5s linear infinite;
}

@keyframes ak {
  to {
    transform: translateX(-14px);
  }
}
```

### FILE: src/tasarim/bilesenler/DogumFormu.svelte
```css
.saat-satiri {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.625rem;
}

.saat-satiri .alan {
  flex: 1 1 9rem;
  min-width: 0;
}

.saat-satiri .cip {
  flex: 0 1 auto;
  min-height: 3.375rem;
  padding-inline: 0.875rem;
  border-radius: var(--kucuk-yaricap);
  font-size: 1rem;
  line-height: 1.25;
}

.saat-satiri .cip.altin {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu-zemin);
}

.secili {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 3.875rem;
  padding: 0.75rem 0.9375rem;
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 630;
}

.secili :global(svg) {
  color: var(--vurgu-yazi);
}

.secili .bag {
  flex: 0 1 auto;
  max-width: 35%;
}

.sonuclar {
  margin-top: 0.625rem;
  overflow: hidden;
  box-shadow: var(--yuksek-golge);
}

.sonuclar li + li {
  border-top: 1px solid var(--cizgi);
}

.sonuclar button {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
  min-height: 3.625rem;
  padding: 0.875rem 1rem;
  text-align: start;
}

.sonuclar button:focus-visible {
  outline-offset: -3px;
}

.sonuclar button:not(:disabled):active {
  background: var(--keten);
}

.sonuclar b {
  font-size: 1rem;
  font-weight: 680;
}

.sonuclar small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.35;
}
```

### FILE: src/tasarim/bilesenler/HaritaCarki.svelte
```css
.cark {
  display: block;
  width: 100%;
  max-width: 31rem;
  height: auto;
  margin-inline: auto;
  overflow: visible;
}

.zemin {
  fill: var(--beyaz);
}

.burc.cift {
  fill: var(--keten);
}

.burc.tek {
  fill: var(--beyaz);
}

.burc {
  stroke: var(--sinir);
  stroke-width: 0.45;
}

.burc-isaret {
  fill: var(--vurgu-yazi);
  font-size: 0.625rem;
}

.halka {
  fill: none;
  stroke: var(--sinir);
  stroke-width: 0.6;
}

.halka.ic {
  fill: var(--kagit);
  stroke: var(--cizgi);
}

.cizgi {
  stroke: var(--soluk);
  stroke-width: 0.48;
}

.ev {
  stroke: var(--sinir);
  stroke-width: 0.48;
}

.ev.eksen {
  stroke: var(--ikincil);
  stroke-width: 0.95;
}

.ev-no {
  fill: var(--ikincil);
  font-family: var(--govde);
  font-size: 0.34375rem;
  font-weight: 680;
}

.eksen-yazi {
  fill: var(--vurgu-yazi);
  font-family: var(--govde);
  font-size: 0.40625rem;
  font-weight: 760;
  letter-spacing: 0.04em;
}

.uyumlu {
  stroke: var(--uyumlu);
  stroke-width: 0.8;
}

.gergin {
  stroke: var(--gergin);
  stroke-width: 0.8;
  stroke-dasharray: 2.5 1.2;
}

.gezegen-cizgi {
  stroke: var(--murekkep);
  stroke-width: 0.95;
}

.bag-cizgi {
  stroke: var(--soluk);
  stroke-width: 0.4;
}

.gezegen {
  fill: var(--murekkep);
  font-size: 0.65625rem;
  paint-order: stroke fill;
  stroke: var(--beyaz);
  stroke-width: 1.35;
  stroke-linejoin: round;
}

.gezegen.isik {
  fill: var(--vurgu-yazi);
}
```

### FILE: src/tasarim/bilesenler/Marka.svelte
```css
.marka {
  display: inline-block;
  color: var(--vurgu-yazi);
  font-family: var(--baslik);
  font-weight: 460;
  font-optical-sizing: auto;
  line-height: 1.05;
  letter-spacing: 0.022em;
  white-space: nowrap;
}

.i {
  position: relative;
}

.i svg {
  position: absolute;
  top: -0.045em;
  left: 50%;
  width: 0.31em;
  height: 0.31em;
  fill: var(--vurgu-yazi);
  transform: translateX(-50%) rotate(-22deg);
}
```

### FILE: src/tasarim/bilesenler/OnayKutusu.svelte
```css
.kutu {
  position: relative;
  display: grid;
  grid-template-columns: 1.5rem minmax(0, 1fr);
  align-items: start;
  gap: 0.8125rem;
  min-height: 44px;
  padding: 1rem 0;
  color: var(--murekkep);
  font-family: var(--govde);
  font-size: 1rem;
  font-weight: 480;
  line-height: 1.5;
  cursor: pointer;
  touch-action: manipulation;
}

input {
  position: absolute;
  top: 1rem;
  inset-inline-start: 0;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.kare {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 2px solid var(--sinir);
  border-radius: 0.4375rem;
  background: var(--beyaz);
  color: var(--ters);
}

.kare :global(svg) {
  opacity: 0;
  transform: scale(0.72);
  transition:
    opacity var(--hizli) var(--egri),
    transform var(--hizli) var(--egri);
}

input:checked + .kare {
  border-color: var(--vurgu-sinir);
  background: var(--vurgu);
}

input:checked + .kare :global(svg) {
  opacity: 1;
  transform: scale(1);
}

input:focus-visible + .kare {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

.kutu:active .kare {
  border-color: var(--vurgu-sinir);
}

.metin {
  min-width: 0;
  overflow-wrap: anywhere;
}
```

### FILE: src/tasarim/bilesenler/RehberYuzu.svelte
```css
.yuz {
  position: relative;
  display: inline-grid;
  flex: 0 0 var(--boyut);
  place-items: center;
  width: var(--boyut);
  height: var(--boyut);
  border-radius: 50%;
  background: var(--selene);
  box-shadow: var(--rehber-golge);
  color: var(--gok-altin);
}

.orion {
  background: var(--orion);
}

.nova {
  background: var(--nova);
}

.yuz::before,
.yuz::after {
  position: absolute;
  border-radius: 50%;
  content: "";
  pointer-events: none;
}

.yuz::before {
  inset: 9%;
  border: 1px solid var(--gok-ince);
}

.yuz::after {
  inset: -5px;
  border: 2px solid var(--kamera-vurgu);
  opacity: 0;
  transform: scale(0.94);
  transition:
    opacity 200ms var(--egri),
    transform 200ms var(--egri);
}

.konusuyor::after {
  opacity: 1;
  transform: scale(1);
  animation: nefes 2s ease-in-out infinite;
}

@keyframes nefes {
  0%,
  100% {
    transform: scale(0.98);
    opacity: 0.58;
  }

  50% {
    transform: scale(1.07);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .konusuyor::after {
    opacity: 1;
    transform: none;
  }
}
```

### FILE: src/tasarim/bilesenler/TarotKarti.svelte
```css
.kart {
  display: flex;
  flex: 0 1 6.5rem;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  width: min(6.5rem, calc((100% - 1.5rem) / 3));
  min-width: 0;
  text-align: center;
}

.kart.kucuk {
  flex-basis: auto;
  width: clamp(3.5rem, 17vw, 4.625rem);
  gap: 0.375rem;
}

.yuz {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 0.61;
  overflow: hidden;
  border-radius: 0.75rem;
  background: var(--tarot-zemin);
  box-shadow: var(--tarot-golge);
  color: var(--gok-altin);
}

.yuz::before {
  position: absolute;
  z-index: -1;
  width: 74%;
  aspect-ratio: 1;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
}

.cerceve {
  position: absolute;
  inset: 0.375rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 0.4375rem;
}

.cerceve::before,
.cerceve::after {
  position: absolute;
  left: 50%;
  width: 0.375rem;
  height: 0.375rem;
  border: 1px solid var(--gok-altin-cizgi);
  background: var(--gok-yuzey);
  content: "";
  transform: translateX(-50%) rotate(45deg);
}

.cerceve::before {
  top: 0.5rem;
}

.cerceve::after {
  bottom: 0.5rem;
}

.no {
  font-family: var(--baslik);
  font-size: clamp(1.125rem, 6vw, 1.625rem);
  font-weight: 530;
  line-height: 1;
  letter-spacing: -0.015em;
}

.kucuk .no {
  font-size: 1.125rem;
}

.kucuk .cerceve {
  inset: 0.25rem;
}

.kucuk .cerceve::before,
.kucuk .cerceve::after {
  width: 0.25rem;
  height: 0.25rem;
}

.ters .yuz {
  transform: rotate(180deg);
}

figcaption {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-width: 100%;
  font-size: 0.875rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

figcaption b {
  font-size: 1rem;
  font-weight: 660;
  text-wrap: balance;
}

.kucuk figcaption b {
  font-size: 0.875rem;
}

.konum,
.ters-yazi {
  color: var(--ikincil);
  font-size: 0.75rem;
  font-weight: 670;
  letter-spacing: 0.055em;
  text-transform: uppercase;
}

@media (max-height: 720px) {
  .kart.kucuk {
    width: 3.25rem;
  }
}
```

### FILE: src/tasarim/bilesenler/Teklif.svelte
```css
.teklif {
  width: 100%;
  min-width: 0;
  container-type: inline-size;
  overflow-wrap: anywhere;
}

.teklif h3 {
  margin: 0;
  line-height: 1.15;
}

.aciklama {
  margin-top: 0.75rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.planlar {
  display: grid;
  gap: 0.875rem;
  margin: 1.375rem 0;
}

.plan {
  position: relative;
  display: grid;
  grid-template-columns: 1.375rem minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.875rem;
  min-height: 5.75rem;
  padding: 1.125rem 1rem;
  border: 2px solid var(--sinir);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  cursor: pointer;
  touch-action: manipulation;
  transition: transform var(--hizli) var(--egri);
}

.plan.sec {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
}

.plan:active {
  transform: scale(0.988);
}

.plan input {
  position: absolute;
  top: 50%;
  inset-inline-start: 1rem;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
}

.yuv {
  display: grid;
  place-items: center;
  width: 1.375rem;
  height: 1.375rem;
  border: 2px solid var(--sinir);
  border-radius: 50%;
  background: var(--beyaz);
}

.yuv::after {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  background: var(--vurgu-sinir);
  content: "";
  transform: scale(0);
  transition: transform var(--hizli) var(--egri);
}

.sec .yuv {
  border-color: var(--vurgu-sinir);
}

.sec .yuv::after {
  transform: scale(1);
}

input:focus-visible + .yuv {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

.ad {
  display: grid;
  gap: 0.375rem;
  min-width: 0;
}

.ad b {
  font-family: var(--baslik);
  font-size: 1.375rem;
  font-weight: 530;
  line-height: 1.2;
  letter-spacing: -0.022em;
}

.ad small {
  color: var(--ikincil);
  font-size: 1rem;
  font-weight: 470;
  line-height: 1.45;
}

.ad .aylik {
  color: var(--ikincil);
  font-weight: 560;
  font-variant-numeric: tabular-nums;
}

.fiyat {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: flex-end;
  gap: 0.1875rem;
  min-width: 0;
  max-width: 10rem;
  color: var(--murekkep);
  font-family: var(--mono);
  font-size: 1.4375rem;
  font-weight: 720;
  line-height: 1.25;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.fiyat span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.fiyat small {
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0;
}

.satin-al,
.tekrar {
  width: 100%;
  min-height: 3.75rem;
  height: auto;
  padding: 1rem;
  line-height: 1.35;
  white-space: normal;
}

.satin-al:disabled {
  border-color: var(--cizgi);
  background: var(--pasif);
  box-shadow: none;
  color: var(--pasif-yazi);
}

.iptal {
  margin: 0.875rem auto 0;
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 570;
  line-height: 1.5;
  text-align: center;
  text-wrap: balance;
}

.durum {
  margin: 1.125rem 0;
  padding: 1rem;
  border: 1px solid var(--cizgi);
  border-radius: var(--kucuk-yaricap);
  background: var(--beyaz);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.ince-satir,
.baglar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem 0.75rem;
  color: var(--ikincil);
}

.ince-satir {
  margin-top: 0.625rem;
}

.bag {
  padding: 0.625rem 0.125rem;
  font-size: 1rem;
  line-height: 1.4;
  white-space: normal;
}

.bag:disabled {
  color: var(--pasif-yazi);
}

.yasal {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

p.yasal {
  margin-top: 0.875rem;
  padding-top: 1.125rem;
  border-top: 1px solid var(--cizgi);
}

.baglar {
  margin-top: 0.5rem;
}

@container (max-width: 26rem) {
  .plan {
    grid-template-columns: 1.375rem minmax(0, 1fr);
    gap: 0.625rem 0.8125rem;
    padding: 1rem;
  }

  .yuv {
    align-self: start;
    margin-top: 0.125rem;
  }

  .fiyat {
    grid-column: 2;
    justify-content: flex-start;
    max-width: none;
    text-align: start;
  }

  .ince-satir {
    column-gap: 0.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .plan:active {
    transform: none;
  }
}
```

### FILE: src/tasarim/bilesenler/Yaprak.svelte
```css
dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  background: var(--saydam);
  color: var(--murekkep);
  overscroll-behavior: contain;
}

dialog[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: end;
  justify-items: center;
}

dialog::backdrop {
  background: var(--saydam);
}

.perde {
  position: absolute;
  inset: 0;
  background: var(--perde);
  touch-action: none;
}

.yaprak {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 36rem);
  min-width: 0;
  max-height: min(90dvh, calc(100dvh - var(--ust) - 0.75rem));
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--cizgi);
  border-bottom: 0;
  border-radius: 1.875rem 1.875rem 0 0;
  background: var(--kagit);
  box-shadow: var(--yuksek-golge);
}

header {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.5rem var(--kenar) 0.9375rem;
  border-bottom: 1px solid var(--cizgi);
  background: var(--kagit);
}

.tutacak {
  position: absolute;
  top: 0.625rem;
  left: 50%;
  width: 2.375rem;
  height: 0.25rem;
  border-radius: 99px;
  background: var(--soluk);
  transform: translateX(-50%);
}

h2 {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ikon-dugme {
  flex: none;
  background: var(--keten);
  color: var(--murekkep);
}

.govde {
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 1.25rem var(--kenar) calc(1.625rem + var(--alt));
  overscroll-behavior: contain;
  scroll-padding-block: 1rem calc(1.625rem + var(--alt));
  overflow-wrap: anywhere;
}

@media (min-width: 700px) and (min-height: 650px) {
  dialog[open] {
    align-items: center;
  }

  .yaprak {
    max-height: 85dvh;
    border-bottom: 1px solid var(--cizgi);
    border-radius: 1.875rem;
  }
}
```

### FILE: src/tasarim/bilesenler/Yildizlar.svelte
```css
.gok {
  position: absolute;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  opacity: 0.72;
  pointer-events: none;
}

circle {
  fill: var(--yildiz);
}

.parla {
  animation: parla 6.5s ease-in-out infinite;
}

@keyframes parla {
  0%,
  100% {
    opacity: 0.32;
  }

  50% {
    opacity: 0.85;
  }
}
```

### FILE: src/tasarim/bilesenler/Zamanlayicilar.svelte
```css
.zamanlayicilar {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5625rem;
  width: 100%;
  overflow-x: auto;
  padding: 0.375rem 0.875rem 0.5rem;
  scroll-snap-type: x proximity;
  scroll-padding-inline: 0.875rem;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  --odak: var(--kamera-vurgu);
}

.zamanlayicilar::-webkit-scrollbar {
  display: none;
}

.zaman {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  min-height: 3rem;
  max-width: min(100%, 21rem);
  padding: 0.625rem 0.875rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 1rem;
  background: var(--kamera-plaka);
  color: var(--kamera-yazi);
  line-height: 1.25;
  scroll-snap-align: start;
}

.zaman-etiket {
  min-width: 0;
  max-width: 10rem;
  overflow: hidden;
  font-size: 1rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zaman-sure {
  flex-shrink: 0;
  padding-inline-start: 0.6875rem;
  border-inline-start: 1px solid var(--kamera-cizgi);
  color: var(--kamera-vurgu);
  font-size: 1.25rem;
  font-weight: 680;
  line-height: 1.1;
  letter-spacing: -0.018em;
}

.zaman.son {
  border-color: var(--kamera-zaman);
}

.son .zaman-sure {
  color: var(--kamera-zaman);
}

.zaman.onay {
  border-color: var(--kamera-vurgu);
  background: var(--kamera-tehlike);
  color: var(--kamera-yazi);
}

.onay .zaman-etiket {
  font-weight: 720;
}

.onay .zaman-sure {
  border-color: var(--kamera-vurgu);
  color: var(--kamera-yazi);
}

@media (max-width: 370px) {
  .zamanlayicilar {
    padding-inline: 0.625rem;
  }

  .zaman {
    gap: 0.5rem;
    padding-inline: 0.75rem;
  }

  .zaman-etiket {
    max-width: 8rem;
  }
}
```

### FILE: src/App.svelte
```css
.kok {
  height: 100%;
  min-height: 0;
}

.kapali {
  display: grid;
  place-items: center;
  padding-bottom: var(--alt);
  text-align: center;
}

.kapali .icerik {
  display: grid;
  justify-items: center;
  gap: 1.375rem;
  max-width: 29rem;
  padding-block: 2rem;
}

.kapali p {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.bildirim {
  position: fixed;
  z-index: 60;
  right: var(--kenar);
  bottom: calc(1.5rem + var(--alt));
  left: var(--kenar);
  width: fit-content;
  max-width: min(32rem, calc(100% - 2 * var(--kenar)));
  margin-inline: auto;
  padding: 0.9375rem 1.125rem;
  border: 1px solid var(--sinir);
  border-radius: 1rem;
  background: var(--murekkep);
  box-shadow: var(--yuksek-golge);
  color: var(--kagit);
  font-size: 1rem;
  font-weight: 590;
  line-height: 1.4;
  text-align: center;
  text-wrap: balance;
  pointer-events: none;
}

.bildirim.menulu {
  bottom: calc(var(--menu) + 0.875rem);
}
```

### FILE: web/simge.svg
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="ink" cx="40%" cy="24%" r="90%">
      <stop offset="0" stop-color="#29334B"/>
      <stop offset="0.56" stop-color="#161E31"/>
      <stop offset="1" stop-color="#0D1322"/>
    </radialGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="0.28" y2="1">
      <stop offset="0" stop-color="#F8E7C4"/>
      <stop offset="0.5" stop-color="#EFD19A"/>
      <stop offset="1" stop-color="#D7AF70"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#ink)"/>
  <g transform="scale(2)" fill="url(#brass)">
    <rect x="242" y="94" width="28" height="42" rx="14"/>
    <rect x="242" y="94" width="28" height="42" rx="14"
      transform="rotate(-52 256 224)"/>
    <rect x="242" y="94" width="28" height="42" rx="14"
      transform="rotate(52 256 224)"/>
    <circle cx="256" cy="224" r="63"/>
    <path d="M102 224
      H167
      C167 273.154 206.846 313 256 313
      C305.154 313 345 273.154 345 224
      H410
      C400 298 339 352 256 352
      C173 352 112 298 102 224Z"/>
    <path d="M211 376
      H301
      C308 376 312 378 317 383
      L329 395
      Q333 399 330 403
      Q328 406 322 406
      H190
      Q184 406 182 403
      Q179 399 183 395
      L195 383
      C200 378 204 376 211 376Z"/>
  </g>
</svg>
```

### FILE: web/simge-isaret.svg
```svg
<svg xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 512 512" fill="currentColor">
  <rect x="242" y="94" width="28" height="42" rx="14"/>
  <rect x="242" y="94" width="28" height="42" rx="14"
    transform="rotate(-52 256 224)"/>
  <rect x="242" y="94" width="28" height="42" rx="14"
    transform="rotate(52 256 224)"/>
  <circle cx="256" cy="224" r="63"/>
  <path d="M102 224
    H167
    C167 273.154 206.846 313 256 313
    C305.154 313 345 273.154 345 224
    H410
    C400 298 339 352 256 352
    C173 352 112 298 102 224Z"/>
  <path d="M211 376
    H301
    C308 376 312 378 317 383
    L329 395
    Q333 399 330 403
    Q328 406 322 406
    H190
    Q184 406 182 403
    Q179 399 183 395
    L195 383
    C200 378 204 376 211 376Z"/>
</svg>
```

### NOTES

**The candlelit observatory.** Midnight blue replaces the purple-black base. Warm ivory, aged brass and restrained dusk violet give the interface depth without competing with the reading. Day uses the same hierarchy on parchment.

The mark is a shallow Greek-inspired vessel holding a rising light. Its geometry echoes the lunar dials, guide portraits and arched reading icons.

Live readings reserve the central camera image for the object being read. The countdown moves towards the lower edge, subtitles sit on near-opaque ink, and speaking and listening have distinct brass and sage treatments. Subscription prices, billing periods and renewal terms remain prominent.

TUR_RENK kahve=#C88D62 cay=#89A979 tarot=#A18BC5 iching=#D1AC70 harita=#7799CA

The CSS is designed against the supplied markup and screenshots. I have not run the Svelte build, device previews or automated contrast checks. Script-generated colors and SVG presentation attributes remain outside the CSS changes.