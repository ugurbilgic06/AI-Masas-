// Pişirme defteri, unvan ve rozetler. Saf işlevler: defter yalnız telefonda durur, sunucuya bir şey gitmez.

import { m, t } from "../dil/dil";
import { bitenDersler, OKUL_DERSLERI } from "./okul";

export type DefterKaynagi = "plan" | "dolap" | "desen";

export type DefterKaydi = {
  id: string;
  /** Tarif kimliği (katalog, kendi tarifin ya da serbest pişirme). */
  tarif: string;
  /** Pişirildiği andaki başlık: tarif sonradan silinse ya da dil değişse de defterde görünür. */
  baslik: string;
  /** Tarifin ana ve ek rafları (rozetler için). */
  raflar?: string[];
  /** Pişirmenin bittiği an (ms). */
  zaman: number;
  /** Şefle geçen süre (dk); şefsiz pişirmede 0. */
  dk: number;
  kaynak?: DefterKaynagi;
  /** 1-5 */
  puan?: number;
  not?: string;
  /** Fotoğrafı var (telefonda, kaydın kimliğiyle saklanır). */
  foto?: boolean;
};

export const EN_COK_KAYIT = 500;
export const NOT_SINIRI = 500;

/** Yerel takvim günü (YYYY-AA-GG). */
export function gunAnahtari(z: number | Date): string {
  const d = new Date(z);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Bir önceki takvim günü (yaz saati geçişlerinde de doğru: öğlen üzerinden sayılır). */
function oncekiGun(anahtar: string): string {
  const [y, a, g] = anahtar.split("-").map(Number);
  return gunAnahtari(new Date(y, a - 1, g - 1, 12));
}

export type DefterOzeti = {
  /** Pişirilen tabak sayısı (kayıt sayısı). */
  tabak: number;
  /** Farklı tarif sayısı (serbest pişirme hariç). */
  farkli: number;
  /** Şefle toplam dakika. */
  dk: number;
  /** Bugün ya da dün biten, art arda pişirilen gün sayısı. */
  seri: number;
  enUzunSeri: number;
  /** Raf başına tabak. */
  raf: Record<string, number>;
  /** Pişirilen farklı raf sayısı. */
  rafSayisi: number;
  kaynak: Record<DefterKaynagi, number>;
  /** Bitirilen farklı Şef okulu dersi. */
  okul: number;
};

export function defterOzeti(k: DefterKaydi[], simdi = Date.now()): DefterOzeti {
  const raf: Record<string, number> = {};
  const kaynak: Record<DefterKaynagi, number> = { plan: 0, dolap: 0, desen: 0 };
  const tarifler = new Set<string>();
  const gunler = new Set<string>();
  let dk = 0;
  for (const x of k) {
    dk += Math.max(0, x.dk || 0);
    if (x.tarif !== "serbest") tarifler.add(x.tarif);
    gunler.add(gunAnahtari(x.zaman));
    for (const r of new Set(x.raflar ?? [])) raf[r] = (raf[r] ?? 0) + 1;
    if (x.kaynak) kaynak[x.kaynak] += 1;
  }
  // En uzun seri: sıralı günlerde art arda gelenler.
  let enUzunSeri = 0;
  for (const g of gunler) {
    if (gunler.has(oncekiGun(g))) continue; // serinin başı değil
    let n = 1;
    let son = g;
    for (;;) {
      const [y, a, d] = son.split("-").map(Number);
      const sonraki = gunAnahtari(new Date(y, a - 1, d + 1, 12));
      if (!gunler.has(sonraki)) break;
      n += 1;
      son = sonraki;
    }
    enUzunSeri = Math.max(enUzunSeri, n);
  }
  // Şimdiki seri: bugün pişirilmediyse dünden geriye sayılır (seri gün bitene dek kırılmaz).
  let seri = 0;
  let g = gunAnahtari(simdi);
  if (!gunler.has(g)) g = oncekiGun(g);
  while (gunler.has(g)) {
    seri += 1;
    g = oncekiGun(g);
  }
  return { tabak: k.length, farkli: tarifler.size, dk, seri, enUzunSeri, raf, rafSayisi: Object.keys(raf).length, kaynak, okul: bitenDersler(tarifler) };
}

// ---------- unvan ----------
export const UNVANLAR = [m("Çırak"), m("Kalfa"), m("Usta")] as const;
export type Unvan = (typeof UNVANLAR)[number];

const KALFA_TABAK = 5;
const USTA_TABAK = 20;
const USTA_RAF = 4;

export type UnvanDurumu = {
  ad: Unvan;
  sonraki: Unvan | null;
  /** Sonraki unvana ne kaldığı (ekranda yazılır); son unvanda boş. */
  kalan: string;
  /** 0-1: sonraki unvana ilerleme. */
  oran: number;
};

export function unvan(o: DefterOzeti): UnvanDurumu {
  if (o.tabak < KALFA_TABAK)
    return { ad: "Çırak", sonraki: "Kalfa", kalan: t("Kalfa olmana {0} tabak kaldı.", KALFA_TABAK - o.tabak), oran: o.tabak / KALFA_TABAK };
  if (o.tabak < USTA_TABAK || o.rafSayisi < USTA_RAF) {
    const tabakOran = Math.min(1, (o.tabak - KALFA_TABAK) / (USTA_TABAK - KALFA_TABAK));
    const rafOran = Math.min(1, o.rafSayisi / USTA_RAF);
    const kalan =
      o.tabak < USTA_TABAK
        ? t("Usta olmana {0} tabak kaldı.", USTA_TABAK - o.tabak)
        : t("Usta olmana {0} kategori daha kaldı.", USTA_RAF - o.rafSayisi);
    return { ad: "Kalfa", sonraki: "Usta", kalan, oran: (tabakOran * 3 + rafOran) / 4 };
  }
  return { ad: "Usta", sonraki: null, kalan: "", oran: 1 };
}

// ---------- rozetler ----------
/** Rozet simgeleri (Simge bileşenindeki adlar). */
export type RozetSimgesi = "tabak" | "alev" | "gunes" | "kasik" | "hamur" | "dunya" | "yildiz" | "kategori" | "dolap" | "kalem" | "takvim" | "saat" | "sef" | "rozet";

export type Rozet = {
  id: string;
  ad: string;
  aciklama: string;
  simge: RozetSimgesi;
  hedef: number;
  deger: (o: DefterOzeti) => number;
};

const rafSay = (r: string) => (o: DefterOzeti) => o.raf[r] ?? 0;

export const ROZETLER: Rozet[] = [
  { id: "ilk", ad: t("İlk tabak"), aciklama: t("İlk yemeğini bitir."), simge: "tabak", hedef: 1, deger: (o) => o.tabak },
  { id: "bes", ad: t("Beş tabak"), aciklama: t("Beş yemek pişir."), simge: "tabak", hedef: 5, deger: (o) => o.tabak },
  { id: "yirmibes", ad: t("Yirmi beş tabak"), aciklama: t("Yirmi beş yemek pişir."), simge: "tabak", hedef: 25, deger: (o) => o.tabak },
  { id: "seri", ad: t("Üç gün üst üste"), aciklama: t("Üç gün art arda yemek pişir."), simge: "alev", hedef: 3, deger: (o) => o.enUzunSeri },
  { id: "kahvalti", ad: t("Kahvaltı sofrası"), aciklama: t("Üç kahvaltılık pişir."), simge: "gunes", hedef: 3, deger: rafSay("kahvalti") },
  { id: "tatli", ad: t("Tatlı eli"), aciklama: t("Üç tatlı pişir."), simge: "kasik", hedef: 3, deger: rafSay("tatli") },
  { id: "hamur", ad: t("Hamur eli"), aciklama: t("Üç hamur işi ya da fırın tarifi pişir."), simge: "hamur", hedef: 3, deger: rafSay("hamur") },
  { id: "dunya", ad: t("Dünya turu"), aciklama: t("Dünya mutfaklarından üç tarif pişir."), simge: "dunya", hedef: 3, deger: rafSay("dunya") },
  { id: "fine", ad: t("Tabak sanatı"), aciklama: t("Bir fine dining tarifi pişir."), simge: "yildiz", hedef: 1, deger: rafSay("fine") },
  { id: "cesit", ad: t("Çok yönlü"), aciklama: t("Beş farklı kategoriden pişir."), simge: "kategori", hedef: 5, deger: (o) => o.rafSayisi },
  { id: "dolap", ad: t("Dolap kahramanı"), aciklama: t("Şefin dolabına göre önerdiği bir yemeği pişir."), simge: "dolap", hedef: 1, deger: (o) => o.kaynak.dolap },
  { id: "kendi", ad: t("Kendi tarifin"), aciklama: t("Kendi tarifini şefle pişir."), simge: "kalem", hedef: 1, deger: (o) => o.kaynak.desen },
  { id: "plan", ad: t("Plana sadık"), aciklama: t("Haftalık menünden beş yemek pişir."), simge: "takvim", hedef: 5, deger: (o) => o.kaynak.plan },
  { id: "saat", ad: t("Şefle bir saat"), aciklama: t("Şefle toplam 60 dakika pişir."), simge: "saat", hedef: 60, deger: (o) => o.dk },
  { id: "ilk-ders", ad: t("İlk ders"), aciklama: t("Şef okulunda bir dersi bitir."), simge: "sef", hedef: 1, deger: (o) => o.okul },
  { id: "mezun", ad: t("Şef okulu mezunu"), aciklama: t("Şef okulundaki bütün dersleri bitir."), simge: "rozet", hedef: OKUL_DERSLERI.length, deger: (o) => o.okul },
];

export type RozetDurumu = { rozet: Rozet; deger: number; kazanildi: boolean; oran: number };

export function rozetDurumlari(o: DefterOzeti): RozetDurumu[] {
  return ROZETLER.map((r) => {
    const deger = Math.min(r.hedef, Math.max(0, r.deger(o)));
    return { rozet: r, deger, kazanildi: deger >= r.hedef, oran: deger / r.hedef };
  });
}

/** Kazanılmış rozetlerin kimlikleri. */
export const kazanilanlar = (o: DefterOzeti): string[] => rozetDurumlari(o).filter((r) => r.kazanildi).map((r) => r.rozet.id);

/** Yeni kayıtla kazanılan rozetler (önce kazanılmamış, şimdi kazanılmış). */
export function yeniRozetler(once: DefterOzeti, sonra: DefterOzeti): Rozet[] {
  const eski = new Set(kazanilanlar(once));
  return rozetDurumlari(sonra)
    .filter((r) => r.kazanildi && !eski.has(r.rozet.id))
    .map((r) => r.rozet);
}

/** Kayıt listesini aya göre gruplar (en yeni başta). */
export function aylaraBol(k: DefterKaydi[]): { ay: string; kayitlar: DefterKaydi[] }[] {
  const sirali = [...k].sort((a, b) => b.zaman - a.zaman);
  const gruplar: { ay: string; kayitlar: DefterKaydi[] }[] = [];
  for (const x of sirali) {
    const d = new Date(x.zaman);
    const ay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const son = gruplar[gruplar.length - 1];
    if (son?.ay === ay) son.kayitlar.push(x);
    else gruplar.push({ ay, kayitlar: [x] });
  }
  return gruplar;
}

/** Kayıttan gelen ham defteri temizler (bozuk kayıtlar atlanır). */
export function defterTemizle(ham: unknown): DefterKaydi[] {
  if (!Array.isArray(ham)) return [];
  const out: DefterKaydi[] = [];
  for (const x of ham) {
    if (!x || typeof x !== "object") continue;
    const k = x as Partial<DefterKaydi>;
    if (typeof k.id !== "string" || typeof k.tarif !== "string" || typeof k.zaman !== "number" || !Number.isFinite(k.zaman)) continue;
    out.push({
      id: k.id,
      tarif: k.tarif,
      baslik: typeof k.baslik === "string" ? k.baslik.slice(0, 120) : "",
      raflar: Array.isArray(k.raflar) ? k.raflar.filter((r): r is string => typeof r === "string").slice(0, 6) : [],
      zaman: k.zaman,
      dk: typeof k.dk === "number" && k.dk > 0 ? Math.round(k.dk) : 0,
      ...(k.kaynak === "plan" || k.kaynak === "dolap" || k.kaynak === "desen" ? { kaynak: k.kaynak } : {}),
      ...(typeof k.puan === "number" && k.puan >= 1 && k.puan <= 5 ? { puan: Math.round(k.puan) } : {}),
      ...(typeof k.not === "string" && k.not.trim() ? { not: k.not.slice(0, NOT_SINIRI) } : {}),
      ...(k.foto ? { foto: true } : {}),
    });
  }
  return out.slice(0, EN_COK_KAYIT);
}
