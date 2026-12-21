// Teknik gösterimleri: hocanın "önce göster, birlikte yap" akışındaki kısa çizimli kareler (Mirac 21 Ara 2026 kartı).
// Her teknik bir SVG dosyasıdır; içinde sırayla gösterilen kareler (<g class="kare">) vardır. Renkler sınıflarla
// verilir (src/tasarim/teknik.css): mürekkep çizgi, kâğıt dolgu, çalışılan ip projenin renginde (--vurgu).
// Kareler web/teknikler.json'daki kare yazılarıyla birebir eşleşir (sayı da aynı olmalı).
// Çalıştırma: node atolyem/uygulama/araclar/teknik-ciz.mjs  → src/varliklar/teknikler/<id>.svg
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

const CIKTI = new URL("../src/varliklar/teknikler/", import.meta.url).pathname;
const W = 256, H = 160;
const r1 = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;

// ---------- temel çizim ----------
/** İp: mürekkep kenarlı tüp. tur: "ip" (çalışılan ip), "es" (önceki iş), "yeni" (yeni oluşan ilmek). */
const ip = (d, tur = "ip", ek = "") => `<path class="ipk${ek}" d="${d}"/><path class="${tur}${ek}" d="${d}"/>`;
/** Ucu kesik ip parçası (öne geçen yarımlar): kenar kapakları arkadaki ipin içinde kaybolur. */
const ipKesik = (d, tur = "ip") => ip(d, tur, " kesik");
const ok = (d, uc) => `<path class="ok" pathLength="1" d="${d}"/>${uc ? okUcu(...uc) : ""}`;
/** Ok başı: (x, y) uç, a yön (derece). */
function okUcu(x, y, a) {
  const p = (dx, dy) => {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return `${r1(x + dx * c - dy * s)} ${r1(y + dx * s + dy * c)}`;
  };
  return `<path class="ok-uc" d="M${p(1.5, 0)} L${p(-11, -6.5)} L${p(-7.5, 0)} L${p(-11, 6.5)} Z"/>`;
}
/** Tığdaki ilmek sayısı rozeti. */
const rozet = (x, y, n) => `<g class="rozet"><circle cx="${x}" cy="${y}" r="11"/><text x="${x}" y="${y + 4.6}" text-anchor="middle">${n}</text></g>`;
/** Küçük yazı etiketi (ör. "ön ip"). Yazı çevrilir: kimlik web/teknikler.json'da. */
const etiket = (x, y, metin, hiza = "middle") => `<text class="etiket" x="${x}" y="${y}" text-anchor="${hiza}">${metin}</text>`;

// ---------- tığ ----------
// Tığ yerel koordinatta çizilir: uç (0,0), sap +x yönünde, kalınlık 12. Ağız (kanca) alt yüzde, uca bakar.
function tigYolu(uz) {
  return `M0.8 1.6 C0.5 -4.5 4.8 -7.4 11.5 -7.7 L26 -8 L${uz} -8 L${uz} 8 L36 8 C31.5 8 28 4.8 24 3.4 L17.6 2.8 C16.4 4.3 16.1 6.4 15.7 8 C11.2 8.9 5.9 7.9 3.2 6.1 C1.6 5.1 0.9 3.5 0.8 1.6 Z`;
}
/** Tığ: uç (x, y), sapın açısı a (0 sağa yatay; eksi yukarı kalkar). Yerel noktayı genel koordinata çeviren L ile döner. */
function tig(x, y, a, uz = 340) {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  const L = (lx, ly) => [r1(x + lx * c - ly * s), r1(y + lx * s + ly * c)];
  const tr = `translate(${x} ${y}) rotate(${a})`;
  return {
    L,
    P: (lx, ly) => L(lx, ly).join(" "),
    govde: `<g transform="${tr}"><path class="tig" d="${tigYolu(uz)}"/><rect class="tig" x="150" y="-10" width="70" height="20" rx="4"/><path class="tig-cizgi" d="M44 -3.4 L146 -3.4 M224 -3.4 L${uz} -3.4"/></g>`,
    yerel: (icerik) => `<g transform="${tr}">${icerik}</g>`,
  };
}
/** Tığın sapındaki ilmek: arka yarısı (sapın arkasında kalan) ve ön yarısı ayrı döner. */
function sapIlmegi(t, lx, tur = "es", egim = 14, ry = 16.5, rx = 7) {
  const e = `rotate(${egim} ${lx} 0)`;
  return {
    arka: t.yerel(`<g transform="${e}"><ellipse class="ipk" cx="${lx}" cy="0" rx="${rx}" ry="${ry}"/><ellipse class="${tur}" cx="${lx}" cy="0" rx="${rx}" ry="${ry}"/></g>`),
    on: t.yerel(`<g transform="${e}">${ipKesik(`M${lx} ${-ry} A${rx} ${ry} 0 0 0 ${lx} ${ry}`, tur)}</g>`),
  };
}

