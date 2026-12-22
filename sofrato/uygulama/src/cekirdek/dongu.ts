// Sessiz, kısa döngü videoları (tarif kapakları ve şefin yüzü) için ortak davranış.
// Video yalnız ekranda görünürken oynar; görünmezken ya da uygulama arka plandayken durur.
// İlk kare oynamaya başlayınca "oynuyor" sınıfı alır: üstteki fotoğrafın yerini yumuşakça alır.
// Yüklenemezse hiçbir şey olmaz, fotoğraf yerinde kalır.
// Android, görünen bir video oynadıkça ekranı kapatmaz: masada bırakılan telefonun ekranı hiç sönmezdi. Bu yüzden
// yarım dakika dokunulmayınca döngü durur, dokununca sürer. Uygulama ekranı zaten açık tutuyorsa oynamaya devam eder.

import { ekranTutuluyor } from "./platform";

const DOKUNMADAN_MS = 30_000;

export function dongu(v: HTMLVideoElement): () => void {
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  v.setAttribute("webkit-playsinline", "");

  let gorunur = false;
  let z = 0;
  const dur = () => {
    clearTimeout(z);
    v.pause();
  };
  const dinlen = () => {
    if (ekranTutuluyor()) z = window.setTimeout(dinlen, DOKUNMADAN_MS);
    else dur();
  };
  const oyna = () => {
    if (!gorunur || document.hidden) return;
    clearTimeout(z);
    z = window.setTimeout(dinlen, DOKUNMADAN_MS);
    v.play().catch(() => {});
  };
  const gozcu = new IntersectionObserver(
    ([g]) => {
      gorunur = !!g?.isIntersecting;
      if (gorunur) oyna();
      else dur();
    },
    { threshold: 0.15 },
  );
  gozcu.observe(v);

  const gorunurluk = () => (document.hidden ? dur() : oyna());
  const basladi = () => v.classList.add("oynuyor");
  document.addEventListener("visibilitychange", gorunurluk);
  addEventListener("pointerdown", oyna);
  v.addEventListener("playing", basladi);

  return () => {
    gozcu.disconnect();
    document.removeEventListener("visibilitychange", gorunurluk);
    removeEventListener("pointerdown", oyna);
    v.removeEventListener("playing", basladi);
    dur();
    // Çözücüyü bırak: Android'de aynı anda açık video sayısı sınırlı.
    v.removeAttribute("src");
    v.load();
  };
}
