// Günün göğü dosyaları: sunucunun herkese açık günlük burcu yazarken kullandığı gök verisi (web/gok/AAAA-AA.json).
// Her gün için uygulamanın kendi hesabıyla (gokOzeti) o günün 12.00 UTC göğü. Sunucu istemciden gök verisi almaz:
// herkese açık yorum önbelleğe girdiği için gök, depodaki bu dosyalardan okunur.
// Çalıştırma: npm run gok-verisi -- 2026-12 2028-01   (başlangıç ve bitiş ayı dahil)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gokOzeti } from "../src/gok/gunluk";

const [bas = "", son = ""] = process.argv.slice(2);
if (!/^\d{4}-\d{2}$/.test(bas) || !/^\d{4}-\d{2}$/.test(son) || son < bas) {
  console.error("kullanım: gok-verisi AAAA-AA AAAA-AA");
  process.exit(1);
}
// npm betiği uygulama/ klasöründe çalışır (betik /tmp'ye paketlendiği için import.meta.url kullanılmaz).
const klasor = join(process.cwd(), "..", "web", "gok");
mkdirSync(klasor, { recursive: true });
let [y, m] = bas.split("-").map(Number);
for (;;) {
  const ay = `${y}-${String(m).padStart(2, "0")}`;
  if (ay > son) break;
  const veri: Record<string, string> = {};
  const gunSay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (let g = 1; g <= gunSay; g++) {
    const tarih = `${ay}-${String(g).padStart(2, "0")}`;
    veri[tarih] = gokOzeti(new Date(tarih + "T12:00:00Z"));
  }
  writeFileSync(join(klasor, `${ay}.json`), JSON.stringify(veri, null, 1) + "\n");
  console.log(ay, gunSay, "gün");
  m++;
  if (m > 12) (m = 1), y++;
}
