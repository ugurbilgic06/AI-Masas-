// Hareketler: nesnenin ekrandan ekrana taşınması, elde tutulan kartın eğilmesi, sayfada görününce yerine konma.
// Telefonda "hareketi azalt" açıksa hiçbiri oynamaz.
import type { Attachment } from "svelte/attachments";

export const hareketAz = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const EGRI = "cubic-bezier(0.22, 0.72, 0.28, 1)";

let kalkan: { yer: DOMRect; t: number } | null = null;

/** Dokunulan nesnenin yerini tutar; açılan ekranda `kondur` onu oradan alıp yerine koyar. */
export function kaldir(e: Element | null | undefined): void {
  kalkan = e ? { yer: e.getBoundingClientRect(), t: performance.now() } : null;
}

/** Az önce kaldırılan nesne bu öğenin yerine uçar. Kaldırılan yoksa yukarıdan masaya konur. */
export const kondur: Attachment<HTMLElement> = (el) => {
  const k = kalkan;
  kalkan = null;
  if (hareketAz()) return;
  const son = el.getBoundingClientRect();
  if (!son.width) return;
  if (!k || performance.now() - k.t > 900) {
    el.animate([{ opacity: 0, transform: "translateY(-22px) scale(1.08)" }, { opacity: 1, transform: "none" }], { duration: 460, easing: EGRI });
    return;
  }
  const x = k.yer.x + k.yer.width / 2 - son.x - son.width / 2;
  const y = k.yer.y + k.yer.height / 2 - son.y - son.height / 2;
  const o = k.yer.width / son.width;
  el.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${o})` },
      { transform: `translate(${x * 0.35}px, ${y * 0.35 - 16}px) scale(${(o + 1) / 2 + 0.08})`, offset: 0.55 },
      { transform: "none" },
    ],
    { duration: 560, easing: EGRI },
  );
};

/** Parmakla tutulan kart ya da tabak dokunulan yere doğru eğilir, bırakınca düzelir. Işık --px ve --py ile kayar. */
export const egil =
  (derece = 9): Attachment<HTMLElement> =>
  (el) => {
    if (hareketAz()) return;
    const oynat = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = Math.min(1, Math.max(-1, ((e.clientX - r.x) / r.width) * 2 - 1));
      const y = Math.min(1, Math.max(-1, ((e.clientY - r.y) / r.height) * 2 - 1));
      el.style.transition = "transform 90ms linear";
      el.style.transform = `perspective(700px) rotateX(${(-y * derece).toFixed(1)}deg) rotateY(${(x * derece).toFixed(1)}deg)`;
      el.style.setProperty("--px", `${(x * 50 + 50).toFixed(0)}%`);
    };
    const birak = () => {
      el.style.transition = `transform 420ms ${EGRI}`;
      el.style.transform = "";
    };
    el.addEventListener("pointerdown", oynat);
    el.addEventListener("pointermove", oynat);
    for (const o of ["pointerup", "pointerleave", "pointercancel"] as const) el.addEventListener(o, birak);
    return () => {
      el.removeEventListener("pointerdown", oynat);
      el.removeEventListener("pointermove", oynat);
      for (const o of ["pointerup", "pointerleave", "pointercancel"] as const) el.removeEventListener(o, birak);
    };
  };

/** Kaydırınca görünen bölüm bir kez yerine konur. Ekranda zaten duran bölüm oynamaz. */
export const belir: Attachment<HTMLElement> = (el) => {
  if (hareketAz() || !("IntersectionObserver" in window)) return;
  if (el.getBoundingClientRect().top < innerHeight * 0.92) return;
  el.style.opacity = "0";
  const g = new IntersectionObserver(
    (x) => {
      if (!x.some((k) => k.isIntersecting)) return;
      g.disconnect();
      el.style.opacity = "";
      el.animate([{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: EGRI });
    },
    { rootMargin: "0px 0px -6% 0px" },
  );
  g.observe(el);
  return () => {
    g.disconnect();
    el.style.opacity = "";
  };
};
