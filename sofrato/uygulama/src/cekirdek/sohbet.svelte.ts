// Şefe sor'un uygulama tarafı: sohbeti başlatır; bitince seçilen tarifi açar ya da şefin yeni tarifini yazdırır.
// Sohbetin kendisi (mikrofon, şefle bağlantı) ders/sohbet.svelte.ts'te.
import { Sohbet, type SohbetSonu } from "../ders/sohbet.svelte";
import { malzemeler, sohbetTarifi } from "./dolap.svelte";
import { CANLI_ESIK_SN, aboneMi, aktarimIste, aktarimOnayli, ders, durum, durumYenile, gidenHafiza, git, hafizaAcik, hafizayaEkle, kayit, profil, sureAlinabilir, sureTazele, tarifBul } from "./uygulama.svelte";
import { titres } from "./platform";
import { adimBildir, bitisBildir } from "./acilis";
import { t } from "../dil/dil";

export const sohbet = $state({
  etkin: null as Sohbet | null,
  /** Şef yeni tarif yazıyor: yemeğin adı. */
  yaziyor: null as string | null,
  /** Sohbet bitti ve ekranda kalındı: neden (boş olabilir). odemeli: günlük sınır yalnız ücretsiz denemede doldu. */
  son: null as { kod: string; neden: string | null; odemeli?: boolean } | null,
  /** Şefin son önerileri: sohbet bitince de ekranda kalır, dokununca tarif açılır. */
  oneriler: [] as string[],
});

/** Süre bitmişken sorulursa söylenecek cümle: süre eklenebiliyorsa o, yoksa sürenin ne zaman yenileneceği. */
function sureBittiMetni(): string {
  if (sureAlinabilir()) return t("Canlı şef süren bitti. Süre ekleyince şefle yeniden konuşabilirsin.");
  if (aboneMi()) return t("Bu ayki canlı şef süren bitti.");
  if (durum.donem === "ay") return t("Bu ayki ücretsiz canlı şef süren bitti. Yeni ayda yenilenir.");
  if (durum.donem === "gun") return t("Bugünkü ücretsiz canlı şef süren bitti. Yarın yenilenir.");
  return t("Bu cihazdaki ücretsiz canlı şef süresi tek seferlikti.");
}

/** Dokunuşun içinde çağrılır (iOS sesi ancak böyle açar). */
export function sorBaslat() {
  if (ders.etkin || sohbet.etkin) return;
  if (!aktarimOnayli("canli") || !aktarimOnayli("yazi")) return aktarimIste(["canli", "yazi"], sorBaslat);
  sohbet.son = null;
  sohbet.yaziyor = null;
  sohbet.oneriler = [];
  if (durum.kalan_sn != null && durum.kalan_sn < CANLI_ESIK_SN) {
    sohbet.son = { kod: "kota", neden: sureBittiMetni() };
    bitisBildir("kota");
    void sureTazele();
    return git("sor", null);
  }
  const s: Sohbet = new Sohbet({
    cihaz: kayit.cihaz,
    ayar: kayit.ayar,
    kalanSn: durum.kalan_sn ?? durum.hak_sn ?? 600,
    profil: profil(),
    dolap: malzemeler(),
    hafizaAcik,
    hafiza: gidenHafiza,
    hatirla: (not) => hafizayaEkle(not),
    bitti: (sonu, sn) => void sohbetBitti(s, sonu, sn),
  });
  s.sesiAc();
  sohbet.etkin = s;
  git("sor", null);
  void s.baslat().then(() => s.hal !== "bitti" && adimBildir("izin"));
}

async function sohbetBitti(s: Sohbet, sonu: SohbetSonu, sureSn: number) {
  if (sohbet.etkin === s) sohbet.etkin = null;
  if (s.oneriler.length) sohbet.oneriler = [...s.oneriler];
  // Sunucunun kesin süresi birazdan gelir; o zamana dek eski süre görünmesin.
  if (sonu.tur === "kapat" && sonu.kod === "kota") durum.kalan_sn = 0;
  else if (durum.kalan_sn != null && sureSn > 0) durum.kalan_sn = Math.max(0, durum.kalan_sn - sureSn);
  window.setTimeout(() => void durumYenile(), 1500);
  if (sonu.tur === "ac") {
    const p = tarifBul(sonu.id);
    if (p) return git("tarif", p);
    sohbet.son = { kod: "yok", neden: t("Bu tarifi bulamadım. Önerilerden birini seçebilirsin.") };
    return;
  }
  if (sonu.tur === "yeni") {
    sohbet.yaziyor = sonu.baslik;
    const r = await sohbetTarifi(sonu.baslik, sonu.alt);
    // Yazarken ekrandan çıkıldıysa (kapat, geri) tarif açılmaz; Dolap'taki şef tarifleri arasında kalır.
    const vazgecildi = sohbet.yaziyor !== sonu.baslik;
    sohbet.yaziyor = null;
    if (vazgecildi) return;
    if (r.ok && r.tarif) {
      titres("basari");
      return git("tarif", r.tarif);
    }
    sohbet.son = { kod: "tarif", neden: r.neden ?? null };
    return;
  }
  sohbet.son = { kod: sonu.kod, neden: sonu.neden, odemeli: sonu.odemeli };
  bitisBildir(sonu.kod, sureSn > 0);
}

/** Önerilen bir tarife dokunuldu: sohbet sürüyorsa kapanır, tarif açılır. */
export function oneriyiAc(id: string) {
  if (sohbet.etkin) return sohbet.etkin.sec(id);
  const p = tarifBul(id);
  if (p) git("tarif", p);
}

/** Sor ekranından çıkılırken (geri, mutfağa dön) sohbet sürüyorsa biter; şef tarif yazıyorsa açılmaz. */
export function sohbetiKapat() {
  sohbet.etkin?.bitir({ tur: "kapat", kod: "kullanici", neden: null });
  sohbet.yaziyor = null;
}

// Uygulama arka plana geçerse sohbet biter (şef kamera görmüyor; dönüşte yeniden sorulur).
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => sohbet.etkin?.gorunurluk(document.hidden));

if (import.meta.env.DEV) {
  const w = window as unknown as { __sofrato?: Record<string, unknown> };
  if (w.__sofrato) Object.assign(w.__sofrato, { sohbet, sorBaslat });
}
