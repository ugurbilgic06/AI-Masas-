// Küçük PDF yazıcı: her sayfa tek bir JPEG görselidir (DCTDecode). Kalıp sayfaları gerçek ölçüde basılır:
// görsel sayfanın tamamını kaplar, sayfa boyu santimetre cinsinden verilir. Yazdırma ölçeği "Yok" istenir
// (/PrintScaling /None); bunu dikkate almayan yazıcılar için ilk sayfada 5 cm'lik deneme karesi bulunur.
import { MARKA } from "./dil";

export type PdfSayfa = { jpeg: Uint8Array; px: number; py: number; /** cm */ en: number; boy: number };

const PT = 72 / 2.54;

function utf16(s: string): string {
  let h = "FEFF";
  for (const c of s) {
    const k = c.codePointAt(0)!;
    if (k > 0xffff) {
      const v = k - 0x10000;
      h += (0xd800 + (v >> 10)).toString(16).padStart(4, "0") + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, "0");
    } else h += k.toString(16).padStart(4, "0");
  }
  return `<${h.toUpperCase()}>`;
}

export function pdfYap(sayfalar: PdfSayfa[], baslik = ""): Uint8Array<ArrayBuffer> {
  const kod = new TextEncoder();
  const parcalar: Uint8Array[] = [];
  const konum: number[] = [];
  let uzunluk = 0;
  const yaz = (x: string | Uint8Array) => {
    const b = typeof x === "string" ? kod.encode(x) : x;
    parcalar.push(b);
    uzunluk += b.length;
  };
  const nesne = (no: number, govde: string, akis?: Uint8Array) => {
    konum[no] = uzunluk;
    yaz(`${no} 0 obj\n${govde}\n`);
    if (akis) {
      yaz("stream\n");
      yaz(akis);
      yaz("\nendstream\n");
    }
    yaz("endobj\n");
  };

  yaz("%PDF-1.6\n");
  yaz(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const n = sayfalar.length;
  // 1 katalog, 2 sayfalar, 3 bilgi; her sayfa için 3 nesne: sayfa, görsel, içerik.
  const sayfaNo = (i: number) => 4 + i * 3;
  nesne(1, `<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>`);
  nesne(2, `<< /Type /Pages /Kids [${sayfalar.map((_, i) => `${sayfaNo(i)} 0 R`).join(" ")}] /Count ${n} >>`);
  nesne(3, `<< /Title ${utf16(baslik)} /Creator ${utf16(MARKA)} /Producer ${utf16(MARKA)} >>`);
  sayfalar.forEach((s, i) => {
    const no = sayfaNo(i);
    const w = (s.en * PT).toFixed(2);
    const h = (s.boy * PT).toFixed(2);
    nesne(no, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /G0 ${no + 1} 0 R >> >> /Contents ${no + 2} 0 R >>`);
    nesne(no + 1, `<< /Type /XObject /Subtype /Image /Width ${s.px} /Height ${s.py} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${s.jpeg.length} >>`, s.jpeg);
    const icerik = kod.encode(`q ${w} 0 0 ${h} 0 0 cm /G0 Do Q`);
    nesne(no + 2, `<< /Length ${icerik.length} >>`, icerik);
  });
  const xref = uzunluk;
  const toplam = 4 + n * 3;
  let x = `xref\n0 ${toplam}\n0000000000 65535 f \n`;
  for (let i = 1; i < toplam; i++) x += `${String(konum[i]).padStart(10, "0")} 00000 n \n`;
  yaz(x);
  yaz(`trailer\n<< /Size ${toplam} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const r = new Uint8Array(new ArrayBuffer(uzunluk));
  let o = 0;
  for (const p of parcalar) {
    r.set(p, o);
    o += p.length;
  }
  return r;
}
