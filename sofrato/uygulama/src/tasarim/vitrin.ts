import kisir from "../../../web/tarifler/kisir.jpg";
import magnolia from "../../../web/tarifler/magnolia.jpg";
import cilbir from "../../../web/tarifler/cilbir.jpg";
import type { Tarif } from "../icerik/tipler";

// Menemen zaten uygulama paketinde. İlk raftaki diğer kapaklar çevrimdışıyken de görünsün.
const kapaklar = new Map([["kisir", kisir], ["magnolia", magnolia], ["cilbir", cilbir]]);
export const vitrinKapagi = (p: Tarif) => kapaklar.get(p.id);

// Katalog, profil ve yenilik süzgeçlerinden sonra uygulanır.
const oncelik = ["menemen", "kisir", "magnolia", "cilbir"];
export function hizliSira(p: Tarif) {
  const i = oncelik.indexOf(p.id);
  return i < 0 ? oncelik.length : i;
}
