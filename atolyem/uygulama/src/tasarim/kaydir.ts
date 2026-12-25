// Yatay sürükleme sırasında düğmenin tıklanmasını önle. Dikey kaydırma tarayıcıya kalır.
export function kaydir(alan: HTMLElement, degistir: (yon: number) => void, dokun?: (durum: boolean) => void) {
  let baslangic: PointerEvent | undefined;
  let suruklendi = false;

  function bas(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    dokun?.(true);
    baslangic = e;
    suruklendi = false;
    if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId);
  }

  function birak(e: PointerEvent) {
    if (baslangic?.pointerId !== e.pointerId) return;
    const dx = e.clientX - baslangic.clientX;
    const dy = e.clientY - baslangic.clientY;
    baslangic = undefined;
    dokun?.(false);
    if (e.type === "pointercancel" || Math.abs(dx) < 32 || Math.abs(dx) <= Math.abs(dy)) return;
    suruklendi = true;
    degistir(dx < 0 ? 1 : -1);
  }

  function tikla(e: MouseEvent) {
    if (suruklendi && e.detail) e.stopPropagation();
    suruklendi = false;
  }

  alan.addEventListener("pointerdown", bas);
  alan.addEventListener("pointerup", birak);
  alan.addEventListener("pointercancel", birak);
  alan.addEventListener("click", tikla, true);
  return () => {
    alan.removeEventListener("pointerdown", bas);
    alan.removeEventListener("pointerup", birak);
    alan.removeEventListener("pointercancel", birak);
    alan.removeEventListener("click", tikla, true);
  };
}
