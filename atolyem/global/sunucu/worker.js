// My Workshop sitesi (myworkshop.si): Atölyem'in İngilizce yüzünün tanıtım ve yasal sayfaları.
// Alan adı myworkshop.si (Mirac 21 Ara 2026). Eski adres willow.vardan.systems ve www.myworkshop.si, yol ve sorgu
// korunarak köke kalıcı (301) yönlenir: uygulamadaki ve mağazadaki eski bağlantılar kırılmaz.
// Dosyalar Atölyem sitesindeki gibi depodaki daldan (raw.githubusercontent) okunur: içerik değişikliği push ile yayına girer,
// bu dosya yalnız yönlendirme ve başlıklar değişince yeniden yüklenir. Uygulamanın API'si atolyem.vardan.systems'ta kalır.
const KAYNAK = "https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-/refs/heads/claude/project-thread-bl9i9y/atolyem/global/site";
const ALAN = "https://myworkshop.si";
const SURUM = "0.3.0";
const YONLEN = new Set(["willow.vardan.systems", "www.myworkshop.si"]);

const SAYFA = { "/": "/index.html", "/privacy": "/privacy.html", "/terms": "/terms.html", "/support": "/support.html" };
const TUR = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};
const SAKLA = {
  ".html": "public, max-age=300",
  ".css": "public, max-age=3600",
  ".svg": "public, max-age=86400",
  ".png": "public, max-age=86400",
  ".jpg": "public, max-age=86400",
  ".woff2": "public, max-age=2592000, immutable",
  ".txt": "public, max-age=3600",
  ".xml": "public, max-age=3600",
};
// Sitede açık dosyalar; geri kalan her yol 404 sayfasına düşer.
const ACIK = /^\/(?:site\.css|icon\.svg|icon-(?:180|192|512)\.png|og\.png|dots\.svg|robots\.txt|sitemap\.xml|fonts\/[\w.-]+\.woff2|projects\/[\w-]+\.jpg)$/;
const CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export default {
  async fetch(istek) {
    const url = new URL(istek.url);
    if (YONLEN.has(url.hostname)) return Response.redirect(ALAN + url.pathname + url.search, 301);
    if (istek.method !== "GET" && istek.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });

    const yol = url.pathname;
    if (yol === "/surum") return new Response(SURUM, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
    // Mağaza formlarındaki "veri silme" adresi destek sayfasının ilgili bölümüne gider.
    if (yol === "/delete-data") return Response.redirect(url.origin + "/support#delete-data", 302);
    if (yol.length > 1 && yol.endsWith("/")) return Response.redirect(url.origin + yol.slice(0, -1) + url.search, 301);
    const kisa = Object.keys(SAYFA).find((k) => SAYFA[k] === yol);
    if (kisa) return Response.redirect(url.origin + kisa, 301);

    let dosya = SAYFA[yol] || (ACIK.test(yol) ? yol : null);
    let durum = 200;
    if (!dosya) {
      dosya = "/404.html";
      durum = 404;
    }
    const uzanti = dosya.slice(dosya.lastIndexOf("."));
    const kaynak = await fetch(KAYNAK + dosya, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!kaynak.ok) return new Response("Not found", { status: kaynak.status === 404 ? 404 : 502, headers: { "Cache-Control": "no-store" } });

    const basliklar = new Headers({
      "Content-Type": TUR[uzanti] || "application/octet-stream",
      "Cache-Control": durum === 200 ? SAKLA[uzanti] || "no-cache" : "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=31536000",
    });
    if (uzanti === ".html") {
      basliklar.set("Content-Security-Policy", CSP);
      basliklar.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    }
    // workers.dev önizlemesi arama motorlarına kapalı; asıl adres ALAN.
    if (url.origin !== ALAN) basliklar.set("X-Robots-Tag", "noindex");
    return new Response(istek.method === "HEAD" ? null : kaynak.body, { status: durum, headers: basliklar });
  },
};
