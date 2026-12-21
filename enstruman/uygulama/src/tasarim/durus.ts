// Duruş ve tutuş resimleri: derslerin "Hazırlık" adımlarında nasıl oturulacağını, çalgının nereye konacağını ve ellerin
// nasıl duracağını gösterir. Vuruş rehberiyle aynı dildedir: beyaz eller, sağ kol mavi, sol kol pembe, 360×232.
// Oturuşlar ve teller karşıdan, eller çalanın gözünden ya da en iyi göründükleri yandan çizilir. Resimde yazı yoktur;
// el adlarını ve parmak numaralarını DurusResmi.svelte yazar (solakta resim aynalanır, yazılar düz kalır).

const INK = "#102E28";
const EL = "#FFFFFF";
const SAG = "#9CE6FF";
const SOL = "#FFAFD4";
const LIMON = "#BEF544";
const TURUNCU = "#FFB345";
const MERCAN = "#FF987F";
const SARI = "#FFDA57";
const KREM = "#FFF4DA";
const AHSAP = "#FFE1A3";
const PANTOLON = "#4E7A6E";
const YOL = "#2F7D32";

/** Sağ elini kullanana göre resmin köşesindeki el adları. */
export type ElKosesi = "sag" | "sol" | null;
export type Rozet = { x: number; y: number; yazi: string };
export type Durus = {
  svg: string;
  /** Sol ve sağ üst köşede yazan el (resmin kendi yönünde; aynalanınca yer ve ad birlikte değişir). */
  solKose: ElKosesi;
  sagKose: ElKosesi;
  /** Parmak numarası gibi düz kalması gereken kısa yazılar. */
  rozetler?: Rozet[];
  /** Sapın yanındaki perde numaraları. */
  sayilar?: Rozet[];
  /** Solakta da aynı kalır (piyano, keman). */
  aynasiz?: boolean;
};

// ---------- çizim yardımcıları ----------

const yol = (d: string, renk: string, k: number, ek = "") =>
  `<path d="${d}" fill="none" stroke="${renk}" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round"${ek}/>`;
