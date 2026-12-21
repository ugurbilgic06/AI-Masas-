// Çin Yeni Yılı tablosu üretir (1900-2100): her yıl için yeni yılın 21 Ocak'tan kaç gün sonra olduğu,
// "A" = 21 Ocak olacak şekilde tek harf. Kaynak: lunar-javascript (MIT, yalnız geliştirme bağımlılığı).
// Çıktı src/gok/cin.ts içindeki YENI_YIL dizisine yapıştırılır: node araclar/cin-tablo.mjs
import { Lunar } from "lunar-javascript";

let s = "";
for (let y = 1900; y <= 2100; y++) {
  const g = Lunar.fromYmd(y, 1, 1).getSolar();
  if (g.getYear() !== y) throw new Error(`${y}: ${g.toYmd()}`);
  const fark = Math.round((Date.UTC(y, g.getMonth() - 1, g.getDay()) - Date.UTC(y, 0, 21)) / 864e5);
  if (fark < 0 || fark > 30) throw new Error(`${y}: ${fark}`);
  s += String.fromCharCode(65 + fark);
}
console.log(s);
