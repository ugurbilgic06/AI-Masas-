// Kimliksiz günlük açılış sayacı (Vardan paneli: günlük ve yeni kullanıcı sayısı). Uygulama, Türkiye gününe göre günde
// en çok bir kez sunucuya platformunu ve ilk açılış olup olmadığını bildirir. İstekte cihaz kimliği ya da başka bir kimlik
// yoktur; sunucu yalnız gün ve platform başına toplam tutar (gizlilik metninde "Günlük açılış sayısı").

import { API, PLATFORM } from "./ortam";
import { acilisOku, acilisYaz, adimlariOku, adimlariYaz } from "./depo";

/** Türkiye günü (UTC+3, yaz saati yok): panel günleri bununla sayılır, telefonun saat dilimi ne olursa olsun. */
export const trGunu = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);

let gidiyor = false;

/** Bugün henüz bildirilmediyse bir kez bildirir. Ağ yoksa ya da sunucu olumlu yanıt vermezse gün yazılmaz: bir sonraki
 *  açılışta ya da uygulamaya dönüşte yeniden denenir. Gönderildiyse true. */
export async function acilisBildir(simdi = Date.now()): Promise<boolean> {
  const k = acilisOku();
  const gun = trGunu(simdi);
  if (k.gun === gun || gidiyor) return false;
  gidiyor = true;
  try {
    const r = await fetch(`${API}/api/acilis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p: PLATFORM, ilk: !!k.ilk }),
    });
    if (!r.ok) return false;
    acilisYaz({ gun });
    return true;
  } catch {
    return false;
  } finally {
    gidiyor = false;
  }
}

// Kimliksiz adım sayacı: aşağıdaki adımların her biri kurulum başına bir kez {platform, adım} olarak bildirilir; istekte kimlik
// yoktur. Yalnız sunucu "adim_say" derse çalışır: kapalıyken hiçbir şey ne gönderilir ne işaretlenir.
export type Adim =
  | "basla" | "riza" | "secim" | "izin" | "izin_yok" | "baglanamadi" | "sure_bitti"
  | "odeme_ekrani" | "teklif" | "urun_yok" | "satin_al" | "magaza" | "vazgec" | "alim_hata";

/** Sunucunun ayarı; null: henüz öğrenilmedi, o ana dek geçilen adımlar yalnız bellekte bekler. */
let adimAcik: boolean | null = null;
const bekleyen = new Set<Adim>();
const yolda = new Set<string>();

/** /api/durum her geldiğinde çağrılır; açıksa bekleyen ve daha önce gönderilememiş adımlar gider. */
export function adimAyari(acik: boolean) {
  adimAcik = acik;
  if (acik) {
    for (const a of bekleyen) adimBildir(a);
    for (const [a, gitti] of Object.entries(adimlariOku())) if (!gitti) void adimGonder(a);
  }
  bekleyen.clear();
}

export function adimBildir(a: Adim) {
  if (adimAcik === null) bekleyen.add(a);
  if (!adimAcik) return;
  const k = adimlariOku();
  if (a in k) return;
  adimlariYaz({ ...k, [a]: 0 });
  void adimGonder(a);
}

async function adimGonder(a: string) {
  if (yolda.has(a)) return;
  yolda.add(a);
  try {
    const r = await fetch(`${API}/api/acilis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p: PLATFORM, a }),
    });
    if (r.ok) adimlariYaz({ ...adimlariOku(), [a]: 1 });
  } catch {
    // Ağ yok: işaret 0 kalır, sonraki açılışta yeniden denenir.
  } finally {
    yolda.delete(a);
  }
}

/** Biten pişirmenin ya da sohbetin adımı: izin yok, süre bitti ya da şefe hiç bağlanılamadı. */
export function bitisBildir(kod: string, baglandi = false) {
  if (kod === "izin") adimBildir("izin_yok");
  else if (kod === "kota") adimBildir("sure_bitti");
  else if (!baglandi && ["baglanti", "yogun", "sunucu", "anahtar_yok"].includes(kod)) adimBildir("baglanamadi");
}