// ---------- örgü yüzeyi ----------
/** Önceki sıra: altta kumaş bandı (ince gövde çizgileriyle), üstte ilmek başları (yatay halkalar). */
function sira(xs, y, { rx = 13, ry = 6, tur = "es", atla = [] } = {}) {
  const bant = `<path class="kumas" d="M-4 ${y + 4} L${W + 4} ${y + 4} L${W + 4} ${H + 4} L-4 ${H + 4} Z"/>` +
    xs.map((x) => `<path class="kumas-cizgi" d="M${x - 14} ${y + 12} L${x - 14} ${H}"/>`).join("") +
    `<path class="kumas-cizgi" d="M-4 ${y + 30} L${W + 4} ${y + 30}"/>`;
  const bas = xs.filter((x) => !atla.includes(x)).map((x) => `<ellipse class="ipk" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse class="${tur}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join("");
  return bant + bas;
}
/** Bir ilmek başının arka yarısı (uzak ip) ve ön yarısı (yakın ip): tığ ikisinin arasından geçerken kullanılır. */
function bas(x, y, { rx = 13, ry = 6, tur = "es", onTur = tur, arkaTur = tur } = {}) {
  return {
    arka: ipKesik(`M${x - rx} ${y} A${rx} ${ry} 0 0 1 ${x + rx} ${y}`, arkaTur),
    on: ipKesik(`M${x - rx} ${y} A${rx} ${ry} 0 0 0 ${x + rx} ${y}`, onTur),
  };
}
/** Zincir halkaları: (x0,y0)'dan (x1,y1)'e n halka. son halka "yeni" olabilir. */
function zincir(x0, y0, x1, y1, n, { yeniSon = false } = {}) {
  const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  let s = "";
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1);
    const x = r1(x0 + (x1 - x0) * k), y = r1(y0 + (y1 - y0) * k);
    const tur = yeniSon && i === n - 1 ? "ip" : "es";
    s += `<g transform="rotate(${r1(a)} ${x} ${y})"><ellipse class="ipk" cx="${x}" cy="${y}" rx="13.5" ry="8"/><ellipse class="${tur}" cx="${x}" cy="${y}" rx="13.5" ry="8"/></g>`;
  }
  return s;
}

// ---------- teknikler ----------
// Her teknik: { id, kareler: [svg içerikleri] }. Kare sayısı web/teknikler.json'daki yazılarla aynı olmalı.
const T = {};

// Zincir: tığda bir ilmek; ip at (arkadan öne, tığın üstünden), ağızla yakala, ilmeğin içinden çek.
T.zincir = () => {
  const t = tig(52, 58, -7);
  const LX = 78; // tığdaki ilmeğin yeri
  const zin = (yeniUst) => zincir(96, 104, 24, 148, 4) + (yeniUst ? zincir(114, 92, 114, 92, 1, { yeniSon: true }) : "");
  const bag = (tur) => ip(`M${t.P(LX - 4, 16)} C${t.P(LX - 10, 34)} 108 98 96 104`, tur);
  const arkaIp = ip(`M${t.P(LX + 3, 15)} C${t.P(LX + 20, 30)} 200 120 262 132`, "ip");
  const dolanArka = ip(`M${t.P(LX + 2, 14)} C${t.P(52, 22)} ${t.P(34, 10)} ${t.P(30, -10)}`, "ip");
  const dolanOn = `M${t.P(31, -10)} C${t.P(24, -6)} ${t.P(20, 2)} ${t.P(21, 12)} C${t.P(22, 30)} 140 126 262 136`;
  const k1 = () => {
    const il = sapIlmegi(t, LX, "es");
    return [zin(), bag("es"), dolanArka, il.arka, t.govde, il.on, ip(dolanOn, "ip"),
      ok(`M${t.P(50, -32)} C${t.P(28, -42)} ${t.P(8, -30)} ${t.P(6, -13)}`, [...t.L(6, -13), 100])].join("");
  };
  const k2 = () => {
    const il = sapIlmegi(t, 46, "es", 10);
    return [zin(), bag("es"), ip(`M${t.P(52, 15)} C${t.P(40, 26)} ${t.P(26, 22)} ${t.P(22, 12)}`, "ip"), il.arka, t.govde, il.on,
      ipKesik(`M${t.P(28, -9.5)} C${t.P(22, -6)} ${t.P(19, 1)} ${t.P(20, 8)}`, "ip"),
      ip(`M${t.P(22, 10)} C${t.P(26, 34)} 150 126 262 136`, "ip"),
      ok(`M${t.P(6, -26)} C${t.P(32, -30)} ${t.P(70, -30)} ${t.P(106, -26)}`, [...t.L(106, -26), -7])].join("");
  };
  const k3 = () => {
    const il = sapIlmegi(t, LX, "ip");
    return [zin(true), ip(`M${t.P(LX - 4, 16)} C${t.P(LX - 8, 26)} 120 84 114 92`, "ip"), arkaIp, il.arka, t.govde, il.on].join("");
  };
  return [k1(), k2(), k3()];
};

// Sık iğne: sıradaki ilmeğe sok, ip at ve çek (tığda 2), ip at ve ikisinden birden çek (tığda 1).
T["sik-igne"] = () => {
  const xs = [-2, 26, 54, 82, 110, 138, 166, 194, 222, 250];
  const Y = 122, HEDEF = 110, SON = 138;
  // bu sıranın son yapılan ilmeği: önceki sıranın SON başından tığdaki ilmeğe çıkan gövde
  const sonGovde = (t, lx, tur = "es") => ip(`M${SON} ${Y - 4} C${SON + 2} ${Y - 22} ${t.P(lx + 4, 34)} ${t.P(lx + 1, 16)}`, tur);
  const yumak = (t, lx) => ip(`M${t.P(lx + 4, -14)} C${t.P(lx + 30, -24)} 236 36 262 30`, "ip");
  const iceride = () => tig(100, 126, -38);
  const k1 = () => {
    const t = iceride(), h = bas(HEDEF, Y);
    const il = sapIlmegi(t, 96, "es");
    return [sira(xs, Y, { atla: [HEDEF] }), h.arka, sonGovde(t, 96), yumak(t, 96), il.arka, t.govde, il.on, h.on,
      ok(`M54 62 C66 76 80 94 92 110`, [92, 110, 50]), rozet(...t.L(96, -30), 1)].join("");
  };
  const k2 = () => {
    const t = iceride(), h = bas(HEDEF, Y);
    const yeni = sapIlmegi(t, 50, "ip"), il = sapIlmegi(t, 96, "es");
    const bacak = ip(`M${t.P(48, 16)} C${t.P(40, 26)} ${HEDEF - 2} ${Y + 6} ${HEDEF - 4} ${Y + 14}`, "ip");
    return [sira(xs, Y, { atla: [HEDEF] }), h.arka, bacak, sonGovde(t, 96), yumak(t, 96), yeni.arka, il.arka, t.govde, yeni.on, il.on, h.on,
      ok(`M${t.P(24, -30)} C${t.P(46, -34)} ${t.P(66, -34)} ${t.P(84, -30)}`, [...t.L(84, -30), -38]), rozet(...t.L(96, -30), 2)].join("");
  };
  const disarida = () => tig(86, 96, -28);
  const k3 = () => {
    const t = disarida();
    const yeni = sapIlmegi(t, 50, "es"), il = sapIlmegi(t, 92, "es");
    const bacak = ip(`M${t.P(48, 16)} C${t.P(40, 28)} ${HEDEF - 2} ${Y - 14} ${HEDEF} ${Y - 4}`, "es");
    const dolanArka = ip(`M${t.P(30, -10)} C${t.P(40, -34)} 236 40 262 34`, "ip");
    return [sira(xs, Y), bacak, sonGovde(t, 92), dolanArka, yeni.arka, il.arka, t.govde, yeni.on, il.on,
      ipKesik(`M${t.P(30, -10.5)} C${t.P(23, -6)} ${t.P(20, 2)} ${t.P(21, 9)}`, "ip"),
      ok(`M${t.P(14, 28)} C${t.P(44, 34)} ${t.P(84, 34)} ${t.P(118, 28)}`, [...t.L(118, 28), -28]), rozet(...t.L(92, -30), 2)].join("");
  };
  const k4 = () => {
    const t = disarida();
    const il = sapIlmegi(t, 70, "ip");
    const govde = ip(`M${HEDEF} ${Y - 4} C${HEDEF + 2} ${Y - 20} ${t.P(66, 34)} ${t.P(68, 16)}`, "ip");
    return [sira(xs, Y), sonGovde(t, 70).replace(/class="es"/, 'class="es"'), govde, yumak(t, 70), il.arka, t.govde, il.on, rozet(...t.L(70, -30), 1)].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

// ---------- tığ işi ortak sahne ----------
// Örgü yüzeyi üstünde tığ: ilmekler [{lx, tur}], hedef ilmek (tığ içindeyse ön yarısı tığın önünde), son gövde,
// ağızda atılmış ip (dolan), oklar ve rozet. Çizim sırası: kumaş, arkalar, tığ, önler.
const XS = [-2, 26, 54, 82, 110, 138, 166, 194, 222, 250];
const SY = 122;
function sahne({ t, ilmekler = [], hedefX = null, hedefOn = "es", hedefArka = "es", govdeler = [], onGovdeler = [], dolan = false, oklar = [], rozetN = null, rozetLx = null, yumak = true, atla = [] }) {
  const h = hedefX != null ? bas(hedefX, SY, { onTur: hedefOn, arkaTur: hedefArka }) : null;
  const il = ilmekler.map((i) => sapIlmegi(t, i.lx, i.tur || "es", i.egim ?? 14));
  const sonLx = ilmekler.length ? Math.max(...ilmekler.map((i) => i.lx)) : 60;
  let yumakIp = "";
  if (yumak) yumakIp = dolan ? ip(`M${t.P(30, -10)} C${t.P(46, -34)} 236 40 262 34`, "ip") : ip(`M${t.P(sonLx + 4, -14)} C${t.P(sonLx + 30, -24)} 236 36 262 30`, "ip");
  return [
    sira(XS, SY, { atla: [...atla, ...(h ? [hedefX] : [])] }), h ? h.arka : "", ...govdeler, yumakIp,
    ...il.map((x) => x.arka), t.govde, ...il.map((x) => x.on), h ? h.on : "", ...onGovdeler,
    dolan ? ipKesik(`M${t.P(30, -10.5)} C${t.P(23, -6)} ${t.P(20, 2)} ${t.P(21, 9)}`, "ip") : "",
    ...oklar, rozetN != null ? rozetYeri(t, rozetLx ?? sonLx, rozetN) : "",
  ].join("");
}
/** Rozet sapın üstünde; tuval dışına taşacaksa altında. */
function rozetYeri(t, lx, n) {
  const [x, y] = t.L(lx, -30);
  if (y > 14 && x < W - 14) return rozet(x, y, n);
  const [x2, y2] = t.L(lx - 18, 32);
  return rozet(x2, y2, n);
}
const tigIcinde = () => tig(100, 126, -38);
const tigDisinda = (yuk = 0) => tig(86, 96 - Math.min(yuk, 26), -28);
/** Önceki sıranın x başından tığdaki ilmeğe (lx) çıkan gövde. */
const govde = (x, t, lx, tur = "es") => ip(`M${x} ${SY - 4} C${x + 2} ${SY - 22} ${t.P(lx + 4, 34)} ${t.P(lx + 1, 16)}`, tur);
/** Tığdaki yeni ilmeğin hedef ilmeğin içinden aşağı inen bacağı. */
const bacak = (t, lx, x, tur = "ip") => ip(`M${t.P(lx - 2, 16)} C${t.P(lx - 10, 26)} ${x - 2} ${SY + 6} ${x - 4} ${SY + 14}`, tur);
const okTig = (t, l0, l1, y = -30) => ok(`M${t.P(l0, y)} C${t.P(l0 + (l1 - l0) * 0.33, y - 4)} ${t.P(l0 + (l1 - l0) * 0.66, y - 4)} ${t.P(l1, y)}`, [...t.L(l1, y), Math.atan2(t.L(l1, y)[1] - t.L(l0, y)[1], t.L(l1, y)[0] - t.L(l0, y)[0]) * 180 / Math.PI]);
const okAlt = (t, l0, l1) => okTig(t, l0, l1, 28);
const okSok = (x) => ok(`M${x - 56} ${SY - 60} C${x - 44} ${SY - 46} ${x - 30} ${SY - 28} ${x - 18} ${SY - 12}`, [x - 18, SY - 12, 52]);

T.kaydirma = () => {
  const H = 110, S = 138;
  const k1 = () => { const t = tigIcinde(); return sahne({ t, ilmekler: [{ lx: 96 }], hedefX: H, govdeler: [govde(S, t, 96)], oklar: [okSok(H)], rozetN: 1 }); };
  const k2 = () => { const t = tigIcinde(); return sahne({ t, ilmekler: [{ lx: 96 }], hedefX: H, govdeler: [govde(S, t, 96)], dolan: true, oklar: [okTig(t, 10, 112)], rozetN: 1 }); };
  const k3 = () => {
    const t = tigDisinda(10);
    const yeni = ip(`M${H - 10} ${SY - 3} C${H - 4} ${SY - 12} ${t.P(66, 30)} ${t.P(68, 16)}`, "ip");
    return sahne({ t, ilmekler: [{ lx: 70, tur: "ip" }], govdeler: [govde(S, t, 70), yeni], rozetN: 1 });
  };
  return [k1(), k2(), k3()];
};

T["yarim-cubuk"] = () => {
  const H = 110, S = 138;
  const k1 = () => { const t = tigDisinda(18); return sahne({ t, ilmekler: [{ lx: 54, tur: "ip" }, { lx: 92 }], govdeler: [govde(S, t, 92)], oklar: [ok(`M${t.P(40, -40)} C${t.P(30, -48)} ${t.P(14, -40)} ${t.P(16, -16)}`, [...t.L(16, -16), 60])], rozetN: 2 }); };
  const k2 = () => { const t = tigIcinde(); return sahne({ t, ilmekler: [{ lx: 42, tur: "ip" }, { lx: 70 }, { lx: 96 }], hedefX: H, govdeler: [govde(S, t, 96), bacak(t, 42, H)], oklar: [okTig(t, 24, 84)], rozetN: 3 }); };
  const k3 = () => { const t = tigDisinda(18); return sahne({ t, ilmekler: [{ lx: 46 }, { lx: 70 }, { lx: 96 }], govdeler: [govde(S, t, 96), ip(`M${t.P(44, 16)} C${t.P(38, 30)} ${H - 2} ${SY - 18} ${H} ${SY - 4}`, "es")], dolan: true, oklar: [okAlt(t, 10, 120)], rozetN: 3 }); };
  const k4 = () => { const t = tigDisinda(24); return sahne({ t, ilmekler: [{ lx: 70, tur: "ip" }], govdeler: [govde(S, t, 70), govde(H, t, 66, "ip"), ip(`M${H - 8} ${SY - 4} C${H - 14} ${SY - 30} ${t.P(50, 34)} ${t.P(60, 18)}`, "ip")], rozetN: 1 }); };
  return [k1(), k2(), k3(), k4()];
};

T.cubuk = () => {
  const H = 110, S = 138;
  const k1 = () => { const t = tigIcinde(); return sahne({ t, ilmekler: [{ lx: 60, tur: "ip" }, { lx: 96 }], hedefX: H, govdeler: [govde(S, t, 96)], oklar: [okSok(H)], rozetN: 2 }); };
  const k2 = () => { const t = tigIcinde(); return sahne({ t, ilmekler: [{ lx: 42, tur: "ip" }, { lx: 70 }, { lx: 96 }], hedefX: H, govdeler: [govde(S, t, 96), bacak(t, 42, H)], dolan: false, oklar: [okTig(t, 24, 84)], rozetN: 3 }); };
  const k3 = () => { const t = tigDisinda(24); return sahne({ t, ilmekler: [{ lx: 46 }, { lx: 70 }, { lx: 96 }], govdeler: [govde(S, t, 96), ip(`M${t.P(44, 16)} C${t.P(38, 30)} ${H - 2} ${SY - 18} ${H} ${SY - 4}`, "es")], dolan: true, oklar: [okAlt(t, 10, 82)], rozetN: 3 }); };
  const k4 = () => { const t = tigDisinda(30); return sahne({ t, ilmekler: [{ lx: 50 }, { lx: 96 }], govdeler: [govde(S, t, 96), ip(`M${t.P(48, 16)} C${t.P(40, 34)} ${H - 2} ${SY - 22} ${H} ${SY - 4}`, "es")], dolan: true, oklar: [okAlt(t, 10, 120)], rozetN: 2 }); };
  const k5 = () => { const t = tigDisinda(40); return sahne({ t, ilmekler: [{ lx: 70, tur: "ip" }], govdeler: [govde(S, t, 70), govde(H, t, 66, "ip"), ip(`M${H - 8} ${SY - 4} C${H - 16} ${SY - 40} ${t.P(48, 40)} ${t.P(60, 18)}`, "ip")], rozetN: 1 }); };
  return [k1(), k2(), k3(), k4(), k5()];
};

T.arttirma = () => {
  const H = 110, S = 138;
  const k1 = () => { const t = tigDisinda(); return sahne({ t, ilmekler: [{ lx: 70, tur: "ip" }], govdeler: [govde(S, t, 70), govde(H, t, 66, "ip")], rozetN: 1 }); };
  const k2 = () => {
    const t = tig(58, 92, -28);
    return sahne({ t, ilmekler: [{ lx: 70, tur: "ip" }], govdeler: [govde(S, tigDisinda(), 70), govde(H, tigDisinda(), 66, "es"), ip(`M${H - 4} ${SY - 4} C${H - 8} ${SY - 22} ${t.P(66, 34)} ${t.P(68, 16)}`, "ip")],
      oklar: [ok(`M${H - 50} ${SY - 4} C${H - 40} ${SY + 2} ${H - 24} ${SY + 4} ${H - 12} ${SY + 2}`, [H - 12, SY + 2, -8])], rozetN: 1 });
  };
  return [k1(), k2()];
};

T.eksiltme = () => {
  const A = 110, B = 82, S = 138;
  const k1 = () => { const t = tigIcinde(); return sahne({ t, ilmekler: [{ lx: 96 }], hedefX: A, hedefOn: "ip", govdeler: [govde(S, t, 96)], oklar: [okSok(A)], rozetN: 1 }); };
  const k2 = () => {
    const t = tig(74, 128, -30);
    const hB = bas(B, SY, { onTur: "ip" }), hA = bas(A, SY, { onTur: "ip" });
    return [sira(XS, SY, { atla: [A, B] }), hB.arka, hA.arka, govde(S, t, 104), ip(`M${t.P(108, -14)} C${t.P(130, -24)} 236 36 262 30`, "ip"),
      sapIlmegi(t, 104).arka, t.govde, sapIlmegi(t, 104).on, hB.on, hA.on, okSok(B), rozet(...t.L(104, -30), 3)].join("");
  };
  const k3 = () => {
    const t = tigDisinda(6);
    return sahne({ t, ilmekler: [{ lx: 50, tur: "ip" }, { lx: 92 }], govdeler: [govde(S, t, 92), ip(`M${A - 12} ${SY + 2} C${A - 10} ${SY - 18} ${t.P(40, 32)} ${t.P(48, 16)}`, "ip"), ip(`M${B + 12} ${SY + 2} C${B + 12} ${SY - 16} ${t.P(40, 30)} ${t.P(46, 16)}`, "ip")], dolan: true, oklar: [okAlt(t, 10, 120)], rozetN: 2 });
  };
  const k4 = () => {
    const t = tigDisinda();
    return sahne({ t, ilmekler: [{ lx: 70, tur: "ip" }], govdeler: [govde(S, t, 70), ip(`M${A} ${SY - 4} C${A + 2} ${SY - 18} ${t.P(64, 32)} ${t.P(66, 16)}`, "ip"), ip(`M${B} ${SY - 4} C${B + 4} ${SY - 22} ${t.P(60, 34)} ${t.P(64, 17)}`, "ip")], rozetN: 1 });
  };
  return [k1(), k2(), k3(), k4()];
};

// Ön ip ve arka ip: yakın planda üç ilmek başı.
T["arka-ip"] = () => {
  const yakin = (x, y, tur = "es", onTur = tur, arkaTur = tur) => {
    const h = bas(x, y, { rx: 30, ry: 14, onTur, arkaTur });
    return { arka: h.arka, on: h.on };
  };
  const zemin = `<path class="kumas" d="M-4 112 L260 112 L260 164 L-4 164 Z"/><path class="kumas-cizgi" d="M34 120 L34 160 M98 120 L98 160 M162 120 L162 160 M226 120 L226 160"/>`;
  const ucBas = (ortaOn, ortaArka, tigVar) => {
    const a = yakin(2, 104), b = yakin(66, 104), c = yakin(130, 104, "es", ortaOn, ortaArka), d = yakin(194, 104), e = yakin(258, 104);
    const govdeler = [a, b, d, e].map((x) => x.arka + x.on).join("");
    if (!tigVar) return zemin + govdeler + c.arka + c.on;
    const t = tig(112, 100, -32);
    return tigVar === "arka" ? zemin + govdeler + c.on + t.govde + c.arka : zemin + govdeler + c.arka + t.govde + c.on;
  };
  return [ucBas("es", "ip", null), ucBas("es", "ip", "arka"), ucBas("ip", "es", "on")];
};

// ---------- ortak küçük çizimler ----------
/** Makas (kesme işareti): (x, y) merkez, a açı. */
function makas(x, y, a = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${a})"><path class="makas" d="M-2 -2 L18 -9 M-2 2 L18 9"/><circle class="makas" cx="-8" cy="-6" r="5"/><circle class="makas" cx="-8" cy="6" r="5"/></g>`;
}
/** Yün iğnesi: uç (x, y), açı a, boy uz; göz uca uzak taraftadır. */
function igne(x, y, a, uz = 96, kal = 7) {
  const h = kal / 2;
  return `<g transform="translate(${x} ${y}) rotate(${a})"><path class="igne" d="M0 0 C2 -${h} 8 -${h} 14 -${h} L${uz - 4} -${h} C${uz + 1} -${h} ${uz + 1} ${h} ${uz - 4} ${h} L14 ${h} C8 ${h} 2 ${h} 0 0 Z"/><rect class="golge" x="${uz - 22}" y="-1.6" width="15" height="3.2" rx="1.6"/></g>`;
}
const igneNoktasi = (x, y, a, d) => [r1(x + d * Math.cos(rad(a))), r1(y + d * Math.sin(rad(a)))];

// Kaydırmalı düğüm: halka yap, tığı sok, yumak ipini yakala, çek, sık.
T["kaydirmali-dugum"] = () => {
  // halka: kuyruk soldan gelir, halka yapar, yumak ipi sağa gider. Kesişmede kuyruk arkada.
  const kuyrukArka = ip("M18 150 C46 140 76 122 96 104", "ip");
  const halka = "M96 104 C70 84 82 44 116 46 C150 48 154 92 126 108";
  const yumakOn = "M126 108 C112 118 100 118 92 112";
  const yumakDevam = ip("M126 108 C160 126 214 128 262 120", "ip");
  const k1 = () => [kuyrukArka, ip(halka, "ip"), yumakDevam, ok("M150 24 C170 34 176 54 168 74", [168, 74, 105])].join("");
  const k2 = () => {
    const t = tig(104, 82, -40);
    // yumak ipi halkanın arkasından dikey geçer, tığ onu yakalar
    return [kuyrukArka, ip("M126 108 C150 124 196 126 262 120", "ip"), ip("M150 150 C130 120 112 96 108 80 C106 70 112 60 124 58", "ip"),
      ip(halka, "ip"), t.govde, ok("M60 40 C74 52 86 64 96 76", [96, 76, 45])].join("");
  };
  const k3 = () => {
    const t = tig(92, 62, -30);
    const il = sapIlmegi(t, 40, "ip");
    return [kuyrukArka, ip(halka, "ip"), ip(`M${t.P(36, 15)} C${t.P(30, 34)} 112 86 114 96`, "ip"), il.arka, t.govde, il.on, yumakDevam,
      okTig(t, 70, 150, -30)].join("");
  };
  const k4 = () => {
    const t = tig(90, 56, -24);
    const il = sapIlmegi(t, 50, "ip", 14, 15, 6.5);
    const dugum = `<ellipse class="ipk" cx="118" cy="96" rx="14" ry="9"/><ellipse class="ip" cx="118" cy="96" rx="14" ry="9"/>`;
    return [ip(`M${t.P(46, 14)} C${t.P(40, 30)} 112 80 114 90`, "ip"), ip(`M${t.P(56, 14)} C${t.P(62, 30)} 124 80 122 90`, "ip"), dugum,
      ip("M110 104 C100 124 80 140 60 152", "ip"), ip("M126 104 C140 124 170 136 210 150", "ip"), il.arka, t.govde, il.on,
      ok("M74 126 C66 136 58 144 48 150", [48, 150, 145]), ok("M176 124 C188 132 200 138 214 142", [214, 142, 22])].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

// Sihirli halka: iki tur dolanmış halka, tığla yumak ipini çek, zincir, halkaya sık iğneler, kuyrukla kapat.
T["sihirli-halka"] = () => {
  const C = [128, 96], R = 34;
  const halka = (r = R, kayma = 5) => ip(`M${C[0] - r} ${C[1]} A${r} ${r} 0 1 1 ${C[0] - r} ${C[1] + 0.1}`, "ip") + ip(`M${C[0] - r + kayma} ${C[1] - 3} A${r - 2} ${r - 2} 0 1 1 ${C[0] - r + kayma} ${C[1] - 2.9}`, "ip");
  const kuyruk = (x0 = C[0] - R + 6, y0 = C[1] + 24) => ip(`M${x0} ${y0} C${x0 - 24} ${y0 + 20} 50 150 22 156`, "ip");
  const yumak = ip(`M${C[0] + R - 4} ${C[1] - 18} C${C[0] + R + 30} ${C[1] - 50} 220 30 262 22`, "ip");
  const k1 = () => [kuyruk(), halka(), yumak, ok("M70 30 C88 22 110 22 126 30", [126, 30, 18])].join("");
  const k2 = () => {
    const t = tig(126, 98, -34);
    const il = sapIlmegi(t, 60, "ip");
    return [kuyruk(), ip(`M${t.P(56, 15)} C${t.P(44, 30)} ${C[0] - 4} ${C[1] + 14} ${C[0] + 4} ${C[1] + 6}`, "ip"), halka(), yumak, il.arka, t.govde, il.on,
      okTig(t, 20, 104, -30)].join("");
  };
  const ilmekler = (r, n, renk = "ip", uz = 22) => {
    let x = "";
    for (let i = 0; i < n; i++) {
      const a = rad(-160 + (i * 300) / Math.max(1, n - 1));
      const p1 = [r1(C[0] + r * Math.cos(a)), r1(C[1] + r * Math.sin(a))], p2 = [r1(C[0] + (r + uz) * Math.cos(a)), r1(C[1] + (r + uz) * Math.sin(a))];
      x += ip(`M${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]}`, renk) + `<ellipse class="ipk" cx="${p2[0]}" cy="${p2[1]}" rx="7" ry="4.5" transform="rotate(${r1((a * 180) / Math.PI + 90)} ${p2[0]} ${p2[1]})"/><ellipse class="${renk}" cx="${p2[0]}" cy="${p2[1]}" rx="7" ry="4.5" transform="rotate(${r1((a * 180) / Math.PI + 90)} ${p2[0]} ${p2[1]})"/>`;
    }
    return x;
  };
  const k3 = () => {
    const t = tig(150, 40, -20);
    const il = sapIlmegi(t, 40, "ip");
    return [kuyruk(), halka(), ilmekler(R + 2, 4, "es"), ip(`M${t.P(36, 15)} C${t.P(30, 30)} ${C[0] + 30} ${C[1] - 40} ${C[0] + 24} ${C[1] - 28}`, "ip"), il.arka, t.govde, il.on].join("");
  };
  const k4 = () => {
    const r = 12;
    return [ip(`M${C[0] - r} ${C[1]} A${r} ${r} 0 1 1 ${C[0] - r} ${C[1] + 0.1}`, "ip"), ilmekler(r + 2, 6, "es", 26), kuyruk(C[0] - 6, C[1] + 12),
      ok("M74 134 C62 142 48 150 34 154", [34, 154, 160])].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

// Bitirme: ipi 15 cm bırakıp kes, ucu tığdaki ilmekten geçir, sık.
T.bitirme = () => {
  const S = 110;
  const k1 = () => {
    const t = tigDisinda();
    return sahne({ t, ilmekler: [{ lx: 70 }], govdeler: [govde(S, t, 70)], yumak: false, oklar: [] }) + ip(`M${t.P(74, -14)} C${t.P(100, -26)} 220 40 262 34`, "ip") + makas(206, 52, 160);
  };
  const k2 = () => {
    const t = tigDisinda();
    const il = sapIlmegi(t, 34, "es", 10, 22, 9);
    return sahne({ t, ilmekler: [], govdeler: [govde(S, t, 34)], yumak: false }) + il.arka + t.govde + il.on +
      ip(`M${t.P(20, 8)} C${t.P(10, -20)} ${t.P(40, -46)} ${t.P(90, -44)}`, "ip") + okTig(t, 60, 130, -30);
  };
  const k3 = () => {
    const dugum = `<ellipse class="ipk" cx="${S}" cy="${SY - 20}" rx="9" ry="7"/><ellipse class="es" cx="${S}" cy="${SY - 20}" rx="9" ry="7"/>`;
    return [sira(XS, SY), ip(`M${S} ${SY - 4} C${S + 2} ${SY - 10} ${S} ${SY - 14} ${S} ${SY - 18}`, "es"), dugum,
      ip(`M${S + 4} ${SY - 26} C${S + 10} ${SY - 60} ${S + 50} ${SY - 80} ${S + 80} ${SY - 96}`, "ip"),
      ok(`M${S + 90} ${SY - 70} C${S + 100} ${SY - 80} ${S + 108} ${SY - 90} ${S + 114} ${SY - 102}`, [S + 114, SY - 102, -62])].join("");
  };
  return [k1(), k2(), k3()];
};

// Uçları gizleme: ucu yün iğnesine geçir, ilmeklerin içinden geçir, geri dön, kes.
T["uc-gizleme"] = () => {
  const zemin = `<path class="kumas" d="M-4 70 L260 70 L260 164 L-4 164 Z"/>` + [18, 46, 74, 102, 130, 158, 186, 214, 242].map((x) => `<path class="kumas-cizgi" d="M${x} 78 L${x} 160"/>`).join("") + `<path class="kumas-cizgi" d="M-4 100 L260 100 M-4 130 L260 130"/>`;
  const k1 = () => [zemin, ip("M200 100 C210 70 214 46 196 36 C170 24 120 30 96 34", "ip"), igne(28, 40, -4, 90), ok("M150 14 C128 10 104 12 86 18", [86, 18, 170])].join("");
  const k2 = () => {
    // iğne gövdelerin altından geçer: üstteki gövde çizgileri iğnenin üstünde
    const ustGovde = [46, 102, 158].map((x) => ip(`M${x} 104 L${x} 128`, "es")).join("");
    return [zemin, ip("M200 100 C200 108 190 116 176 116 L124 116", "ip"), igne(40, 116, 0, 96), ustGovde, ok("M140 140 C110 146 80 146 50 140", [50, 140, 172])].join("");
  };
  const k3 = () => {
    const ustGovde = [74, 130].map((x) => ip(`M${x} 74 L${x} 98`, "es")).join("");
    return [zemin, ip("M200 100 C196 110 186 116 170 116 L40 116 C24 116 22 96 36 88 L150 88", "ip"), ustGovde, makas(170, 88, 180)].join("");
  };
  return [k1(), k2(), k3()];
};

// ---------- şiş ----------
// Şiş yerel koordinatta çizilir: uç (0,0), sap +x yönünde, kalınlık 10.
function sisYolu(uz) {
  return `M0 0 C0 -1.6 6 -4 20 -5 L${uz} -5 L${uz} 5 L20 5 C6 4 0 1.6 0 0 Z`;
}
/** Şiş: uç (x, y), sapın açısı a. tig() ile aynı yardımcıları döner (L, P, govde, yerel). */
function sis(x, y, a, uz = 360) {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  const L = (lx, ly) => [r1(x + lx * c - ly * s), r1(y + lx * s + ly * c)];
  const tr = `translate(${x} ${y}) rotate(${a})`;
  return {
    L,
    P: (lx, ly) => L(lx, ly).join(" "),
    govde: `<g transform="${tr}"><path class="tig" d="${sisYolu(uz)}"/><path class="tig-cizgi" d="M30 -1.8 L${uz} -1.8"/></g>`,
    yerel: (icerik) => `<g transform="${tr}">${icerik}</g>`,
  };
}
/** Sol şişteki ilmek (genel koordinat): şişin çevresinde dik bir halka; uca bakan sağ yarısı şişin önünde. */
function sisIlmek(x, y, tur = "es", { rx = 7, ry = 15, dy = 6, egim = 0 } = {}) {
  const cy = y + dy, e = egim ? ` transform="rotate(${egim} ${x} ${cy})"` : "";
  return {
    arka: `<g${e}><ellipse class="ipk" cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}"/><ellipse class="${tur}" cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}"/></g>`,
    on: `<g${e}>${ipKesik(`M${x} ${cy - ry} A${rx} ${ry} 0 0 1 ${x} ${cy + ry}`, tur)}</g>`,
  };
}
/** Örülmüş kumaş: düz yüzde V'ler, ters yüzde boncuklar. */
function orguKumas(x0, x1, y, xs, { ters = false } = {}) {
  let s = `<path class="kumas" d="M${x0} ${y} L${x1} ${y} L${x1} ${H + 4} L${x0} ${H + 4} Z"/>`;
  for (let r = 0; r < 6; r++) {
    const yy = y + 7 + r * 15;
    for (const x of xs) {
      if (x < x0 + 6 || x > x1 - 6) continue;
      s += ters
        ? `<path class="kumas-cizgi" d="M${x - 7} ${yy + 7} C${x - 6} ${yy} ${x + 6} ${yy} ${x + 7} ${yy + 7}"/>`
        : `<path class="kumas-cizgi" d="M${x - 7} ${yy} L${x} ${yy + 9} L${x + 7} ${yy}"/>`;
    }
  }
  return s;
}
// Ortak sahne: sol şiş yatay, ucu (150, 58); ilmekler 16..128; kumaş sol şişin altında.
const SOL_Y = 58, SOL_X = [16, 44, 72, 100, 128];
const solSis = () => sis(150, SOL_Y, 180);
const solIlmekler = (xs = SOL_X) => xs.map((x) => sisIlmek(x, SOL_Y));
const solKumas = (ters = false) => orguKumas(-4, 142, 72, [-12, ...SOL_X], { ters });

// Düz ilmek: sağ şişi önden arkaya sok, ipi sar, öne çek, eski ilmeği düşür.
T["duz-ilmek"] = () => {
  const yumakArka = ip("M134 70 C150 88 196 96 262 100", "ip");
  const k1 = () => {
    const L = solSis(), il = solIlmekler(), sag = sis(96, 30, 45);
    return [yumakArka, solKumas(), ...il.map((x) => x.arka), sag.govde, L.govde, ...il.map((x) => x.on),
      ok("M90 24 L74 8", [74, 8, -135])].join("");
  };
  const k2 = () => {
    const L = solSis(), il = solIlmekler(), sag = sis(96, 30, 45);
    const sar = sapIlmegi(sag, 16, "ip", 0, 12, 6);
    const yumak = ip(`M${sag.P(16, -12)} C140 26 176 44 196 70 C210 88 236 98 262 102`, "ip");
    return [yumak, solKumas(), ...il.map((x) => x.arka), sar.arka, sag.govde, sar.on, L.govde, ...il.map((x) => x.on),
      ok("M74 46 C66 30 74 14 94 10", [94, 10, -12])].join("");
  };
  const k3 = () => {
    const L = solSis(), il = solIlmekler(), sag = sis(108, 88, 32);
    const yeni = sapIlmegi(sag, 18, "ip", 0, 12, 6);
    const bacak = ip(`M262 98 C214 90 176 56 150 50 C136 48 130 54 128 62 C127 72 ${sag.P(22, -16)} ${sag.P(18, -12)}`, "ip");
    return [solKumas(), ...il.map((x) => x.arka), bacak, L.govde, ...il.map((x) => x.on), yeni.arka, sag.govde, yeni.on,
      ok("M86 92 C84 108 90 122 104 132", [104, 132, 40])].join("");
  };
  const k4 = () => {
    const xs = SOL_X.slice(0, 4);
    const L = solSis(), il = solIlmekler(xs), sag = sis(116, 92, 28);
    const yeni = sapIlmegi(sag, 22, "ip", 0, 12, 6);
    const eski = `<ellipse class="ipk" cx="134" cy="84" rx="11" ry="6"/><ellipse class="es" cx="134" cy="84" rx="11" ry="6"/>`;
    const bacak = ip(`M262 98 C220 92 184 84 156 84 C146 84 ${sag.P(24, -18)} ${sag.P(22, -12)}`, "ip");
    return [orguKumas(-4, 142, 72, [-12, ...SOL_X]), ...il.map((x) => x.arka), bacak, eski, L.govde, ...il.map((x) => x.on), yeni.arka, sag.govde, yeni.on,
      ok("M136 34 C150 38 158 50 154 64", [154, 64, 105])].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

// Ters ilmek: ip önde; sağ şişi sağdan sola, sol şişin önünden sok; ipi üstten sar; arkaya çek, eskisini düşür.
T["ters-ilmek"] = () => {
  const onIp = ip("M134 78 C138 102 172 114 262 120", "ip");
  const k1 = () => {
    const L = solSis(), il = solIlmekler(), sag = sis(96, 30, 45);
    return [solKumas(true), ...il.map((x) => x.arka), onIp, L.govde, sag.govde, ...il.map((x) => x.on),
      ok("M90 24 L74 8", [74, 8, -135])].join("");
  };
  const k2 = () => {
    const L = solSis(), il = solIlmekler(), sag = sis(96, 30, 45);
    const sar = sapIlmegi(sag, 16, "ip", 0, 12, 6);
    const yumak = ip(`M${sag.P(16, 12)} C108 64 124 88 150 104 C180 120 230 124 262 124`, "ip");
    return [solKumas(true), ...il.map((x) => x.arka), L.govde, sar.arka, sag.govde, sar.on, ...il.map((x) => x.on), yumak,
      ok("M134 26 C126 10 104 8 92 16", [92, 16, 150])].join("");
  };
  const k3 = () => {
    const xs = SOL_X.slice(0, 4);
    const L = solSis(), il = solIlmekler(xs), sag = sis(116, 92, 28);
    const yeni = sapIlmegi(sag, 22, "ip", 0, 12, 6);
    const eski = `<path class="ipk" d="M122 88 C124 78 144 78 146 88"/><path class="es" d="M122 88 C124 78 144 78 146 88"/>`;
    const onda = ip(`M${sag.P(22, 12)} C126 124 170 128 262 128`, "ip");
    return [orguKumas(-4, 142, 72, [-12, ...SOL_X], { ters: true }), ...il.map((x) => x.arka), L.govde, ...il.map((x) => x.on), eski, yeni.arka, sag.govde, yeni.on, onda,
      ok("M136 34 C150 38 158 50 154 64", [154, 64, 105])].join("");
  };
  return [k1(), k2(), k3()];
};

// İki ilmeği birlikte düz ör (eksiltme): iki ilmeğe birden sok, sar ve çek, ikisini birlikte düşür.
T["iki-birlikte"] = () => {
  const XS2 = [16, 44, 72, 112, 128];
  const yumakArka = ip("M134 70 C150 88 196 96 262 100", "ip");
  const k1 = () => {
    const L = solSis(), il = solIlmekler(XS2), sag = sis(96, 30, 45);
    return [yumakArka, solKumas(), ...il.map((x) => x.arka), sag.govde, L.govde, ...il.map((x) => x.on),
      ok("M90 24 L74 8", [74, 8, -135]), rozet(146, 30, 2)].join("");
  };
  const k2 = () => {
    const L = solSis(), il = solIlmekler(XS2), sag = sis(108, 88, 32);
    const yeni = sapIlmegi(sag, 18, "ip", 0, 12, 6);
    const bacak = ip(`M262 98 C214 90 180 52 156 42 C138 36 124 44 121 56 C119 68 ${sag.P(22, -16)} ${sag.P(18, -12)}`, "ip");
    return [solKumas(), ...il.map((x) => x.arka), bacak, L.govde, ...il.map((x) => x.on), yeni.arka, sag.govde, yeni.on,
      ok("M86 92 C84 108 90 122 104 132", [104, 132, 40])].join("");
  };
  const k3 = () => {
    const xs = XS2.slice(0, 3);
    const L = solSis(), il = solIlmekler(xs), sag = sis(116, 92, 28);
    const yeni = sapIlmegi(sag, 22, "ip", 0, 12, 6);
    const eski = [126, 140].map((x, i) => `<ellipse class="ipk" cx="${x}" cy="${84 - i * 2}" rx="9" ry="5.5" transform="rotate(${-14 + i * 8} ${x} ${84 - i * 2})"/><ellipse class="es" cx="${x}" cy="${84 - i * 2}" rx="9" ry="5.5" transform="rotate(${-14 + i * 8} ${x} ${84 - i * 2})"/>`).join("");
    const bacak = ip(`M262 98 C220 92 184 84 156 84 C146 84 ${sag.P(24, -18)} ${sag.P(22, -12)}`, "ip");
    return [orguKumas(-4, 142, 72, [-12, ...SOL_X]), ...il.map((x) => x.arka), bacak, eski, L.govde, ...il.map((x) => x.on), yeni.arka, sag.govde, yeni.on,
      ok("M120 34 C138 36 154 48 150 64", [150, 64, 105])].join("");
  };
  return [k1(), k2(), k3()];
};

// İlmek kapatma: 2 ilmek ör, sağdakini (ilk örüleni) ikincinin üstünden atla; 1 ilmek kalır, tekrarla; sonda ipi geçir.
T["ilmek-kapatma"] = () => {
  const SOLK = [8, 36, 64, 92];
  const L = () => sis(108, SOL_Y, 180);
  const solIl = () => SOLK.map((x) => sisIlmek(x, SOL_Y));
  const kumas = (zincirSayi = 0) => {
    let s = orguKumas(-4, 262, 76, [-12, ...SOLK, 156, 184, 212, 240]);
    for (let i = 0; i < zincirSayi; i++) {
      const x = 236 - i * 26;
      s += `<ellipse class="ipk" cx="${x}" cy="78" rx="13" ry="5.5"/><ellipse class="es" cx="${x}" cy="78" rx="13" ry="5.5"/>`;
    }
    return s;
  };
  const sag = () => sis(130, 52, 6);
  const yumak = (R, lx) => ip(`M${R.P(lx + 6, -12)} C${R.P(lx + 30, -26)} 236 30 262 26`, "ip");
  const k1 = () => {
    const R = sag(), a = sapIlmegi(R, 30, "ip", 0, 13, 6.5), b = sapIlmegi(R, 58, "ip", 0, 13, 6.5), sl = solIl();
    return [kumas(), yumak(R, 58), ...sl.map((x) => x.arka), L().govde, ...sl.map((x) => x.on), a.arka, b.arka, R.govde, a.on, b.on, rozet(...R.L(44, -30), 2)].join("");
  };
  const k2 = () => {
    const R = sag(), a = sapIlmegi(R, 30, "ip", 0, 13, 6.5), b = sapIlmegi(R, 62, "ip", -28, 18, 7), sl = solIl();
    return [kumas(), yumak(R, 62), ...sl.map((x) => x.arka), L().govde, ...sl.map((x) => x.on), a.arka, b.arka, R.govde, a.on, b.on,
      ok(`M${R.P(70, -26)} C${R.P(62, -52)} ${R.P(20, -54)} ${R.P(2, -22)}`, [...R.L(2, -22), 120])].join("");
  };
  const k3 = () => {
    const R = sag(), a = sapIlmegi(R, 30, "ip", 0, 13, 6.5), sl = solIl();
    const halka = `<ellipse class="ipk" cx="162" cy="76" rx="14" ry="5.5"/><ellipse class="es" cx="162" cy="76" rx="14" ry="5.5"/>`;
    return [kumas(3), halka, yumak(R, 30), ...sl.map((x) => x.arka), L().govde, ...sl.map((x) => x.on), a.arka, R.govde, a.on, rozet(...R.L(30, -30), 1)].join("");
  };
  const k4 = () => {
    const son = `<ellipse class="ipk" cx="150" cy="68" rx="9" ry="12"/><ellipse class="ip" cx="150" cy="68" rx="9" ry="12"/>`;
    const uc = ip("M150 80 C146 60 152 40 170 30 C190 20 210 22 226 30", "ip");
    return [kumas(4), son, uc, makas(196, 40, 200), ok("M206 58 C222 52 236 42 244 28", [244, 28, -60])].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

/** Parmak: (x0,y0) kök, (x1,y1) uç, kalınlık w; tırnak ucun üstünde. */
function parmak(x0, y0, x1, y1, w = 22) {
  const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, uz = r1(Math.hypot(x1 - x0, y1 - y0)), h = w / 2;
  return `<g transform="translate(${x0} ${y0}) rotate(${r1(a)})"><rect class="el" x="-${h}" y="-${h}" width="${r1(uz + h)}" height="${w}" rx="${h}"/><rect class="el-cizgi" x="${r1(uz - 13)}" y="${r1(-h + 4)}" width="11" height="${r1(w - 8)}" rx="4"/></g>`;
}

// İlmek atma (uzun kuyruk): sapan tutuşu; şişi başparmak ilmeğinin altından sok, işaret parmağındaki ipi yakala, geri çık, sık.
T["ilmek-atma"] = () => {
  const basparmak = parmak(54, 182, 68, 106, 26), isaret = parmak(208, 182, 188, 96, 24);
  // Başparmağın önünden geçen kuyruk ve işaret parmağının üstünden geçen yumak ipi; avuca inen uçlar parmakların arkasında.
  const avuc = ip("M58 124 C50 138 42 156 36 170", "ip") + ip("M198 104 C206 122 214 146 220 170", "ip");
  const basOn = (x, y) => ip(`M${x} ${y} C104 74 90 104 82 116 C76 124 64 126 56 120`, "ip");
  const isOn = (x, y) => ip(`M${x} ${y} C150 54 176 74 182 92 C186 100 194 104 200 100`, "ip");
  const ilmekler = (N, lxs, yeniLx = null) => {
    const il = lxs.map((lx) => sapIlmegi(N, lx, lx === yeniLx ? "ip" : "es", 0, 13, 6.5));
    return { arka: il.map((x) => x.arka).join(""), on: il.map((x) => x.on).join("") };
  };
  const k1 = () => {
    const N = sis(84, 32, -6), il = ilmekler(N, [40, 64, 88]);
    const [sx, sy] = N.L(38, 12);
    return [avuc, basparmak, isaret, il.arka, N.govde, il.on, basOn(sx, sy), isOn(sx + 2, sy)].join("");
  };
  const k2 = () => {
    const N = sis(66, 108, -52), il = ilmekler(N, [70, 94, 118]);
    const [sx, sy] = N.L(68, 12);
    const bas = ip(`M${sx} ${sy} C${sx - 6} ${sy + 22} 92 104 84 116 C78 124 64 126 56 120`, "ip");
    return [avuc, basparmak, isaret, il.arka, N.govde, il.on, bas, isOn(sx + 2, sy), ok("M40 128 C34 116 36 104 44 94", [44, 94, -55])].join("");
  };
  const k3 = () => {
    const N = sis(172, 80, -62), il = ilmekler(N, [44, 68]);
    const [sx, sy] = N.L(42, 12);
    const bas = ip(`M${sx} ${sy} C150 70 98 100 84 116 C78 124 64 126 56 120`, "ip");
    const is = ip(`M${sx + 2} ${sy} C168 66 180 74 183 88 C186 98 194 104 200 100`, "ip");
    return [avuc, basparmak, isaret, bas, is, il.arka, N.govde, il.on, ok("M150 92 C154 104 166 110 178 104", [178, 104, -20])].join("");
  };
  const k4 = () => {
    const N = sis(84, 32, -6), il = ilmekler(N, [40, 64, 88, 112], 40);
    const [sx, sy] = N.L(38, 12);
    return [avuc, basparmak, isaret, il.arka, N.govde, il.on, basOn(sx, sy), isOn(sx + 2, sy), ok("M40 96 C30 108 26 124 30 140", [30, 140, 95])].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

// ---------- nakış ----------
// Kumaş üstten görünür; mulina ince tüp (ip(..., " ince")), desen çizgisi kesik, delikler numaralı nokta.
const ince = (d, tur = "ip") => ip(d, tur, " ince");
const kumasZemin = () => {
  let s = `<path class="kumas" d="M-4 -4 L260 -4 L260 164 L-4 164 Z"/>`;
  for (let x = 8; x < W; x += 16) s += `<path class="dokuma" d="M${x} -4 L${x} 164"/>`;
  for (let y = 8; y < H; y += 16) s += `<path class="dokuma" d="M-4 ${y} L260 ${y}"/>`;
  return s;
};
const desen = (d) => `<path class="desen" d="${d}"/>`;
/** Delik: nokta ve yanında numara. */
const delik = (x, y, n, dx = 0, dy = -9) => `<circle class="nokta" cx="${x}" cy="${y}" r="2.6"/>` + (n != null ? `<text class="numara" x="${x + dx}" y="${y + dy}" text-anchor="middle">${n}</text>` : "");
/** Nakış iğnesi parçaları: kumaştan çıkan uç (uç (x,y), kumaşa doğru açı a) ve delikten göze uzanan gövde. */
function igneUc(x, y, a, uz = 14, kal = 5) {
  const h = kal / 2;
  return `<g transform="translate(${x} ${y}) rotate(${a})"><path class="igne" d="M0 0 C2 -${h} 7 -${h} ${uz} -${h} L${uz} ${h} C7 ${h} 2 ${h} 0 0 Z"/></g>`;
}
function igneSap(x, y, a, uz = 76, kal = 5) {
  const h = kal / 2;
  return `<g transform="translate(${x} ${y}) rotate(${a})"><path class="igne" d="M0 -${h} L${uz - 4} -${h} C${uz + 1} -${h} ${uz + 1} ${h} ${uz - 4} ${h} L0 ${h} Z"/><rect class="golge" x="${uz - 20}" y="-1.3" width="13" height="2.6" rx="1.3"/></g>`;
}
const nokta2 = (x0, y0, a, d) => [r1(x0 + d * Math.cos(rad(a))), r1(y0 + d * Math.sin(rad(a)))];

// Sap işi: tersten çık, 4 mm ileri batır, dikişin ortasından geri çık; iplik hep aynı tarafta.
T["sap-isi"] = () => {
  const Y = 80, L = 48, A = 28;
  const cizgi = desen(`M16 ${Y} L240 ${Y}`);
  const dikis = (x0) => ince(`M${x0} ${Y + 3} L${x0 + L} ${Y - 3}`);
  const dikisler = (n) => Array.from({ length: n }, (_, i) => dikis(A + i * (L / 2))).reverse().join("");
  const k1 = () => [kumasZemin(), cizgi, `<path class="alt-ip" d="M${A - 26} ${Y + 40} C${A - 14} ${Y + 30} ${A - 4} ${Y + 14} ${A} ${Y + 2}"/>`,
    ince(`M${A} ${Y} C${A + 14} ${Y - 30} 92 34 124 30`), igne(178, 18, 172, 60, 5), delik(A, Y, 1, -8, -8)].join("");
  const k2 = () => {
    const p2 = A + L, p3 = A + L / 2;
    return [kumasZemin(), cizgi, ince(`M${A} ${Y} C${A + 6} ${Y + 40} ${p2 + 40} ${Y + 42} ${p2 + 62} ${Y + 2}`),
      igneSap(p2, Y, 0, 76), igneUc(p3 - 14, Y, 0, 14), delik(A, Y, 1, -8, -8), delik(p2, Y, 2, 0, -9), delik(p3, Y, 3, 0, -9),
      ok(`M${p2 + 2} ${Y - 26} C${p2 - 8} ${Y - 34} ${p3 + 4} ${Y - 32} ${p3 - 4} ${Y - 20}`, [p3 - 4, Y - 20, 110])].join("");
  };
  const k3 = () => {
    const bas = A + L, son = A + L / 2 + L, p5 = bas + L / 2 + L / 2;
    return [kumasZemin(), cizgi, ince(`M${A + L / 2} ${Y + 3} C${A + 20} ${Y + 40} ${son + 46} ${Y + 44} ${son + 62} ${Y + 2}`),
      dikisler(2), igneSap(son + L / 2, Y, 0, 70), igneUc(bas - 14, Y, 0, 14), delik(son + L / 2, Y, null), delik(bas, Y, null),
      ok(`M${son + 24} ${Y - 24} C${son + 8} ${Y - 34} ${bas + 18} ${Y - 32} ${bas + 6} ${Y - 18}`, [bas + 6, Y - 18, 120])].join("");
  };
  const k4 = () => [kumasZemin(), cizgi, dikisler(8)].join("");
  return [k1(), k2(), k3(), k4()];
};

// Papatya işi (zincir yaprak): dipten çık, aynı delikten batır (halka kalsın), ucundan halkanın içinden çık, üstten küçük dikişle tuttur.
T["papatya-isi"] = () => {
  const B = [96, 126], U = [164, 44];
  const a = (Math.atan2(U[1] - B[1], U[0] - B[0]) * 180) / Math.PI; // dipten uca
  const halka = (gen = 22, uzat = 6) => {
    const [ux, uy] = nokta2(U[0], U[1], a, uzat);
    const n = rad(a + 90), m = (k, s) => [r1(B[0] + (ux - B[0]) * k + Math.cos(n) * s), r1(B[1] + (uy - B[1]) * k + Math.sin(n) * s)];
    const [p1, p2, p3, p4] = [m(0.35, -gen), m(0.9, -gen * 0.75), m(0.9, gen * 0.75), m(0.35, gen)];
    return ince(`M${B[0]} ${B[1]} C${p1.join(" ")} ${p2.join(" ")} ${ux} ${uy} C${p3.join(" ")} ${p4.join(" ")} ${B[0]} ${B[1]}`);
  };
  const tuttur = (gen = 7) => {
    const [ux, uy] = nokta2(U[0], U[1], a, 7);
    const n = rad(a + 90);
    return ince(`M${r1(ux - Math.cos(n) * gen)} ${r1(uy - Math.sin(n) * gen)} L${r1(ux + Math.cos(n) * gen)} ${r1(uy + Math.sin(n) * gen)}`);
  };
  const k1 = () => [kumasZemin(), halka(26, 10), igneSap(B[0], B[1], 150, 76), delik(B[0], B[1], 1, 12, 12),
    ok("M58 96 C66 104 76 112 86 118", [86, 118, 36])].join("");
  const k2 = () => {
    const [tx, ty] = nokta2(U[0], U[1], a, 58);
    return [kumasZemin(), halka(26, 12), ince(`M${U[0]} ${U[1]} C${U[0] + 12} ${U[1] - 4} ${tx - 30} ${ty + 20} ${tx - 6} ${ty + 4}`), igne(tx, ty, a + 180, 58, 5),
      delik(B[0], B[1], 1, 12, 12), delik(U[0], U[1], 2, -12, 4)].join("");
  };
  const k3 = () => [kumasZemin(), halka(20, 2), tuttur(), delik(B[0], B[1], null), ok("M206 74 C200 60 190 50 178 44", [178, 44, -150])].join("");
  const k4 = () => {
    const C = [128, 84];
    let s = kumasZemin();
    for (let i = 0; i < 5; i++) {
      const aci = -90 + i * 72, r0 = 8, r1_ = 44, n = rad(aci + 90), w = 12;
      const [bx, by] = nokta2(C[0], C[1], aci, r0), [ux, uy] = nokta2(C[0], C[1], aci, r1_);
      const m = (k, sgn) => [r1(bx + (ux - bx) * k + Math.cos(n) * w * sgn), r1(by + (uy - by) * k + Math.sin(n) * w * sgn)];
      s += ince(`M${bx} ${by} C${m(0.35, -1).join(" ")} ${m(0.95, -0.7).join(" ")} ${ux} ${uy} C${m(0.95, 0.7).join(" ")} ${m(0.35, 1).join(" ")} ${bx} ${by}`);
      const [tx, ty] = nokta2(C[0], C[1], aci, r1_ + 1);
      s += ince(`M${r1(tx - Math.cos(n) * 6)} ${r1(ty - Math.sin(n) * 6)} L${r1(tx + Math.cos(n) * 6)} ${r1(ty + Math.sin(n) * 6)}`);
    }
    return s;
  };
  return [k1(), k2(), k3(), k4()];
};

// Fransız düğümü: çık, ipliği iğneye 2 kez sar, çıktığın deliğin hemen yanına batır, yavaşça çek.
T["fransiz-dugumu"] = () => {
  const P = [104, 104];
  const sargi = (x, y, a) => [0, 8].map((d) => {
    const [cx, cy] = nokta2(x, y, a, d);
    return `<g transform="rotate(${r1(a)} ${cx} ${cy})"><ellipse class="ipk ince" cx="${cx}" cy="${cy}" rx="3.4" ry="7.5"/><ellipse class="ip ince" cx="${cx}" cy="${cy}" rx="3.4" ry="7.5"/></g>`;
  }).join("");
  const k1 = () => [kumasZemin(), `<path class="alt-ip" d="M${P[0] - 30} ${P[1] + 40} C${P[0] - 20} ${P[1] + 30} ${P[0] - 6} ${P[1] + 16} ${P[0]} ${P[1] + 2}"/>`,
    ince(`M${P[0]} ${P[1]} C${P[0] + 6} ${P[1] - 40} 150 40 176 34`), igne(218, 20, 168, 60, 5), delik(P[0], P[1], 1, -10, 4)].join("");
  const k2 = () => {
    const tip = [P[0] - 6, P[1] - 30];
    return [kumasZemin(), ince(`M${P[0]} ${P[1]} C${P[0] + 4} ${P[1] - 12} ${tip[0] + 16} ${tip[1] + 10} ${tip[0] + 18} ${tip[1] + 2}`),
      igne(tip[0], tip[1], 0, 84, 5), sargi(tip[0] + 18, tip[1], 0),
      ince(`M${tip[0] + 26} ${tip[1] + 4} C${tip[0] + 40} ${tip[1] + 30} 190 120 236 130`), delik(P[0], P[1], 1, -10, 4),
      ok(`M${tip[0] + 14} ${tip[1] - 18} C${tip[0] + 20} ${tip[1] - 26} ${tip[0] + 30} ${tip[1] - 24} ${tip[0] + 32} ${tip[1] - 14}`, [tip[0] + 32, tip[1] - 14, 80])].join("");
  };
  const k3 = () => {
    const h = [P[0] + 7, P[1] - 1], a = -64;
    const [sx, sy] = nokta2(h[0], h[1], a, 7);
    return [kumasZemin(), ince(`M${P[0]} ${P[1]} C${P[0] + 2} ${P[1] - 6} ${sx - 2} ${sy + 4} ${sx} ${sy}`), igneSap(h[0], h[1], a, 80), sargi(sx, sy, a),
      ince(`M${sx + 6} ${sy + 2} C${sx + 30} ${sy + 12} 190 120 236 130`), delik(P[0], P[1], 1, -10, 4),
      ok("M196 104 C206 110 216 118 226 128", [226, 128, 40])].join("");
  };
  const k4 = () => {
    const d = `<circle class="ipk" cx="${P[0] + 3}" cy="${P[1]}" r="8.5"/><circle class="ip" cx="${P[0] + 3}" cy="${P[1]}" r="8.5"/><path class="ipk ince kesik" d="M${P[0] - 3} ${P[1] - 2} C${P[0]} ${P[1] - 7} ${P[0] + 7} ${P[1] - 7} ${P[0] + 9} ${P[1] - 1}"/><path class="ip ince kesik" d="M${P[0] - 3} ${P[1] - 2} C${P[0]} ${P[1] - 7} ${P[0] + 7} ${P[1] - 7} ${P[0] + 9} ${P[1] - 1}"/>`;
    return [kumasZemin(), d, `<path class="alt-ip" d="M${P[0] + 10} ${P[1] + 8} C${P[0] + 30} ${P[1] + 28} ${P[0] + 70} ${P[1] + 40} ${P[0] + 110} ${P[1] + 44}"/>`,
      ok(`M${P[0] + 40} ${P[1] + 20} C${P[0] + 56} ${P[1] + 30} ${P[0] + 76} ${P[1] + 36} ${P[0] + 96} ${P[1] + 36}`, [P[0] + 96, P[1] + 36, 0])].join("");
  };
  return [k1(), k2(), k3(), k4()];
};

// Saten işi: kenardan çık, karşı kenara batır; yan yana, aynı açıyla, boşluksuz doldur.
T["saten-isi"] = () => {
  const A = [52, 124], B = [208, 40];
  const ax = B[0] - A[0], ay = B[1] - A[1], uz = Math.hypot(ax, ay), d = [ax / uz, ay / uz], n = [-d[1], d[0]];
  const kenar = (t, s) => { const w = 30 * Math.sin(Math.PI * t) ** 0.8; return [r1(A[0] + ax * t + n[0] * w * s), r1(A[1] + ay * t + n[1] * w * s)]; };
  let yol = `M${A[0]} ${A[1]}`;
  for (let i = 1; i <= 24; i++) yol += ` L${kenar(i / 24, 1).join(" ")}`;
  for (let i = 23; i >= 0; i--) yol += ` L${kenar(i / 24, -1).join(" ")}`;
  const sekil = desen(yol + " Z");
  const dikis = (t) => { const [x0, y0] = kenar(t, -1), [x1, y1] = kenar(t, 1); return ince(`M${x0} ${y0} L${x1} ${y1}`); };
  const k1 = () => {
    const [x0, y0] = kenar(0.5, -1), [x1, y1] = kenar(0.5, 1);
    return [kumasZemin(), sekil, dikis(0.5), delik(x0, y0, 1, 10, 10), delik(x1, y1, 2, -10, -4)].join("");
  };
  const k2 = () => {
    const [x1, y1] = kenar(0.5, 1), [x3, y3] = kenar(0.56, -1), [x4, y4] = kenar(0.56, 1);
    return [kumasZemin(), sekil, `<path class="alt-ip" d="M${x1} ${y1} C${x1 + 30} ${y1 + 10} ${x3 + 34} ${y3 + 26} ${x3 + 3} ${y3 + 3}"/>`, dikis(0.5), dikis(0.56),
      delik(x3, y3, 3, -10, 2), delik(x4, y4, 4, 10, 10), ok(`M${x1 + 16} ${y1 + 4} C${x1 + 46} ${y1 - 8} ${x3 + 50} ${y3 + 12} ${x3 + 16} ${y3 + 2}`, [x3 + 16, y3 + 2, -170])].join("");
  };
  const k3 = () => {
    let s = kumasZemin() + sekil;
    for (let t = 0.05; t < 0.96; t += 0.034) s += dikis(t);
    return s;
  };
  return [k1(), k2(), k3()];
};

// Kasnağa germe: vidayı gevşet, iç halka kumaşın altına, dış halka üstüne, kenarlardan çekerek vidayı sık.
T["kasnak-germe"] = () => {
  const halka = (x, y, r) => `<circle class="kasnak-k" cx="${x}" cy="${y}" r="${r}"/><circle class="kasnak" cx="${x}" cy="${y}" r="${r}"/>`;
  const vida = (x, y) => `<rect class="tig" x="${x - 9}" y="${y - 12}" width="7" height="13" rx="2"/><rect class="tig" x="${x + 2}" y="${y - 12}" width="7" height="13" rx="2"/><path class="tig-cizgi" d="M${x - 14} ${y - 6} L${x + 14} ${y - 6}"/><circle class="tig" cx="${x + 17}" cy="${y - 6}" r="4"/>`;
  const kumasKare = (x0, y0, x1, y1) => {
    let s = `<path class="kumas" d="M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z"/>`;
    for (let x = x0 + 12; x < x1; x += 16) s += `<path class="dokuma" d="M${x} ${y0 + 1} L${x} ${y1 - 1}"/>`;
    for (let y = y0 + 12; y < y1; y += 16) s += `<path class="dokuma" d="M${x0 + 1} ${y} L${x1 - 1} ${y}"/>`;
    return s;
  };
  const k1 = () => [halka(70, 88, 44), halka(186, 90, 50), vida(186, 40), ok("M214 18 C226 22 230 34 224 44", [224, 44, 115])].join("");
  const k2 = () => [`<circle class="desen-koyu" cx="128" cy="98" r="48"/>`, kumasKare(44, 26, 212, 162), `<circle class="desen-koyu" cx="128" cy="98" r="48"/>`,
    halka(128, 70, 54), vida(128, 16), ok("M200 50 L200 82", [200, 82, 90]), ok("M56 50 L56 82", [56, 82, 90])].join("");
  const k3 = () => [kumasKare(38, 18, 218, 162), halka(128, 90, 54), vida(128, 36),
    ok("M46 90 L22 90", [22, 90, 180]), ok("M210 90 L234 90", [234, 90, 0]),
    ok("M152 12 C162 14 168 22 166 30", [166, 30, 100])].join("");
  return [k1(), k2(), k3()];
};

// ---------- düğüm ----------
// Kumihimo: 8 ip dört çift; alt çiftin sağ ipi üste sağa, üst çiftin sol ipi alta sola; çeyrek tur çevir.
T.kumihimo = () => {
  const C = [128, 84], R = 66, Y = 360 / 32;
  const disk = (don = 0) => {
    let s = `<circle class="disk" cx="${C[0]}" cy="${C[1]}" r="${R}"/><circle class="delik-ic" cx="${C[0]}" cy="${C[1]}" r="11"/>`;
    for (let i = 0; i < 32; i++) {
      const a = rad(-90 + i * Y + don);
      s += `<path class="disk-cizgi" d="M${r1(C[0] + Math.cos(a) * (R - 9))} ${r1(C[1] + Math.sin(a) * (R - 9))} L${r1(C[0] + Math.cos(a) * R)} ${r1(C[1] + Math.sin(a) * R)}"/>`;
    }
    const [nx, ny] = nokta2(C[0], C[1], -90 + don, R - 18);
    return s + `<circle class="nokta" cx="${nx}" cy="${ny}" r="3.4"/>`;
  };
  const ip8 = (acilar, vurgu = []) => acilar.map((a, i) => {
    const [x, y] = nokta2(C[0], C[1], a, R - 3), [x0, y0] = nokta2(C[0], C[1], a, 9);
    return ince(`M${x0} ${y0} L${x} ${y}`, vurgu.includes(i) ? "ip" : "es");
  }).join("");
  const bas = [-90 - Y / 2, -90 + Y / 2, -Y / 2, Y / 2, 90 - Y / 2, 90 + Y / 2, 180 - Y / 2, 180 + Y / 2];
  const k1 = () => disk() + ip8(bas, [0, 1, 4, 5]);
  const k2 = () => {
    const a = [...bas]; a[4] = -90 + Y / 2 + Y;
    const [x0, y0] = nokta2(C[0], C[1], 90 - Y / 2, R + 4), [x1, y1] = nokta2(C[0], C[1], -90 + Y * 1.5, R + 6);
    return disk() + ip8(a, [0, 1, 4, 5]) + ok(`M${x0 + 6} ${y0} C${x0 + 86} ${y0 - 30} ${x1 + 80} ${y1 + 30} ${x1 + 6} ${y1}`, [x1 + 6, y1, -150]);
  };
  const k3 = () => {
    const a = [...bas]; a[4] = -90 + Y / 2 + Y; a[0] = 90 + Y / 2 + Y;
    const [x0, y0] = nokta2(C[0], C[1], -90 - Y / 2, R + 4), [x1, y1] = nokta2(C[0], C[1], 90 + Y * 1.5, R + 6);
    return disk() + ip8(a, [0, 1, 4, 5]) + ok(`M${x0 - 6} ${y0} C${x0 - 86} ${y0 + 30} ${x1 - 80} ${y1 - 30} ${x1 - 6} ${y1}`, [x1 - 6, y1, 30]);
  };
  const k4 = () => {
    const a = [...bas]; a[4] = -90 + Y / 2 + Y; a[0] = 90 + Y / 2 + Y;
    const don = -90;
    return disk(don) + ip8(a.map((x) => x + don), [0, 1, 4, 5]) + ok(`M${C[0] + 50} ${C[1] - 70} C${C[0] + 20} ${C[1] - 84} ${C[0] - 26} ${C[1] - 84} ${C[0] - 52} ${C[1] - 68}`, [C[0] - 52, C[1] - 68, 150]);
  };
  return [k1(), k2(), k3(), k4()];
};

// İleri düğüm (arkadaşlık bilekliği): çalışan ip "4" biçiminde üstten, alttan dolanıp ilmekten çıkar, yukarı çekip sık; iki kez.
T["ileri-dugum"] = () => {
  const X1 = 92, X2 = 140, X3 = 196, UST = 20;
  const sabit = (x, tur = "es", y0 = UST) => ince(`M${x} ${y0} L${x} 170`, tur);
  const bag = `<rect class="tig" x="64" y="4" width="160" height="16" rx="5"/>` + ince(`M${X3} ${UST} L${X3} 170`, "es");
  const k1 = () => bag + sabit(X2) + ince(`M${X1} ${UST} C${X1} 50 ${X2 + 30} 52 ${X2 + 26} 76 C${X2 + 22} 96 ${X1 + 6} 96 ${X1 - 6} 120 L${X1 - 12} 168`, "ip")
    + ince(`M${X1} ${UST} C${X1} 50 ${X2 + 30} 52 ${X2 + 26} 76`, "ip") + ok("M70 58 C86 46 110 42 130 46", [130, 46, 10]);
  const k2 = () => {
    const alt = ince(`M${X2 + 26} 76 C${X2 + 18} 96 ${X2 - 30} 100 ${X1 + 8} 96`, "ip");
    return bag + ince(`M${X1} ${UST} C${X1} 50 ${X2 + 30} 52 ${X2 + 26} 76`, "ip") + alt + sabit(X2)
      + ince(`M${X1 + 8} 96 C${X1 + 40} 88 ${X2 - 18} 70 ${X2 - 6} 62 C${X2 + 2} 56 ${X2 + 24} 72 ${X2 + 30} 120 L${X2 + 34} 168`, "ip")
      + ok("M206 120 C214 106 214 90 206 78", [206, 78, -100]);
  };
  const dugum = (y, ust = false) => `<g transform="rotate(-24 ${X2} ${y})"><ellipse class="ipk" cx="${X2}" cy="${y}" rx="13" ry="7"/><ellipse class="ip" cx="${X2}" cy="${y}" rx="13" ry="7"/></g>`;
  const k3 = () => bag + sabit(X2) + ince(`M${X1} ${UST} C${X1} 26 ${X2 - 16} 26 ${X2 - 8} 30`, "ip") + dugum(34) + ince(`M${X2 + 10} 38 C${X2 + 20} 60 ${X2 + 26} 100 ${X2 + 30} 168`, "ip")
    + ok("M204 120 C206 96 204 72 196 50", [196, 50, -105]);
  const k4 = () => bag + sabit(X2) + ince(`M${X1} ${UST} C${X1} 26 ${X2 - 16} 26 ${X2 - 8} 30`, "ip") + dugum(34) + dugum(50) + ince(`M${X2 + 10} 54 C${X2 + 24} 64 ${X2 + 40} 74 ${X2 + 46} 168`, "ip")
    ;
  return [k1(), k2(), k3(), k4()];
};

// ---------- yazdırma ----------
const teknikler = JSON.parse(readFileSync(new URL("../../web/teknikler.json", import.meta.url), "utf8")).teknikler;
mkdirSync(CIKTI, { recursive: true });
let n = 0;
for (const tk of teknikler) {
  const ciz = T[tk.id];
  if (!ciz) continue;
  const kareler = ciz();
  if (kareler.length !== tk.kareler.length) throw new Error(`${tk.id}: ${kareler.length} kare çizildi, teknikler.json'da ${tk.kareler.length}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="teknik-svg">${kareler.map((k, i) => `<g class="kare" data-k="${i}">${k}</g>`).join("")}</svg>\n`;
  writeFileSync(CIKTI + tk.id + ".svg", svg);
  n++;
}
console.log(`${n} teknik çizildi → ${CIKTI}`);
