// Projelerin örnek fotoğrafları (pakette). Sunucudan yeni gelen ve fotoğrafı olmayan
// projede ekranlar projenin rengini ve şema deseniyle bir yüzey gösterir.

import tigIlkAdim from "../varliklar/projeler/tig-ilk-adim.jpg";
import amigurumiTop from "../varliklar/projeler/amigurumi-top.jpg";
import sisIlkOrgu from "../varliklar/projeler/sis-ilk-orgu.jpg";
import bardakAlti from "../varliklar/projeler/tig-bardak-alti.jpg";
import buyukanneKaresi from "../varliklar/projeler/tig-buyukanne-karesi.jpg";
import cilek from "../varliklar/projeler/amigurumi-cilek.jpg";
import lastikOrgu from "../varliklar/projeler/sis-lastik-orgu.jpg";
import serbest from "../varliklar/projeler/serbest.jpg";

const FOTO: Record<string, string> = {
  "tig-ilk-adim": tigIlkAdim,
  "amigurumi-top": amigurumiTop,
  "sis-ilk-orgu": sisIlkOrgu,
  "tig-bardak-alti": bardakAlti,
  "tig-buyukanne-karesi": buyukanneKaresi,
  "amigurumi-cilek": cilek,
  "sis-lastik-orgu": lastikOrgu,
  serbest,
};

export const projeFoto = (id: string): string | null => FOTO[id] ?? null;
