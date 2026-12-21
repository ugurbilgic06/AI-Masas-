// Sessiz, kısa döngü videoları (tarif kapakları ve şefin yüzü) için ortak davranış.
// Video yalnız ekranda görünürken oynar; görünmezken ya da uygulama arka plandayken durur.
// İlk kare oynamaya başlayınca "oynuyor" sınıfı alır: üstteki fotoğrafın yerini yumuşakça alır.
// Yüklenemezse hiçbir şey olmaz, fotoğraf yerinde kalır.

export function dongu(v: HTMLVideoElement): () => void {
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  v.setAttribute("webkit-playsinline", "");

  let gorunur = false;
  const oyna = () => {
    if (gorunur && !document.hidden) v.play().catch(() => {});
  };
  const gozcu = new IntersectionObserver(
    ([g]) => {
      gorunur = !!g?.isIntersecting;
      if (gorunur) oyna();
      else v.pause();
    },
    { threshold: 0.15 },
  );
  gozcu.observe(v);

  const gorunurluk = () => (document.hidden ? v.pause() : oyna());
  const basladi = () => v.classList.add("oynuyor");
  document.addEventListener("visibilitychange", gorunurluk);
  v.addEventListener("playing", basladi);

  return () => {
    gozcu.disconnect();
    document.removeEventListener("visibilitychange", gorunurluk);
    v.removeEventListener("playing", basladi);
    v.pause();
    // Çözücüyü bırak: Android'de aynı anda açık video sayısı sınırlı.
    v.removeAttribute("src");
    v.load();
  };
}
