/** Dar yere sığmayan bir sözcük varsa ("Wassermann", "Geburtshoroskop") yazı, sözcük bölünmeden sığana dek küçülür.
 *  Seçici verilirse kabın içindeki eşler birlikte küçülür, boyları aynı kalır. En çok üçte bir küçülür; daha uzunu
 *  overflow-wrap ile bölünür. Kullanım: {@attach sigdir()} ya da {@attach sigdir("b", ".ust-yazi")}. */
export function sigdir(...seciciler: string[]) {
  return (kap: HTMLElement) => {
    let en = -1;

    /** Yazıya kalan en. clientWidth tam sayıya yuvarlanır, yarım nokta pay bırakılır. */
    const yer = (e: HTMLElement) => {
      const s = getComputedStyle(e);
      return e.clientWidth - 0.5 - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    };

    /** Öğedeki en geniş sözcük; tek satıra yazılan yerde satırın tamamı. */
    const sozcuk = (e: HTMLElement) => {
      let genis = 0;
      const parca = getComputedStyle(e).whiteSpace === "nowrap" ? /\S.*\S|\S/gs : /\S+/g;
      const yazilar = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const aralik = document.createRange();
      for (let n = yazilar.nextNode() as Text | null; n; n = yazilar.nextNode() as Text | null) {
        for (const m of n.data.matchAll(parca)) {
          aralik.setStart(n, m.index);
          aralik.setEnd(n, m.index + m[0].length);
          for (const k of aralik.getClientRects()) genis = Math.max(genis, k.width);
        }
      }
      return genis;
    };

    const olc = () => {
      en = kap.clientWidth;
      if (!en) return;
      for (const secici of seciciler.length ? seciciler : [""]) {
        const esler = secici ? [...kap.querySelectorAll<HTMLElement>(secici)] : [kap];
        for (const e of esler) e.style.fontSize = "";
        // Yer, sözcükler bölünebilirken ölçülür: bölünmeyen sözcük ızgara sütununu ve tablo hücresini kendisi genişletir.
        const yerler = esler.map(yer);
        for (const e of esler) {
          e.style.overflowWrap = "normal";
          e.style.hyphens = "manual";
        }
        const o = Math.max(0, ...esler.map((e, i) => (yerler[i] > 0 ? sozcuk(e) / yerler[i] : 0)));
        for (const e of esler) {
          e.style.overflowWrap = "";
          e.style.hyphens = "";
          if (o > 1) e.style.fontSize = `${(parseFloat(getComputedStyle(e).fontSize) * Math.max(0.67, 0.985 / o)).toFixed(2)}px`;
        }
      }
    };

    olc();
    // Bir kare sonra: gözlemcinin içinde boy değiştirmek "ResizeObserver loop" hatası verir.
    const boy = new ResizeObserver(() => kap.clientWidth !== en && requestAnimationFrame(olc));
    const yazi = new MutationObserver(olc);
    boy.observe(kap);
    yazi.observe(kap, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    void document.fonts?.ready.then(olc);
    return () => {
      boy.disconnect();
      yazi.disconnect();
    };
  };
}