/** Çevresi çizgili kalın çizgi: kol, bacak, parmak. */
const uzuv = (d: string, k: number, renk: string, c = 2.4) => yol(d, INK, k + 2 * c) + yol(d, renk, k);
/** Aralarında çizgi kalmadan birleşen parçalar (avuç ile bilek gibi). */
const birlesik = (l: [d: string, k: number][], renk: string, c = 2.4) => (c ? l.map(([d, k]) => yol(d, INK, k + 2 * c)).join("") : "") + l.map(([d, k]) => yol(d, renk, k)).join("");
const sekil = (d: string, renk: string, k = 2.4) => `<path d="${d}" fill="${renk}" stroke="${INK}" stroke-width="${k}" stroke-linejoin="round" stroke-linecap="round"/>`;
const daire = (x: number, y: number, r: number, renk: string, k = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${renk}"${k ? ` stroke="${INK}" stroke-width="${k}"` : ""}/>`;
const kutu = (x: number, y: number, w: number, h: number, r: number, renk: string, k = 2.4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${renk}"${k ? ` stroke="${INK}" stroke-width="${k}"` : ""}/>`;
const grup = (tr: string, ic: string) => `<g transform="${tr}">${ic}</g>`;
/** Doğru çizgiyi ya da yönü gösteren yeşil kesik çizgi ve ok ucu. */
const kesik = (d: string) => yol(d, YOL, 2.8, ` stroke-dasharray=".1 6.5"`);
const ok = (x: number, y: number, aci: number) => grup(`translate(${x} ${y}) rotate(${aci})`, yol("M-8 -6.5L0 0L-8 6.5", YOL, 3.4));
/** Bakılacak yer. */
const isik = (x: number, y: number, rx: number, ry = rx, aci = 0) => `<ellipse class="isik" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${aci} ${x} ${y})" fill="${LIMON}"/>`;

// ---------- çalgılar (kuyruk 0'da, sap +x yönünde) ----------

const teller = (x0: number, x1: number, ys: number[], k = 0.9) => ys.map((y) => `<path d="M${x0} ${y}H${x1}" stroke="#FFF9E7" stroke-width="${k}"/>`).join("");
const perde = (xs: number[], h: number, k = 1.1) => `<path d="${xs.map((x) => `M${x} ${-h}V${h}`).join("")}" stroke="${INK}" stroke-width="${k}"/>`;

const gitar = (govde = TURUNCU) =>
  sekil("M72 -4.6H136V4.6H72Z", AHSAP) +
  perde([84, 90, 96.5, 103.5, 111, 119, 127.5], 4.2) +
  sekil("M0 0C0 -24 11 -31 28 -31 41 -31 45 -21 54 -21 63 -21 66 -25 73 -22 80 -18 81 -9 81 0 81 9 80 18 73 22 66 25 63 21 54 21 45 21 41 31 28 31 11 31 0 24 0 0Z", govde) +
  daire(56, 0, 10.5, KREM, 2.2) +
  daire(56, 0, 7, INK, 0) +
  yol("M24 -10V10", INK, 5) +
  sekil("M136 -5.5 160 -8V8L136 5.5Z", MERCAN) +
  yol("M143 -8v-4m7 3v-4m7 3v-4M143 8v4m7-3v4m7-3v4", INK, 2.2) +
  teller(24, 138, [-2.4, 0, 2.4]) +
  yol("M9 13q3 10 13 12", "#FFF9E7", 3.2);

const bas = () =>
  sekil("M66 -4.4H176V4.4H66Z", SARI) +
  perde([92, 100, 108.5, 117.5, 127, 137, 147.5, 158.5], 4) +
  sekil("M2 2C0 -20 10 -30 27 -28 41 -26 47 -20 57 -23 68 -27 80 -37 92 -31 99 -26 90 -18 81 -15 76 -13 73 -9 73 -4V5C75 11 81 13 85 18 88 25 78 30 68 25 59 20 50 20 41 25 27 32 5 29 2 2Z", MERCAN) +
  sekil("M52 -20C60 -17 66 -12 68 -7V6C62 14 50 15 40 13 45 5 47 -10 52 -20Z", KREM, 1.8) +
  kutu(46, -9, 6.5, 18, 2, INK, 0) +
  yol("M18 -8V8", INK, 5) +
  daire(28, 17, 2.6, INK, 0) +
  daire(37, 19, 2.6, INK, 0) +
  sekil("M176 -4.6 183 -9.5 206 -12Q212 -4 204 0L184 5.5 176 4.6Z", MERCAN) +
  yol("M186 -10.5v-4m6.5 3.4v-4m6.5 3.4v-4m6 3.4v-4", INK, 2.4) +
  teller(18, 178, [-2.6, -0.9, 0.9, 2.6], 0.8);

const saz = () =>
  sekil("M70 -3.4H186V3.4H70Z", SARI) +
  perde([92, 97, 103, 109, 116, 123, 131, 139, 148, 158, 168], 3) +
  sekil("M0 0C0 -19 13 -28 31 -27 52 -25 62 -9 84 -4V4C62 9 52 25 31 27 13 28 0 19 0 0Z", TURUNCU) +
  `<path d="M7 0C7 -14 17 -21 31 -20.500 47 -19 57 -7 74 -2V2C57 7 47 19 31 20.500 17 21 7 14 7 0Z" fill="${AHSAP}"/>` +
  yol("M22 -8V8", INK, 4) +
  sekil("M186 -4H206Q210 0 206 4H186Z", MERCAN) +
  yol("M190 -4v-6m6.500 6v-6m6.500 6v-6M193 4v6m6.500 -6v6", INK, 2.4) +
  teller(22, 188, [-1.8, 0, 1.8], 0.8);

const kemanCiz = () =>
  sekil("M3 0C3 -20 14 -27 28 -26 38 -25 40 -15 47 -14.500 54 -15 55 -23 66 -22 78 -21 86 -12 86 0 86 12 78 21 66 22 55 23 54 15 47 14.500 40 15 38 25 28 26 14 27 3 20 3 0Z", MERCAN) +
  yol("M41 -9q6 -3 12 1M41 9q6 3 12 -1", INK, 2) +
  sekil("M2 -3.500 30 -6V6L2 3.500Z", INK, 1) +
  sekil("M60 -3.600 128 -3V3L60 3.600Z", INK, 1.6) +
  yol("M47 -7.500V7.500", KREM, 3.2) +
  sekil("M126 -3.400H142Q152 -8 154 0 152 8 144 3.400H126Z", MERCAN) +
  yol("M131 -4v-6m7 6v-6M134.500 4v6m7 -6v6", INK, 2.4) +
  teller(30, 128, [-2.1, -0.7, 0.7, 2.1], 0.7);

// ---------- insan (karşıdan) ----------

type Sac = "kisa" | "topuz" | "kivircik" | "uzun";
const SAC: Record<Sac, string> = {
  kisa: sekil("M-23 -1C-28 -33 28 -33 23 -1 17 -7 13 -13 8 -14 0 -9 -14 -10 -23 -1Z", INK, 1.4),
  topuz: daire(0, -29, 9, INK, 0) + sekil("M-23 0C-27 -32 27 -32 23 0 20 -10 12 -15 0 -15 -12 -15 -20 -10 -23 0Z", INK, 1.4),
  kivircik: [[-20, -8, 9], [-15, -19, 10], [-3, -25, 11], [10, -22, 10], [19, -13, 9], [22, -2, 7], [-23, 3, 6]].map(([x, y, r]) => daire(x, y, r, INK, 0)).join("") + sekil("M-21 -4Q-12 -16 0 -15 14 -15 21 -4L18 -18H-16Z", INK, 1),
  uzun: sekil("M-22 -4C-24 -32 24 -32 22 -4 18 -12 10 -15 2 -14 -6 -12 -16 -11 -22 -4Z", INK, 1.4),
};
const SAC_ARKA: Partial<Record<Sac, string>> = { uzun: sekil("M-25 -6C-28 -34 28 -34 25 -6L29 30Q15 36 0 34 -15 36 -29 30Z", INK, 1.4) };

/** Baş: gözler ve gülümseme bakılan yana kayar. */
const basCiz = (x: number, y: number, sac: Sac, { egim = 0, bak = 0 } = {}) =>
  grup(
    `translate(${x} ${y}) rotate(${egim})`,
    daire(0, 0, 22, EL) + SAC[sac] + daire(-7 + bak, 3, 2.1, INK, 0) + daire(8 + bak, 3, 2.1, INK, 0) + yol(`M${-4 + bak} 10.500q4.500 4 9 0`, INK, 2),
  );

const govdeCiz = (x: number, alt = 172) =>
  sekil(`M${x - 8} 66h16v16q-8 6-16 0Z`, EL) + sekil(`M${x - 29} 87Q${x} 74 ${x + 29} 87Q${x + 35} 91 ${x + 33} 110L${x + 29} ${alt}H${x - 29}L${x - 33} 110Q${x - 35} 91 ${x - 29} 87Z`, LIMON);

/** Tabure, bacaklar, gövde ve baş; kollar çalgının önünde ya da arkasında ayrıca çizilir. */
const oturan = (x: number, sac: Sac, bas_ = {}) => {
  const bacak = (s: number) => uzuv(`M${x + s * 17} 168L${x + s * 41} 176L${x + s * 42} 214`, 24, PANTOLON) + sekil(`M${x + s * 42 - 15} 228q0-14 15-14t15 14Z`, INK, 2);
  return (
    (SAC_ARKA[sac] ? grup(`translate(${x} 46)`, SAC_ARKA[sac]!) : "") +
    yol(`M${x - 34} 186l-5 34M${x + 34} 186l5 34`, INK, 4) +
    kutu(x - 48, 172, 96, 15, 7, MERCAN) +
    bacak(-1) +
    bacak(1) +
    govdeCiz(x) +
    basCiz(x, 46, sac, bas_)
  );
};

/** Sapın altından önüne kıvrılan dört parmak (sapın kendi ekseninde, x = elin yeri). */
const sapParmaklari = (x: number, h: number, k = 4.6, a = 6.4) => [1.5, 0.5, -0.5, -1.5].map((i) => uzuv(`M${x + i * a} ${h + 6}V${-h + 2.5}`, k, EL, 1.8)).join("");

/** Çalgıyı ve sol eli aynı eksende koyar: önce sol kol, sonra çalgı, önkol, parmaklar. */
const sahne = (o: { cal: string; x: number; y: number; aci: number; olcek: number; el: number; h: number; omuz: [number, number]; dirsek: [number, number] }) => {
  const a = (o.aci * Math.PI) / 180;
  const n = (px: number, py: number): [number, number] => [+(o.x + o.olcek * (px * Math.cos(a) - py * Math.sin(a))).toFixed(1), +(o.y + o.olcek * (px * Math.sin(a) + py * Math.cos(a))).toFixed(1)];
  const tr = `translate(${o.x} ${o.y}) rotate(${o.aci}) scale(${o.olcek})`;
  const [bx, by] = n(o.el, o.h + 9);
  const [ax, ay] = [+(bx + (o.dirsek[0] - bx) * 0.32).toFixed(1), +(by + (o.dirsek[1] - by) * 0.32).toFixed(1)];
  return {
    n,
    svg:
      uzuv(`M${o.omuz[0]} ${o.omuz[1]}L${o.dirsek[0]} ${o.dirsek[1]}`, 18, SOL) +
      grup(tr, o.cal) +
      uzuv(`M${o.dirsek[0]} ${o.dirsek[1]}L${ax} ${ay}`, 16, SOL) +
      uzuv(`M${ax} ${ay}L${bx} ${by}`, 12.500, EL) +
      grup(tr, sapParmaklari(o.el, o.h)),
  };
};

/** Gövdenin üstünden sarkan sağ kol ve gevşek el. */
const sagKol = (omuz: string, dirsek: string, bilek: string, el: string, parmak: string[]) =>
  uzuv(`M${omuz}L${dirsek}`, 18, SAG) + uzuv(`M${dirsek}L${bilek}`, 16, SAG) + parmak.map((p) => uzuv(`M${el}L${p}`, 5, EL, 1.8)).join("") + uzuv(`M${bilek}L${el}`, 12.500, EL);

/** Dik oturuş: başın yanında yukarı ok. */
const DIK = kesik("M114 78V30") + ok(114, 22, -90);

const gitarTutus = () => {
  const s = sahne({ cal: gitar(), x: 82, y: 160, aci: -14, olcek: 1.14, el: 125, h: 5, omuz: [186, 99], dirsek: [212, 153] });
  return oturan(154, "kisa", { bak: 3, egim: 4 }) + s.svg + sagKol("122 99", "90 128", "124 142", "139 148", ["150 158", "153 152", "154 146"]) + DIK + kesik("M284 128A60 60 0 0 0 276 98") + ok(274, 93, -112);
};

const basTutus = () => {
  const s = sahne({ cal: bas(), x: 72, y: 166, aci: -15, olcek: 1, el: 158, h: 5, omuz: [186, 99], dirsek: [212, 152] });
  return oturan(154, "topuz", { bak: 3, egim: 4 }) + s.svg + sagKol("122 99", "88 126", "110 141", "121 149", ["124 160", "129 158", "133 151"]) + DIK + kesik("M304 124A60 60 0 0 0 296 94") + ok(294, 89, -112);
};

const baglamaTutus = () => {
  const s = sahne({ cal: saz(), x: 80, y: 172, aci: -27, olcek: 1, el: 150, h: 4, omuz: [186, 99], dirsek: [218, 148] });
  return oturan(154, "kivircik", { bak: 3, egim: 4 }) + s.svg + sagKol("122 99", "88 130", "114 148", "127 151", ["137 158", "140 152", "139 146"]) + DIK + kesik("M286 104A70 70 0 0 0 268 70") + ok(264, 66, -130);
};

/** Yarım boy (ukulele, keman): gövde aşağıda resmin dışına taşar. */
const yarim = (x: number, sac: Sac, bas_ = {}) => (SAC_ARKA[sac] ? grup(`translate(${x} 46)`, SAC_ARKA[sac]!) : "") + govdeCiz(x, 200) + basCiz(x, 46, sac, bas_);

const ukuleleTutus = () => {
  // Resim büyütülür: çalgı küçük, eller görünsün.
  const s = sahne({ cal: gitar(SARI), x: 104, y: 141, aci: -14, olcek: 0.84, el: 124, h: 5, omuz: [186, 99], dirsek: [214, 146] });
  return (
    grup("translate(-40 2) scale(1.32)", yarim(154, "uzun", { bak: 3, egim: 4 }) + s.svg + sagKol("122 99", "90 131", "130 130", "144 127", ["154 135", "158 131", "159 125"])) +
    kesik("M308 146A62 62 0 0 0 299 112") +
    ok(297, 106, -112)
  );
};

const kemanTutus = () => {
  const tr = "translate(150 94) rotate(-4) scale(1.08)";
  return (
    // Sağ kol serbest, yanda.
    uzuv("M96 118L76 172L84 240", 23, SAG) +
    grup("translate(-46 0) scale(1.2)", govdeCiz(147, 200)) +
    uzuv("M168 120L232 188", 23, SOL) +
    uzuv("M232 188L259 132", 20, SOL) +
    uzuv("M261 128L270 106", 15, EL) +
    grup(tr, kemanCiz() + sapParmaklari(112, 4, 5, 6.6)) +
    // Çene çenelikte: baş kemana doğru hafifçe döner ve eğilir.
    isik(160, 82, 17, 9, -8) +
    `<ellipse cx="160" cy="83" rx="13" ry="6.5" transform="rotate(-8 160 83)" fill="${INK}"/>` +
    grup("translate(-46 0) scale(1.2)", basCiz(158, 46, "topuz", { egim: 11, bak: 5 })) +
    kesik("M256 196L292 112")
  );
};

/** Yandan oturan kişinin başı (sağa bakar). */
const basYan = (x: number, y: number) =>
  grup(`translate(${x} ${y})`, sekil("M19 -3Q29 4 20 8Z", EL) + daire(0, 0, 22, EL) + `<path d="M17 -6L21 7 14 8Z" fill="${EL}"/>` + sekil("M16 -15C8 -31 -26 -29 -24 -2 -23 8 -19 14 -13 18 -9 10 -10 0 -7 -6 0 -7 10 -9 16 -15Z", INK, 1.4) + daire(11, -1, 2.1, INK, 0) + yol("M8 11q5 3 9 -1", INK, 2));

const piyanoOturus = () =>
  // Tabure ve kişi
  yol("M58 190l-4 36M128 190l4 36", INK, 4) +
  kutu(48, 178, 90, 13, 6, MERCAN) +
  uzuv("M96 168L170 170L166 212", 25, PANTOLON) +
  sekil("M152 227q0 -14 14 -14 18 2 24 14Z", INK, 2) +
  uzuv("M98 90L103 74", 13, EL) +
  sekil("M76 106Q78 84 100 84 122 86 122 110L120 176H72Q68 140 76 106Z", LIMON) +
  basYan(108, 48) +
  // Piyano
  yol("M206 176V226M334 176V226", INK, 5) +
  kutu(190, 160, 156, 18, 5, MERCAN) +
  kutu(238, 134, 108, 34, 6, MERCAN) +
  kutu(184, 151, 58, 10, 2.5, "#FFFDF1") +
  // Sağ kol: dirsek ile tuşlar aynı hizada
  uzuv("M100 106L102 150", 19, SAG) +
  uzuv("M102 150L166 150", 17, SAG) +
  yol("M172 149Q190 138 202 142Q212 146 211 152", INK, 15.8) + yol("M172 149Q190 138 202 142Q212 146 211 152", EL, 11) +
  kesik("M102 150H164") +
  // Büyüteç: kavisli parmaklar
  yol("M214 138L236 104", INK, 1.6, ` stroke-dasharray="3 4"`) +
  daire(284, 66, 57, "#FFFFFF", 2.4) +
  `<clipPath id="d-buyut"><circle cx="284" cy="66" r="55.8"/></clipPath><g clip-path="url(#d-buyut)">` +
  kutu(222, 92, 130, 40, 0, "#FFFDF1") + yol("M246 93V130M270 93V130M294 93V130M318 93V130", INK, 1.6) +
  `<circle cx="287" cy="78" r="15" fill="${LIMON}" stroke="${YOL}" stroke-width="2" stroke-dasharray="4 4"/>` +
  uzuv("M216 60L240 60", 24, SAG) +
  [[-7, 3], [0, 0], [7, 1]].map(([dx, dy]) => uzuv(`M262 ${56 + dy}Q${286 + dx} ${34 + dy} ${304 + dx} ${52 + dy}Q${311 + dx} ${62 + dy} ${308 + dx} 84`, 10, EL, 2.2)).join("") +
  birlesik([["M248 60L268 55", 19], ["M268 55Q282 46 294 48", 12]], EL, 2.2) +
  uzuv("M262 68Q272 74 276 86", 9.5, EL, 2.2) +
  `</g>`;

const TUS = 27.7;
const piyanoParmaklar = () => {
  const x = (i: number) => +(TUS * (i + 0.5)).toFixed(1);
  const siyah = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];
  const uc = { 1: 128, 2: 98, 3: 90, 4: 96, 5: 112 } as Record<number, number>;
  const el = (sol: boolean) => {
    const yer = (p: number) => (sol ? x(6 - p) : x(6 + p));
    const orta = sol ? x(2.7) : x(9.3);
    const s = sol ? -1 : 1;
    const parmaklar = [5, 4, 3, 2].map((p): [string, number] => [`M${+(orta + (yer(p) - orta) * 0.62).toFixed(1)} 180L${yer(p)} ${uc[p]}`, 17]);
    return uzuv(`M${orta} 214V250`, 36, sol ? SOL : SAG) + birlesik([...parmaklar, [`M${orta - s * 16} 198L${yer(1)} ${uc[1]}`, 17], [`M${orta - 15} 188H${orta + 15}`, 38], [`M${orta - 6} 204H${orta + 6}`, 28]], EL);
  };
  return {
    svg:
      Array.from({ length: 13 }, (_, i) => kutu(+(i * TUS).toFixed(1), -8, TUS, 150, 4, "#FFFDF1", 1.8)).join("") +
      siyah.map((i) => kutu(+(TUS * (i + 1) - 8).toFixed(1), -8, 16, 74, 3, INK, 0)).join("") +
      el(true) +
      el(false),
    rozetler: [1, 2, 3, 4, 5].flatMap((p) => [{ x: x(6 - p), y: uc[p] + 2, yazi: String(p) }, { x: x(6 + p), y: uc[p] + 2, yazi: String(p) }]),
  };
};

/**
 * Penayı ya da tezeneyi tutan sağ el, çalanın gözünden: teller altta tek çizgi, sap solda. Başparmak üstte, işaret parmağı
 * arkada kıvrık; ucun yalnız az bir yeri dışarıda.
 */
const penaEli = (tezene: boolean) => {
  const pena = tezene
    ? sekil("M141 44Q149 38 157 45L156 160Q152 181 146 180 139 178 139 160Z", SARI)
    : sekil("M118 132Q146 116 176 132 181 137 176 144L153 177Q148 182 143 177L116 142Q113 136 118 132Z", SARI);
  return (
    // Gövdenin yüzü ve teller, kenardan
    kutu(-10, 198, 380, 60, 0, TURUNCU) +
    kutu(-10, 198, 104, 16, 0, AHSAP) +
    yol("M-6 187H366", INK, 5) +
    yol("M-6 187H366", "#E9EFEA", 2) +
    uzuv("M304 92L376 74", 46, SAG) +
    // Öbür parmaklar arkada, gevşekçe kıvrık
    uzuv("M264 104Q222 92 214 130 212 154 232 164", 18, EL) +
    uzuv("M262 100Q206 78 192 122 188 152 214 164", 18, EL) +
    birlesik([["M300 94L262 104", 48]], EL) +
    // İşaret parmağı: kanca gibi, ucu başparmağın altında
    uzuv("M258 82Q186 50 162 92 152 124 182 146", 20, EL) +
    isik(147, 176, 17, 13) +
    pena +
    // Başparmak penanın üstüne yatar
    birlesik([["M284 118Q240 154 210 152L152 149", 22], ["M288 102L266 112", 40]], EL) +
    sekil("M142 144q-1 -6 7 -7l13 0q5 6 0 12l-13 1q-7 0 -7 -6Z", "#FFF9F0", 1.8) +
    // Uç kısa
    yol("M108 164H122M108 182H122M115 164V182", YOL, 2.8) +
    // Hareket bilekten
    kesik("M330 128A46 46 0 0 1 276 172") +
    ok(271, 172, 178) +
    ok(331, 122, -78)
  );
};

/** Sol el, sapın kesitinden: başparmak arkada, parmak ucu dik, avuçla sap arasında boşluk. */
const solEl = () => {
  const mini = (x: number, y: number, iyi: boolean) =>
    kutu(x, 52, 44, 118, 4, AHSAP) +
    yol(`M${x} 84H${x + 44}M${x} 138H${x + 44}`, INK, 4) +
    yol(`M${x + 22} 52V170`, "#7C8B84", 2.6) +
    daire(x + 22, y, 10, iyi ? LIMON : "#FFFFFF") +
    (iyi ? yol(`M${x + 13} 193l6 6 12 -13`, YOL, 4.4) : yol(`M${x + 15} 185l14 14m0 -14l-14 14`, "#C2412D", 4.4));
  return (
    uzuv("M178 214L186 250", 40, SOL) +
    // Arkadaki parmak ve avuç
    uzuv("M120 186Q58 176 50 134 46 96 76 88", 16, EL) +
    // Sap: düz yüz solda, teller solda
    sekil("M108 58C140 60 160 80 160 104 160 128 140 148 108 150Z", TURUNCU) +
    kutu(98, 56, 11, 96, 2, INK, 0) +
    [68, 82, 96, 110, 124, 138].map((y, i) => daire(93, y, 4 - i * 0.4, "#7C8B84", 1.4)).join("") +
    isik(134, 163, 15, 7) +
    // Basan parmağın ucu perdeye dik,
    // başparmak sapın arkasında, orta parmağın hizasında
    birlesik([["M136 192Q70 188 57 152 49 116 82 111", 18], ["M176 196Q208 160 171 110", 19], ["M144 194L176 202", 31]], EL) +
    mini(236, 124, true) +
    mini(298, 100, false)
  );
};

/** Bas gitarda sağ el, karşıdan: başparmak manyetiğe dayanır, işaret ve orta parmak sırayla çalar. */
const basIkiParmak = () => {
  const tel = [96, 122, 148, 174];
  return (
    kutu(-10, 66, 380, 142, 0, MERCAN) +
    sekil("M290 66H372V208H290Q276 200 274 137 276 74 290 66Z", KREM, 2) +
    kutu(300, 78, 80, 114, 0, SARI) +
    yol("M326 78V192M356 78V192", INK, 2.4) +
    kutu(176, 78, 34, 114, 7, INK, 0) +
    tel.map((y, i) => yol(`M-6 ${y}H366`, INK, 6.4 - i) + yol(`M-6 ${y}H366`, "#DDE5E0", 3.4 - i * 0.7)).join("") +
    uzuv("M-14 4L70 34", 44, SAG) +
    // Başparmak manyetiğin kenarında dinlenir
    isik(190, 82, 17, 12) +
    // Orta parmak telin altında hazır, işaret parmağı çalmış, üstteki telde dinlenir
    uzuv("M80 66Q92 92 84 110", 17, EL) +
    `<g class="parmak-b">${uzuv("M112 60Q134 100 132 158", 19, EL)}</g>` +
    `<g class="parmak-a">${uzuv("M142 56Q168 88 164 130", 19, EL)}</g>` +
    birlesik([["M126 48Q160 52 186 76", 20], ["M72 36L124 54", 42]], EL) +
    yol("M106 156V130", YOL, 3.4) +
    ok(106, 126, -90)
  );
};

/** Bir parmak, bir perde: sap resmi gibi eşik üstte; sol elin parmakları ince tel yanından gelir. */
const basDortPerde = () => {
  const p = [14, 66, 115, 161, 204];
  return (
    uzuv("M306 176L372 214", 44, SOL) +
    kutu(66, 8, 96, 240, 0, SARI) +
    sekil("M66 8L58 -8H170L162 8Z", MERCAN) +
    kutu(62, 5, 104, 9, 3, KREM) +
    p.slice(1).map((y) => yol(`M66 ${y}H162`, INK, 3.4)).join("") +
    [80, 102, 124, 146].map((x, i) => yol(`M${x} 14V236`, "#6E7D76", 4 - i * 0.7)).join("") +
    // Başparmak sapın arkasında, orta parmağın hizasında
    yol("M118 90H92a11 11 0 0 0 0 22H118", INK, 2.2, ` stroke-dasharray="4 5"`) +
    [
      ["M258 84Q196 38 124 52", 0],
      ["M262 108Q206 92 124 101", 0],
      ["M264 132Q206 136 124 147", 0],
      ["M262 152Q206 180 124 190", 0],
    ].map(([d]) => uzuv(d as string, 18, EL)).join("") +
    birlesik([["M262 92L264 146", 34], ["M270 112L306 172", 50]], EL) +
    ""
  );
};

/** Yay tutuşu, avuç içi yanından: başparmak bükülü, serçe parmak yuvarlak ve sopanın üstünde. */
const yayTutus = () =>
  grup(
    "translate(0 22)",
    uzuv("M318 58L378 42", 42, SAG) +
      // Sopanın arkasından inen üç parmak
      uzuv("M204 76Q158 84 146 126", 18, EL) +
      uzuv("M224 84Q188 104 184 146", 18, EL) +
      uzuv("M246 88Q220 106 218 146", 18, EL) +
      // Kıllar, kurbağa, sopa
      kutu(-10, 160, 246, 7, 2, KREM, 2) +
      sekil("M222 142H292V166Q292 172 286 172H234Q222 170 222 158Z", INK, 2) +
      daire(262, 157, 6, "#E9EFEA", 0) +
      kutu(-10, 130, 330, 11, 3, MERCAN) +
      kutu(320, 128, 22, 15, 4, "#DDE5E0") +
      // Serçe parmak sopanın üstünde, yuvarlak
      isik(286, 124, 14, 8) +
      uzuv("M272 74Q310 78 300 102 294 112 287 120", 15, EL) +
      birlesik([["M212 74Q244 60 276 72", 32], ["M270 68L320 57", 42]], EL) +
      // Başparmak önde, bükülü; ucu kurbağanın yanında
      isik(216, 146, 15, 11) +
      uzuv("M256 78Q196 92 198 116 201 132 215 142", 18, EL),
  );

/** Ukulelede işaret parmağıyla vuruş, karşıdan: sapla gövdenin birleştiği yerin üstünde, aşağı ve yukarı. */
const ukuleleVurus = () =>
  sekil("M-20 40Q60 12 130 36 196 58 206 124 196 190 130 212 60 236 -20 208Z", SARI) +
  daire(84, 124, 38, KREM) +
  daire(84, 124, 29, INK, 0) +
  kutu(190, 94, 190, 60, 0, AHSAP) +
  yol("M236 94V154M284 94V154M334 94V154", INK, 3) +
  isik(196, 124, 27, 42) +
  [105, 117.5, 130, 142.5].map((y) => yol(`M-4 ${y}H364`, INK, 3.6) + yol(`M-4 ${y}H364`, "#FFF9E7", 1.4)).join("") +
  uzuv("M4 -10L74 26", 42, SAG) +
  `<g class="vurus-eli">` +
  // İşaret parmağı uzun, ötekiler avuca kıvrık, başparmak işaret parmağına yaslı
  uzuv("M122 52Q164 66 184 122", 17, EL) +
  birlesik([["M78 28L118 50", 42]], EL) +
  [[84, 58, 104, 76], [100, 62, 120, 78], [116, 62, 134, 76]].map(([x, y, a, b]) => uzuv(`M${x} ${y}L${a} ${b}`, 13, EL, 2.2)).join("") +
  uzuv("M112 34Q142 40 158 64", 16, EL) +
  `</g>` +
  yol("M256 60V184", YOL, 3.4) +
  ok(256, 190, 90) +
  yol("M282 190V68", YOL, 3.4, ` stroke-dasharray=".1 7"`) +
  ok(282, 60, -90);

const IKI_EL = { solKose: "sag", sagKose: "sol" } as const;
const SAG_EL = { solKose: null, sagKose: "sag" } as const;

/** Derslerdeki `cizim` adları (araclar/dersler-uret.py). Resim yalnız gösterileceği zaman çizilir. */
const DURUSLAR: Record<string, () => Durus> = {
  "gitar-tutus": () => ({ svg: gitarTutus(), ...IKI_EL }),
  "bas-tutus": () => ({ svg: basTutus(), ...IKI_EL }),
  "baglama-tutus": () => ({ svg: baglamaTutus(), ...IKI_EL }),
  "ukulele-tutus": () => ({ svg: ukuleleTutus(), ...IKI_EL }),
  "keman-tutus": () => ({ svg: kemanTutus(), ...IKI_EL, aynasiz: true }),
  "piyano-oturus": () => ({ svg: piyanoOturus(), solKose: null, sagKose: null, aynasiz: true }),
  "piyano-parmaklar": () => ({ ...piyanoParmaklar(), solKose: null, sagKose: null, aynasiz: true }),
  pena: () => ({ svg: penaEli(false), ...SAG_EL }),
  tezene: () => ({ svg: penaEli(true), ...SAG_EL }),
  "yay-tutus": () => ({ svg: yayTutus(), ...SAG_EL, aynasiz: true }),
  "ukulele-vurus": () => ({ svg: ukuleleVurus(), ...SAG_EL }),
  "sol-el": () => ({ svg: solEl(), solKose: "sol", sagKose: null }),
  "bas-iki-parmak": () => ({
    svg: basIkiParmak(),
    ...SAG_EL,
    rozetler: [
      { x: 153, y: 92, yazi: "1" },
      { x: 126, y: 104, yazi: "2" },
    ],
  }),
  "bas-dort-perde": () => ({
    svg: basDortPerde(),
    solKose: null,
    sagKose: "sol",
    rozetler: [52, 101, 147, 190].map((y, i) => ({ x: 126, y, yazi: String(i + 1) })),
    sayilar: [40, 91, 138, 183].map((y, i) => ({ x: 46, y, yazi: String(i + 1) })),
  }),
};

export const DURUS_ADLARI = Object.keys(DURUSLAR);

/** Adı bilinen duruşun resmi; bilinmeyen adda resim gösterilmez (yeni içerik, eski uygulama). */
export const durusResmi = (ad: string | undefined): Durus | null => (ad && Object.hasOwn(DURUSLAR, ad) ? DURUSLAR[ad]!() : null);

/** Bu resim solakta aynalanır mı? (Piyano ve keman solakta da aynı çalınır.) */
export const durusAynali = (ad: string | undefined): boolean => {
  const r = durusResmi(ad);
  return !!r && !r.aynasiz;
};
