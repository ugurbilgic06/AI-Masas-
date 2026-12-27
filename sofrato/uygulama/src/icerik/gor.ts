// Gördüğünü pişir: yazının içindeki ilk bağlantıyı ve platformunu bulur (ekrandaki ipucu için; asıl denetim sunucuda).

export type Platform = "tiktok" | "youtube" | "instagram" | "web";
export type Bulunan = { url: string; ham: string; platform: Platform; alan: string };

const PLATFORM_ADI: Record<Platform, string> = { tiktok: "TikTok", youtube: "YouTube", instagram: "Instagram", web: "" };

/** Platformun görünen adı; tarif sitesi için boş (alan adı gösterilir). */
export const platformAdi = (p: string): string => PLATFORM_ADI[p as Platform] ?? "";

/** Yazıdaki ilk http(s) bağlantısı. "www." ile başlayan ve şemasız yapıştırılan adres de kabul edilir. */
export function baglantiBul(yazi: string): Bulunan | null {
  const y = String(yazi || "");
  const m = y.match(/https?:\/\/[^\s<>"'«»“”]+/i) || y.match(/(?:^|\s)((?:www\.|m\.|vm\.|vt\.)?(?:tiktok\.com|youtube\.com|youtu\.be|instagram\.com)\/[^\s<>"'«»“”]+)/i);
  if (!m) return null;
  const ham = (m[1] ?? m[0]).trim();
  // Cümle sonundaki noktalama bağlantıya dahil değildir.
  const temiz = ham.replace(/[),.;:!?…]+$/, "");
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(temiz) ? temiz : "https://" + temiz);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (!host.includes(".")) return null;
  const kok = host.replace(/^(www|m|mobile|music|vm|vt)\./, "");
  const platform: Platform =
    kok === "tiktok.com" || kok.endsWith(".tiktok.com") ? "tiktok" : kok === "youtu.be" || kok === "youtube.com" ? "youtube" : kok === "instagram.com" || kok === "instagr.am" ? "instagram" : "web";
  return { url: u.href, ham, platform, alan: host.replace(/^www\./, "") };
}
