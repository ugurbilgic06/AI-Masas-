// sunucu-ve-site-haritasi.patch'i worker.js'in geçici bir kopyasına uygular ve o kopyayı ağa çıkmadan çalıştırır.
// Depodaki worker.js değişmez. denetle.mjs kullanır.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const BURASI = dirname(fileURLToPath(import.meta.url));
const KOK = join(BURASI, "../..");

export async function yamaliSunucu(ayar = { yasal_acik: 1, yayin_ios: 1, yayin_android: 1 }) {
  const gecici = mkdtempSync(join(tmpdir(), "calgi-yama-"));
  const hedef = join(gecici, "enstruman/sunucu/worker.js");
  mkdirSync(dirname(hedef), { recursive: true });
  const asil = readFileSync(join(KOK, "sunucu/worker.js"), "utf8");
  writeFileSync(hedef, asil);
  // Yama uygulanmışsa (siteye bağlandıktan sonra) dosya olduğu gibi denenir.
  if (!asil.includes("calgiSayfasi(")) execFileSync("git", ["apply", join(BURASI, "sunucu-ve-site-haritasi.patch")], { cwd: gecici, env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir() } });
  const kod = readFileSync(hedef, "utf8").replace('import { DurableObject } from "cloudflare:workers";', "class DurableObject {}");
  const modul = join(gecici, "worker.mjs");
  writeFileSync(modul, kod);
  const { default: sunucu } = await import(pathToFileURL(modul));

  // Sunucu içeriği GitHub dalından okur; burada aynı yollar yerel dosyalardan verilir.
  const asilFetch = globalThis.fetch;
  globalThis.fetch = async (adres) => {
    const yol = String(adres).split("/enstruman/web/")[1];
    if (!String(adres).startsWith("https://raw.githubusercontent.com/") || !yol) throw new Error(`denemede dış istek: ${adres}`);
    const dosya = yol.startsWith("calgi/") ? join(BURASI, "../cikti/web", yol) : join(KOK, "web", yol);
    return existsSync(dosya) ? new Response(readFileSync(dosya)) : new Response("", { status: 404 });
  };
  const env = { MERKEZ: { idFromName: () => 1, getByName: () => ({ ayarlar: async () => ayar }), get: () => ({ ayarlar: async () => ayar }) } };
  return {
    iste: (yol) => sunucu.fetch(new Request(`https://enstruman.vardan.systems${yol}`), env, { waitUntil() {} }),
    kapat: () => ((globalThis.fetch = asilFetch), rmSync(gecici, { recursive: true, force: true })),
  };
}
