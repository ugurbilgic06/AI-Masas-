// Kimliksiz günlük açılış sayacı (Vardan paneli: günlük ve yeni kullanıcı sayısı). Uygulama, Türkiye gününe göre günde
// en çok bir kez sunucuya platformunu ve ilk açılış olup olmadığını bildirir. İstekte cihaz kimliği ya da başka bir kimlik
// yoktur; sunucu yalnız gün ve platform başına toplam tutar (gizlilik metninde "Günlük açılış sayısı").

import { API, PLATFORM } from "./ortam";
import { acilisOku, acilisYaz } from "./depo";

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
