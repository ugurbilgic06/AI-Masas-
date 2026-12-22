/** Dar yere sığmayan bir sözcük varsa ("Wassermann", "Geburtshoroskop") yazı, sözcük bölünmeden sığana dek küçülür.
 *  Seçici verilirse kabın içindeki eşler birlikte küçülür, boyları aynı kalır. En çok üçte bir küçülür; daha uzunu
 *  overflow-wrap ile bölünür. Kullanım: {@attach sigdir()} ya da {@attach sigdir("b", ".ust-yazi")}. */
export function sigdir(...seciciler: string[]) {
  return (kap: HTMLElement) => {
    let en = -1;

    /** Yazıya kalan en; satır içi öğede (düz `b`) onu taşıyan kutununki. clientWidth tam sayıya yuvarlanır, yarım
     *  nokta pay bırakılır. */
    const yer = (e: HTMLElement) => {
      let kutu = e;
      while (kutu !== kap && getComputedStyle(kutu).display === "inline") kutu = kutu.parentElement!;
      const s = getComputedStyle(kutu);
      return kutu.clientWidth - 0.5 - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    };

    /** Öğedeki en geniş sözcük; tek satıra yazılan yerde satırın tamamı. */
    const sozcuk = (e: HTMLElement) => {
      let genis = 0;
      // Anlatılan kart büyür, ötekiler küçülür (transform): yazı kendi boyunda ölçülür.
      const olcek = e.getBoundingClientRect().width / e.offsetWidth || 1;
      const parca = getComputedStyle(e).whiteSpace === "nowrap" ? /\S.*\S|\S/gs : /\S+/g;
      const yazilar = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const aralik = document.createRange();
      for (let n = yazilar.nextNode() as Text | null; n; n = yazilar.nextNode() as Text | null) {
        for (const m of n.data.matchAll(parca)) {
          aralik.setStart(n, m.index);
          aralik.setEnd(n, m.index + m[0].length);
          for (const k of aralik.getClientRects()) genis = Math.max(genis, k.width / olcek);
        }
      }
      return genis;
    };

    const olc = () => {
      en = kap.clientWidth;
      if (!en) return;
      const japonca = document.documentElement.lang.startsWith("ja");
      for (const secici of seciciler.length ? seciciler : [""]) {
        const esler = secici ? [...kap.querySelectorAll<HTMLElement>(secici)] : [kap];
        for (const e of esler) e.style.fontSize = "";
        // Yer, sözcükler bölünebilirken ölçülür: bölünmeyen sözcük ızgara sütununu ve tablo hücresini kendisi genişletir.
        const yerler = esler.map(yer);
        const boylar = esler.map((e) => parseFloat(getComputedStyle(e).fontSize));
        for (const e of esler) {
          e.style.overflowWrap = "normal";
          e.style.hyphens = "manual";
          // Japoncada boşluk yok: satıra sığmayan öbek yazıyı küçültmez, içinden bölünür.
          if (japonca) e.style.wordBreak = "normal";
        }
        // Başlık yazısının harfleri küçük boyda genişler (optik boy): sığana dek en çok üç kez ölçülür.
        let oran = 1;
        for (let n = 0; n < 3 && oran > 0.67; n++) {
          const o = Math.max(0, ...esler.map((e, i) => (yerler[i] > 0 ? sozcuk(e) / yerler[i] : 0)));
          if (o <= 1) break;
          oran = Math.max(0.67, (oran * 0.985) / o);
          for (const [i, e] of esler.entries()) e.style.fontSize = `${(boylar[i] * oran).toFixed(2)}px`;
        }
        for (const e of esler) {
          e.style.overflowWrap = "";
          e.style.hyphens = "";
          e.style.wordBreak = "";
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
